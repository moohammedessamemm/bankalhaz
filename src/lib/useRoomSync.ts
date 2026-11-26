'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { MqttClient } from 'mqtt';
import { computeBotAction } from '@/lib/bot';
import { createInitialGameState, getTurnClockKey, reduceGameState } from '@/lib/engine';
import { GameAction, GameState, Player } from '@/types/game';

type WireAction = {
  type: 'ACTION' | 'ACTION_REQUEST';
  actionId: string;
  action: GameAction;
  version?: number;
};

type WireJoinReq = {
  type: 'JOIN_REQ';
  player: { id: string; name: string; colorId: string };
};

type WireSnapshot = {
  type: 'SNAPSHOT';
  state: GameState;
};

type WireError = {
  type: 'EVENT_ERROR';
  targetPlayerId: string;
  message: string;
};

type WirePresence = {
  playerId: string;
  ts: number;
  offline?: boolean;
};

export type ConnectionStatus = 'connecting' | 'connected' | 'local' | 'error';

interface UseRoomSyncOptions {
  roomCode: string;
  playerId: string;
  playerName: string;
  playerColorId: string;
  isHostIntent: boolean;
  boardAnimatingRef: { readonly current: boolean };
}

const STORAGE_PREFIX = 'bankalhaz_room_';
const MQTT_BROKER = 'wss://broker.hivemq.com:8884/mqtt';

function topicsFor(roomCode: string) {
  const clean = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const base = `bankalhaz/v4/room/${clean}`;
  return {
    actions: `${base}/actions`,
    snapshot: `${base}/snapshot`,
    join: `${base}/join`,
    events: `${base}/events`,
    presence: `${base}/presence`,
  };
}

function prepareAction(action: GameAction, cur: GameState, actionId: string): GameAction {
  if (action.type === 'PROPOSE_TRADE' || action.type === 'TRANSFER_CASH') {
    return { ...action, tradeId: action.tradeId ?? actionId, createdAt: action.createdAt ?? Date.now() };
  }
  if (action.type === 'ROLL_DICE') {
    return {
      ...action,
      expectedRollSeq: action.expectedRollSeq ?? cur.rollSeq,
      rolledDice: action.rolledDice ?? [
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ],
    };
  }
  if (action.type === 'START_GAME' && !action.shuffledIds) {
    const ids = cur.players.map((p) => p.id);
    if (cur.settings.randomizeOrder) {
      ids.sort(() => Math.random() - 0.5);
    }
    return { ...action, shuffledIds: ids };
  }
  return action;
}

function shouldPublishSnapshot(previous: GameState, next: GameState): boolean {
  return (
    next.status !== previous.status ||
    next.status === 'lobby' ||
    previous.trades !== next.trades ||
    previous.pendingTrade !== next.pendingTrade
  );
}

export function useRoomSync({
  roomCode,
  playerId,
  playerName,
  playerColorId,
  isHostIntent,
  boardAnimatingRef,
}: UseRoomSyncOptions) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connStatus, setConnStatus] = useState<ConnectionStatus>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCoordinator, setIsCoordinator] = useState(isHostIntent);
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const stateRef = useRef<GameState | null>(null);
  const isCoordinatorRef = useRef<boolean>(isHostIntent);
  const clientRef = useRef<MqttClient | null>(null);
  const topicsRef = useRef(topicsFor(roomCode));
  const joinedRef = useRef(false);
  const seenActionsRef = useRef<Set<string>>(new Set());
  const lastSeenRef = useRef<Map<string, number>>(new Map());
  const lastSnapshotAtRef = useRef<number>(0);

  const persistState = useCallback(
    (s: GameState) => {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${roomCode.toUpperCase()}`, JSON.stringify(s));
      } catch {
        // Ignore storage errors
      }
    },
    [roomCode]
  );

  const publishSnapshot = useCallback((next: GameState, force = false) => {
    const client = clientRef.current;
    if (!client || !client.connected) return;
    const now = Date.now();
    if (!force && next.status !== 'lobby' && now - lastSnapshotAtRef.current < 3000) return;
    lastSnapshotAtRef.current = now;
    const payload: WireSnapshot = { type: 'SNAPSHOT', state: next };
    client.publish(topicsRef.current.snapshot, JSON.stringify(payload), {
      qos: 0,
      retain: true,
    });
  }, []);

  const broadcastAction = useCallback(
    (rawAction: GameAction, requestedId?: string) => {
      const cur = stateRef.current;
      if (!cur) return false;
      const actionId = requestedId ?? `act-${playerId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      if (seenActionsRef.current.has(actionId)) return false;
      const action = prepareAction(rawAction, cur, actionId);
      const next = reduceGameState(cur, action);
      if (next === cur) return false;

      const client = clientRef.current;
      // The coordinator orders online actions so two trades cannot spend the same cash
      // or transfer the same property in different orders on different devices.
      if (!isCoordinatorRef.current) {
        if (!client?.connected) return false;
        const msg: WireAction = { type: 'ACTION_REQUEST', actionId, action };
        client.publish(topicsRef.current.actions, JSON.stringify(msg), { qos: 0, retain: false });
        return true;
      }

      seenActionsRef.current.add(actionId);
      if (seenActionsRef.current.size > 200) {
        const first = seenActionsRef.current.values().next().value;
        if (first) seenActionsRef.current.delete(first);
      }
      stateRef.current = next;
      setGameState(next);
      setTimeout(() => {
        if (stateRef.current === next) persistState(next);
      }, 0);

      if (client && client.connected) {
        const msg: WireAction = { type: 'ACTION', actionId, action, version: next.version };
        client.publish(topicsRef.current.actions, JSON.stringify(msg), {
          qos: 0,
          retain: false,
        });
        if (isCoordinatorRef.current) {
          publishSnapshot(next, action.type === 'TRANSFER_HOST' || shouldPublishSnapshot(cur, next));
        }
      }
      return true;
    },
    [persistState, playerId, publishSnapshot]
  );

  const retryConnection = useCallback(() => {
    setErrorMsg(null);
    setConnStatus('connecting');
    setReconnectNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!roomCode || !playerId) return;
    let cancelled = false;
    let joinRetryTimer: ReturnType<typeof setInterval> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;
    let lastSyncRequestAt = 0;

    const cleanRoomCode = roomCode.toUpperCase();
    const topics = topicsFor(cleanRoomCode);
    topicsRef.current = topics;
    joinedRef.current = false;
    seenActionsRef.current.clear();
    lastSeenRef.current.clear();

    const savedRaw = localStorage.getItem(`${STORAGE_PREFIX}${cleanRoomCode}`);
    let restoredHost = false;
    if (savedRaw) {
      try {
        const parsed = JSON.parse(savedRaw) as GameState;
        if (parsed.players.some((p) => p.id === playerId && p.isHost)) {
          restoredHost = true;
        }
      } catch {
        // Ignore malformed cache
      }
    }

    const startAsCreator = isHostIntent || restoredHost;
    isCoordinatorRef.current = startAsCreator;

    async function connectBroker() {
      const mqttMod = await import('mqtt');
      if (cancelled) return;

      const connectFn = mqttMod.connect ?? mqttMod.default?.connect;
      setIsCoordinator(startAsCreator);

      if (startAsCreator) {
        let initialState: GameState | null = null;
        if (savedRaw) {
          try {
            const parsed = JSON.parse(savedRaw) as GameState;
            if (parsed.roomCode === cleanRoomCode) {
              initialState = {
                ...parsed,
                players: parsed.players.map((p) =>
                  p.id === playerId ? { ...p, connected: true } : p
                ),
              };
            }
          } catch {
            initialState = null;
          }
        }
        if (!initialState) {
          const hostPlayer: Player = {
            id: playerId,
            name: playerName || 'Host',
            colorId: playerColorId || 'sky',
            isHost: true,
            isBot: false,
            connected: true,
            cash: 1500,
            position: 0,
            inPrison: false,
            prisonTurns: 0,
            skipTurns: 0,
            getOutOfPrisonCards: 0,
            bankrupt: false,
          };
          initialState = createInitialGameState(cleanRoomCode, hostPlayer);
        }

        joinedRef.current = true;
        stateRef.current = initialState;
        setGameState(initialState);
        persistState(initialState);
      } else {
        setConnStatus('connecting');
        setErrorMsg(null);
      }

      const client = connectFn(MQTT_BROKER, {
        clientId: `bh-${playerId}-${Math.random().toString(36).slice(2, 6)}`,
        clean: true,
        connectTimeout: 8000,
        reconnectPeriod: 2000,
        keepalive: 15,
        will: {
          topic: topics.presence,
          payload: JSON.stringify({ playerId, ts: Date.now(), offline: true } satisfies WirePresence),
          qos: 0,
          retain: false,
        },
      });
      clientRef.current = client;

      const requestRoomState = () => {
        if (!client.connected) return;
        const req: WireJoinReq = {
          type: 'JOIN_REQ',
          player: {
            id: playerId,
            name: playerName || 'Player',
            colorId: playerColorId || 'gold',
          },
        };
        client.publish(topics.join, JSON.stringify(req), { qos: 0, retain: false });
      };

      client.on('connect', () => {
        if (cancelled) return;
        lastSeenRef.current.set(playerId, Date.now());

        client.subscribe(
          [topics.actions, topics.snapshot, topics.join, topics.events, topics.presence],
          { qos: 0 },
          () => {
            const sendHeartbeat = () => {
              if (!client.connected) return;
              lastSeenRef.current.set(playerId, Date.now());
              const hb: WirePresence = { playerId, ts: Date.now() };
              client.publish(topics.presence, JSON.stringify(hb), { qos: 0, retain: false });
            };
            sendHeartbeat();
            if (heartbeatTimer) clearInterval(heartbeatTimer);
            heartbeatTimer = setInterval(sendHeartbeat, 2000);

            if (isCoordinatorRef.current) {
              setConnStatus('connected');
              setErrorMsg(null);
              if (stateRef.current) {
                publishSnapshot(stateRef.current, true);
              }
            } else {
              requestRoomState();
              if (joinedRef.current) return;
              const sendJoinReq = () => {
                if (!joinedRef.current) requestRoomState();
              };

              if (joinRetryTimer) clearInterval(joinRetryTimer);
              joinRetryTimer = setInterval(sendJoinReq, 1200);

              if (timeoutTimer) clearTimeout(timeoutTimer);
              timeoutTimer = setTimeout(() => {
                if (!cancelled && !joinedRef.current) {
                  setErrorMsg(
                    'Room not found or all players left. Check the room link or create a new room.'
                  );
                  setConnStatus('error');
                }
              }, 9500);
            }
          }
        );
      });

      client.on('message', (topic, buffer) => {
        if (cancelled) return;
        try {
          const raw = JSON.parse(buffer.toString());

          if (topic === topics.presence) {
            const pres = raw as WirePresence;
            if (pres.offline) {
              lastSeenRef.current.delete(pres.playerId);
            } else {
              lastSeenRef.current.set(pres.playerId, Date.now());
            }
            return;
          }

          // The coordinator admits players and sends them the latest room state.
          if (topic === topics.join) {
            const req = raw as WireJoinReq;
            const cur = stateRef.current;
            if (!cur || !joinedRef.current) return;

            lastSeenRef.current.set(req.player.id, Date.now());
            const existing = cur.players.find((p) => p.id === req.player.id);

            if (!existing && cur.status !== 'lobby') {
              if (isCoordinatorRef.current) {
                const err: WireError = {
                  type: 'EVENT_ERROR',
                  targetPlayerId: req.player.id,
                  message: 'Game has already started in this room.',
                };
                client.publish(topics.events, JSON.stringify(err), { qos: 0, retain: false });
              }
              return;
            }

            if (!existing && cur.players.length >= cur.settings.maxPlayers) {
              if (isCoordinatorRef.current) {
                const err: WireError = {
                  type: 'EVENT_ERROR',
                  targetPlayerId: req.player.id,
                  message: 'This room is currently full.',
                };
                client.publish(topics.events, JSON.stringify(err), { qos: 0, retain: false });
              }
              return;
            }

            if (isCoordinatorRef.current) {
              if (existing && existing.connected) {
                publishSnapshot(cur, true);
              } else {
                broadcastAction({ type: 'JOIN_PLAYER', player: req.player });
              }
            }
            return;
          }

          // Apply committed actions in coordinator order.
          if (topic === topics.actions) {
            const msg = raw as WireAction;
            if (msg.type === 'ACTION_REQUEST') {
              if (isCoordinatorRef.current) broadcastAction(msg.action, msg.actionId);
              return;
            }
            if (msg.type !== 'ACTION') return;
            const cur = stateRef.current;
            if (!cur) return;
            if (msg.version !== undefined && msg.version > cur.version + 1) {
              const now = Date.now();
              if (now - lastSyncRequestAt >= 1000) {
                lastSyncRequestAt = now;
                requestRoomState();
              }
              return;
            }
            if (msg.version !== undefined && msg.version <= cur.version) return;
            if (seenActionsRef.current.has(msg.actionId)) return;
            seenActionsRef.current.add(msg.actionId);
            if (seenActionsRef.current.size > 200) {
              const first = seenActionsRef.current.values().next().value;
              if (first) seenActionsRef.current.delete(first);
            }

            const next = reduceGameState(cur, msg.action);
            if (next !== cur) {
              stateRef.current = next;
              const hasMe = next.players.some((p) => p.id === playerId);
              if (joinedRef.current || hasMe) {
                if (!joinedRef.current && hasMe) {
                  joinedRef.current = true;
                  if (joinRetryTimer) clearInterval(joinRetryTimer);
                  if (timeoutTimer) clearTimeout(timeoutTimer);
                  setConnStatus('connected');
                  setErrorMsg(null);
                }
                setGameState(next);
              }
              setTimeout(() => {
                if (stateRef.current === next) persistState(next);
              }, 0);
              if (isCoordinatorRef.current) {
                publishSnapshot(next, shouldPublishSnapshot(cur, next));
              }
            }
            return;
          }

          // Retained snapshot from broker for initial join / refresh
          if (topic === topics.snapshot) {
            const msg = raw as WireSnapshot;
            if (msg.type === 'SNAPSHOT') {
              const cur = stateRef.current;
              const hasMe = msg.state.players.some((p) => p.id === playerId);
              if (hasMe) {
                if (!joinedRef.current) {
                  joinedRef.current = true;
                  if (joinRetryTimer) clearInterval(joinRetryTimer);
                  if (timeoutTimer) clearTimeout(timeoutTimer);
                  setConnStatus('connected');
                  setErrorMsg(null);
                  const now = Date.now();
                  msg.state.players.forEach((p) => {
                    if (p.connected && !lastSeenRef.current.has(p.id)) {
                      lastSeenRef.current.set(p.id, now);
                    }
                  });
                }
                if (!cur || msg.state.version > cur.version) {
                  stateRef.current = msg.state;
                  setGameState(msg.state);
                  persistState(msg.state);
                }
              } else if (!cur && msg.state.status === 'lobby') {
                // Pre-load lobby state silently so incoming JOIN_PLAYER actions apply immediately
                stateRef.current = msg.state;
                const now = Date.now();
                msg.state.players.forEach((p) => {
                  if (p.connected && !lastSeenRef.current.has(p.id)) {
                    lastSeenRef.current.set(p.id, now);
                  }
                });
              }
            }
            return;
          }

          if (topic === topics.events) {
            const msg = raw as WireError;
            if (msg.type === 'EVENT_ERROR' && msg.targetPlayerId === playerId) {
              if (joinRetryTimer) clearInterval(joinRetryTimer);
              if (timeoutTimer) clearTimeout(timeoutTimer);
              setErrorMsg(msg.message);
              setConnStatus('error');
            }
          }
        } catch {
          // Ignore malformed payloads
        }
      });

      client.on('error', () => {
        if (!cancelled && startAsCreator && !stateRef.current) {
          setConnStatus('local');
        }
      });
    }

    connectBroker();

    return () => {
      cancelled = true;
      if (joinRetryTimer) clearInterval(joinRetryTimer);
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (timeoutTimer) clearTimeout(timeoutTimer);
      clientRef.current?.end(true);
      clientRef.current = null;
    };
  }, [
    roomCode,
    playerId,
    playerName,
    playerColorId,
    isHostIntent,
    reconnectNonce,
    broadcastAction,
    persistState,
    publishSnapshot,
  ]);

  const gameStatus = gameState?.status;
  const hasGame = Boolean(gameState);

  // Dynamic Coordinator Election (anyone with a healthy connection can manage timers & bots; if creator lags/drops, next player takes over seamlessly)
  useEffect(() => {
    if (!hasGame) return;

    const electTimer = setInterval(() => {
      const cur = stateRef.current;
      if (!cur || !clientRef.current?.connected) return;

      const now = Date.now();
      const onlineHumans = cur.players.filter(
        (p) =>
          !p.isBot &&
          !p.isLocal &&
          (p.id === playerId || now - (lastSeenRef.current.get(p.id) ?? 0) <= 12000)
      );

      // Prefer the current host if online; otherwise elect the first online human player
      const currentHostOnline = onlineHumans.find((p) => p.isHost);
      const elected = currentHostOnline ?? onlineHumans[0];
      const amCoord = Boolean(elected && elected.id === playerId);

      if (amCoord !== isCoordinatorRef.current) {
        isCoordinatorRef.current = amCoord;
        setIsCoordinator(amCoord);
        if (amCoord && !currentHostOnline) {
          const oldHost = cur.players.find((p) => p.isHost);
          broadcastAction({
            type: 'TRANSFER_HOST',
            newHostId: playerId,
            disconnectedId: oldHost?.id,
          });
        }
      }
    }, 2000);

    return () => clearInterval(electTimer);
  }, [hasGame, playerId, broadcastAction]);

  // Coordinator handles 30s turn timeout, 7s auction finish, and AI bots using its OWN local clock (immune to clock skew!)
  const auctionClockRef = useRef<{ key: string; deadline: number } | null>(null);
  const turnClockRef = useRef<{ key: string; deadline: number } | null>(null);

  useEffect(() => {
    if (!isCoordinator || gameStatus !== 'playing') return;

    let lastBotTick = 0;
    const timer = setInterval(() => {
      const cur = stateRef.current;
      if (!cur || cur.status !== 'playing' || !isCoordinatorRef.current) return;

      if (boardAnimatingRef.current) {
        turnClockRef.current = null;
        auctionClockRef.current = null;
        return;
      }

      const now = Date.now();

      if (cur.phase === 'auction' && cur.auction?.active) {
        turnClockRef.current = null;
        const aKey = `${cur.auction.tileIndex}-${cur.auction.currentBid}-${cur.auction.highestBidderId ?? 'none'}`;
        if (!auctionClockRef.current || auctionClockRef.current.key !== aKey) {
          auctionClockRef.current = { key: aKey, deadline: now + 7000 };
        }
        if (now >= auctionClockRef.current.deadline) {
          auctionClockRef.current = null;
          broadcastAction({ type: 'FINALIZE_AUCTION', expectedVersion: cur.version });
          return;
        }
      } else {
        auctionClockRef.current = null;
        const tKey = getTurnClockKey(cur);
        if (tKey) {
          if (!turnClockRef.current || turnClockRef.current.key !== tKey) {
            turnClockRef.current = { key: tKey, deadline: now + 30000 };
          }
          if (now >= turnClockRef.current.deadline) {
            turnClockRef.current = null;
            broadcastAction({ type: 'TURN_TIMEOUT', expectedVersion: cur.version });
            return;
          }
        } else {
          turnClockRef.current = null;
        }
      }

      if (now - lastBotTick >= 550) {
        lastBotTick = now;
        const botAction = computeBotAction(cur);
        if (botAction) {
          broadcastAction(botAction);
        }
      }
    }, 150);

    return () => clearInterval(timer);
  }, [isCoordinator, gameStatus, broadcastAction, boardAnimatingRef]);

  return {
    gameState,
    connStatus,
    errorMsg,
    isHostMode: isCoordinator,
    dispatch: broadcastAction,
    retryConnection,
  };
}

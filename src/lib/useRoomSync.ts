'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { MqttClient } from 'mqtt';
import { computeBotAction } from '@/lib/bot';
import { createInitialGameState, reduceGameState } from '@/lib/engine';
import { GameAction, GameState, Player } from '@/types/game';

type WireToHost =
  | { type: 'JOIN'; player: { id: string; name: string; colorId: string } }
  | { type: 'ACTION'; action: GameAction };

type WireFromHost =
  | { type: 'STATE_SYNC'; state: GameState }
  | { type: 'EVENT_ERROR'; targetPlayerId: string; message: string };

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
}

const STORAGE_PREFIX = 'bankalhaz_room_';
const BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
];

function topicsFor(roomCode: string) {
  const clean = roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const base = `bankalhaz/v3/room/${clean}`;
  return {
    state: `${base}/state`,
    snapshot: `${base}/snapshot`,
    events: `${base}/events`,
    toHost: `${base}/to-host`,
    presence: `${base}/presence`,
  };
}

export function useRoomSync({
  roomCode,
  playerId,
  playerName,
  playerColorId,
  isHostIntent,
}: UseRoomSyncOptions) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [connStatus, setConnStatus] = useState<ConnectionStatus>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isHostMode, setIsHostMode] = useState(isHostIntent);
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const stateRef = useRef<GameState | null>(null);
  const isHostRef = useRef<boolean>(isHostIntent);
  const clientRef = useRef<MqttClient | null>(null);
  const topicsRef = useRef(topicsFor(roomCode));
  const joinedRef = useRef(false);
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

  const broadcastState = useCallback((next: GameState, forceSnapshot = false) => {
    const client = clientRef.current;
    if (!client || !client.connected) return;
    const payload: WireFromHost = { type: 'STATE_SYNC', state: next };
    const encoded = JSON.stringify(payload);
    client.publish(topicsRef.current.state, encoded, { qos: 0, retain: false });

    const now = Date.now();
    if (forceSnapshot || next.status === 'lobby' || now - lastSnapshotAtRef.current >= 3000) {
      lastSnapshotAtRef.current = now;
      client.publish(topicsRef.current.snapshot, encoded, { qos: 0, retain: true });
    }
  }, []);

  const publishHostError = useCallback((targetPlayerId: string, message: string) => {
    const client = clientRef.current;
    if (client && client.connected) {
      const payload: WireFromHost = { type: 'EVENT_ERROR', targetPlayerId, message };
      client.publish(topicsRef.current.events, JSON.stringify(payload), {
        qos: 1,
        retain: false,
      });
    }
  }, []);

  const commitHostState = useCallback(
    (next: GameState, forceSnapshot = false) => {
      stateRef.current = next;
      setGameState(next);
      broadcastState(next, forceSnapshot);
      setTimeout(() => persistState(next), 0);
    },
    [broadcastState, persistState]
  );

  const dispatch = useCallback(
    (action: GameAction) => {
      if (isHostRef.current) {
        const cur = stateRef.current;
        if (!cur) return;
        const next = reduceGameState(cur, action);
        if (next !== cur) {
          commitHostState(next, next.status === 'lobby');
        }
      } else {
        const cur = stateRef.current;
        if (cur && action.type !== 'ROLL_DICE' && action.type !== 'START_GAME') {
          const optimistic = reduceGameState(cur, action);
          if (optimistic !== cur) {
            stateRef.current = optimistic;
            setGameState(optimistic);
          }
        }
        const client = clientRef.current;
        if (client && client.connected) {
          const payload: WireToHost = { type: 'ACTION', action };
          client.publish(topicsRef.current.toHost, JSON.stringify(payload), {
            qos: 0,
            retain: false,
          });
        }
      }
    },
    [commitHostState]
  );

  const retryConnection = useCallback(() => {
    setErrorMsg(null);
    setConnStatus('connecting');
    setReconnectNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!roomCode || !playerId) return;
    let cancelled = false;
    let brokerIdx = 0;
    let joinRetryTimer: ReturnType<typeof setInterval> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanRoomCode = roomCode.toUpperCase();
    const topics = topicsFor(cleanRoomCode);
    topicsRef.current = topics;
    joinedRef.current = false;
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

    const initialHostFlag = isHostIntent || restoredHost;
    isHostRef.current = initialHostFlag;

    async function connectBroker() {
      const mqttMod = await import('mqtt');
      if (cancelled) return;

      const connectFn = mqttMod.connect ?? mqttMod.default?.connect;
      setIsHostMode(initialHostFlag);

      if (initialHostFlag) {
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

        stateRef.current = initialState;
        setGameState(initialState);
        persistState(initialState);
      } else {
        setConnStatus('connecting');
        setErrorMsg(null);
      }

      const tryConnect = (idx: number) => {
        if (cancelled) return;
        const url = BROKERS[idx];
        const client = connectFn(url, {
          clientId: `bh-${playerId}-${Math.random().toString(36).slice(2, 6)}`,
          clean: true,
          connectTimeout: 6000,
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

        let connectedOnce = false;
        const connectFailTimer = setTimeout(() => {
          if (!connectedOnce && !cancelled && idx + 1 < BROKERS.length) {
            client.end(true);
            tryConnect(idx + 1);
          }
        }, 5500);

        const handleHostActionOrJoin = (msg: WireToHost) => {
          const cur = stateRef.current;
          if (!cur) return;

          if (msg.type === 'JOIN') {
            lastSeenRef.current.set(msg.player.id, Date.now());
            const existing = cur.players.find((p) => p.id === msg.player.id);
            if (existing) {
              const updated: GameState = {
                ...cur,
                players: cur.players.map((p) =>
                  p.id === existing.id ? { ...p, connected: true } : p
                ),
                version: cur.version + 1,
              };
              commitHostState(updated, true);
              return;
            }

            if (cur.status !== 'lobby') {
              publishHostError(msg.player.id, 'Game has already started in this room.');
              return;
            }

            if (cur.players.length >= cur.settings.maxPlayers) {
              publishHostError(msg.player.id, 'This room is currently full.');
              return;
            }

            const newPlayer: Player = {
              id: msg.player.id,
              name: msg.player.name.trim().slice(0, 18) || `Player ${cur.players.length + 1}`,
              colorId: msg.player.colorId || 'gold',
              isHost: false,
              isBot: false,
              connected: true,
              cash: cur.settings.startingCash,
              position: 0,
              inPrison: false,
              prisonTurns: 0,
              skipTurns: 0,
              getOutOfPrisonCards: 0,
              bankrupt: false,
            };

            const updated: GameState = {
              ...cur,
              players: [...cur.players, newPlayer],
              logs: [
                {
                  id: `log-${Date.now()}`,
                  timestamp: Date.now(),
                  text: `${newPlayer.name} joined the room`,
                  tone: 'good' as const,
                },
                ...cur.logs,
              ].slice(0, 25),
              version: cur.version + 1,
            };
            commitHostState(updated, true);
          } else if (msg.type === 'ACTION') {
            const next = reduceGameState(cur, msg.action);
            if (next !== cur) {
              commitHostState(next, next.status === 'lobby');
            }
          }
        };

        client.on('connect', () => {
          if (cancelled) return;
          connectedOnce = true;
          clearTimeout(connectFailTimer);
          lastSeenRef.current.set(playerId, Date.now());

          // Everyone subscribes to all room channels so ANY player can seamlessly become Host if the current Host drops!
          client.subscribe(
            [topics.state, topics.snapshot, topics.events, topics.toHost, topics.presence],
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

              if (isHostRef.current) {
                setConnStatus('connected');
                setErrorMsg(null);
                if (stateRef.current) {
                  broadcastState(stateRef.current, true);
                }
              } else {
                const sendJoin = () => {
                  if (!client.connected || joinedRef.current) return;
                  const joinMsg: WireToHost = {
                    type: 'JOIN',
                    player: {
                      id: playerId,
                      name: playerName || 'Player',
                      colorId: playerColorId || 'gold',
                    },
                  };
                  client.publish(topics.toHost, JSON.stringify(joinMsg), {
                    qos: 0,
                    retain: false,
                  });
                };

                sendJoin();
                if (joinRetryTimer) clearInterval(joinRetryTimer);
                joinRetryTimer = setInterval(sendJoin, 1500);

                if (timeoutTimer) clearTimeout(timeoutTimer);
                timeoutTimer = setTimeout(() => {
                  if (!cancelled && !joinedRef.current) {
                    setErrorMsg(
                      'Host did not respond. Make sure your friend is currently inside this room, then try again.'
                    );
                    setConnStatus('error');
                  }
                }, 11000);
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

            if (isHostRef.current && topic === topics.toHost) {
              handleHostActionOrJoin(raw as WireToHost);
              return;
            }

            if (!isHostRef.current && (topic === topics.state || topic === topics.snapshot)) {
              const msg = raw as WireFromHost;
              if (msg.type === 'STATE_SYNC') {
                const hasMe = msg.state.players.some((p) => p.id === playerId);
                if (hasMe) {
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
                  stateRef.current = msg.state;
                  setGameState(msg.state);
                }
              }
              return;
            }

            if (!isHostRef.current && topic === topics.events) {
              const msg = raw as WireFromHost;
              if (msg.type === 'EVENT_ERROR' && msg.targetPlayerId === playerId) {
                if (joinRetryTimer) clearInterval(joinRetryTimer);
                if (timeoutTimer) clearTimeout(timeoutTimer);
                setErrorMsg(msg.message);
                setConnStatus('error');
              }
            }
          } catch {
            // Ignore malformed messages
          }
        });

        client.on('error', () => {
          if (cancelled) return;
          if (!connectedOnce && brokerIdx + 1 < BROKERS.length) {
            brokerIdx++;
            client.end(true);
            tryConnect(brokerIdx);
          } else if (isHostRef.current) {
            setConnStatus('local');
          }
        });
      };

      tryConnect(brokerIdx);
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
    broadcastState,
    commitHostState,
    persistState,
    publishHostError,
  ]);

  const gameStatus = gameState?.status;

  // Automatic Host Failover: if current Host goes offline, next online human player takes over automatically!
  useEffect(() => {
    if (!gameState || isHostRef.current) return;

    const failoverTimer = setInterval(() => {
      const cur = stateRef.current;
      if (!cur || isHostRef.current) return;

      const currentHost = cur.players.find((p) => p.isHost);
      const now = Date.now();
      const hostSeenAt = currentHost ? lastSeenRef.current.get(currentHost.id) ?? 0 : 0;
      const hostOffline = !currentHost || now - hostSeenAt > 6500;

      if (!hostOffline) return;

      // Pick the first online human player (seen within last 6.5s) to become the new Host
      const candidate = cur.players.find(
        (p) =>
          !p.isBot &&
          !p.isLocal &&
          (p.id === playerId || now - (lastSeenRef.current.get(p.id) ?? 0) <= 6500)
      );

      if (candidate?.id === playerId) {
        isHostRef.current = true;
        setIsHostMode(true);
        const migrated = reduceGameState(cur, {
          type: 'TRANSFER_HOST',
          newHostId: playerId,
          disconnectedId: currentHost?.id,
        });
        commitHostState(migrated, true);
      }
    }, 1500);

    return () => clearInterval(failoverTimer);
  }, [gameState, playerId, commitHostState]);

  // Active Host/Coordinator runs: 30s turn timeout + 7s auction countdown + AI bots
  useEffect(() => {
    if (!isHostMode || gameStatus !== 'playing') return;

    let lastBotTick = 0;
    const timer = setInterval(() => {
      const cur = stateRef.current;
      if (!cur || cur.status !== 'playing' || !isHostRef.current) return;

      const now = Date.now();

      if (cur.phase === 'auction' && cur.auction?.active && now >= cur.auction.endsAt) {
        const next = reduceGameState(cur, { type: 'FINALIZE_AUCTION' });
        if (next !== cur) commitHostState(next);
        return;
      }

      if (cur.phase !== 'auction' && cur.turnEndsAt && now >= cur.turnEndsAt) {
        const next = reduceGameState(cur, { type: 'TURN_TIMEOUT' });
        if (next !== cur) commitHostState(next);
        return;
      }

      if (now - lastBotTick >= 550) {
        lastBotTick = now;
        const botAction = computeBotAction(cur);
        if (botAction) {
          const next = reduceGameState(cur, botAction);
          if (next !== cur) commitHostState(next);
        }
      }
    }, 150);

    return () => clearInterval(timer);
  }, [isHostMode, gameStatus, commitHostState]);

  return {
    gameState,
    connStatus,
    errorMsg,
    isHostMode,
    dispatch,
    retryConnection,
  };
}

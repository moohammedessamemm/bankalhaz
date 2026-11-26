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
  const base = `bankalhaz/v2/room/${clean}`;
  return {
    state: `${base}/state`,
    events: `${base}/events`,
    toHost: `${base}/to-host`,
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
  const clientRef = useRef<MqttClient | null>(null);
  const topicsRef = useRef(topicsFor(roomCode));
  const joinedRef = useRef(false);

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

  const broadcastState = useCallback((next: GameState, retain = false) => {
    const client = clientRef.current;
    if (client && client.connected) {
      const payload: WireFromHost = { type: 'STATE_SYNC', state: next };
      client.publish(topicsRef.current.state, JSON.stringify(payload), {
        qos: 0,
        retain,
      });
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
    (next: GameState, retain = false) => {
      stateRef.current = next;
      setGameState(next);
      broadcastState(next, retain);
      // Persist asynchronously so storage write never delays network broadcast
      setTimeout(() => persistState(next), 0);
    },
    [broadcastState, persistState]
  );

  const dispatch = useCallback(
    (action: GameAction) => {
      if (isHostMode) {
        const cur = stateRef.current;
        if (!cur) return;
        const next = reduceGameState(cur, action);
        if (next !== cur) {
          commitHostState(next, next.status === 'lobby');
        }
      } else {
        // Optimistic instant UI update for deterministic actions (everything except random rolls/start)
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
    [commitHostState, isHostMode]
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
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanRoomCode = roomCode.toUpperCase();
    const topics = topicsFor(cleanRoomCode);
    topicsRef.current = topics;
    joinedRef.current = false;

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

    const actingAsHost = isHostIntent || restoredHost;

    async function connectBroker() {
      const mqttMod = await import('mqtt');
      if (cancelled) return;

      const connectFn = mqttMod.connect ?? mqttMod.default?.connect;
      setIsHostMode(actingAsHost);

      if (actingAsHost) {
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
          keepalive: 25,
        });
        clientRef.current = client;

        let connectedOnce = false;

        const connectFailTimer = setTimeout(() => {
          if (!connectedOnce && !cancelled && idx + 1 < BROKERS.length) {
            client.end(true);
            tryConnect(idx + 1);
          }
        }, 5500);

        client.on('connect', () => {
          if (cancelled) return;
          connectedOnce = true;
          clearTimeout(connectFailTimer);

          if (actingAsHost) {
            setConnStatus('connected');
            setErrorMsg(null);
            client.subscribe(topics.toHost, { qos: 0 }, () => {
              if (stateRef.current) {
                broadcastState(stateRef.current, true);
              }
            });
          } else {
            client.subscribe([topics.state, topics.events], { qos: 1 }, () => {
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
                  qos: 1,
                  retain: false,
                });
              };

              sendJoin();
              if (joinRetryTimer) clearInterval(joinRetryTimer);
              joinRetryTimer = setInterval(sendJoin, 2000);

              if (timeoutTimer) clearTimeout(timeoutTimer);
              timeoutTimer = setTimeout(() => {
                if (!cancelled && !joinedRef.current) {
                  setErrorMsg(
                    'Host did not respond. Make sure your friend is currently inside this room, then try again.'
                  );
                  setConnStatus('error');
                }
              }, 11000);
            });
          }
        });

        client.on('message', (topic, buffer) => {
          if (cancelled) return;
          try {
            const raw = JSON.parse(buffer.toString());

            if (actingAsHost && topic === topics.toHost) {
              const msg = raw as WireToHost;
              const cur = stateRef.current;
              if (!cur) return;

              if (msg.type === 'JOIN') {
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
                  ].slice(0, 60),
                  version: cur.version + 1,
                };
                commitHostState(updated, true);
              } else if (msg.type === 'ACTION') {
                const next = reduceGameState(cur, msg.action);
                if (next !== cur) {
                  commitHostState(next, next.status === 'lobby');
                }
              }
            }

            if (!actingAsHost && topic === topics.state) {
              const msg = raw as WireFromHost;
              if (msg.type === 'STATE_SYNC') {
                const hasMe = msg.state.players.some((p) => p.id === playerId);
                if (hasMe) {
                  joinedRef.current = true;
                  if (joinRetryTimer) clearInterval(joinRetryTimer);
                  if (timeoutTimer) clearTimeout(timeoutTimer);
                  setConnStatus('connected');
                  setErrorMsg(null);
                  stateRef.current = msg.state;
                  setGameState(msg.state);
                }
              }
            }

            if (!actingAsHost && topic === topics.events) {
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
          } else if (actingAsHost) {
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

  // Host handles auction countdown (fast 250ms tick) + AI bot turns automatically
  useEffect(() => {
    if (!isHostMode || gameStatus !== 'playing') return;

    let lastBotTick = 0;
    const timer = setInterval(() => {
      const cur = stateRef.current;
      if (!cur || cur.status !== 'playing') return;

      const now = Date.now();
      if (cur.phase === 'auction' && cur.auction?.active && now >= cur.auction.endsAt) {
        const next = reduceGameState(cur, { type: 'FINALIZE_AUCTION' });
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

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type Peer from 'peerjs';
import type { DataConnection } from 'peerjs';
import { computeBotAction } from '@/lib/bot';
import { createInitialGameState, reduceGameState } from '@/lib/engine';
import { GameAction, GameState, Player } from '@/types/game';

type WireMessage =
  | { type: 'JOIN'; player: { id: string; name: string; colorId: string } }
  | { type: 'STATE_SYNC'; state: GameState }
  | { type: 'ACTION'; action: GameAction }
  | { type: 'ERROR'; message: string };

export type ConnectionStatus = 'connecting' | 'connected' | 'local' | 'error';

interface UseRoomSyncOptions {
  roomCode: string;
  playerId: string;
  playerName: string;
  playerColorId: string;
  isHostIntent: boolean;
}

const STORAGE_PREFIX = 'bankalhaz_room_';

function hostPeerId(roomCode: string): string {
  return `bankalhaz-v1-room-${roomCode.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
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

  const stateRef = useRef<GameState | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const guestConnsRef = useRef<Map<string, DataConnection>>(new Map());
  const hostConnRef = useRef<DataConnection | null>(null);

  const persistState = useCallback(
    (s: GameState) => {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${roomCode.toUpperCase()}`, JSON.stringify(s));
      } catch {
        // Ignore storage quota errors
      }
    },
    [roomCode]
  );

  const broadcastState = useCallback((next: GameState) => {
    guestConnsRef.current.forEach((conn) => {
      if (conn.open) {
        conn.send({ type: 'STATE_SYNC', state: next } satisfies WireMessage);
      }
    });
  }, []);

  const commitHostState = useCallback(
    (next: GameState) => {
      stateRef.current = next;
      setGameState(next);
      persistState(next);
      broadcastState(next);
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
          commitHostState(next);
        }
      } else {
        const conn = hostConnRef.current;
        if (conn && conn.open) {
          conn.send({ type: 'ACTION', action } satisfies WireMessage);
        }
      }
    },
    [commitHostState, isHostMode]
  );

  useEffect(() => {
    if (!roomCode || !playerId) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanRoomCode = roomCode.toUpperCase();
    const savedRaw = localStorage.getItem(`${STORAGE_PREFIX}${cleanRoomCode}`);
    let restoredHost = false;

    if (savedRaw) {
      try {
        const parsed = JSON.parse(savedRaw) as GameState;
        if (parsed.players.some((p) => p.id === playerId && p.isHost)) {
          restoredHost = true;
        }
      } catch {
        // Ignore malformed storage
      }
    }

    const actingAsHost = isHostIntent || restoredHost;
    const guestConns = guestConnsRef.current;

    async function initPeer() {
      const { default: PeerClass } = await import('peerjs');
      if (cancelled) return;

      setIsHostMode(actingAsHost);

      const peerOptions = {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      };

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
            name: playerName || 'المضيف',
            colorId: playerColorId || 'sky',
            isHost: true,
            isBot: false,
            connected: true,
            cash: 1500,
            position: 0,
            inPrison: false,
            prisonTurns: 0,
            getOutOfPrisonCards: 0,
            bankrupt: false,
          };
          initialState = createInitialGameState(cleanRoomCode, hostPlayer);
        }

        stateRef.current = initialState;
        setGameState(initialState);
        persistState(initialState);

        const peer = new PeerClass(hostPeerId(cleanRoomCode), peerOptions);
        peerRef.current = peer;

        peer.on('open', () => {
          if (!cancelled) {
            setConnStatus('connected');
            setErrorMsg(null);
          }
        });

        peer.on('connection', (conn) => {
          conn.on('data', (raw) => {
            const msg = raw as WireMessage;
            const cur = stateRef.current;
            if (!cur) return;

            if (msg.type === 'JOIN') {
              guestConns.set(msg.player.id, conn);
              const existing = cur.players.find((p) => p.id === msg.player.id);

              if (existing) {
                const updated: GameState = {
                  ...cur,
                  players: cur.players.map((p) =>
                    p.id === existing.id ? { ...p, connected: true } : p
                  ),
                  version: cur.version + 1,
                };
                commitHostState(updated);
                return;
              }

              if (cur.status !== 'lobby') {
                conn.send({
                  type: 'ERROR',
                  message: 'اللعبة بدأت بالفعل في هذه الغرفة',
                } satisfies WireMessage);
                return;
              }

              if (cur.players.length >= cur.settings.maxPlayers) {
                conn.send({
                  type: 'ERROR',
                  message: 'الغرفة ممتلئة حالياً',
                } satisfies WireMessage);
                return;
              }

              const newPlayer: Player = {
                id: msg.player.id,
                name: msg.player.name.trim().slice(0, 18) || `لاعب ${cur.players.length + 1}`,
                colorId: msg.player.colorId || 'gold',
                isHost: false,
                isBot: false,
                connected: true,
                cash: cur.settings.startingCash,
                position: 0,
                inPrison: false,
                prisonTurns: 0,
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
                    textAr: `انضم ${newPlayer.name} إلى الغرفة`,
                    textEn: `${newPlayer.name} joined the room`,
                    tone: 'good' as const,
                  },
                  ...cur.logs,
                ].slice(0, 60),
                version: cur.version + 1,
              };
              commitHostState(updated);
            } else if (msg.type === 'ACTION') {
              const next = reduceGameState(cur, msg.action);
              if (next !== cur) {
                commitHostState(next);
              }
            }
          });

          conn.on('close', () => {
            guestConns.forEach((c, pid) => {
              if (c === conn) {
                guestConns.delete(pid);
                const cur = stateRef.current;
                if (cur) {
                  const updated: GameState = {
                    ...cur,
                    players: cur.players.map((p) =>
                      p.id === pid ? { ...p, connected: false } : p
                    ),
                    version: cur.version + 1,
                  };
                  commitHostState(updated);
                }
              }
            });
          });
        });

        peer.on('error', (err) => {
          if (cancelled) return;
          if (err.type === 'unavailable-id') {
            retryTimer = setTimeout(() => {
              if (!cancelled) {
                peer.destroy();
                initPeer();
              }
            }, 1800);
          } else {
            setConnStatus('local');
          }
        });
      } else {
        // Guest joining host
        setConnStatus('connecting');
        const peer = new PeerClass(peerOptions);
        peerRef.current = peer;

        peer.on('open', () => {
          if (cancelled) return;
          const conn = peer.connect(hostPeerId(cleanRoomCode), { reliable: true });
          hostConnRef.current = conn;

          conn.on('open', () => {
            if (cancelled) return;
            setConnStatus('connected');
            setErrorMsg(null);
            conn.send({
              type: 'JOIN',
              player: {
                id: playerId,
                name: playerName || 'لاعب',
                colorId: playerColorId || 'gold',
              },
            } satisfies WireMessage);
          });

          conn.on('data', (raw) => {
            const msg = raw as WireMessage;
            if (msg.type === 'STATE_SYNC') {
              stateRef.current = msg.state;
              setGameState(msg.state);
            } else if (msg.type === 'ERROR') {
              setErrorMsg(msg.message);
              setConnStatus('error');
            }
          });

          conn.on('close', () => {
            if (!cancelled) {
              setConnStatus('connecting');
              retryTimer = setTimeout(() => {
                if (!cancelled) {
                  peer.destroy();
                  initPeer();
                }
              }, 2000);
            }
          });
        });

        peer.on('error', (err) => {
          if (cancelled) return;
          if (err.type === 'peer-unavailable') {
            setErrorMsg('الغرفة غير موجودة أو المضيف أغلق الاتصال. تأكد من فتح المضيف للغرفة.');
            setConnStatus('error');
          } else {
            setErrorMsg('تعذر الاتصال بالغرفة — جاري إعادة المحاولة...');
            retryTimer = setTimeout(() => {
              if (!cancelled) {
                peer.destroy();
                initPeer();
              }
            }, 2500);
          }
        });
      }
    }

    initPeer();

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      guestConns.clear();
      hostConnRef.current?.close();
      peerRef.current?.destroy();
    };
  }, [roomCode, playerId, playerName, playerColorId, isHostIntent, commitHostState, persistState]);

  const gameStatus = gameState?.status;

  // Host handles auction countdown + AI bot turns automatically
  useEffect(() => {
    if (!isHostMode || gameStatus !== 'playing') return;

    const timer = setInterval(() => {
      const cur = stateRef.current;
      if (!cur || cur.status !== 'playing') return;

      if (cur.phase === 'auction' && cur.auction?.active && Date.now() >= cur.auction.endsAt) {
        const next = reduceGameState(cur, { type: 'FINALIZE_AUCTION' });
        if (next !== cur) commitHostState(next);
        return;
      }

      const botAction = computeBotAction(cur);
      if (botAction) {
        const next = reduceGameState(cur, botAction);
        if (next !== cur) commitHostState(next);
      }
    }, 850);

    return () => clearInterval(timer);
  }, [isHostMode, gameStatus, commitHostState]);

  return {
    gameState,
    connStatus,
    errorMsg,
    isHostMode,
    dispatch,
  };
}

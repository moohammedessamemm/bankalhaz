'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  Bot,
  Building2,
  ClipboardList,
  Check,
  Copy,
  Crown,
  LogOut,
  MessageSquare,
  Palette,
  Send,
  Skull,
  UserPlus,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AuctionModal } from '@/components/AuctionModal';
import { DICE_ROLL_MS } from '@/components/Dice3D';
import { GameBoard } from '@/components/GameBoard';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { PropertiesModal } from '@/components/PropertiesModal';
import { PropertyPopover } from '@/components/PropertyPopover';
import { SettingsPanel } from '@/components/SettingsPanel';
import { TradeModal } from '@/components/TradeModal';
import { AVATAR_COLORS } from '@/data/avatars';
import { EN } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { getTrades } from '@/lib/engine';
import { soundFX } from '@/lib/sound';
import { useRoomSync } from '@/lib/useRoomSync';
import { GameState, TileData } from '@/types/game';

interface RoomClientProps {
  roomCode: string;
  isHostIntent: boolean;
}

interface BoardAnimation {
  rolled: boolean;
  movement?: { playerId: string; from: number; path: number[] };
}

function getBoardAnimation(previous: GameState, next: GameState): BoardAnimation | null {
  const rolled = next.rollSeq > previous.rollSeq;
  const player = next.players.find((p) => p.id === previous.players[previous.currentTurnIndex]?.id);
  const from = previous.players[previous.currentTurnIndex]?.position;
  if (!player || from === undefined || player.position === from) return rolled ? { rolled } : null;

  const length = getMap(next.settings.mapId).tiles.length;
  const forward = (player.position - from + length) % length;
  const backward = (from - player.position + length) % length;
  const card = next.lastCard?.action;
  const walksBackward = card?.type === 'MOVE_REL' && card.steps < 0 && backward <= 5;
  const steps = player.inPrison ? 0 : walksBackward ? backward : forward <= 14 ? forward : 0;
  const path = Array.from({ length: steps }, (_, index) =>
    (from + (walksBackward ? -1 : 1) * (index + 1) + length) % length
  );
  return { rolled, movement: { playerId: player.id, from, path } };
}

export function RoomClient({ roomCode, isHostIntent }: RoomClientProps) {
  const [muted, setMuted] = useState(false);
  const [identity, setIdentity] = useState<{
    id: string;
    name: string;
    colorId: string;
  } | null>(null);
  const [needNamePrompt, setNeedNamePrompt] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempColor, setTempColor] = useState('gold');

  const [selectedTile, setSelectedTile] = useState<TileData | null>(null);
  const [hoveredPlayerId, setHoveredPlayerId] = useState<string | null>(null);
  const [tradeView, setTradeView] = useState<'compose' | 'list' | null>(null);
  const [propertiesPlayerId, setPropertiesPlayerId] = useState<string | null>(null);
  const [showAppearance, setShowAppearance] = useState(false);
  const [localNameInput, setLocalNameInput] = useState('');
  const [showLocalAdd, setShowLocalAdd] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [previousGame, setPreviousGame] = useState<GameState | null>(null);
  const [boardAnimation, setBoardAnimation] = useState<BoardAnimation | null>(null);
  const [movementStep, setMovementStep] = useState(0);
  const boardAnimatingRef = useRef(false);
  const previousLogIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      let tabPlayerId = sessionStorage.getItem('bankalhaz_player_id');
      if (!tabPlayerId) {
        tabPlayerId = `p-${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('bankalhaz_player_id', tabPlayerId);
      }

      const savedName = localStorage.getItem('bankalhaz_player_name') || '';
      const savedColor =
        localStorage.getItem('bankalhaz_player_color') || (isHostIntent ? 'sky' : 'gold');

      if (!savedName && !isHostIntent) {
        setTempColor(savedColor);
        setNeedNamePrompt(true);
      } else {
        setIdentity({
          id: tabPlayerId,
          name: savedName || 'Host',
          colorId: savedColor,
        });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [isHostIntent]);

  const { gameState, connStatus, errorMsg, isHostMode, dispatch, retryConnection } = useRoomSync({
    roomCode,
    playerId: identity?.id ?? '',
    playerName: identity?.name ?? '',
    playerColorId: identity?.colorId ?? 'sky',
    isHostIntent,
    boardAnimatingRef,
  });

  if (gameState !== previousGame) {
    setPreviousGame(gameState);
    if (gameState?.status !== 'playing' || previousGame?.status !== 'playing') {
      setBoardAnimation(null);
      setMovementStep(0);
    } else {
      // Hold the landing actions in the same render that receives the roll result.
      const nextAnimation = getBoardAnimation(previousGame, gameState);
      if (nextAnimation) {
        setBoardAnimation(nextAnimation);
        setMovementStep(0);
      }
    }
  }

  useEffect(() => {
    if (!boardAnimation) return;
    boardAnimatingRef.current = true;
    if (boardAnimation.rolled) soundFX.playDice();
    const path = boardAnimation.movement?.path ?? [];
    let step = 0;
    let timer: ReturnType<typeof setTimeout>;
    const advance = () => {
      if (step === path.length) {
        setBoardAnimation(null);
        return;
      }
      step++;
      setMovementStep(step);
      soundFX.playStep();
      timer = setTimeout(advance, step === path.length ? 110 : 80);
    };
    timer = setTimeout(advance, boardAnimation.rolled ? DICE_ROLL_MS : 0);
    return () => {
      clearTimeout(timer);
      boardAnimatingRef.current = false;
    };
  }, [boardAnimation]);

  useEffect(() => {
    if (!gameState) return;
    const latestLog = gameState.logs[0];
    if (latestLog?.id === previousLogIdRef.current) return;
    const hadLog = previousLogIdRef.current !== undefined;
    previousLogIdRef.current = latestLog?.id;
    if (!hadLog || boardAnimation?.rolled) return;
    if (gameState.status === 'finished') soundFX.playWin();
    else if (latestLog?.text.includes('won the auction')) soundFX.playAuctionWon();
    else if (latestLog?.text.includes('built')) soundFX.playBuild();
    else if (/prison/i.test(latestLog?.text ?? '')) soundFX.playPrison();
    else if (latestLog?.text.includes('bid')) soundFX.playBid();
    else if (latestLog?.tone === 'good') soundFX.playCashIn();
    else if (latestLog?.tone === 'bad') soundFX.playCashOut();
  }, [gameState, boardAnimation]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    soundFX.muted = next;
  };

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/room/${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDispatch = dispatch;

  if (needNamePrompt) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-sky-400/25 bg-[#0b1836] p-6 shadow-2xl space-y-5">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-black text-white">{EN.brand}</h1>
            <p className="text-xs text-sky-300">
              {EN.roomCodeLabel}: <span className="font-mono font-bold">{roomCode}</span>
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300">{EN.yourName}</label>
            <input
              type="text"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              placeholder={EN.enterName}
              maxLength={18}
              className="w-full rounded-xl border border-sky-400/25 bg-[#071128] px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-300">{EN.chooseAvatar}</label>
            <div className="grid grid-cols-6 gap-2.5 place-items-center py-1">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setTempColor(c.id)}
                  className={`rounded-full p-1 transition ${
                    tempColor === c.id ? 'ring-2 ring-sky-400 scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <PlayerAvatar colorId={c.id} size="md" />
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              const finalName = tempName.trim() || 'Player';
              localStorage.setItem('bankalhaz_player_name', finalName);
              localStorage.setItem('bankalhaz_player_color', tempColor);
              const tabPlayerId =
                sessionStorage.getItem('bankalhaz_player_id') ||
                `p-${Math.random().toString(36).slice(2, 10)}`;
              sessionStorage.setItem('bankalhaz_player_id', tabPlayerId);
              setIdentity({ id: tabPlayerId, name: finalName, colorId: tempColor });
              setNeedNamePrompt(false);
            }}
            className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-sky-500/25 transition"
          >
            {EN.joinBtn}
          </button>
        </div>
      </div>
    );
  }

  if (!gameState || !identity) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        {!errorMsg && (
          <div className="w-12 h-12 rounded-full border-4 border-sky-500/30 border-t-sky-400 animate-spin" />
        )}
        <p className="text-sm font-bold text-sky-200 max-w-sm">{errorMsg || EN.connecting}</p>
        {errorMsg && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={retryConnection}
              className="rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Retry
            </button>
            <Link
              href="/bank-al-haz"
              className="rounded-xl border border-sky-400/30 bg-[#0f2046] hover:bg-[#173066] px-4 py-2 text-xs font-bold text-slate-200"
            >
              {EN.leaveRoom}
            </Link>
          </div>
        )}
      </div>
    );
  }

  const me = gameState.players.find((p) => p.id === identity.id);
  const isLobby = gameState.status === 'lobby';
  const currentPlayer = gameState.players[gameState.currentTurnIndex];
  const portfolioPlayer = isHostMode && currentPlayer?.isLocal ? currentPlayer : me;
  const controlledPlayerIds = gameState.players
    .filter((p) => p.id === identity.id || (isHostMode && p.isLocal))
    .map((p) => p.id);
  const incomingTrades = gameState.status === 'playing'
    ? getTrades(gameState).filter((trade) => trade.status === 'pending' && controlledPlayerIds.includes(trade.toPlayerId)).length
    : 0;
  const movement = boardAnimation?.movement;
  const visualPositions = movement
    ? { [movement.playerId]: movement.path[movementStep - 1] ?? movement.from }
    : {};
  const hoppingPlayerId = movement && movementStep > 0 ? movement.playerId : null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-sky-400/15 bg-[#060f26]/90 backdrop-blur-md px-3 sm:px-5 py-2">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link href="/bank-al-haz" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/30 font-black text-white text-sm">
                B
              </div>
              <div>
                <div className="text-sm sm:text-base font-black text-white leading-none">
                  {EN.brand}
                </div>
                <div className="text-[10px] font-bold tracking-widest text-sky-400">
                  bankalhaz
                </div>
              </div>
            </Link>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                connStatus === 'connected'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                  : connStatus === 'local'
                    ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-400/25'
              }`}
            >
              {connStatus === 'error' ? (
                <WifiOff className="w-3 h-3" />
              ) : (
                <Wifi className="w-3 h-3" />
              )}
              <span>
                {connStatus === 'connected'
                  ? EN.connectionOnline
                  : connStatus === 'local'
                    ? EN.connectionLocal
                    : EN.connecting}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyInviteLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-[#0f2046] hover:bg-[#173066] px-3 py-1.5 text-xs font-bold text-sky-200 transition"
            >
              {copiedInvite ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{copiedInvite ? EN.copied : EN.copyInvite}</span>
              <span className="font-mono text-sky-300">{roomCode}</span>
            </button>

            <button
              onClick={toggleSound}
              title={muted ? EN.soundOff : EN.soundOn}
              className="rounded-xl border border-sky-400/20 bg-[#0f2046] hover:bg-[#173066] p-2 text-slate-200 transition"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-300" />
              )}
            </button>

            <Link
              href="/bank-al-haz"
              className="inline-flex items-center gap-1 rounded-xl border border-rose-400/20 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-xs font-bold text-rose-200 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{EN.leaveRoom}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Arena: 3 cols in lobby (with Settings), 2 cols while playing (full-screen board!) */}
      <main
        className={`flex-1 max-w-[1600px] w-full mx-auto p-2 grid grid-cols-1 gap-3 items-stretch ${
          isLobby
            ? 'lg:grid-cols-[260px_minmax(0,1fr)_310px]'
            : 'lg:grid-cols-[260px_minmax(0,1fr)]'
        }`}
      >
        {/* Left Sidebar: Players + Portfolio Actions + Chat */}
        <div className="space-y-3 order-2 lg:order-1">
          <div className="rounded-2xl border border-sky-400/15 bg-[#0b1836]/90 p-3.5 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-sky-300">
                {EN.playersTitle} ({gameState.players.length}/{gameState.settings.maxPlayers})
              </h2>
              {me && isLobby && (
                <button
                  onClick={() => setShowAppearance(!showAppearance)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/25 bg-sky-500/10 hover:bg-sky-500/20 px-2 py-1 text-[11px] font-bold text-sky-200 transition"
                >
                  <Palette className="w-3 h-3" />
                  <span>{EN.changeAppearance}</span>
                </button>
              )}
            </div>

            {showAppearance && me && (
              <div className="rounded-xl border border-sky-400/25 bg-[#08132c] p-3">
                <div className="grid grid-cols-4 gap-2 place-items-center">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        localStorage.setItem('bankalhaz_player_color', c.id);
                        handleDispatch({
                          type: 'UPDATE_APPEARANCE',
                          playerId: me.id,
                          colorId: c.id,
                        });
                        setShowAppearance(false);
                      }}
                      className={`rounded-full p-1 transition ${
                        me.colorId === c.id
                          ? 'ring-2 ring-sky-400 scale-110 bg-sky-500/20'
                          : 'hover:scale-105'
                      }`}
                    >
                      <PlayerAvatar colorId={c.id} size="md" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {gameState.players.map((p, idx) => {
                const isTurn =
                  gameState.status === 'playing' && gameState.currentTurnIndex === idx;
                const propCount = Object.values(gameState.properties).filter(
                  (prop) => prop.ownerId === p.id
                ).length;

                return (
                  <div
                    key={p.id}
                    onMouseEnter={() =>
                      gameState.status === 'playing' && setHoveredPlayerId(p.id)
                    }
                    onMouseLeave={() => setHoveredPlayerId(null)}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2 transition cursor-pointer ${
                      hoveredPlayerId === p.id
                        ? 'border-white/70 bg-sky-500/25 shadow-[0_0_18px_rgba(56,189,248,0.35)]'
                        : isTurn
                          ? 'border-sky-400 bg-sky-500/15 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                          : 'border-sky-400/10 bg-[#0f2046]/70 hover:border-sky-400/40'
                    } ${p.bankrupt ? 'opacity-45 grayscale' : ''}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlayerAvatar colorId={p.colorId} size="sm" active={isTurn} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-white truncate">{p.name}</span>
                          {p.isHost && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                              <Crown className="w-2.5 h-2.5" />
                              {EN.hostBadge}
                            </span>
                          )}
                          {p.isBot && (
                            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                              {EN.botBadge}
                            </span>
                          )}
                          {p.isLocal && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">
                              {EN.localBadge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          {gameState.status === 'playing' && (
                            <span className="text-sky-300/80 font-semibold">
                              {propCount} {propCount === 1 ? 'property' : 'properties'}
                            </span>
                          )}
                          {p.inPrison && (
                            <span className="text-rose-300 font-bold">{EN.inPrisonStatus}</span>
                          )}
                          {p.skipTurns > 0 && (
                            <span className="text-amber-300 font-bold">{EN.pausedStatus}</span>
                          )}
                          {p.cash < 0 && !p.bankrupt && (
                            <span className="text-rose-400 font-bold">{EN.inDebtStatus}</span>
                          )}
                          {p.bankrupt && (
                            <span className="text-slate-400 font-bold">{EN.bankruptStatus}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-black font-mono ${
                          p.cash < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        ${p.cash}
                      </span>
                      {me?.isHost && isLobby && p.id !== me.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDispatch({
                              type: 'REMOVE_PLAYER',
                              playerId: me.id,
                              targetId: p.id,
                            });
                          }}
                          className="text-xs text-slate-400 hover:text-rose-400"
                          title="Remove"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {me?.isHost &&
              isLobby &&
              gameState.players.length < gameState.settings.maxPlayers && (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    {gameState.settings.allowBots && (
                      <button
                        onClick={() => handleDispatch({ type: 'ADD_BOT', playerId: me.id })}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-sky-400/25 bg-sky-500/15 hover:bg-sky-500/25 py-2 text-xs font-bold text-sky-200 transition"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>{EN.addBot}</span>
                      </button>
                    )}
                    <button
                      onClick={() => setShowLocalAdd(!showLocalAdd)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-cyan-400/25 bg-cyan-500/10 hover:bg-cyan-500/20 py-2 text-xs font-bold text-cyan-200 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{EN.addLocalPlayer}</span>
                    </button>
                  </div>

                  {showLocalAdd && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!localNameInput.trim()) return;
                        const used = new Set(gameState.players.map((x) => x.colorId));
                        const nextColor =
                          AVATAR_COLORS.find((c) => !used.has(c.id))?.id ?? 'orange';
                        handleDispatch({
                          type: 'ADD_LOCAL_PLAYER',
                          playerId: me.id,
                          name: localNameInput,
                          colorId: nextColor,
                        });
                        setLocalNameInput('');
                        setShowLocalAdd(false);
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        value={localNameInput}
                        onChange={(e) => setLocalNameInput(e.target.value)}
                        placeholder={EN.localPlayerName}
                        className="flex-1 rounded-lg border border-sky-400/25 bg-[#071128] px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>
              )}
          </div>

          {/* Left Panel: Portfolio & Actions Box (moved out of board center!) */}
          {!isLobby && (
            <div className="rounded-2xl border border-sky-400/20 bg-[#0b1836]/90 p-3.5 shadow-xl space-y-2.5">
              <h3 className="text-xs font-bold text-sky-300 uppercase tracking-wider">
                {EN.actionsPanelTitle}
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {gameState.status === 'playing' && portfolioPlayer && !portfolioPlayer.bankrupt && (
                  <>
                    <button
                      onClick={() => setPropertiesPlayerId(portfolioPlayer.id)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-[#10224a] hover:bg-[#173066] py-2.5 text-xs font-bold text-white transition cursor-pointer"
                    >
                      <Building2 className="w-4 h-4 text-sky-400" />
                      <span>{portfolioPlayer.isLocal ? `${portfolioPlayer.name}'s Properties` : EN.managePropsBtn}</span>
                    </button>
                    <button
                      onClick={() => setTradeView('compose')}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-[#10224a] hover:bg-[#173066] py-2.5 text-xs font-bold text-white transition cursor-pointer"
                    >
                      <ArrowLeftRight className="w-4 h-4 text-cyan-400" />
                      <span>{EN.tradeBtn}</span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => setTradeView('list')}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-[#10224a] hover:bg-[#173066] py-2.5 text-xs font-bold text-white transition cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-cyan-400" />
                  <span>{EN.tradeList}</span>
                  {incomingTrades > 0 && (
                    <span className="rounded-full bg-cyan-300 px-1.5 py-0.5 text-[10px] leading-none text-[#071128]">
                      {incomingTrades}<span className="sr-only"> pending for you</span>
                    </span>
                  )}
                </button>
                {gameState.status === 'playing' && portfolioPlayer && portfolioPlayer.cash < 0 && (
                  <button
                    onClick={() =>
                      handleDispatch({ type: 'DECLARE_BANKRUPTCY', playerId: portfolioPlayer.id })
                    }
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/20 hover:bg-rose-500/30 py-2 text-xs font-bold text-rose-200 transition cursor-pointer"
                  >
                    <Skull className="w-4 h-4" />
                    <span>{EN.declareBankrupt}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Chat Box */}
          <div className="rounded-2xl border border-sky-400/15 bg-[#0b1836]/90 p-3.5 shadow-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{EN.chatTitle}</span>
            </div>
            <div className="h-28 overflow-y-auto space-y-1.5 text-xs pr-1">
              {gameState.chat.map((msg) => (
                <div key={msg.id} className="flex items-start gap-1.5">
                  <PlayerAvatar colorId={msg.colorId} size="xs" className="mt-0.5" />
                  <div className="bg-[#10224a]/75 rounded-lg px-2 py-1 flex-1">
                    <span className="font-bold text-sky-300">{msg.playerName}: </span>
                    <span className="text-slate-100 break-words">{msg.text}</span>
                  </div>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                handleDispatch({
                  type: 'SEND_CHAT',
                  playerId: identity.id,
                  text: chatInput,
                });
                setChatInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={EN.chatPlaceholder}
                className="flex-1 rounded-xl border border-sky-400/20 bg-[#071128] px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                type="submit"
                className="rounded-xl bg-sky-600 hover:bg-sky-500 p-2 text-white transition"
                aria-label={EN.sendChat}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Center/Right: Interactive Board */}
        <div className="order-1 lg:order-2 w-full">
          <GameBoard
            state={gameState}
            myPlayerId={identity.id}
            isHostMode={isHostMode}
            animating={boardAnimation !== null}
            visualPositions={visualPositions}
            hoppingPlayerId={hoppingPlayerId}
            hoveredPlayerId={hoveredPlayerId}
            copiedInvite={copiedInvite}
            onCopyInvite={copyInviteLink}
            onSelectTile={setSelectedTile}
            onDispatch={handleDispatch}
          />
        </div>

        {/* Right Sidebar: Game Settings (ONLY visible in Lobby; disappears when game starts!) */}
        {isLobby && (
          <div className="order-3">
            <SettingsPanel
              settings={gameState.settings}
              isHost={Boolean(me?.isHost)}
              locked={false}
              onUpdate={(patch) =>
                handleDispatch({
                  type: 'UPDATE_SETTINGS',
                  playerId: identity.id,
                  settings: patch,
                })
              }
            />
          </div>
        )}
      </main>

      {/* Modals */}
      {selectedTile && (
        <PropertyPopover
          tile={selectedTile}
          state={gameState}
          myPlayerId={identity.id}
          onClose={() => setSelectedTile(null)}
          onDispatch={handleDispatch}
        />
      )}

      {!boardAnimation && (
        <AuctionModal state={gameState} myPlayerId={identity.id} onDispatch={handleDispatch} />
      )}

      {tradeView && !isLobby && (
        <TradeModal
          view={tradeView}
          state={gameState}
          composerId={portfolioPlayer?.id ?? identity.id}
          controlledPlayerIds={controlledPlayerIds}
          onViewChange={setTradeView}
          onClose={() => setTradeView(null)}
          onDispatch={handleDispatch}
        />
      )}

      <PropertiesModal
        open={propertiesPlayerId !== null}
        state={gameState}
        myPlayerId={propertiesPlayerId ?? identity.id}
        onClose={() => setPropertiesPlayerId(null)}
        onDispatch={handleDispatch}
      />
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import {
  Archive,
  Building2,
  Check,
  Copy,
  Droplets,
  Gavel,
  HelpCircle,
  Home,
  Lock,
  Palmtree,
  Plane,
  Play,
  Receipt,
  Skull,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Dice3D } from '@/components/Dice3D';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { getAvatarColor } from '@/data/avatars';
import { EN } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { getTurnClockKey } from '@/lib/engine';
import { GameAction, GameState, TileData } from '@/types/game';

interface GameBoardProps {
  state: GameState;
  myPlayerId: string;
  isHostMode: boolean;
  animating: boolean;
  visualPositions: Record<string, number>;
  hoppingPlayerId: string | null;
  hoveredPlayerId: string | null;
  copiedInvite: boolean;
  onCopyInvite: () => void;
  onSelectTile: (tile: TileData) => void;
  onDispatch: (action: GameAction) => void;
}

function getGridPlacement(index: number, sideCount: number) {
  const G = sideCount + 2;
  if (index === 0) return { row: 1, col: 1, side: 'corner' as const };
  if (index <= sideCount) return { row: 1, col: 1 + index, side: 'top' as const };
  if (index === sideCount + 1) return { row: 1, col: G, side: 'corner' as const };
  if (index <= 2 * sideCount + 1) {
    return { row: 1 + (index - (sideCount + 1)), col: G, side: 'right' as const };
  }
  if (index === 2 * sideCount + 2) return { row: G, col: G, side: 'corner' as const };
  if (index <= 3 * sideCount + 2) {
    return { row: G, col: G - (index - (2 * sideCount + 2)), side: 'bottom' as const };
  }
  if (index === 3 * sideCount + 3) return { row: G, col: 1, side: 'corner' as const };
  return { row: G - (index - (3 * sideCount + 3)), col: 1, side: 'left' as const };
}

export function GameBoard({
  state,
  myPlayerId,
  isHostMode,
  animating,
  visualPositions,
  hoppingPlayerId,
  hoveredPlayerId,
  copiedInvite,
  onCopyInvite,
  onSelectTile,
  onDispatch,
}: GameBoardProps) {
  const map = getMap(state.settings.mapId);
  const isEgypt = map.id === 'egypt';
  const S = map.sideCount;
  const G = S + 2;

  const currentPlayer = state.players[state.currentTurnIndex];
  const hostPlayer = state.players.find((p) => p.isHost) ?? state.players[0];
  const me = state.players.find((p) => p.id === myPlayerId);

  const activeControlId =
    currentPlayer &&
    (currentPlayer.id === myPlayerId || (isHostMode && currentPlayer.isLocal))
      ? currentPlayer.id
      : null;

  const currentTile = currentPlayer ? map.tiles[visualPositions[currentPlayer.id] ?? currentPlayer.position] : null;
  const inDebt = Boolean(currentPlayer && currentPlayer.cash < 0);
  const winner = state.winnerId ? state.players.find((p) => p.id === state.winnerId) : null;

  const [turnSecsLeft, setTurnSecsLeft] = useState(30);
  const [turnPct, setTurnPct] = useState(100);

  const turnKey = animating ? '' : getTurnClockKey(state);

  useEffect(() => {
    if (!turnKey) return;
    // Use local device clock so cross-device clock skew never breaks the 30s visual bar
    const localDeadline = Date.now() + 30000;
    let rafId = 0;
    const tick = () => {
      const rem = Math.max(0, localDeadline - Date.now());
      setTurnSecsLeft(Math.ceil(rem / 1000));
      setTurnPct(Math.min(100, (rem / 30000) * 100));
      if (rem > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [turnKey]);

  return (
    <div className="relative w-full h-[640px] sm:h-[740px] lg:h-[calc(100vh-70px)] rounded-2xl border border-sky-400/25 bg-[#071128] p-1.5 shadow-[0_24px_80px_rgba(2,10,35,0.9)] select-none">
      <div
        className="grid w-full h-full gap-[3px]"
        style={{
          gridTemplateColumns: `2.1fr repeat(${S}, minmax(0, 1fr)) 2.1fr`,
          gridTemplateRows: `1.55fr repeat(${S}, minmax(0, 1fr)) 1.55fr`,
        }}
      >
        {map.tiles.map((tile) => {
          const { row, col, side } = getGridPlacement(tile.index, S);
          const ownership = state.properties[tile.index];
          const owner = ownership
            ? state.players.find((p) => p.id === ownership.ownerId)
            : null;
          const ownerColor = owner ? getAvatarColor(owner.colorId).hex : null;
          const playersHere = state.players.filter(
            (p) => !p.bankrupt && (visualPositions[p.id] ?? p.position) === tile.index
          );
          const isInspectable =
            tile.type === 'property' || tile.type === 'airport' || tile.type === 'utility';
          const currentVisualPos = currentPlayer
            ? (visualPositions[currentPlayer.id] ?? currentPlayer.position)
            : -1;
          const isLandedHere =
            state.status === 'playing' && currentVisualPos === tile.index;

          const isHoveredOwner = Boolean(hoveredPlayerId && ownership?.ownerId === hoveredPlayerId);
          const isDimmedByHover = Boolean(hoveredPlayerId && !isHoveredOwner);
          const isHorizontalSide = side === 'left' || side === 'right';

          return (
            <button
              key={tile.id}
              type="button"
              lang={isEgypt && isInspectable ? 'ar-EG' : undefined}
              title={isEgypt && isInspectable ? [tile.name, tile.countryName].filter(Boolean).join(' · ') : undefined}
              aria-label={isEgypt && isInspectable ? tile.name : undefined}
              onClick={() => isInspectable && onSelectTile(tile)}
              style={{
                gridRow: row,
                gridColumn: col,
                background: ownerColor
                  ? `linear-gradient(180deg, ${ownerColor}70 0%, ${ownerColor}3c 100%)`
                  : undefined,
                borderColor: isHoveredOwner
                  ? '#ffffff'
                  : ownerColor
                    ? ownerColor
                    : undefined,
                boxShadow: isHoveredOwner
                  ? `0 0 24px ${ownerColor ?? '#38bdf8'}, inset 0 0 18px ${ownerColor ?? '#38bdf8'}88`
                  : isLandedHere
                    ? 'inset 0 0 0 2px rgba(56,189,248,0.95), 0 0 14px rgba(56,189,248,0.45)'
                    : ownerColor
                      ? `inset 0 0 14px ${ownerColor}38`
                      : undefined,
              }}
              className={`relative flex overflow-hidden rounded-lg border transition-all duration-200 ${
                side === 'corner'
                  ? 'flex-col items-center justify-center bg-[#0e1f45] border-sky-400/25 p-1.5'
                  : isHorizontalSide
                    ? 'flex-row items-center justify-between bg-[#0b1838] border-sky-400/15 px-2 py-0.5'
                    : 'flex-col items-center justify-between bg-[#0b1838] border-sky-400/15 px-1 py-1'
              } ${
                isInspectable
                  ? 'hover:border-sky-300/80 hover:brightness-110 cursor-pointer'
                  : 'cursor-default'
              } ${ownership?.mortgaged ? 'opacity-65' : ''} ${
                isHoveredOwner ? 'scale-[1.03] z-20 ring-2 ring-white/90' : ''
              } ${isDimmedByHover ? 'opacity-25 brightness-50' : ''}`}
            >
              {isEgypt && tile.type === 'property' && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute ${
                    side === 'left' ? 'inset-y-0 right-0 w-0.5'
                      : side === 'right' ? 'inset-y-0 left-0 w-0.5'
                        : 'inset-x-0 bottom-0 h-0.5'
                  }`}
                  style={{ backgroundColor: tile.color }}
                />
              )}

              {/* Owner Accent Stripe */}
              {ownerColor && (
                <div
                  className={
                    side === 'left'
                      ? 'absolute inset-y-0 left-0 w-1.5'
                      : side === 'right'
                        ? 'absolute inset-y-0 right-0 w-1.5'
                        : 'absolute inset-x-0 top-0 h-1.5'
                  }
                  style={{ backgroundColor: ownerColor }}
                />
              )}

              {/* CORNER TILES */}
              {tile.type === 'start' && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <span className="text-sm sm:text-base font-black tracking-wider bg-gradient-to-r from-emerald-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
                    START
                  </span>
                  <span className="text-[10px] sm:text-xs font-extrabold text-emerald-300">
                    +$200
                  </span>
                </div>
              )}

              {tile.type === 'prison' && (
                <div className="flex flex-col items-center justify-between h-full w-full py-0.5">
                  <span className="text-[9px] sm:text-[10px] text-slate-300 font-semibold">
                    {EN.passingBy}
                  </span>
                  <div className="w-[58%] h-[44%] rounded bg-slate-800/90 border border-sky-300/30 flex justify-evenly items-stretch px-1">
                    {[0, 1, 2, 3].map((b) => (
                      <span key={b} className="w-[2px] bg-slate-400/80" />
                    ))}
                  </div>
                  <span className="text-[9px] sm:text-[11px] font-bold text-sky-200">
                    In Prison
                  </span>
                </div>
              )}

              {tile.type === 'vacation' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Palmtree className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
                  <span className="text-[10px] sm:text-xs font-bold text-white leading-none">
                    Vacation
                  </span>
                  {state.settings.vacationCash && (
                    <span className="text-[9px] sm:text-[11px] font-bold text-sky-300">
                      ${state.vacationCash}
                    </span>
                  )}
                </div>
              )}

              {tile.type === 'go_to_prison' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-1">
                  <Skull className="w-5 h-5 sm:w-6 sm:h-6 text-rose-400" />
                  <span className="text-[9px] sm:text-[11px] font-bold text-rose-200 leading-tight">
                    Go to Prison
                  </span>
                </div>
              )}

              {/* LEFT / RIGHT HORIZONTAL TILES (Wider & super readable like screenshot!) */}
              {isHorizontalSide && tile.type === 'property' && (
                <div
                  className={`flex items-center justify-between w-full gap-1.5 ${
                    side === 'right' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <span className="text-[10px] sm:text-[11px] font-extrabold text-white/95 shrink-0">
                    ${tile.price}
                  </span>
                  <span className="text-[10px] sm:text-[11.5px] font-bold text-white truncate text-center flex-1">
                    {tile.name}
                  </span>
                  <FlagIcon
                    code={tile.flagCode}
                    className="w-4 h-4 sm:w-5 sm:h-5 rounded-full ring-1 ring-white/40 shrink-0"
                  />
                </div>
              )}

              {isHorizontalSide && tile.type === 'airport' && (
                <div
                  className={`flex items-center justify-between w-full gap-1.5 ${
                    side === 'right' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <span className="text-[10px] sm:text-[11px] font-extrabold text-white/95 shrink-0">
                    ${tile.price}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-white truncate text-center flex-1">
                    {tile.name}
                  </span>
                  <Plane className="w-4 h-4 text-sky-300 shrink-0" />
                </div>
              )}

              {isHorizontalSide && tile.type === 'utility' && (
                <div
                  className={`flex items-center justify-between w-full gap-1.5 ${
                    side === 'right' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <span className="text-[10px] sm:text-[11px] font-extrabold text-white/95 shrink-0">
                    ${tile.price}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-white truncate text-center flex-1">
                    {tile.name}
                  </span>
                  {tile.id.includes('power') ? (
                    <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Droplets className="w-4 h-4 text-cyan-300 shrink-0" />
                  )}
                </div>
              )}

              {isHorizontalSide && (tile.type === 'treasure' || tile.type === 'surprise' || tile.type === 'tax') && (
                <div className="flex items-center justify-center w-full gap-1.5">
                  {tile.type === 'treasure' && <Archive className="w-4 h-4 text-amber-400 shrink-0" />}
                  {tile.type === 'surprise' && <HelpCircle className="w-4 h-4 text-sky-400 shrink-0" />}
                  {tile.type === 'tax' && <Receipt className="w-4 h-4 text-cyan-300 shrink-0" />}
                  <span
                    className={`text-[10px] sm:text-[11px] font-bold truncate ${
                      tile.type === 'treasure'
                        ? 'text-amber-200'
                        : tile.type === 'tax'
                          ? 'text-cyan-200'
                          : 'text-sky-200'
                    }`}
                  >
                    {tile.type === 'tax' ? 'Mystery Tax ?' : tile.name}
                  </span>
                </div>
              )}

              {/* TOP / BOTTOM VERTICAL TILES */}
              {!isHorizontalSide && tile.type === 'property' && (
                <div
                  className={`flex items-center justify-between h-full w-full py-0.5 text-center ${
                    side === 'bottom' ? 'flex-col-reverse' : 'flex-col'
                  }`}
                >
                  <span className="text-[9.5px] sm:text-[10.5px] font-extrabold text-white/95 leading-none">
                    ${tile.price}
                  </span>
                  <span className="text-[9px] sm:text-[10.5px] font-bold text-white leading-tight line-clamp-2 px-0.5">
                    {tile.name}
                  </span>
                  <FlagIcon
                    code={tile.flagCode}
                    className="w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full ring-1 ring-white/40 shrink-0"
                  />
                </div>
              )}

              {!isHorizontalSide && tile.type === 'airport' && (
                <div
                  className={`flex items-center justify-between h-full w-full py-0.5 text-center ${
                    side === 'bottom' ? 'flex-col-reverse' : 'flex-col'
                  }`}
                >
                  <span className="text-[9.5px] sm:text-[10.5px] font-extrabold text-white/95 leading-none">
                    ${tile.price}
                  </span>
                  <span className="text-[8.5px] sm:text-[10px] font-bold text-white leading-tight line-clamp-2 px-0.5">
                    {tile.name}
                  </span>
                  <Plane className="w-4 h-4 text-sky-300 shrink-0" />
                </div>
              )}

              {!isHorizontalSide && tile.type === 'utility' && (
                <div
                  className={`flex items-center justify-between h-full w-full py-0.5 text-center ${
                    side === 'bottom' ? 'flex-col-reverse' : 'flex-col'
                  }`}
                >
                  <span className="text-[9.5px] sm:text-[10.5px] font-extrabold text-white/95 leading-none">
                    ${tile.price}
                  </span>
                  <span className="text-[8.5px] sm:text-[10px] font-bold text-white leading-tight line-clamp-2 px-0.5">
                    {tile.name}
                  </span>
                  {tile.id.includes('power') ? (
                    <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Droplets className="w-4 h-4 text-cyan-300 shrink-0" />
                  )}
                </div>
              )}

              {!isHorizontalSide &&
                (tile.type === 'treasure' || tile.type === 'surprise' || tile.type === 'tax') && (
                  <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                    {tile.type === 'treasure' && <Archive className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />}
                    {tile.type === 'surprise' && <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />}
                    {tile.type === 'tax' && <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />}
                    <span
                      className={`text-[8.5px] sm:text-[10px] font-bold leading-tight ${
                        tile.type === 'treasure'
                          ? 'text-amber-200'
                          : tile.type === 'tax'
                            ? 'text-cyan-200'
                            : 'text-sky-200'
                      }`}
                    >
                      {tile.type === 'tax' ? 'Tax ?' : tile.name}
                    </span>
                  </div>
                )}

              {/* Houses / Hotel indicator */}
              {ownership && ownership.houses > 0 && (
                <div className="absolute bottom-0.5 right-0.5 flex items-center gap-[1px] rounded bg-[#050d1f]/90 px-1 py-[1px] z-10">
                  {ownership.houses === 5 ? (
                    <Building2 className="w-3 h-3 text-amber-400" />
                  ) : (
                    Array.from({ length: ownership.houses }).map((_, idx) => (
                      <Home key={idx} className="w-2.5 h-2.5 text-emerald-400" />
                    ))
                  )}
                </div>
              )}

              {/* Player Tokens */}
              {playersHere.length > 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5 z-10">
                  {playersHere.map((p) => {
                    const isHopping = hoppingPlayerId === p.id;
                    return (
                      <PlayerAvatar
                        key={p.id}
                        colorId={p.colorId}
                        size="xs"
                        active={state.status === 'playing' && currentPlayer?.id === p.id}
                        className={`shadow-md ring-1 ring-black/60 transition-transform duration-150 ${
                          isHopping ? 'scale-125 -translate-y-1.5 ring-2 ring-sky-300' : ''
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </button>
          );
        })}

        {/* CENTER BOARD AREA */}
        <div
          style={{
            gridRow: `2 / ${G}`,
            gridColumn: `2 / ${G}`,
          }}
          className="relative flex flex-col items-center justify-between rounded-xl border border-sky-400/15 bg-gradient-to-b from-[#091533] via-[#071128] to-[#050c1f] p-3 sm:p-5 text-center overflow-hidden"
        >
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl" />

          <div className="relative z-10 w-full flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono font-bold text-sky-300/80">
              {EN.roomCodeLabel}: {state.roomCode}
            </span>
            {state.settings.vacationCash && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-400/20 px-2.5 py-0.5 text-[11px] text-sky-200 font-semibold">
                <Palmtree className="w-3 h-3 text-emerald-400" />
                ${state.vacationCash}
              </span>
            )}
          </div>

          <div className="relative z-10 flex flex-col items-center justify-center gap-3.5 my-auto w-full max-w-md">
            <Dice3D dice={state.dice} rollSeq={state.rollSeq} size="lg" />

            {state.status === 'lobby' && (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-200 flex-wrap">
                  <span>{EN.waitingFor}</span>
                  {hostPlayer && <PlayerAvatar colorId={hostPlayer.colorId} size="xs" />}
                  <span className="font-bold text-white">{hostPlayer?.name}</span>
                  <span>{EN.toStart}</span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={onCopyInvite}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 hover:bg-sky-500/25 px-3.5 py-2 text-xs font-bold text-sky-200 transition"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedInvite ? EN.copied : EN.copyInvite}</span>
                  </button>

                  {me?.isHost && (
                    <button
                      disabled={state.players.length < 2}
                      onClick={() => onDispatch({ type: 'START_GAME', playerId: myPlayerId })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{state.players.length < 2 ? EN.needTwoPlayers : EN.startGame}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {state.status === 'playing' && currentPlayer && (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-center gap-2">
                  <PlayerAvatar colorId={currentPlayer.colorId} size="sm" active />
                  <div className="text-left">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-white">
                      <span>
                        {EN.turnOf} {currentPlayer.name}
                      </span>
                      {turnKey && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            turnSecsLeft <= 7
                              ? 'bg-rose-500/25 text-rose-300 animate-pulse'
                              : 'bg-sky-500/20 text-sky-200'
                          }`}
                        >
                          {turnSecsLeft}s
                        </span>
                      )}
                    </div>
                    {currentTile && (
                      <div className="text-[11px] text-sky-300/80">{currentTile.name}</div>
                    )}
                  </div>
                </div>

                {turnKey && (
                  <div className="mx-auto h-1 w-44 overflow-hidden rounded-full bg-[#0a1938]">
                    <div
                      style={{ width: `${turnPct}%` }}
                      className={`h-full transition-[background-color] duration-200 ${
                        turnSecsLeft <= 7
                          ? 'bg-rose-500'
                          : turnSecsLeft <= 15
                            ? 'bg-amber-400'
                            : 'bg-sky-400'
                      }`}
                    />
                  </div>
                )}

                {animating ? (
                  <div role="status" className="flex min-h-10 items-center justify-center text-xs font-semibold text-sky-300">
                    {EN.resolvingRoll}
                  </div>
                ) : inDebt ? (
                  <div role="status" className="mx-auto grid max-w-xs gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    <div className="flex items-center justify-center gap-1.5 font-bold">
                      <Lock className="h-3.5 w-3.5" />
                      <span>${Math.abs(currentPlayer.cash).toLocaleString('en-US')} {EN.debtRemaining}</span>
                    </div>
                    <p className="text-[11px]">{activeControlId ? EN.settleDebt : EN.waitingForDebt}</p>
                  </div>
                ) : activeControlId && (
                  <div className="flex min-h-10 flex-wrap items-center justify-center gap-2">
                    {state.phase === 'waiting_roll' && (
                      <>
                        {currentPlayer.inPrison && currentPlayer.getOutOfPrisonCards > 0 && (
                          <button
                            onClick={() =>
                              onDispatch({ type: 'USE_JAIL_CARD', playerId: activeControlId })
                            }
                            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition"
                          >
                            {EN.useJailCard}
                          </button>
                        )}
                        {currentPlayer.inPrison && currentPlayer.cash >= 50 && (
                          <button
                            onClick={() =>
                              onDispatch({ type: 'PAY_JAIL_FINE', playerId: activeControlId })
                            }
                            className="rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white transition"
                          >
                            {EN.payFine}
                          </button>
                        )}
                        <button
                          onClick={() =>
                            onDispatch({ type: 'ROLL_DICE', playerId: activeControlId })
                          }
                          className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 px-7 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition cursor-pointer"
                        >
                          {EN.rollDice}
                        </button>
                      </>
                    )}

                    {state.phase === 'awaiting_buy' && currentTile && (
                      <>
                        <button
                          disabled={currentPlayer.cash < (currentTile.price ?? 0)}
                          onClick={() =>
                            onDispatch({ type: 'BUY_PROPERTY', playerId: activeControlId })
                          }
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {EN.buyFor} ${currentTile.price}
                        </button>
                        <button
                          onClick={() =>
                            onDispatch({ type: 'SKIP_PROPERTY', playerId: activeControlId })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600/90 hover:bg-amber-500 px-5 py-2 text-sm font-extrabold text-white shadow-lg shadow-amber-600/20 transition cursor-pointer"
                        >
                          {state.settings.auction && <Gavel className="w-4 h-4" />}
                          <span>
                            {state.settings.auction ? EN.sendToAuction : EN.declineBuy}
                          </span>
                        </button>
                      </>
                    )}

                    {state.phase === 'post_roll' && (
                      <>
                        {state.canRollAgain && (
                          <button
                            onClick={() =>
                              onDispatch({ type: 'ROLL_DICE', playerId: activeControlId })
                            }
                            className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 px-5 py-2 text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition cursor-pointer"
                          >
                            {EN.rollAgain}
                          </button>
                        )}
                        <button
                          onClick={() =>
                            onDispatch({ type: 'END_TURN', playerId: activeControlId })
                          }
                          className="rounded-xl bg-blue-600 hover:bg-blue-500 px-6 py-2 text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 transition cursor-pointer"
                        >
                          {EN.endTurn}
                        </button>
                      </>
                    )}
                  </div>
                )}

                {state.lastCard && !animating && (
                  <div className="mx-auto max-w-sm rounded-xl border border-sky-400/35 bg-[#0d1f48]/95 px-3.5 py-2.5 text-xs shadow-lg">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="inline-flex items-center gap-1 font-extrabold text-sky-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        {state.lastCard.title}
                      </span>
                      <button
                        onClick={() => onDispatch({ type: 'DISMISS_CARD', playerId: myPlayerId })}
                        className="text-[10px] text-slate-400 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      {state.lastCard.description}
                    </p>
                  </div>
                )}
              </div>
            )}

            {state.status === 'finished' && winner && (
              <div className="space-y-3">
                <div className="text-lg font-black text-amber-300">{EN.winnerTitle}</div>
                <div className="flex items-center justify-center gap-2.5">
                  <PlayerAvatar colorId={winner.colorId} size="lg" active />
                  <span className="text-xl font-extrabold text-white">{winner.name}</span>
                </div>
                {me?.isHost && (
                  <button
                    onClick={() => onDispatch({ type: 'RESTART_GAME', playerId: myPlayerId })}
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2 text-xs font-extrabold text-white transition"
                  >
                    {EN.playAgain}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="relative z-10 w-full max-w-lg border-t border-sky-400/15 pt-2 text-[11px] space-y-0.5 max-h-24 overflow-y-auto text-left">
            {state.logs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className={`truncate ${
                  log.tone === 'good'
                    ? 'text-emerald-300'
                    : log.tone === 'bad'
                      ? 'text-rose-300'
                      : log.tone === 'warn'
                        ? 'text-amber-300'
                        : log.tone === 'special'
                          ? 'text-sky-300 font-semibold'
                          : 'text-slate-300'
                }`}
              >
                • {log.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

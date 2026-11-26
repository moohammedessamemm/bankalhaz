'use client';

import {
  Archive,
  Building2,
  Check,
  Copy,
  Droplets,
  Gavel,
  HelpCircle,
  Home,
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
import { GameAction, GameState, TileData } from '@/types/game';

interface GameBoardProps {
  state: GameState;
  myPlayerId: string;
  isHostMode: boolean;
  rolling: boolean;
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
  rolling,
  hoveredPlayerId,
  copiedInvite,
  onCopyInvite,
  onSelectTile,
  onDispatch,
}: GameBoardProps) {
  const map = getMap(state.settings.mapId);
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

  const currentTile = currentPlayer ? map.tiles[currentPlayer.position] : null;
  const winner = state.winnerId ? state.players.find((p) => p.id === state.winnerId) : null;
  const isPlayingLayout = state.status !== 'lobby';

  return (
    <div
      style={{
        width: isPlayingLayout ? 'min(calc(100vh - 82px), 100%)' : 'min(calc(100vh - 88px), 100%)',
        maxWidth: isPlayingLayout ? '900px' : '740px',
      }}
      className="relative aspect-square mx-auto rounded-2xl border border-sky-400/25 bg-[#071128] p-1.5 shadow-[0_24px_80px_rgba(2,10,35,0.9)] select-none"
    >
      <div
        className="grid w-full h-full gap-[2px] sm:gap-[3px]"
        style={{
          gridTemplateColumns: `1.5fr repeat(${S}, minmax(0, 1fr)) 1.5fr`,
          gridTemplateRows: `1.5fr repeat(${S}, minmax(0, 1fr)) 1.5fr`,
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
            (p) => !p.bankrupt && p.position === tile.index
          );
          const isInspectable =
            tile.type === 'property' || tile.type === 'airport' || tile.type === 'utility';
          const isLandedHere =
            state.status === 'playing' && currentPlayer?.position === tile.index;

          // Hover highlight logic when hovering a player in the sidebar
          const isHoveredOwner = Boolean(hoveredPlayerId && ownership?.ownerId === hoveredPlayerId);
          const isDimmedByHover = Boolean(hoveredPlayerId && !isHoveredOwner);

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => isInspectable && onSelectTile(tile)}
              style={{
                gridRow: row,
                gridColumn: col,
                background: ownerColor
                  ? `linear-gradient(180deg, ${ownerColor}66 0%, ${ownerColor}38 100%)`
                  : undefined,
                borderColor: isHoveredOwner
                  ? '#ffffff'
                  : ownerColor
                    ? ownerColor
                    : undefined,
                boxShadow: isHoveredOwner
                  ? `0 0 22px ${ownerColor ?? '#38bdf8'}, inset 0 0 18px ${ownerColor ?? '#38bdf8'}88`
                  : isLandedHere
                    ? 'inset 0 0 0 2px rgba(56,189,248,0.95), 0 0 14px rgba(56,189,248,0.4)'
                    : ownerColor
                      ? `inset 0 0 14px ${ownerColor}35`
                      : undefined,
              }}
              className={`relative flex flex-col items-center justify-between overflow-hidden rounded-[6px] sm:rounded-lg border transition-all duration-200 ${
                side === 'corner'
                  ? 'bg-[#0e1f45] border-sky-400/25 p-1'
                  : 'bg-[#0b1838] border-sky-400/15 p-0.5 sm:p-1'
              } ${
                isInspectable
                  ? 'hover:border-sky-300/80 hover:brightness-110 cursor-pointer'
                  : 'cursor-default'
              } ${ownership?.mortgaged ? 'opacity-65' : ''} ${
                isHoveredOwner ? 'scale-[1.04] z-20 ring-2 ring-white/80' : ''
              } ${isDimmedByHover ? 'opacity-25 brightness-50' : ''}`}
            >
              {/* Solid Top Owner Stripe */}
              {ownerColor && (
                <div
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: ownerColor }}
                />
              )}

              {/* CORNER TILES */}
              {tile.type === 'start' && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <span className="text-xs sm:text-sm font-black tracking-wider bg-gradient-to-r from-emerald-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
                    START
                  </span>
                  <span className="text-[9px] sm:text-[11px] font-bold text-emerald-300">
                    +$200
                  </span>
                </div>
              )}

              {tile.type === 'prison' && (
                <div className="flex flex-col items-center justify-between h-full w-full py-0.5">
                  <span className="text-[8px] sm:text-[9px] text-slate-300 font-semibold">
                    {EN.passingBy}
                  </span>
                  <div className="w-[62%] h-[46%] rounded bg-slate-800/90 border border-sky-300/30 flex justify-evenly items-stretch px-1">
                    {[0, 1, 2, 3].map((b) => (
                      <span key={b} className="w-[2px] bg-slate-400/80" />
                    ))}
                  </div>
                  <span className="text-[8px] sm:text-[10px] font-bold text-sky-200">
                    In Prison
                  </span>
                </div>
              )}

              {tile.type === 'vacation' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Palmtree className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                  <span className="text-[8px] sm:text-[10px] font-bold text-white leading-none">
                    Vacation
                  </span>
                  {state.settings.vacationCash && (
                    <span className="text-[8px] sm:text-[10px] font-bold text-sky-300">
                      ${state.vacationCash}
                    </span>
                  )}
                </div>
              )}

              {tile.type === 'go_to_prison' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Skull className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
                  <span className="text-[7px] sm:text-[9px] font-bold text-rose-200 leading-tight">
                    Go to Prison
                  </span>
                </div>
              )}

              {/* SPECIAL INNER TILES */}
              {tile.type === 'treasure' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Archive className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                  <span className="text-[7px] sm:text-[9px] font-bold text-amber-200 leading-tight">
                    Treasure
                  </span>
                </div>
              )}

              {tile.type === 'surprise' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />
                  <span className="text-[7px] sm:text-[9px] font-bold text-sky-200 leading-tight">
                    Surprise
                  </span>
                </div>
              )}

              {tile.type === 'tax' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />
                  <span className="text-[7px] sm:text-[8.5px] font-bold text-slate-200 leading-tight">
                    Mystery
                  </span>
                  <span className="text-[8px] sm:text-[9.5px] font-black text-cyan-300">
                    Tax ?
                  </span>
                </div>
              )}

              {tile.type === 'airport' && (
                <div className="flex flex-col items-center justify-between h-full py-0.5 text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-white/90 drop-shadow">
                    ${tile.price}
                  </span>
                  <Plane className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-200" />
                  <span className="text-[6.5px] sm:text-[8.5px] font-semibold text-white leading-tight line-clamp-2 px-0.5">
                    {tile.name}
                  </span>
                </div>
              )}

              {tile.type === 'utility' && (
                <div className="flex flex-col items-center justify-between h-full py-0.5 text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-white/90 drop-shadow">
                    ${tile.price}
                  </span>
                  {tile.id.includes('power') ? (
                    <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
                  ) : (
                    <Droplets className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
                  )}
                  <span className="text-[6.5px] sm:text-[8.5px] font-semibold text-white leading-tight line-clamp-2 px-0.5">
                    {tile.name}
                  </span>
                </div>
              )}

              {/* PROPERTY TILES */}
              {tile.type === 'property' && (
                <div className="flex flex-col items-center justify-between h-full w-full py-0.5 text-center">
                  <span className="text-[8px] sm:text-[9.5px] font-extrabold text-white/95 drop-shadow leading-none">
                    ${tile.price}
                  </span>

                  <span className="text-[7px] sm:text-[9px] font-bold text-white leading-tight line-clamp-2 px-0.5 drop-shadow-sm">
                    {tile.name}
                  </span>

                  <div className="flex items-center justify-center">
                    <FlagIcon
                      code={tile.flagCode}
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full ring-1 ring-white/40"
                    />
                  </div>
                </div>
              )}

              {/* Houses / Hotel indicator */}
              {ownership && ownership.houses > 0 && (
                <div className="absolute bottom-0.5 right-0.5 flex items-center gap-[1px] rounded bg-[#050d1f]/90 px-1 py-[1px] z-10">
                  {ownership.houses === 5 ? (
                    <Building2 className="w-2.5 h-2.5 text-amber-400" />
                  ) : (
                    Array.from({ length: ownership.houses }).map((_, idx) => (
                      <Home key={idx} className="w-2 h-2 text-emerald-400" />
                    ))
                  )}
                </div>
              )}

              {/* Player Tokens */}
              {playersHere.length > 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5 z-10">
                  {playersHere.map((p) => (
                    <PlayerAvatar
                      key={p.id}
                      colorId={p.colorId}
                      size="xs"
                      active={state.status === 'playing' && currentPlayer?.id === p.id}
                      className="shadow-md ring-1 ring-black/60"
                    />
                  ))}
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

          {/* Top Bar */}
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

          {/* Center Interactive Hub */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-3.5 my-auto w-full max-w-sm">
            <Dice3D dice={state.dice} rolling={rolling} size="lg" />

            {/* LOBBY */}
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

            {/* PLAYING */}
            {state.status === 'playing' && currentPlayer && (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-center gap-2">
                  <PlayerAvatar colorId={currentPlayer.colorId} size="sm" active />
                  <div className="text-left">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      {EN.turnOf} {currentPlayer.name}
                    </div>
                    {currentTile && (
                      <div className="text-[11px] text-sky-300/80">{currentTile.name}</div>
                    )}
                  </div>
                </div>

                {activeControlId && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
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
                          disabled={rolling}
                          onClick={() =>
                            onDispatch({ type: 'ROLL_DICE', playerId: activeControlId })
                          }
                          className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition cursor-pointer"
                        >
                          {EN.rollDice}
                        </button>
                      </>
                    )}

                    {state.phase === 'awaiting_buy' && currentTile && (
                      <>
                        <button
                          onClick={() =>
                            onDispatch({ type: 'BUY_PROPERTY', playerId: activeControlId })
                          }
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 transition cursor-pointer"
                        >
                          {EN.buyFor} ${currentTile.price}
                        </button>
                        <button
                          onClick={() =>
                            onDispatch({ type: 'SKIP_PROPERTY', playerId: activeControlId })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600/90 hover:bg-amber-500 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-amber-600/20 transition cursor-pointer"
                        >
                          {state.settings.auction && <Gavel className="w-3.5 h-3.5" />}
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
                            disabled={rolling}
                            onClick={() =>
                              onDispatch({ type: 'ROLL_DICE', playerId: activeControlId })
                            }
                            className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition cursor-pointer"
                          >
                            {EN.rollAgain}
                          </button>
                        )}
                        <button
                          onClick={() =>
                            onDispatch({ type: 'END_TURN', playerId: activeControlId })
                          }
                          className="rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 transition cursor-pointer"
                        >
                          {EN.endTurn}
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Drawn Card / Mystery Tax Toast */}
                {state.lastCard && (
                  <div className="mx-auto max-w-xs rounded-xl border border-sky-400/35 bg-[#0d1f48]/95 px-3 py-2 text-xs shadow-lg">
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

            {/* FINISHED */}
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

          {/* Bottom Compact Live Log */}
          <div className="relative z-10 w-full max-w-md border-t border-sky-400/15 pt-2 text-[11px] space-y-0.5 max-h-24 overflow-y-auto text-left">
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

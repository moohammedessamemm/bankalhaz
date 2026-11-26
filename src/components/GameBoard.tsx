'use client';

import {
  Archive,
  Building2,
  Check,
  Copy,
  Droplets,
  HelpCircle,
  Home,
  Palmtree,
  Percent,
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
import { t } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { GameAction, GameState, Language, TileData } from '@/types/game';

interface GameBoardProps {
  state: GameState;
  myPlayerId: string;
  isHostMode: boolean;
  rolling: boolean;
  lang: Language;
  copiedInvite: boolean;
  onCopyInvite: () => void;
  onSelectTile: (tile: TileData) => void;
  onDispatch: (action: GameAction) => void;
  onOpenTrade: () => void;
  onOpenProperties: () => void;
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
  lang,
  copiedInvite,
  onCopyInvite,
  onSelectTile,
  onDispatch,
  onOpenTrade,
  onOpenProperties,
}: GameBoardProps) {
  const tr = t(lang);
  const map = getMap(state.settings.mapId);
  const S = map.sideCount;
  const G = S + 2;

  const currentPlayer = state.players[state.currentTurnIndex];
  const hostPlayer = state.players.find((p) => p.isHost) ?? state.players[0];
  const me = state.players.find((p) => p.id === myPlayerId);

  // Determine which player ID can control the active turn (me, or local player on host's screen)
  const activeControlId =
    currentPlayer &&
    (currentPlayer.id === myPlayerId || (isHostMode && currentPlayer.isLocal))
      ? currentPlayer.id
      : null;

  const currentTile = currentPlayer ? map.tiles[currentPlayer.position] : null;
  const winner = state.winnerId ? state.players.find((p) => p.id === state.winnerId) : null;

  return (
    <div
      dir="ltr"
      className="relative w-full max-w-[770px] aspect-square mx-auto rounded-2xl border border-sky-400/25 bg-[#071128] p-1 sm:p-1.5 shadow-[0_24px_80px_rgba(2,10,35,0.9)] select-none"
    >
      <div
        className="grid w-full h-full gap-[2px] sm:gap-[3px]"
        style={{
          gridTemplateColumns: `1.45fr repeat(${S}, minmax(0, 1fr)) 1.45fr`,
          gridTemplateRows: `1.45fr repeat(${S}, minmax(0, 1fr)) 1.45fr`,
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

          const label = lang === 'ar' ? tile.nameAr : tile.nameEn;

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => isInspectable && onSelectTile(tile)}
              style={{
                gridRow: row,
                gridColumn: col,
                borderColor: ownerColor ? `${ownerColor}aa` : undefined,
                boxShadow: isLandedHere
                  ? 'inset 0 0 0 2px rgba(56,189,248,0.85), 0 0 12px rgba(56,189,248,0.35)'
                  : ownerColor
                    ? `inset 0 0 14px ${ownerColor}22`
                    : undefined,
              }}
              className={`relative flex flex-col items-center justify-between overflow-hidden rounded-[6px] sm:rounded-lg border transition-all ${
                side === 'corner'
                  ? 'bg-[#0e1f45] border-sky-400/25 p-1'
                  : 'bg-[#0b1838] border-sky-400/15 p-0.5 sm:p-1'
              } ${isInspectable ? 'hover:border-sky-300/60 hover:bg-[#122656] cursor-pointer' : 'cursor-default'} ${
                ownership?.mortgaged ? 'opacity-65' : ''
              }`}
            >
              {/* Owner accent bar */}
              {ownerColor && (
                <div
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: ownerColor }}
                />
              )}

              {/* CORNER TILES */}
              {tile.type === 'start' && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <span className="text-[10px] sm:text-xs font-black tracking-wider bg-gradient-to-r from-emerald-400 via-sky-400 to-cyan-300 bg-clip-text text-transparent">
                    {lang === 'ar' ? 'ابدأ' : 'START'}
                  </span>
                  <span className="text-[8px] sm:text-[10px] font-bold text-emerald-300">
                    +$200
                  </span>
                </div>
              )}

              {tile.type === 'prison' && (
                <div className="flex flex-col items-center justify-between h-full w-full py-0.5">
                  <span className="text-[7px] sm:text-[9px] text-slate-300 font-semibold">
                    {tr.passingBy}
                  </span>
                  <div className="w-[62%] h-[48%] rounded bg-slate-800/90 border border-sky-300/30 flex justify-evenly items-stretch px-1">
                    {[0, 1, 2, 3].map((b) => (
                      <span key={b} className="w-[2px] bg-slate-400/80" />
                    ))}
                  </div>
                  <span className="text-[7px] sm:text-[9px] font-bold text-sky-200">
                    {lang === 'ar' ? 'السجن' : 'In Prison'}
                  </span>
                </div>
              )}

              {tile.type === 'vacation' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Palmtree className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                  <span className="text-[8px] sm:text-[10px] font-bold text-white leading-none">
                    {lang === 'ar' ? 'إجازة' : 'Vacation'}
                  </span>
                  {state.settings.vacationCash && (
                    <span className="text-[7px] sm:text-[9px] font-bold text-sky-300">
                      ${state.vacationCash}
                    </span>
                  )}
                </div>
              )}

              {tile.type === 'go_to_prison' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Skull className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
                  <span className="text-[7px] sm:text-[9px] font-bold text-rose-200 leading-tight">
                    {lang === 'ar' ? 'للسجن' : 'Go to Prison'}
                  </span>
                </div>
              )}

              {/* SPECIAL INNER TILES */}
              {tile.type === 'treasure' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <Archive className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
                  <span className="text-[6px] sm:text-[8px] font-bold text-amber-200 leading-tight px-0.5 line-clamp-2">
                    {lang === 'ar' ? 'كنز' : 'Treasure'}
                  </span>
                </div>
              )}

              {tile.type === 'surprise' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-sky-400" />
                  <span className="text-[6px] sm:text-[8px] font-bold text-sky-200 leading-tight">
                    {lang === 'ar' ? 'مفاجأة' : 'Surprise'}
                  </span>
                </div>
              )}

              {tile.type === 'tax' && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-0.5">
                  {tile.taxPercent ? (
                    <Percent className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
                  ) : (
                    <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
                  )}
                  <span className="text-[6px] sm:text-[8px] font-semibold text-slate-200 leading-tight line-clamp-1">
                    {lang === 'ar' ? 'ضريبة' : 'Tax'}
                  </span>
                  <span className="text-[7px] sm:text-[9px] font-extrabold text-cyan-300">
                    {tile.taxPercent ? `%${tile.taxPercent}` : `$${tile.taxAmount}`}
                  </span>
                </div>
              )}

              {tile.type === 'airport' && (
                <div className="flex flex-col items-center justify-between h-full py-0.5 text-center">
                  <span className="text-[7px] sm:text-[8px] font-bold text-sky-200">
                    ${tile.price}
                  </span>
                  <Plane className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300" />
                  <span className="text-[6px] sm:text-[8px] font-semibold text-slate-200 leading-tight line-clamp-2 px-0.5">
                    {label}
                  </span>
                </div>
              )}

              {tile.type === 'utility' && (
                <div className="flex flex-col items-center justify-between h-full py-0.5 text-center">
                  <span className="text-[7px] sm:text-[8px] font-bold text-cyan-200">
                    ${tile.price}
                  </span>
                  {tile.id.includes('power') ? (
                    <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
                  ) : (
                    <Droplets className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
                  )}
                  <span className="text-[6px] sm:text-[8px] font-semibold text-slate-200 leading-tight line-clamp-2 px-0.5">
                    {label}
                  </span>
                </div>
              )}

              {/* PROPERTY TILES */}
              {tile.type === 'property' && (
                <div className="flex flex-col items-center justify-between h-full w-full py-0.5 text-center">
                  <span className="text-[7px] sm:text-[9px] font-bold text-sky-200/90 leading-none">
                    ${tile.price}
                  </span>

                  <span className="text-[6px] sm:text-[8.5px] font-bold text-white leading-tight line-clamp-2 px-0.5">
                    {label}
                  </span>

                  <div className="flex items-center justify-center gap-0.5">
                    <FlagIcon
                      code={tile.flagCode}
                      className="w-3 h-3 sm:w-4 sm:h-4 rounded-full ring-1 ring-white/30"
                    />
                  </div>
                </div>
              )}

              {/* Houses / Hotel indicator */}
              {ownership && ownership.houses > 0 && (
                <div className="absolute bottom-0.5 end-0.5 flex items-center gap-[1px] rounded bg-[#050d1f]/90 px-0.5 py-[1px]">
                  {ownership.houses === 5 ? (
                    <Building2 className="w-2.5 h-2.5 text-amber-400" />
                  ) : (
                    Array.from({ length: ownership.houses }).map((_, idx) => (
                      <Home key={idx} className="w-2 h-2 text-emerald-400" />
                    ))
                  )}
                </div>
              )}

              {/* Player Tokens on this tile */}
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
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="relative flex flex-col items-center justify-between rounded-xl border border-sky-400/15 bg-gradient-to-b from-[#091533] via-[#071128] to-[#050c1f] p-3 sm:p-5 text-center overflow-hidden"
        >
          {/* Ambient blue glow */}
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl" />

          {/* Top Bar inside Center */}
          <div className="relative z-10 w-full flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono font-bold text-sky-300/80">
              {tr.roomCodeLabel}: {state.roomCode}
            </span>
            {state.settings.vacationCash && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 border border-sky-400/20 px-2.5 py-0.5 text-[11px] text-sky-200 font-semibold">
                <Palmtree className="w-3 h-3 text-emerald-400" />
                ${state.vacationCash}
              </span>
            )}
          </div>

          {/* Middle Interactive Hub */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-3 my-auto w-full max-w-sm">
            <Dice3D dice={state.dice} rolling={rolling} size="lg" />

            {/* LOBBY STATE */}
            {state.status === 'lobby' && (
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-200 flex-wrap">
                  <span>{tr.waitingFor}</span>
                  {hostPlayer && <PlayerAvatar colorId={hostPlayer.colorId} size="xs" />}
                  <span className="font-bold text-white">{hostPlayer?.name}</span>
                  <span>{tr.toStart}</span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    onClick={onCopyInvite}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/30 bg-sky-500/15 hover:bg-sky-500/25 px-3.5 py-2 text-xs font-bold text-sky-200 transition"
                  >
                    {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedInvite ? tr.copied : tr.copyInvite}</span>
                  </button>

                  {me?.isHost && (
                    <button
                      disabled={state.players.length < 2}
                      onClick={() => onDispatch({ type: 'START_GAME', playerId: myPlayerId })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {state.players.length < 2 ? tr.needTwoPlayers : tr.startGame}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* PLAYING STATE */}
            {state.status === 'playing' && currentPlayer && (
              <div className="space-y-2.5 w-full">
                <div className="flex items-center justify-center gap-2">
                  <PlayerAvatar colorId={currentPlayer.colorId} size="sm" active />
                  <div className="text-start">
                    <div className="text-xs sm:text-sm font-extrabold text-white">
                      {tr.turnOf} {currentPlayer.name}
                    </div>
                    {currentTile && (
                      <div className="text-[11px] text-sky-300/80">
                        {lang === 'ar' ? currentTile.nameAr : currentTile.nameEn}
                      </div>
                    )}
                  </div>
                </div>

                {/* Active player turn actions */}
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
                            {tr.useJailCard}
                          </button>
                        )}
                        {currentPlayer.inPrison && currentPlayer.cash >= 50 && (
                          <button
                            onClick={() =>
                              onDispatch({ type: 'PAY_JAIL_FINE', playerId: activeControlId })
                            }
                            className="rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white transition"
                          >
                            {tr.payFine}
                          </button>
                        )}
                        <button
                          disabled={rolling}
                          onClick={() =>
                            onDispatch({ type: 'ROLL_DICE', playerId: activeControlId })
                          }
                          className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition"
                        >
                          {tr.rollDice}
                        </button>
                      </>
                    )}

                    {state.phase === 'awaiting_buy' && currentTile && (
                      <>
                        <button
                          onClick={() =>
                            onDispatch({ type: 'BUY_PROPERTY', playerId: activeControlId })
                          }
                          className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-emerald-600/25 transition"
                        >
                          {tr.buyFor} ${currentTile.price}
                        </button>
                        <button
                          onClick={() =>
                            onDispatch({ type: 'SKIP_PROPERTY', playerId: activeControlId })
                          }
                          className="rounded-xl bg-slate-700 hover:bg-slate-600 px-4 py-2 text-xs sm:text-sm font-bold text-slate-100 transition"
                        >
                          {state.settings.auction ? tr.skipAuction : tr.skipBuy}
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
                            className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 px-4 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-sky-500/30 transition"
                          >
                            {tr.rollAgain}
                          </button>
                        )}
                        <button
                          onClick={() =>
                            onDispatch({ type: 'END_TURN', playerId: activeControlId })
                          }
                          className="rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 transition"
                        >
                          {tr.endTurn}
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* Quick management buttons for human player */}
                {me && !me.bankrupt && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                    <button
                      onClick={onOpenProperties}
                      className="rounded-lg border border-sky-400/25 bg-[#10224a]/90 hover:bg-[#173066] px-2.5 py-1 text-[11px] font-bold text-sky-200 transition"
                    >
                      {tr.managePropsBtn}
                    </button>
                    <button
                      onClick={onOpenTrade}
                      className="rounded-lg border border-sky-400/25 bg-[#10224a]/90 hover:bg-[#173066] px-2.5 py-1 text-[11px] font-bold text-sky-200 transition"
                    >
                      {tr.tradeBtn}
                    </button>
                    {me.cash < 0 && (
                      <button
                        onClick={() =>
                          onDispatch({ type: 'DECLARE_BANKRUPTCY', playerId: myPlayerId })
                        }
                        className="rounded-lg border border-rose-400/30 bg-rose-500/20 hover:bg-rose-500/30 px-2.5 py-1 text-[11px] font-bold text-rose-200 transition"
                      >
                        {tr.declareBankrupt}
                      </button>
                    )}
                  </div>
                )}

                {/* Last Drawn Card Highlight */}
                {state.lastCard && (
                  <div className="mx-auto max-w-xs rounded-xl border border-sky-400/30 bg-[#0d1f48]/95 px-3 py-2 text-xs shadow-lg">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="inline-flex items-center gap-1 font-extrabold text-sky-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        {lang === 'ar' ? state.lastCard.titleAr : state.lastCard.titleEn}
                      </span>
                      <button
                        onClick={() => onDispatch({ type: 'DISMISS_CARD', playerId: myPlayerId })}
                        className="text-[10px] text-slate-400 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      {lang === 'ar' ? state.lastCard.descriptionAr : state.lastCard.descriptionEn}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* FINISHED STATE */}
            {state.status === 'finished' && winner && (
              <div className="space-y-3">
                <div className="text-lg font-black text-amber-300">{tr.winnerTitle}</div>
                <div className="flex items-center justify-center gap-2.5">
                  <PlayerAvatar colorId={winner.colorId} size="lg" active />
                  <span className="text-xl font-extrabold text-white">{winner.name}</span>
                </div>
                {me?.isHost && (
                  <button
                    onClick={() => onDispatch({ type: 'RESTART_GAME', playerId: myPlayerId })}
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2 text-xs font-extrabold text-white transition"
                  >
                    {tr.playAgain}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bottom Compact Live Log inside Center */}
          <div className="relative z-10 w-full max-w-md border-t border-sky-400/15 pt-2 text-[11px] space-y-0.5 max-h-20 overflow-y-auto text-start">
            {state.logs.slice(0, 5).map((log) => (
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
                • {lang === 'ar' ? log.textAr : log.textEn}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

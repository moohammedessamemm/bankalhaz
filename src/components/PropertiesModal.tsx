'use client';

import { Building2, Home, Lock, Unlock, X } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { t } from '@/data/i18n';
import { getMap } from '@/data/maps';
import {
  canBuildOnTile,
  canMortgageTile,
  canSellHouseOnTile,
  canUnmortgageTile,
  getUnmortgageCost,
  ownsFullCountry,
} from '@/lib/engine';
import { GameAction, GameState, Language } from '@/types/game';

interface PropertiesModalProps {
  open: boolean;
  state: GameState;
  myPlayerId: string;
  lang: Language;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}

export function PropertiesModal({
  open,
  state,
  myPlayerId,
  lang,
  onClose,
  onDispatch,
}: PropertiesModalProps) {
  if (!open) return null;
  const tr = t(lang);
  const map = getMap(state.settings.mapId);
  const myTiles = map.tiles.filter((tile) => state.properties[tile.index]?.ownerId === myPlayerId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-sky-400/25 bg-[#0b1836] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-white">{tr.managePropsBtn}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {myTiles.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            {lang === 'ar' ? 'لا تمتلك أي عقارات حتى الآن' : 'You do not own any properties yet.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {myTiles.map((tile) => {
              const ownership = state.properties[tile.index];
              const fullSet = ownsFullCountry(state, myPlayerId, tile.countryId);
              const buildCheck = canBuildOnTile(state, myPlayerId, tile.index);
              const canSell = canSellHouseOnTile(state, myPlayerId, tile.index);
              const canMort = canMortgageTile(state, myPlayerId, tile.index);
              const canUnmort = canUnmortgageTile(state, myPlayerId, tile.index);

              return (
                <div
                  key={tile.index}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-400/15 bg-[#10224a]/80 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    {tile.flagCode && <FlagIcon code={tile.flagCode} className="w-6 h-6" />}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          {lang === 'ar' ? tile.nameAr : tile.nameEn}
                        </span>
                        {fullSet && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            {lang === 'ar' ? 'دولة مكتملة' : 'Full Set'}
                          </span>
                        )}
                        {ownership.mortgaged && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            {tr.mortgage}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {tile.type === 'property' && (
                          <span>
                            {ownership.houses === 5
                              ? tr.hotel
                              : ownership.houses > 0
                                ? `${ownership.houses} ${lang === 'ar' ? 'منازل' : 'houses'}`
                                : tr.baseRent}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {tile.type === 'property' && (
                      <>
                        <button
                          disabled={!buildCheck.ok}
                          onClick={() =>
                            onDispatch({
                              type: 'BUILD_HOUSE',
                              playerId: myPlayerId,
                              tileIndex: tile.index,
                            })
                          }
                          title={lang === 'ar' ? buildCheck.reasonAr : buildCheck.reasonEn}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-35 px-2.5 py-1.5 text-xs font-bold text-white transition"
                        >
                          {ownership.houses >= 4 ? (
                            <Building2 className="w-3.5 h-3.5" />
                          ) : (
                            <Home className="w-3.5 h-3.5" />
                          )}
                          <span>+${tile.houseCost}</span>
                        </button>
                        <button
                          disabled={!canSell}
                          onClick={() =>
                            onDispatch({
                              type: 'SELL_HOUSE',
                              playerId: myPlayerId,
                              tileIndex: tile.index,
                            })
                          }
                          className="rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-35 px-2.5 py-1.5 text-xs font-bold text-white transition"
                        >
                          {tr.sellBuilding}
                        </button>
                      </>
                    )}

                    {state.settings.mortgage && !ownership.mortgaged && (
                      <button
                        disabled={!canMort}
                        onClick={() =>
                          onDispatch({
                            type: 'MORTGAGE_PROPERTY',
                            playerId: myPlayerId,
                            tileIndex: tile.index,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600/80 hover:bg-amber-500 disabled:opacity-35 px-2.5 py-1.5 text-xs font-bold text-white transition"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{tr.mortgage}</span>
                      </button>
                    )}

                    {state.settings.mortgage && ownership.mortgaged && (
                      <button
                        disabled={!canUnmort}
                        onClick={() =>
                          onDispatch({
                            type: 'UNMORTGAGE_PROPERTY',
                            playerId: myPlayerId,
                            tileIndex: tile.index,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 px-2.5 py-1.5 text-xs font-bold text-white transition"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>
                          {tr.unmortgage} (${getUnmortgageCost(tile)})
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

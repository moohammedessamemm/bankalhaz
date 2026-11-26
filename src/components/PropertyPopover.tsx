'use client';

import { Building2, Home, Lock, Unlock, X } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { getAvatarColor } from '@/data/avatars';
import { t } from '@/data/i18n';
import {
  canBuildOnTile,
  canMortgageTile,
  canSellHouseOnTile,
  canUnmortgageTile,
  getUnmortgageCost,
  ownsFullCountry,
} from '@/lib/engine';
import { GameAction, GameState, Language, TileData } from '@/types/game';

interface PropertyPopoverProps {
  tile: TileData;
  state: GameState;
  myPlayerId: string;
  lang: Language;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}

export function PropertyPopover({
  tile,
  state,
  myPlayerId,
  lang,
  onClose,
  onDispatch,
}: PropertyPopoverProps) {
  const tr = t(lang);
  const ownership = state.properties[tile.index];
  const owner = ownership ? state.players.find((p) => p.id === ownership.ownerId) : null;
  const isOwner = ownership?.ownerId === myPlayerId;
  const fullSet = owner ? ownsFullCountry(state, owner.id, tile.countryId) : false;
  const buildCheck = isOwner ? canBuildOnTile(state, myPlayerId, tile.index) : { ok: false };
  const canSell = isOwner ? canSellHouseOnTile(state, myPlayerId, tile.index) : false;
  const canMort = isOwner ? canMortgageTile(state, myPlayerId, tile.index) : false;
  const canUnmort = isOwner ? canUnmortgageTile(state, myPlayerId, tile.index) : false;

  const title = lang === 'ar' ? tile.nameAr : tile.nameEn;
  const countryName = lang === 'ar' ? tile.countryNameAr : tile.countryNameEn;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xs overflow-hidden rounded-2xl border border-sky-400/25 bg-[#0c1a3a] shadow-[0_24px_60px_rgba(2,8,28,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Blurred Flag Background matching Images 2, 3, 4 */}
        {tile.flagCode && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20 blur-md scale-150">
            <FlagIcon code={tile.flagCode} className="w-56 h-56" />
          </div>
        )}

        <div className="relative z-10 p-5">
          <button
            onClick={onClose}
            className="absolute top-3 end-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header */}
          <div className="flex flex-col items-center text-center mb-4">
            {tile.flagCode && (
              <div className="mb-1.5 rounded-full ring-2 ring-sky-400/40 shadow-lg">
                <FlagIcon code={tile.flagCode} className="w-8 h-8" />
              </div>
            )}
            <h3 className="text-xl font-extrabold text-white tracking-tight">{title}</h3>
            {countryName && (
              <span className="mt-0.5 text-xs font-medium text-sky-300/80">{countryName}</span>
            )}
            {owner && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#071126]/80 px-3 py-1 text-xs border border-sky-400/20">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: getAvatarColor(owner.colorId).hex }}
                />
                <span className="text-slate-200 font-semibold">{owner.name}</span>
                {ownership?.mortgaged && (
                  <span className="text-amber-400 font-bold">({tr.mortgage})</span>
                )}
              </div>
            )}
          </div>

          {/* Rent Table */}
          {tile.type === 'property' && tile.rents && (
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-sky-300/75 border-b border-sky-400/20 pb-1">
                <span>{tr.whenLabel}</span>
                <span>{tr.getLabel}</span>
              </div>
              {[
                {
                  label: tr.baseRent,
                  val:
                    fullSet && state.settings.doubleRentOnFullSet && (ownership?.houses ?? 0) === 0
                      ? tile.rents[0] * 2
                      : tile.rents[0],
                  active: (ownership?.houses ?? -1) === 0,
                },
                { label: tr.oneHouse, val: tile.rents[1], active: ownership?.houses === 1 },
                { label: tr.twoHouses, val: tile.rents[2], active: ownership?.houses === 2 },
                { label: tr.threeHouses, val: tile.rents[3], active: ownership?.houses === 3 },
                { label: tr.fourHouses, val: tile.rents[4], active: ownership?.houses === 4 },
                { label: tr.hotel, val: tile.rents[5], active: ownership?.houses === 5 },
              ].map((row) => (
                <div
                  key={row.label}
                  className={`flex items-center justify-between rounded-lg px-2 py-1 transition ${
                    row.active ? 'bg-sky-500/25 text-white font-bold ring-1 ring-sky-400/40' : 'text-slate-200'
                  }`}
                >
                  <span>{row.label}</span>
                  <span className="font-mono font-bold text-sky-200" dir="ltr">
                    ${row.val}
                  </span>
                </div>
              ))}

              {/* Footer Price / House / Hotel */}
              <div className="mt-4 pt-3 border-t border-sky-400/20 grid grid-cols-3 text-center gap-2">
                <div>
                  <div className="text-[11px] text-slate-400">{tr.priceLabel}</div>
                  <div className="text-base font-extrabold text-white" dir="ltr">
                    ${tile.price}
                  </div>
                </div>
                <div className="border-x border-sky-400/15">
                  <div className="flex justify-center text-sky-300 mb-0.5">
                    <Home className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-base font-extrabold text-white" dir="ltr">
                    ${tile.houseCost}
                  </div>
                </div>
                <div>
                  <div className="flex justify-center text-amber-300 mb-0.5">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-base font-extrabold text-white" dir="ltr">
                    ${tile.hotelCost}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tile.type === 'airport' && (
            <div className="space-y-2 text-sm">
              {[
                { count: 1, val: 25 },
                { count: 2, val: 50 },
                { count: 3, val: 100 },
                { count: 4, val: 200 },
              ].map((r) => (
                <div
                  key={r.count}
                  className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-1.5"
                >
                  <span className="text-slate-200">
                    {lang === 'ar'
                      ? `${r.count} ${r.count === 1 ? 'مطار' : r.count === 2 ? 'مطاران' : 'مطارات'}`
                      : `${r.count} Airport${r.count > 1 ? 's' : ''}`}
                  </span>
                  <span className="font-bold text-sky-300" dir="ltr">
                    ${r.val}
                  </span>
                </div>
              ))}
              <div className="pt-2 text-center border-t border-sky-400/20">
                <span className="text-xs text-slate-400">{tr.priceLabel}: </span>
                <span className="text-base font-bold text-white" dir="ltr">
                  ${tile.price}
                </span>
              </div>
            </div>
          )}

          {tile.type === 'utility' && (
            <div className="space-y-2 text-sm text-center">
              <p className="rounded-xl bg-white/5 p-3 text-slate-200 leading-relaxed">
                {tr.utilityRules}
              </p>
              <div className="pt-1">
                <span className="text-xs text-slate-400">{tr.priceLabel}: </span>
                <span className="text-base font-bold text-white" dir="ltr">
                  ${tile.price}
                </span>
              </div>
            </div>
          )}

          {/* Owner Controls */}
          {isOwner && state.status === 'playing' && (
            <div className="mt-4 pt-3 border-t border-sky-400/20 space-y-2">
              {tile.type === 'property' && !fullSet && (
                <p className="text-[11px] text-center text-sky-300/80 bg-sky-500/10 rounded-lg py-1.5 px-2">
                  {tr.fullSetNotice}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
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
                      className="flex items-center justify-center gap-1 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-2 text-xs font-bold text-white transition"
                    >
                      <Home className="w-3.5 h-3.5" />
                      {(ownership?.houses ?? 0) >= 4 ? tr.buildHotel : tr.buildHouse}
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
                      className="rounded-xl bg-slate-700/80 hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed px-2.5 py-2 text-xs font-bold text-slate-100 transition"
                    >
                      {tr.sellBuilding}
                    </button>
                  </>
                )}

                {state.settings.mortgage && !ownership?.mortgaged && (
                  <button
                    disabled={!canMort}
                    onClick={() =>
                      onDispatch({
                        type: 'MORTGAGE_PROPERTY',
                        playerId: myPlayerId,
                        tileIndex: tile.index,
                      })
                    }
                    className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-amber-600/80 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 text-xs font-bold text-white transition"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {tr.mortgage} (+${Math.floor((tile.price ?? 0) / 2)})
                  </button>
                )}

                {state.settings.mortgage && ownership?.mortgaged && (
                  <button
                    disabled={!canUnmort}
                    onClick={() =>
                      onDispatch({
                        type: 'UNMORTGAGE_PROPERTY',
                        playerId: myPlayerId,
                        tileIndex: tile.index,
                      })
                    }
                    className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 text-xs font-bold text-white transition"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    {tr.unmortgage} (-${getUnmortgageCost(tile)})
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { Building2, Crown, Dices, DollarSign, Droplets, Home, Lock, Plane, Unlock, X, Zap } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { getAvatarColor } from '@/data/avatars';
import { EN } from '@/data/i18n';
import { getMap } from '@/data/maps';
import {
  AIRPORT_RENTS,
  canBuildOnTile,
  canMortgageTile,
  canSellHouseOnTile,
  canSellPropertyTile,
  canUnmortgageTile,
  getCountryTiles,
  getUnmortgageCost,
  ownsFullCountry,
  UTILITY_RENT_MULTIPLIERS,
} from '@/lib/engine';
import { GameAction, GameState, TileData } from '@/types/game';

interface PropertyPopoverProps {
  tile: TileData;
  state: GameState;
  myPlayerId: string;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}

export function PropertyPopover({
  tile,
  state,
  myPlayerId,
  onClose,
  onDispatch,
}: PropertyPopoverProps) {
  const ownership = state.properties[tile.index];
  const owner = ownership ? state.players.find((p) => p.id === ownership.ownerId) : null;
  const isOwner = ownership?.ownerId === myPlayerId;
  const fullSet = owner ? ownsFullCountry(state, owner.id, tile.countryId) : false;
  const buildCheck = isOwner ? canBuildOnTile(state, myPlayerId, tile.index) : { ok: false };
  const canSell = isOwner ? canSellHouseOnTile(state, myPlayerId, tile.index) : false;
  const sellPropCheck = isOwner ? canSellPropertyTile(state, myPlayerId, tile.index) : { ok: false };
  const canMort = isOwner ? canMortgageTile(state, myPlayerId, tile.index) : false;
  const canUnmort = isOwner ? canUnmortgageTile(state, myPlayerId, tile.index) : false;
  const egyptPair = state.settings.mapId === 'egypt' && tile.type === 'property'
    ? getCountryTiles(getMap('egypt'), tile.countryId)
    : [];
  const ownedInPair = egyptPair.filter((property) => state.properties[property.index]?.ownerId === myPlayerId).length;
  const completedPair = egyptPair.length > 0 && ownedInPair === egyptPair.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-xs rounded-2xl border border-sky-400/25 bg-[#0c1a3a] shadow-[0_24px_60px_rgba(2,8,28,0.85)] ${
          egyptPair.length ? 'max-h-[calc(100dvh-2rem)] overflow-y-auto overflow-x-hidden' : 'overflow-hidden'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Blurred Flag Background */}
        {tile.flagCode && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-20 blur-md scale-150">
            <FlagIcon code={tile.flagCode} className="w-56 h-56" />
          </div>
        )}

        <div className="relative z-10 p-5">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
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
            {tile.type === 'airport' && (
              <div className="mb-1.5 text-sky-300">
                <Plane className="w-9 h-9" />
              </div>
            )}
            {tile.type === 'utility' && (
              <div className="mb-1.5">
                {tile.id.includes('power') ? (
                  <Zap className="w-9 h-9 text-amber-400 fill-amber-400/25" />
                ) : (
                  <Droplets className="w-9 h-9 text-cyan-400 fill-cyan-400/25" />
                )}
              </div>
            )}

            <h3 className="text-xl font-extrabold text-white tracking-tight">{tile.name}</h3>
            {tile.countryName && !egyptPair.length && (
              <span className="mt-0.5 text-xs font-medium text-sky-300/80">{tile.countryName}</span>
            )}
            {owner && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#071126]/80 px-3 py-1 text-xs border border-sky-400/20">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: getAvatarColor(owner.colorId).hex }}
                />
                <span className="text-slate-200 font-semibold">{owner.name}</span>
                {ownership?.mortgaged && (
                  <span className="text-amber-400 font-bold">({EN.mortgage})</span>
                )}
              </div>
            )}
          </div>

          {egyptPair.length > 0 && (
            <section lang="ar-EG" dir="rtl" aria-label="مجموعة المحافظة" className="mb-3 rounded-xl border border-sky-400/20 bg-[#08152d]/85 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-sky-100">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: tile.color }} />
                  مجموعة {tile.countryName}
                </h4>
                <span className={`flex items-center gap-1 text-xs font-semibold ${completedPair ? 'text-emerald-300' : 'text-slate-300'}`}>
                  {completedPair && <Crown className="size-3.5" aria-hidden="true" />}
                  {completedPair ? 'مكتملة' : `${ownedInPair} من ${egyptPair.length} معاك`}
                </span>
              </div>
              <ul className="mt-1.5 divide-y divide-white/10">
                {egyptPair.map((property) => {
                  const player = state.players.find((p) => p.id === state.properties[property.index]?.ownerId);
                  return (
                    <li key={property.index} className="flex items-center justify-between gap-2 py-1 text-xs">
                      <span className={property.index === tile.index ? 'font-bold text-white' : 'text-slate-200'}>{property.name}</span>
                      <bdi className="max-w-28 truncate text-slate-300" title={player?.name}>
                        {player?.id === myPlayerId ? 'ملكك' : player?.name ?? 'متاح للشراء'}
                      </bdi>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* City Property Table */}
          {tile.type === 'property' && tile.rents && (
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-sky-300/75 border-b border-sky-400/20 pb-1">
                <span>{EN.whenLabel}</span>
                <span>{EN.getLabel}</span>
              </div>
              {[
                {
                  label: EN.baseRent,
                  val:
                    fullSet && state.settings.doubleRentOnFullSet && (ownership?.houses ?? 0) === 0
                      ? tile.rents[0] * 2
                      : tile.rents[0],
                  active: (ownership?.houses ?? -1) === 0,
                },
                { label: EN.oneHouse, val: tile.rents[1], active: ownership?.houses === 1 },
                { label: EN.twoHouses, val: tile.rents[2], active: ownership?.houses === 2 },
                { label: EN.threeHouses, val: tile.rents[3], active: ownership?.houses === 3 },
                { label: EN.fourHouses, val: tile.rents[4], active: ownership?.houses === 4 },
                { label: EN.hotel, val: tile.rents[5], active: ownership?.houses === 5 },
              ].map((row) => (
                <div
                  key={row.label}
                  className={`flex items-center justify-between rounded-lg px-2 py-1 transition ${
                    row.active ? 'bg-sky-500/25 text-white font-bold ring-1 ring-sky-400/40' : 'text-slate-200'
                  }`}
                >
                  <span>{row.label}</span>
                  <span className="font-mono font-bold text-sky-200">${row.val}</span>
                </div>
              ))}

              <div className="mt-4 pt-3 border-t border-sky-400/20 grid grid-cols-3 text-center gap-2">
                <div>
                  <div className="text-[11px] text-slate-400">{EN.priceLabel}</div>
                  <div className="text-base font-extrabold text-white">${tile.price}</div>
                </div>
                <div className="border-x border-sky-400/15">
                  <div className="flex justify-center text-sky-300 mb-0.5">
                    <Home className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-base font-extrabold text-white">${tile.houseCost}</div>
                </div>
                <div>
                  <div className="flex justify-center text-amber-300 mb-0.5">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-base font-extrabold text-white">${tile.hotelCost}</div>
                </div>
              </div>
            </div>
          )}

          {/* Airport Card matching Screenshot 5 */}
          {tile.type === 'airport' && (
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-xs text-sky-300/80 border-b border-sky-400/20 pb-1">
                <span className="underline">when</span>
                <span className="underline">get</span>
              </div>
              {[
                'one airport is owned',
                '2 airports are owned',
                '3 airports are owned',
                '4 airports are owned',
              ].map((label, index) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-lg px-2 py-1 text-slate-100"
                >
                  <span>{label}</span>
                  <span className="font-bold text-sky-200">${AIRPORT_RENTS[index]}</span>
                </div>
              ))}
              <div className="mt-3 pt-3 text-center border-t border-sky-400/20">
                <div className="text-xs text-slate-400">{EN.priceLabel}</div>
                <div className="text-lg font-extrabold text-white">${tile.price}</div>
              </div>
            </div>
          )}

          {/* Utility Company Card matching Screenshot 3 */}
          {tile.type === 'utility' && (
            <div className="space-y-4 text-sm text-center">
              <div className="space-y-3 text-slate-100 leading-relaxed">
                <div>
                  <div>If one company is owned,</div>
                  <div className="inline-flex items-center gap-1.5 font-bold text-white mt-0.5">
                    <span>get ${UTILITY_RENT_MULTIPLIERS[0]} x</span>
                    <Dices className="w-4 h-4 text-sky-300" />
                  </div>
                </div>
                <div>
                  <div>If two companies are owned,</div>
                  <div className="inline-flex items-center gap-1.5 font-bold text-white mt-0.5">
                    <span>get ${UTILITY_RENT_MULTIPLIERS[1]} x</span>
                    <Dices className="w-4 h-4 text-sky-300" />
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t border-sky-400/20">
                <div className="text-xs text-slate-400">{EN.priceLabel}</div>
                <div className="text-lg font-extrabold text-white">${tile.price}</div>
              </div>
            </div>
          )}

          {/* Owner Controls */}
          {isOwner && state.status === 'playing' && (
            <div className="mt-4 pt-3 border-t border-sky-400/20 space-y-2">
              {tile.type === 'property' && !fullSet && (
                <p className="text-[11px] text-center text-sky-300/80 bg-sky-500/10 rounded-lg py-1.5 px-2">
                  {egyptPair.length ? 'امتلك العقارين في المحافظة علشان تبني بيوت وفنادق.' : EN.fullSetNotice}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                {tile.type === 'property' && (
                  <>
                    <button
                      disabled={!buildCheck.ok}
                      title={buildCheck.reason}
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
                      {(ownership?.houses ?? 0) >= 4 ? EN.buildHotel : EN.buildHouse}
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
                      {EN.sellBuilding}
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
                    {EN.mortgage} (+${Math.floor((tile.price ?? 0) / 2)})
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
                    {EN.unmortgage} (-${getUnmortgageCost(tile)})
                  </button>
                )}

                <button
                  disabled={!sellPropCheck.ok}
                  title={sellPropCheck.reason}
                  onClick={() => {
                    onDispatch({
                      type: 'SELL_PROPERTY',
                      playerId: myPlayerId,
                      tileIndex: tile.index,
                    });
                    onClose();
                  }}
                  className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/85 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2 text-xs font-bold text-white transition cursor-pointer"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  {EN.sellProperty} (+${Math.floor((tile.price ?? 0) / 2)})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

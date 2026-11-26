'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Building2, Gavel, History, MapPin, Plane, Timer, Users, Wallet, Zap } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { EN } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { AIRPORT_RENTS, getCountryTiles, UTILITY_RENT_MULTIPLIERS } from '@/lib/engine';
import type { AuctionState, GameAction, GameState, Player, TileData } from '@/types/game';

interface AuctionModalProps {
  state: GameState;
  myPlayerId: string;
  onDispatch: (action: GameAction) => void;
}

type AuctionTab = 'activity' | 'players' | 'property';

const AUCTION_DURATION_MS = 7000;
const BID_INCREMENTS = [2, 10, 50, 100];
const UPGRADE_LABELS = ['Base rent', '1 house', '2 houses', '3 houses', '4 houses', 'Hotel'];
const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const money = (amount: number) => currency.format(amount);
const panel = 'min-w-0 rounded-xl border border-sky-400/20 bg-[#08142d] p-3.5 sm:p-4';
const panelHeading = 'flex items-center gap-2 text-sm font-extrabold text-sky-100';

export function AuctionModal(props: AuctionModalProps) {
  const { state } = props;
  const auction = state.auction;
  if (state.phase !== 'auction' || !auction?.active) return null;
  const tile = getMap(state.settings.mapId).tiles[auction.tileIndex];
  if (!tile) return null;
  return <LiveAuction key={tile.index} {...props} auction={auction} tile={tile} />;
}

function LiveAuction({ state, myPlayerId, onDispatch, auction, tile }: AuctionModalProps & {
  auction: AuctionState;
  tile: TileData;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const [tab, setTab] = useState<AuctionTab>('property');
  const me = state.players.find((player) => player.id === myPlayerId);
  const leader = state.players.find((player) => player.id === auction.highestBidderId);
  const isLeading = leader?.id === myPlayerId;
  const hasWithdrawn = auction.passedPlayerIds.includes(myPlayerId);
  const minBid = auction.currentBid + BID_INCREMENTS[0];
  const canBid = me && !me.bankrupt && !hasWithdrawn && !isLeading && me.cash >= minBid;
  const propertyKind = tile.type === 'airport' ? 'Airport' : tile.type === 'utility' ? 'Utility' : 'City property';
  const PropertyIcon = tile.type === 'airport' ? Plane : tile.type === 'utility' ? Zap : Building2;

  useEffect(() => {
    const element = dialogRef.current;
    element?.showModal();
    titleRef.current?.focus({ preventScroll: true });
    return () => element?.close();
  }, []);

  const tabs = [
    { id: 'property', label: 'Property', icon: MapPin },
    { id: 'players', label: 'Balances', icon: Users },
    { id: 'activity', label: 'Activity', icon: History },
  ] as const;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => event.preventDefault()}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%_-_1rem)] max-w-[73rem] flex-col overflow-hidden rounded-2xl border border-sky-400/35 bg-[#0b1938] text-slate-100 shadow-[0_24px_80px_#02091fd6] backdrop:bg-[#020714]/82 backdrop:backdrop-blur-sm open:flex sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%_-_2rem)]"
    >
      <header className="relative shrink-0 border-b border-sky-400/20 bg-[linear-gradient(110deg,#0d1d40,#102957)] px-3.5 pt-4 pb-3.5 sm:px-5 sm:pt-5 sm:pb-4">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-sky-400/30 bg-sky-400/12 text-sky-300 sm:size-11">
              <Gavel className="size-5 sm:size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-base font-black leading-tight text-white outline-none sm:text-xl">
                {EN.auctionTitle}
              </h2>
              <p className="mt-1 truncate text-xs font-medium text-sky-200 sm:text-sm">
                {tile.name} · {tile.countryName ?? propertyKind}
              </p>
            </div>
          </div>

          <AuctionTimer key={`${auction.currentBid}-${auction.highestBidderId}`} />

          <dl className="grid w-full grid-cols-2 gap-2 lg:w-auto lg:min-w-72">
            <div className="rounded-xl border border-sky-300/20 bg-[#091733]/75 px-3 py-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-sky-200">
                <Wallet className="size-3.5" aria-hidden="true" />
                Your cash
              </dt>
              <dd className={`mt-0.5 text-xl leading-tight font-black tabular-nums ${me && me.cash < 0 ? 'text-rose-300' : 'text-white'}`}>
                {me ? money(me.cash) : '—'}
              </dd>
            </div>
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2">
              <dt className="text-xs font-semibold text-emerald-200">{EN.highestBid}</dt>
              <dd className="mt-0.5 text-xl leading-tight font-black text-emerald-300 tabular-nums">
                {leader ? money(auction.currentBid) : '—'}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4.5">
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-4">
          <section aria-label="Quick bids" className={`${panel} space-y-3 max-lg:sticky max-lg:top-0 max-lg:z-10 lg:col-start-2 lg:row-start-1`}>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <h3 className={panelHeading}><Gavel className="size-4 text-sky-300" aria-hidden="true" /> Quick bid</h3>
              <span className="text-xs font-semibold text-sky-200">Next bid from <strong className="text-white tabular-nums">{money(minBid)}</strong></span>
            </div>

            <div className={`flex min-h-9 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${leader ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-300'}`} aria-live="polite">
              {leader && <PlayerAvatar colorId={leader.colorId} size="xs" active />}
              {leader ? (
                <span className="min-w-0 truncate" title={leader.name}>{isLeading ? 'You are leading' : `Leading: ${leader.name}`}</span>
              ) : EN.noBidsYet}
              {isLeading && me && (
                <span className="ms-auto shrink-0 text-emerald-100 tabular-nums">Left if you win: {money(me.cash - auction.currentBid)}</span>
              )}
            </div>

            {me && !me.bankrupt && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                  {BID_INCREMENTS.map((increment) => {
                    const amount = auction.currentBid + increment;
                    return (
                      <button
                        key={increment}
                        type="button"
                        aria-label={`Bid ${money(amount)}`}
                        disabled={!canBid || me.cash < amount}
                        onClick={() => onDispatch({ type: 'PLACE_BID', playerId: myPlayerId, amount })}
                        className="min-h-12 rounded-lg border border-sky-300/35 bg-sky-600 px-1.5 py-1.5 text-center font-black text-white transition hover:bg-sky-500 active:scale-95 disabled:cursor-not-allowed disabled:border-sky-400/15 disabled:bg-sky-950 disabled:text-sky-300/65"
                      >
                        <span className="block text-sm tabular-nums">+{money(increment)}</span>
                        <span className="block text-xs font-semibold tabular-nums">{money(amount)} total</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={hasWithdrawn || isLeading}
                  onClick={() => onDispatch({ type: 'PASS_AUCTION', playerId: myPlayerId })}
                  className="w-full rounded-lg border border-rose-400/30 bg-rose-500/12 px-3 py-2 text-sm font-bold text-rose-200 transition hover:bg-rose-500/22 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {hasWithdrawn ? 'Withdrawn' : EN.passAuction}
                </button>
              </div>
            )}
          </section>

          <div className="grid grid-cols-3 gap-1 rounded-xl border border-sky-400/20 bg-[#08142d] p-1 lg:hidden" role="group" aria-label="Auction panels">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className="flex items-center justify-center gap-1.5 rounded-lg px-1.5 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/5 aria-pressed:bg-sky-400/18 aria-pressed:text-sky-100"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <section
            aria-label="Player balances"
            className={`${panel} ${tab === 'players' ? '' : 'hidden'} lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:block`}
          >
            <h3 className={panelHeading}><Users className="size-4 text-sky-300" aria-hidden="true" /> Player balances</h3>
            <ul className="mt-3 grid gap-2">
              {state.players.map((player) => (
                <BidderRow key={player.id} player={player} auction={auction} myPlayerId={myPlayerId} minBid={minBid} />
              ))}
            </ul>
          </section>

          <section
            aria-label="Bid activity"
            className={`${panel} ${tab === 'activity' ? '' : 'hidden'} lg:col-start-2 lg:row-start-2 lg:block`}
          >
            <h3 className={panelHeading}><History className="size-4 text-sky-300" aria-hidden="true" /> Bid activity</h3>
            {auction.history?.length ? (
              <ol className="mt-3 max-h-44 space-y-1.5 overflow-y-auto overscroll-contain pe-1">
                {auction.history.map((entry, index) => (
                  <li key={`${entry.playerId}-${entry.timestamp}-${index}`} className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/5 px-2 py-1.5">
                    <PlayerAvatar colorId={entry.colorId} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold" title={entry.playerName}>{entry.playerName}</span>
                    <span className="shrink-0 text-sm font-extrabold text-emerald-300 tabular-nums">{money(entry.amount)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-slate-400">{EN.noBidsYet}</p>
            )}
          </section>

          <section
            aria-label="Property details"
            className={`${panel} ${tab === 'property' ? '' : 'hidden'} lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:block`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className={panelHeading}><MapPin className="size-4 text-sky-300" aria-hidden="true" /> Property details</h3>
              <span className="text-xs font-bold text-sky-200">{propertyKind}</span>
            </div>
            <div
              className="mt-3 flex min-w-0 items-center gap-2.5 rounded-xl border border-sky-400/20 border-t-[3px] bg-[#11264b] p-2.5"
              style={{ borderTopColor: tile.color ?? '#38bdf8' }}
            >
              {tile.flagCode ? (
                <FlagIcon code={tile.flagCode} className="size-8 shrink-0" />
              ) : (
                <PropertyIcon className="size-7 shrink-0 text-sky-300" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black break-words text-white">{tile.name}</p>
                {tile.countryName && <p className="text-xs font-semibold text-sky-200">{tile.countryName}</p>}
              </div>
              <div className="text-end">
                <p className="text-xs text-slate-300">List price</p>
                <p className="text-base font-black text-white tabular-nums">{money(tile.price ?? 0)}</p>
              </div>
            </div>
            <PropertyTerms state={state} tile={tile} />
          </section>
        </div>
      </div>
    </dialog>
  );
}

function AuctionTimer() {
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    const startedAt = performance.now();
    let frame = 0;
    function tick(now: number) {
      const fraction = Math.max(0, 1 - (now - startedAt) / AUCTION_DURATION_MS);
      setProgress(fraction);
      if (fraction > 0) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const tone = progress > 0.45 ? 'text-sky-200' : progress > 0.2 ? 'text-amber-200' : 'text-rose-200';
  const fill = progress > 0.45 ? 'bg-sky-400' : progress > 0.2 ? 'bg-amber-400' : 'bg-rose-400';
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-1 bg-[#070f26]" aria-hidden="true">
        <div style={{ transform: `scaleX(${progress})` }} className={`h-full origin-left rounded-e-full ${fill}`} />
      </div>
      <span role="timer" aria-label="Auction time remaining" className={`flex shrink-0 items-center gap-1.5 rounded-lg border border-white/12 bg-[#08152e] px-2.5 py-1.5 text-sm font-bold tabular-nums sm:px-3 ${tone}`}>
        <Timer className="size-4" aria-hidden="true" /> {Math.ceil((progress * AUCTION_DURATION_MS) / 1000)}s
      </span>
    </>
  );
}

function BidderRow({ player, auction, myPlayerId, minBid }: {
  player: Player;
  auction: AuctionState;
  myPlayerId: string;
  minBid: number;
}) {
  const current = player.id === myPlayerId;
  const leading = player.id === auction.highestBidderId;
  const withdrawn = auction.passedPlayerIds.includes(player.id);
  const status = player.bankrupt ? 'Bankrupt' : leading ? 'Leading' : withdrawn ? 'Withdrawn' : player.cash < minBid ? 'Below minimum' : 'Ready';

  return (
    <li className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 rounded-lg border px-2.5 py-2 ${current ? 'border-sky-400/35 bg-sky-400/10' : 'border-white/10 bg-white/5'}`}>
      <span className="flex min-w-0 items-center gap-1.5">
        <PlayerAvatar colorId={player.colorId} size="xs" active={leading} />
        <span className="truncate text-sm font-bold" title={player.name}>{player.name}</span>
        {current && <span className="shrink-0 rounded bg-sky-400/20 px-1 py-0.5 text-[10px] font-extrabold text-sky-100">You</span>}
      </span>
      <span className={`text-end text-sm font-black tabular-nums ${player.cash < 0 ? 'text-rose-300' : 'text-white'}`}>{money(player.cash)}</span>
      <span className={`col-span-2 text-xs ${leading ? 'font-bold text-emerald-300' : 'text-slate-300'}`}>{status}</span>
    </li>
  );
}

function PropertyTerms({ state, tile }: { state: GameState; tile: TileData }) {
  const cities = getCountryTiles(getMap(state.settings.mapId), tile.countryId);
  const rentRows = tile.rents
    ? tile.rents.map((rent, index) => ({ label: UPGRADE_LABELS[index], value: money(rent) }))
    : tile.type === 'airport'
      ? AIRPORT_RENTS.map((rent, index) => ({
          label: index === 0 ? '1 airport owned' : `${index + 1} airports owned`,
          value: money(rent),
        }))
      : tile.type === 'utility'
        ? UTILITY_RENT_MULTIPLIERS.map((multiplier, index) => ({
            label: index === 0 ? '1 utility owned' : '2 utilities owned',
            value: `${multiplier}× dice total`,
          }))
        : [];

  return (
    <>
      {rentRows.length > 0 && (
        <div className="mt-3">
          <h4 className="text-xs font-bold text-sky-200">Rent schedule</h4>
          <dl className="mt-1 divide-y divide-sky-400/12">
            {rentRows.map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                <dt className="text-slate-300">{label}</dt>
                <dd className="font-extrabold text-sky-100 tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {tile.rents && cities.length > 1 && state.settings.doubleRentOnFullSet && (
            <p className="mt-1.5 text-xs font-semibold text-sky-200">Full set base rent {money(tile.rents[0] * 2)}</p>
          )}
        </div>
      )}

      {tile.type === 'property' && (
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-sky-400/10 px-2.5 py-2">
            <dt className="text-xs text-slate-300">House cost</dt>
            <dd className="text-sm font-black tabular-nums">{money(tile.houseCost ?? 100)}</dd>
          </div>
          <div className="rounded-lg bg-sky-400/10 px-2.5 py-2">
            <dt className="text-xs text-slate-300">Hotel cost</dt>
            <dd className="text-sm font-black tabular-nums">{money(tile.houseCost ?? 100)}</dd>
          </div>
        </dl>
      )}

      {cities.length > 1 && (
        <div className="mt-3 border-t border-sky-400/18 pt-2.5">
          <h4 className="text-xs font-bold text-sky-200">
            {state.settings.mapId === 'egypt' ? 'مجموعة المحافظة' : 'Country set'}
          </h4>
          <ul className="mt-1.5 space-y-1">
            {cities.map((city) => {
              const owner = state.players.find((player) => player.id === state.properties[city.index]?.ownerId);
              const current = city.index === tile.index;
              return (
                <li key={city.id} className="flex justify-between gap-2 text-xs">
                  <span className={current ? 'font-bold text-white' : 'text-slate-300'}>{city.name}</span>
                  <span className={`max-w-[50%] truncate text-end ${current ? 'font-bold text-sky-200' : 'text-slate-300'}`} title={owner?.name}>
                    {current ? 'In auction' : owner?.name ?? 'Unowned'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

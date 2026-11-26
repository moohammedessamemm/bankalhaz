'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { ArrowLeftRight, ArrowRight, Banknote, Check, ClipboardList, Send, X } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { EN } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { getTrades, isPropertyTradable } from '@/lib/engine';
import { GameAction, GameState, Player, TileData } from '@/types/game';

type TradeView = 'compose' | 'list';
type Dispatch = (action: GameAction) => boolean;

interface TradeModalProps {
  view: TradeView;
  state: GameState;
  composerId: string;
  controlledPlayerIds: string[];
  onViewChange: (view: TradeView) => void;
  onClose: () => void;
  onDispatch: Dispatch;
}

const segmentClass = 'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-slate-300 transition hover:text-white aria-pressed:bg-sky-400/15 aria-pressed:text-sky-200';
const cash = (amount: number) => `$${amount.toLocaleString('en-US')}`;

export function TradeModal({
  view,
  state,
  composerId,
  controlledPlayerIds,
  onViewChange,
  onClose,
  onDispatch,
}: TradeModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const composer = state.players.find((p) => p.id === composerId && !p.bankrupt);
  const canCompose = state.status === 'playing' && Boolean(composer);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[min(88dvh,48rem)] w-[calc(100%-2rem)] max-w-2xl overflow-auto rounded-2xl border border-sky-400/30 bg-[#0b1938] text-slate-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="sticky top-0 z-10 space-y-3 border-b border-sky-400/15 bg-[#0b1938] px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="flex items-center gap-2 text-base font-extrabold text-sky-200">
            <ArrowLeftRight className="size-5 text-sky-400" aria-hidden="true" />
            {canCompose ? EN.tradeTitle : EN.tradeList}
          </h2>
          <button
            type="button"
            aria-label="Close trade window"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        {canCompose && (
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-sky-400/15 bg-[#07132d] p-1">
            <button type="button" aria-pressed={view === 'compose'} onClick={() => onViewChange('compose')} className={segmentClass}>
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              New Offer
            </button>
            <button type="button" aria-pressed={view === 'list'} onClick={() => onViewChange('list')} className={segmentClass}>
              <ClipboardList className="size-4" aria-hidden="true" />
              {EN.tradeList}
            </button>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {view === 'compose' && canCompose && composer ? (
          <TradeComposer
            key={composer.id}
            state={state}
            composer={composer}
            onSend={onDispatch}
            onSent={() => onViewChange('list')}
          />
        ) : (
          <TradeList state={state} controlledPlayerIds={controlledPlayerIds} onDispatch={onDispatch} />
        )}
      </div>
    </dialog>
  );
}

function CashSlider({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (amount: number) => void;
}) {
  const inputId = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-semibold text-slate-300">{label}</label>
        <output htmlFor={inputId} className="text-lg font-black tabular-nums text-sky-200">{cash(value)}</output>
      </div>
      <input
        id={inputId}
        type="range"
        min={0}
        max={max}
        step={1}
        value={value}
        aria-valuetext={cash(value)}
        disabled={max === 0}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        style={{ '--cash-fill': `${max ? (value / max) * 100 : 0}%` } as CSSProperties}
        className="trade-cash-slider w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
      />
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>$0</span>
        <button
          type="button"
          disabled={max === 0 || value === max}
          onClick={() => onChange(max)}
          className="rounded px-1.5 py-1 font-semibold text-sky-300 hover:bg-sky-400/10 disabled:text-slate-400"
        >
          Max {cash(max)}
        </button>
      </div>
    </div>
  );
}

function PropertyChoices({
  properties,
  selected,
  onToggle,
}: {
  properties: TileData[];
  selected: number[];
  onToggle: (tileIndex: number) => void;
}) {
  return (
    <div className="space-y-1.5 border-t border-sky-400/10 pt-3">
      <p className="text-xs font-semibold text-slate-300">Properties</p>
      {properties.length === 0 ? (
        <p className="text-xs text-slate-400">{EN.noTradableProps}</p>
      ) : (
        <div className="max-h-36 space-y-1 overflow-auto pr-1">
          {properties.map((tile) => (
            <button
              key={tile.index}
              type="button"
              aria-pressed={selected.includes(tile.index)}
              onClick={() => onToggle(tile.index)}
              className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-left text-xs font-semibold text-slate-200 hover:bg-white/10 aria-pressed:border-sky-400 aria-pressed:bg-sky-400/15"
            >
              {tile.flagCode && (
                <span aria-hidden="true"><FlagIcon code={tile.flagCode} className="size-4" /></span>
              )}
              <span className="flex-1">{tile.name}</span>
              {selected.includes(tile.index) && <Check className="size-3.5 text-sky-300" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TradeComposer({
  state,
  composer,
  onSend,
  onSent,
}: {
  state: GameState;
  composer: Player;
  onSend: Dispatch;
  onSent: () => void;
}) {
  const [mode, setMode] = useState<'trade' | 'cash'>('trade');
  const [partnerId, setPartnerId] = useState(
    () => state.players.find((player) => player.id !== composer.id && !player.bankrupt)?.id ?? ''
  );
  const [offeredCash, setOfferedCash] = useState(0);
  const [requestedCash, setRequestedCash] = useState(0);
  const [offeredProperties, setOfferedProperties] = useState<number[]>([]);
  const [requestedProperties, setRequestedProperties] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const partnerList = state.players.filter((player) => player.id !== composer.id && !player.bankrupt);
  const partner = partnerList.find((player) => player.id === partnerId);
  const maxOffer = Math.max(0, Math.floor(composer.cash));
  const maxRequest = Math.max(0, Math.floor(partner?.cash ?? 0));
  const offer = Math.min(offeredCash, maxOffer);
  const request = Math.min(requestedCash, maxRequest);
  const tiles = getMap(state.settings.mapId).tiles;
  const tradable = (playerId: string) => tiles.filter(
    (tile) => state.properties[tile.index]?.ownerId === playerId && isPropertyTradable(state, tile.index)
  );
  const myProperties = tradable(composer.id);
  const theirProperties = partner ? tradable(partner.id) : [];
  const give = offeredProperties.filter((index) => myProperties.some((tile) => tile.index === index));
  const receive = requestedProperties.filter((index) => theirProperties.some((tile) => tile.index === index));
  const cashOnly = mode === 'cash';
  const canSend = Boolean(partner && (offer > 0 || (!cashOnly && (request > 0 || give.length || receive.length))));

  const toggle = (indices: number[], index: number) =>
    indices.includes(index) ? indices.filter((value) => value !== index) : [...indices, index];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!partner || !canSend) return;
    const sent = cashOnly
      ? onSend({ type: 'TRANSFER_CASH', playerId: composer.id, toPlayerId: partner.id, amount: offer })
      : onSend({
          type: 'PROPOSE_TRADE',
          playerId: composer.id,
          offer: {
            fromPlayerId: composer.id,
            toPlayerId: partner.id,
            offerCash: offer,
            offerPropertyIndices: give,
            requestCash: request,
            requestPropertyIndices: receive,
          },
        });
    if (sent) onSent();
    else setFailed(true);
  };

  if (!partnerList.length) return <p className="py-6 text-center text-sm text-slate-300">{EN.noTradePartners}</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <PlayerAvatar colorId={composer.colorId} size="xs" />
          <span className="font-bold text-white">{composer.name}</span>
          <span className="tabular-nums">{cash(composer.cash)}</span>
        </div>
        <div className="inline-flex gap-1 rounded-xl border border-sky-400/15 bg-[#07132d] p-1" aria-label="Offer type" role="group">
          <button type="button" aria-pressed={!cashOnly} onClick={() => setMode('trade')} className={segmentClass}>
            {EN.tradeOffer}
          </button>
          <button type="button" aria-pressed={cashOnly} onClick={() => setMode('cash')} className={segmentClass}>
            <Banknote className="size-4" aria-hidden="true" />
            {EN.cashTransfer}
          </button>
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-slate-300">{EN.selectPartner}</legend>
        <div className="flex flex-wrap gap-2">
          {partnerList.map((player) => (
            <button
              key={player.id}
              type="button"
              aria-pressed={partner?.id === player.id}
              onClick={() => {
                if (partner?.id === player.id) return;
                setPartnerId(player.id);
                setRequestedCash(0);
                setRequestedProperties([]);
              }}
              className="flex items-center gap-2 rounded-xl border border-sky-400/15 bg-[#10224a] px-3 py-2 text-xs font-bold text-slate-200 hover:border-sky-400/50 aria-pressed:border-sky-400 aria-pressed:bg-sky-500/20"
            >
              <PlayerAvatar colorId={player.colorId} size="xs" />
              {player.name}
              <span className={player.cash < 0 ? 'text-rose-300' : 'text-sky-300'}>{cash(player.cash)}</span>
            </button>
          ))}
        </div>
      </fieldset>

      {partner && (
        <div className={cashOnly ? '' : 'grid gap-3 sm:grid-cols-2'}>
          <div className="space-y-3 rounded-xl border border-sky-400/20 bg-[#0f2046] p-3.5">
            {!cashOnly && <h3 className="text-sm font-bold text-sky-200">{EN.yourSide}</h3>}
            <CashSlider label={cashOnly ? 'Amount to send' : EN.cashOffer} value={offer} max={maxOffer} onChange={setOfferedCash} />
            {!cashOnly && (
              <PropertyChoices properties={myProperties} selected={give} onToggle={(idx) => setOfferedProperties(toggle(give, idx))} />
            )}
          </div>
          {!cashOnly && (
            <div className="space-y-3 rounded-xl border border-sky-400/20 bg-[#0f2046] p-3.5">
              <h3 className="text-sm font-bold text-amber-200">{EN.theirSide}</h3>
              <CashSlider label={EN.cashRequest} value={request} max={maxRequest} onChange={setRequestedCash} />
              <PropertyChoices properties={theirProperties} selected={receive} onToggle={(idx) => setRequestedProperties(toggle(receive, idx))} />
            </div>
          )}
        </div>
      )}

      {failed && <p role="alert" className="text-xs text-rose-300">The offer could not be sent. Check the available cash and properties.</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={!canSend} className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-45">
          <Send className="size-4" aria-hidden="true" />
          {cashOnly ? `${EN.cashTransfer}${offer ? ` · ${cash(offer)}` : ''}` : EN.sendOffer}
        </button>
      </div>
    </form>
  );
}

const statuses = {
  pending: { label: 'Pending', color: 'bg-amber-400/15 text-amber-200' },
  accepted: { label: 'Accepted', color: 'bg-emerald-400/15 text-emerald-200' },
  declined: { label: 'Declined', color: 'bg-rose-400/15 text-rose-200' },
  cancelled: { label: 'Cancelled', color: 'bg-slate-400/15 text-slate-300' },
};

function TradeList({
  state,
  controlledPlayerIds,
  onDispatch,
}: {
  state: GameState;
  controlledPlayerIds: string[];
  onDispatch: Dispatch;
}) {
  const trades = [...getTrades(state)].sort((a, b) =>
    Number(b.status === 'pending') - Number(a.status === 'pending') ||
    b.createdAt - a.createdAt ||
    a.id.localeCompare(b.id)
  );
  const tiles = getMap(state.settings.mapId).tiles;
  const sidedTerms = (name: string, amount: number, indices: number[]) => (
    <div className="min-w-0 space-y-1 rounded-lg bg-[#08152f] p-2.5">
      <h4 className="text-xs font-semibold text-slate-300">{name} gives</h4>
      {amount > 0 && <div className="text-sm font-bold tabular-nums text-sky-200">{cash(amount)}</div>}
      {indices.map((index) => <div key={index} className="text-xs text-slate-200">{tiles[index]?.name}</div>)}
      {amount === 0 && indices.length === 0 && <span className="text-xs text-slate-400">Nothing</span>}
    </div>
  );

  if (!trades.length) {
    return (
      <div className="grid place-items-center gap-3 py-9 text-center text-sm text-slate-300">
        <ClipboardList className="size-7 text-sky-400/75" aria-hidden="true" />
        {EN.noTrades}
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {trades.map((trade) => {
        const from = state.players.find((player) => player.id === trade.fromPlayerId);
        const to = state.players.find((player) => player.id === trade.toPlayerId);
        const fromName = from?.name ?? 'Player';
        const toName = to?.name ?? 'Player';
        const pending = trade.status === 'pending' && state.status === 'playing';
        const canRespond = pending && controlledPlayerIds.includes(trade.toPlayerId);
        const canWithdraw = pending && controlledPlayerIds.includes(trade.fromPlayerId);
        const transfer = trade.kind === 'cash_transfer';
        const badge = statuses[trade.status];
        const respond = (accept: boolean) => onDispatch({
          type: 'RESPOND_TRADE', playerId: trade.toPlayerId, tradeId: trade.id, accept,
        });

        return (
          <li key={trade.id} className="space-y-3 rounded-xl border border-sky-400/20 bg-[#10224a]/85 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold sm:text-sm">
                {from && <PlayerAvatar colorId={from.colorId} size="xs" />}
                <span className="break-all">{fromName}</span>
                <ArrowRight className="size-4 text-sky-400" aria-label="to" />
                {to && <PlayerAvatar colorId={to.colorId} size="xs" />}
                <span className="break-all">{toName}</span>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badge.color}`}>
                {transfer ? 'Cash sent' : canRespond ? 'Awaiting your reply' : badge.label}
              </span>
            </div>
            {transfer ? (
              <p className="flex items-center gap-2 text-base font-bold tabular-nums text-emerald-200">
                <Banknote className="size-4" aria-hidden="true" />
                {cash(trade.offerCash)}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {sidedTerms(fromName, trade.offerCash, trade.offerPropertyIndices)}
                {sidedTerms(toName, trade.requestCash, trade.requestPropertyIndices)}
              </div>
            )}
            {(canRespond || canWithdraw) && (
              <div className="flex flex-wrap gap-2">
                {canRespond && (
                  <>
                    <button type="button" onClick={() => respond(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500">
                      <Check className="size-4" aria-hidden="true" />
                      {EN.acceptOffer}
                    </button>
                    <button type="button" onClick={() => respond(false)} className="rounded-lg border border-rose-400/25 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-400/15">{EN.declineOffer}</button>
                  </>
                )}
                {canWithdraw && (
                  <button type="button" onClick={() => onDispatch({ type: 'CANCEL_TRADE', playerId: trade.fromPlayerId, tradeId: trade.id })} className="rounded-lg border border-sky-400/25 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-sky-400/15">{EN.cancelOffer}</button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

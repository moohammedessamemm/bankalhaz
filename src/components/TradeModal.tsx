'use client';

import { useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { t } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { isPropertyTradable } from '@/lib/engine';
import { GameAction, GameState, Language } from '@/types/game';

interface TradeModalProps {
  open: boolean;
  state: GameState;
  myPlayerId: string;
  lang: Language;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}

export function TradeModal({
  open,
  state,
  myPlayerId,
  lang,
  onClose,
  onDispatch,
}: TradeModalProps) {
  const tr = t(lang);
  const map = getMap(state.settings.mapId);
  const me = state.players.find((p) => p.id === myPlayerId);
  const others = state.players.filter((p) => p.id !== myPlayerId && !p.bankrupt);

  const [partnerId, setPartnerId] = useState<string>(others[0]?.id ?? '');
  const [offerCash, setOfferCash] = useState<number>(0);
  const [requestCash, setRequestCash] = useState<number>(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);

  const selectedPartner = others.find((p) => p.id === partnerId) ?? others[0];

  const myTradable = map.tiles.filter(
    (tile) =>
      state.properties[tile.index]?.ownerId === myPlayerId && isPropertyTradable(state, tile.index)
  );
  const theirTradable = selectedPartner
    ? map.tiles.filter(
        (tile) =>
          state.properties[tile.index]?.ownerId === selectedPartner.id &&
          isPropertyTradable(state, tile.index)
      )
    : [];

  const toggleIndex = (list: number[], setList: (v: number[]) => void, idx: number) => {
    setList(list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx]);
  };

  // Incoming Trade Offer popup (automatic whenever pendingTrade is for me!)
  const incoming =
    state.pendingTrade && state.pendingTrade.toPlayerId === myPlayerId ? state.pendingTrade : null;

  if (incoming) {
    const sender = state.players.find((p) => p.id === incoming.fromPlayerId);
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg rounded-2xl border border-sky-400/35 bg-[#0b1938] p-5 shadow-2xl space-y-4">
          <div className="flex items-center gap-2 text-sky-300 font-extrabold text-base">
            <ArrowLeftRight className="w-5 h-5" />
            <span>{tr.incomingTrade}</span>
          </div>

          {sender && (
            <div className="flex items-center gap-2.5 rounded-xl bg-white/5 p-3">
              <PlayerAvatar colorId={sender.colorId} size="sm" />
              <span className="font-bold text-white">{sender.name}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                {lang === 'ar' ? 'تحصل أنت على:' : 'You Receive:'}
              </div>
              {incoming.offerCash > 0 && (
                <div className="text-base font-black text-emerald-400" dir="ltr">
                  +${incoming.offerCash}
                </div>
              )}
              <div className="space-y-1">
                {incoming.offerPropertyIndices.map((idx) => {
                  const tile = map.tiles[idx];
                  return (
                    <div key={idx} className="flex items-center gap-1.5 text-xs text-white">
                      {tile.flagCode && <FlagIcon code={tile.flagCode} className="w-4 h-4" />}
                      <span>{lang === 'ar' ? tile.nameAr : tile.nameEn}</span>
                    </div>
                  );
                })}
                {incoming.offerCash === 0 && incoming.offerPropertyIndices.length === 0 && (
                  <div className="text-xs text-slate-400">—</div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-3 space-y-2">
              <div className="text-xs font-bold text-rose-300">
                {lang === 'ar' ? 'تعطي أنت في المقابل:' : 'You Give:'}
              </div>
              {incoming.requestCash > 0 && (
                <div className="text-base font-black text-rose-300" dir="ltr">
                  -${incoming.requestCash}
                </div>
              )}
              <div className="space-y-1">
                {incoming.requestPropertyIndices.map((idx) => {
                  const tile = map.tiles[idx];
                  return (
                    <div key={idx} className="flex items-center gap-1.5 text-xs text-white">
                      {tile.flagCode && <FlagIcon code={tile.flagCode} className="w-4 h-4" />}
                      <span>{lang === 'ar' ? tile.nameAr : tile.nameEn}</span>
                    </div>
                  );
                })}
                {incoming.requestCash === 0 && incoming.requestPropertyIndices.length === 0 && (
                  <div className="text-xs text-slate-400">—</div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              onClick={() =>
                onDispatch({
                  type: 'RESPOND_TRADE',
                  playerId: myPlayerId,
                  tradeId: incoming.id,
                  accept: true,
                })
              }
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-sm font-bold text-white transition"
            >
              <Check className="w-4 h-4" />
              {tr.acceptOffer}
            </button>
            <button
              onClick={() =>
                onDispatch({
                  type: 'RESPOND_TRADE',
                  playerId: myPlayerId,
                  tradeId: incoming.id,
                  accept: false,
                })
              }
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/80 hover:bg-rose-500 py-2.5 text-sm font-bold text-white transition"
            >
              <X className="w-4 h-4" />
              {tr.declineOffer}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!open || !me) return null;

  const canSend =
    Boolean(selectedPartner) &&
    !state.pendingTrade &&
    offerCash >= 0 &&
    requestCash >= 0 &&
    offerCash <= Math.max(0, me.cash) &&
    requestCash <= Math.max(0, selectedPartner?.cash ?? 0) &&
    (offerCash > 0 || requestCash > 0 || offerProps.length > 0 || requestProps.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-sky-400/25 bg-[#0b1836] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sky-300 font-extrabold text-base">
            <ArrowLeftRight className="w-5 h-5" />
            <span>{tr.tradeTitle}</span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Select Partner */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-2">
            {tr.selectPartner}
          </label>
          <div className="flex flex-wrap gap-2">
            {others.map((p) => {
              const selected = selectedPartner?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setPartnerId(p.id);
                    setRequestProps([]);
                    setRequestCash(0);
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    selected
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-sky-400/15 bg-[#10224a]/70 text-slate-300 hover:border-sky-400/40'
                  }`}
                >
                  <PlayerAvatar colorId={p.colorId} size="xs" />
                  <span>{p.name}</span>
                  <span className="text-sky-300" dir="ltr">
                    ${p.cash}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedPartner && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Your Side */}
            <div className="rounded-xl border border-sky-400/20 bg-[#0f2046] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-sky-300">{tr.yourSide}</span>
                <span className="text-xs font-bold text-slate-300" dir="ltr">
                  ${me.cash}
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">{tr.cashOffer}</label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, me.cash)}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-sky-400/25 bg-[#09142e] px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {myTradable.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">{tr.noTradableProps}</div>
                ) : (
                  myTradable.map((tile) => {
                    const checked = offerProps.includes(tile.index);
                    return (
                      <button
                        key={tile.index}
                        type="button"
                        onClick={() => toggleIndex(offerProps, setOfferProps, tile.index)}
                        className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                          checked
                            ? 'border-sky-400 bg-sky-500/25 text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {tile.flagCode && <FlagIcon code={tile.flagCode} className="w-4 h-4" />}
                          <span>{lang === 'ar' ? tile.nameAr : tile.nameEn}</span>
                        </span>
                        <span dir="ltr">${tile.price}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Their Side */}
            <div className="rounded-xl border border-sky-400/20 bg-[#0f2046] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-amber-300">
                  {tr.theirSide} ({selectedPartner.name})
                </span>
                <span className="text-xs font-bold text-slate-300" dir="ltr">
                  ${selectedPartner.cash}
                </span>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">{tr.cashRequest}</label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, selectedPartner.cash)}
                  value={requestCash}
                  onChange={(e) => setRequestCash(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-sky-400/25 bg-[#09142e] px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {theirTradable.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">{tr.noTradableProps}</div>
                ) : (
                  theirTradable.map((tile) => {
                    const checked = requestProps.includes(tile.index);
                    return (
                      <button
                        key={tile.index}
                        type="button"
                        onClick={() => toggleIndex(requestProps, setRequestProps, tile.index)}
                        className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                          checked
                            ? 'border-amber-400 bg-amber-500/20 text-white'
                            : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {tile.flagCode && <FlagIcon code={tile.flagCode} className="w-4 h-4" />}
                          <span>{lang === 'ar' ? tile.nameAr : tile.nameEn}</span>
                        </span>
                        <span dir="ltr">${tile.price}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-700/70 hover:bg-slate-600 px-4 py-2 text-xs font-bold text-slate-200 transition"
          >
            {tr.declineOffer}
          </button>
          <button
            disabled={!canSend}
            onClick={() => {
              if (!selectedPartner) return;
              onDispatch({
                type: 'PROPOSE_TRADE',
                playerId: myPlayerId,
                offer: {
                  fromPlayerId: myPlayerId,
                  toPlayerId: selectedPartner.id,
                  offerCash,
                  offerPropertyIndices: offerProps,
                  requestCash,
                  requestPropertyIndices: requestProps,
                },
              });
              onClose();
            }}
            className="rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2 text-xs font-extrabold text-white transition shadow-lg shadow-sky-500/20"
          >
            {tr.sendOffer}
          </button>
        </div>
      </div>
    </div>
  );
}

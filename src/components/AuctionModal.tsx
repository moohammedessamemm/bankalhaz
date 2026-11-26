'use client';

import { useEffect, useState } from 'react';
import { Gavel, Timer } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { t } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { GameAction, GameState, Language } from '@/types/game';

interface AuctionModalProps {
  state: GameState;
  myPlayerId: string;
  lang: Language;
  onDispatch: (action: GameAction) => void;
}

export function AuctionModal({ state, myPlayerId, lang, onDispatch }: AuctionModalProps) {
  const tr = t(lang);
  const auction = state.auction;
  const [secondsLeft, setSecondsLeft] = useState(15);

  useEffect(() => {
    if (!auction?.active) return;
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((auction.endsAt - Date.now()) / 1000)));
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [auction?.endsAt, auction?.active]);

  if (!auction || !auction.active || state.phase !== 'auction') return null;

  const map = getMap(state.settings.mapId);
  const tile = map.tiles[auction.tileIndex];
  const me = state.players.find((p) => p.id === myPlayerId);
  const highestBidder = auction.highestBidderId
    ? state.players.find((p) => p.id === auction.highestBidderId)
    : null;
  const hasPassed = auction.passedPlayerIds.includes(myPlayerId);
  const isHighest = auction.highestBidderId === myPlayerId;
  const minBid = auction.currentBid === 0 ? 10 : auction.currentBid + 10;
  const canBid = me && !me.bankrupt && !hasPassed && !isHighest && me.cash >= minBid;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-sky-400/30 bg-[#0b1938] p-5 shadow-[0_24px_60px_rgba(2,10,35,0.9)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sky-300 font-extrabold text-base">
            <Gavel className="w-5 h-5" />
            <span>{tr.auctionTitle}</span>
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              secondsLeft <= 4 ? 'bg-rose-500/25 text-rose-300' : 'bg-sky-500/20 text-sky-200'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>{secondsLeft}s</span>
          </div>
        </div>

        {/* Property summary */}
        <div className="flex items-center justify-between rounded-xl border border-sky-400/20 bg-[#10244e] p-3.5">
          <div className="flex items-center gap-3">
            {tile.flagCode && <FlagIcon code={tile.flagCode} className="w-9 h-9" />}
            <div>
              <div className="text-base font-extrabold text-white">
                {lang === 'ar' ? tile.nameAr : tile.nameEn}
              </div>
              <div className="text-xs text-slate-300">
                {tr.priceLabel}: <span className="font-bold text-sky-300">${tile.price}</span>
              </div>
            </div>
          </div>
          <div className="text-end">
            <div className="text-[11px] text-slate-400">{tr.highestBid}</div>
            <div className="text-2xl font-black text-emerald-400" dir="ltr">
              ${auction.currentBid}
            </div>
          </div>
        </div>

        {highestBidder ? (
          <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-400/25 py-2 px-3">
            <PlayerAvatar colorId={highestBidder.colorId} size="xs" />
            <span className="text-xs font-bold text-emerald-300">{highestBidder.name}</span>
          </div>
        ) : (
          <div className="text-center text-xs text-slate-400">{tr.noBidsYet}</div>
        )}

        {/* Bid controls */}
        {me && !me.bankrupt && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-2">
              {[10, 25, 50, 100].map((inc) => {
                const targetBid = auction.currentBid === 0 ? inc : auction.currentBid + inc;
                return (
                  <button
                    key={inc}
                    disabled={!canBid || me.cash < targetBid}
                    onClick={() =>
                      onDispatch({ type: 'PLACE_BID', playerId: myPlayerId, amount: targetBid })
                    }
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed py-2.5 text-xs font-extrabold text-white transition shadow"
                    dir="ltr"
                  >
                    +${inc} (${targetBid})
                  </button>
                );
              })}
            </div>

            <button
              disabled={hasPassed || isHighest}
              onClick={() => onDispatch({ type: 'PASS_AUCTION', playerId: myPlayerId })}
              className="w-full rounded-xl border border-rose-400/30 bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 disabled:cursor-not-allowed py-2.5 text-xs font-bold text-rose-200 transition"
            >
              {hasPassed ? (lang === 'ar' ? 'تم الانسحاب' : 'Passed') : tr.passAuction}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

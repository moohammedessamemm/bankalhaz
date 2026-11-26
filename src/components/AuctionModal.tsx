'use client';

import { useEffect, useState } from 'react';
import { Gavel, Timer } from 'lucide-react';
import { FlagIcon } from '@/components/FlagIcon';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { EN } from '@/data/i18n';
import { getMap } from '@/data/maps';
import { GameAction, GameState } from '@/types/game';

interface AuctionModalProps {
  state: GameState;
  myPlayerId: string;
  onDispatch: (action: GameAction) => void;
}

export function AuctionModal({ state, myPlayerId, onDispatch }: AuctionModalProps) {
  const auction = state.auction;
  const [secondsLeft, setSecondsLeft] = useState(8);

  useEffect(() => {
    if (!auction?.active) return;
    const update = () => {
      setSecondsLeft(Math.max(0, Math.ceil((auction.endsAt - Date.now()) / 1000)));
    };
    update();
    const id = setInterval(update, 150);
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
  const minBid = auction.currentBid === 0 ? 2 : auction.currentBid + 2;
  const canBid = me && !me.bankrupt && !hasPassed && !isHighest && me.cash >= minBid;

  const activeBidders = state.players.filter((p) => !p.bankrupt);
  const history = auction.history ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-sky-400/30 bg-[#0b1938] p-5 shadow-[0_24px_60px_rgba(2,10,35,0.9)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sky-300 font-extrabold text-base">
            <Gavel className="w-5 h-5" />
            <span>{EN.auctionTitle}</span>
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              secondsLeft <= 3 ? 'bg-rose-500/25 text-rose-300 animate-pulse' : 'bg-sky-500/20 text-sky-200'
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
              <div className="text-base font-extrabold text-white">{tile.name}</div>
              <div className="text-xs text-slate-300">
                {EN.priceLabel}: <span className="font-bold text-sky-300">${tile.price}</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-400">{EN.highestBid}</div>
            <div className="text-2xl font-black text-emerald-400">${auction.currentBid}</div>
          </div>
        </div>

        {/* Leading bidder */}
        {highestBidder ? (
          <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 py-2 px-3">
            <PlayerAvatar colorId={highestBidder.colorId} size="xs" active />
            <span className="text-xs font-bold text-emerald-300">
              Leading: {highestBidder.name} (${auction.currentBid})
            </span>
          </div>
        ) : (
          <div className="text-center text-xs text-slate-400">{EN.noBidsYet}</div>
        )}

        {/* All Players Status + Live Bid History */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-sky-400/15 bg-[#08132c] p-2.5 space-y-1.5">
            <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
              Players in Auction
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
              {activeBidders.map((p) => {
                const withdrawn = auction.passedPlayerIds.includes(p.id);
                const leading = auction.highestBidderId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-lg px-2 py-1 text-xs ${
                      leading
                        ? 'bg-emerald-500/15 text-emerald-200 font-bold'
                        : withdrawn
                          ? 'bg-rose-500/10 text-rose-300/75 line-through'
                          : 'bg-white/5 text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <PlayerAvatar colorId={p.colorId} size="xs" />
                      <span className="truncate">{p.name}</span>
                    </span>
                    <span className="text-[10px] shrink-0">
                      {leading ? `$${auction.currentBid}` : withdrawn ? 'Out' : 'Active'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-sky-400/15 bg-[#08132c] p-2.5 space-y-1.5">
            <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
              Bid Activity
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
              {history.length === 0 ? (
                <div className="text-[11px] text-slate-500 py-3 text-center">No bids placed yet</div>
              ) : (
                history.map((entry, idx) => (
                  <div
                    key={`${entry.playerId}-${entry.timestamp}-${idx}`}
                    className="flex items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-xs"
                  >
                    <span className="flex items-center gap-1.5 truncate text-slate-200">
                      <PlayerAvatar colorId={entry.colorId} size="xs" />
                      <span className="truncate font-semibold">{entry.playerName}</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-300 shrink-0">
                      ${entry.amount}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* 5 Bid Buttons (+2, +10, +25, +50, +100) + Withdraw */}
        {me && !me.bankrupt && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-5 gap-1.5">
              {[2, 10, 25, 50, 100].map((inc) => {
                const targetBid = auction.currentBid === 0 ? inc : auction.currentBid + inc;
                return (
                  <button
                    key={inc}
                    disabled={!canBid || me.cash < targetBid}
                    onClick={() =>
                      onDispatch({ type: 'PLACE_BID', playerId: myPlayerId, amount: targetBid })
                    }
                    className="rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed py-2 px-1 text-[11px] font-extrabold text-white transition shadow cursor-pointer"
                  >
                    <div>+${inc}</div>
                    <div className="text-[10px] text-sky-100/90">(${targetBid})</div>
                  </button>
                );
              })}
            </div>

            <button
              disabled={hasPassed || isHighest}
              onClick={() => onDispatch({ type: 'PASS_AUCTION', playerId: myPlayerId })}
              className="w-full rounded-xl border border-rose-400/30 bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 disabled:cursor-not-allowed py-2.5 text-xs font-bold text-rose-200 transition cursor-pointer"
            >
              {hasPassed ? 'Withdrawn' : EN.passAuction}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

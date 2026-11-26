import { getMap } from '@/data/maps';
import {
  canBuildOnTile,
  canMortgageTile,
  canSellHouseOnTile,
  canUnmortgageTile,
  getUnmortgageCost,
  ownsFullCountry,
} from '@/lib/engine';
import { GameAction, GameState, Player } from '@/types/game';

export function computeBotAction(state: GameState): GameAction | null {
  if (state.status !== 'playing') return null;

  // 1. Handle pending trade addressed to any bot
  if (state.pendingTrade) {
    const target = state.players.find((p) => p.id === state.pendingTrade!.toPlayerId);
    if (target?.isBot) {
      const map = getMap(state.settings.mapId);
      const offerPropVal = state.pendingTrade.offerPropertyIndices.reduce(
        (acc, idx) => acc + (map.tiles[idx]?.price ?? 0),
        0
      );
      const reqPropVal = state.pendingTrade.requestPropertyIndices.reduce(
        (acc, idx) => acc + (map.tiles[idx]?.price ?? 0) * 1.15,
        0
      );
      const offerTotal = state.pendingTrade.offerCash + offerPropVal;
      const reqTotal = state.pendingTrade.requestCash + reqPropVal;
      return {
        type: 'RESPOND_TRADE',
        playerId: target.id,
        tradeId: state.pendingTrade.id,
        accept: offerTotal >= reqTotal,
      };
    }
  }

  // 2. Handle auction bids for bots
  if (state.phase === 'auction' && state.auction?.active) {
    const map = getMap(state.settings.mapId);
    const tile = map.tiles[state.auction.tileIndex];
    const basePrice = tile?.price ?? 150;
    const minBid = state.auction.currentBid === 0 ? 10 : state.auction.currentBid + 10;

    for (const bot of state.players) {
      if (!bot.isBot || bot.bankrupt) continue;
      if (state.auction.highestBidderId === bot.id) continue;
      if (state.auction.passedPlayerIds.includes(bot.id)) continue;

      const maxWilling = Math.floor(basePrice * 0.95);
      if (minBid <= maxWilling && bot.cash >= minBid + 40) {
        return { type: 'PLACE_BID', playerId: bot.id, amount: minBid };
      }
      return { type: 'PASS_AUCTION', playerId: bot.id };
    }
    return null;
  }

  // 3. Handle active bot's turn
  const current: Player | undefined = state.players[state.currentTurnIndex];
  if (!current || !current.isBot || current.bankrupt) return null;

  const map = getMap(state.settings.mapId);

  if (state.phase === 'waiting_roll') {
    if (current.inPrison) {
      if (current.getOutOfPrisonCards > 0) {
        return { type: 'USE_JAIL_CARD', playerId: current.id };
      }
      if (current.cash >= 160) {
        return { type: 'PAY_JAIL_FINE', playerId: current.id };
      }
    }
    return { type: 'ROLL_DICE', playerId: current.id };
  }

  if (state.phase === 'awaiting_buy') {
    const tile = map.tiles[current.position];
    const price = tile?.price ?? 0;
    const completesSet =
      tile?.countryId &&
      map.tiles
        .filter((t) => t.countryId === tile.countryId && t.index !== tile.index)
        .every((t) => state.properties[t.index]?.ownerId === current.id);

    if (current.cash >= price + 50 || (completesSet && current.cash >= price)) {
      return { type: 'BUY_PROPERTY', playerId: current.id };
    }
    return { type: 'SKIP_PROPERTY', playerId: current.id };
  }

  if (state.phase === 'post_roll') {
    // Recover from debt if possible
    if (current.cash < 0) {
      for (const [idxStr, ownership] of Object.entries(state.properties)) {
        const idx = Number(idxStr);
        if (ownership.ownerId === current.id && canSellHouseOnTile(state, current.id, idx)) {
          return { type: 'SELL_HOUSE', playerId: current.id, tileIndex: idx };
        }
      }
      for (const [idxStr, ownership] of Object.entries(state.properties)) {
        const idx = Number(idxStr);
        if (ownership.ownerId === current.id && canMortgageTile(state, current.id, idx)) {
          return { type: 'MORTGAGE_PROPERTY', playerId: current.id, tileIndex: idx };
        }
      }
      const hasAnyAssets = Object.values(state.properties).some((p) => p.ownerId === current.id);
      if (!hasAnyAssets && current.cash < -250) {
        return { type: 'DECLARE_BANKRUPTCY', playerId: current.id };
      }
    }

    // Unmortgage if plenty of cash
    if (current.cash > 300) {
      for (const [idxStr, ownership] of Object.entries(state.properties)) {
        const idx = Number(idxStr);
        const tile = map.tiles[idx];
        if (
          ownership.ownerId === current.id &&
          ownership.mortgaged &&
          canUnmortgageTile(state, current.id, idx) &&
          current.cash >= getUnmortgageCost(tile) + 120
        ) {
          return { type: 'UNMORTGAGE_PROPERTY', playerId: current.id, tileIndex: idx };
        }
      }
    }

    // Build houses on full country sets
    if (current.cash > 220) {
      for (const [idxStr, ownership] of Object.entries(state.properties)) {
        const idx = Number(idxStr);
        const tile = map.tiles[idx];
        if (
          ownership.ownerId === current.id &&
          tile?.countryId &&
          ownsFullCountry(state, current.id, tile.countryId)
        ) {
          const check = canBuildOnTile(state, current.id, idx);
          if (check.ok && current.cash >= (tile.houseCost ?? 100) + 100) {
            return { type: 'BUILD_HOUSE', playerId: current.id, tileIndex: idx };
          }
        }
      }
    }

    if (state.canRollAgain) {
      return { type: 'ROLL_DICE', playerId: current.id };
    }

    return { type: 'END_TURN', playerId: current.id };
  }

  return null;
}

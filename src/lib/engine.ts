import { MYSTERY_TAX_OUTCOMES, SURPRISE_CARDS, TREASURE_CARDS } from '@/data/cards';
import { getMap } from '@/data/maps';
import {
  BoardMapDefinition,
  GameAction,
  GameCard,
  GameSettings,
  GameState,
  LogEntry,
  Player,
  TileData,
  TradeOffer,
  TradeTerms,
} from '@/types/game';

export const DEFAULT_SETTINGS: GameSettings = {
  maxPlayers: 4,
  privateRoom: true,
  allowBots: false,
  mapId: 'bankalhaz_mega',
  doubleRentOnFullSet: true,
  vacationCash: true,
  auction: true,
  dontCollectRentInPrison: false,
  mortgage: true,
  evenBuild: true,
  startingCash: 1500,
  randomizeOrder: true,
};

function deterministicPick<T>(items: T[], seed: number): T {
  const hash = Math.abs((seed * 2654435761) >>> 0);
  return items[hash % items.length];
}

function makeId(prefix = 'id', seed?: number): string {
  if (seed !== undefined) {
    return `${prefix}-${((seed * 2654435761) >>> 0).toString(36)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function addLog(
  state: GameState,
  text: string,
  tone: LogEntry['tone'] = 'info'
): GameState {
  const entry: LogEntry = {
    id: makeId('log', state.version * 31 + state.logs.length + text.length),
    timestamp: Date.now(),
    text,
    tone,
  };
  return {
    ...state,
    logs: [entry, ...state.logs].slice(0, 25),
  };
}

export function createInitialGameState(roomCode: string, hostPlayer: Player): GameState {
  return {
    roomCode,
    status: 'lobby',
    settings: { ...DEFAULT_SETTINGS },
    players: [hostPlayer],
    currentTurnIndex: 0,
    phase: 'waiting_roll',
    dice: [1, 1],
    rollSeq: 0,
    doublesCount: 0,
    canRollAgain: false,
    turnEndsAt: null,
    properties: {},
    vacationCash: 0,
    auction: null,
    trades: [],
    lastCard: null,
    logs: [
      {
        id: makeId('log'),
        timestamp: Date.now(),
        text: `Room ${roomCode} created by ${hostPlayer.name}`,
        tone: 'special',
      },
    ],
    chat: [],
    winnerId: null,
    version: 1,
  };
}

export function getCountryTiles(map: BoardMapDefinition, countryId?: string): TileData[] {
  if (!countryId) return [];
  return map.tiles.filter((t) => t.type === 'property' && t.countryId === countryId);
}

export function ownsFullCountry(
  state: GameState,
  playerId: string,
  countryId?: string
): boolean {
  if (!countryId) return false;
  const map = getMap(state.settings.mapId);
  const countryTiles = getCountryTiles(map, countryId);
  if (countryTiles.length === 0) return false;
  return countryTiles.every((t) => state.properties[t.index]?.ownerId === playerId);
}

export function canBuildOnTile(
  state: GameState,
  playerId: string,
  tileIndex: number
): { ok: boolean; reason?: string } {
  if (state.status !== 'playing') return { ok: false };
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const player = state.players.find((p) => p.id === playerId);
  const ownership = state.properties[tileIndex];
  if (!tile || tile.type !== 'property' || !player || !ownership || ownership.ownerId !== playerId) {
    return { ok: false };
  }
  if (!ownsFullCountry(state, playerId, tile.countryId)) {
    return {
      ok: false,
      reason: map.id === 'egypt' ? 'Own both properties in this governorate first' : 'Own all cities in this country first',
    };
  }
  const area = map.id === 'egypt' ? 'governorate' : 'country';
  const countryTiles = getCountryTiles(map, tile.countryId);
  if (countryTiles.some((t) => state.properties[t.index]?.mortgaged)) {
    return { ok: false, reason: `Unmortgage all cities in this ${area} first` };
  }
  if (ownership.houses >= 5) {
    return { ok: false, reason: 'Max level reached (Hotel)' };
  }
  const cost = tile.houseCost ?? 100;
  if (player.cash < cost) {
    return { ok: false, reason: 'Insufficient cash to build' };
  }
  if (state.settings.evenBuild) {
    const minHouses = Math.min(...countryTiles.map((t) => state.properties[t.index]?.houses ?? 0));
    if (ownership.houses > minHouses) {
      return { ok: false, reason: `Even build rule: upgrade other cities in this ${area} first` };
    }
  }
  return { ok: true };
}

export function canSellHouseOnTile(
  state: GameState,
  playerId: string,
  tileIndex: number
): boolean {
  if (state.status !== 'playing') return false;
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const ownership = state.properties[tileIndex];
  if (!tile || tile.type !== 'property' || !ownership || ownership.ownerId !== playerId) return false;
  if (ownership.houses <= 0) return false;
  if (state.settings.evenBuild) {
    const countryTiles = getCountryTiles(map, tile.countryId);
    const maxHouses = Math.max(...countryTiles.map((t) => state.properties[t.index]?.houses ?? 0));
    if (ownership.houses < maxHouses) return false;
  }
  return true;
}

export function canMortgageTile(state: GameState, playerId: string, tileIndex: number): boolean {
  if (state.status !== 'playing' || !state.settings.mortgage) return false;
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const ownership = state.properties[tileIndex];
  if (!tile || !ownership || ownership.ownerId !== playerId || ownership.mortgaged) return false;
  if (tile.type === 'property' && tile.countryId) {
    const countryTiles = getCountryTiles(map, tile.countryId);
    if (countryTiles.some((t) => (state.properties[t.index]?.houses ?? 0) > 0)) {
      return false;
    }
  }
  return true;
}

export function canSellPropertyTile(
  state: GameState,
  playerId: string,
  tileIndex: number
): { ok: boolean; reason?: string } {
  if (state.status !== 'playing') return { ok: false };
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const ownership = state.properties[tileIndex];
  if (!tile || !ownership || ownership.ownerId !== playerId) return { ok: false };
  if (ownership.mortgaged) {
    return { ok: false, reason: 'Unmortgage this property before selling it' };
  }
  if (tile.type === 'property' && tile.countryId) {
    const countryTiles = getCountryTiles(map, tile.countryId);
    if (countryTiles.some((t) => (state.properties[t.index]?.houses ?? 0) > 0)) {
      return { ok: false, reason: 'Sell all buildings in this country first' };
    }
  }
  return { ok: true };
}

export function canUnmortgageTile(state: GameState, playerId: string, tileIndex: number): boolean {
  if (state.status !== 'playing' || !state.settings.mortgage) return false;
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const player = state.players.find((p) => p.id === playerId);
  const ownership = state.properties[tileIndex];
  if (!tile || !player || !ownership || ownership.ownerId !== playerId || !ownership.mortgaged) return false;
  return player.cash >= getUnmortgageCost(tile);
}

export function getUnmortgageCost(tile: TileData): number {
  return Math.ceil((tile.price ?? 0) * 0.55);
}

export function isPropertyTradable(state: GameState, tileIndex: number): boolean {
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  if (!tile) return false;
  if (tile.type === 'property' && tile.countryId) {
    const countryTiles = getCountryTiles(map, tile.countryId);
    return countryTiles.every((t) => (state.properties[t.index]?.houses ?? 0) === 0);
  }
  return true;
}

export function getTrades(state: GameState): TradeOffer[] {
  return state.trades ?? (state.pendingTrade ? [state.pendingTrade] : []);
}

function cancelPendingTrades(state: GameState, playerId?: string): GameState {
  const trades = getTrades(state);
  const shouldCancel = (trade: TradeOffer) => trade.status === 'pending' &&
    (!playerId || trade.fromPlayerId === playerId || trade.toPlayerId === playerId);
  if (!trades.some(shouldCancel)) return state;
  return {
    ...state,
    trades: trades.map((trade) => shouldCancel(trade) ? { ...trade, status: 'cancelled' } : trade),
    pendingTrade: null,
  };
}

function canTrade(state: GameState, trade: TradeTerms): boolean {
  const from = state.players.find((p) => p.id === trade.fromPlayerId);
  const to = state.players.find((p) => p.id === trade.toPlayerId);
  if (!from || !to || from.bankrupt || to.bankrupt || from.id === to.id) return false;

  const canOffer = (player: Player, cash: number, properties: number[]) =>
    Number.isSafeInteger(cash) &&
    cash >= 0 &&
    cash <= Math.max(0, player.cash) &&
    new Set(properties).size === properties.length &&
    properties.every(
      (idx) => state.properties[idx]?.ownerId === player.id && isPropertyTradable(state, idx)
    );

  return (
    canOffer(from, trade.offerCash, trade.offerPropertyIndices) &&
    canOffer(to, trade.requestCash, trade.requestPropertyIndices) &&
    Boolean(
      trade.offerCash ||
      trade.requestCash ||
      trade.offerPropertyIndices.length ||
      trade.requestPropertyIndices.length
    )
  );
}

function applyTrade(state: GameState, trade: TradeOffer): GameState {
  const properties = { ...state.properties };
  for (const idx of trade.offerPropertyIndices) {
    properties[idx] = { ...properties[idx], ownerId: trade.toPlayerId };
  }
  for (const idx of trade.requestPropertyIndices) {
    properties[idx] = { ...properties[idx], ownerId: trade.fromPlayerId };
  }
  return {
    ...state,
    players: state.players.map((p) => {
      if (p.id === trade.fromPlayerId) return { ...p, cash: p.cash - trade.offerCash + trade.requestCash };
      if (p.id === trade.toPlayerId) return { ...p, cash: p.cash + trade.offerCash - trade.requestCash };
      return p;
    }),
    properties,
  };
}

export function getTurnClockKey(state: GameState): string {
  const current = state.players[state.currentTurnIndex];
  if (
    state.status !== 'playing' ||
    state.phase === 'auction' ||
    state.phase === 'awaiting_jail_release' ||
    !current ||
    current.cash < 0 ||
    !state.turnEndsAt
  ) {
    return '';
  }
  return `${current.id}-${state.phase}-${state.rollSeq}-${state.turnEndsAt}`;
}

export const AIRPORT_RENTS = [25, 50, 100, 200] as const;
export const UTILITY_RENT_MULTIPLIERS = [4, 10] as const;

export function calculateRent(
  state: GameState,
  tileIndex: number,
  diceSum: number
): number {
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const ownership = state.properties[tileIndex];
  if (!tile || !ownership || ownership.mortgaged) return 0;

  const owner = state.players.find((p) => p.id === ownership.ownerId);
  if (!owner || owner.bankrupt) return 0;
  if (state.settings.dontCollectRentInPrison && owner.inPrison) return 0;

  if (tile.type === 'airport') {
    const ownedAirports = map.tiles.filter(
      (t) =>
        t.type === 'airport' &&
        state.properties[t.index]?.ownerId === owner.id &&
        !state.properties[t.index]?.mortgaged
    ).length;
    return AIRPORT_RENTS[Math.min(AIRPORT_RENTS.length, Math.max(1, ownedAirports)) - 1];
  }

  if (tile.type === 'utility') {
    const ownedUtilities = map.tiles.filter(
      (t) =>
        t.type === 'utility' &&
        state.properties[t.index]?.ownerId === owner.id &&
        !state.properties[t.index]?.mortgaged
    ).length;
    const multiplier = UTILITY_RENT_MULTIPLIERS[ownedUtilities >= 2 ? 1 : 0];
    return multiplier * Math.max(2, diceSum);
  }

  if (tile.type === 'property' && tile.rents) {
    if (ownership.houses > 0) {
      return tile.rents[Math.min(5, ownership.houses)];
    }
    const base = tile.rents[0];
    if (state.settings.doubleRentOnFullSet && ownsFullCountry(state, owner.id, tile.countryId)) {
      return base * 2;
    }
    return base;
  }

  return 0;
}

function getPrisonIndex(map: BoardMapDefinition): number {
  const found = map.tiles.find((t) => t.type === 'prison');
  return found ? found.index : map.sideCount + 1;
}

function advanceTurnToNext(state: GameState): GameState {
  const activeCount = state.players.filter((p) => !p.bankrupt).length;
  if (activeCount <= 1) {
    const winner = state.players.find((p) => !p.bankrupt) ?? null;
    return {
      ...state,
      status: 'finished',
      phase: 'game_over',
      winnerId: winner?.id ?? null,
      canRollAgain: false,
      doublesCount: 0,
      turnEndsAt: null,
    };
  }

  let working = state;
  let nextIdx = (working.currentTurnIndex + 1) % working.players.length;
  let guard = 0;

  while (guard < working.players.length * 2) {
    const candidate = working.players[nextIdx];
    if (!candidate || candidate.bankrupt) {
      nextIdx = (nextIdx + 1) % working.players.length;
      guard++;
      continue;
    }
    if (candidate.skipTurns > 0 && candidate.cash >= 0) {
      working = {
        ...working,
        players: working.players.map((p) =>
          p.id === candidate.id ? { ...p, skipTurns: p.skipTurns - 1 } : p
        ),
      };
      working = addLog(working, `${candidate.name} is paused and skipped this turn.`, 'warn');
      nextIdx = (nextIdx + 1) % working.players.length;
      guard++;
      continue;
    }
    break;
  }

  return {
    ...working,
    currentTurnIndex: nextIdx,
    phase: 'waiting_roll',
    doublesCount: 0,
    canRollAgain: false,
    turnEndsAt: Date.now() + 30000,
    auction: null,
    lastCard: null,
  };
}

function sendPlayerToPrison(state: GameState, playerId: string, reason: string): GameState {
  const map = getMap(state.settings.mapId);
  const prisonIdx = getPrisonIndex(map);
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  const nextState: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, position: prisonIdx, inPrison: true, prisonTurns: 0 } : p
    ),
    doublesCount: 0,
    canRollAgain: false,
    phase: 'post_roll',
  };
  return addLog(nextState, `${player.name}: ${reason}`, 'bad');
}

function startAuction(state: GameState, tileIndex: number): GameState {
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const eligible = state.players.filter((p) => !p.bankrupt && p.cash >= 2);
  if (!tile || eligible.length === 0) {
    const next = addLog(
      state,
      `No players with enough cash to auction ${tile?.name ?? ''}`,
      'warn'
    );
    return { ...next, phase: 'post_roll' };
  }

  const next: GameState = {
    ...state,
    phase: 'auction',
    auction: {
      tileIndex,
      currentBid: 0,
      highestBidderId: null,
      passedPlayerIds: [],
      history: [],
      endsAt: Date.now() + 7000,
      active: true,
    },
  };
  return addLog(next, `Auction started for ${tile.name}!`, 'special');
}

function applyCardEffect(state: GameState, playerId: string, card: GameCard, diceSum: number): GameState {
  const map = getMap(state.settings.mapId);
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  let next: GameState = {
    ...state,
    lastCard: { ...card, playerName: player.name, playerId },
  };
  next = addLog(
    next,
    `${player.name} drew (${card.deck.toUpperCase()}): ${card.title}`,
    'special'
  );

  const act = card.action;
  switch (act.type) {
    case 'ADD_CASH': {
      return {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, cash: p.cash + act.amount } : p
        ),
        phase: 'post_roll',
      };
    }
    case 'PAY_CASH': {
      return {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, cash: p.cash - act.amount } : p
        ),
        vacationCash: next.settings.vacationCash ? next.vacationCash + act.amount : next.vacationCash,
        phase: 'post_roll',
      };
    }
    case 'COLLECT_FROM_PLAYERS': {
      const others = next.players.filter((p) => p.id !== playerId && !p.bankrupt);
      const total = others.length * act.amount;
      return {
        ...next,
        players: next.players.map((p) => {
          if (p.id === playerId) return { ...p, cash: p.cash + total };
          if (!p.bankrupt) return { ...p, cash: p.cash - act.amount };
          return p;
        }),
        phase: 'post_roll',
      };
    }
    case 'PAY_TO_PLAYERS': {
      const others = next.players.filter((p) => p.id !== playerId && !p.bankrupt);
      const total = others.length * act.amount;
      return {
        ...next,
        players: next.players.map((p) => {
          if (p.id === playerId) return { ...p, cash: p.cash - total };
          if (!p.bankrupt) return { ...p, cash: p.cash + act.amount };
          return p;
        }),
        phase: 'post_roll',
      };
    }
    case 'SKIP_TURN': {
      return {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, skipTurns: p.skipTurns + act.turns } : p
        ),
        canRollAgain: false,
        phase: 'post_roll',
      };
    }
    case 'GET_OUT_CARD': {
      return {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, getOutOfPrisonCards: p.getOutOfPrisonCards + 1 } : p
        ),
        phase: 'post_roll',
      };
    }
    case 'GO_TO_PRISON': {
      return sendPlayerToPrison(next, playerId, 'Sent to prison by a card!');
    }
    case 'REPAIRS': {
      let houses = 0;
      let hotels = 0;
      Object.values(next.properties).forEach((prop) => {
        if (prop.ownerId === playerId) {
          if (prop.houses === 5) hotels += 1;
          else houses += prop.houses;
        }
      });
      const cost = houses * act.perHouse + hotels * act.perHotel;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, cash: p.cash - cost } : p
        ),
        vacationCash: next.settings.vacationCash ? next.vacationCash + cost : next.vacationCash,
        phase: 'post_roll',
      };
      if (cost > 0) {
        next = addLog(next, `${player.name} paid $${cost} for property repairs`, 'warn');
      }
      return next;
    }
    case 'MOVE_TO': {
      const passedStart = act.collectStart && act.tileIndex <= player.position;
      const bonus = passedStart || act.tileIndex === 0 ? 200 : 0;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, position: act.tileIndex, cash: p.cash + bonus } : p
        ),
      };
      if (bonus > 0) {
        next = addLog(next, `${player.name} reached START and collected $200!`, 'good');
      }
      if (act.tileIndex === 0) {
        return { ...next, phase: 'post_roll' };
      }
      return resolveLanding(next, playerId, act.tileIndex, diceSum, true);
    }
    case 'MOVE_NEAR_START': {
      const targetIdx = map.tiles.length - 2; // 2 tiles before START
      const passedStart = targetIdx < player.position;
      const bonus = passedStart ? 200 : 0;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, position: targetIdx, cash: p.cash + bonus } : p
        ),
      };
      if (bonus > 0) {
        next = addLog(next, `${player.name} passed START and collected $200!`, 'good');
      }
      return resolveLanding(next, playerId, targetIdx, diceSum, true);
    }
    case 'MOVE_REL': {
      const len = map.tiles.length;
      const raw = player.position + act.steps;
      const passedStart = act.steps > 0 && raw >= len;
      const newPos = (raw + len) % len;
      const bonus = passedStart ? 200 : 0;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, position: newPos, cash: p.cash + bonus } : p
        ),
      };
      if (bonus > 0) {
        next = addLog(next, `${player.name} passed START and collected $200!`, 'good');
      }
      return resolveLanding(next, playerId, newPos, diceSum, true);
    }
    case 'NEAREST_AIRPORT': {
      const len = map.tiles.length;
      let target = player.position;
      let passedStart = false;
      for (let step = 1; step <= len; step++) {
        const idx = (player.position + step) % len;
        if (idx === 0) passedStart = true;
        if (map.tiles[idx]?.type === 'airport') {
          target = idx;
          break;
        }
      }
      const bonus = passedStart ? 200 : 0;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === playerId ? { ...p, position: target, cash: p.cash + bonus } : p
        ),
      };
      if (bonus > 0) {
        next = addLog(next, `${player.name} passed START (+$200)`, 'good');
      }
      return resolveLanding(next, playerId, target, diceSum, true);
    }
  }
}

function resolveLanding(
  state: GameState,
  playerId: string,
  tileIndex: number,
  diceSum: number,
  fromCard = false
): GameState {
  const map = getMap(state.settings.mapId);
  const tile = map.tiles[tileIndex];
  const player = state.players.find((p) => p.id === playerId);
  if (!tile || !player) return { ...state, phase: 'post_roll' };

  switch (tile.type) {
    case 'start':
    case 'prison': {
      return { ...state, phase: 'post_roll' };
    }
    case 'go_to_prison': {
      return sendPlayerToPrison(state, playerId, 'Landed on Go to Prison!');
    }
    case 'vacation': {
      if (state.settings.vacationCash && state.vacationCash > 0) {
        const pot = state.vacationCash;
        const next: GameState = {
          ...state,
          vacationCash: 0,
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash + pot } : p
          ),
          phase: 'post_roll',
        };
        return addLog(next, `${player.name} collected $${pot} Vacation Cash!`, 'good');
      }
      return { ...state, phase: 'post_roll' };
    }
    case 'tax': {
      const outcome = deterministicPick(
        MYSTERY_TAX_OUTCOMES,
        state.version * 13 + state.rollSeq * 7 + diceSum + tileIndex
      );
      let delta = 0;
      if (outcome.mode === 'percent') {
        delta = -(player.cash > 0 ? Math.floor((player.cash * outcome.value) / 100) : 0);
      } else if (outcome.mode === 'flat') {
        delta = -outcome.value;
      } else {
        delta = outcome.value;
      }

      const paidToPot = delta < 0 ? Math.abs(delta) : 0;
      const taxCard: GameCard = {
        id: outcome.id,
        deck: 'tax',
        title: outcome.title,
        description: outcome.description,
        action: { type: delta >= 0 ? 'ADD_CASH' : 'PAY_CASH', amount: Math.abs(delta) },
      };

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId ? { ...p, cash: p.cash + delta } : p
        ),
        vacationCash: state.settings.vacationCash
          ? state.vacationCash + paidToPot
          : state.vacationCash,
        lastCard: { ...taxCard, playerName: player.name, playerId },
        phase: 'post_roll',
      };
      return addLog(
        next,
        `${player.name} hit Mystery Tax (${outcome.title}): ${
          delta >= 0 ? `+$${delta}` : `-$${Math.abs(delta)}`
        }`,
        delta >= 0 ? 'good' : 'warn'
      );
    }
    case 'treasure':
    case 'surprise': {
      if (fromCard) {
        return { ...state, phase: 'post_roll' };
      }
      const deck = tile.type === 'treasure' ? TREASURE_CARDS : SURPRISE_CARDS;
      const card = deterministicPick(
        deck,
        state.version * 17 + state.rollSeq * 11 + diceSum + tileIndex
      );
      return applyCardEffect(state, playerId, card, diceSum);
    }
    case 'property':
    case 'airport':
    case 'utility': {
      const ownership = state.properties[tileIndex];
      if (!ownership) {
        const price = tile.price ?? 100;
        if (player.cash >= price) {
          return { ...state, phase: 'awaiting_buy' };
        }
        if (state.settings.auction) {
          return startAuction(state, tileIndex);
        }
        const next = addLog(
          state,
          `${player.name} cannot afford ${tile.name} ($${price})`,
          'info'
        );
        return { ...next, phase: 'post_roll' };
      }

      if (ownership.ownerId === playerId) {
        return { ...state, phase: 'post_roll' };
      }

      const owner = state.players.find((p) => p.id === ownership.ownerId);
      if (!owner || owner.bankrupt) {
        return { ...state, phase: 'post_roll' };
      }

      const rent = calculateRent(state, tileIndex, diceSum);
      if (rent <= 0) {
        const reason = ownership.mortgaged
          ? `${tile.name} is mortgaged — $0 rent`
          : `${owner.name} is in prison — $0 rent`;
        const next = addLog(state, reason, 'info');
        return { ...next, phase: 'post_roll' };
      }

      const next: GameState = {
        ...state,
        players: state.players.map((p) => {
          if (p.id === playerId) return { ...p, cash: p.cash - rent };
          if (p.id === owner.id) return { ...p, cash: p.cash + rent };
          return p;
        }),
        phase: 'post_roll',
      };
      return addLog(
        next,
        `${player.name} paid $${rent} rent to ${owner.name} (${tile.name})`,
        'bad'
      );
    }
  }
}

export function reduceGameState(state: GameState, action: GameAction): GameState {
  const next = applyGameAction(state, action);
  if (state.status === 'playing' && next.status === 'finished') return cancelPendingTrades(next);
  if (next === state || next.status !== 'playing') return next;

  const current = next.players[next.currentTurnIndex];
  const previous = state.players[state.currentTurnIndex];
  if (!current || current.id !== previous?.id || previous.cash >= 0 || current.cash < 0) return next;

  if (next.phase === 'awaiting_jail_release') {
    const sum = next.dice[0] + next.dice[1];
    const position = (current.position + sum) % getMap(next.settings.mapId).tiles.length;
    const released = {
      ...next,
      players: next.players.map((p) =>
        p.id === current.id ? { ...p, inPrison: false, prisonTurns: 0, position } : p
      ),
      turnEndsAt: Date.now() + 30000,
    };
    return resolveLanding(released, current.id, position, sum);
  }

  if (next.phase === 'waiting_roll' && current.skipTurns > 0) {
    const skipped = {
      ...next,
      players: next.players.map((p) =>
        p.id === current.id ? { ...p, skipTurns: p.skipTurns - 1 } : p
      ),
    };
    return advanceTurnToNext(addLog(skipped, `${current.name} is paused and skipped this turn.`, 'warn'));
  }

  return { ...next, turnEndsAt: Date.now() + 30000 };
}

function applyGameAction(state: GameState, action: GameAction): GameState {
  const bump = (s: GameState): GameState => ({ ...s, version: s.version + 1 });

  switch (action.type) {
    case 'UPDATE_SETTINGS': {
      const actor = state.players.find((p) => p.id === action.playerId);
      if (!actor?.isHost || state.status !== 'lobby') return state;
      return bump({
        ...state,
        settings: { ...state.settings, ...action.settings },
      });
    }

    case 'UPDATE_APPEARANCE': {
      return bump({
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId
            ? {
                ...p,
                name: action.name?.trim() ? action.name.trim().slice(0, 18) : p.name,
                colorId: action.colorId ?? p.colorId,
              }
            : p
        ),
      });
    }

    case 'ADD_BOT': {
      const actor = state.players.find((p) => p.id === action.playerId);
      if (!actor?.isHost || state.status !== 'lobby') return state;
      if (state.players.length >= state.settings.maxPlayers) return state;

      const botNames = ['Bot Alex', 'Bot Sara', 'Bot Karim', 'Bot Noor', 'Bot Omar', 'Bot Leo', 'Bot Maya'];
      const usedColors = new Set(state.players.map((p) => p.colorId));
      const palette = ['sky', 'gold', 'teal', 'orange', 'pink', 'lime', 'cyan', 'red', 'green', 'blue'];
      const colorId = palette.find((c) => !usedColors.has(c)) ?? palette[state.players.length % palette.length];
      const botCount = state.players.filter((p) => p.isBot).length;
      const botPlayer: Player = {
        id: makeId('bot'),
        name: botNames[botCount % botNames.length],
        colorId,
        isHost: false,
        isBot: true,
        connected: true,
        cash: state.settings.startingCash,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        skipTurns: 0,
        getOutOfPrisonCards: 0,
        bankrupt: false,
      };
      return bump(
        addLog({ ...state, players: [...state.players, botPlayer] }, `${botPlayer.name} joined the room`, 'info')
      );
    }

    case 'ADD_LOCAL_PLAYER': {
      const actor = state.players.find((p) => p.id === action.playerId);
      if (!actor?.isHost || state.status !== 'lobby') return state;
      if (state.players.length >= state.settings.maxPlayers) return state;
      const cleanName = action.name.trim().slice(0, 18) || `Player ${state.players.length + 1}`;
      const localPlayer: Player = {
        id: makeId('local', state.version + state.players.length),
        name: cleanName,
        colorId: action.colorId,
        isHost: false,
        isBot: false,
        isLocal: true,
        connected: true,
        cash: state.settings.startingCash,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        skipTurns: 0,
        getOutOfPrisonCards: 0,
        bankrupt: false,
      };
      return bump(
        addLog({ ...state, players: [...state.players, localPlayer] }, `Added local player ${localPlayer.name}`, 'info')
      );
    }

    case 'JOIN_PLAYER': {
      const existing = state.players.find((p) => p.id === action.player.id);
      if (existing) {
        if (existing.connected) return state;
        return bump({
          ...state,
          players: state.players.map((p) =>
            p.id === existing.id ? { ...p, connected: true } : p
          ),
        });
      }
      if (state.status !== 'lobby' || state.players.length >= state.settings.maxPlayers) {
        return state;
      }
      const newPlayer: Player = {
        id: action.player.id,
        name: action.player.name.trim().slice(0, 18) || `Player ${state.players.length + 1}`,
        colorId: action.player.colorId || 'gold',
        isHost: false,
        isBot: false,
        connected: true,
        cash: state.settings.startingCash,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        skipTurns: 0,
        getOutOfPrisonCards: 0,
        bankrupt: false,
      };
      return bump(
        addLog({ ...state, players: [...state.players, newPlayer] }, `${newPlayer.name} joined the room`, 'good')
      );
    }

    case 'REMOVE_PLAYER': {
      const actor = state.players.find((p) => p.id === action.playerId);
      if (!actor?.isHost || state.status !== 'lobby' || action.targetId === actor.id) return state;
      return bump({
        ...state,
        players: state.players.filter((p) => p.id !== action.targetId),
      });
    }

    case 'START_GAME': {
      const actor = state.players.find((p) => p.id === action.playerId);
      if (!actor?.isHost || state.status !== 'lobby' || state.players.length < 2) return state;

      let ordered = state.players.map((p) => ({
        ...p,
        cash: state.settings.startingCash,
        position: 0,
        inPrison: false,
        prisonTurns: 0,
        skipTurns: 0,
        getOutOfPrisonCards: 0,
        bankrupt: false,
      }));
      if (action.shuffledIds && action.shuffledIds.length === ordered.length) {
        const byId = new Map(ordered.map((p) => [p.id, p]));
        const reordered = action.shuffledIds
          .map((id) => byId.get(id))
          .filter((p): p is Player => Boolean(p));
        if (reordered.length === ordered.length) ordered = reordered;
      } else if (state.settings.randomizeOrder) {
        ordered = [...ordered].sort((a, b) => a.id.localeCompare(b.id));
      }
      const next: GameState = {
        ...state,
        status: 'playing',
        players: ordered,
        currentTurnIndex: 0,
        phase: 'waiting_roll',
        dice: [1, 1],
        rollSeq: 0,
        doublesCount: 0,
        canRollAgain: false,
        turnEndsAt: Date.now() + 30000,
        properties: {},
        vacationCash: 0,
        auction: null,
        trades: [],
        pendingTrade: null,
        lastCard: null,
        winnerId: null,
      };
      return bump(
        addLog(next, `Game started! First turn: ${ordered[0].name}`, 'special')
      );
    }

    case 'ROLL_DICE': {
      if (state.status !== 'playing') return state;
      const current = state.players[state.currentTurnIndex];
      if (!current || current.id !== action.playerId || current.cash < 0) return state;
      if (action.expectedRollSeq !== undefined && action.expectedRollSeq !== state.rollSeq) return state;
      if (state.phase !== 'waiting_roll' && !(state.phase === 'post_roll' && state.canRollAgain)) {
        return state;
      }

      const d1 = action.rolledDice?.[0] ?? (((state.version + 1) % 6) + 1);
      const d2 = action.rolledDice?.[1] ?? (((state.rollSeq + 3) % 6) + 1);
      const sum = d1 + d2;
      const isDoubles = d1 === d2;
      const map = getMap(state.settings.mapId);
      const len = map.tiles.length;

      let next: GameState = {
        ...state,
        dice: [d1, d2],
        rollSeq: state.rollSeq + 1,
        canRollAgain: false,
        turnEndsAt: Date.now() + 30000,
        lastCard: null,
      };

      // Handle Prison Roll
      if (current.inPrison) {
        if (isDoubles) {
          const newPos = (current.position + sum) % len;
          next = {
            ...next,
            players: next.players.map((p) =>
              p.id === current.id
                ? { ...p, inPrison: false, prisonTurns: 0, position: newPos }
                : p
            ),
            doublesCount: 0,
            canRollAgain: false,
          };
          next = addLog(next, `${current.name} rolled doubles (${d1}+${d2}) and escaped prison!`, 'good');
          return bump(resolveLanding(next, current.id, newPos, sum));
        }

        const attempts = current.prisonTurns + 1;
        if (attempts >= 3) {
          const canLeave = current.cash >= 50;
          const newPos = (current.position + sum) % len;
          next = {
            ...next,
            players: next.players.map((p) =>
              p.id === current.id
                ? {
                    ...p,
                    inPrison: !canLeave,
                    prisonTurns: canLeave ? 0 : attempts,
                    cash: p.cash - 50,
                    position: canLeave ? newPos : p.position,
                  }
                : p
            ),
            vacationCash: next.settings.vacationCash ? next.vacationCash + 50 : next.vacationCash,
            phase: canLeave ? 'post_roll' : 'awaiting_jail_release',
          };
          next = addLog(
            next,
            canLeave
              ? `${current.name} rolled (${d1}+${d2}), paid the $50 fine, and left prison`
              : `${current.name} owes $${50 - current.cash} of the prison fine before moving`,
            'warn'
          );
          return bump(canLeave ? resolveLanding(next, current.id, newPos, sum) : next);
        }

        next = {
          ...next,
          players: next.players.map((p) =>
            p.id === current.id ? { ...p, prisonTurns: attempts } : p
          ),
          phase: 'post_roll',
        };
        return bump(
          addLog(next, `${current.name} rolled (${d1}+${d2}) and stays in prison (${attempts}/3)`, 'info')
        );
      }

      // Normal Roll
      const newDoubles = isDoubles ? state.doublesCount + 1 : 0;
      if (newDoubles >= 3) {
        return bump(
          sendPlayerToPrison(next, current.id, `Rolled 3 consecutive doubles (${d1}+${d2}) -> Go to Prison!`)
        );
      }

      const rawPos = current.position + sum;
      const passedStart = rawPos >= len;
      const newPos = rawPos % len;
      const startBonus = passedStart ? 200 : 0;

      next = {
        ...next,
        doublesCount: newDoubles,
        canRollAgain: isDoubles,
        players: next.players.map((p) =>
          p.id === current.id
            ? { ...p, position: newPos, cash: p.cash + startBonus }
            : p
        ),
      };

      const targetTile = map.tiles[newPos];
      next = addLog(
        next,
        `${current.name} rolled ${d1}+${d2}=${sum}${isDoubles ? ' (Doubles!)' : ''} -> ${targetTile.name}`,
        'info'
      );

      if (passedStart) {
        next = addLog(
          next,
          `${current.name} completed a lap and passed START (+$200)!`,
          'good'
        );
      }

      return bump(resolveLanding(next, current.id, newPos, sum));
    }

    case 'PAY_JAIL_FINE': {
      const current = state.players[state.currentTurnIndex];
      if (!current || current.id !== action.playerId || !current.inPrison || state.phase !== 'waiting_roll') {
        return state;
      }
      if (current.cash < 50) return state;
      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === current.id ? { ...p, inPrison: false, prisonTurns: 0, cash: p.cash - 50 } : p
        ),
        vacationCash: state.settings.vacationCash ? state.vacationCash + 50 : state.vacationCash,
      };
      return bump(addLog(next, `${current.name} paid $50 fine and left prison!`, 'good'));
    }

    case 'USE_JAIL_CARD': {
      const current = state.players[state.currentTurnIndex];
      if (
        !current ||
        current.id !== action.playerId ||
        current.cash < 0 ||
        !current.inPrison ||
        current.getOutOfPrisonCards <= 0 ||
        state.phase !== 'waiting_roll'
      ) {
        return state;
      }
      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === current.id
            ? { ...p, inPrison: false, prisonTurns: 0, getOutOfPrisonCards: p.getOutOfPrisonCards - 1 }
            : p
        ),
      };
      return bump(addLog(next, `${current.name} used a Get Out of Prison Free card!`, 'good'));
    }

    case 'BUY_PROPERTY': {
      if (state.status !== 'playing' || state.phase !== 'awaiting_buy') return state;
      const current = state.players[state.currentTurnIndex];
      if (!current || current.id !== action.playerId) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[current.position];
      const price = tile?.price ?? 0;
      if (!tile || state.properties[tile.index] || current.cash < price) return state;

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === current.id ? { ...p, cash: p.cash - price } : p
        ),
        properties: {
          ...state.properties,
          [tile.index]: { ownerId: current.id, houses: 0, mortgaged: false },
        },
        turnEndsAt: Date.now() + 30000,
        phase: 'post_roll',
      };
      return bump(addLog(next, `${current.name} bought ${tile.name} for $${price}`, 'good'));
    }

    case 'SKIP_PROPERTY': {
      if (state.status !== 'playing' || state.phase !== 'awaiting_buy') return state;
      const current = state.players[state.currentTurnIndex];
      if (!current || current.id !== action.playerId || current.cash < 0) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[current.position];
      if (state.settings.auction) {
        return bump(startAuction(state, current.position));
      }
      return bump(
        addLog({ ...state, phase: 'post_roll' }, `${current.name} left ${tile?.name ?? ''} unbought`, 'info')
      );
    }

    case 'PLACE_BID': {
      if (state.phase !== 'auction' || !state.auction?.active) return state;
      const bidder = state.players.find((p) => p.id === action.playerId);
      if (!bidder || bidder.bankrupt) return state;
      if (state.auction.passedPlayerIds.includes(bidder.id)) return state;
      const minBid = state.auction.currentBid === 0 ? 2 : state.auction.currentBid + 2;
      if (action.amount < minBid || action.amount > bidder.cash) return state;

      const entry = {
        playerId: bidder.id,
        playerName: bidder.name,
        colorId: bidder.colorId,
        amount: action.amount,
        timestamp: Date.now(),
      };

      const next: GameState = {
        ...state,
        auction: {
          ...state.auction,
          currentBid: action.amount,
          highestBidderId: bidder.id,
          history: [entry, ...(state.auction.history ?? [])].slice(0, 20),
          endsAt: Date.now() + 7000,
        },
      };
      return bump(addLog(next, `${bidder.name} bid $${action.amount}`, 'info'));
    }

    case 'PASS_AUCTION': {
      if (state.phase !== 'auction' || !state.auction?.active) return state;
      if (state.auction.passedPlayerIds.includes(action.playerId)) return state;
      if (state.auction.highestBidderId === action.playerId) return state;

      const updatedPassed = [...state.auction.passedPlayerIds, action.playerId];
      const activePlayers = state.players.filter((p) => !p.bankrupt);
      const minNext = Math.max(2, state.auction.currentBid + 2);
      const remaining = activePlayers.filter(
        (p) => !updatedPassed.includes(p.id) && p.cash >= minNext
      );
      const nonPassed = activePlayers.filter((p) => !updatedPassed.includes(p.id));
      const nextAuctionState: GameState = {
        ...state,
        auction: {
          ...state.auction,
          passedPlayerIds: updatedPassed,
        },
      };

      if (
        nonPassed.length === 0 ||
        (state.auction.highestBidderId &&
          remaining.filter((p) => p.id !== state.auction!.highestBidderId).length === 0 &&
          nonPassed.every(
            (p) =>
              p.id === state.auction!.highestBidderId ||
              p.cash < minNext
          ))
      ) {
        return reduceGameState(nextAuctionState, { type: 'FINALIZE_AUCTION' });
      }
      return bump(nextAuctionState);
    }

    case 'FINALIZE_AUCTION': {
      if (state.phase !== 'auction' || !state.auction) return state;
      if (action.expectedVersion !== undefined && state.version !== action.expectedVersion) {
        return state;
      }
      const { tileIndex, currentBid, highestBidderId } = state.auction;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[tileIndex];

      if (highestBidderId && currentBid > 0) {
        const winner = state.players.find((p) => p.id === highestBidderId);
        if (!winner || winner.bankrupt || winner.cash < currentBid) {
          return bump(addLog(
            { ...state, auction: null, turnEndsAt: Date.now() + 30000, phase: 'post_roll' },
            `Auction for ${tile?.name ?? ''} closed because the winning bid could not be paid`,
            'warn'
          ));
        }
        const next: GameState = {
          ...state,
          players: state.players.map((p) =>
            p.id === highestBidderId ? { ...p, cash: p.cash - currentBid } : p
          ),
          properties: {
            ...state.properties,
            [tileIndex]: { ownerId: highestBidderId, houses: 0, mortgaged: false },
          },
          auction: null,
          turnEndsAt: Date.now() + 30000,
          phase: 'post_roll',
        };
        return bump(
          addLog(
            next,
            `${winner?.name ?? ''} won the auction for ${tile?.name ?? ''} at $${currentBid}!`,
            'good'
          )
        );
      }

      return bump(
        addLog(
          { ...state, auction: null, turnEndsAt: Date.now() + 30000, phase: 'post_roll' },
          `Auction for ${tile?.name ?? ''} ended with no bids`,
          'info'
        )
      );
    }

    case 'BUILD_HOUSE': {
      const check = canBuildOnTile(state, action.playerId, action.tileIndex);
      if (!check.ok) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[action.tileIndex];
      const cost = tile.houseCost ?? 100;
      const player = state.players.find((p) => p.id === action.playerId)!;
      const newHouses = state.properties[action.tileIndex].houses + 1;

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId ? { ...p, cash: p.cash - cost } : p
        ),
        properties: {
          ...state.properties,
          [action.tileIndex]: {
            ...state.properties[action.tileIndex],
            houses: newHouses,
          },
        },
      };
      return bump(
        addLog(
          next,
          `${player.name} built ${newHouses === 5 ? 'a Hotel' : `house #${newHouses}`} in ${tile.name} ($${cost})`,
          'good'
        )
      );
    }

    case 'SELL_HOUSE': {
      if (!canSellHouseOnTile(state, action.playerId, action.tileIndex)) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[action.tileIndex];
      const refund = Math.floor((tile.houseCost ?? 100) / 2);
      const player = state.players.find((p) => p.id === action.playerId)!;
      const newHouses = state.properties[action.tileIndex].houses - 1;

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId ? { ...p, cash: p.cash + refund } : p
        ),
        properties: {
          ...state.properties,
          [action.tileIndex]: {
            ...state.properties[action.tileIndex],
            houses: newHouses,
          },
        },
      };
      return bump(
        addLog(next, `${player.name} sold a building in ${tile.name} (+$${refund})`, 'warn')
      );
    }

    case 'SELL_PROPERTY': {
      const check = canSellPropertyTile(state, action.playerId, action.tileIndex);
      if (!check.ok) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[action.tileIndex];
      const refund = Math.floor((tile.price ?? 0) / 2);
      const player = state.players.find((p) => p.id === action.playerId)!;
      const updatedProps = { ...state.properties };
      delete updatedProps[action.tileIndex];

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId ? { ...p, cash: p.cash + refund } : p
        ),
        properties: updatedProps,
      };
      return bump(
        addLog(next, `${player.name} sold ${tile.name} back to the bank (+$${refund})`, 'warn')
      );
    }

    case 'MORTGAGE_PROPERTY': {
      if (!canMortgageTile(state, action.playerId, action.tileIndex)) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[action.tileIndex];
      const cashGain = Math.floor((tile.price ?? 0) / 2);
      const player = state.players.find((p) => p.id === action.playerId)!;

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId ? { ...p, cash: p.cash + cashGain } : p
        ),
        properties: {
          ...state.properties,
          [action.tileIndex]: {
            ...state.properties[action.tileIndex],
            mortgaged: true,
          },
        },
      };
      return bump(
        addLog(next, `${player.name} mortgaged ${tile.name} for $${cashGain}`, 'warn')
      );
    }

    case 'UNMORTGAGE_PROPERTY': {
      if (!canUnmortgageTile(state, action.playerId, action.tileIndex)) return state;
      const map = getMap(state.settings.mapId);
      const tile = map.tiles[action.tileIndex];
      const cost = getUnmortgageCost(tile);
      const player = state.players.find((p) => p.id === action.playerId)!;

      const next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId ? { ...p, cash: p.cash - cost } : p
        ),
        properties: {
          ...state.properties,
          [action.tileIndex]: {
            ...state.properties[action.tileIndex],
            mortgaged: false,
          },
        },
      };
      return bump(
        addLog(next, `${player.name} unmortgaged ${tile.name} for $${cost}`, 'good')
      );
    }

    case 'PROPOSE_TRADE':
    case 'TRANSFER_CASH': {
      if (state.status !== 'playing') return state;
      const isTransfer = action.type === 'TRANSFER_CASH';
      const offer: TradeTerms = isTransfer
        ? {
            fromPlayerId: action.playerId,
            toPlayerId: action.toPlayerId,
            offerCash: action.amount,
            offerPropertyIndices: [],
            requestCash: 0,
            requestPropertyIndices: [],
          }
        : action.offer;
      if (offer.fromPlayerId !== action.playerId || !canTrade(state, offer)) return state;

      const trades = getTrades(state);
      const id = action.tradeId ?? `trade-${state.version + 1}-${action.playerId}`;
      if (trades.some((trade) => trade.id === id)) return state;
      const trade: TradeOffer = {
        ...offer,
        id,
        ...(isTransfer ? { kind: 'cash_transfer' } : {}),
        status: isTransfer ? 'accepted' : 'pending',
        createdAt: action.createdAt ?? Date.now(),
      };
      const from = state.players.find((p) => p.id === trade.fromPlayerId)!;
      const to = state.players.find((p) => p.id === trade.toPlayerId)!;
      const next = isTransfer ? applyTrade(state, trade) : state;
      return bump(
        addLog(
          { ...next, trades: [trade, ...trades], pendingTrade: null },
          isTransfer
            ? `${from.name} sent $${trade.offerCash} to ${to.name}`
            : `${from.name} sent a trade offer to ${to.name}`,
          isTransfer ? 'good' : 'special'
        )
      );
    }

    case 'RESPOND_TRADE':
    case 'CANCEL_TRADE': {
      if (state.status !== 'playing') return state;
      const trades = getTrades(state);
      const trade = trades.find((offer) => offer.id === action.tradeId);
      if (!trade || trade.status !== 'pending') return state;
      const cancels = action.type === 'CANCEL_TRADE';
      if (action.playerId !== (cancels ? trade.fromPlayerId : trade.toPlayerId)) return state;

      const from = state.players.find((p) => p.id === trade.fromPlayerId);
      const to = state.players.find((p) => p.id === trade.toPlayerId);
      let status: TradeOffer['status'];
      let message: string;
      if (cancels) {
        status = 'cancelled';
        message = `${from?.name ?? 'The sender'} withdrew the trade offer`;
      } else if (!action.accept) {
        status = 'declined';
        message = `${to?.name ?? 'The recipient'} declined ${from?.name ?? 'the sender'}'s trade offer`;
      } else if (!canTrade(state, trade)) {
        status = 'cancelled';
        message = 'Trade cancelled because the cash or properties are no longer available';
      } else {
        status = 'accepted';
        message = `Trade completed between ${from!.name} and ${to!.name}!`;
      }
      const next = status === 'accepted' ? applyTrade(state, trade) : state;
      return bump(
        addLog(
          {
            ...next,
            trades: trades.map((offer) => offer.id === trade.id ? { ...trade, status } : offer),
            pendingTrade: null,
          },
          message,
          status === 'accepted' ? 'good' : 'info'
        )
      );
    }

    case 'END_TURN': {
      if (state.status !== 'playing') return state;
      const current = state.players[state.currentTurnIndex];
      if (!current || current.id !== action.playerId || current.cash < 0) return state;
      if (state.phase !== 'post_roll') return state;
      const next = advanceTurnToNext(state);
      const nextPlayer = next.players[next.currentTurnIndex];
      return bump(
        next.status === 'finished'
          ? addLog(next, `Game Over! Winner: ${nextPlayer?.name ?? ''}!`, 'special')
          : addLog(next, `Now ${nextPlayer.name}'s turn`, 'info')
      );
    }

    case 'TURN_TIMEOUT': {
      if (state.status !== 'playing' || state.phase === 'auction' || state.phase === 'game_over') {
        return state;
      }
      if (action.expectedVersion !== undefined && state.version !== action.expectedVersion) {
        return state;
      }
      const current = state.players[state.currentTurnIndex];
      if (!current || current.cash < 0 || state.phase === 'awaiting_jail_release') return state;
      const logged = addLog(
        state,
        `${current.name} ran out of time (30s) — Turn auto-ended!`,
        'warn'
      );
      const next = advanceTurnToNext(logged);
      const nextPlayer = next.players[next.currentTurnIndex];
      return bump(
        next.status === 'finished'
          ? addLog(next, `Game Over! Winner: ${nextPlayer?.name ?? ''}!`, 'special')
          : addLog(next, `Now ${nextPlayer.name}'s turn`, 'info')
      );
    }

    case 'TRANSFER_HOST': {
      const target = state.players.find((p) => p.id === action.newHostId);
      if (!target || target.isBot || target.isLocal) return state;
      if (target.isHost && !action.disconnectedId) return state;
      const next: GameState = {
        ...state,
        players: state.players.map((p) => ({
          ...p,
          isHost: p.id === action.newHostId,
          connected: action.disconnectedId === p.id ? false : p.id === action.newHostId ? true : p.connected,
        })),
      };
      return bump(addLog(next, `${target.name} is now managing the room`, 'special'));
    }

    case 'DECLARE_BANKRUPTCY': {
      if (state.status !== 'playing') return state;
      const target = state.players.find((p) => p.id === action.playerId);
      if (!target || target.bankrupt || target.cash >= 0) return state;

      const updatedProps: typeof state.properties = {};
      Object.entries(state.properties).forEach(([k, v]) => {
        if (v.ownerId !== target.id) {
          updatedProps[Number(k)] = v;
        }
      });

      let next: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === target.id ? { ...p, bankrupt: true, cash: 0 } : p
        ),
        properties: updatedProps,
      };
      next = cancelPendingTrades(next, target.id);
      next = addLog(next, `${target.name} declared bankruptcy!`, 'bad');

      if (next.players[next.currentTurnIndex]?.id === target.id) {
        next = advanceTurnToNext(next);
      } else {
        const alive = next.players.filter((p) => !p.bankrupt);
        if (alive.length <= 1) {
          next = {
            ...next,
            status: 'finished',
            phase: 'game_over',
            winnerId: alive[0]?.id ?? null,
          };
        }
      }
      return bump(next);
    }

    case 'DISMISS_CARD': {
      return bump({ ...state, lastCard: null });
    }

    case 'SEND_CHAT': {
      const sender = state.players.find((p) => p.id === action.playerId);
      const clean = action.text.trim().slice(0, 220);
      if (!sender || !clean) return state;
      return bump({
        ...state,
        chat: [
          ...state.chat,
          {
            id: makeId('msg'),
            playerId: sender.id,
            playerName: sender.name,
            colorId: sender.colorId,
            text: clean,
            timestamp: Date.now(),
          },
        ].slice(-50),
      });
    }

    case 'RESTART_GAME': {
      const actor = state.players.find((p) => p.id === action.playerId);
      if (!actor?.isHost) return state;
      return bump({
        ...state,
        status: 'lobby',
        phase: 'waiting_roll',
        players: state.players.map((p) => ({
          ...p,
          cash: state.settings.startingCash,
          position: 0,
          inPrison: false,
          prisonTurns: 0,
          skipTurns: 0,
          getOutOfPrisonCards: 0,
          bankrupt: false,
        })),
        properties: {},
        vacationCash: 0,
        auction: null,
        trades: [],
        pendingTrade: null,
        lastCard: null,
        turnEndsAt: null,
        winnerId: null,
      });
    }
  }
}

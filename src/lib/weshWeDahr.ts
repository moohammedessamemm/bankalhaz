export const ROUND_COUNT = 3;
export const TURNS_PER_ROUND = 4;

export interface CardPlayer {
  name: string;
  bot?: boolean;
}

type Slot = 0 | 1 | 2;
type Row<T> = [T, T, T];
type Phase = 'memorize' | 'ready' | 'choose' | 'peek' | 'peeked' | 'score';
type Move = 'stock_swap' | 'discard_swap' | 'discard' | 'peek';

export interface CardMatch {
  players: CardPlayer[];
  round: number;
  seat: number;
  phase: Phase;
  handoff: boolean;
  hands: Row<number>[];
  known: Row<number | null>[];
  stock: number[];
  discard: number[];
  turns: number[];
  peekUsed: boolean[];
  peekedSlot: Slot | null;
  incoming: { card: number; source: 'stock' | 'discard' } | null;
  scores: number[][];
  lastMove: { seat: number; type: Move } | null;
}

export type CardAction =
  | { type: 'HANDOFF' | 'HIDE' | 'DRAW' | 'TAKE' | 'DISCARD' | 'PEEK' | 'CANCEL' }
  | { type: 'SELECT'; slot: Slot };

function dealRound(
  players: CardPlayer[],
  scores: number[][],
  random: () => number
): CardMatch {
  const deck = Array.from({ length: 40 }, (_, index) => index % 10);
  for (let index = deck.length - 1; index > 0; index--) {
    const j = Math.floor(random() * (index + 1));
    [deck[index], deck[j]] = [deck[j], deck[index]];
  }
  const seat = scores.length % players.length;
  const cardCount = players.length * 3;
  return {
    players,
    round: scores.length + 1,
    seat,
    phase: 'memorize',
    handoff: !players.some((player) => player.bot),
    hands: players.map((_, index) => [deck[index * 3], deck[index * 3 + 1], deck[index * 3 + 2]]),
    known: players.map(() => [null, null, null]),
    stock: deck.slice(cardCount + 1),
    discard: [deck[cardCount]],
    turns: players.map(() => 0),
    peekUsed: players.map(() => false),
    peekedSlot: null,
    incoming: null,
    scores,
    lastMove: null,
  };
}

export function startMatch(players: CardPlayer[], random = Math.random): CardMatch {
  return dealRound(players, [], random);
}

export function nextRound(state: CardMatch, random = Math.random): CardMatch {
  if (state.phase !== 'score' || state.round >= ROUND_COUNT) return state;
  return dealRound(state.players, state.scores, random);
}

export function scoreHand([first, middle, last]: Row<number>): number {
  return first === last ? middle : first + middle + last;
}

export function totalScore(state: CardMatch, seat: number): number {
  return state.scores.reduce((total, round) => total + round[seat], 0);
}

function finishTurn(state: CardMatch, type: Move): CardMatch {
  const turns = state.turns.map((turn, index) => turn + Number(index === state.seat));
  const lastMove = { seat: state.seat, type };
  const cleared = { ...state, turns, lastMove, incoming: null, peekedSlot: null };

  if (turns.every((turn) => turn === TURNS_PER_ROUND)) {
    return {
      ...cleared,
      phase: 'score',
      scores: [...state.scores, state.hands.map(scoreHand)],
    };
  }

  return {
    ...cleared,
    seat: (state.seat + 1) % state.players.length,
    phase: 'ready',
    handoff: !state.players.some((player) => player.bot),
  };
}

function remember(state: CardMatch, slot: Slot, card: number): Row<number | null>[] {
  return state.known.map((row, seat) => {
    if (seat !== state.seat) return row;
    const next: Row<number | null> = [...row];
    next[slot] = card;
    return next;
  });
}

export function playCardAction(state: CardMatch, action: CardAction): CardMatch {
  if (state.handoff) return action.type === 'HANDOFF' ? { ...state, handoff: false } : state;
  const hand = state.hands[state.seat];

  switch (action.type) {
    case 'HIDE': {
      if (state.phase === 'peeked') return finishTurn(state, 'peek');
      if (state.phase !== 'memorize') return state;
      const seat = (state.seat + 1) % state.players.length;
      const allSeen = seat === (state.round - 1) % state.players.length;
      return {
        ...state,
        seat,
        known: remember(state, 1, hand[1]),
        phase: allSeen ? 'ready' : 'memorize',
        handoff: !state.players.some((player) => player.bot),
      };
    }
    case 'DRAW': {
      if (state.phase !== 'ready' || !state.stock.length) return state;
      return {
        ...state,
        stock: state.stock.slice(1),
        phase: 'choose',
        incoming: { card: state.stock[0], source: 'stock' },
      };
    }
    case 'TAKE': {
      if (state.phase !== 'ready') return state;
      return { ...state, phase: 'choose', incoming: { card: state.discard[0], source: 'discard' } };
    }
    case 'DISCARD': {
      const incoming = state.incoming;
      if (state.phase !== 'choose' || incoming?.source !== 'stock') return state;
      return finishTurn({ ...state, discard: [incoming.card, ...state.discard] }, 'discard');
    }
    case 'PEEK':
      return state.phase === 'ready' && !state.peekUsed[state.seat] ? { ...state, phase: 'peek' } : state;
    case 'CANCEL': {
      if (state.phase !== 'peek' && state.incoming?.source !== 'discard') return state;
      return { ...state, phase: 'ready', incoming: null };
    }
    case 'SELECT': {
      const { slot } = action;
      if (slot !== 0 && slot !== 1 && slot !== 2) return state;
      if (state.phase === 'peek') {
        return {
          ...state,
          phase: 'peeked',
          peekUsed: state.peekUsed.map((used, seat) => used || seat === state.seat),
          peekedSlot: slot,
          known: remember(state, slot, hand[slot]),
        };
      }
      const incoming = state.incoming;
      if (state.phase !== 'choose' || !incoming) return state;
      const nextHand: Row<number> = [...hand];
      nextHand[slot] = incoming.card;
      const hands = state.hands.map((row, seat) => seat === state.seat ? nextHand : row);
      const discard = incoming.source === 'discard' ? state.discard.slice(1) : state.discard;
      return finishTurn({
        ...state,
        hands,
        discard: [hand[slot], ...discard],
        known: remember(state, slot, incoming.card),
      }, incoming.source === 'stock' ? 'stock_swap' : 'discard_swap');
    }
    case 'HANDOFF':
      return state;
  }
}

const SLOTS = [0, 1, 2] as const;

function evaluateRow([first, middle, last]: Row<number | null>): number {
  if (first !== null && first === last) return middle ?? 4.5;
  return (first ?? 4.5) + (middle ?? 4.5) + (last ?? 4.5);
}

function bestSwap(row: Row<number | null>, card: number) {
  const initial = evaluateRow(row);
  let best: { slot: Slot; gain: number } | null = null;
  for (const slot of SLOTS) {
    const trial: Row<number | null> = [...row];
    trial[slot] = card;
    const gain = initial - evaluateRow(trial);
    if (gain > (best?.gain ?? 0)) best = { slot, gain };
  }
  return best;
}

export function getBotCardAction(state: CardMatch): CardAction | null {
  if (!state.players[state.seat].bot || state.phase === 'score') return null;
  if (state.phase === 'memorize' || state.phase === 'peeked') return { type: 'HIDE' };
  const row = state.known[state.seat];
  if (state.phase === 'choose' && state.incoming) {
    const best = bestSwap(row, state.incoming.card);
    if (best) return { type: 'SELECT', slot: best.slot };
    return { type: state.incoming.source === 'stock' ? 'DISCARD' : 'CANCEL' };
  }
  const unknown = SLOTS.find((slot) => row[slot] === null);
  if (state.phase === 'peek') return { type: 'SELECT', slot: unknown ?? 0 };

  const visible = bestSwap(row, state.discard[0]);
  if (visible && visible.gain >= 2) return { type: 'TAKE' };
  if (!state.peekUsed[state.seat] && unknown !== undefined && state.turns[state.seat] === 1) {
    return { type: 'PEEK' };
  }
  return { type: 'DRAW' };
}

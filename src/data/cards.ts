import { GameCard } from '@/types/game';

export const TREASURE_CARDS: GameCard[] = [
  {
    id: 'tr-1',
    deck: 'treasure',
    title: 'Bank Error in Your Favor',
    description: 'The bank credited your account by mistake. Collect $200!',
    action: { type: 'ADD_CASH', amount: 200 },
  },
  {
    id: 'tr-2',
    deck: 'treasure',
    title: 'Medical Checkup',
    description: 'Pay $50 for hospital and doctor fees.',
    action: { type: 'PAY_CASH', amount: 50 },
  },
  {
    id: 'tr-3',
    deck: 'treasure',
    title: 'Stock Dividends',
    description: 'Your portfolio surged! Collect $100.',
    action: { type: 'ADD_CASH', amount: 100 },
  },
  {
    id: 'tr-4',
    deck: 'treasure',
    title: 'Get Out of Prison Free',
    description: 'Keep this card to escape prison without paying.',
    action: { type: 'GET_OUT_CARD' },
  },
  {
    id: 'tr-5',
    deck: 'treasure',
    title: 'Go to Prison',
    description: 'Go directly to prison. Do not pass START.',
    action: { type: 'GO_TO_PRISON' },
  },
  {
    id: 'tr-6',
    deck: 'treasure',
    title: 'Happy Birthday!',
    description: 'Collect $25 from every other player as a gift!',
    action: { type: 'COLLECT_FROM_PLAYERS', amount: 25 },
  },
  {
    id: 'tr-7',
    deck: 'treasure',
    title: 'Tax Refund',
    description: 'Collect a $45 tax rebate from the bank.',
    action: { type: 'ADD_CASH', amount: 45 },
  },
  {
    id: 'tr-8',
    deck: 'treasure',
    title: 'Business Award',
    description: 'You won Investor of the Year! Collect $150.',
    action: { type: 'ADD_CASH', amount: 150 },
  },
  {
    id: 'tr-9',
    deck: 'treasure',
    title: 'Tuition Fee',
    description: 'Pay $100 for executive training.',
    action: { type: 'PAY_CASH', amount: 100 },
  },
  {
    id: 'tr-10',
    deck: 'treasure',
    title: 'Property Maintenance',
    description: 'Pay $35 per house and $100 per hotel you own.',
    action: { type: 'REPAIRS', perHouse: 35, perHotel: 100 },
  },
  {
    id: 'tr-11',
    deck: 'treasure',
    title: 'Advance to START',
    description: 'Jump directly to START and collect $200!',
    action: { type: 'MOVE_TO', tileIndex: 0, collectStart: true },
  },
  {
    id: 'tr-12',
    deck: 'treasure',
    title: 'Unexpected Inheritance',
    description: 'You inherited $120!',
    action: { type: 'ADD_CASH', amount: 120 },
  },
];

export const SURPRISE_CARDS: GameCard[] = [
  {
    id: 'su-1',
    deck: 'surprise',
    title: 'Advance to START',
    description: 'Move straight to START and collect $200!',
    action: { type: 'MOVE_TO', tileIndex: 0, collectStart: true },
  },
  {
    id: 'su-2',
    deck: 'surprise',
    title: 'Sprint Near START!',
    description: 'Jump ahead close to START (2 steps before START) to get ready for +$200!',
    action: { type: 'MOVE_NEAR_START' },
  },
  {
    id: 'su-3',
    deck: 'surprise',
    title: 'Fly to Nearest Airport',
    description: 'Advance to the nearest Airport ahead of you.',
    action: { type: 'NEAREST_AIRPORT' },
  },
  {
    id: 'su-4',
    deck: 'surprise',
    title: 'Traffic Jam — Pause 1 Turn',
    description: 'Stuck on the highway! You skip your next turn.',
    action: { type: 'SKIP_TURN', turns: 1 },
  },
  {
    id: 'su-5',
    deck: 'surprise',
    title: 'Dinner on You',
    description: 'Treat everyone to dinner! Pay $25 to each player.',
    action: { type: 'PAY_TO_PLAYERS', amount: 25 },
  },
  {
    id: 'su-6',
    deck: 'surprise',
    title: 'Speeding Fine',
    description: 'Radar caught you! Pay a $50 fine.',
    action: { type: 'PAY_CASH', amount: 50 },
  },
  {
    id: 'su-7',
    deck: 'surprise',
    title: 'Go Back 3 Spaces',
    description: 'Wrong turn! Move back 3 spaces.',
    action: { type: 'MOVE_REL', steps: -3 },
  },
  {
    id: 'su-8',
    deck: 'surprise',
    title: 'Jump Forward 4 Spaces',
    description: 'Tailwind boost! Move forward 4 spaces.',
    action: { type: 'MOVE_REL', steps: 4 },
  },
  {
    id: 'su-9',
    deck: 'surprise',
    title: 'Real Estate Windfall',
    description: 'Brokerage deal closed! Collect $150.',
    action: { type: 'ADD_CASH', amount: 150 },
  },
  {
    id: 'su-10',
    deck: 'surprise',
    title: 'Building Renovations',
    description: 'Pay $25 for each house and $80 for each hotel you own.',
    action: { type: 'REPAIRS', perHouse: 25, perHotel: 80 },
  },
  {
    id: 'su-11',
    deck: 'surprise',
    title: 'Get Out of Prison Free',
    description: 'Keep this card to leave prison without paying.',
    action: { type: 'GET_OUT_CARD' },
  },
  {
    id: 'su-12',
    deck: 'surprise',
    title: 'Arrest Warrant',
    description: 'Go directly to prison. Do not collect START.',
    action: { type: 'GO_TO_PRISON' },
  },
];

/** 5 randomized luck-based tax outcomes (never revealed on the tile!) */
export interface TaxOutcome {
  id: string;
  title: string;
  description: string;
  mode: 'percent' | 'flat' | 'rebate';
  value: number;
}

export const MYSTERY_TAX_OUTCOMES: TaxOutcome[] = [
  {
    id: 'tax-1',
    title: 'Income Audit (10%)',
    description: 'Lucky or not — pay 10% of your current cash!',
    mode: 'percent',
    value: 10,
  },
  {
    id: 'tax-2',
    title: 'Municipal Service Fee ($45)',
    description: 'Light city tax! Pay only $45.',
    mode: 'flat',
    value: 45,
  },
  {
    id: 'tax-3',
    title: 'Standard Earnings Tax ($85)',
    description: 'Pay $85 in city taxes.',
    mode: 'flat',
    value: 85,
  },
  {
    id: 'tax-4',
    title: 'Heavy Wealth Levy ($140)',
    description: 'Ouch! You rolled the luxury tax bracket — pay $140.',
    mode: 'flat',
    value: 140,
  },
  {
    id: 'tax-5',
    title: 'Tax Exemption & Rebate (+$40)',
    description: 'Lucky break! Zero tax owed and you receive a $40 rebate!',
    mode: 'rebate',
    value: 40,
  },
];

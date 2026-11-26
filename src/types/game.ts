export type BoardMapId = 'bankalhaz_mega' | 'arab_world' | 'classic_palestine' | 'egypt';

export type TileType =
  | 'start'
  | 'property'
  | 'airport'
  | 'utility'
  | 'tax'
  | 'treasure'
  | 'surprise'
  | 'prison'
  | 'vacation'
  | 'go_to_prison';

export type FlagCode =
  | 'BR'
  | 'PS'
  | 'EG'
  | 'SA'
  | 'AE'
  | 'IT'
  | 'DE'
  | 'CN'
  | 'FR'
  | 'GB'
  | 'US';

export interface TileData {
  id: string;
  index: number;
  type: TileType;
  name: string;
  countryId?: string;
  countryName?: string;
  color?: string;
  flagCode?: FlagCode;
  price?: number;
  houseCost?: number;
  hotelCost?: number;
  /** [baseRent, 1house, 2houses, 3houses, 4houses, hotel] */
  rents?: [number, number, number, number, number, number];
}

export interface BoardMapDefinition {
  id: BoardMapId;
  name: string;
  description: string;
  sideCount: number; // inner tiles per side (9 for 40-tile, 11 for 48-tile)
  tiles: TileData[];
}

export interface GameSettings {
  maxPlayers: number;
  privateRoom: boolean;
  allowBots: boolean;
  mapId: BoardMapId;
  doubleRentOnFullSet: boolean;
  vacationCash: boolean;
  auction: boolean;
  dontCollectRentInPrison: boolean;
  mortgage: boolean;
  evenBuild: boolean;
  startingCash: number;
  randomizeOrder: boolean;
}

export interface Player {
  id: string;
  name: string;
  colorId: string;
  isHost: boolean;
  isBot: boolean;
  isLocal?: boolean;
  connected: boolean;
  cash: number;
  position: number;
  inPrison: boolean;
  prisonTurns: number;
  skipTurns: number;
  getOutOfPrisonCards: number;
  bankrupt: boolean;
}

export interface PropertyOwnership {
  ownerId: string;
  /** 0 = land only, 1..4 = houses, 5 = hotel */
  houses: number;
  mortgaged: boolean;
}

export interface AuctionBidEntry {
  playerId: string;
  playerName: string;
  colorId: string;
  amount: number;
  timestamp: number;
}

export interface AuctionState {
  tileIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  passedPlayerIds: string[];
  history: AuctionBidEntry[];
  endsAt: number;
  active: boolean;
}

export interface TradeTerms {
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  offerPropertyIndices: number[];
  requestCash: number;
  requestPropertyIndices: number[];
}

export interface TradeOffer extends TradeTerms {
  id: string;
  kind?: 'cash_transfer';
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: number;
}

interface TradeSubmission {
  tradeId?: string;
  createdAt?: number;
}

export type CardAction =
  | { type: 'ADD_CASH'; amount: number }
  | { type: 'PAY_CASH'; amount: number }
  | { type: 'COLLECT_FROM_PLAYERS'; amount: number }
  | { type: 'PAY_TO_PLAYERS'; amount: number }
  | { type: 'MOVE_TO'; tileIndex: number; collectStart?: boolean }
  | { type: 'MOVE_NEAR_START' }
  | { type: 'MOVE_REL'; steps: number }
  | { type: 'SKIP_TURN'; turns: number }
  | { type: 'GO_TO_PRISON' }
  | { type: 'GET_OUT_CARD' }
  | { type: 'REPAIRS'; perHouse: number; perHotel: number }
  | { type: 'NEAREST_AIRPORT' };

export interface GameCard {
  id: string;
  deck: 'treasure' | 'surprise' | 'tax';
  title: string;
  description: string;
  action: CardAction;
}

export type TurnPhase =
  | 'waiting_roll'
  | 'rolling'
  | 'awaiting_buy'
  | 'auction'
  | 'awaiting_jail_release'
  | 'post_roll'
  | 'game_over';

export interface LogEntry {
  id: string;
  timestamp: number;
  text: string;
  tone?: 'info' | 'good' | 'bad' | 'warn' | 'special';
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  colorId: string;
  text: string;
  timestamp: number;
}

export interface GameState {
  roomCode: string;
  status: 'lobby' | 'playing' | 'finished';
  settings: GameSettings;
  players: Player[];
  currentTurnIndex: number;
  phase: TurnPhase;
  dice: [number, number];
  rollSeq: number;
  doublesCount: number;
  canRollAgain: boolean;
  turnEndsAt: number | null;
  properties: Record<number, PropertyOwnership>;
  vacationCash: number;
  auction: AuctionState | null;
  trades?: TradeOffer[];
  /** Pending offer in saves created before the trade list. */
  pendingTrade?: TradeOffer | null;
  lastCard: (GameCard & { playerName: string; playerId: string }) | null;
  logs: LogEntry[];
  chat: ChatMessage[];
  winnerId: string | null;
  version: number;
}

export type GameAction =
  | { type: 'UPDATE_SETTINGS'; playerId: string; settings: Partial<GameSettings> }
  | { type: 'UPDATE_APPEARANCE'; playerId: string; name?: string; colorId?: string }
  | { type: 'ADD_BOT'; playerId: string }
  | { type: 'ADD_LOCAL_PLAYER'; playerId: string; name: string; colorId: string }
  | { type: 'JOIN_PLAYER'; player: { id: string; name: string; colorId: string } }
  | { type: 'REMOVE_PLAYER'; playerId: string; targetId: string }
  | { type: 'START_GAME'; playerId: string; shuffledIds?: string[] }
  | { type: 'ROLL_DICE'; playerId: string; rolledDice?: [number, number]; expectedRollSeq?: number }
  | { type: 'PAY_JAIL_FINE'; playerId: string }
  | { type: 'USE_JAIL_CARD'; playerId: string }
  | { type: 'BUY_PROPERTY'; playerId: string }
  | { type: 'SKIP_PROPERTY'; playerId: string }
  | { type: 'PLACE_BID'; playerId: string; amount: number }
  | { type: 'PASS_AUCTION'; playerId: string }
  | { type: 'FINALIZE_AUCTION'; expectedVersion?: number }
  | { type: 'BUILD_HOUSE'; playerId: string; tileIndex: number }
  | { type: 'SELL_HOUSE'; playerId: string; tileIndex: number }
  | { type: 'SELL_PROPERTY'; playerId: string; tileIndex: number }
  | { type: 'MORTGAGE_PROPERTY'; playerId: string; tileIndex: number }
  | { type: 'UNMORTGAGE_PROPERTY'; playerId: string; tileIndex: number }
  | ({ type: 'PROPOSE_TRADE'; playerId: string; offer: TradeTerms } & TradeSubmission)
  | ({ type: 'TRANSFER_CASH'; playerId: string; toPlayerId: string; amount: number } & TradeSubmission)
  | { type: 'RESPOND_TRADE'; playerId: string; tradeId: string; accept: boolean }
  | { type: 'CANCEL_TRADE'; playerId: string; tradeId: string }
  | { type: 'END_TURN'; playerId: string }
  | { type: 'TURN_TIMEOUT'; expectedVersion?: number }
  | { type: 'TRANSFER_HOST'; newHostId: string; disconnectedId?: string }
  | { type: 'DECLARE_BANKRUPTCY'; playerId: string }
  | { type: 'DISMISS_CARD'; playerId: string }
  | { type: 'SEND_CHAT'; playerId: string; text: string }
  | { type: 'RESTART_GAME'; playerId: string };

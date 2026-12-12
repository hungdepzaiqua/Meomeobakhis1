export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type CharacterId = 'mai' | 'minh';

export type SceneLocation = 'home' | 'work' | 'cafe' | 'city';

export type MoodState =
  | 'normal'
  | 'happy'
  | 'shy'
  | 'thinking'
  | 'surprised'
  | 'pouting'
  | 'angry'
  | 'smug'
  | 'sleepy'
  | 'pick_card'
  | 'coffee';

export type FrameKey =
  | 'blink'
  | 'gentle_smile'
  | 'head_tilt'
  | 'pick_card'
  | 'pouting'
  | 'smug'
  | 'normal'
  | 'happy'
  | 'thinking'
  | 'shy'
  | 'surprised'
  | 'angry'
  | 'sway'
  | 'look_coffee'
  | 'peek_cards'
  | 'lean_forward'
  | 'beaming'
  | 'sleepy'
  | 'drink_coffee'
  | 'giggle'
  | 'chin_gaze'
  | 'reach_hand'
  | 'wink_peace'
  | 'gasp_cards';

export type SheetLayout = '2x3' | '2x2' | '1x1';

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CardArtKey = 'Q_H' | 'J_D' | 'K_C' | 'A_S' | 'HEO_2' | 'BACK';

export interface SlicedSpriteLibrary {
  characterId: CharacterId;
  frames: Partial<Record<FrameKey, HTMLCanvasElement>>;
  wideBackdrop: HTMLCanvasElement | null;
  cityBackdrop: HTMLCanvasElement | null;
  workBackdrop: HTMLCanvasElement | null;
  workMorningFrames: HTMLCanvasElement[];
  homeBackdrop: HTMLCanvasElement | null;
  cardArtUrls: Partial<Record<CardArtKey, string>>;
  wideWidth: number;
  wideHeight: number;
  isCustomMode: boolean;
  sourceDataUrls: Record<string, string>;
}

export type EndingId = 'true' | 'sweet' | 'tsundere' | 'bad';

export interface DialogueChoice {
  id: string;
  label: string;
  playerSpeakText: string;
  affectionDelta: number;
  playerBoardDelta: number;
  partnerBoardDelta: number;
  cheatFlag?: boolean;
  angerStrike?: boolean;
  unlocksCityWalk?: boolean;
  replyText: string;
  replyMood: MoodState;
  triggerShake?: boolean;
}

export interface DialogueTurn {
  id: string;
  turnNumber: number;
  dayNumber: number;
  promptMood: MoodState;
  playerPromptLine: string;
  promptText: string;
  unlocksCityWalk?: boolean;
  choices: [DialogueChoice, DialogueChoice, DialogueChoice];
}

export interface EndingResult {
  id: EndingId;
  title: string;
  subtitle: string;
  epilogueText: string;
  mood: MoodState;
}

export interface CardChallengeOutcome {
  style: 'fair' | 'bluff' | 'gentle';
  affectionDelta: number;
  playerDelta: number;
  partnerDelta: number;
  sequence: MoodState[];
  playerLine: string;
  partnerLine: string;
  triggerShake: boolean;
  cheated: boolean;
}

export interface PhoneMessage {
  id: string;
  sender: 'player' | 'partner';
  text: string;
  day: number;
}

export interface PhoneReplyOption {
  id: string;
  playerText: string;
  partnerReply: string;
  affectionDelta: number;
  mood: MoodState;
  unlocksCityWalk?: boolean;
}

export type CardSuit = 'spades' | 'clubs' | 'diamonds' | 'hearts';
export type CardRank = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

export interface PlayingCard {
  id: string;
  rank: CardRank;
  suit: CardSuit;
}

export type ComboType =
  | 'single'
  | 'pair'
  | 'triple'
  | 'straight'
  | 'four_kind'
  | 'three_pair_seq';

export interface CardCombo {
  type: ComboType;
  cards: PlayingCard[];
  length: number;
  topPower: number;
  label: string;
}

export interface GameState {
  characterId: CharacterId;
  phase: GamePhase;
  location: SceneLocation;
  day: number;
  maxDays: number;
  money: number;
  workShiftsToday: number;
  cityDatesToday: number;
  cityUnlockedToday: boolean;
  textsToday: number;
  turnIndex: number; // 0..totalTurns - 1
  totalTurns: number;
  affection: number; // 0..100
  playerScore: number;
  partnerScore: number;
  cheatedCount: number;
  angerStrikes: number;
  coffeeUsed: number;
  maxCoffeeUses: number;
  cardsPlayedThisTurn: boolean;
  coffeeUsedThisTurn: boolean;
  awaitingNextTurn: boolean;
  currentMood: MoodState;
  moodSequence: MoodState[];
  playerLine: string | null;
  speakerText: string;
  phoneMessages: PhoneMessage[];
  ending: EndingResult | null;
  lastEventBanner: string | null;
}

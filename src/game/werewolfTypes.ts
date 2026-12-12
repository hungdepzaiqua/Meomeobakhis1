export type RoleId =
  | 'WEREWOLF'
  | 'SEER'
  | 'GUARD'
  | 'WITCH'
  | 'HUNTER'
  | 'VILLAGER';

export type Team = 'WEREWOLVES' | 'VILLAGERS';

export type ScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type GamePhase =
  | 'NIGHT'
  | 'MORNING_REPORT'
  | 'DAY_DISCUSS'
  | 'DAY_VOTE'
  | 'HUNTER_SHOT'
  | 'GAME_OVER';

export interface RoleDefinition {
  id: RoleId;
  nameVi: string;
  team: Team;
  shortDesc: string;
  nightDesc: string;
  accentHex: string;
  artIndex: number; // 0..5 index into role_cards_sheet
}

export interface PersonaProfile {
  name: string;
  archetype: string;
  speakingStyle: string;
  portraitIndex: number; // 0..11 index into portrait sheets
}

export interface Player {
  id: string;
  seatIndex: number;
  name: string;
  isHuman: boolean;
  portraitIndex: number;
  role: RoleId;
  team: Team;
  alive: boolean;
  eliminatedBy?: 'WOLF' | 'POISON' | 'LYNCH' | 'HUNTER' | null;
  eliminatedOnDay?: number | null;
  archetype: string;
  speakingStyle: string;
  claimedRole?: RoleId | null;
  suspicionScore: number; // UI / AI hint tracking (0-100)
}

export interface ChatMessage {
  id: string;
  day: number;
  phase: GamePhase;
  senderId: string; // 'SYSTEM' or player.id
  senderName: string;
  portraitIndex?: number;
  text: string;
  kind: 'speech' | 'system' | 'action' | 'secret' | 'vote';
  targetId?: string | null;
}

export interface NightActionChoices {
  wolfTargetId: string | null;
  wolfReason?: string;
  seerTargetId: string | null;
  guardTargetId: string | null;
  witchSave: boolean;
  witchPoisonTargetId: string | null;
}

export interface NightResolutionResult {
  bittenPlayerId: string | null;
  savedByGuard: boolean;
  savedByWitch: boolean;
  poisonedPlayerId: string | null;
  deaths: Array<{
    playerId: string;
    cause: 'WOLF' | 'POISON';
  }>;
  seerInspection: {
    targetId: string;
    isWerewolf: boolean;
  } | null;
  hunterTriggeredId: string | null;
  winner: Team | null;
}

export interface VoteResolutionResult {
  tally: Record<string, number>;
  skipCount: number;
  eliminatedId: string | null;
  isTie: boolean;
  hunterTriggeredId: string | null;
  winner: Team | null;
}

export interface MatchStats {
  daysSurvived: number;
  wolvesEliminated: number;
  totalWolves: number;
  votesCast: number;
  humanSurvived: boolean;
}

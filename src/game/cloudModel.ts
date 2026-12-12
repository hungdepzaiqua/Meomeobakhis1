import { clampAffection, createInitialGameState, getStoryTurns } from './storyEngine';
import type { CharacterId, EndingId, EndingResult, GameState, MoodState } from './types';

export interface CloudSaveRecord {
  ownerId: string;
  characterId: CharacterId;
  day: number;
  money: number;
  workShiftsToday: number;
  cityDatesToday: number;
  cityUnlockedToday?: boolean;
  textsToday: number;
  turnIndex: number;
  affection: number;
  playerScore: number;
  partnerScore: number;
  cheatedCount: number;
  angerStrikes: number;
  coffeeUsed: number;
  cardsPlayedThisTurn: boolean;
  coffeeUsedThisTurn: boolean;
  awaitingNextTurn: boolean;
  currentMood: MoodState;
  playerLine?: string;
  speakerText: string;
  updatedAt?: unknown;
}

export interface CloudMemoryRecord {
  ownerId: string;
  characterId: CharacterId;
  endingId: EndingId;
  endingTitle: string;
  affection: number;
  playerScore: number;
  partnerScore: number;
  unlockedAt?: unknown;
}

export const ALLOWED_MOODS: MoodState[] = [
  'normal',
  'happy',
  'shy',
  'thinking',
  'surprised',
  'pouting',
  'angry',
  'smug',
  'sleepy',
  'pick_card',
  'coffee',
];

export function sanitizeCloudString(value: string, maxLen: number, fallback: string): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export function clampCloudInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function buildSaveStateData(uid: string, state: GameState): Omit<CloudSaveRecord, 'updatedAt'> {
  const payload: Omit<CloudSaveRecord, 'updatedAt'> = {
    ownerId: uid,
    characterId: state.characterId === 'minh' ? 'minh' : 'mai',
    day: clampCloudInt(state.day, 1, 10),
    money: clampCloudInt(state.money, 0, 9999),
    workShiftsToday: clampCloudInt(state.workShiftsToday, 0, 10),
    cityDatesToday: clampCloudInt(state.cityDatesToday, 0, 10),
    cityUnlockedToday: Boolean(state.cityUnlockedToday),
    textsToday: clampCloudInt(state.textsToday, 0, 10),
    turnIndex: clampCloudInt(state.turnIndex, 0, 20),
    affection: clampAffection(state.affection),
    playerScore: clampCloudInt(state.playerScore, 0, 50),
    partnerScore: clampCloudInt(state.partnerScore, 0, 50),
    cheatedCount: clampCloudInt(state.cheatedCount, 0, 20),
    angerStrikes: clampCloudInt(state.angerStrikes, 0, 10),
    coffeeUsed: clampCloudInt(state.coffeeUsed, 0, 10),
    cardsPlayedThisTurn: Boolean(state.cardsPlayedThisTurn),
    coffeeUsedThisTurn: Boolean(state.coffeeUsedThisTurn),
    awaitingNextTurn: Boolean(state.awaitingNextTurn),
    currentMood: ALLOWED_MOODS.includes(state.currentMood) ? state.currentMood : 'normal',
    speakerText: sanitizeCloudString(state.speakerText, 420, '...'),
  };

  if (state.playerLine && state.playerLine.trim().length > 0) {
    payload.playerLine = sanitizeCloudString(state.playerLine, 260, '');
  }

  return payload;
}

export function buildMemoryData(
  uid: string,
  state: GameState,
  ending: EndingResult,
): Omit<CloudMemoryRecord, 'unlockedAt'> {
  return {
    ownerId: uid,
    characterId: state.characterId === 'minh' ? 'minh' : 'mai',
    endingId: ending.id,
    endingTitle: sanitizeCloudString(ending.title, 100, 'Ending'),
    affection: clampAffection(state.affection),
    playerScore: clampCloudInt(state.playerScore, 0, 50),
    partnerScore: clampCloudInt(state.partnerScore, 0, 50),
  };
}

export function restoreGameStateFromCloud(saved: CloudSaveRecord): GameState {
  const characterId: CharacterId = saved.characterId === 'minh' ? 'minh' : 'mai';
  const base = createInitialGameState(true, characterId);
  const turns = getStoryTurns(characterId);
  const turnIndex = clampCloudInt(saved.turnIndex, 0, Math.max(0, turns.length - 1));
  const mood = ALLOWED_MOODS.includes(saved.currentMood) ? saved.currentMood : 'normal';

  return {
    ...base,
    characterId,
    phase: 'playing',
    location: 'cafe',
    day: clampCloudInt(saved.day ?? turns[turnIndex].dayNumber, 1, 3),
    money: clampCloudInt(saved.money ?? 50, 0, 9999),
    workShiftsToday: clampCloudInt(saved.workShiftsToday ?? 0, 0, 10),
    cityDatesToday: clampCloudInt(saved.cityDatesToday ?? 0, 0, 10),
    cityUnlockedToday: Boolean(saved.cityUnlockedToday),
    textsToday: clampCloudInt(saved.textsToday ?? 0, 0, 10),
    turnIndex,
    totalTurns: turns.length,
    affection: clampAffection(saved.affection),
    playerScore: clampCloudInt(saved.playerScore, 0, 50),
    partnerScore: clampCloudInt(saved.partnerScore, 0, 50),
    cheatedCount: clampCloudInt(saved.cheatedCount, 0, 20),
    angerStrikes: clampCloudInt(saved.angerStrikes, 0, 10),
    coffeeUsed: clampCloudInt(saved.coffeeUsed, 0, 3),
    cardsPlayedThisTurn: Boolean(saved.cardsPlayedThisTurn),
    coffeeUsedThisTurn: Boolean(saved.coffeeUsedThisTurn),
    awaitingNextTurn: Boolean(saved.awaitingNextTurn),
    currentMood: mood,
    moodSequence: [mood],
    playerLine: saved.playerLine ? sanitizeCloudString(saved.playerLine, 260, '') : turns[turnIndex].playerPromptLine,
    speakerText: sanitizeCloudString(saved.speakerText, 420, turns[turnIndex].promptText),
    ending: null,
    lastEventBanner: 'Đã khôi phục từ Cloud',
  };
}

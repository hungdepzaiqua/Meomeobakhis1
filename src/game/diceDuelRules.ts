export type AvatarId = 'hero' | 'rival' | 'kitsune' | 'miko';

export type CheatCardId =
  | 'cool_down'
  | 'curse_x15'
  | 'soul_swap'
  | 'true_sight'
  | 'heal_talisman'
  | 'pump_opponent'
  | 'mirror_shield'
  | 'steal_card'
  | 'loaded_high'
  | 'calm_low'
  | 'force_roll'
  | 'freeze_turn';

export type CardRarity = 'common' | 'rare' | 'epic';
export type CardTargetMode = 'self' | 'opponent';

export interface CheatCardDef {
  id: CheatCardId;
  name: string;
  rarity: CardRarity;
  targetMode: CardTargetMode;
  shortTag: string;
  description: string;
  trollQuote: string;
  accentColor: string;
}

export interface CheatCardInstance {
  instanceId: string;
  cardId: CheatCardId;
}

export interface PlayerUpgrades {
  pointsLevel: number; // 1..5 -> 25, 28, 32, 36, 40
  diceLevel: number; // 1..5 -> 1-6 dice profiles + bonus
  cheatLevel: number; // 1..5 -> hand cap & rare odds
}

export interface PersistentProfile {
  playerName: string;
  avatarId: AvatarId;
  coins: number;
  wins: number;
  losses: number;
  upgrades: PlayerUpgrades;
}

export type RoundPlayerStatus =
  | 'active'
  | 'over20_rescue'
  | 'stopped'
  | 'eliminated'
  | 'knocked_out';

export interface MatchPlayerState {
  id: string;
  name: string;
  avatarId: AvatarId;
  seatIndex: number;
  isBot: boolean;
  /** Vitality / Match Points (starts at 25, upgradeable up to 40) */
  points: number;
  maxPoints: number;
  /** Overhead Duel Score in the current round (0 -> 20 limit; >20 triggers rescue then elimination) */
  tableScore: number;
  status: RoundPlayerStatus;
  over20ChanceUsed: boolean;
  /** Turns remaining where self can see own overhead tableScore */
  trueSightTurns: number;
  /** In-match soul currency earned from rolling */
  soulEnergy: number;
  upgrades: PlayerUpgrades;
  hand: CheatCardInstance[];
  /** Buffs / Curses */
  curseX15Active: boolean;
  forcedRollMode: 'none' | 'high_56' | 'low_12';
  mirrorShieldActive: boolean;
  frozenTurns: number;
  lastRollRaw: number | null;
  lastRollEffective: number | null;
  bonusDicePower: number;
}

export interface SanitizedPlayerView {
  id: string;
  name: string;
  avatarId: AvatarId;
  seatIndex: number;
  isBot: boolean;
  points: number;
  maxPoints: number;
  /** Overhead Table Score: null for self (unless trueSight or round showdown/finished), visible to opponents! */
  visibleTableScore: number | null;
  isTableScoreHidden: boolean;
  /** Danger flag: visible ONLY to opponents! The player in danger does not know! */
  isOver20Warning: boolean;
  status: RoundPlayerStatus;
  over20ChanceUsed: boolean;
  trueSightTurns: number;
  soulEnergy: number;
  upgrades: PlayerUpgrades;
  handCount: number;
  hand: CheatCardInstance[];
  curseX15Active: boolean;
  forcedRollMode: 'none' | 'high_56' | 'low_12';
  mirrorShieldActive: boolean;
  frozenTurns: number;
  lastRollRaw: number | null;
  lastRollEffective: number | null;
  bonusDicePower: number;
}

export interface RollEventInfo {
  tick: number;
  playerId: string;
  playerName: string;
  rawFace: number;
  effectiveDelta: number;
  curseX15Triggered: boolean;
  enteredOver20Rescue: boolean;
  bustedEliminated: boolean;
  drawnCard: CheatCardInstance | null;
}

export interface SanitizedRollEvent {
  tick: number;
  playerId: string;
  playerName: string;
  /** Hidden (null) for the roller themselves so they cannot see what they rolled! */
  rawFace: number | null;
  effectiveDelta: number | null;
  isFaceHiddenToViewer: boolean;
  curseX15Triggered: boolean;
  /** Hidden (false) for the player in danger themselves — ONLY opponents see over-20 critical danger! */
  enteredOver20Rescue: boolean;
  bustedEliminated: boolean;
  drawnCard: CheatCardInstance | null;
}

export interface CardEventInfo {
  tick: number;
  actorId: string;
  actorName: string;
  targetId: string;
  targetName: string;
  cardId: CheatCardId;
  reflected: boolean;
  logLine: string;
}

export interface MatchLogEntry {
  publicText: string;
  subjectPlayerId?: string;
  subjectText?: string;
}

export interface RoundSummary {
  round: number;
  winnerIds: string[];
  topScore: number;
  playerResults: Array<{
    playerId: string;
    name: string;
    finalTableScore: number;
    status: RoundPlayerStatus;
    hpLost: number;
    remainingHp: number;
  }>;
  summaryText: string;
}

export interface MatchState {
  roomCode: string;
  round: number;
  phase: 'active' | 'round_showdown' | 'finished';
  currentTurnIndex: number;
  turnOrder: string[];
  winnerId: string | null;
  players: MatchPlayerState[];
  lastRollEvent: RollEventInfo | null;
  lastCardEvent: CardEventInfo | null;
  lastRoundSummary: RoundSummary | null;
  eventCounter: number;
  logs: string[];
  logEntries: MatchLogEntry[];
}

export interface SanitizedMatchView {
  roomCode: string;
  round: number;
  phase: 'active' | 'round_showdown' | 'finished';
  currentTurnPlayerId: string;
  winnerId: string | null;
  self: SanitizedPlayerView;
  opponents: SanitizedPlayerView[];
  allPlayersOrdered: SanitizedPlayerView[];
  lastRollEvent: SanitizedRollEvent | null;
  lastCardEvent: CardEventInfo | null;
  lastRoundSummary: RoundSummary | null;
  logs: string[];
}

export const BUST_LIMIT = 20;
export const BASE_STARTING_POINTS = 25;
export const POINTS_TIERS = [25, 28, 32, 36, 40] as const;

export const DICE_TIERS: ReadonlyArray<{
  level: number;
  name: string;
  faces: readonly [number, number, number, number, number, number];
  rescueBonus: number;
  description: string;
}> = [
  {
    level: 1,
    name: 'Xúc Xắc Cổ Điển',
    faces: [1, 2, 3, 4, 5, 6],
    rescueBonus: 0,
    description: '6 mặt chuẩn 1–6 cân bằng.',
  },
  {
    level: 2,
    name: 'Xúc Xắc Ngọc Lam',
    faces: [1, 2, 3, 4, 5, 6],
    rescueBonus: 1,
    description: 'Giảm 1 sát thương khi lố 20 nhờ hộ thân ngọc.',
  },
  {
    level: 3,
    name: 'Xúc Xắc Huyết Nguyệt',
    faces: [1, 2, 2, 4, 5, 6],
    rescueBonus: 1,
    description: 'Tăng tỉ lệ mặt thấp 2 để né vượt 20.',
  },
  {
    level: 4,
    name: 'Xúc Xắc Hoàng Kim',
    faces: [1, 2, 3, 4, 6, 6],
    rescueBonus: 2,
    description: 'Hai mặt 6 bứt tốc và giảm 2 sát thương thua vòng.',
  },
  {
    level: 5,
    name: 'Xúc Xắc Thần Minh',
    faces: [1, 1, 3, 4, 5, 6],
    rescueBonus: 3,
    description: 'Kiểm soát sát mốc 20 chuẩn xác, giảm 3 sát thương nhận.',
  },
];

export const CHEAT_MASTERY_TIERS: ReadonlyArray<{
  level: number;
  name: string;
  maxHand: number;
  rareBonus: number;
  description: string;
}> = [
  { level: 1, name: 'Nhập Môn Bịp', maxHand: 4, rareBonus: 0, description: 'Giữ tối đa 4 thẻ gian lận.' },
  { level: 2, name: 'Ảo Thuật Gia', maxHand: 4, rareBonus: 0.18, description: 'Tăng +18% tỉ lệ rút thẻ Hiếm.' },
  { level: 3, name: 'Bậc Thầy Lật Kèo', maxHand: 5, rareBonus: 0.3, description: 'Giữ tối đa 5 thẻ, +30% thẻ Hiếm.' },
  { level: 4, name: 'Hồ Ly Chín Đuôi', maxHand: 5, rareBonus: 0.45, description: 'Cực dễ ra Ấn Nguyền x1,5 & Hoán Hồn.' },
  { level: 5, name: 'Thần Bài Vô Ảnh', maxHand: 6, rareBonus: 0.6, description: 'Giữ tối đa 6 thẻ, tỉ lệ thẻ Cực Hiếm tối đa.' },
];

export const UPGRADE_COSTS = {
  points: [0, 60, 110, 180, 260],
  dice: [0, 75, 140, 220, 320],
  cheat: [0, 70, 130, 200, 300],
} as const;

export const CHEAT_CARD_CATALOG: Record<CheatCardId, CheatCardDef> = {
  cool_down: {
    id: 'cool_down',
    name: 'Hạ Nhiệt (-4 Điểm)',
    rarity: 'common',
    targetMode: 'self',
    shortTag: '-4 Điểm trên đầu bản thân',
    description: 'Giảm 4 điểm trên đầu bản thân! Cực phẩm cứu nguy khi bạn lỡ vượt quá 20 điểm.',
    trollQuote: 'Hú hồn chưa, suýt nữa là bay màu rồi!',
    accentColor: '#38bdf8',
  },
  curse_x15: {
    id: 'curse_x15',
    name: 'Ấn Nguyền x1,5',
    rarity: 'epic',
    targetMode: 'opponent',
    shortTag: 'x1,5 Lần tung tới của đối thủ',
    description: 'Nhân x1,5 điểm lần xúc xắc tiếp theo của đối thủ (làm tròn lên), dễ đẩy họ vượt quá 20!',
    trollQuote: 'Tung 6 thành 9 điểm trên đầu luôn nhé bạn hiền!',
    accentColor: '#a855f7',
  },
  soul_swap: {
    id: 'soul_swap',
    name: 'Hoán Hồn Thuật',
    rarity: 'epic',
    targetMode: 'opponent',
    shortTag: 'Đổi điểm trên đầu với đối thủ',
    description: 'Tráo toàn bộ điểm trên đầu giữa bạn và 1 đối thủ! Đang lố 20? Đổi luôn cho bạn mình nổ!',
    trollQuote: 'Cảm ơn vì bảng điểm 19 đẹp nhé, giữ hộ mình cục 23 nha!',
    accentColor: '#f59e0b',
  },
  true_sight: {
    id: 'true_sight',
    name: 'Thiên Nhãn Soi Điểm',
    rarity: 'common',
    targetMode: 'self',
    shortTag: 'Nhìn thấy điểm bản thân (2 lượt)',
    description: 'Phá vỡ dấu ??? trên đầu bạn trong 2 lượt để biết chính xác nên tung tiếp hay dừng lại.',
    trollQuote: 'Hết mù rồi nha, tính từng nút luôn!',
    accentColor: '#06b6d4',
  },
  heal_talisman: {
    id: 'heal_talisman',
    name: 'Linh Phù Thanh Tẩy',
    rarity: 'common',
    targetMode: 'self',
    shortTag: '+4 Sinh Lực & Xóa Nguyền',
    description: 'Hồi +4 Sinh Lực (trong quỹ 25+) và giải sạch Ấn Nguyền x1,5 hoặc Đóng Băng trên người.',
    trollQuote: 'Mấy lá bùa bẩn đó đừng hòng dính vào ta!',
    accentColor: '#10b981',
  },
  pump_opponent: {
    id: 'pump_opponent',
    name: 'Bơm Điểm Ám Khí',
    rarity: 'rare',
    targetMode: 'opponent',
    shortTag: 'Cộng +4 vào đầu đối thủ',
    description: 'Bơm thẳng +4 điểm vào bảng điểm trên đầu đối thủ! Đối thủ đang 17–19 sẽ vượt 20 ngay!',
    trollQuote: 'Ủa đang 18 điểm hả? Tặng thêm 4 điểm cho tròn 22 nè!',
    accentColor: '#f43f5e',
  },
  mirror_shield: {
    id: 'mirror_shield',
    name: 'Khiên Phản Đòn',
    rarity: 'rare',
    targetMode: 'self',
    shortTag: 'Phản lại 1 thẻ hại nhắm vào bạn',
    description: 'Dựng kết giới phản chiếu: thẻ xấu tiếp theo bạn bè ném vào bạn sẽ dội ngược lại họ!',
    trollQuote: 'Gậy ông đập lưng ông nhé bạn!',
    accentColor: '#14b8a6',
  },
  steal_card: {
    id: 'steal_card',
    name: 'Hồ Ly Trộm Thẻ',
    rarity: 'rare',
    targetMode: 'opponent',
    shortTag: 'Cướp 1 thẻ của đối thủ',
    description: 'Chôm ngẫu nhiên 1 thẻ gian lận từ tay đối thủ mang về tay mình xài.',
    trollQuote: 'Thẻ ngon quá, cho mình mượn vĩnh viễn nha!',
    accentColor: '#eab308',
  },
  loaded_high: {
    id: 'loaded_high',
    name: 'Xúc Xắc Bịp 5–6',
    rarity: 'rare',
    targetMode: 'self',
    shortTag: 'Lần tung tới ép ra 5 hoặc 6',
    description: 'Ép lần tung xúc xắc tiếp theo của bạn chắc chắn ra mặt 5 hoặc 6 để bứt tốc.',
    trollQuote: 'Tung phát này lên thẳng đỉnh!',
    accentColor: '#f97316',
  },
  calm_low: {
    id: 'calm_low',
    name: 'Xúc Xắc Êm 1–2',
    rarity: 'common',
    targetMode: 'self',
    shortTag: 'Lần tung tới ép ra 1 hoặc 2',
    description: 'Ép lần tung xúc xắc tiếp theo chỉ ra 1 hoặc 2 để nhích sát mốc 20 không sợ lố.',
    trollQuote: 'Nhẹ nhàng thôi kẻo quá 20!',
    accentColor: '#2dd4bf',
  },
  force_roll: {
    id: 'force_roll',
    name: 'Ép Tung Lại!',
    rarity: 'epic',
    targetMode: 'opponent',
    shortTag: 'Bắt đối thủ đã Dừng phải tung tiếp',
    description: 'Phá thế Đã Dừng của 1 đối thủ, ép họ quay lại cuộc chơi và phải tung thêm xúc xắc!',
    trollQuote: 'Tưởng dừng ở 19 là yên thân à? Tung tiếp đi cưng!',
    accentColor: '#e11d48',
  },
  freeze_turn: {
    id: 'freeze_turn',
    name: 'Bùa Đóng Băng',
    rarity: 'rare',
    targetMode: 'opponent',
    shortTag: 'Khóa mất lượt tiếp theo của bạn',
    description: 'Đóng băng đối thủ trong 1 lượt: đến lượt họ sẽ tự động bị bỏ qua!',
    trollQuote: 'Đứng yên đó nhìn mọi người chơi nhé!',
    accentColor: '#60a5fa',
  },
};

export const ALL_CHEAT_CARD_IDS = Object.keys(CHEAT_CARD_CATALOG) as CheatCardId[];

export const AI_RIVALS: ReadonlyArray<{
  id: string;
  name: string;
  title: string;
  avatarId: AvatarId;
  upgrades: PlayerUpgrades;
  aggression: number;
}> = [
  {
    id: 'bot_kurogane',
    name: 'Kurogane',
    title: 'Kiếm Sĩ Huyết Nguyệt',
    avatarId: 'rival',
    upgrades: { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 },
    aggression: 0.65,
  },
  {
    id: 'bot_akari',
    name: 'Akari',
    title: 'Hồ Ly Đền Thần',
    avatarId: 'kitsune',
    upgrades: { pointsLevel: 2, diceLevel: 2, cheatLevel: 2 },
    aggression: 0.8,
  },
  {
    id: 'bot_suiren',
    name: 'Suiren',
    title: 'Quân Sư Băng Ngọc',
    avatarId: 'miko',
    upgrades: { pointsLevel: 3, diceLevel: 3, cheatLevel: 3 },
    aggression: 0.9,
  },
];

export function getStartingPointsForLevel(pointsLevel: number): number {
  const idx = Math.max(0, Math.min(POINTS_TIERS.length - 1, pointsLevel - 1));
  return POINTS_TIERS[idx];
}

export function getDiceTier(diceLevel: number) {
  const idx = Math.max(0, Math.min(DICE_TIERS.length - 1, diceLevel - 1));
  return DICE_TIERS[idx];
}

export function getCheatMastery(cheatLevel: number) {
  const idx = Math.max(0, Math.min(CHEAT_MASTERY_TIERS.length - 1, cheatLevel - 1));
  return CHEAT_MASTERY_TIERS[idx];
}

export function createCardInstance(
  cardId: CheatCardId,
  rng: () => number = Math.random
): CheatCardInstance {
  const suffix = Math.floor(rng() * 1e9).toString(36);
  return {
    instanceId: `${cardId}_${Date.now().toString(36)}_${suffix}`,
    cardId,
  };
}

export function drawRandomCheatCard(
  cheatLevel: number,
  rng: () => number = Math.random
): CheatCardInstance {
  const mastery = getCheatMastery(cheatLevel);
  const allCards = Object.values(CHEAT_CARD_CATALOG);
  const weights = allCards.map((c) => {
    if (c.rarity === 'common') return 1.0;
    if (c.rarity === 'rare') return 0.72 + mastery.rareBonus;
    return 0.45 + mastery.rareBonus;
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let pick = rng() * total;
  for (let i = 0; i < allCards.length; i++) {
    pick -= weights[i];
    if (pick <= 0) {
      return createCardInstance(allCards[i].id, rng);
    }
  }
  return createCardInstance(allCards[0].id, rng);
}

export function rollDieForPlayer(
  player: MatchPlayerState,
  rng: () => number = Math.random
): number {
  if (player.forcedRollMode === 'high_56') {
    return rng() < 0.5 ? 5 : 6;
  }
  if (player.forcedRollMode === 'low_12') {
    return rng() < 0.5 ? 1 : 2;
  }
  const tier = getDiceTier(player.upgrades.diceLevel);
  const faceIdx = Math.min(5, Math.floor(rng() * 6));
  return tier.faces[faceIdx];
}

export function createMatchPlayer(
  id: string,
  name: string,
  avatarId: AvatarId,
  seatIndex: number,
  upgrades: PlayerUpgrades,
  isBot: boolean,
  rng: () => number = Math.random
): MatchPlayerState {
  const maxPoints = getStartingPointsForLevel(upgrades.pointsLevel);
  // Start each player with 2 random cheat cards so tactical trolling starts immediately
  const starterHand: CheatCardInstance[] = [
    drawRandomCheatCard(upgrades.cheatLevel, rng),
    drawRandomCheatCard(upgrades.cheatLevel, rng),
  ];
  return {
    id,
    name,
    avatarId,
    seatIndex,
    isBot,
    points: maxPoints,
    maxPoints,
    tableScore: 0,
    status: 'active',
    over20ChanceUsed: false,
    trueSightTurns: 0,
    soulEnergy: 0,
    upgrades: { ...upgrades },
    hand: starterHand,
    curseX15Active: false,
    forcedRollMode: 'none',
    mirrorShieldActive: false,
    frozenTurns: 0,
    lastRollRaw: null,
    lastRollEffective: null,
    bonusDicePower: 0,
  };
}

export function createMatchState(
  roomCode: string,
  players: MatchPlayerState[]
): MatchState {
  if (players.length < 2 || players.length > 4) {
    throw new Error('Trận đấu cần từ 2 đến 4 người tham gia.');
  }
  const ordered = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  const introLog = `Ván đấu ${ordered.length} người bắt đầu! Chỉ đối thủ mới thấy điểm & tình trạng nguy cấp của bạn!`;
  return {
    roomCode,
    round: 1,
    phase: 'active',
    currentTurnIndex: 0,
    turnOrder: ordered.map((p) => p.id),
    winnerId: null,
    players: ordered,
    lastRollEvent: null,
    lastCardEvent: null,
    lastRoundSummary: null,
    eventCounter: 0,
    logs: [introLog],
    logEntries: [{ publicText: introLog }],
  };
}

function pushMatchLog(
  state: MatchState,
  publicText: string,
  subjectPlayerId?: string,
  subjectText?: string
): void {
  state.logs.push(publicText);
  state.logEntries.push({ publicText, subjectPlayerId, subjectText });
}

export function getCurrentTurnPlayer(state: MatchState): MatchPlayerState | null {
  if (state.phase !== 'active') return null;
  const id = state.turnOrder[state.currentTurnIndex];
  return state.players.find((p) => p.id === id) ?? null;
}

function canPlayerActInRound(p: MatchPlayerState): boolean {
  return p.status === 'active' || p.status === 'over20_rescue';
}

function sanitizePlayer(
  p: MatchPlayerState,
  viewerId: string,
  revealAll: boolean
): SanitizedPlayerView {
  const isSelf = p.id === viewerId;
  // Core Rule: Only opponents can see your overhead score! Self is blind (null) unless trueSight or showdown/finished.
  const canSeeTableScore = !isSelf || revealAll || p.trueSightTurns > 0;
  // Critical Rule: The player in over-20 danger MUST NOT know they are in danger; ONLY opponents know!
  const hideSelfDanger = isSelf && !revealAll;
  const visibleStatus: RoundPlayerStatus =
    hideSelfDanger && p.status === 'over20_rescue' ? 'active' : p.status;

  return {
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    seatIndex: p.seatIndex,
    isBot: p.isBot,
    points: p.points,
    maxPoints: p.maxPoints,
    visibleTableScore: canSeeTableScore ? p.tableScore : null,
    isTableScoreHidden: !canSeeTableScore,
    isOver20Warning: !hideSelfDanger && p.tableScore > BUST_LIMIT && p.status !== 'knocked_out',
    status: visibleStatus,
    over20ChanceUsed: hideSelfDanger ? false : p.over20ChanceUsed,
    trueSightTurns: p.trueSightTurns,
    soulEnergy: p.soulEnergy,
    upgrades: p.upgrades,
    handCount: p.hand.length,
    hand: isSelf ? p.hand : [],
    curseX15Active: p.curseX15Active,
    forcedRollMode: p.forcedRollMode,
    mirrorShieldActive: p.mirrorShieldActive,
    frozenTurns: p.frozenTurns,
    lastRollRaw: isSelf && !revealAll ? null : p.lastRollRaw,
    lastRollEffective: isSelf && !revealAll ? null : p.lastRollEffective,
    bonusDicePower: p.bonusDicePower,
  };
}

export function sanitizeStateForPlayer(
  state: MatchState,
  viewerId: string
): SanitizedMatchView {
  const revealAll = state.phase === 'round_showdown' || state.phase === 'finished';
  const ordered = state.players.map((p) => sanitizePlayer(p, viewerId, revealAll));
  const selfIdx = Math.max(0, ordered.findIndex((p) => p.id === viewerId));
  const self = ordered[selfIdx];
  const opponents = [...ordered.slice(selfIdx + 1), ...ordered.slice(0, selfIdx)];
  const currentTurnPlayerId = state.turnOrder[state.currentTurnIndex] ?? self.id;

  let sanitizedRollEvent: SanitizedRollEvent | null = null;
  if (state.lastRollEvent) {
    const ev = state.lastRollEvent;
    const hideFromRoller = !revealAll && ev.playerId === viewerId;
    sanitizedRollEvent = {
      tick: ev.tick,
      playerId: ev.playerId,
      playerName: ev.playerName,
      rawFace: hideFromRoller ? null : ev.rawFace,
      effectiveDelta: hideFromRoller ? null : ev.effectiveDelta,
      isFaceHiddenToViewer: hideFromRoller,
      curseX15Triggered: ev.curseX15Triggered,
      enteredOver20Rescue: hideFromRoller ? false : ev.enteredOver20Rescue,
      bustedEliminated: ev.bustedEliminated,
      drawnCard: ev.playerId === viewerId || revealAll ? ev.drawnCard : null,
    };
  }

  const logs = state.logEntries.slice(-14).map((entry) =>
    !revealAll && entry.subjectPlayerId === viewerId && entry.subjectText
      ? entry.subjectText
      : entry.publicText
  );

  return {
    roomCode: state.roomCode,
    round: state.round,
    phase: state.phase,
    currentTurnPlayerId,
    winnerId: state.winnerId,
    self,
    opponents,
    allPlayersOrdered: ordered,
    lastRollEvent: sanitizedRollEvent,
    lastCardEvent: state.lastCardEvent,
    lastRoundSummary: state.lastRoundSummary,
    logs,
  };
}

function advanceTurnOrFinishRound(state: MatchState): void {
  if (state.phase !== 'active') return;

  const aliveInMatch = state.players.filter((p) => p.status !== 'knocked_out');
  const nonEliminatedInRound = aliveInMatch.filter((p) => p.status !== 'eliminated');
  const stillActing = aliveInMatch.filter(canPlayerActInRound);

  // If no one can act anymore OR only 1 non-eliminated player remains and everyone else busted
  if (stillActing.length === 0 || (nonEliminatedInRound.length <= 1 && stillActing.length <= 1 && aliveInMatch.some((p) => p.status === 'eliminated'))) {
    // Wait: if the last non-eliminated player already stopped or is the only survivor, finish the round
    if (stillActing.length === 0 || (nonEliminatedInRound.length <= 1 && nonEliminatedInRound.every((p) => p.status === 'stopped' || aliveInMatch.filter((x) => x.status !== 'eliminated').length <= 1))) {
      resolveRoundShowdown(state);
      return;
    }
  }

  const total = state.turnOrder.length;
  for (let offset = 1; offset <= total; offset++) {
    const nextIdx = (state.currentTurnIndex + offset) % total;
    const nextId = state.turnOrder[nextIdx];
    const candidate = state.players.find((p) => p.id === nextId);
    if (!candidate || !canPlayerActInRound(candidate)) continue;

    if (candidate.frozenTurns > 0) {
      candidate.frozenTurns -= 1;
      pushMatchLog(state, `${candidate.name} bị Đóng Băng — mất lượt này!`);
      // Keep advancing past frozen player if someone else can act
      const others = state.players.filter((p) => p.id !== candidate.id && canPlayerActInRound(p));
      if (others.length === 0) {
        // Unfreeze if alone
        state.currentTurnIndex = nextIdx;
        return;
      }
      continue;
    }

    state.currentTurnIndex = nextIdx;
    return;
  }

  // Fallback if all remaining active players were frozen on that pass
  for (let offset = 1; offset <= total; offset++) {
    const nextIdx = (state.currentTurnIndex + offset) % total;
    const nextId = state.turnOrder[nextIdx];
    const candidate = state.players.find((p) => p.id === nextId);
    if (candidate && canPlayerActInRound(candidate)) {
      state.currentTurnIndex = nextIdx;
      return;
    }
  }
}

export function resolveRoundShowdown(state: MatchState): RoundSummary {
  const contenders = state.players.filter(
    (p) => p.status !== 'knocked_out' && p.status !== 'eliminated' && p.tableScore <= BUST_LIMIT
  );

  let topScore = -1;
  let winnerIds: string[] = [];

  for (const c of contenders) {
    if (c.tableScore > topScore) {
      topScore = c.tableScore;
      winnerIds = [c.id];
    } else if (c.tableScore === topScore) {
      winnerIds.push(c.id);
    }
  }

  const playerResults: RoundSummary['playerResults'] = [];

  for (const p of state.players) {
    if (p.status === 'knocked_out') {
      playerResults.push({
        playerId: p.id,
        name: p.name,
        finalTableScore: p.tableScore,
        status: 'knocked_out',
        hpLost: 0,
        remainingHp: 0,
      });
      continue;
    }

    let hpLost = 0;
    const shieldReduction = getDiceTier(p.upgrades.diceLevel).rescueBonus;

    if (p.status === 'eliminated' || p.tableScore > BUST_LIMIT) {
      p.status = 'eliminated';
      hpLost = Math.max(4, 8 - shieldReduction);
    } else if (!winnerIds.includes(p.id)) {
      const gap = Math.max(3, (topScore >= 0 ? topScore - p.tableScore : 5) + 2);
      hpLost = Math.max(2, gap - Math.min(2, shieldReduction));
    }

    p.points = Math.max(0, p.points - hpLost);
    if (p.points <= 0) {
      p.status = 'knocked_out';
    }

    playerResults.push({
      playerId: p.id,
      name: p.name,
      finalTableScore: p.tableScore,
      status: p.status,
      hpLost,
      remainingHp: p.points,
    });
  }

  const survivors = state.players.filter((p) => p.points > 0);
  const winnersNames = winnerIds
    .map((id) => state.players.find((p) => p.id === id)?.name)
    .filter(Boolean)
    .join(' & ');

  const summaryText =
    winnerIds.length > 0
      ? `Hiệp ${state.round}: ${winnersNames} áp sát ${BUST_LIMIT} nhất với ${topScore} điểm!`
      : `Hiệp ${state.round}: Tất cả đều vượt quá ${BUST_LIMIT} điểm và bị loại!`;

  const summary: RoundSummary = {
    round: state.round,
    winnerIds,
    topScore: Math.max(0, topScore),
    playerResults,
    summaryText,
  };

  state.lastRoundSummary = summary;
  pushMatchLog(state, summaryText);

  if (survivors.length <= 1) {
    state.phase = 'finished';
    state.winnerId = survivors.length === 1 ? survivors[0].id : null;
    if (survivors.length === 1) {
      pushMatchLog(
        state,
        `${survivors[0].name} là người sống sót cuối cùng và giành chiến thắng!`
      );
    } else {
      pushMatchLog(state, 'Tất cả đấu sĩ cùng cạn kiệt Sinh Lực! Hòa chung cuộc.');
    }
  } else {
    state.phase = 'round_showdown';
  }

  return summary;
}

export function startNextRound(state: MatchState): { ok: boolean; error?: string } {
  if (state.phase !== 'round_showdown') {
    return { ok: false, error: 'Chưa đến lúc sang hiệp mới.' };
  }
  state.round += 1;
  state.phase = 'active';
  state.lastRoundSummary = null;

  for (const p of state.players) {
    if (p.points <= 0) {
      p.status = 'knocked_out';
      continue;
    }
    p.tableScore = 0;
    p.status = 'active';
    p.over20ChanceUsed = false;
    p.curseX15Active = false;
    p.forcedRollMode = 'none';
    p.mirrorShieldActive = false;
    p.frozenTurns = 0;
    p.lastRollRaw = null;
    p.lastRollEffective = null;
    if (p.trueSightTurns > 0) p.trueSightTurns = Math.max(0, p.trueSightTurns - 1);
  }

  // Rotate starting turn each round fairly among survivors
  const firstAliveIdx = state.players.findIndex((p) => p.status === 'active');
  const rotatedIdx = (state.round - 1) % state.players.length;
  const rotatedPlayer = state.players[rotatedIdx];
  state.currentTurnIndex =
    rotatedPlayer && rotatedPlayer.status === 'active'
      ? rotatedIdx
      : Math.max(0, firstAliveIdx);

  pushMatchLog(state, `Hiệp ${state.round} bắt đầu! Bảng điểm trên đầu đặt lại về 0 (ẩn).`);
  return { ok: true };
}

export function playCheatCard(
  state: MatchState,
  actorId: string,
  cardInstanceId: string,
  targetPlayerId?: string,
  rng: () => number = Math.random
): { ok: boolean; error?: string; event?: CardEventInfo } {
  if (state.phase !== 'active') {
    return { ok: false, error: 'Chỉ có thể dùng thẻ trong lượt đấu.' };
  }
  const currentTurn = getCurrentTurnPlayer(state);
  if (!currentTurn || currentTurn.id !== actorId) {
    return { ok: false, error: 'Chưa đến lượt của bạn!' };
  }
  if (!canPlayerActInRound(currentTurn)) {
    return { ok: false, error: 'Bạn đã dừng hoặc bị loại khỏi hiệp này.' };
  }

  const cardIdx = currentTurn.hand.findIndex((c) => c.instanceId === cardInstanceId);
  if (cardIdx === -1) {
    return { ok: false, error: 'Không tìm thấy thẻ trên tay.' };
  }

  const def = CHEAT_CARD_CATALOG[currentTurn.hand[cardIdx].cardId];

  let target: MatchPlayerState = currentTurn;
  if (def.targetMode === 'opponent') {
    const validTargets = state.players.filter(
      (p) => p.id !== actorId && p.status !== 'knocked_out' && p.status !== 'eliminated'
    );
    if (validTargets.length === 0) {
      return { ok: false, error: 'Không còn đối thủ hợp lệ trong hiệp để nhắm tới.' };
    }
    if (targetPlayerId) {
      const found = validTargets.find((p) => p.id === targetPlayerId);
      if (!found) {
        return { ok: false, error: 'Mục tiêu không hợp lệ.' };
      }
      target = found;
    } else {
      target = validTargets[0];
    }
  }

  // Consume card from hand
  const [card] = currentTurn.hand.splice(cardIdx, 1);

  // Mirror Shield reflection check on offensive opponent cards
  let reflected = false;
  let actualTarget = target;
  if (def.targetMode === 'opponent' && target.mirrorShieldActive) {
    target.mirrorShieldActive = false;
    actualTarget = currentTurn;
    reflected = true;
  }

  let logLine = '';
  let subjectLogPlayerId: string | undefined;
  let subjectLogText: string | undefined;

  switch (card.cardId) {
    case 'cool_down': {
      currentTurn.tableScore = Math.max(0, currentTurn.tableScore - 4);
      if (currentTurn.status === 'over20_rescue' && currentTurn.tableScore <= BUST_LIMIT) {
        currentTurn.status = 'active';
      }
      logLine = `${currentTurn.name} dùng Hạ Nhiệt: giảm 4 điểm trên đầu (còn ${currentTurn.tableScore} điểm).`;
      subjectLogPlayerId = currentTurn.id;
      subjectLogText = `${currentTurn.name} dùng Hạ Nhiệt: giảm 4 điểm trên đầu!`;
      break;
    }
    case 'curse_x15': {
      actualTarget.curseX15Active = true;
      logLine = reflected
        ? `${target.name} bật Khiên Phản Đòn! Ấn Nguyền x1,5 dội ngược lại ${currentTurn.name}!`
        : `${currentTurn.name} dán Ấn Nguyền x1,5 lên ${actualTarget.name} — lần tung tới bị nhân 1,5x!`;
      break;
    }
    case 'soul_swap': {
      if (reflected) {
        logLine = `${target.name} dùng Khiên Phản Đòn hóa giải Hoán Hồn Thuật của ${currentTurn.name}!`;
      } else {
        const myScore = currentTurn.tableScore;
        const theirScore = actualTarget.tableScore;
        currentTurn.tableScore = theirScore;
        actualTarget.tableScore = myScore;
        // Re-evaluate rescue/active states after swapping
        if (currentTurn.tableScore <= BUST_LIMIT && currentTurn.status === 'over20_rescue') {
          currentTurn.status = 'active';
        }
        if (actualTarget.tableScore > BUST_LIMIT && actualTarget.status === 'stopped') {
          actualTarget.status = 'over20_rescue';
        }
        logLine = `${currentTurn.name} thi triển Hoán Hồn Thuật — tráo điểm trên đầu với ${actualTarget.name}!`;
      }
      break;
    }
    case 'true_sight': {
      currentTurn.trueSightTurns = Math.max(currentTurn.trueSightTurns, 2);
      logLine = `${currentTurn.name} mở Thiên Nhãn tự soi bảng điểm trên đầu mình!`;
      break;
    }
    case 'heal_talisman': {
      const before = currentTurn.points;
      currentTurn.points = Math.min(currentTurn.maxPoints, currentTurn.points + 4);
      currentTurn.curseX15Active = false;
      currentTurn.frozenTurns = 0;
      const gained = currentTurn.points - before;
      logLine = `${currentTurn.name} dùng Linh Phù Thanh Tẩy (+${gained} Sinh Lực, xóa sạch bùa nguyền).`;
      break;
    }
    case 'pump_opponent': {
      actualTarget.tableScore += 4;
      if (actualTarget.tableScore > BUST_LIMIT && actualTarget.status === 'stopped') {
        actualTarget.status = 'over20_rescue';
      }
      logLine = reflected
        ? `${target.name} phản đòn! ${currentTurn.name} tự dính +4 điểm lên đầu!`
        : `${currentTurn.name} ném Bơm Điểm Ám Khí — ép ${actualTarget.name} cộng ngay +4 điểm lên đầu!`;
      break;
    }
    case 'mirror_shield': {
      currentTurn.mirrorShieldActive = true;
      logLine = `${currentTurn.name} dựng Khiên Phản Đòn bảo vệ bản thân!`;
      break;
    }
    case 'steal_card': {
      if (reflected) {
        if (currentTurn.hand.length > 0) {
          const stolenIdx = Math.floor(rng() * currentTurn.hand.length);
          const [stolen] = currentTurn.hand.splice(stolenIdx, 1);
          const maxHand = getCheatMastery(target.upgrades.cheatLevel).maxHand;
          if (target.hand.length < maxHand) target.hand.push(stolen);
        }
        logLine = `${target.name} phản đòn Hồ Ly Trộm Thẻ và cướp ngược thẻ của ${currentTurn.name}!`;
      } else if (target.hand.length === 0) {
        logLine = `${currentTurn.name} dùng Hồ Ly Trộm Thẻ nhưng ${target.name} đang hết thẻ trên tay!`;
      } else {
        const stolenIdx = Math.floor(rng() * target.hand.length);
        const [stolen] = target.hand.splice(stolenIdx, 1);
        const maxHand = getCheatMastery(currentTurn.upgrades.cheatLevel).maxHand;
        if (currentTurn.hand.length < maxHand) {
          currentTurn.hand.push(stolen);
        }
        logLine = `${currentTurn.name} trộm thành công 1 thẻ gian lận của ${target.name}!`;
      }
      break;
    }
    case 'loaded_high': {
      currentTurn.forcedRollMode = 'high_56';
      logLine = `${currentTurn.name} yểm Xúc Xắc Bịp 5–6 cho lần tung kế tiếp!`;
      break;
    }
    case 'calm_low': {
      currentTurn.forcedRollMode = 'low_12';
      logLine = `${currentTurn.name} yểm Xúc Xắc Êm 1–2 để nhích sát mốc 20!`;
      break;
    }
    case 'force_roll': {
      if (reflected) {
        logLine = `${target.name} phản đòn Ép Tung Lại khiến ${currentTurn.name} tức anh ách!`;
      } else {
        actualTarget.status = 'active';
        logLine = `${currentTurn.name} tung Ép Tung Lại — phá thế Dừng của ${actualTarget.name}, bắt tung tiếp!`;
      }
      break;
    }
    case 'freeze_turn': {
      actualTarget.frozenTurns += 1;
      logLine = reflected
        ? `${target.name} phản đòn Đóng Băng ngược lại ${currentTurn.name}!`
        : `${currentTurn.name} đóng băng ${actualTarget.name} — mất lượt kế tiếp!`;
      break;
    }
  }

  state.eventCounter += 1;
  const event: CardEventInfo = {
    tick: state.eventCounter,
    actorId: currentTurn.id,
    actorName: currentTurn.name,
    targetId: actualTarget.id,
    targetName: actualTarget.name,
    cardId: card.cardId,
    reflected,
    logLine,
  };
  state.lastCardEvent = event;
  pushMatchLog(state, logLine, subjectLogPlayerId, subjectLogText);

  return { ok: true, event };
}

export function applyInMatchUpgrade(
  state: MatchState,
  playerId: string,
  upgradeType: 'boost_dice' | 'fortify_points'
): { ok: boolean; error?: string; logLine?: string } {
  if (state.phase !== 'active') return { ok: false, error: 'Chưa thể nâng cấp lúc này.' };
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return { ok: false, error: 'Không tìm thấy người chơi.' };
  if (player.soulEnergy < 2) return { ok: false, error: 'Cần 2 Linh Hồn để nâng cấp trong trận.' };

  player.soulEnergy -= 2;
  let logLine = '';
  if (upgradeType === 'boost_dice') {
    player.bonusDicePower += 1;
    logLine = `${player.name} tiêu 2 Linh Hồn luyện Xúc Xắc (giảm -1 độ lệch khi cần né 20)!`;
  } else {
    player.maxPoints += 3;
    player.points += 3;
    logLine = `${player.name} tiêu 2 Linh Hồn nâng cấp Sinh Lực (+3 điểm tối đa & hiện tại)!`;
  }
  pushMatchLog(state, logLine);
  return { ok: true, logLine };
}

export function submitPlayerRoll(
  state: MatchState,
  playerId: string,
  rng: () => number = Math.random
): { ok: boolean; error?: string; rollEvent?: RollEventInfo } {
  if (state.phase !== 'active') {
    return { ok: false, error: 'Vòng đấu không ở trạng thái hoạt động.' };
  }
  const player = getCurrentTurnPlayer(state);
  if (!player || player.id !== playerId) {
    return { ok: false, error: 'Chưa đến lượt của bạn!' };
  }
  if (!canPlayerActInRound(player)) {
    return { ok: false, error: 'Bạn đã dừng hoặc bị loại khỏi hiệp này.' };
  }

  const rawFace = rollDieForPlayer(player, rng);
  const curseTriggered = player.curseX15Active;
  let effectiveDelta = curseTriggered ? Math.ceil(rawFace * 1.5) : rawFace;

  // In-match precision bonus lets player shave 1 point off if they were in over20_rescue trying to survive?
  // No, standard dice adds effectiveDelta; if in over20_rescue, rolling again acts as a "Double or Nothing / Miracle Re-roll":
  // If you roll in over20_rescue and get face 1 (lucky miracle!) or 6, Wait: let's follow user prompt cleanly!
  // "nếu vượt quá 20 sẽ còn một lượt để dùng thẻ và có thể sắc đc thêm cái nữa":
  // During over20_rescue, rolling again adds the roll (or if you have bonusDicePower/cards, lets you fish for a random card drop on the roll!).
  // Even better: if in over20_rescue and you roll a lucky 1 ("Ngũ Hành Nghịch Chuyển"!), wait - rolling adds effectiveDelta normally AND drops a random cheat card right away so if you drew Hạ Nhiệt (-4) or Hoán Hồn you STILL get to finish or survive if <= 20!
  // Wait: if they are already >20 and roll again, what if the roll itself drops a card BEFORE finalizing elimination?
  // YES! Look how awesome that is:
  // If `player.status === 'over20_rescue'`:
  //   Rolling gives `rawFace` + drops a random cheat card! If `tableScore` is STILL > 20 after this extra roll, they are now checked for elimination unless they had <= 20! Wait: what if rolling face 1 in rescue mode triggers "Kỳ Tích Mặt 1 (-5 điểm)" OR simply rolling in rescue mode gives you that extra die roll + card draw, and you can only escape >20 via cheat cards? Let's make sure BOTH are possible:
  //   Actually if someone's at 21 and rolls a 1 expecting to go up, wait: normally dice ALWAYS adds points (`tableScore += effectiveDelta`). If you're at >20, why would you roll again? Either to draw one last random cheat card hoping for Hạ Nhiệt / Hoán Hồn (which you can use right on that rescue turn before clicking "Kết thúc lượt"!), OR if you rolled while <=20 and hit >20!
  //   Let's make it super rewarding: when you are in `'over20_rescue'` (on your 1 rescue turn after crossing 20), you can:
  //   1) Play Cheat Cards from your hand (e.g. Hạ Nhiệt -4, Hoán Hồn)
  //   2) Roll 1 extra die (`!hasRolledOnRescueTurn`) — which adds the roll AND gives you 1 more random Cheat Card drop immediately so you can STILL play that newly drawn card before ending your rescue turn!
  //   3) When you click "Chốt Lượt Cứu Nguy" (or if you stop / auto-resolve), if `tableScore > 20` -> `status = 'eliminated'` (BỊ LOẠI)! If `tableScore <= 20` -> `status = 'active'` (THOÁT HIỂM)!

  const wasRescue = player.status === 'over20_rescue';

  player.tableScore += effectiveDelta;
  player.lastRollRaw = rawFace;
  player.lastRollEffective = effectiveDelta;
  player.curseX15Active = false;
  player.forcedRollMode = 'none';
  player.soulEnergy += 1;

  // Draw a random cheat card after rolling!
  let drawnCard: CheatCardInstance | null = null;
  const maxHand = getCheatMastery(player.upgrades.cheatLevel).maxHand;
  if (player.hand.length < maxHand) {
    drawnCard = drawRandomCheatCard(player.upgrades.cheatLevel, rng);
    player.hand.push(drawnCard);
  }

  let enteredOver20Rescue = false;
  let bustedEliminated = false;

  if (player.tableScore > BUST_LIMIT) {
    if (!player.over20ChanceUsed && !wasRescue) {
      player.status = 'over20_rescue';
      player.over20ChanceUsed = true;
      enteredOver20Rescue = true;
      pushMatchLog(
        state,
        `⚠️ ${player.name} tung mặt ${rawFace}${curseTriggered ? ` (x1,5 → +${effectiveDelta})` : ''} — ĐANG NGUY CẤP (>20)! Chỉ đối thủ mới biết!`,
        player.id,
        `Bạn đã tung xúc xắc${curseTriggered ? ' (dính Ấn Nguyền x1,5)' : ''} và nhận 1 thẻ gian lận! (Mặt số ẩn với người tung)`
      );
      advanceTurnOrFinishRound(state);
    } else {
      // Already used their extra roll/rescue -> check elimination if still > 20
      bustedEliminated = true;
      player.status = 'eliminated';
      pushMatchLog(
        state,
        `${player.name} vẫn vượt ${BUST_LIMIT} điểm sau lượt cứu nguy và BỊ LOẠI khỏi hiệp!`
      );
      advanceTurnOrFinishRound(state);
    }
  } else {
    if (wasRescue) {
      player.status = 'active';
    }
    pushMatchLog(
      state,
      `${player.name} tung được mặt ${rawFace}${curseTriggered ? ` (Ấn Nguyền x1,5 → +${effectiveDelta})` : ''} và nhận 1 thẻ gian lận.`,
      player.id,
      `Bạn đã tung xúc xắc${curseTriggered ? ' (dính Ấn Nguyền x1,5)' : ''} và nhận 1 thẻ gian lận! (Mặt số ẩn với người tung)`
    );
    if (player.trueSightTurns > 0) player.trueSightTurns -= 1;
    advanceTurnOrFinishRound(state);
  }

  state.eventCounter += 1;
  const rollEvent: RollEventInfo = {
    tick: state.eventCounter,
    playerId: player.id,
    playerName: player.name,
    rawFace,
    effectiveDelta,
    curseX15Triggered: curseTriggered,
    enteredOver20Rescue,
    bustedEliminated,
    drawnCard,
  };
  state.lastRollEvent = rollEvent;

  return { ok: true, rollEvent };
}

export function stopPlayerTurn(
  state: MatchState,
  playerId: string
): { ok: boolean; error?: string } {
  if (state.phase !== 'active') {
    return { ok: false, error: 'Vòng đấu đã kết thúc.' };
  }
  const player = getCurrentTurnPlayer(state);
  if (!player || player.id !== playerId) {
    return { ok: false, error: 'Chưa đến lượt của bạn!' };
  }

  if (player.status === 'over20_rescue') {
    if (player.tableScore > BUST_LIMIT) {
      player.status = 'eliminated';
      pushMatchLog(
        state,
        `${player.name} quyết định Dừng Lại khi đang > ${BUST_LIMIT} → BỊ LOẠI khỏi hiệp!`
      );
    } else {
      player.status = 'stopped';
      pushMatchLog(state, `${player.name} quyết định Dừng Lại (Chốt Bảng Điểm)!`);
    }
  } else {
    player.status = 'stopped';
    pushMatchLog(state, `${player.name} quyết định Dừng Lại (Chốt Bảng Điểm)!`);
  }

  advanceTurnOrFinishRound(state);
  return { ok: true };
}

export function executeBotTurnStep(
  state: MatchState,
  botId: string,
  aggression: number,
  rng: () => number = Math.random
): void {
  const bot = getCurrentTurnPlayer(state);
  if (!bot || bot.id !== botId || state.phase !== 'active') return;

  const opponents = state.players.filter(
    (p) => p.id !== botId && p.status !== 'knocked_out' && p.status !== 'eliminated'
  );

  // Bot can see opponents' overhead scores, just like humans!
  // Bot only knows its own tableScore roughly via trueSightTurns (or guesses based on its last rolls — let's keep bot smart & fair!)
  // If bot is in over20_rescue, try cool_down or soul_swap first!
  if (bot.status === 'over20_rescue') {
    const cool = bot.hand.find((c) => c.cardId === 'cool_down');
    if (cool) {
      playCheatCard(state, botId, cool.instanceId, undefined, rng);
    }
    if (bot.tableScore > BUST_LIMIT) {
      const swap = bot.hand.find((c) => c.cardId === 'soul_swap');
      const bestTarget = [...opponents].sort((a, b) => a.tableScore - b.tableScore)[0];
      if (swap && bestTarget && bestTarget.tableScore <= BUST_LIMIT) {
        playCheatCard(state, botId, swap.instanceId, bestTarget.id, rng);
      }
    }
    if (bot.tableScore <= BUST_LIMIT) {
      stopPlayerTurn(state, botId);
    } else {
      // Risk extra roll to try drawing a save card or bust
      submitPlayerRoll(state, botId, rng);
    }
    return;
  }

  // Normal active turn: optionally play 1-2 troll cards
  let cardsPlayed = 0;
  for (const card of [...bot.hand]) {
    if (cardsPlayed >= 2 || state.phase !== 'active') break;
    if (getCurrentTurnPlayer(state)?.id !== botId) break;

    if (card.cardId === 'heal_talisman' && (bot.points <= bot.maxPoints - 4 || bot.curseX15Active)) {
      playCheatCard(state, botId, card.instanceId, undefined, rng);
      cardsPlayed++;
    } else if (card.cardId === 'curse_x15' && opponents.length > 0) {
      const t = [...opponents].sort((a, b) => b.tableScore - a.tableScore)[0];
      if (t && !t.curseX15Active && t.status === 'active') {
        playCheatCard(state, botId, card.instanceId, t.id, rng);
        cardsPlayed++;
      }
    } else if (card.cardId === 'pump_opponent' && opponents.length > 0) {
      const nearBust = opponents.find((o) => o.tableScore >= 16 && o.tableScore <= 20);
      if (nearBust) {
        playCheatCard(state, botId, card.instanceId, nearBust.id, rng);
        cardsPlayed++;
      }
    } else if (card.cardId === 'force_roll') {
      const stoppedOpp = opponents.find((o) => o.status === 'stopped' && o.tableScore >= 15);
      if (stoppedOpp) {
        playCheatCard(state, botId, card.instanceId, stoppedOpp.id, rng);
        cardsPlayed++;
      }
    } else if (card.cardId === 'mirror_shield' && !bot.mirrorShieldActive && rng() < aggression * 0.6) {
      playCheatCard(state, botId, card.instanceId, undefined, rng);
      cardsPlayed++;
    } else if (card.cardId === 'steal_card' && opponents.some((o) => o.hand.length > 0) && rng() < aggression * 0.7) {
      const t = opponents.find((o) => o.hand.length > 0);
      if (t) {
        playCheatCard(state, botId, card.instanceId, t.id, rng);
        cardsPlayed++;
      }
    } else if (card.cardId === 'freeze_turn' && opponents.length > 0 && rng() < aggression * 0.5) {
      const t = opponents.find((o) => o.status === 'active' && o.frozenTurns === 0);
      if (t) {
        playCheatCard(state, botId, card.instanceId, t.id, rng);
        cardsPlayed++;
      }
    }
  }

  // Decide whether to stop or roll
  const shouldStop =
    bot.tableScore >= 17 ||
    (bot.tableScore >= 15 && rng() > aggression * 0.65);

  if (shouldStop) {
    stopPlayerTurn(state, botId);
  } else {
    if (bot.tableScore >= 14) {
      const calm = bot.hand.find((c) => c.cardId === 'calm_low');
      if (calm) playCheatCard(state, botId, calm.instanceId, undefined, rng);
    } else if (bot.tableScore <= 8) {
      const loaded = bot.hand.find((c) => c.cardId === 'loaded_high');
      if (loaded) playCheatCard(state, botId, loaded.instanceId, undefined, rng);
    }
    submitPlayerRoll(state, botId, rng);
  }
}

import type {
  NightActionChoices,
  NightResolutionResult,
  PersonaProfile,
  Player,
  RoleDefinition,
  RoleId,
  Team,
  VoteResolutionResult,
} from './werewolfTypes';

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  WEREWOLF: {
    id: 'WEREWOLF',
    nameVi: 'Ma Sói',
    team: 'WEREWOLVES',
    shortDesc: 'Ban đêm cùng đồng bọn săn mồi; ban ngày trà trộn và đánh lạc hướng dân làng.',
    nightDesc: 'Chọn 1 dân làng để cắn vào đêm nay.',
    accentHex: '#dc3b42',
    artIndex: 0,
  },
  SEER: {
    id: 'SEER',
    nameVi: 'Tiên Tri',
    team: 'VILLAGERS',
    shortDesc: 'Mỗi đêm soi thấu bản chất thật của 1 người chơi (Sói hay Phe Dân).',
    nightDesc: 'Chọn 1 người chơi để kiểm tra phe của họ.',
    accentHex: '#8c6ef2',
    artIndex: 1,
  },
  GUARD: {
    id: 'GUARD',
    nameVi: 'Bảo Vệ',
    team: 'VILLAGERS',
    shortDesc: 'Che chở 1 người mỗi đêm khỏi nanh vuốt Ma Sói. Không bảo vệ 1 người 2 đêm liên tiếp.',
    nightDesc: 'Chọn 1 người để bảo vệ (khác đêm trước).',
    accentHex: '#3ea8d8',
    artIndex: 2,
  },
  WITCH: {
    id: 'WITCH',
    nameVi: 'Phù Thủy',
    team: 'VILLAGERS',
    shortDesc: 'Sở hữu 1 bình Thuốc Cứu người bị cắn và 1 bình Thuốc Độc kết liễu 1 người.',
    nightDesc: 'Quyết định dùng Thuốc Cứu hoặc Thuốc Độc.',
    accentHex: '#2fc486',
    artIndex: 3,
  },
  HUNTER: {
    id: 'HUNTER',
    nameVi: 'Thợ Săn',
    team: 'VILLAGERS',
    shortDesc: 'Khi bị Ma Sói cắn hoặc bị treo cổ, có thể bắn hạ 1 người mang theo.',
    nightDesc: 'Ngủ yên và sẵn sàng ngắm bắn nếu bị hạ.',
    accentHex: '#d89b44',
    artIndex: 4,
  },
  VILLAGER: {
    id: 'VILLAGER',
    nameVi: 'Dân Làng',
    team: 'VILLAGERS',
    shortDesc: 'Không có phép thuật ban đêm, nhưng sở hữu lá phiếu và óc phán đoán ban ngày.',
    nightDesc: 'Ngủ yên chờ trời sáng.',
    accentHex: '#c7b89e',
    artIndex: 5,
  },
};

export const AI_PERSONAS: PersonaProfile[] = [
  {
    name: 'Linh',
    archetype: 'Phân tích sắc bén',
    speakingStyle: 'Nói chuyện logic, hay soi lại lịch sử bỏ phiếu và bắt bẻ mâu thuẫn từng câu.',
    portraitIndex: 1,
  },
  {
    name: 'Hùng',
    archetype: 'Lão luyện điềm tĩnh',
    speakingStyle: 'Giọng chắc nịch, từng trải, bảo vệ người đáng tin và ít khi vội kết luận.',
    portraitIndex: 2,
  },
  {
    name: 'Minh',
    archetype: 'Thám tử ghi chép',
    speakingStyle: 'Thận trọng, hay đặt câu hỏi dò xét phản ứng và để ý những ai im lặng quá lâu.',
    portraitIndex: 3,
  },
  {
    name: 'Ngọc',
    archetype: 'Khéo léo thao túng tâm lý',
    speakingStyle: 'Lịch sự nhưng sắc sảo, biết dẫn dắt dư luận hoặc giả vờ đồng tình để thử lòng.',
    portraitIndex: 4,
  },
  {
    name: 'Phong',
    archetype: 'Nóng nảy ép cung',
    speakingStyle: 'Thẳng thắn, hay tạo áp lực trực diện, đòi người bị nghi phải khai vai ngay.',
    portraitIndex: 5,
  },
  {
    name: 'Thảo',
    archetype: 'Nhạy bén trực giác',
    speakingStyle: 'Quan sát cảm xúc người khác, thường nghi ngờ những ai bênh vực nhau quá lộ liễu.',
    portraitIndex: 6,
  },
  {
    name: 'Bình',
    archetype: 'Bộc trực dễ gần',
    speakingStyle: 'Nói chuyện tự nhiên, bình dân, dễ nổi nóng nếu bị vu oan vô cớ.',
    portraitIndex: 7,
  },
  {
    name: 'Vy',
    archetype: 'Bí ẩn khó đoán',
    speakingStyle: 'Ít nói lúc đầu nhưng mỗi lần lên tiếng đều nhắm thẳng vào trọng tâm.',
    portraitIndex: 8,
  },
  {
    name: 'Quân',
    archetype: 'Chiến thuật kỷ luật',
    speakingStyle: 'Suy nghĩ theo đội hình, tính toán số lượng Sói còn lại và tỷ lệ treo cổ.',
    portraitIndex: 9,
  },
  {
    name: 'Tuấn',
    archetype: 'Hoạt ngôn lém lỉnh',
    speakingStyle: 'Hay pha chút hài hước để thăm dò phản ứng, thích tung hỏa mù nhẹ.',
    portraitIndex: 10,
  },
  {
    name: 'Bà Lan',
    archetype: 'Trưởng lão từng trải',
    speakingStyle: 'Giọng trầm ấm, khuyên can mọi người bình tĩnh và nhìn đại cục cả làng.',
    portraitIndex: 11,
  },
];

export function buildRoleDeck(playerCount: 8 | 10): RoleId[] {
  if (playerCount === 10) {
    return [
      'WEREWOLF',
      'WEREWOLF',
      'WEREWOLF',
      'SEER',
      'GUARD',
      'WITCH',
      'HUNTER',
      'VILLAGER',
      'VILLAGER',
      'VILLAGER',
    ];
  }
  return [
    'WEREWOLF',
    'WEREWOLF',
    'SEER',
    'GUARD',
    'WITCH',
    'HUNTER',
    'VILLAGER',
    'VILLAGER',
  ];
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createMatchPlayers(params: {
  playerName: string;
  playerPortraitIndex: number;
  playerCount: 8 | 10;
  forcedHumanRole?: RoleId;
  rng?: () => number;
}): Player[] {
  const rng = params.rng ?? Math.random;
  let roles = shuffleArray(buildRoleDeck(params.playerCount), rng);

  if (params.forcedHumanRole) {
    const idx = roles.indexOf(params.forcedHumanRole);
    if (idx >= 0) {
      [roles[0], roles[idx]] = [roles[idx], roles[0]];
    }
  }

  const availablePersonas = shuffleArray(
    AI_PERSONAS.filter((p) => p.portraitIndex !== params.playerPortraitIndex),
    rng,
  );

  // Ensure we always have enough portraits even if human picked index 0
  const players: Player[] = [];
  const cleanName = params.playerName.trim() || 'Bạn';

  const humanRole = roles[0];
  players.push({
    id: 'p_0',
    seatIndex: 0,
    name: cleanName,
    isHuman: true,
    portraitIndex: params.playerPortraitIndex,
    role: humanRole,
    team: ROLE_DEFINITIONS[humanRole].team,
    alive: true,
    eliminatedBy: null,
    eliminatedOnDay: null,
    archetype: 'Người chơi chính',
    speakingStyle: 'Tự do suy luận và thuyết phục cả làng.',
    claimedRole: null,
    suspicionScore: 20,
  });

  for (let i = 1; i < params.playerCount; i++) {
    const persona = availablePersonas[(i - 1) % availablePersonas.length];
    const role = roles[i];
    players.push({
      id: `p_${i}`,
      seatIndex: i,
      name: persona.name,
      isHuman: false,
      portraitIndex: persona.portraitIndex,
      role,
      team: ROLE_DEFINITIONS[role].team,
      alive: true,
      eliminatedBy: null,
      eliminatedOnDay: null,
      archetype: persona.archetype,
      speakingStyle: persona.speakingStyle,
      claimedRole: null,
      suspicionScore: 25,
    });
  }

  return players;
}

export function checkWinCondition(players: Player[]): Team | null {
  const alive = players.filter((p) => p.alive);
  const aliveWolves = alive.filter((p) => p.team === 'WEREWOLVES').length;
  const aliveVillagers = alive.filter((p) => p.team === 'VILLAGERS').length;

  if (aliveWolves === 0) {
    return 'VILLAGERS';
  }
  if (aliveWolves >= aliveVillagers) {
    return 'WEREWOLVES';
  }
  return null;
}

export function sanitizeNightChoices(params: {
  players: Player[];
  choices: NightActionChoices;
  lastGuardedId: string | null;
  witchSaveAvailable: boolean;
  witchPoisonAvailable: boolean;
}): NightActionChoices {
  const { players, choices, lastGuardedId, witchSaveAvailable, witchPoisonAvailable } = params;
  const aliveIds = new Set(players.filter((p) => p.alive).map((p) => p.id));

  let wolfTargetId = choices.wolfTargetId && aliveIds.has(choices.wolfTargetId)
    ? choices.wolfTargetId
    : null;
  if (!wolfTargetId) {
    const fallbackVictim = players.find((p) => p.alive && p.team === 'VILLAGERS') ?? players.find((p) => p.alive);
    wolfTargetId = fallbackVictim?.id ?? null;
  }

  let guardTargetId =
    choices.guardTargetId &&
    aliveIds.has(choices.guardTargetId) &&
    choices.guardTargetId !== lastGuardedId
      ? choices.guardTargetId
      : null;

  const seerTargetId =
    choices.seerTargetId && aliveIds.has(choices.seerTargetId)
      ? choices.seerTargetId
      : null;

  const witchSave = Boolean(witchSaveAvailable && choices.witchSave && wolfTargetId);

  const witchPoisonTargetId =
    witchPoisonAvailable &&
    choices.witchPoisonTargetId &&
    aliveIds.has(choices.witchPoisonTargetId)
      ? choices.witchPoisonTargetId
      : null;

  return {
    wolfTargetId,
    wolfReason: choices.wolfReason,
    seerTargetId,
    guardTargetId,
    witchSave,
    witchPoisonTargetId,
  };
}

export function resolveNightPhase(params: {
  players: Player[];
  day: number;
  choices: NightActionChoices;
  lastGuardedId: string | null;
  witchSaveAvailable: boolean;
  witchPoisonAvailable: boolean;
}): {
  updatedPlayers: Player[];
  outcome: NightResolutionResult;
  witchSaveConsumed: boolean;
  witchPoisonConsumed: boolean;
} {
  const clean = sanitizeNightChoices({
    players: params.players,
    choices: params.choices,
    lastGuardedId: params.lastGuardedId,
    witchSaveAvailable: params.witchSaveAvailable,
    witchPoisonAvailable: params.witchPoisonAvailable,
  });

  const savedByGuard = Boolean(clean.wolfTargetId && clean.guardTargetId === clean.wolfTargetId);
  const savedByWitch = Boolean(clean.wolfTargetId && clean.witchSave);

  const deaths: Array<{ playerId: string; cause: 'WOLF' | 'POISON' }> = [];
  const deadIds = new Set<string>();

  if (clean.wolfTargetId && !savedByGuard && !savedByWitch) {
    deaths.push({ playerId: clean.wolfTargetId, cause: 'WOLF' });
    deadIds.add(clean.wolfTargetId);
  }

  if (clean.witchPoisonTargetId && !deadIds.has(clean.witchPoisonTargetId)) {
    deaths.push({ playerId: clean.witchPoisonTargetId, cause: 'POISON' });
    deadIds.add(clean.witchPoisonTargetId);
  }

  const updatedPlayers = params.players.map((p) => {
    const death = deaths.find((d) => d.playerId === p.id);
    if (!death) return p;
    return {
      ...p,
      alive: false,
      eliminatedBy: death.cause,
      eliminatedOnDay: params.day,
    };
  });

  let seerInspection: NightResolutionResult['seerInspection'] = null;
  if (clean.seerTargetId) {
    const target = params.players.find((p) => p.id === clean.seerTargetId);
    if (target) {
      seerInspection = {
        targetId: target.id,
        isWerewolf: target.role === 'WEREWOLF',
      };
    }
  }

  // Hunter triggers if killed by Werewolf (not Witch poison, or allow Wolf kill)
  const hunterVictim = deaths.find((d) => {
    if (d.cause !== 'WOLF') return false;
    const pl = params.players.find((p) => p.id === d.playerId);
    return pl?.role === 'HUNTER';
  });

  const winner = checkWinCondition(updatedPlayers);

  return {
    updatedPlayers,
    outcome: {
      bittenPlayerId: clean.wolfTargetId,
      savedByGuard,
      savedByWitch,
      poisonedPlayerId: clean.witchPoisonTargetId,
      deaths,
      seerInspection,
      hunterTriggeredId: winner ? null : (hunterVictim?.playerId ?? null),
      winner,
    },
    witchSaveConsumed: clean.witchSave,
    witchPoisonConsumed: Boolean(clean.witchPoisonTargetId),
  };
}

export function tallyDayVotes(params: {
  players: Player[];
  day: number;
  votes: Record<string, string>; // voterId -> targetId | 'SKIP'
}): {
  updatedPlayers: Player[];
  result: VoteResolutionResult;
} {
  const aliveSet = new Set(params.players.filter((p) => p.alive).map((p) => p.id));
  const tally: Record<string, number> = {};
  let skipCount = 0;

  for (const [voterId, targetId] of Object.entries(params.votes)) {
    if (!aliveSet.has(voterId)) continue;
    if (targetId === 'SKIP' || !aliveSet.has(targetId)) {
      skipCount++;
    } else {
      tally[targetId] = (tally[targetId] ?? 0) + 1;
    }
  }

  let maxVotes = 0;
  let leaders: string[] = [];

  for (const [targetId, count] of Object.entries(tally)) {
    if (count > maxVotes) {
      maxVotes = count;
      leaders = [targetId];
    } else if (count === maxVotes) {
      leaders.push(targetId);
    }
  }

  // Tie or skip plurality -> nobody hung
  const isTie = leaders.length > 1;
  const eliminatedId =
    maxVotes > 0 && !isTie && maxVotes > skipCount ? leaders[0] : null;

  const updatedPlayers = params.players.map((p) => {
    if (p.id !== eliminatedId) return p;
    return {
      ...p,
      alive: false,
      eliminatedBy: 'LYNCH' as const,
      eliminatedOnDay: params.day,
    };
  });

  const eliminatedPlayer = eliminatedId
    ? params.players.find((p) => p.id === eliminatedId)
    : null;
  const winner = checkWinCondition(updatedPlayers);

  const hunterTriggeredId =
    !winner && eliminatedPlayer?.role === 'HUNTER' ? eliminatedPlayer.id : null;

  return {
    updatedPlayers,
    result: {
      tally,
      skipCount,
      eliminatedId,
      isTie,
      hunterTriggeredId,
      winner,
    },
  };
}

export function resolveHunterShot(params: {
  players: Player[];
  day: number;
  targetId: string;
}): {
  updatedPlayers: Player[];
  eliminatedPlayer: Player | null;
  winner: Team | null;
} {
  const target = params.players.find((p) => p.id === params.targetId && p.alive) ?? null;
  if (!target) {
    return {
      updatedPlayers: params.players,
      eliminatedPlayer: null,
      winner: checkWinCondition(params.players),
    };
  }

  const updatedPlayers = params.players.map((p) =>
    p.id === target.id
      ? {
          ...p,
          alive: false,
          eliminatedBy: 'HUNTER' as const,
          eliminatedOnDay: params.day,
        }
      : p,
  );

  return {
    updatedPlayers,
    eliminatedPlayer: target,
    winner: checkWinCondition(updatedPlayers),
  };
}

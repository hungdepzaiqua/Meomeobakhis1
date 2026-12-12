import type { CardCombo, CardRank, CardSuit, CharacterId, MoodState, PlayingCard } from './types';

export const SUIT_ORDER: Record<CardSuit, number> = {
  spades: 0,
  clubs: 1,
  diamonds: 2,
  hearts: 3,
};

export const SUIT_SYMBOL: Record<CardSuit, string> = {
  spades: '♠',
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
};

export const SUIT_NAME_VI: Record<CardSuit, string> = {
  spades: 'Bích',
  clubs: 'Chuồn',
  diamonds: 'Rô',
  hearts: 'Cơ',
};

export const RANK_LABEL: Record<CardRank, string> = {
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
  15: '2',
};

const ALL_RANKS: CardRank[] = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const ALL_SUITS: CardSuit[] = ['spades', 'clubs', 'diamonds', 'hearts'];

export function getCardPower(card: PlayingCard): number {
  return card.rank * 4 + SUIT_ORDER[card.suit];
}

export function isRedSuit(suit: CardSuit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function formatCardLabel(card: PlayingCard): string {
  const rank = RANK_LABEL[card.rank];
  const sym = SUIT_SYMBOL[card.suit];
  return card.rank === 15 ? `${rank}${sym} (Heo)` : `${rank}${sym}`;
}

export function sortVietnameseHand(cards: PlayingCard[]): PlayingCard[] {
  return [...cards].sort((a, b) => getCardPower(a) - getCardPower(b));
}

export function buildStandard52Deck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const rank of ALL_RANKS) {
    for (const suit of ALL_SUITS) {
      deck.push({
        id: `${rank}_${suit}`,
        rank,
        suit,
      });
    }
  }
  return deck;
}

export function shuffleCards(cards: PlayingCard[], rng = Math.random): PlayingCard[] {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function dealVietnameseDuel(
  handSize = 8,
  rng = Math.random,
): {
  playerHand: PlayingCard[];
  partnerHand: PlayingCard[];
  deckCount: number;
} {
  const deck = shuffleCards(buildStandard52Deck(), rng);
  const playerHand = sortVietnameseHand(deck.slice(0, handSize));
  const partnerHand = sortVietnameseHand(deck.slice(handSize, handSize * 2));
  return {
    playerHand,
    partnerHand,
    deckCount: deck.length - handSize * 2,
  };
}

/**
 * Classifies selected cards into a legal Vietnamese Tiến Lên Miền Nam combination,
 * or returns null if invalid.
 */
export function classifyVietnameseCombo(cards: PlayingCard[]): CardCombo | null {
  if (cards.length === 0) return null;
  const sorted = sortVietnameseHand(cards);
  const n = sorted.length;

  if (n === 1) {
    const c = sorted[0];
    return {
      type: 'single',
      cards: sorted,
      length: 1,
      topPower: getCardPower(c),
      label: c.rank === 15 ? `Heo ${SUIT_NAME_VI[c.suit]} (${RANK_LABEL[c.rank]}${SUIT_SYMBOL[c.suit]})` : `Lá ${RANK_LABEL[c.rank]}${SUIT_SYMBOL[c.suit]}`,
    };
  }

  const allSameRank = sorted.every((c) => c.rank === sorted[0].rank);
  if (n === 2 && allSameRank) {
    const r = sorted[0].rank;
    return {
      type: 'pair',
      cards: sorted,
      length: 2,
      topPower: getCardPower(sorted[1]),
      label: r === 15 ? 'Đôi Heo (2)' : `Đôi ${RANK_LABEL[r]}`,
    };
  }

  if (n === 3 && allSameRank) {
    const r = sorted[0].rank;
    return {
      type: 'triple',
      cards: sorted,
      length: 3,
      topPower: getCardPower(sorted[2]),
      label: `Sám cô ${RANK_LABEL[r]}`,
    };
  }

  if (n === 4 && allSameRank) {
    const r = sorted[0].rank;
    return {
      type: 'four_kind',
      cards: sorted,
      length: 4,
      topPower: getCardPower(sorted[3]),
      label: `Tứ quý ${RANK_LABEL[r]}`,
    };
  }

  // 3 đôi thông (6 cards = 3 consecutive pairs, no 2/Heo)
  if (n === 6) {
    const hasHeo = sorted.some((c) => c.rank === 15);
    if (
      !hasHeo &&
      sorted[0].rank === sorted[1].rank &&
      sorted[2].rank === sorted[3].rank &&
      sorted[4].rank === sorted[5].rank &&
      sorted[2].rank === sorted[0].rank + 1 &&
      sorted[4].rank === sorted[2].rank + 1
    ) {
      return {
        type: 'three_pair_seq',
        cards: sorted,
        length: 6,
        topPower: getCardPower(sorted[5]),
        label: `Ba đôi thông ${RANK_LABEL[sorted[0].rank]}-${RANK_LABEL[sorted[2].rank]}-${RANK_LABEL[sorted[4].rank]}`,
      };
    }
  }

  // Sảnh (3+ consecutive ranks, never containing 2 / Heo)
  if (n >= 3) {
    const hasHeo = sorted.some((c) => c.rank === 15);
    if (!hasHeo) {
      let isStraight = true;
      for (let i = 1; i < n; i++) {
        if (sorted[i].rank !== sorted[i - 1].rank + 1) {
          isStraight = false;
          break;
        }
      }
      if (isStraight) {
        return {
          type: 'straight',
          cards: sorted,
          length: n,
          topPower: getCardPower(sorted[n - 1]),
          label: `Sảnh ${RANK_LABEL[sorted[0].rank]}–${RANK_LABEL[sorted[n - 1].rank]}`,
        };
      }
    }
  }

  return null;
}

export function isSingleHeo(combo: CardCombo | null): boolean {
  return Boolean(combo && combo.type === 'single' && combo.cards[0].rank === 15);
}

export function isPairHeo(combo: CardCombo | null): boolean {
  return Boolean(combo && combo.type === 'pair' && combo.cards[0].rank === 15);
}

/**
 * Checks whether `play` legally beats `table` under Vietnamese Tiến Lên rules.
 */
export function canBeatCombo(play: CardCombo, table: CardCombo | null): boolean {
  if (!table) return true;

  // Chặt Heo (Bombs)
  if (play.type === 'four_kind') {
    if (isSingleHeo(table) || isPairHeo(table) || table.type === 'three_pair_seq') {
      return true;
    }
    if (table.type === 'four_kind') {
      return play.topPower > table.topPower;
    }
    return false;
  }

  if (play.type === 'three_pair_seq') {
    if (isSingleHeo(table)) return true;
    if (table.type === 'three_pair_seq') {
      return play.topPower > table.topPower;
    }
    return false;
  }

  if (play.type !== table.type) return false;
  if (play.type === 'straight' && play.length !== table.length) return false;

  return play.topPower > table.topPower;
}

/**
 * Enumerates candidate legal plays from a hand and returns the lowest-cost winning play.
 */
export function findBestBotPlay(hand: PlayingCard[], table: CardCombo | null): CardCombo | null {
  const sorted = sortVietnameseHand(hand);
  const candidates: CardCombo[] = [];

  // Singles
  for (const c of sorted) {
    const combo = classifyVietnameseCombo([c]);
    if (combo) candidates.push(combo);
  }

  // Group by rank for pairs, triples, four-of-a-kinds
  const byRank = new Map<CardRank, PlayingCard[]>();
  for (const c of sorted) {
    const arr = byRank.get(c.rank) ?? [];
    arr.push(c);
    byRank.set(c.rank, arr);
  }

  for (const [, group] of byRank.entries()) {
    if (group.length >= 2) {
      const c = classifyVietnameseCombo(group.slice(0, 2));
      if (c) candidates.push(c);
    }
    if (group.length >= 3) {
      const c = classifyVietnameseCombo(group.slice(0, 3));
      if (c) candidates.push(c);
    }
    if (group.length === 4) {
      const c = classifyVietnameseCombo(group);
      if (c) candidates.push(c);
    }
  }

  // Straights (length 3..6)
  const nonHeoRanks = ALL_RANKS.filter((r) => r < 15 && byRank.has(r));
  for (let start = 0; start < nonHeoRanks.length; start++) {
    const seq: PlayingCard[] = [byRank.get(nonHeoRanks[start])![0]];
    for (let next = start + 1; next < nonHeoRanks.length; next++) {
      if (nonHeoRanks[next] !== nonHeoRanks[next - 1] + 1) break;
      seq.push(byRank.get(nonHeoRanks[next])![0]);
      if (seq.length >= 3) {
        const c = classifyVietnameseCombo(seq);
        if (c) candidates.push(c);
      }
    }
  }

  // Three pair sequence
  for (let r = 3; r <= 12; r++) {
    const g1 = byRank.get(r as CardRank);
    const g2 = byRank.get((r + 1) as CardRank);
    const g3 = byRank.get((r + 2) as CardRank);
    if (g1 && g1.length >= 2 && g2 && g2.length >= 2 && g3 && g3.length >= 2) {
      const c = classifyVietnameseCombo([g1[0], g1[1], g2[0], g2[1], g3[0], g3[1]]);
      if (c) candidates.push(c);
    }
  }

  const legal = candidates.filter((cand) => canBeatCombo(cand, table));
  if (legal.length === 0) return null;

  // Prefer multi-card combos when leading freely, otherwise lowest winning play
  if (!table) {
    legal.sort((a, b) => {
      if (b.length !== a.length) return b.length - a.length;
      return a.topPower - b.topPower;
    });
    // Pick a solid mid-low combo rather than burning 2/Heo on turn 1
    const nonHeo = legal.find((c) => !isSingleHeo(c) && !isPairHeo(c));
    return nonHeo ?? legal[0];
  }

  legal.sort((a, b) => a.topPower - b.topPower);
  return legal[0];
}

export function describeComboMoveDialogues(
  characterId: CharacterId,
  combo: CardCombo,
  prevTable: CardCombo | null,
  playedBy: 'player' | 'partner',
): {
  playerLine: string;
  partnerLine: string;
  mood: MoodState;
} {
  const isMinh = characterId === 'minh';
  const partnerName = isMinh ? 'Minh' : 'Mai';
  const isChop =
    prevTable !== null &&
    (isSingleHeo(prevTable) || isPairHeo(prevTable)) &&
    (combo.type === 'four_kind' || combo.type === 'three_pair_seq');

  if (playedBy === 'player') {
    if (isChop) {
      return {
        playerLine: `Chặt Heo bằng ${combo.label}! ${partnerName} đỡ nổi không nè?`,
        partnerLine: isMinh
          ? `Á!! Cậu giữ ${combo.label} chặt Heo của tớ luôn hả?! Đỉnh thật sự!`
          : `Trời ơi!! Dám tung ${combo.label} chặt Heo của Mai luôn sao?! Đau tim quá!`,
        mood: 'surprised',
      };
    }
    if (combo.type === 'straight') {
      return {
        playerLine: `Xuống dây ${combo.label} nè, tới lượt ${partnerName} đó!`,
        partnerLine: isMinh
          ? `Chà, đánh hẳn ${combo.label} luôn! Để tớ soi bài xem có sảnh to hơn không nào…`
          : `Ui cha, ra nguyên ${combo.label} dọa Mai hả? Để xem Mai chặn được không nhé!`,
        mood: 'thinking',
      };
    }
    if (isSingleHeo(combo) || isPairHeo(combo)) {
      return {
        playerLine: `Thả ${combo.label} xuống bàn giữ nhịp luôn!`,
        partnerLine: isMinh
          ? 'Ối, tung cả Heo ra sớm vậy sao? Khoan để tớ tính xem có hàng chặt không!'
          : 'Hứ, mang Heo ra đè Mai sớm thế cơ à? Coi chừng bị bắt bài đấy nha!',
        mood: 'pouting',
      };
    }
    return {
      playerLine: `Tớ đánh ${combo.label} nè!`,
      partnerLine: isMinh
        ? `Nước ${combo.label} gọn đấy! Tới lượt Minh suy nghĩ nha…`
        : `Ồ, ${combo.label} hả? Để Mai tính nước đáp trả liền nè!`,
      mood: 'pick_card',
    };
  }

  // Partner played
  if (isChop) {
    return {
      playerLine: `Ối! Bị ${partnerName} dùng ${combo.label} chặt ngược mất rồi!`,
      partnerLine: isMinh
        ? `Hehe, tớ giấu ${combo.label} nãy giờ chỉ đợi cậu thả Heo thôi đấy!`
        : `Hí hí! Mai ôm ${combo.label} rình nãy giờ rồi nhé, dính bẫy chưa!`,
      mood: 'smug',
    };
  }
  if (combo.type === 'straight') {
    return {
      playerLine: `${partnerName} kéo ${combo.label} mượt quá, để mình kiểm bài xem nào…`,
      partnerLine: isMinh
        ? `Mình kéo ${combo.label} nhé! Xem cậu có sảnh nào chặn nổi không nào?`
        : `Mai đánh ${combo.label} nè! Anh có dây cao hơn thì ra đỡ đi!`,
      mood: 'happy',
    };
  }
  return {
    playerLine: `Hmm, ${partnerName} đánh ${combo.label}… để mình chọn quân chặn!`,
    partnerLine: isMinh
      ? `Minh đặt ${combo.label} lên bàn nhé, tới lượt cậu đó!`
      : `Mai xuống ${combo.label} nè, tới lượt anh ra bài đó!`,
    mood: 'happy',
  };
}

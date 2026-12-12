import charMiko from '../assets/images/anime_char_miko_1797074679385.jpg';
import cardCooldown from '../assets/images/anime_card_cooldown_1797074681673.jpg';
import cardCurseX15 from '../assets/images/anime_card_curse_x15_1797074679895.jpg';
import cardSoulSwap from '../assets/images/anime_card_soul_swap_1797074681655.jpg';
import cheatSheetA from '../assets/images/cheat_cards_sheet_a_1797074680035.jpg';
import cheatSheetB from '../assets/images/cheat_cards_sheet_b_1797074679412.jpg';
import type { AvatarId, CheatCardId } from './diceDuelRules';

const cardEmblem =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1E1B4B"/><stop offset="1" stop-color="#0F172A"/></linearGradient></defs><rect width="120" height="160" rx="12" fill="url(#g)"/><rect x="8" y="8" width="104" height="144" rx="8" fill="none" stroke="#F59E0B" stroke-width="2" stroke-opacity="0.7"/><circle cx="60" cy="80" r="26" fill="none" stroke="#FBBF24" stroke-width="2.5"/><rect x="48" y="68" width="24" height="24" rx="5" fill="#FEF3C7" stroke="#1E1B2E" stroke-width="2"/><circle cx="60" cy="80" r="4" fill="#DC2626"/></svg>'
  );

export const ANIME_IMAGES = {
  titleKeyArt: cardCooldown,
  arenaBg: cardSoulSwap,
  charHero: charMiko,
  charRival: charMiko,
  charKitsune: charMiko,
  charMiko,
  cardEmblem,
  cardCooldown,
  cardCurseX15,
  cardSoulSwap,
  cheatSheetA,
  cheatSheetB,
} as const;

export const AVATAR_OPTIONS: ReadonlyArray<{
  id: AvatarId;
  name: string;
  role: string;
  image: string;
}> = [
  { id: 'hero', name: 'Kaito', role: 'Phong Ấn Sư', image: charMiko },
  { id: 'rival', name: 'Kurogane', role: 'Kiếm Sĩ Nguyệt Ảnh', image: charMiko },
  { id: 'kitsune', name: 'Akari', role: 'Hồ Ly Đền Thần', image: charMiko },
  { id: 'miko', name: 'Suiren', role: 'Quân Sư Băng Ngọc', image: charMiko },
];

export function getCharacterImage(_avatarId: AvatarId): string {
  return charMiko;
}

export interface CardArtworkPlacement {
  sheet: string;
  col: number;
  row: number;
  cols: number;
  rows: number;
}

/** Maps all 12 cheat cards to crisp generated anime illustrations */
export const CHEAT_CARD_ART_MAP: Record<CheatCardId, { fullImage?: string; cell?: CardArtworkPlacement }> = {
  cool_down: { fullImage: cardCooldown },
  curse_x15: { fullImage: cardCurseX15 },
  soul_swap: { fullImage: cardSoulSwap },
  true_sight: { cell: { sheet: cheatSheetA, col: 0, row: 1, cols: 3, rows: 2 } },
  heal_talisman: { cell: { sheet: cheatSheetA, col: 1, row: 1, cols: 3, rows: 2 } },
  pump_opponent: { cell: { sheet: cheatSheetA, col: 2, row: 1, cols: 3, rows: 2 } },
  mirror_shield: { cell: { sheet: cheatSheetB, col: 0, row: 0, cols: 3, rows: 2 } },
  steal_card: { cell: { sheet: cheatSheetB, col: 1, row: 0, cols: 3, rows: 2 } },
  loaded_high: { cell: { sheet: cheatSheetB, col: 2, row: 0, cols: 3, rows: 2 } },
  calm_low: { cell: { sheet: cheatSheetB, col: 0, row: 1, cols: 3, rows: 2 } },
  force_roll: { cell: { sheet: cheatSheetB, col: 1, row: 1, cols: 3, rows: 2 } },
  freeze_turn: { cell: { sheet: cheatSheetB, col: 2, row: 1, cols: 3, rows: 2 } },
};

const croppedCellCache = new Map<string, string>();
const inflightSheetLoads = new Map<string, Promise<HTMLImageElement>>();

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  const existing = inflightSheetLoads.get(src);
  if (existing) return existing;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
  inflightSheetLoads.set(src, promise);
  return promise;
}

/**
 * Slices a 3x2 sheet cell into a crisp standalone data URL (stripping outer dark border)
 * so every cheat card renders a full-bleed anime illustration with zero border artifacts.
 */
export async function resolveCardArtUrl(cardId: CheatCardId): Promise<string> {
  const entry = CHEAT_CARD_ART_MAP[cardId];
  if (entry.fullImage) return entry.fullImage;
  if (!entry.cell) return cardEmblem;

  const cacheKey = `${cardId}`;
  const cached = croppedCellCache.get(cacheKey);
  if (cached) return cached;

  try {
    const img = await loadHtmlImage(entry.cell.sheet);
    const cellW = img.naturalWidth / entry.cell.cols;
    const cellH = img.naturalHeight / entry.cell.rows;
    const padX = Math.round(cellW * 0.045);
    const padY = Math.round(cellH * 0.055);
    const sx = Math.round(entry.cell.col * cellW) + padX;
    const sy = Math.round(entry.cell.row * cellH) + padY;
    const sw = Math.max(16, Math.round(cellW - padX * 2));
    const sh = Math.max(16, Math.round(cellH - padY * 2));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      croppedCellCache.set(cacheKey, dataUrl);
      return dataUrl;
    }
  } catch {
    // Fallback below
  }
  return cardEmblem;
}

import type { RoleId } from './werewolfTypes';

export const GENERATED_IMAGE_PATHS = {
  menuBackdrop: '/src/assets/images/menu_village_backdrop_1796920980699.jpg',
  ingameBoard: '/src/assets/images/ingame_campfire_bg_1796920981703.jpg',
  roleCardsSheet: '/src/assets/images/role_cards_sheet_1796920980893.jpg',
  portraitsA: '/src/assets/images/player_portraits_a_1796920981821.jpg',
  portraitsB: '/src/assets/images/player_portraits_b_1796920982735.jpg',
  phaseCardbackSheet: '/src/assets/images/phase_cardback_sheet_1796920982774.jpg',
} as const;

export interface SlicedGameAssets {
  menuBackdrop: string;
  ingameBoard: string;
  roleArt: Record<RoleId, string>;
  portraits: string[]; // 12 individual portrait data URLs
  cardBack: string;
  nightMoonBanner: string;
  dayDawnBanner: string;
  voteScalesBanner: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không thể tải tài nguyên ảnh: ${src}`));
    img.src = src;
  });
}

function sliceGridImage(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  insetRatio = 0.032,
): string[] {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const cellW = natW / cols;
  const cellH = natH / rows;
  const padX = Math.round(cellW * insetRatio);
  const padY = Math.round(cellH * insetRatio);
  const drawW = Math.max(16, Math.round(cellW - padX * 2));
  const drawH = Math.max(16, Math.round(cellH - padY * 2));

  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sx = Math.round(c * cellW + padX);
      const sy = Math.round(r * cellH + padY);
      const canvas = document.createElement('canvas');
      canvas.width = drawW;
      canvas.height = drawH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, sx, sy, drawW, drawH, 0, 0, drawW, drawH);
      }
      out.push(canvas.toDataURL('image/jpeg', 0.92));
    }
  }
  return out;
}

let cachedAssetsPromise: Promise<SlicedGameAssets> | null = null;

export function loadSlicedGameAssets(): Promise<SlicedGameAssets> {
  if (cachedAssetsPromise) return cachedAssetsPromise;

  cachedAssetsPromise = (async () => {
    const [rolesImg, portraitsAImg, portraitsBImg, phasesImg] = await Promise.all([
      loadImage(GENERATED_IMAGE_PATHS.roleCardsSheet),
      loadImage(GENERATED_IMAGE_PATHS.portraitsA),
      loadImage(GENERATED_IMAGE_PATHS.portraitsB),
      loadImage(GENERATED_IMAGE_PATHS.phaseCardbackSheet),
    ]);

    const roleSlices = sliceGridImage(rolesImg, 3, 2, 0.034);
    const portraitsA = sliceGridImage(portraitsAImg, 3, 2, 0.036);
    const portraitsB = sliceGridImage(portraitsBImg, 3, 2, 0.036);
    const phaseSlices = sliceGridImage(phasesImg, 2, 2, 0.035);

    return {
      menuBackdrop: GENERATED_IMAGE_PATHS.menuBackdrop,
      ingameBoard: GENERATED_IMAGE_PATHS.ingameBoard,
      roleArt: {
        WEREWOLF: roleSlices[0] ?? '',
        SEER: roleSlices[1] ?? '',
        GUARD: roleSlices[2] ?? '',
        WITCH: roleSlices[3] ?? '',
        HUNTER: roleSlices[4] ?? '',
        VILLAGER: roleSlices[5] ?? '',
      },
      portraits: [...portraitsA, ...portraitsB],
      cardBack: phaseSlices[0] ?? '',
      nightMoonBanner: phaseSlices[1] ?? '',
      dayDawnBanner: phaseSlices[2] ?? '',
      voteScalesBanner: phaseSlices[3] ?? '',
    };
  })().catch((err) => {
    cachedAssetsPromise = null;
    throw err;
  });

  return cachedAssetsPromise;
}

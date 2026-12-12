import type {
  CardArtKey,
  CharacterId,
  CropRect,
  FrameKey,
  SheetLayout,
  SlicedSpriteLibrary,
} from './types';

export const DEFAULT_SHEET_PATHS = {
  sheet1: '/assets/aistudio/1796912189272_640cdac2.png',
  sheet2: '/assets/aistudio/1796912158583_6eafb7fd.png',
  sheet3: '/assets/aistudio/1796912196586_9670b22a.png',
  sheet4: '/assets/aistudio/1796911918342_e08ff018.png',
  minhSheet: '/assets/aistudio/image_aa333174.png',
  maiExtra: '/assets/generated/mai_extra.jpg',
  minhExtra: '/assets/generated/minh_extra.jpg',
  maiCity: '/assets/generated/mai_city.jpg',
  minhCity: '/assets/generated/minh_city.jpg',
  cafeWork: '/assets/generated/cafe_work.jpg',
  homeRoom: '/assets/generated/home_room.jpg',
  workMorning: '/assets/generated/work_morning.jpg',
  cardsArt: '/assets/generated/cards_art.jpg',
} as const;

export const SHEET1_FRAME_ORDER: FrameKey[] = [
  'blink',
  'gentle_smile',
  'head_tilt',
  'pick_card',
  'pouting',
  'smug',
];

export const SHEET2_FRAME_ORDER: FrameKey[] = [
  'normal',
  'happy',
  'thinking',
  'shy',
  'surprised',
  'angry',
];

export const SHEET3_FRAME_ORDER: FrameKey[] = [
  'sway',
  'look_coffee',
  'peek_cards',
  'lean_forward',
  'beaming',
  'sleepy',
];

export const MAI_EXTRA_ORDER: FrameKey[] = [
  'drink_coffee',
  'giggle',
  'chin_gaze',
  'reach_hand',
  'wink_peace',
  'gasp_cards',
];

export const MINH_EXTRA_ORDER: FrameKey[] = [
  'blink',
  'look_coffee',
  'pick_card',
  'pouting',
  'beaming',
  'smug',
];

export const SHEET4_FRAME_ORDER: FrameKey[] = [
  'normal',
  'surprised',
  'angry',
  'shy',
];

export const FRAME_LABELS_VI: Record<FrameKey, string> = {
  blink: 'Chớp mắt',
  gentle_smile: 'Cười nhẹ',
  head_tilt: 'Nghiêng đầu',
  pick_card: 'Nhấc bài',
  pouting: 'Hờn dỗi',
  smug: 'Đắc thắng',
  normal: 'Bình thường',
  happy: 'Vui vẻ',
  thinking: 'Suy tư',
  shy: 'Ngại ngùng',
  surprised: 'Ngạc nhiên',
  angry: 'Tức giận',
  sway: 'Đưa đưa',
  look_coffee: 'Nhìn ly cà phê',
  peek_cards: 'Nhìn bài bạn',
  lean_forward: 'Nhướn người',
  beaming: 'Cười tít mắt',
  sleepy: 'Buồn ngủ',
  drink_coffee: 'Uống cà phê',
  giggle: 'Cười khúc khích',
  chin_gaze: 'Nhìn âu yếm',
  reach_hand: 'Chạm tay dịu dàng',
  wink_peace: 'Nháy mắt tinh nghịch',
  gasp_cards: 'Giật mình giữ bài',
};

/**
 * Pure coordinate math for slicing 2x3, 2x2, or 1x1 sprite sheets.
 * Calibrated for 864x1152, 768x1024, and 896x1200 (3:4) sprite sheets.
 */
export function computeGridCrops(
  width: number,
  height: number,
  layout: SheetLayout,
): CropRect[] {
  if (layout === '1x1') {
    return [{ x: 0, y: 0, w: width, h: height }];
  }

  if (layout === '2x2') {
    const halfW = width / 2;
    const halfH = height / 2;
    const padX = Math.round(width * 0.008);
    const topPlaque = Math.round(halfH * 0.115);
    const botPlaque = Math.round(halfH * 0.105);
    const centerGapX = Math.round(width * 0.008);
    const centerGapY = Math.round(height * 0.006);

    const cellW = Math.floor(halfW - padX - centerGapX);
    const cellH = Math.floor(halfH - topPlaque - botPlaque - centerGapY);

    return [
      { x: padX, y: topPlaque, w: cellW, h: cellH },
      { x: Math.round(halfW + centerGapX), y: topPlaque, w: cellW, h: cellH },
      { x: padX, y: Math.round(halfH + centerGapY + topPlaque * 0.9), w: cellW, h: cellH },
      {
        x: Math.round(halfW + centerGapX),
        y: Math.round(halfH + centerGapY + topPlaque * 0.9),
        w: cellW,
        h: cellH,
      },
    ];
  }

  const colStarts = [28 / 864, 307 / 864, 586 / 864];
  const rowStarts = [122 / 1152, 640 / 1152];
  const cellW = Math.round((249 / 864) * width);
  const cellH = Math.round((438 / 1152) * height);

  const rects: CropRect[] = [];
  for (const ry of rowStarts) {
    for (const rx of colStarts) {
      rects.push({
        x: Math.round(rx * width),
        y: Math.round(ry * height),
        w: cellW,
        h: cellH,
      });
    }
  }
  return rects;
}

/**
 * Pure coordinate math for slicing the 3-row x 2-col 6:00 AM café work animation sheet.
 */
export function computeWorkMorningCrops(width: number, height: number): CropRect[] {
  const colStarts = [0.029, 0.515];
  const rowStarts = [0.112, 0.405, 0.698];
  const cellW = Math.round(0.455 * width);
  const cellH = Math.round(0.262 * height);
  const rects: CropRect[] = [];
  for (const ry of rowStarts) {
    for (const rx of colStarts) {
      rects.push({
        x: Math.round(rx * width),
        y: Math.round(ry * height),
        w: cellW,
        h: cellH,
      });
    }
  }
  return rects;
}

/**
 * Pure coordinate math for slicing the 3x3 vintage Pixel Art playing card emblems sheet.
 */
export function computeCardsArtCrops(
  width: number,
  height: number,
): Record<CardArtKey, CropRect> {
  const cw = width / 3;
  const ch = height / 3;
  const padX = Math.round(cw * 0.055);
  const padY = Math.round(ch * 0.038);
  const cell = (row: number, col: number): CropRect => ({
    x: Math.round(col * cw) + padX,
    y: Math.round(row * ch) + padY,
    w: Math.round(cw - padX * 2),
    h: Math.round(ch - padY * 2),
  });
  return {
    Q_H: cell(0, 0),
    J_D: cell(0, 1),
    K_C: cell(0, 2),
    A_S: cell(1, 0),
    HEO_2: cell(2, 1),
    BACK: cell(2, 2),
  };
}

export function detectSheetLayout(
  width: number,
  height: number,
  rgba?: Uint8ClampedArray,
): SheetLayout {
  if (!rgba || rgba.length < width * height * 4) {
    const ratio = width / Math.max(1, height);
    if (Math.abs(ratio - 0.75) < 0.08 && width >= 600) {
      return '2x3';
    }
    return '1x1';
  }

  const isDarkPixel = (x: number, y: number): boolean => {
    const idx = (y * width + x) * 4;
    return rgba[idx] < 78 && rgba[idx + 1] < 58 && rgba[idx + 2] < 48;
  };

  const sampleYs = [0.25, 0.32, 0.4, 0.65, 0.72, 0.8].map((f) => Math.floor(f * height));
  const checkBandDark = (xFrac: number): boolean => {
    const cx = Math.floor(xFrac * width);
    let hits = 0;
    for (const sy of sampleYs) {
      for (let dx = -4; dx <= 4; dx++) {
        if (isDarkPixel(Math.max(0, Math.min(width - 1, cx + dx)), sy)) {
          hits++;
          break;
        }
      }
    }
    return hits >= 5;
  };

  const hasOneThirdGutter = checkBandDark(292 / 864);
  const hasTwoThirdGutter = checkBandDark(570 / 864);
  if (hasOneThirdGutter && hasTwoThirdGutter) {
    return '2x3';
  }

  const hasHalfXGutter = checkBandDark(0.5);
  let horizHits = 0;
  const hy = Math.floor(0.5 * height);
  for (let xf = 0.2; xf <= 0.8; xf += 0.1) {
    const sx = Math.floor(xf * width);
    for (let dy = -4; dy <= 4; dy++) {
      if (isDarkPixel(sx, Math.max(0, Math.min(height - 1, hy + dy)))) {
        horizHits++;
        break;
      }
    }
  }
  if (hasHalfXGutter && horizHits >= 5) {
    return '2x2';
  }

  return '1x1';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không tải được ảnh: ${src}`));
    img.src = src;
  });
}

function cropToCanvas(img: HTMLImageElement, rect: CropRect): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = rect.w;
  canvas.height = rect.h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
  }
  return canvas;
}

function fullImageToCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, 0);
  }
  return canvas;
}

function imageToDataUrl(img: HTMLImageElement): string {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext('2d');
  if (ctx) ctx.drawImage(img, 0, 0);
  return c.toDataURL('image/png');
}

function buildCardArtUrls(cardsImg: HTMLImageElement): Partial<Record<CardArtKey, string>> {
  const crops = computeCardsArtCrops(cardsImg.naturalWidth, cardsImg.naturalHeight);
  const out: Partial<Record<CardArtKey, string>> = {};
  (Object.keys(crops) as CardArtKey[]).forEach((key) => {
    try {
      out[key] = cropToCanvas(cardsImg, crops[key]).toDataURL('image/png');
    } catch {
      // Ignore taint
    }
  });
  return out;
}

function sliceWorkMorningFrames(workMorningImg: HTMLImageElement): HTMLCanvasElement[] {
  const rects = computeWorkMorningCrops(
    workMorningImg.naturalWidth,
    workMorningImg.naturalHeight,
  );
  return rects.map((r) => cropToCanvas(workMorningImg, r));
}

export async function loadCharacterSpriteLibrary(
  characterId: CharacterId,
): Promise<SlicedSpriteLibrary> {
  if (characterId === 'minh') {
    const [minhImg, minhExtraImg, img4, cityImg, workImg, workMorningImg, homeImg, cardsImg] =
      await Promise.all([
        loadImage(DEFAULT_SHEET_PATHS.minhSheet),
        loadImage(DEFAULT_SHEET_PATHS.minhExtra),
        loadImage(DEFAULT_SHEET_PATHS.sheet4),
        loadImage(DEFAULT_SHEET_PATHS.minhCity),
        loadImage(DEFAULT_SHEET_PATHS.cafeWork),
        loadImage(DEFAULT_SHEET_PATHS.workMorning),
        loadImage(DEFAULT_SHEET_PATHS.homeRoom),
        loadImage(DEFAULT_SHEET_PATHS.cardsArt),
      ]);

    const frames: Partial<Record<FrameKey, HTMLCanvasElement>> = {};
    const rects = computeGridCrops(minhImg.naturalWidth, minhImg.naturalHeight, '2x3');
    SHEET2_FRAME_ORDER.forEach((key, idx) => {
      frames[key] = cropToCanvas(minhImg, rects[idx]);
    });

    const extraRects = computeGridCrops(
      minhExtraImg.naturalWidth,
      minhExtraImg.naturalHeight,
      '2x3',
    );
    MINH_EXTRA_ORDER.forEach((key, idx) => {
      frames[key] = cropToCanvas(minhExtraImg, extraRects[idx]);
    });

    const wideBackdrop = cropToCanvas(img4, {
      x: 0,
      y: 64,
      w: 426,
      h: 446,
    });

    const sourceDataUrls: Record<string, string> = {};
    try {
      sourceDataUrls.minhSheet = imageToDataUrl(minhImg);
      sourceDataUrls.minhExtra = imageToDataUrl(minhExtraImg);
      sourceDataUrls.sheet4 = imageToDataUrl(img4);
    } catch {
      // Ignore taint
    }

    return {
      characterId: 'minh',
      frames,
      wideBackdrop,
      cityBackdrop: fullImageToCanvas(cityImg),
      workBackdrop: fullImageToCanvas(workImg),
      workMorningFrames: sliceWorkMorningFrames(workMorningImg),
      homeBackdrop: fullImageToCanvas(homeImg),
      cardArtUrls: buildCardArtUrls(cardsImg),
      wideWidth: 426,
      wideHeight: 446,
      isCustomMode: false,
      sourceDataUrls,
    };
  }

  const [img1, img2, img3, maiExtraImg, img4, cityImg, workImg, workMorningImg, homeImg, cardsImg] =
    await Promise.all([
      loadImage(DEFAULT_SHEET_PATHS.sheet1),
      loadImage(DEFAULT_SHEET_PATHS.sheet2),
      loadImage(DEFAULT_SHEET_PATHS.sheet3),
      loadImage(DEFAULT_SHEET_PATHS.maiExtra),
      loadImage(DEFAULT_SHEET_PATHS.sheet4),
      loadImage(DEFAULT_SHEET_PATHS.maiCity),
      loadImage(DEFAULT_SHEET_PATHS.cafeWork),
      loadImage(DEFAULT_SHEET_PATHS.workMorning),
      loadImage(DEFAULT_SHEET_PATHS.homeRoom),
      loadImage(DEFAULT_SHEET_PATHS.cardsArt),
    ]);

  const frames: Partial<Record<FrameKey, HTMLCanvasElement>> = {};

  const rects1 = computeGridCrops(img1.naturalWidth, img1.naturalHeight, '2x3');
  SHEET1_FRAME_ORDER.forEach((key, idx) => {
    frames[key] = cropToCanvas(img1, rects1[idx]);
  });

  const rects2 = computeGridCrops(img2.naturalWidth, img2.naturalHeight, '2x3');
  SHEET2_FRAME_ORDER.forEach((key, idx) => {
    frames[key] = cropToCanvas(img2, rects2[idx]);
  });

  const rects3 = computeGridCrops(img3.naturalWidth, img3.naturalHeight, '2x3');
  SHEET3_FRAME_ORDER.forEach((key, idx) => {
    frames[key] = cropToCanvas(img3, rects3[idx]);
  });

  const extraRects = computeGridCrops(
    maiExtraImg.naturalWidth,
    maiExtraImg.naturalHeight,
    '2x3',
  );
  MAI_EXTRA_ORDER.forEach((key, idx) => {
    frames[key] = cropToCanvas(maiExtraImg, extraRects[idx]);
  });

  const wideBackdrop = cropToCanvas(img4, {
    x: 0,
    y: 64,
    w: 426,
    h: 446,
  });

  const sourceDataUrls: Record<string, string> = {};
  try {
    sourceDataUrls.sheet1 = imageToDataUrl(img1);
    sourceDataUrls.sheet2 = imageToDataUrl(img2);
    sourceDataUrls.sheet3 = imageToDataUrl(img3);
    sourceDataUrls.maiExtra = imageToDataUrl(maiExtraImg);
    sourceDataUrls.sheet4 = imageToDataUrl(img4);
  } catch {
    // Ignore taint
  }

  return {
    characterId: 'mai',
    frames,
    wideBackdrop,
    cityBackdrop: fullImageToCanvas(cityImg),
    workBackdrop: fullImageToCanvas(workImg),
    workMorningFrames: sliceWorkMorningFrames(workMorningImg),
    homeBackdrop: fullImageToCanvas(homeImg),
    cardArtUrls: buildCardArtUrls(cardsImg),
    wideWidth: 426,
    wideHeight: 446,
    isCustomMode: false,
    sourceDataUrls,
  };
}

export async function sliceCustomUploadedFiles(
  files: File[],
  characterId: CharacterId,
  forcedLayout?: SheetLayout | 'auto',
): Promise<{
  library: SlicedSpriteLibrary;
  previewFrames: Array<{ key: FrameKey; label: string; canvas: HTMLCanvasElement }>;
}> {
  const frames: Partial<Record<FrameKey, HTMLCanvasElement>> = {};
  const previewFrames: Array<{ key: FrameKey; label: string; canvas: HTMLCanvasElement }> = [];
  const sourceDataUrls: Record<string, string> = {};

  const defaultOrders: FrameKey[][] = [
    SHEET2_FRAME_ORDER,
    SHEET1_FRAME_ORDER,
    SHEET3_FRAME_ORDER,
    MAI_EXTRA_ORDER,
  ];
  const allFallbackKeys: FrameKey[] = [
    ...SHEET2_FRAME_ORDER,
    ...SHEET1_FRAME_ORDER,
    ...SHEET3_FRAME_ORDER,
    ...MAI_EXTRA_ORDER,
  ];

  let nextFallbackIdx = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Không đọc được tệp ảnh'));
      reader.readAsDataURL(file);
    });
    const img = await loadImage(dataUrl);
    sourceDataUrls[`custom_${i}`] = dataUrl;

    let layout: SheetLayout = '1x1';
    if (!forcedLayout || forcedLayout === 'auto') {
      const probe = document.createElement('canvas');
      probe.width = img.naturalWidth;
      probe.height = img.naturalHeight;
      const pctx = probe.getContext('2d');
      if (pctx) {
        pctx.drawImage(img, 0, 0);
        const rgba = pctx.getImageData(0, 0, probe.width, probe.height).data;
        layout = detectSheetLayout(probe.width, probe.height, rgba);
      } else {
        layout = detectSheetLayout(img.naturalWidth, img.naturalHeight);
      }
    } else {
      layout = forcedLayout;
    }

    const crops = computeGridCrops(img.naturalWidth, img.naturalHeight, layout);
    const order =
      layout === '2x3'
        ? defaultOrders[i % defaultOrders.length]
        : layout === '2x2'
          ? SHEET4_FRAME_ORDER
          : [allFallbackKeys[nextFallbackIdx % allFallbackKeys.length]];

    crops.forEach((rect, cIdx) => {
      const key =
        order[cIdx] ?? allFallbackKeys[(nextFallbackIdx++) % allFallbackKeys.length];
      const sliced = cropToCanvas(img, rect);
      frames[key] = sliced;
      previewFrames.push({
        key,
        label: FRAME_LABELS_VI[key],
        canvas: sliced,
      });
    });
  }

  const firstAvailable = previewFrames[0]?.canvas;
  if (!frames.normal && firstAvailable) {
    frames.normal = firstAvailable;
  }

  const [cityImg, workImg, workMorningImg, homeImg, cardsImg] = await Promise.all([
    loadImage(characterId === 'minh' ? DEFAULT_SHEET_PATHS.minhCity : DEFAULT_SHEET_PATHS.maiCity),
    loadImage(DEFAULT_SHEET_PATHS.cafeWork),
    loadImage(DEFAULT_SHEET_PATHS.workMorning),
    loadImage(DEFAULT_SHEET_PATHS.homeRoom),
    loadImage(DEFAULT_SHEET_PATHS.cardsArt),
  ]);

  return {
    library: {
      characterId,
      frames,
      wideBackdrop: null,
      cityBackdrop: fullImageToCanvas(cityImg),
      workBackdrop: fullImageToCanvas(workImg),
      workMorningFrames: sliceWorkMorningFrames(workMorningImg),
      homeBackdrop: fullImageToCanvas(homeImg),
      cardArtUrls: buildCardArtUrls(cardsImg),
      wideWidth: 0,
      wideHeight: 0,
      isCustomMode: true,
      sourceDataUrls,
    },
    previewFrames,
  };
}

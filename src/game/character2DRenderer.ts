import type { AvatarId } from './diceDuelRules';

export type CharacterMood =
  | 'idle'
  | 'rolling'
  | 'smug'
  | 'nervous'
  | 'panic'
  | 'shocked'
  | 'stopped'
  | 'eliminated';

export interface DrawCharacter2DOptions {
  avatarId: AvatarId;
  x: number;
  y: number;
  radius: number; // Base head radius (~28-46px)
  lookX: number; // -1 (left) to +1 (right)
  lookY: number; // -1 (up) to +1 (down)
  mood: CharacterMood;
  blink?: number; // 0 = open, 1 = closed
  isCurrentTurn?: boolean;
  handWave?: number; // 0..1 animation phase for tossing die / waving
  elapsed?: number;
}

interface CharacterPalette {
  skin: string;
  skinShadow: string;
  hair: string;
  hairHighlight: string;
  outfit: string;
  outfitAccent: string;
  eyeColor: string;
  blush: string;
}

export const CHARACTER_2D_PALETTES: Record<AvatarId, CharacterPalette> = {
  hero: {
    skin: '#FFE4D0',
    skinShadow: '#F2C0A4',
    hair: '#1E3A5F',
    hairHighlight: '#3B82F6',
    outfit: '#1E293B',
    outfitAccent: '#E11D48',
    eyeColor: '#2563EB',
    blush: '#FDA4AF',
  },
  rival: {
    skin: '#FDE8DA',
    skinShadow: '#EBC8B4',
    hair: '#CBD5E1',
    hairHighlight: '#F8FAFC',
    outfit: '#312E81',
    outfitAccent: '#F59E0B',
    eyeColor: '#9333EA',
    blush: '#FDBA74',
  },
  kitsune: {
    skin: '#FFE7D6',
    skinShadow: '#F3C5AC',
    hair: '#F8FAFC',
    hairHighlight: '#FFFFFF',
    outfit: '#DC2626',
    outfitAccent: '#FBBF24',
    eyeColor: '#EA580C',
    blush: '#FB7185',
  },
  miko: {
    skin: '#FFE6DA',
    skinShadow: '#F0C4B2',
    hair: '#0F766E',
    hairHighlight: '#2DD4BF',
    outfit: '#F8FAFC',
    outfitAccent: '#0D9488',
    eyeColor: '#0D9488',
    blush: '#FDA4AF',
  },
};

const INK = '#181424';

export function drawCharacter2D(
  ctx: CanvasRenderingContext2D,
  opts: DrawCharacter2DOptions
): void {
  const {
    avatarId,
    x,
    y,
    radius: r,
    lookX,
    lookY,
    mood,
    blink = 0,
    isCurrentTurn = false,
    handWave = 0,
    elapsed = 0,
  } = opts;

  const pal = CHARACTER_2D_PALETTES[avatarId] ?? CHARACTER_2D_PALETTES.hero;
  const clampedLookX = Math.max(-1, Math.min(1, lookX));
  const clampedLookY = Math.max(-1, Math.min(1, lookY));
  const faceShiftX = clampedLookX * r * 0.16;
  const faceShiftY = clampedLookY * r * 0.08;
  const isDead = mood === 'eliminated';

  ctx.save();
  ctx.translate(x, y);

  if (isDead) {
    ctx.globalAlpha = 0.72;
    ctx.translate(0, r * 0.12);
    ctx.rotate(clampedLookX * 0.08);
  }

  // Soft 2D shadow / active turn cushion under character
  ctx.beginPath();
  ctx.ellipse(0, r * 1.18, r * 1.15, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = isCurrentTurn ? 'rgba(251, 191, 36, 0.34)' : 'rgba(15, 23, 42, 0.28)';
  ctx.fill();

  // Back hair layer (behind head/shoulders)
  drawBackHair(ctx, avatarId, pal, r, faceShiftX);

  // Shoulders / 2D torso resting behind table edge
  ctx.beginPath();
  ctx.moveTo(-r * 0.92, r * 1.18);
  ctx.quadraticCurveTo(-r * 0.88, r * 0.52, -r * 0.36, r * 0.45);
  ctx.lineTo(r * 0.36, r * 0.45);
  ctx.quadraticCurveTo(r * 0.88, r * 0.52, r * 0.92, r * 1.18);
  ctx.closePath();
  ctx.fillStyle = pal.outfit;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Scarf / Collar accent
  ctx.beginPath();
  ctx.moveTo(-r * 0.38, r * 0.48);
  ctx.quadraticCurveTo(0, r * 0.9, r * 0.38, r * 0.48);
  ctx.quadraticCurveTo(0, r * 0.65, -r * 0.38, r * 0.48);
  ctx.fillStyle = pal.outfitAccent;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Neck shadow
  ctx.beginPath();
  ctx.roundRect(-r * 0.16, r * 0.28, r * 0.32, r * 0.26, r * 0.08);
  ctx.fillStyle = pal.skinShadow;
  ctx.fill();
  ctx.stroke();

  // Cute ears (human or fox ears for Kitsune)
  if (avatarId === 'kitsune') {
    drawFoxEars(ctx, pal, r, faceShiftX);
  } else {
    // Side ear hints
    for (const side of [-1, 1]) {
      const earScale = side === 1 ? 1 - clampedLookX * 0.3 : 1 + clampedLookX * 0.3;
      if (earScale < 0.35) continue;
      ctx.beginPath();
      ctx.ellipse(side * r * 0.88 - faceShiftX * 0.25, -r * 0.02, r * 0.14 * earScale, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.skin;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  // Head base (crisp rounded 2D shape)
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.14, r * 0.9, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.skin;
  ctx.fill();
  ctx.lineWidth = Math.max(2.2, r * 0.085);
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Subtle cel-shaded cheek contour opposite gaze
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.14, r * 0.87, r * 0.79, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(-clampedLookX * r * 0.65, -r * 0.04, r * 0.48, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226, 150, 120, 0.22)';
  ctx.fill();
  ctx.restore();

  // Cute rosy cheeks
  ctx.save();
  ctx.globalAlpha = mood === 'panic' || mood === 'nervous' ? 0.65 : 0.42;
  ctx.fillStyle = pal.blush;
  ctx.beginPath();
  ctx.ellipse(faceShiftX - r * 0.42, faceShiftY + r * 0.08, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
  ctx.ellipse(faceShiftX + r * 0.42, faceShiftY + r * 0.08, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Expressive Eyes & Gaze Tracking (looking directly at opponent/die!)
  drawEyes2D(ctx, pal, r, faceShiftX, faceShiftY, clampedLookX, clampedLookY, mood, blink);

  // Expressive Mouth & Eyebrows
  drawMouthAndBrows2D(ctx, r, faceShiftX, faceShiftY, clampedLookX, mood);

  // Front hair bangs + unique accessories (Kurogane fox mask, Hero headband, Miko hairpin, Kitsune ribbons)
  drawFrontHairAndProps(ctx, avatarId, pal, r, faceShiftX, faceShiftY);

  // Sweat drops / Panic marks / Smug sparkles
  drawMoodEmotes2D(ctx, r, mood, elapsed);

  // Two cute 2D hands resting on the table rim (or waving forward when rolling!)
  const leftHandY = r * 0.94 - (handWave > 0 ? Math.sin(handWave * Math.PI) * r * 0.35 : 0);
  const rightHandY = r * 0.94 - (handWave > 0 ? Math.sin(handWave * Math.PI) * r * 0.45 : 0);
  for (const [hx, hy] of [
    [-r * 0.52 + clampedLookX * r * 0.1, leftHandY],
    [r * 0.52 + clampedLookX * r * 0.1, rightHandY],
  ]) {
    ctx.beginPath();
    ctx.arc(hx, hy, r * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = pal.skin;
    ctx.fill();
    ctx.lineWidth = Math.max(1.8, r * 0.07);
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  ctx.restore();
}

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  avatarId: AvatarId,
  pal: CharacterPalette,
  r: number,
  shiftX: number
): void {
  ctx.save();
  ctx.fillStyle = pal.hair;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.08);

  if (avatarId === 'kitsune' || avatarId === 'miko') {
    // Long playful side/back twin locks
    ctx.beginPath();
    ctx.roundRect(-r * 1.04 - shiftX * 0.15, -r * 0.55, r * 2.08, r * 1.45, r * 0.48);
    ctx.fill();
    ctx.stroke();
  } else {
    // Spiky / tousled back silhouette
    ctx.beginPath();
    ctx.arc(-shiftX * 0.1, -r * 0.24, r * 0.98, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(r * 0.98, r * 0.35);
    ctx.lineTo(-r * 0.98, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawFoxEars(
  ctx: CanvasRenderingContext2D,
  pal: CharacterPalette,
  r: number,
  shiftX: number
): void {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * r * 0.62 - shiftX * 0.18, -r * 0.78);
    ctx.rotate(side * 0.35);
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, r * 0.15);
    ctx.lineTo(0, -r * 0.45);
    ctx.lineTo(r * 0.24, r * 0.15);
    ctx.closePath();
    ctx.fillStyle = pal.hair;
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.075);
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Inner pink/red ear
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, r * 0.1);
    ctx.lineTo(0, -r * 0.28);
    ctx.lineTo(r * 0.12, r * 0.1);
    ctx.closePath();
    ctx.fillStyle = pal.outfitAccent;
    ctx.fill();
    ctx.restore();
  }
}

function drawEyes2D(
  ctx: CanvasRenderingContext2D,
  pal: CharacterPalette,
  r: number,
  shiftX: number,
  shiftY: number,
  lookX: number,
  lookY: number,
  mood: CharacterMood,
  blink: number
): void {
  const eyeY = shiftY - r * 0.08;
  const eyeSpacing = r * 0.36;
  const leftScale = 1 + lookX * 0.08;
  const rightScale = 1 - lookX * 0.08;

  const drawSingleEye = (cx: number, scaleW: number, side: -1 | 1) => {
    ctx.save();
    ctx.translate(cx, eyeY);

    if (mood === 'eliminated') {
      // Dizzy X_X eye
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.lineCap = 'round';
      const s = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(-s, -s);
      ctx.lineTo(s, s);
      ctx.moveTo(s, -s);
      ctx.lineTo(-s, s);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (mood === 'smug' || mood === 'stopped' || blink > 0.7) {
      // Happy / smug curved ^ ^ eye
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(2.2, r * 0.08);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'smug' && side === 1) {
        ctx.arc(0, r * 0.03, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
      } else {
        ctx.arc(0, r * 0.04, r * 0.15, Math.PI * 1.15, Math.PI * 1.85);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    const eyeW = r * 0.18 * scaleW;
    const eyeH = (mood === 'shocked' || mood === 'panic' ? r * 0.25 : r * 0.22) * (1 - blink * 0.8);

    // Sclera (white of eye)
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeW, Math.max(2, eyeH), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = Math.max(1.8, r * 0.065);
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Pupil + Iris tracking toward opponent/die!
    if (eyeH > r * 0.06) {
      const pupilRadius = mood === 'shocked' || mood === 'panic' ? r * 0.075 : r * 0.115;
      const px = lookX * eyeW * 0.42;
      const py = lookY * eyeH * 0.35;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(1, eyeW - 1), Math.max(1, eyeH - 1), 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.beginPath();
      ctx.arc(px, py, pupilRadius, 0, Math.PI * 2);
      ctx.fillStyle = pal.eyeColor;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, pupilRadius * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();

      // Bright 2D eye catchlight
      ctx.beginPath();
      ctx.arc(px - pupilRadius * 0.36, py - pupilRadius * 0.36, pupilRadius * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
    }

    // Thick top lash line
    ctx.beginPath();
    ctx.ellipse(0, -eyeH * 0.08, eyeW * 1.05, Math.max(2, eyeH * 0.92), 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.lineWidth = Math.max(2.4, r * 0.09);
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.restore();
  };

  drawSingleEye(shiftX - eyeSpacing, leftScale, -1);
  drawSingleEye(shiftX + eyeSpacing, rightScale, 1);
}

function drawMouthAndBrows2D(
  ctx: CanvasRenderingContext2D,
  r: number,
  shiftX: number,
  shiftY: number,
  lookX: number,
  mood: CharacterMood
): void {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.8, r * 0.065);

  // Eyebrows
  const browY = shiftY - r * 0.35;
  for (const side of [-1, 1]) {
    const bx = shiftX + side * r * 0.35;
    ctx.beginPath();
    if (mood === 'panic' || mood === 'nervous') {
      ctx.moveTo(bx - r * 0.13, browY - side * r * 0.05);
      ctx.lineTo(bx + r * 0.13, browY + side * r * 0.05);
    } else if (mood === 'smug' || mood === 'rolling') {
      ctx.moveTo(bx - r * 0.13, browY + side * r * 0.04);
      ctx.lineTo(bx + r * 0.13, browY - side * r * 0.05);
    } else {
      ctx.moveTo(bx - r * 0.12, browY);
      ctx.quadraticCurveTo(bx, browY - r * 0.04, bx + r * 0.12, browY);
    }
    ctx.stroke();
  }

  // Tiny cute 2D nose dot shifted with face
  ctx.beginPath();
  ctx.arc(shiftX + lookX * r * 0.04, shiftY + r * 0.05, r * 0.025, 0, Math.PI * 2);
  ctx.fillStyle = '#D98A6C';
  ctx.fill();

  // Mouth
  const my = shiftY + r * 0.25;
  ctx.beginPath();
  if (mood === 'shocked' || mood === 'panic') {
    ctx.ellipse(shiftX, my + r * 0.02, r * 0.1, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#991B1B';
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'nervous') {
    // Wavy nervous squiggle
    ctx.moveTo(shiftX - r * 0.14, my);
    ctx.quadraticCurveTo(shiftX - r * 0.07, my - r * 0.05, shiftX, my);
    ctx.quadraticCurveTo(shiftX + r * 0.07, my + r * 0.05, shiftX + r * 0.14, my);
    ctx.stroke();
  } else if (mood === 'eliminated') {
    ctx.arc(shiftX, my + r * 0.08, r * 0.12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (mood === 'smug') {
    // Smug cat-like grin / smirk
    ctx.moveTo(shiftX - r * 0.14, my - r * 0.02);
    ctx.quadraticCurveTo(shiftX, my + r * 0.1, shiftX + r * 0.16, my - r * 0.04);
    ctx.stroke();
  } else {
    // Confident friendly smile
    ctx.arc(shiftX, my - r * 0.03, r * 0.13, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFrontHairAndProps(
  ctx: CanvasRenderingContext2D,
  avatarId: AvatarId,
  pal: CharacterPalette,
  r: number,
  shiftX: number,
  shiftY: number
): void {
  ctx.save();
  ctx.fillStyle = pal.hair;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, r * 0.075);

  // Top hair crown & front bangs shifting slightly with gaze for 2D head turn!
  ctx.beginPath();
  ctx.arc(0, -r * 0.25, r * 0.94, Math.PI * 0.96, Math.PI * 2.04);
  ctx.lineTo(r * 0.94, -r * 0.24);
  ctx.lineTo(r * 0.72 + shiftX * 0.4, -r * 0.5 + shiftY * 0.2);
  ctx.lineTo(r * 0.42 + shiftX * 0.6, -r * 0.26 + shiftY * 0.25);
  ctx.lineTo(r * 0.18 + shiftX * 0.7, -r * 0.5 + shiftY * 0.2);
  ctx.lineTo(-r * 0.04 + shiftX * 0.7, -r * 0.24 + shiftY * 0.25);
  ctx.lineTo(-r * 0.35 + shiftX * 0.6, -r * 0.48 + shiftY * 0.2);
  ctx.lineTo(-r * 0.65 + shiftX * 0.4, -r * 0.26 + shiftY * 0.25);
  ctx.lineTo(-r * 0.94, -r * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Signature accessories
  if (avatarId === 'hero') {
    // Red forehead band/ribbon accent
    ctx.beginPath();
    ctx.arc(0, -r * 0.26, r * 0.92, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = pal.outfitAccent;
    ctx.lineWidth = Math.max(3, r * 0.11);
    ctx.stroke();
  } else if (avatarId === 'rival') {
    // Mini kitsune mask pinned on temple
    ctx.save();
    ctx.translate(r * 0.56 + shiftX * 0.2, -r * 0.74);
    ctx.rotate(0.32);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.26, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-r * 0.13, -r * 0.04, r * 0.09, r * 0.04);
    ctx.fillRect(r * 0.04, -r * 0.04, r * 0.09, r * 0.04);
    ctx.restore();
  } else if (avatarId === 'kitsune') {
    // Golden ribbon clips
    ctx.fillStyle = pal.outfitAccent;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, r * 0.055);
    ctx.beginPath();
    ctx.arc(-r * 0.68, -r * 0.48, r * 0.12, 0, Math.PI * 2);
    ctx.arc(r * 0.68, -r * 0.48, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (avatarId === 'miko') {
    // Teal/gold shrine hairpin
    ctx.fillStyle = '#FBBF24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, r * 0.055);
    ctx.beginPath();
    ctx.roundRect(r * 0.36 + shiftX * 0.3, -r * 0.62, r * 0.28, r * 0.11, r * 0.04);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawMoodEmotes2D(
  ctx: CanvasRenderingContext2D,
  r: number,
  mood: CharacterMood,
  elapsed: number
): void {
  ctx.save();
  if (mood === 'panic' || mood === 'nervous') {
    // Animated blue sweat drop
    const bob = Math.sin(elapsed * 7) * r * 0.05;
    ctx.beginPath();
    ctx.moveTo(r * 0.78, -r * 0.55 + bob);
    ctx.quadraticCurveTo(r * 0.92, -r * 0.28 + bob, r * 0.78, -r * 0.22 + bob);
    ctx.quadraticCurveTo(r * 0.64, -r * 0.28 + bob, r * 0.78, -r * 0.55 + bob);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (mood === 'smug') {
    // Little golden mischief sparkle
    const sc = 0.85 + Math.sin(elapsed * 6) * 0.15;
    ctx.translate(-r * 0.85, -r * 0.65);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.16);
    ctx.lineTo(r * 0.05, -r * 0.05);
    ctx.lineTo(r * 0.16, 0);
    ctx.lineTo(r * 0.05, r * 0.05);
    ctx.lineTo(0, r * 0.16);
    ctx.lineTo(-r * 0.05, r * 0.05);
    ctx.lineTo(-r * 0.16, 0);
    ctx.lineTo(-r * 0.05, -r * 0.05);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

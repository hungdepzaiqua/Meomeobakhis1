import { DRINK_RECIPES, INGREDIENT_LABELS } from './cafeData';
import { canExtendToRecipe, findMatchingRecipe, getUnlockedDrinks } from './cafeLogic';
import type {
  BrewStationState,
  CustomerActor,
  DrinkId,
  HeldItem,
  IngredientId,
  PlayerActor,
} from './cafeTypes';
import {
  CafeWorldSimulation,
  INGREDIENT_STATIONS,
  PHONE_DESK_STATION,
  TRASH_STATION,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './cafeWorld';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  fill: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDrinkCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  drinkId: DrinkId,
  scale = 1,
  isMasterwork = false,
  time = 0,
) {
  const recipe = DRINK_RECIPES.find((r) => r.id === drinkId);
  const color = recipe?.color ?? '#A16638';
  const accent = recipe?.accentColor ?? '#F6E7CB';

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (isMasterwork) {
    const glowGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
    glowGrad.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
    glowGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cup shadow
  ctx.fillStyle = 'rgba(28, 18, 12, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 10, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Striped Straw
  ctx.strokeStyle = isMasterwork ? '#FACC15' : '#EA580C';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -6);
  ctx.lineTo(7, -18);
  ctx.stroke();

  // Cup body with rounded trapezoid + highlight
  ctx.fillStyle = color;
  ctx.strokeStyle = isMasterwork ? '#B45309' : '#2D1E17';
  ctx.lineWidth = isMasterwork ? 2.2 : 1.8;
  ctx.beginPath();
  ctx.moveTo(-8.5, -7);
  ctx.lineTo(8.5, -7);
  ctx.lineTo(6.2, 10.5);
  ctx.lineTo(-6.2, 10.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream / condensed milk / ice layer
  ctx.fillStyle = accent;
  ctx.fillRect(-7, -6.5, 14, 4.8);

  // Subtle glass reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-6, -5);
  ctx.lineTo(-3.5, -5);
  ctx.lineTo(-2.5, 8.5);
  ctx.lineTo(-4.5, 8.5);
  ctx.closePath();
  ctx.fill();

  // Dome Lid rim
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = '#4A2C1D';
  ctx.lineWidth = 1.2;
  roundRect(ctx, -9.5, -9, 19, 3.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Boba pearls if applicable
  if (recipe?.hasBoba) {
    ctx.fillStyle = '#1C1917';
    for (const bx of [-3.5, 0, 3.5]) {
      ctx.beginPath();
      ctx.arc(bx, 7.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (isMasterwork) {
    const spin = time * 3.5;
    drawFourPointStar(ctx, -11 + Math.sin(spin) * 1.5, -10, 4.5, 1.6, '#FEF08A');
    drawFourPointStar(ctx, 11, -3 + Math.cos(spin) * 1.5, 3.8, 1.4, '#FDE047');
  }

  ctx.restore();
}

function drawIngredientIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ing: IngredientId,
  scale = 1,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (ing === 'coffee') {
    // Rich roasted coffee tin / bean pouch
    ctx.fillStyle = '#4A2C1D';
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -8, -9, 16, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(-6, -3, 12, 7);
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.ellipse(0, 0.5, 3, 2, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (ing === 'milk') {
    // Classic Vietnamese condensed milk tin
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -7, -9, 14, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-6, -3, 12, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5, -8, 10, 2);
  } else if (ing === 'tea') {
    // Amber tea canister + fresh leaf
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 1, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.ellipse(3, -5, 4.5, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (ing === 'boba') {
    // Bowl of glossy brown-sugar boba pearls
    ctx.fillStyle = '#F5E6D3';
    ctx.strokeStyle = '#5C3422';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 2, 8.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1C1917';
    for (const [bx, by] of [
      [-4, 1],
      [4, 1],
      [0, -2],
      [-2, 4],
      [2.5, 4],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ing === 'matcha') {
    // Matcha powder tin + bamboo whisk puff
    ctx.fillStyle = '#65A30D';
    ctx.strokeStyle = '#1A2E05';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -8, -6, 16, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BEF264';
    ctx.beginPath();
    ctx.ellipse(0, -6, 7, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (ing === 'peach') {
    // Juicy peach + lemongrass stalk
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 1.5, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.arc(-2, -0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.ellipse(2, -7, 4, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (ing === 'ice') {
    // Sparkling ice cubes
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -7, -7, 14, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(2, -3);
    ctx.moveTo(-4, 1);
    ctx.lineTo(-1, 4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHeldItem(ctx: CanvasRenderingContext2D, x: number, y: number, item: HeldItem, time: number) {
  if (item.kind === 'ingredient') {
    drawIngredientIcon(ctx, x, y, item.ingredientId, 1.0);
  } else if (item.kind === 'drink') {
    drawDrinkCup(ctx, x, y, item.drinkId, 1.08, item.quality === 'masterwork', time);
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#D6D3D1';
    ctx.strokeStyle = '#57534E';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -6, -7, 12, 14, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#78716C';
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(3, 3);
    ctx.stroke();
    ctx.restore();
  }
}

let cachedStaticCanvas: HTMLCanvasElement | null = null;
let cachedStaticKey = '';

function getStaticBackgroundCanvas(sim: CafeWorldSimulation): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${sim.persistent.shopName || 'Cà Phê Sữa Phố Nhỏ'}|${sim.persistent.upgrades.join(',')}`;
  if (cachedStaticCanvas && cachedStaticKey === key) {
    return cachedStaticCanvas;
  }
  if (!cachedStaticCanvas) {
    cachedStaticCanvas = document.createElement('canvas');
    cachedStaticCanvas.width = WORLD_WIDTH;
    cachedStaticCanvas.height = WORLD_HEIGHT;
  }
  const bctx = cachedStaticCanvas.getContext('2d');
  if (!bctx) return null;
  bctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  drawEnvironmentAndFloor(bctx, sim);
  cachedStaticKey = key;
  return cachedStaticCanvas;
}

export function renderCafeWorld(
  ctx: CanvasRenderingContext2D,
  sim: CafeWorldSimulation,
  canvasWidth: number,
  canvasHeight: number,
) {
  ctx.save();
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);

  const scale = Math.min(canvasWidth / WORLD_WIDTH, canvasHeight / WORLD_HEIGHT);
  const offsetX = (canvasWidth - WORLD_WIDTH * scale) / 2;
  const offsetY = (canvasHeight - WORLD_HEIGHT * scale) / 2;

  ctx.fillStyle = '#1F1510';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  if (sim.cameraShake > 0) {
    const shakeMag = sim.cameraShake * sim.cameraShake * 14;
    ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
  }

  const staticBg = getStaticBackgroundCanvas(sim);
  if (staticBg) {
    ctx.drawImage(staticBg, 0, 0);
  } else {
    drawEnvironmentAndFloor(ctx, sim);
  }

  drawDecorations(ctx, sim);
  drawTables(ctx, sim);
  drawServiceCounterAndStations(ctx, sim);
  drawIngredientBins(ctx, sim);
  drawCustomers(ctx, sim);
  drawSignboardAndAwning(ctx, sim);
  drawPlayers(ctx, sim);
  drawProximityPrompts(ctx, sim);
  drawParticles(ctx, sim);
  drawFloatingTexts(ctx, sim);
  drawScooter(ctx, sim);

  if (sim.combo >= 4 || sim.viralTimer > 0 || sim.rushTimer > 0) {
    ctx.strokeStyle =
      sim.viralTimer > 0
        ? 'rgba(251, 191, 36, 0.58)'
        : sim.rushTimer > 0
          ? 'rgba(234, 88, 12, 0.45)'
          : 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, WORLD_WIDTH - 10, WORLD_HEIGHT - 10);
  }

  ctx.restore();
}

function drawEnvironmentAndFloor(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  // Street & Sidewalk at top (y: 0..115)
  ctx.fillStyle = '#3F3A36';
  ctx.fillRect(0, 0, WORLD_WIDTH, 66);

  // Subtle asphalt texture & yellow curb
  ctx.fillStyle = '#B45309';
  ctx.fillRect(0, 64, WORLD_WIDTH, 4);

  // Road dashed markings
  ctx.fillStyle = '#D6D3D1';
  for (let rx = 30; rx < WORLD_WIDTH; rx += 95) {
    ctx.fillRect(rx, 30, 48, 4);
  }

  // Sidewalk terracotta stone pavers
  ctx.fillStyle = '#D9C8B2';
  ctx.fillRect(0, 68, WORLD_WIDTH, 47);
  ctx.strokeStyle = '#BBA78C';
  ctx.lineWidth = 1.5;
  for (let sx = 0; sx < WORLD_WIDTH; sx += 64) {
    ctx.beginPath();
    ctx.moveTo(sx, 68);
    ctx.lineTo(sx, 115);
    ctx.stroke();
  }

  // Outdoor planter shrubs flanking storefront
  for (const px of [498, 782]) {
    ctx.fillStyle = '#78350F';
    roundRect(ctx, px - 18, 86, 36, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(px - 6, 84, 10, 0, Math.PI * 2);
    ctx.arc(px + 6, 84, 10, 0, Math.PI * 2);
    ctx.arc(px, 78, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dining floor (y: 115..385) — warm cream ceramic tile with checkerboard corners
  ctx.fillStyle = '#F3E7D4';
  ctx.fillRect(0, 115, WORLD_WIDTH, 275);

  ctx.strokeStyle = 'rgba(139, 90, 43, 0.11)';
  ctx.lineWidth = 1;
  for (let x = 0; x < WORLD_WIDTH; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 115);
    ctx.lineTo(x, 385);
    ctx.stroke();
  }
  for (let y = 115; y < 385; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
    ctx.stroke();
  }

  // Subtle decorative diamond inlays on dining tiles
  ctx.fillStyle = 'rgba(180, 83, 9, 0.08)';
  for (let x = 64; x < WORLD_WIDTH - 40; x += 128) {
    for (let y = 169; y < 360; y += 108) {
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Diagonal warm sunlight shafts through window
  ctx.fillStyle = 'rgba(254, 243, 199, 0.28)';
  ctx.beginPath();
  ctx.moveTo(220, 115);
  ctx.lineTo(480, 115);
  ctx.lineTo(390, 355);
  ctx.lineTo(130, 355);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(780, 115);
  ctx.lineTo(1030, 115);
  ctx.lineTo(940, 355);
  ctx.lineTo(690, 355);
  ctx.closePath();
  ctx.fill();

  // Barista kitchen floor (y: 385..720) — rich staggered hardwood planks
  ctx.fillStyle = '#D2AF87';
  ctx.fillRect(0, 385, WORLD_WIDTH, WORLD_HEIGHT - 385);
  ctx.strokeStyle = 'rgba(92, 52, 34, 0.16)';
  ctx.lineWidth = 1.5;
  for (let y = 390; y < WORLD_HEIGHT; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD_WIDTH, y);
    ctx.stroke();
    const rowIdx = Math.floor(y / 32);
    const offset = (rowIdx % 2) * 70;
    for (let x = offset; x < WORLD_WIDTH; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }

  // Kitchen Anti-Fatigue Rubber Mat behind counter
  ctx.fillStyle = 'rgba(45, 30, 23, 0.12)';
  roundRect(ctx, 210, 442, 920, 58, 10);
  ctx.fill();

  // Outer cafe walls (Left & Right & Bottom)
  ctx.fillStyle = '#4A2C1D';
  ctx.fillRect(0, 112, 36, WORLD_HEIGHT - 112);
  ctx.fillRect(WORLD_WIDTH - 36, 112, 36, WORLD_HEIGHT - 112);
  ctx.fillRect(0, WORLD_HEIGHT - 22, WORLD_WIDTH, 22);

  // Inner wood trim highlight on walls
  ctx.fillStyle = '#78350F';
  ctx.fillRect(32, 112, 6, WORLD_HEIGHT - 134);
  ctx.fillRect(WORLD_WIDTH - 38, 112, 6, WORLD_HEIGHT - 134);

  // Wall-mounted Menu Chalkboard on Left Wall (inside top-left wall trim area)
  ctx.save();
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 3;
  roundRect(ctx, 64, 126, 126, 52, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MENU QUÁN', 127, 141);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 8.5px "JetBrains Mono", monospace';
  ctx.fillText('CF Sữa 25 · Đen 20', 127, 155);
  ctx.fillText('Bạc Xỉu 30 · Trà...', 127, 168);
  ctx.restore();

  // Wall Clock & Vintage Coffee Frame on Upper Right
  ctx.save();
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(975, 148, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#2D1E17';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(975, 148);
  ctx.lineTo(975, 137);
  ctx.moveTo(975, 148);
  ctx.lineTo(983, 152);
  ctx.stroke();
  ctx.restore();

  // Top storefront wall with wide main door (x: 545..735) and Shipper window (x: 1055..1165)
  ctx.fillStyle = '#5C3422';
  ctx.fillRect(0, 108, 545, 22);
  ctx.fillRect(735, 108, 320, 22);
  ctx.fillRect(1165, 108, WORLD_WIDTH - 1165, 22);

  // Storefront glass window mullions
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(210, 112, 270, 10);
  ctx.fillRect(775, 112, 240, 10);

  // Welcome Mat at Main Entrance
  ctx.fillStyle = '#92400E';
  roundRect(ctx, 575, 126, 130, 24, 6);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 579, 129, 122, 18, 4);
  ctx.stroke();
  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHÀO MỪNG', 640, 142);

  // Shipper Takeaway Window Mat
  ctx.fillStyle = '#15803D';
  roundRect(ctx, 1068, 126, 86, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#DCFCE7';
  ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SHIPPER', 1111, 140);

  // Swing Gate indicator on far left of counter (x: 36..175)
  ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
  ctx.fillRect(42, 364, 126, 46);
  ctx.strokeStyle = '#92400E';
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(42, 364, 126, 46);
  ctx.setLineDash([]);
  ctx.fillStyle = '#78350F';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Lối ra bàn', 105, 391);
}

function drawDecorations(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  const decos = sim.persistent.decorations;
  const t = sim.time;

  if (decos.includes('woven_rug')) {
    ctx.save();
    ctx.fillStyle = '#991B1B';
    roundRect(ctx, 480, 165, 320, 100, 12);
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    roundRect(ctx, 492, 175, 296, 80, 8);
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    for (let dx = 530; dx <= 750; dx += 55) {
      ctx.beginPath();
      ctx.moveTo(dx, 195);
      ctx.lineTo(dx + 18, 215);
      ctx.lineTo(dx, 235);
      ctx.lineTo(dx - 18, 215);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (decos.includes('plants')) {
    const plantSpots = [
      { x: 75, y: 205 },
      { x: 1205, y: 155 },
      { x: 75, y: 330 },
    ];
    for (const ps of plantSpots) {
      const sway = Math.sin(t * 2.1 + ps.x) * 3;
      ctx.save();
      ctx.translate(ps.x, ps.y);
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.5;
      roundRect(ctx, -14, 2, 28, 22, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(-10 + sway, -8, 12, 7, -0.5, 0, Math.PI * 2);
      ctx.ellipse(10 + sway, -8, 12, 7, 0.5, 0, Math.PI * 2);
      ctx.ellipse(sway, -16, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(sway + 2, -14, 5, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  if (decos.includes('vinyl_player')) {
    ctx.save();
    ctx.translate(98, 265);
    ctx.fillStyle = '#451A03';
    roundRect(ctx, -28, -22, 56, 44, 6);
    ctx.fill();
    ctx.save();
    ctx.rotate(t * 2.5);
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-4, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(-4, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FAFAF9';
    ctx.fillRect(-5, -12, 2, 5);
    ctx.restore();
    ctx.fillStyle = '#78350F';
    roundRect(ctx, 14, -14, 10, 28, 2);
    ctx.fill();
    ctx.restore();
  }

  if (decos.includes('checkin_corner')) {
    ctx.save();
    ctx.translate(1200, 255);
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 3;
    roundRect(ctx, -26, -34, 52, 68, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHECK', 0, -4);
    ctx.fillText('IN', 0, 10);
    ctx.strokeStyle = `rgba(245, 158, 11, ${0.4 + Math.sin(t * 4) * 0.25})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -18, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (decos.includes('pastry_case')) {
    ctx.save();
    ctx.translate(302, 386);
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    roundRect(ctx, -28, -22, 56, 38, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(-12, -2, 8, 5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(10, -2, 8, 5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(0, 7, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (decos.includes('lanterns')) {
    for (let lx = 210; lx <= 1070; lx += 172) {
      if (lx > 520 && lx < 760) continue;
      const swing = Math.sin(t * 1.8 + lx * 0.02) * 3;
      ctx.save();
      ctx.translate(lx + swing, 146);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  if (decos.includes('lucky_cat')) {
    const wave = Math.sin(t * 5.2) * 0.45;
    ctx.save();
    ctx.translate(1152, 386);
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-12, -16);
    ctx.lineTo(-3, -10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -6);
    ctx.lineTo(12, -16);
    ctx.lineTo(3, -10);
    ctx.fill();
    ctx.save();
    ctx.translate(10, -2);
    ctx.rotate(wave);
    ctx.fillStyle = '#FBBF24';
    roundRect(ctx, -3, -12, 6, 12, 3);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, 7, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTables(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  for (const table of sim.tables) {
    ctx.save();
    ctx.translate(table.x, table.y);

    // Table floor shadow
    ctx.fillStyle = 'rgba(28, 18, 12, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cushioned Cafe Armchairs left & right
    for (const cx of [-42, 42]) {
      ctx.fillStyle = '#5C3422';
      roundRect(ctx, cx - 9, -14, 18, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      roundRect(ctx, cx - 6, -9, 12, 18, 4);
      ctx.fill();
    }

    // Table top
    ctx.fillStyle = table.requiresOakUpgrade ? '#A16207' : '#854D0E';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.5;
    roundRect(ctx, -32, -23, 64, 46, 12);
    ctx.fill();
    ctx.stroke();

    // Inner linen coaster & tiny flower vase
    ctx.fillStyle = '#FEF3C7';
    roundRect(ctx, -20, -13, 40, 26, 6);
    ctx.fill();

    if (!table.hasDirtyCup && !table.occupiedBy) {
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(0, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (table.hasDirtyCup) {
      ctx.fillStyle = '#D6D3D1';
      ctx.strokeStyle = '#57534E';
      ctx.lineWidth = 1.5;
      roundRect(ctx, -11, -8, 11, 14, 2);
      ctx.fill();
      ctx.stroke();

      const bob = Math.sin(sim.time * 5) * 2;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(9, -2 + bob, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#78350F';
      ctx.font = 'bold 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Lau bàn!', 0, -29);
    }

    ctx.restore();
  }
}

function drawServiceCounterAndStations(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  // Counter drop shadow
  ctx.fillStyle = 'rgba(28, 18, 12, 0.18)';
  roundRect(ctx, 178, 370, 1008, 60, 12);
  ctx.fill();

  // Main Counter Wood Base
  ctx.fillStyle = '#6D3B21';
  ctx.strokeStyle = '#3E1F0F';
  ctx.lineWidth = 3;
  roundRect(ctx, 175, 362, 1010, 58, 10);
  ctx.fill();
  ctx.stroke();

  // Counter Top Cream Marble Surface
  ctx.fillStyle = '#F5E6D3';
  roundRect(ctx, 182, 367, 996, 46, 7);
  ctx.fill();

  // Brass counter edge highlight
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(186, 369);
  ctx.lineTo(1174, 369);
  ctx.stroke();

  // Trash / Sink
  drawStationPad(ctx, TRASH_STATION.x, TRASH_STATION.y, '#E7E5E4', '#57534E', TRASH_STATION.label);
  ctx.fillStyle = '#94A3B8';
  roundRect(ctx, TRASH_STATION.x - 17, TRASH_STATION.y - 13, 34, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(TRASH_STATION.x - 11, TRASH_STATION.y - 7, 22, 12);
  // Faucet spout
  ctx.fillStyle = '#CBD5E1';
  roundRect(ctx, TRASH_STATION.x - 2, TRASH_STATION.y - 17, 4, 8, 2);
  ctx.fill();

  // Pass Slots
  for (let i = 0; i < sim.passSlots.length; i++) {
    const slot = sim.passSlots[i];
    drawStationPad(ctx, slot.x, slot.y, '#FEF3C7', '#D97706', `Chuyền #${i + 1}`);
    if (slot.item) {
      drawHeldItem(ctx, slot.x, slot.y - 2, slot.item, sim.time);
    }
  }

  // Brew Stations
  const unlocked = getUnlockedDrinks(sim.persistent.upgrades);
  for (const brew of sim.brewStations) {
    drawBrewStation(ctx, brew, sim.time, unlocked);
  }

  // Locked Brew #3 indicator
  if (sim.brewStations.length < 3) {
    ctx.save();
    ctx.translate(940, 392);
    ctx.fillStyle = 'rgba(120, 113, 108, 0.25)';
    ctx.strokeStyle = '#A8A29E';
    ctx.setLineDash([4, 4]);
    roundRect(ctx, -38, -22, 76, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#78716C';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Quầy #3 (Khóa)', 0, 4);
    ctx.restore();
  }

  // Phone Ordering Desk
  drawStationPad(ctx, PHONE_DESK_STATION.x, PHONE_DESK_STATION.y, '#DCFCE7', '#15803D', 'Đặt Hàng');
  ctx.save();
  ctx.translate(PHONE_DESK_STATION.x, PHONE_DESK_STATION.y - 2);
  ctx.fillStyle = '#1E293B';
  roundRect(ctx, -11, -15, 22, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  roundRect(ctx, -8, -11, 16, 20, 2);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(0, -1, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStationPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bg: string,
  border: string,
  label: string,
) {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  roundRect(ctx, x - 38, y - 22, 76, 44, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(255, 253, 249, 0.9)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, x, y + 40);
  ctx.fillStyle = '#2D1E17';
  ctx.fillText(label, x, y + 40);
  ctx.restore();
}

function drawBrewStation(
  ctx: CanvasRenderingContext2D,
  brew: BrewStationState,
  time: number,
  unlocked: ReturnType<typeof getUnlockedDrinks>,
) {
  ctx.save();
  const isReady = Boolean(brew.readyDrink);
  const isBrewing = Boolean(brew.brewingDrink);
  const hasSweetSpot = isReady && brew.sweetSpotTimer > 0;
  const match = brew.ingredients.length > 0 ? findMatchingRecipe(brew.ingredients, unlocked) : null;

  const padBg = hasSweetSpot
    ? '#FEF08A'
    : isReady
      ? '#DCFCE7'
      : isBrewing
        ? '#FED7AA'
        : '#FFFBEB';
  const padBorder = hasSweetSpot
    ? '#CA8A04'
    : isReady
      ? '#16A34A'
      : isBrewing
        ? '#EA580C'
        : '#92400E';
  drawStationPad(ctx, brew.x, brew.y, padBg, padBorder, brew.label);

  if (hasSweetSpot) {
    const pulseR = 26 + Math.sin(time * 12) * 3;
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(brew.x, brew.y - 2, pulseR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (brew.sweetSpotTimer / 2.6));
    ctx.stroke();
  }

  if (isReady && brew.readyDrink) {
    const pulse = 1 + Math.sin(time * 8) * 0.08;
    drawDrinkCup(ctx, brew.x, brew.y - 2, brew.readyDrink, 1.15 * pulse, hasSweetSpot, time);
    ctx.fillStyle = hasSweetSpot ? '#B45309' : '#15803D';
    ctx.font = 'bold 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hasSweetSpot ? 'Lấy Ly ★!' : 'Lấy ly!', brew.x, brew.y - 29);
  } else if (isBrewing) {
    const wobble = Math.sin(time * 24) * 3;
    // Copper Phin / Espresso Shaker body
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#2D1E17';
    ctx.lineWidth = 1.6;
    roundRect(ctx, brew.x - 12 + wobble, brew.y - 14, 24, 23, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    roundRect(ctx, brew.x - 14 + wobble, brew.y - 15, 28, 5, 2);
    ctx.fill();

    // Progress arc
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(brew.x, brew.y - 2, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, brew.brewProgress));
    ctx.stroke();

    ctx.fillStyle = '#9A3412';
    ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('[E] Khuấy!', brew.x, brew.y - 29);
  } else if (brew.ingredients.length > 0) {
    const spacing = 18;
    const startX = brew.x - ((brew.ingredients.length - 1) * spacing) / 2;
    brew.ingredients.forEach((ing, idx) => {
      drawIngredientIcon(ctx, startX + idx * spacing, brew.y - 2, ing, 0.72);
    });

    if (match) {
      const canExtend = canExtendToRecipe(brew.ingredients, unlocked);
      ctx.fillStyle = '#B45309';
      ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        canExtend ? `${match.shortName} (+Đá?)` : `Nhấn Pha ${match.shortName}`,
        brew.x,
        brew.y - 29,
      );
    }
  } else {
    // Detailed Brass Phin Drip Station
    ctx.fillStyle = '#78716C';
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1.5;
    roundRect(ctx, brew.x - 13, brew.y - 13, 26, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(brew.x, brew.y - 2, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawIngredientBins(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  for (const bin of INGREDIENT_STATIONS) {
    const isIce = bin.ingredientId === 'ice';
    const count =
      bin.ingredientId === 'ice' ? 99 : (sim.persistent.stock[bin.ingredientId] ?? 0);
    const isOut = !isIce && count <= 0;
    const isLow = !isIce && count > 0 && count <= 2;

    ctx.save();
    // Wooden crate shadow
    ctx.fillStyle = 'rgba(28, 18, 12, 0.2)';
    roundRect(ctx, bin.x - 58, bin.y - 25, 116, 56, 10);
    ctx.fill();

    // Bin crate background
    ctx.fillStyle = isOut ? '#FEE2E2' : isIce ? '#E0F2FE' : '#FEF3C7';
    ctx.strokeStyle = isOut ? '#DC2626' : isLow ? '#D97706' : '#5C3422';
    ctx.lineWidth = 2.5;
    roundRect(ctx, bin.x - 58, bin.y - 30, 116, 56, 10);
    ctx.fill();
    ctx.stroke();

    // Inner glass/wood recess on left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    roundRect(ctx, bin.x - 50, bin.y - 22, 36, 40, 7);
    ctx.fill();

    drawIngredientIcon(ctx, bin.x - 32, bin.y - 2, bin.ingredientId, 1.05);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#2D1E17';
    ctx.font = '700 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(bin.label, bin.x - 8, bin.y - 6);

    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.fillStyle = isOut ? '#DC2626' : isLow ? '#B45309' : '#15803D';
    ctx.fillText(isIce ? 'Vô hạn' : `Còn: ${count}`, bin.x - 8, bin.y + 13);
    ctx.restore();
  }
}

function drawChibiEyesAndExpression(
  ctx: CanvasRenderingContext2D,
  lookX: number,
  mood: 'happy' | 'neutral' | 'worried' | 'angry' | 'sipping',
  eyeColor = '#1C1917',
) {
  // Rosy cheek blush
  ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-8.5 + lookX * 0.4, -17.5, 3.3, 1.9, 0, 0, Math.PI * 2);
  ctx.ellipse(8.5 + lookX * 0.4, -17.5, 3.3, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mood === 'sipping') {
    // Cozy closed curved eyes (- ᴗ -)
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-5, -21, 3, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, -21, 3, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -16, 2.2, 0.1, Math.PI - 0.1);
    ctx.stroke();
    return;
  }

  if (mood === 'angry') {
    // Furrowed brows + sharp eyes
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-8, -25);
    ctx.lineTo(-2.5, -22.5);
    ctx.moveTo(8, -25);
    ctx.lineTo(2.5, -22.5);
    ctx.stroke();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-5, -20.5, 2.1, 0, Math.PI * 2);
    ctx.arc(5, -20.5, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Frown mouth
    ctx.beginPath();
    ctx.arc(0, -14, 3, Math.PI + 0.3, -0.3);
    ctx.stroke();
    return;
  }

  // Glossy anime/chibi eyes (sclera + colored iris + specular catchlight)
  for (const ex of [-5.2 + lookX, 5.2 + lookX]) {
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.ellipse(ex, -21, 2.9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(ex + lookX * 0.2, -20.7, 2.2, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // White catchlight dot
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 0.8, -22, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute nose/mouth
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  if (mood === 'happy') {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(lookX * 0.5, -15.5, 3, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'worried') {
    ctx.beginPath();
    ctx.moveTo(-2.5, -15);
    ctx.quadraticCurveTo(0, -16.5, 2.5, -15);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(lookX * 0.5, -16, 2.3, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
}

function drawCustomers(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  const sorted = [...sim.customers].sort((a, b) => a.y - b.y);

  for (const c of sorted) {
    ctx.save();
    const isWalking =
      c.state === 'walking_in' || c.state === 'happy_leaving' || c.state === 'angry_leaving';
    const bob = isWalking
      ? Math.abs(Math.sin(c.walkPhase)) * 4.5
      : c.state === 'celebrating'
        ? Math.abs(Math.sin(sim.time * 14)) * 9
        : Math.sin(sim.time * 2.5 + Number(c.id.slice(5) || 0)) * 1;

    const patienceRatio = c.patience / c.maxPatience;
    const impatientShake =
      c.state === 'waiting_counter' && patienceRatio < 0.3
        ? Math.sin(sim.time * 28) * 2.2
        : 0;

    ctx.translate(c.x + impatientShake, c.y - bob);

    // Ground Shadow
    ctx.fillStyle = 'rgba(28, 18, 12, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 23 + bob * 0.4, 15, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Camera flash glow for KOL
    if (c.flashTimer > 0) {
      ctx.fillStyle = `rgba(254, 240, 138, ${c.flashTimer * 2.6})`;
      ctx.beginPath();
      ctx.arc(10, -14, 36, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legs & shoes
    const legSwing = isWalking
      ? Math.sin(c.walkPhase) * 5.5
      : c.type === 'office' && c.state === 'waiting_counter'
        ? Math.abs(Math.sin(sim.time * 9)) * 3
        : 0;

    ctx.fillStyle = '#1E293B';
    roundRect(ctx, -9.5, 11 + legSwing * 0.4, 7, 11, 3);
    ctx.fill();
    roundRect(ctx, 2.5, 11 - legSwing * 0.4, 7, 11, 3);
    ctx.fill();
    // Little shoes
    ctx.fillStyle = '#451A03';
    roundRect(ctx, -10.5, 18 + legSwing * 0.4, 8, 4.5, 2);
    ctx.fill();
    roundRect(ctx, 2.5, 18 - legSwing * 0.4, 8, 4.5, 2);
    ctx.fill();

    // Backpack behind student / Shipper delivery box
    if (c.accessory === 'backpack') {
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.5;
      roundRect(ctx, -18, -8, 9, 19, 4);
      ctx.fill();
      ctx.stroke();
    } else if (c.accessory === 'helmet') {
      ctx.fillStyle = '#15803D';
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 1.6;
      roundRect(ctx, -19, -11, 11, 20, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Chibi torso (soft coat/shirt with collar & shading)
    ctx.fillStyle = c.shirtColor;
    ctx.strokeStyle = '#291D16';
    ctx.lineWidth = 2;
    roundRect(ctx, -13, -10, 26, 24, 9);
    ctx.fill();
    ctx.stroke();

    // White collar V-neck detail
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.moveTo(-5, -10);
    ctx.lineTo(0, -3);
    ctx.lineTo(5, -10);
    ctx.closePath();
    ctx.fill();

    // Hands & archetype props
    const armBob = isWalking ? Math.sin(c.walkPhase) * 3.5 : 0;
    ctx.fillStyle = '#FDE6C4';
    ctx.strokeStyle = '#291D16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-14.5, 3 + armBob, 4.2, 0, Math.PI * 2);
    ctx.arc(14.5, 3 - armBob, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (c.accessory === 'briefcase') {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-1.8, -5, 3.6, 11);
      ctx.fillStyle = '#451A03';
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.4;
      roundRect(ctx, 13, 5 + armBob, 11, 8.5, 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.accessory === 'sunhat') {
      const fanAngle = Math.sin(sim.time * 6) * 0.5;
      ctx.save();
      ctx.translate(15, 1);
      ctx.rotate(fanAngle);
      ctx.fillStyle = '#FDBA74';
      ctx.strokeStyle = '#9A3412';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 11, -0.8, 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (c.accessory === 'camera') {
      ctx.fillStyle = '#18181B';
      roundRect(ctx, 7, -6, 13, 9.5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(13.5, -1.2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.accessory === 'crown_pin') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-7, -9, 3, 18);
      ctx.fillRect(4, -9, 3, 18);
    } else if (c.accessory === 'monocle') {
      // Critic notebook in left hand
      ctx.fillStyle = '#78350F';
      roundRect(ctx, -20, 0, 9, 12, 2);
      ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-18, 2, 5, 8);
    }

    // Chibi Head (slightly wider rounded face)
    ctx.fillStyle = '#FFE4C4';
    ctx.strokeStyle = '#291D16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -21, 14.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Layered Hair
    ctx.fillStyle = c.hairColor;
    ctx.beginPath();
    ctx.arc(0, -24.5, 14.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    // Cute bangs
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.quadraticCurveTo(-5, -21, 0, -26);
    ctx.quadraticCurveTo(6, -21, 12, -26);
    ctx.lineTo(13, -31);
    ctx.lineTo(-13, -31);
    ctx.closePath();
    ctx.fill();

    // Hair highlight arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -25, 10, Math.PI * 1.2, Math.PI * 1.65);
    ctx.stroke();

    // Archetype Hats / Head Accessories
    if (c.accessory === 'sunhat') {
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -31, 20, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(-10, -33.5, 20, 3);
    } else if (c.accessory === 'helmet') {
      ctx.fillStyle = '#16A34A';
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -25, 15.2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-14, -26, 28, 4.5);
    } else if (c.accessory === 'crown_pin') {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-8, -33);
      ctx.lineTo(-4.5, -42);
      ctx.lineTo(0, -36);
      ctx.lineTo(4.5, -42);
      ctx.lineTo(8, -33);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (c.accessory === 'monocle') {
      // Classic critic beret + golden monocle
      ctx.fillStyle = '#4C1D95';
      ctx.beginPath();
      ctx.ellipse(-2, -33, 15, 6.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressions
    const mood =
      c.state === 'angry_leaving'
        ? 'angry'
        : c.state === 'celebrating'
          ? 'happy'
          : c.state === 'sitting_sipping'
            ? 'sipping'
            : c.state === 'waiting_counter' && patienceRatio < 0.35
              ? 'worried'
              : 'neutral';
    drawChibiEyesAndExpression(ctx, 0, mood, c.type === 'kol' ? '#7C2D12' : '#1C1917');

    // Critic Monocle Rim
    if (c.accessory === 'monocle') {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(5.5, -20.8, 4.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(9.8, -19.5);
      ctx.lineTo(11.5, -12);
      ctx.stroke();
    }

    // Sweat drop if getting impatient
    if (c.state === 'waiting_counter' && patienceRatio < 0.35) {
      const dropY = -28 + Math.sin(sim.time * 8) * 1.5;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(13, dropY - 4);
      ctx.quadraticCurveTo(16, dropY + 1, 13, dropY + 3);
      ctx.quadraticCurveTo(10, dropY + 1, 13, dropY - 4);
      ctx.fill();
    }

    // Sipping cup if seated
    if (c.state === 'sitting_sipping') {
      const sipLift = Math.sin(sim.time * 3) * 3;
      drawDrinkCup(ctx, 13, -5 - sipLift, c.desiredDrink, 0.72, false, sim.time);
    }

    // Customer Label
    ctx.fillStyle = c.type === 'critic' ? 'rgba(124, 45, 18, 0.88)' : 'rgba(28, 18, 12, 0.78)';
    roundRect(ctx, -39, 24, 78, 16, 5);
    ctx.fill();
    ctx.fillStyle = c.type === 'critic' ? '#FDE047' : '#FEF3C7';
    ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.displayName, 0, 35);

    if (c.state === 'waiting_counter') {
      drawOrderBubble(ctx, c, sim.time);
    }

    ctx.restore();
  }
}

function drawOrderBubble(ctx: CanvasRenderingContext2D, c: CustomerActor, time: number) {
  const needsTwo = Boolean(c.secondaryDrink);
  const w = needsTwo ? 136 : 98;
  const h = 76;
  const bx = -w / 2;
  const by = -120;

  ctx.save();
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle =
    c.type === 'critic' ? '#B45309' : c.type === 'vip_couple' ? '#D97706' : '#4A2C1D';
  ctx.lineWidth = c.type === 'critic' ? 2.6 : 2.2;
  roundRect(ctx, bx, by, w, h, 11);
  ctx.fill();
  ctx.stroke();

  // Pointer triangle
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.moveTo(-6, by + h);
  ctx.lineTo(6, by + h);
  ctx.lineTo(0, by + h + 8);
  ctx.closePath();
  ctx.fill();

  const renderDrinkSlot = (drinkId: DrinkId, served: boolean, cx: number) => {
    const recipe = DRINK_RECIPES.find((r) => r.id === drinkId);
    if (!recipe) return;
    ctx.save();
    if (served) ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#3B2316';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(recipe.shortName, cx, by + 13);

    drawDrinkCup(ctx, cx, by + 31, drinkId, 0.72, false, time);
    const startX = cx - ((recipe.ingredients.length - 1) * 13) / 2;
    recipe.ingredients.forEach((ing, idx) => {
      drawIngredientIcon(ctx, startX + idx * 13, by + 53, ing, 0.46);
    });
    ctx.restore();
  };

  if (needsTwo && c.secondaryDrink) {
    renderDrinkSlot(c.desiredDrink, c.servedPrimary, -31);
    renderDrinkSlot(c.secondaryDrink, c.servedSecondary, 31);
  } else {
    renderDrinkSlot(c.desiredDrink, c.servedPrimary, 0);
  }

  const ratio = Math.max(0, Math.min(1, c.patience / c.maxPatience));
  ctx.fillStyle = '#E7E5E4';
  roundRect(ctx, bx + 8, by + h - 10, w - 16, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = ratio > 0.5 ? '#16A34A' : ratio > 0.25 ? '#D97706' : '#DC2626';
  roundRect(ctx, bx + 8, by + h - 10, (w - 16) * ratio, 5, 2.5);
  ctx.fill();

  ctx.restore();
}

function drawPlayers(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  const sorted = [...sim.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawSinglePlayer(ctx, p, sim.time);
  }
}

function drawSinglePlayer(ctx: CanvasRenderingContext2D, p: PlayerActor, time: number) {
  ctx.save();
  const isMoving = Math.hypot(p.vx, p.vy) > 5;
  const bob = isMoving ? Math.abs(Math.sin(p.walkPhase)) * 5 : Math.sin(time * 2.4 + p.id) * 1.2;
  const squashX = p.dashTimer > 0 ? 1.18 : p.actionAnimTimer > 0 ? 1.1 : 1;
  const squashY = p.dashTimer > 0 ? 0.85 : p.actionAnimTimer > 0 ? 0.91 : 1;

  ctx.translate(p.x, p.y - bob);
  ctx.scale(squashX, squashY);

  // Soft floor shadow
  ctx.fillStyle = 'rgba(28, 18, 12, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 24 + bob * 0.4, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs + Barista Boots
  const legSwing = isMoving ? Math.sin(p.walkPhase) * 6 : 0;
  ctx.fillStyle = '#292524';
  roundRect(ctx, -9.5, 11 + legSwing * 0.45, 7.5, 11, 3);
  ctx.fill();
  roundRect(ctx, 2, 11 - legSwing * 0.45, 7.5, 11, 3);
  ctx.fill();
  ctx.fillStyle = '#5C3422';
  roundRect(ctx, -10.5, 19 + legSwing * 0.45, 8.5, 4.5, 2);
  ctx.fill();
  roundRect(ctx, 2, 19 - legSwing * 0.45, 8.5, 4.5, 2);
  ctx.fill();

  // Barista Shirt with rolled sleeves
  ctx.fillStyle = p.primaryColor;
  ctx.strokeStyle = '#291D16';
  ctx.lineWidth = 2;
  roundRect(ctx, -14, -10, 28, 25, 9);
  ctx.fill();
  ctx.stroke();

  // Apron straps & waist pocket
  ctx.fillStyle = p.apronColor;
  ctx.strokeStyle = '#5C3422';
  ctx.lineWidth = 1.2;
  roundRect(ctx, -10, -3, 20, 18, 4);
  ctx.fill();
  ctx.stroke();
  // Apron chest straps
  ctx.fillRect(-7.5, -10, 3, 8);
  ctx.fillRect(4.5, -10, 3, 8);
  // Apron pocket & little coffee bean pin
  ctx.strokeRect(-6.5, 4, 13, 7.5);
  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.arc(5, -1, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Articulated hands (lifting overhead if holding something)
  const armWave = p.actionAnimTimer > 0 ? Math.sin(time * 32) * 5 : isMoving ? legSwing * 0.5 : 0;
  const handY = p.held ? -28 : 2;
  ctx.fillStyle = '#FFE4C4';
  ctx.strokeStyle = '#291D16';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-15, handY + (p.held ? 0 : armWave), 4.6, 0, Math.PI * 2);
  ctx.arc(15, handY - (p.held ? 0 : armWave), 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chibi Head
  ctx.fillStyle = '#FFE4C4';
  ctx.strokeStyle = '#291D16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -21, 14.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Barista Hairstyle underneath hat
  ctx.fillStyle = p.id === 2 ? '#451A03' : p.id === 3 ? '#7C2D12' : '#1C1917';
  ctx.beginPath();
  ctx.arc(0, -24.5, 14.2, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();
  // Soft side locks
  ctx.beginPath();
  ctx.ellipse(-12.5, -20, 3, 5.5, 0.15, 0, Math.PI * 2);
  ctx.ellipse(12.5, -20, 3, 5.5, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Distinct Hat / Accessory per player
  if (p.hatStyle === 'cap') {
    ctx.fillStyle = p.primaryColor;
    ctx.strokeStyle = '#291D16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -26, 14.8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -2, -27.5, 19, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(0, -32, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.hatStyle === 'beret') {
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2, -32, 16, 7.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-3, -41, 2.5, 4);
  } else if (p.hatStyle === 'headband') {
    ctx.fillStyle = '#E11D48';
    roundRect(ctx, -14, -30, 28, 6.5, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(0, -26.8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.arc(0, -25, 14.4, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Eyes following facing direction
  const lookX = Math.max(-2.2, Math.min(2.2, p.facingX * 2.2));
  const playerMood = p.actionAnimTimer > 0 ? 'happy' : 'neutral';
  drawChibiEyesAndExpression(ctx, lookX, playerMood, '#1C1917');

  if (p.hatStyle === 'glasses') {
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-5.2 + lookX, -20.8, 4.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.2 + lookX, -20.8, 4.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.8 + lookX, -20.8);
    ctx.lineTo(0.8 + lookX, -20.8);
    ctx.stroke();
  }

  // Held Item above head/hands
  if (p.held) {
    drawHeldItem(ctx, 0, -47, p.held, time);
  }

  // Player badge P1..P4
  ctx.fillStyle = p.primaryColor;
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 1.4;
  roundRect(ctx, -14, 26, 28, 15, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFDF9';
  ctx.font = 'bold 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, 0, 37);

  // Emote bubble
  if (p.emoteText) {
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.8;
    const ew = Math.max(58, p.emoteText.length * 7 + 18);
    roundRect(ctx, -ew / 2, -72, ew, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(p.emoteText, 0, -57);
  }

  ctx.restore();
}

function drawProximityPrompts(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  const maxShown = Math.min(2, sim.players.length);
  for (let i = 0; i < maxShown; i++) {
    const p = sim.players[i];
    const target = sim.getNearestInteractiveTarget(p);
    if (!target) continue;

    ctx.save();
    // Subtle golden dashed ring around interactive target
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(target.x, target.y, 44, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const keyHint = p.id === 1 ? 'E' : '↵';
    const label = `[${keyHint}] ${target.prompt}`;
    ctx.font = 'bold 10.5px "Plus Jakarta Sans", sans-serif';
    const w = Math.max(66, ctx.measureText(label).width + 16);
    const px = target.x - w / 2;
    const py = target.y - 46;

    ctx.fillStyle = '#2D1E17';
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.6;
    roundRect(ctx, px, py, w, 20, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.textAlign = 'center';
    ctx.fillText(label, target.x, py + 13.5);
    ctx.restore();
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  for (const pt of sim.particles) {
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.translate(pt.x, pt.y);

    if (pt.kind === 'heart') {
      ctx.beginPath();
      ctx.arc(-2.5, -1, 3, 0, Math.PI * 2);
      ctx.arc(2.5, -1, 3, 0, Math.PI * 2);
      ctx.moveTo(-5.5, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(5.5, 0);
      ctx.fill();
    } else if (pt.kind === 'note') {
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('♪', 0, 0);
    } else if (pt.kind === 'coin') {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (pt.kind === 'sparkle') {
      drawFourPointStar(ctx, 0, 0, pt.size * 1.4, pt.size * 0.5, pt.color);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  for (const ft of sim.floatingTexts) {
    const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function drawScooter(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  if (!sim.scooter.active) return;
  ctx.save();
  ctx.translate(sim.scooter.x, sim.scooter.y);

  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(-18, 12, 8, 0, Math.PI * 2);
  ctx.arc(18, 12, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#16A34A';
  roundRect(ctx, -24, -6, 48, 16, 6);
  ctx.fill();

  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  roundRect(ctx, -28, -24, 26, 20, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFE4C4';
  ctx.beginPath();
  ctx.arc(10, -14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.arc(10, -16, 9, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF3C7';
  roundRect(ctx, -45, -48, 90, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sim.scooter.crateText, 0, -35);

  ctx.restore();
}

function drawSignboardAndAwning(ctx: CanvasRenderingContext2D, sim: CafeWorldSimulation) {
  const drawAwning = (startX: number, endX: number) => {
    const stripeW = 28;
    let idx = 0;
    for (let x = startX; x < endX; x += stripeW) {
      const w = Math.min(stripeW, endX - x);
      ctx.fillStyle = idx % 2 === 0 ? '#B45309' : '#FFFBEB';
      ctx.fillRect(x, 96, w, 20);
      idx++;
    }
  };
  drawAwning(40, 520);
  drawAwning(760, 1040);

  const boardW = 300;
  const boardH = 38;
  const bx = 640 - boardW / 2;
  const by = 82;

  ctx.save();
  ctx.fillStyle = '#3B2316';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  roundRect(ctx, bx, by, boardW, boardH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 17px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  const titleText = sim.persistent.shopName || 'Cà Phê Sữa Phố Nhỏ';
  ctx.fillText(titleText.slice(0, 26), 640, by + 25);
  ctx.restore();
}

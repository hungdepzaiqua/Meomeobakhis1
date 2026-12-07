import { CHARACTER_PROFILES, MAP_HEIGHT, MAP_WIDTH } from './idvData';
import type { ActorEntity, MapId, ObstacleRect } from './idvTypes';
import type { IdvWorldSimulation } from './idvWorld';

const mapCache = new Map<MapId, HTMLCanvasElement>();

let lanternGlowSprite: HTMLCanvasElement | null = null;
function getLanternGlowSprite(): HTMLCanvasElement {
  if (lanternGlowSprite) return lanternGlowSprite;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
  grad.addColorStop(0.42, 'rgba(217, 119, 6, 0.12)');
  grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  lanternGlowSprite = c;
  return c;
}

let redStainSprite: HTMLCanvasElement | null = null;
function getRedStainSprite(): HTMLCanvasElement {
  if (redStainSprite) return redStainSprite;
  const size = 440;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0, 'rgba(220, 38, 38, 0.42)');
  grad.addColorStop(0.55, 'rgba(185, 28, 28, 0.16)');
  grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(half, half);
  g.arc(half, half, half, -0.56, 0.56);
  g.closePath();
  g.fill();
  redStainSprite = c;
  return c;
}

let headlampSprite: HTMLCanvasElement | null = null;
function getHeadlampSprite(): HTMLCanvasElement {
  if (headlampSprite) return headlampSprite;
  const size = 240;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(half, half, 6, half, half, half);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
  grad.addColorStop(0.6, 'rgba(250, 204, 21, 0.08)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(half, half);
  g.arc(half, half, half, -0.34, 0.34);
  g.closePath();
  g.fill();
  headlampSprite = c;
  return c;
}

let vignetteCache: { w: number; h: number; canvas: HTMLCanvasElement } | null = null;
function getVignetteSprite(viewW: number, viewH: number): HTMLCanvasElement {
  const cw = Math.max(1, Math.round(viewW));
  const ch = Math.max(1, Math.round(viewH));
  if (vignetteCache && vignetteCache.w === cw && vignetteCache.h === ch) {
    return vignetteCache.canvas;
  }
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d')!;
  const vig = g.createRadialGradient(
    cw / 2,
    ch / 2,
    Math.min(cw, ch) * 0.34,
    cw / 2,
    ch / 2,
    Math.max(cw, ch) * 0.74,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(136, 19, 75, 1)');
  g.fillStyle = vig;
  g.fillRect(0, 0, cw, ch);
  vignetteCache = { w: cw, h: ch, canvas: c };
  return c;
}

function ensureStaticMapCache(mapId: MapId, obstacles: ObstacleRect[]): HTMLCanvasElement {
  const cached = mapCache.get(mapId);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = MAP_WIDTH;
  off.height = MAP_HEIGHT;
  const ctx = off.getContext('2d')!;

  const tileSize = 100;

  if (mapId === 'sacred_hospital') {
    // Misty emerald-slate cobblestone hospital grounds
    ctx.fillStyle = '#0f161a';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    for (let y = 0; y < MAP_HEIGHT; y += tileSize) {
      for (let x = 0; x < MAP_WIDTH; x += tileSize) {
        const alt = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#131d22' : '#0f181c';
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.045)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // Courtyard avenues
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(1300, 50);
    ctx.lineTo(1300, 1750);
    ctx.moveTo(50, 900);
    ctx.lineTo(2550, 900);
    ctx.stroke();

    // Quadrant zone tints (Garden, Ruins, T-Wall, Shack)
    ctx.fillStyle = 'rgba(20, 83, 45, 0.16)';
    ctx.fillRect(200, 190, 580, 480);
    ctx.fillStyle = 'rgba(15, 118, 110, 0.14)';
    ctx.fillRect(1800, 190, 580, 480);
    ctx.fillStyle = 'rgba(30, 58, 138, 0.14)';
    ctx.fillRect(200, 1140, 580, 460);
    ctx.fillStyle = 'rgba(88, 28, 135, 0.14)';
    ctx.fillRect(1800, 1140, 580, 460);

    // Central Sacred Heart Hospital Floor (x: 960..1640, y: 620..1180)
    ctx.fillStyle = '#18242b';
    ctx.fillRect(960, 620, 680, 560);
    // Checkerboard ward marble tiles inside Hospital
    for (let hy = 640; hy < 1160; hy += 40) {
      for (let hx = 980; hx < 1620; hx += 40) {
        if (((hx / 40) + (hy / 40)) % 2 === 0) {
          ctx.fillStyle = 'rgba(203, 213, 225, 0.05)';
          ctx.fillRect(hx, hy, 40, 40);
        }
      }
    }
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(968, 628, 664, 544);

    // Hospital Red/Emerald Medical Cross Floor Emblem + Goddess Fountain Ring
    ctx.fillStyle = 'rgba(190, 18, 60, 0.16)';
    ctx.fillRect(1265, 725, 70, 350);
    ctx.fillRect(1125, 865, 350, 70);
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1300, 900, 96, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mapId === 'arms_factory') {
    // Industrial steel concrete plates
    ctx.fillStyle = '#10131b';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    for (let y = 0; y < MAP_HEIGHT; y += tileSize) {
      for (let x = 0; x < MAP_WIDTH; x += tileSize) {
        const alt = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#161a24' : '#11151e';
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.05)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
        // Subtle steel plate corner rivets
        ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
        ctx.fillRect(x + 6, y + 6, 3, 3);
        ctx.fillRect(x + tileSize - 9, y + 6, 3, 3);
      }
    }

    // Giant Central Steel Foundry Floor (x: 920..1680, y: 640..1160)
    ctx.fillStyle = '#1b1d28';
    ctx.fillRect(920, 640, 760, 520);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(940, 660, 720, 480);

    // Hazard Amber floor runner + Forge Ember Ring
    ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
    ctx.fillRect(1260, 660, 80, 480);
    for (let hy = 670; hy < 1130; hy += 36) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.fillRect(1268, hy, 18, 12);
      ctx.fillRect(1314, hy, 18, 12);
    }
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1300, 900, 125, 0, Math.PI * 2);
    ctx.stroke();

    // Quadrant zone tints
    ctx.fillStyle = 'rgba(120, 53, 15, 0.16)';
    ctx.fillRect(220, 220, 620, 500);
    ctx.fillStyle = 'rgba(51, 65, 85, 0.18)';
    ctx.fillRect(1780, 220, 580, 480);
  } else if (mapId === 'moonlit_park') {
    // Deep indigo carnival ground
    ctx.fillStyle = '#0e1222';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    for (let y = 0; y < MAP_HEIGHT; y += tileSize) {
      for (let x = 0; x < MAP_WIDTH; x += tileSize) {
        const alt = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#13182e' : '#0e1324';
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.055)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // North Bank Two-Story Circus Tent Floor (x: 1020..1580, y: 360..660)
    ctx.fillStyle = '#25142b';
    ctx.fillRect(1020, 360, 560, 300);
    for (let sx = 1040; sx < 1560; sx += 52) {
      ctx.fillStyle = ((sx - 1040) / 52) % 2 === 0 ? 'rgba(190, 18, 60, 0.26)' : 'rgba(250, 204, 21, 0.12)';
      ctx.fillRect(sx, 380, 52, 260);
    }

    // South Bank Merry-Go-Round Plaza (x: 1020..1580, y: 1140..1460)
    ctx.fillStyle = '#1b1834';
    ctx.fillRect(1020, 1140, 560, 320);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1300, 1300, 125, 0, Math.PI * 2);
    ctx.stroke();
    // Carousel spoke lines & marquee bulb dots
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.18)';
    ctx.lineWidth = 2;
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(1300, 1300);
      ctx.lineTo(1300 + Math.cos(ang) * 124, 1300 + Math.sin(ang) * 124);
      ctx.stroke();
      ctx.fillStyle = a % 2 === 0 ? '#fde047' : '#fb7185';
      ctx.beginPath();
      ctx.arc(1300 + Math.cos(ang) * 125, 1300 + Math.sin(ang) * 125, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3 Wooden Bridges across Moonlit River gaps
    const bridgeX = [
      { x: 420, w: 200 },
      { x: 1180, w: 240 },
      { x: 1980, w: 200 },
    ];
    for (const br of bridgeX) {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(br.x, 838, br.w, 124);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.strokeRect(br.x, 838, br.w, 124);
      ctx.strokeStyle = '#2e1b0e';
      ctx.lineWidth = 2;
      for (let py = 852; py < 956; py += 16) {
        ctx.beginPath();
        ctx.moveTo(br.x + 4, py);
        ctx.lineTo(br.x + br.w - 4, py);
        ctx.stroke();
      }
    }
  } else {
    // Red Church (default)
    ctx.fillStyle = '#12131f';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    for (let y = 0; y < MAP_HEIGHT; y += tileSize) {
      for (let x = 0; x < MAP_WIDTH; x += tileSize) {
        const alt = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#151725' : '#11121d';
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // Soft misty zone tints
    ctx.fillStyle = 'rgba(20, 46, 38, 0.26)';
    ctx.fillRect(180, 180, 680, 500);
    ctx.fillStyle = 'rgba(46, 28, 62, 0.24)';
    ctx.fillRect(1740, 180, 660, 500);
    ctx.fillStyle = 'rgba(42, 34, 24, 0.24)';
    ctx.fillRect(180, 1120, 680, 500);
    ctx.fillStyle = 'rgba(64, 20, 34, 0.22)';
    ctx.fillRect(1740, 1120, 660, 500);

    // Central Red Church floor (x: 1000..1600, y: 660..1140)
    ctx.fillStyle = '#1e1622';
    ctx.fillRect(1000, 660, 600, 480);
    // Stained-glass sunbeams inside nave
    ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
    ctx.fillRect(1040, 740, 140, 90);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.08)';
    ctx.fillRect(1420, 960, 140, 90);
    // Crimson wedding aisle carpet
    ctx.fillStyle = '#4c1422';
    ctx.fillRect(1254, 692, 92, 416);
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2;
    ctx.strokeRect(1258, 696, 84, 408);

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.07)';
    ctx.lineWidth = 36;
    ctx.beginPath();
    ctx.moveTo(1300, 50);
    ctx.lineTo(1300, 660);
    ctx.moveTo(1300, 1140);
    ctx.lineTo(1300, 1750);
    ctx.moveTo(50, 900);
    ctx.lineTo(1000, 900);
    ctx.moveTo(1600, 900);
    ctx.lineTo(2550, 900);
    ctx.stroke();
  }

  // Render static Obstacles
  for (const obs of obstacles) {
    if (obs.kind === 'bush') {
      ctx.fillStyle = '#132a21';
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 18);
      ctx.fill();
      ctx.strokeStyle = '#1f4d3b';
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }

    if (obs.kind === 'water') {
      const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
      grad.addColorStop(0, '#0c2444');
      grad.addColorStop(0.5, '#133a68');
      grad.addColorStop(1, '#0a1f3a');
      ctx.fillStyle = grad;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1.5;
      for (let wx = obs.x + 28; wx < obs.x + obs.w - 30; wx += 56) {
        ctx.beginPath();
        ctx.moveTo(wx, obs.y + 32);
        ctx.lineTo(wx + 24, obs.y + 32);
        ctx.moveTo(wx + 12, obs.y + 72);
        ctx.lineTo(wx + 36, obs.y + 72);
        ctx.stroke();
      }
      continue;
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);

    if (obs.kind === 'wall' || obs.kind === 'ruin') {
      const wallBase =
        mapId === 'sacred_hospital'
          ? obs.kind === 'wall'
            ? '#1e2f36'
            : '#27353d'
          : mapId === 'arms_factory'
            ? obs.kind === 'wall'
              ? '#232736'
              : '#2d292a'
            : obs.kind === 'wall'
              ? '#1e2130'
              : '#2a2638';
      const wallTop =
        mapId === 'sacred_hospital'
          ? '#365863'
          : mapId === 'arms_factory'
            ? '#475569'
            : '#3b3650';
      ctx.fillStyle = wallBase;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.fillStyle = wallTop;
      ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, Math.max(4, Math.min(8, obs.h - 4)));
      ctx.strokeStyle = '#090910';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    } else if (obs.kind === 'pillar') {
      ctx.fillStyle =
        mapId === 'sacred_hospital'
          ? '#243c44'
          : mapId === 'arms_factory'
            ? '#334155'
            : '#322b40';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle =
        mapId === 'sacred_hospital'
          ? '#5eead4'
          : mapId === 'arms_factory'
            ? '#94a3b8'
            : '#524768';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6);
    } else if (obs.kind === 'grave') {
      ctx.fillStyle = '#393e4d';
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.moveTo(obs.x + obs.w / 2, obs.y + 5);
      ctx.lineTo(obs.x + obs.w / 2, obs.y + obs.h - 5);
      ctx.stroke();
    } else if (obs.kind === 'crate') {
      ctx.fillStyle = mapId === 'sacred_hospital' ? '#364152' : '#4a3222';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = mapId === 'sacred_hospital' ? '#64748b' : '#785136';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x + 2, obs.y + 2, obs.w - 4, obs.h - 4);
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y);
      ctx.lineTo(obs.x + obs.w, obs.y + obs.h);
      ctx.stroke();
    }
  }

  mapCache.set(mapId, off);
  return off;
}

export function renderIdvWorld(
  ctx: CanvasRenderingContext2D,
  world: IdvWorldSimulation,
  viewW: number,
  viewH: number,
  nowMs: number,
) {
  const t = nowMs / 1000;
  const shakeX = world.screenShake > 0 ? (Math.random() - 0.5) * world.screenShake : 0;
  const shakeY = world.screenShake > 0 ? (Math.random() - 0.5) * world.screenShake : 0;
  const camX = Math.max(0, Math.min(MAP_WIDTH - viewW, world.cameraX)) + shakeX;
  const camY = Math.max(0, Math.min(MAP_HEIGHT - viewH, world.cameraY)) + shakeY;

  ctx.fillStyle = '#090910';
  ctx.fillRect(0, 0, viewW, viewH);

  ctx.save();
  ctx.translate(-camX, -camY);

  // 1. Blit pre-rendered static map region within camera viewport
  const staticMap = ensureStaticMapCache(world.mapId, world.obstacles);
  const sx = Math.max(0, Math.floor(camX));
  const sy = Math.max(0, Math.floor(camY));
  const sw = Math.min(MAP_WIDTH - sx, Math.ceil(viewW) + 4);
  const sh = Math.min(MAP_HEIGHT - sy, Math.ceil(viewH) + 4);
  if (sw > 0 && sh > 0) {
    ctx.drawImage(staticMap, sx, sy, sw, sh, sx, sy, sw, sh);
  }

  // 2. Flickering Amber Manor Lanterns (pre-baked sprite, zero per-frame gradient allocation!)
  const lanternSprite = getLanternGlowSprite();
  ctx.fillStyle = '#fbbf24';
  for (let i = 0; i < world.lanterns.length; i++) {
    const l = world.lanterns[i];
    if (
      l.x + l.radius < camX ||
      l.x - l.radius > camX + viewW ||
      l.y + l.radius < camY ||
      l.y - l.radius > camY + viewH
    ) {
      continue;
    }
    const r = l.radius * (0.93 + Math.sin(t * 6.5 + i * 1.7) * 0.07);
    ctx.drawImage(lanternSprite, l.x - r, l.y - r, r * 2, r * 2);
    ctx.beginPath();
    ctx.arc(l.x, l.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Windows (vaultable stone sills with warm wood frame)
  for (const w of world.windows) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.fillRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
  }

  // 4. Pallets (upright, dropping, dropped across gap, breaking)
  for (const p of world.pallets) {
    if (p.state === 'broken') {
      ctx.fillStyle = 'rgba(120, 81, 54, 0.35)';
      ctx.fillRect(p.x + 6, p.y + 6, 12, 8);
      ctx.fillRect(p.x + p.w - 18, p.y + p.h - 14, 14, 8);
      continue;
    }
    if (p.state === 'up') {
      ctx.save();
      ctx.fillStyle = '#925e34';
      ctx.strokeStyle = '#fcd34d';
      ctx.lineWidth = 2;
      if (p.orientation === 'h') {
        ctx.fillRect(p.x - 6, p.y + 6, 12, p.h - 12);
        ctx.strokeRect(p.x - 6, p.y + 6, 12, p.h - 12);
      } else {
        ctx.fillRect(p.x + 6, p.y - 6, p.w - 12, 12);
        ctx.strokeRect(p.x + 6, p.y - 6, p.w - 12, 12);
      }
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = p.state === 'breaking' ? '#7f1d1d' : '#784826';
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      ctx.strokeStyle = p.state === 'breaking' ? '#f87171' : '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      ctx.strokeStyle = '#3f2310';
      if (p.w > p.h) {
        for (let sxOff = 12; sxOff < p.w - 8; sxOff += 14) {
          ctx.beginPath();
          ctx.moveTo(p.x + sxOff, p.y + 3);
          ctx.lineTo(p.x + sxOff, p.y + p.h - 3);
          ctx.stroke();
        }
      } else {
        for (let syOff = 12; syOff < p.h - 8; syOff += 14) {
          ctx.beginPath();
          ctx.moveTo(p.x + 3, p.y + syOff);
          ctx.lineTo(p.x + p.w - 3, p.y + syOff);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 5. 1v4 Mode Props (Ciphers, Rocket Chairs, Exit Gates, Hatch)
  if (world.mode === '1v4') {
    for (const cip of world.ciphers) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cip.x, cip.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = cip.decoded ? '#38bdf8' : '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (cip.progress > 0 && !cip.decoded) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cip.x, cip.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cip.progress);
        ctx.stroke();
      }
      ctx.strokeStyle = cip.decoded ? '#38bdf8' : '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cip.x, cip.y - 10);
      ctx.lineTo(cip.x, cip.y - 38);
      ctx.stroke();
      ctx.fillStyle = cip.decoded ? '#38bdf8' : cip.beingDecodedBy.length > 0 ? '#fde047' : '#ef4444';
      ctx.beginPath();
      ctx.arc(cip.x, cip.y - 40, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ch of world.chairs) {
      ctx.save();
      ctx.fillStyle = ch.occupiedBy ? '#7f1d1d' : '#3b1d28';
      ctx.strokeStyle = ch.occupiedBy ? '#f87171' : '#9f1239';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ch.x - 16, ch.y - 16, 32, 32, 6);
      ctx.fill();
      ctx.stroke();
      if (ch.occupiedBy) {
        const pct = Math.max(0, ch.countdown / ch.maxCountdown);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ch.x, ch.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const g of world.exitGates) {
      ctx.save();
      ctx.fillStyle = g.open ? 'rgba(34, 197, 94, 0.28)' : g.powered ? 'rgba(250, 204, 21, 0.25)' : 'rgba(51, 65, 85, 0.7)';
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeStyle = g.open ? '#4ade80' : g.powered ? '#facc15' : '#475569';
      ctx.lineWidth = 3;
      ctx.strokeRect(g.x, g.y, g.w, g.h);
      ctx.fillStyle = g.open ? '#22c55e' : g.powered ? '#facc15' : '#64748b';
      ctx.beginPath();
      ctx.arc(g.switchX, g.switchY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = world.hatch.open ? '#1e1b4b' : '#18181b';
    ctx.strokeStyle = world.hatch.open ? '#facc15' : '#3f3f46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(world.hatch.x - 22, world.hatch.y - 22, 44, 44, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5b. Supply Chests
  for (const ch of world.chests) {
    ctx.save();
    ctx.translate(ch.x, ch.y);
    if (!ch.opened) {
      const pulse = 0.75 + Math.sin(t * 4) * 0.25;
      ctx.fillStyle = `rgba(251, 191, 36, ${(0.16 * pulse).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = ch.opened ? '#1c1917' : '#78350f';
    ctx.strokeStyle = ch.opened ? '#57534e' : '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -11, 28, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ch.opened ? '#44403c' : '#fde047';
    ctx.fillRect(-14, -2, 28, 3);
    ctx.restore();
  }

  // 5c. Crimson Sprint Scratch Marks (2 batched stroke passes -> zero per-mark save/restore!)
  const localActor = world.getLocalActor();
  if (localActor?.role === 'hunter' && world.scratchMarks.length > 0) {
    ctx.lineWidth = 2.5;
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass === 0 ? 'rgba(244, 63, 94, 0.78)' : 'rgba(244, 63, 94, 0.34)';
      ctx.beginPath();
      for (const sm of world.scratchMarks) {
        const isBright = sm.life > sm.maxLife * 0.5;
        if ((pass === 0 && !isBright) || (pass === 1 && isBright)) continue;
        const c = Math.cos(sm.angle);
        const s = Math.sin(sm.angle);
        ctx.moveTo(sm.x + (-7 * c - -4 * s), sm.y + (-7 * s + -4 * c));
        ctx.lineTo(sm.x + (8 * c - -2 * s), sm.y + (8 * s + -2 * c));
        ctx.moveTo(sm.x + (-5 * c - 2 * s), sm.y + (-5 * s + 2 * c));
        ctx.lineTo(sm.x + (10 * c - 4 * s), sm.y + (10 * s + 4 * c));
      }
      ctx.stroke();
    }
  }

  // 6. Perfumer Euphoria Ghost Clones
  for (const actor of world.actors) {
    if (actor.perfumeSnapshot) {
      const s = actor.perfumeSnapshot;
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.timer / 4));
      ctx.stroke();
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 7. Geisha Swallowtail Butterflies
  for (const bf of world.butterflies) {
    const wing = Math.sin(t * 14) * 5;
    ctx.save();
    ctx.translate(bf.x, bf.y);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(-7, 0, 8 + wing * 0.3, 12, -0.3, 0, Math.PI * 2);
    ctx.ellipse(7, 0, 8 + wing * 0.3, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7b. Expanding Pulse Rings
  for (const pe of world.pulseEffects) {
    const progress = 1 - Math.max(0, pe.life / pe.maxLife);
    const radius = Math.max(12, pe.maxRadius * progress);
    const alpha = Math.max(0, pe.life / pe.maxLife) * 0.8;
    ctx.save();
    ctx.strokeStyle = pe.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(pe.x, pe.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.18;
    ctx.fillStyle = pe.color;
    ctx.fill();
    ctx.restore();
  }

  // 7c. Ripper Foggy Blade Projectiles
  for (const fb of world.fogBlades) {
    const ang = Math.atan2(fb.vy, fb.vx);
    ctx.save();
    ctx.translate(fb.x, fb.y);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fda4af';
    ctx.fillStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-6, 0, 22, -0.9, 0.9);
    ctx.quadraticCurveTo(6, 0, -6 + Math.cos(-0.9) * 22, Math.sin(-0.9) * 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 8. Hunter Red Light Stain (Pre-baked sprite rotated cleanly!)
  const hunter = world.getHunter();
  if (hunter) {
    const stain = getRedStainSprite();
    const angle = Math.atan2(hunter.facingY, hunter.facingX);
    ctx.save();
    ctx.translate(hunter.x, hunter.y);
    ctx.rotate(angle);
    ctx.drawImage(stain, -220, -220, 440, 440);
    ctx.restore();
  }

  // 9. Actors sorted by Y for crisp 2.5D overlap
  const sortedActors = [...world.actors]
    .filter((a) => a.state !== 'eliminated' && a.state !== 'escaped')
    .sort((a, b) => a.y - b.y);

  for (const actor of sortedActors) {
    drawStitchedDollCharacter(ctx, actor, hunter, localActor, t);
  }

  // 10. Stealth Bushes canopy
  for (const obs of world.obstacles) {
    if (obs.kind !== 'bush') continue;
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#143326';
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 18);
    ctx.fill();
    ctx.strokeStyle = '#245843';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 11. Particles
  for (const p of world.particles) {
    if (!p.active) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 12. Floating Notices
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
  for (const n of world.notices) {
    const alpha = Math.min(1, n.life / 0.45);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(11, 11, 18, 0.8)';
    const w = ctx.measureText(n.text).width + 18;
    ctx.beginPath();
    ctx.roundRect(n.x - w / 2, n.y - 16, w, 24, 6);
    ctx.fill();
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y + 1);
    ctx.restore();
  }

  ctx.restore();

  // 13. Terror Radius Screen-Edge Vignette (cached sprite, zero per-frame gradient!)
  if (world.terrorLevel > 0.05 && localActor?.role === 'survivor') {
    const pulse = 0.78 + Math.sin(t * (6 + world.terrorLevel * 12)) * 0.22;
    const intensity = Math.min(0.55, world.terrorLevel * 0.44 * pulse);
    const vigSprite = getVignetteSprite(viewW, viewH);
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.drawImage(vigSprite, 0, 0, viewW, viewH);
    ctx.restore();
  }

  // 14. Clean Corner Minimap
  drawMinimap(ctx, world, viewW, viewH);
}

function drawAnimatedLimbs(
  ctx: CanvasRenderingContext2D,
  isMoving: boolean,
  walkPhase: number,
  legColor: string,
  bootColor: string,
  armColor: string,
  gloveColor: string,
  scale = 1,
) {
  const swing = isMoving ? Math.sin(walkPhase) * 5.5 * scale : 0;
  const armSwing = isMoving ? -Math.sin(walkPhase) * 4.5 * scale : 0;

  // Stride Legs + Boots
  ctx.fillStyle = legColor;
  ctx.beginPath();
  ctx.roundRect(-7 * scale, 9 * scale + swing * 0.4, 5 * scale, 10 * scale, 2);
  ctx.roundRect(2 * scale, 9 * scale - swing * 0.4, 5 * scale, 10 * scale, 2);
  ctx.fill();

  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.ellipse(-4.5 * scale, 19 * scale + swing * 0.5, 4 * scale, 2.6 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(4.5 * scale, 19 * scale - swing * 0.5, 4 * scale, 2.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Articulated Arms
  ctx.strokeStyle = armColor;
  ctx.lineWidth = 4.2 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10 * scale, -4 * scale);
  ctx.lineTo(-14 * scale, 5 * scale + armSwing * 0.55);
  ctx.moveTo(10 * scale, -4 * scale);
  ctx.lineTo(14 * scale, 5 * scale - armSwing * 0.55);
  ctx.stroke();

  ctx.fillStyle = gloveColor;
  ctx.beginPath();
  ctx.arc(-14 * scale, 5.5 * scale + armSwing * 0.55, 2.6 * scale, 0, Math.PI * 2);
  ctx.arc(14 * scale, 5.5 * scale - armSwing * 0.55, 2.6 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawStitchedDollCharacter(
  ctx: CanvasRenderingContext2D,
  actor: ActorEntity,
  hunter: ActorEntity,
  localActor: ActorEntity | undefined,
  t: number,
) {
  const isMoving = Math.hypot(actor.vx, actor.vy) > 15;
  const bob =
    actor.vaultTimer > 0
      ? Math.sin((actor.vaultTimer / actor.vaultDuration) * Math.PI) * -14
      : isMoving
        ? Math.abs(Math.sin(actor.walkPhase)) * -4.2
        : Math.sin(t * 2.5 + actor.slotIndex) * 1.2;

  ctx.save();
  ctx.translate(actor.x, actor.y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 16, actor.role === 'hunter' ? 21 : 17, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Local player ring highlight
  if (localActor && actor.id === localActor.id) {
    ctx.strokeStyle =
      actor.role === 'hunter' ? 'rgba(248, 113, 113, 0.78)' : 'rgba(250, 204, 21, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 4, actor.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Prospector Volumetric Headlamp Beam Cone
  if (actor.characterId === 'prospector' && (actor.state === 'healthy' || actor.state === 'injured')) {
    const faceAng = Math.atan2(actor.facingY, actor.facingX);
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(faceAng);
    ctx.drawImage(getHeadlampSprite(), -120, -120, 240, 240);
    ctx.restore();
  }

  // Active Hunter attack slash arc!
  if (actor.role === 'hunter' && (actor.attackPhase === 'windup' || actor.attackPhase === 'active')) {
    const faceAngle = Math.atan2(actor.facingY, actor.facingX);
    ctx.strokeStyle = actor.attackPhase === 'active' ? '#f43f5e' : 'rgba(251, 113, 133, 0.58)';
    ctx.lineWidth = actor.attackPhase === 'active' ? 6.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 72, faceAngle - 0.78, faceAngle + 0.78);
    ctx.stroke();
  }

  // Strict 2.0s Recovery / Stun Circular Ring
  if (actor.role === 'hunter' && (actor.attackPhase === 'recovery' || actor.stunTimer > 0)) {
    const ratio =
      actor.stunTimer > 0
        ? Math.min(1, actor.stunTimer / 2.5)
        : Math.min(1, actor.attackTimer / 2.0);
    ctx.strokeStyle = actor.stunTimer > 0 ? '#fbbf24' : '#fb7185';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, actor.radius + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
  }

  ctx.translate(0, bob);

  // Stealth transparency for Ripper
  if (actor.role === 'hunter' && actor.stealthTimer > 0) {
    ctx.globalAlpha = localActor?.role === 'hunter' ? 0.62 : 0.34;
  }

  if (actor.role === 'hunter') {
    if (actor.characterId === 'ripper') {
      // === THE RIPPER (Jack) - Tall Layered Trenchcoat + Masquerade Hat + 3 Scissor Claws ===
      drawAnimatedLimbs(ctx, isMoving, actor.walkPhase, '#0f172a', '#020617', '#1e293b', '#94a3b8', 1.12);

      // Billowing dark Victorian trenchcoat tails
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-16, 17);
      ctx.lineTo(-11, -11);
      ctx.lineTo(11, -11);
      ctx.lineTo(16, 17);
      ctx.quadraticCurveTo(0, 13, -16, 17);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Coat lapels & Crimson Cravat
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(-3, 2);
      ctx.lineTo(3, 2);
      ctx.lineTo(10, -10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-3.5, -9, 7, 13);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-1.5, -5, 3, 3);

      // Porcelain Pale Mask Head
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, -19, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Tall Victorian Stitched Top Hat + Crimson Band
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(-16, -29, 32, 4.5, 2);
      ctx.fill();
      ctx.fillRect(-10, -45, 20, 17);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-10, -45, 20, 17);
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-10, -33, 20, 3.5);

      // Hollow Glowing Eye Slits
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-7, -20, 4.5, 2.4);
      ctx.fillRect(2.5, -20, 4.5, 2.4);

      // 3 Long Gleaming Fog-Wrapped Scissor Claws
      const clawAng = Math.atan2(actor.facingY, actor.facingX);
      ctx.save();
      ctx.translate(Math.cos(clawAng) * 15, Math.sin(clawAng) * 15 - 3);
      ctx.rotate(clawAng + (actor.attackPhase === 'recovery' ? -0.82 : 0.16));
      ctx.strokeStyle = actor.stealthTimer > 0 ? '#fda4af' : '#f8fafc';
      ctx.lineWidth = 2.2;
      for (const offset of [-4.5, 0, 4.5]) {
        ctx.beginPath();
        ctx.moveTo(0, offset);
        ctx.lineTo(20, offset * 0.7);
        ctx.stroke();
      }
      ctx.restore();
    } else if (actor.characterId === 'wu_chang') {
      // === WU CHANG (White / Black Guard) - Ceremonial Qing Robe + Talisman Hat + 8-Ribbed Umbrella ===
      const isWhite = actor.wuChangForm === 'white';
      drawAnimatedLimbs(
        ctx,
        isMoving,
        actor.walkPhase,
        isWhite ? '#cbd5e1' : '#18181b',
        '#09090b',
        isWhite ? '#f1f5f9' : '#18181b',
        isWhite ? '#e2e8f0' : '#4c0519',
        1.12,
      );

      // Flowing Qing Robe
      ctx.fillStyle = isWhite ? '#f1f5f9' : '#111116';
      ctx.beginPath();
      ctx.moveTo(-17, 17);
      ctx.lineTo(-11, -11);
      ctx.lineTo(11, -11);
      ctx.lineTo(17, 17);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isWhite ? '#64748b' : '#e11d48';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Imperial Sash & Jade Waist Token
      ctx.fillStyle = isWhite ? '#334155' : '#9f1239';
      ctx.fillRect(-10, -4, 20, 5);
      ctx.fillStyle = isWhite ? '#5eead4' : '#facc15';
      ctx.beginPath();
      ctx.arc(0, 4, 3, 0, Math.PI * 2);
      ctx.fill();

      // Head + Long Side Locks
      ctx.fillStyle = isWhite ? '#f8fafc' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, -19, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tall Ceremonial Wu Chang Hat + Crimson/Gold Talisman
      ctx.fillStyle = isWhite ? '#f8fafc' : '#09090b';
      ctx.beginPath();
      ctx.moveTo(-10, -27);
      ctx.lineTo(-7, -48);
      ctx.lineTo(7, -48);
      ctx.lineTo(10, -27);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isWhite ? '#475569' : '#eab308';
      ctx.stroke();
      ctx.fillStyle = isWhite ? '#0f172a' : '#f43f5e';
      ctx.fillRect(-3.5, -43, 7, 11);

      // Eyes
      ctx.fillStyle = isWhite ? '#0f172a' : '#ef4444';
      ctx.beginPath();
      ctx.arc(-4.5, -19, 2.2, 0, Math.PI * 2);
      ctx.arc(4.5, -19, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // 8-Ribbed Spirit Umbrella
      const uAng = Math.atan2(actor.facingY, actor.facingX);
      ctx.save();
      ctx.translate(Math.cos(uAng) * 15, Math.sin(uAng) * 15 - 4);
      ctx.rotate(uAng + (actor.attackPhase === 'recovery' ? -0.85 : 0.25));
      ctx.strokeStyle = isWhite ? '#0f172a' : '#f8fafc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
      ctx.fillStyle = isWhite ? '#cbd5e1' : '#9f1239';
      ctx.beginPath();
      ctx.arc(17, 0, 12, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isWhite ? '#334155' : '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    } else {
      // === GEISHA (Michiko) - Layered Kimono + Golden Obi Bow + Kanzashi + Fan ===
      const isPrajna = actor.geishaForm === 'prajna';
      const sleeveWave = Math.sin(t * 7 + actor.walkPhase) * 2.5;
      drawAnimatedLimbs(
        ctx,
        isMoving,
        actor.walkPhase,
        '#4c0519',
        '#09090b',
        isPrajna ? '#881337' : '#be123c',
        '#ffe4e6',
        1.12,
      );

      // Flowing Kimono Sleeves
      ctx.fillStyle = isPrajna ? '#4c0519' : '#881337';
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-21, 5 + sleeveWave);
      ctx.lineTo(-14, 13 + sleeveWave);
      ctx.lineTo(-7, 2);
      ctx.moveTo(10, -8);
      ctx.lineTo(21, 5 - sleeveWave);
      ctx.lineTo(14, 13 - sleeveWave);
      ctx.lineTo(7, 2);
      ctx.fill();

      // Main Layered Kimono + Crimson Pleats
      ctx.fillStyle = isPrajna ? '#7f1d1d' : '#9f1239';
      ctx.beginPath();
      ctx.moveTo(-16, 16);
      ctx.lineTo(-10, -10);
      ctx.lineTo(10, -10);
      ctx.lineTo(16, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Golden Brocade Obi Sash & Bow
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-10, -3, 20, 5.5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-3.5, -4, 7, 7);

      // Geisha White Porcelain Face
      ctx.fillStyle = isPrajna ? '#fee2e2' : '#fff1f2';
      ctx.beginPath();
      ctx.arc(0, -19, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Twin Traditional Updo Buns + Rose Kanzashi Hairpins
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, -24, 11.5, Math.PI, 0);
      ctx.arc(-11, -24, 4.5, 0, Math.PI * 2);
      ctx.arc(11, -24, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(-10, -26, 3.6, 0, Math.PI * 2);
      ctx.arc(10, -26, 3.6, 0, Math.PI * 2);
      ctx.fill();

      if (isPrajna) {
        // Dramatic Prajna Horns & Scarlet Eyes
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-8, -29);
        ctx.lineTo(-13, -39);
        ctx.lineTo(-3, -30);
        ctx.moveTo(8, -29);
        ctx.lineTo(13, -39);
        ctx.lineTo(3, -30);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-6.5, -20, 4.2, 2.6);
        ctx.fillRect(2.3, -20, 4.2, 2.6);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(-4.5, -18, 2, 0, Math.PI * 2);
        ctx.arc(4.5, -18, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(-2, -13, 4, 1.8);
      }

      // Golden-Ribbed Geisha Fan
      const fanAngle = Math.atan2(actor.facingY, actor.facingX);
      ctx.save();
      ctx.translate(Math.cos(fanAngle) * 15, Math.sin(fanAngle) * 15 - 4);
      ctx.rotate(fanAngle + (actor.attackPhase === 'recovery' ? -0.92 : 0.3));
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 15, -0.58, 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // === SURVIVOR STITCHED DOLLS (Upgraded Multi-Layered Models) ===
    const profile = CHARACTER_PROFILES[actor.characterId];
    const bodyColor = actor.state === 'downed' ? '#475569' : profile.primaryColor;
    const accent = profile.accentColor;

    // Animated Stride Legs & Swinging Arms
    drawAnimatedLimbs(
      ctx,
      isMoving,
      actor.walkPhase,
      '#1e293b',
      '#09090b',
      bodyColor,
      '#d6c7ba',
      0.98,
    );

    // Tailored Cloak / Coat Torso with Lapels & Stitched Seam
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.roundRect(-11.5, -8, 23, 22, 7);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Vertical yarn stitch seam on coat
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.setLineDash([]);

    // Mercenary Moss Scarf Tail
    if (actor.characterId === 'mercenary') {
      const flap = Math.sin(t * 7 + actor.walkPhase) * 3;
      ctx.fillStyle = '#65a30d';
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(6, -8);
      ctx.lineTo(8, -2);
      ctx.lineTo(-8, -2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(-10, 7 + flap);
      ctx.lineTo(-4, 8 + flap);
      ctx.closePath();
      ctx.fill();
    }

    // Doll Head (crafted yarn/cloth sphere + warm hair)
    ctx.fillStyle = '#e7d7c9';
    ctx.beginPath();
    ctx.arc(0, -17, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Characteristic Hair / Headgear / Props
    if (actor.characterId === 'perfumer') {
      // Dark bob hair + Velvet Beret + Floating Veil Ribbon + Crystal Flacon
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.arc(0, -21, 11.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.ellipse(0, -25.5, 14.5, 5.2, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8b4fe';
      ctx.beginPath();
      ctx.roundRect(10.5, -2, 6.5, 10, 2);
      ctx.fill();
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(12, -5, 3.5, 3);
    } else if (actor.characterId === 'doctor') {
      // Chestnut bangs + Medical Cap w/ Red Cross + Syringe
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(0, -21, 11.2, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(-9, -30, 18, 8, 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-1.5, -28.5, 3, 5);
      ctx.fillRect(-2.5, -27.5, 5, 3);
      // Handheld glowing syringe
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(12, 3);
      ctx.lineTo(18, -5);
      ctx.stroke();
    } else if (actor.characterId === 'mercenary') {
      // Olive Hood + Metallic Spiked Elbow Pads
      ctx.strokeStyle = '#3f6212';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.arc(0, -17, 12.6, Math.PI * 0.88, Math.PI * 2.12);
      ctx.stroke();
      ctx.fillStyle = '#bef264';
      ctx.beginPath();
      ctx.roundRect(-16, -2, 5, 8, 2);
      ctx.roundRect(11, -2, 5, 8, 2);
      ctx.fill();
    } else if (actor.characterId === 'seer') {
      // Deep Indigo Hood + Gold Rune Rim + White Eye-Blindfold
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -17, 12.6, Math.PI * 0.85, Math.PI * 2.15);
      ctx.stroke();
      ctx.fillStyle = '#eff6ff';
      ctx.fillRect(-10, -20.5, 20, 5);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(-2, -19.5, 4, 3);
    } else if (actor.characterId === 'prospector') {
      // Miner Helmet w/ Glowing Brass Headlamp + Horseshoe Magnet
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(0, -22, 12, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, -22);
      ctx.lineTo(13, -22);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -25.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(13, 3, 4.5, Math.PI * 0.9, 0.1);
      ctx.stroke();
    }

    // Iconic Identity V Stitched Button Eyes ('X')
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-6.2, -19);
    ctx.lineTo(-2.2, -15);
    ctx.moveTo(-2.2, -19);
    ctx.lineTo(-6.2, -15);
    ctx.moveTo(2.2, -19);
    ctx.lineTo(6.2, -15);
    ctx.moveTo(6.2, -19);
    ctx.lineTo(2.2, -15);
    ctx.stroke();

    // Seer Companion White Owl (detailed wings + beak + active shield aura!)
    if (actor.characterId === 'seer' && (actor.state === 'healthy' || actor.state === 'injured')) {
      const shieldOn = actor.owlShieldTimer > 0;
      const ox = shieldOn ? Math.cos(t * 6.5) * 20 : 17;
      const oy = shieldOn ? Math.sin(t * 6.5) * 20 - 6 : -27 + Math.sin(t * 3.8) * 3;
      const flap = Math.sin(t * 14) * 4;
      if (shieldOn) {
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -2, actor.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(ox - 5, oy - flap * 0.3, 4.5, 2.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(ox + 5, oy - flap * 0.3, 4.5, 2.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(ox, oy, 5.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox - 1, oy, 2, 2);
    }

    // Slowed by Wu Chang Bell / Prospector Magnet
    if (actor.magnetSlowTimer > 0) {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 2, actor.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Terror Heartbeat Icon glowing inside chest when Hunter is close!
    if (hunter) {
      const dist = Math.hypot(hunter.x - actor.x, hunter.y - actor.y);
      if (dist < 420 && (actor.state === 'healthy' || actor.state === 'injured')) {
        const beat = 1 + Math.sin(t * (10 + (1 - dist / 420) * 14)) * 0.28;
        ctx.save();
        ctx.translate(0, 2);
        ctx.scale(beat, beat);
        ctx.fillStyle = dist < 210 ? '#f43f5e' : '#a855f7';
        ctx.beginPath();
        ctx.arc(-2.5, -1, 3, 0, Math.PI * 2);
        ctx.arc(2.5, -1, 3, 0, Math.PI * 2);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Attached Swallowtail Butterfly Mark above Marked Survivors
  if (actor.role === 'survivor' && actor.butterflyAttachedTimer > 0) {
    const orbitX = Math.cos(t * 5) * 14;
    const orbitY = -36 + Math.sin(t * 7) * 3;
    const wing = Math.sin(t * 18) * 3;
    ctx.save();
    ctx.translate(orbitX, orbitY);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 4 + wing * 0.25, 6, -0.3, 0, Math.PI * 2);
    ctx.ellipse(4, 0, 4 + wing * 0.25, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Geisha Dash Lock indicator ring around marked target
  if (
    actor.role === 'survivor' &&
    hunter &&
    hunter.geishaDashTargetActorId === actor.id &&
    hunter.geishaDashTimer > 0
  ) {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, actor.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Name & Status label above character
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const hpTag =
    actor.role === 'survivor'
      ? actor.state === 'downed'
        ? ' [Gục]'
        : actor.health === 1
          ? ' [Bị Thương]'
          : ''
      : actor.beingStaredAt
        ? ' [Bị Nhìn Mặt]'
        : '';
  ctx.fillStyle = 'rgba(11, 11, 18, 0.74)';
  const label = `${actor.name}${hpTag}`;
  const tw = ctx.measureText(label).width + 10;
  ctx.fillRect(-tw / 2, -48, tw, 16);
  ctx.fillStyle = actor.role === 'hunter' ? '#fca5a5' : actor.health === 1 ? '#fcd34d' : '#f1f5f9';
  ctx.fillText(label, 0, -36);

  // Quick Chat Bubble
  if (actor.quickChatText) {
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    const cw = ctx.measureText(actor.quickChatText).width + 14;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -71, cw, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText(actor.quickChatText, 0, -57);
  }

  ctx.restore();
}

function drawMinimap(
  ctx: CanvasRenderingContext2D,
  world: IdvWorldSimulation,
  viewW: number,
  viewH: number,
) {
  const compact = viewW < 640 || viewH < 480;
  const mw = compact ? 124 : 176;
  const mh = compact ? 86 : 122;
  const padX = viewW - mw - (compact ? 10 : 16);
  const padY = compact ? 64 : 68;
  const scaleX = mw / MAP_WIDTH;
  const scaleY = mh / MAP_HEIGHT;

  ctx.save();
  ctx.translate(padX, padY);
  ctx.fillStyle = 'rgba(11, 11, 18, 0.84)';
  ctx.beginPath();
  ctx.roundRect(0, 0, mw, mh, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(202, 138, 4, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (const obs of world.obstacles) {
    if (!obs.blocksMovement) continue;
    ctx.fillStyle = obs.kind === 'water' ? 'rgba(56, 189, 248, 0.42)' : 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(
      obs.x * scaleX,
      obs.y * scaleY,
      Math.max(1.5, obs.w * scaleX),
      Math.max(1.5, obs.h * scaleY),
    );
  }

  if (world.mode === '1v4') {
    for (const cip of world.ciphers) {
      ctx.fillStyle = cip.decoded ? '#38bdf8' : '#cbd5e1';
      ctx.fillRect(cip.x * scaleX - 2, cip.y * scaleY - 2, 4, 4);
    }
  }

  const local = world.getLocalActor();
  for (const a of world.actors) {
    if (a.state === 'eliminated' || a.state === 'escaped') continue;
    const show =
      world.mode === '1v1' ||
      a.role === local?.role ||
      a.id === local?.id ||
      Math.hypot(a.x - (local?.x ?? 0), a.y - (local?.y ?? 0)) < 500;
    if (!show) continue;

    ctx.fillStyle = a.role === 'hunter' ? '#ef4444' : a.id === local?.id ? '#facc15' : '#4ade80';
    ctx.beginPath();
    ctx.arc(a.x * scaleX, a.y * scaleY, a.id === local?.id ? 4.2 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

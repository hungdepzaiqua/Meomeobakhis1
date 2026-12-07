import { CHARACTER_PROFILES, MAP_HEIGHT, MAP_WIDTH } from './idvData';
import type { ActorEntity, MapId, ObstacleRect } from './idvTypes';
import type { IdvWorldSimulation } from './idvWorld';

const mapCache = new Map<MapId, HTMLCanvasElement>();

function ensureStaticMapCache(mapId: MapId, obstacles: ObstacleRect[]): HTMLCanvasElement {
  const cached = mapCache.get(mapId);
  if (cached) return cached;

  const off = document.createElement('canvas');
  off.width = MAP_WIDTH;
  off.height = MAP_HEIGHT;
  const ctx = off.getContext('2d')!;

  const tileSize = 100;

  if (mapId === 'arms_factory') {
    // Industrial steel concrete plates
    ctx.fillStyle = '#10131b';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    for (let y = 0; y < MAP_HEIGHT; y += tileSize) {
      for (let x = 0; x < MAP_WIDTH; x += tileSize) {
        const alt = ((x / tileSize) + (y / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#151923' : '#11151e';
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.045)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // Giant Central Steel Foundry Floor (x: 920..1680, y: 640..1160)
    ctx.fillStyle = '#1b1d28';
    ctx.fillRect(920, 640, 760, 520);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.36)';
    ctx.lineWidth = 4;
    ctx.strokeRect(940, 660, 720, 480);

    // Hazard Amber floor dashes along center catwalk
    ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
    ctx.fillRect(1260, 660, 80, 480);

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
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.05)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // North Bank Two-Story Circus Tent Floor (x: 1020..1580, y: 360..660)
    ctx.fillStyle = '#25142b';
    ctx.fillRect(1020, 360, 560, 300);
    // Striped Circus Tent floor runner
    for (let sx = 1040; sx < 1560; sx += 52) {
      ctx.fillStyle = ((sx - 1040) / 52) % 2 === 0 ? 'rgba(190, 18, 60, 0.25)' : 'rgba(250, 204, 21, 0.12)';
      ctx.fillRect(sx, 380, 52, 260);
    }

    // South Bank Merry-Go-Round Plaza (x: 1020..1580, y: 1140..1460)
    ctx.fillStyle = '#1b1834';
    ctx.fillRect(1020, 1140, 560, 320);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1300, 1300, 125, 0, Math.PI * 2);
    ctx.stroke();

    // 3 Wooden Bridges across Moonlit River gaps (y: 845..955)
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
      // Plank lines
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
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tileSize, tileSize);
      }
    }

    // Soft misty zone tints
    ctx.fillStyle = 'rgba(20, 46, 38, 0.24)';
    ctx.fillRect(180, 180, 680, 500);
    ctx.fillStyle = 'rgba(46, 28, 62, 0.22)';
    ctx.fillRect(1740, 180, 660, 500);
    ctx.fillStyle = 'rgba(42, 34, 24, 0.22)';
    ctx.fillRect(180, 1120, 680, 500);
    ctx.fillStyle = 'rgba(64, 20, 34, 0.2)';
    ctx.fillRect(1740, 1120, 660, 500);

    // Central Red Church floor (x: 1000..1600, y: 660..1140)
    ctx.fillStyle = '#1e1622';
    ctx.fillRect(1000, 660, 600, 480);
    ctx.fillStyle = '#471522';
    ctx.fillRect(1254, 692, 92, 416);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.strokeRect(1258, 696, 84, 408);

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.06)';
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

  // Render static Obstacles (walls, ruins, pillars, tombstones, crates, river water)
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
      // Moonlight shimmer bands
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
      ctx.fillStyle =
        mapId === 'arms_factory'
          ? obs.kind === 'wall'
            ? '#232736'
            : '#2d292a'
          : obs.kind === 'wall'
            ? '#1e2130'
            : '#2a2638';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.fillStyle = mapId === 'arms_factory' ? '#475569' : '#38344c';
      ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, Math.max(4, Math.min(8, obs.h - 4)));
      ctx.strokeStyle = '#090910';
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    } else if (obs.kind === 'pillar') {
      ctx.fillStyle = mapId === 'arms_factory' ? '#334155' : '#322b40';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = mapId === 'arms_factory' ? '#94a3b8' : '#524768';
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
      ctx.fillStyle = '#4a3222';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeStyle = '#785136';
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

  // 2. Flickering Amber Manor Lanterns
  for (let i = 0; i < world.lanterns.length; i++) {
    const l = world.lanterns[i];
    if (l.x + l.radius < camX || l.x - l.radius > camX + viewW || l.y + l.radius < camY || l.y - l.radius > camY + viewH) {
      continue;
    }
    const flicker = 0.92 + Math.sin(t * 7 + i * 1.7) * 0.08;
    const grad = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.radius * flicker);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    grad.addColorStop(0.45, 'rgba(217, 119, 6, 0.09)');
    grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.radius * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Lantern post dot
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(l.x, l.y, 5, 0, Math.PI * 2);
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
      // Splintered wood traces
      ctx.fillStyle = 'rgba(120, 81, 54, 0.35)';
      ctx.fillRect(p.x + 6, p.y + 6, 12, 8);
      ctx.fillRect(p.x + p.w - 18, p.y + p.h - 14, 14, 8);
      continue;
    }
    if (p.state === 'up') {
      // Upright stacked against edge of lane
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
      // Subtle lane outline
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.restore();
    } else {
      // Dropped / Dropping / Breaking plank blocking lane
      ctx.save();
      ctx.fillStyle = p.state === 'breaking' ? '#7f1d1d' : '#784826';
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      ctx.strokeStyle = p.state === 'breaking' ? '#f87171' : '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      // Plank slats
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
      // Antenna glow
      ctx.fillStyle = cip.decoded ? '#38bdf8' : cip.beingDecodedBy.length > 0 ? '#fbbf24' : '#64748b';
      ctx.beginPath();
      ctx.arc(cip.x, cip.y, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = cip.decoded ? '#38bdf8' : '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Progress ring
      if (cip.progress > 0 && !cip.decoded) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cip.x, cip.y, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cip.progress);
        ctx.stroke();
      }
      // Tall antenna indicator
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
      // Lever switch box
      ctx.fillStyle = g.open ? '#22c55e' : g.powered ? '#facc15' : '#64748b';
      ctx.beginPath();
      ctx.arc(g.switchX, g.switchY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Dungeon Hatch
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

  // 5b. Supply Chests (Rương Tiếp Tế)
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

  // 5c. Crimson Sprint Scratch Marks (visible to Geisha Hunter)
  const localActor = world.getLocalActor();
  if (localActor?.role === 'hunter') {
    for (const sm of world.scratchMarks) {
      const alpha = Math.max(0, Math.min(0.85, sm.life / sm.maxLife));
      ctx.save();
      ctx.translate(sm.x, sm.y);
      ctx.rotate(sm.angle);
      ctx.strokeStyle = `rgba(244, 63, 94, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(8, -2);
      ctx.moveTo(-5, 2);
      ctx.lineTo(10, 4);
      ctx.stroke();
      ctx.restore();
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

  // 7b. Expanding Pulse Rings (Prospector Magnet / Wu Chang Bell & Umbrella)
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

  // 8. Hunter Red Light Stain (Killer Vision Cone)
  const hunter = world.getHunter();
  if (hunter) {
    ctx.save();
    ctx.translate(hunter.x, hunter.y);
    const angle = Math.atan2(hunter.facingY, hunter.facingX);
    const stainGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 220);
    stainGrad.addColorStop(0, 'rgba(220, 38, 38, 0.38)');
    stainGrad.addColorStop(0.6, 'rgba(185, 28, 28, 0.14)');
    stainGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = stainGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 220, angle - 0.55, angle + 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 9. Actors sorted by Y for crisp 2.5D overlap
  const sortedActors = [...world.actors]
    .filter((a) => a.state !== 'eliminated' && a.state !== 'escaped')
    .sort((a, b) => a.y - b.y);

  for (const actor of sortedActors) {
    drawStitchedDollCharacter(ctx, actor, hunter, localActor, t);
  }

  // 10. Stealth Bushes canopy slightly translucent above actors walking inside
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
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 12. Floating Notices
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
  for (const n of world.notices) {
    const alpha = Math.min(1, n.life / 0.45);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(11, 11, 18, 0.78)';
    const w = ctx.measureText(n.text).width + 18;
    ctx.beginPath();
    ctx.roundRect(n.x - w / 2, n.y - 16, w, 24, 6);
    ctx.fill();
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y + 1);
    ctx.restore();
  }

  ctx.restore();

  // 13. Terror Radius Screen-Edge Vignette
  if (world.terrorLevel > 0.05 && localActor?.role === 'survivor') {
    const pulse = 0.78 + Math.sin(t * (6 + world.terrorLevel * 12)) * 0.22;
    const intensity = world.terrorLevel * 0.42 * pulse;
    const vig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      Math.min(viewW, viewH) * 0.34,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.72,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(127, 29, 98, ${intensity.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // 14. Clean Corner Minimap (Bottom-Left)
  drawMinimap(ctx, world, viewW, viewH);
}

function drawStitchedDollCharacter(
  ctx: CanvasRenderingContext2D,
  actor: ActorEntity,
  hunter: ActorEntity,
  localActor: ActorEntity | undefined,
  t: number,
) {
  const isMoving = Math.hypot(actor.vx, actor.vy) > 15;
  const bob = actor.vaultTimer > 0
    ? Math.sin((actor.vaultTimer / actor.vaultDuration) * Math.PI) * -14
    : isMoving
      ? Math.abs(Math.sin(actor.walkPhase)) * -4.5
      : Math.sin(t * 2.5 + actor.slotIndex) * 1.2;

  ctx.save();
  ctx.translate(actor.x, actor.y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 14, actor.radius * 0.95, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Local player ring highlight
  if (localActor && actor.id === localActor.id) {
    ctx.strokeStyle = actor.role === 'hunter' ? 'rgba(248, 113, 113, 0.72)' : 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 4, actor.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Active Geisha attack slash arc!
  if (actor.role === 'hunter' && (actor.attackPhase === 'windup' || actor.attackPhase === 'active')) {
    const faceAngle = Math.atan2(actor.facingY, actor.facingX);
    ctx.strokeStyle = actor.attackPhase === 'active' ? '#f43f5e' : 'rgba(251, 113, 133, 0.55)';
    ctx.lineWidth = actor.attackPhase === 'active' ? 6 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 68, faceAngle - 0.75, faceAngle + 0.75);
    ctx.stroke();
  }

  // Strict 2.0s Recovery / Stun Circular Ring
  if (actor.role === 'hunter' && (actor.attackPhase === 'recovery' || actor.stunTimer > 0)) {
    const ratio = actor.stunTimer > 0
      ? Math.min(1, actor.stunTimer / 2.5)
      : Math.min(1, actor.attackTimer / 2.0);
    ctx.strokeStyle = actor.stunTimer > 0 ? '#fbbf24' : '#fb7185';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, actor.radius + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
  }

  ctx.translate(0, bob);

  // Stealth transparency for Ripper
  if (actor.role === 'hunter' && actor.stealthTimer > 0) {
    ctx.globalAlpha = localActor?.role === 'hunter' ? 0.62 : 0.34;
  }

  if (actor.role === 'hunter') {
    if (actor.characterId === 'ripper') {
      // === THE RIPPER (Jack) ===
      // Tailored dark trenchcoat
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-15, 14);
      ctx.lineTo(-10, -8);
      ctx.lineTo(10, -8);
      ctx.lineTo(15, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Crimson Scarf / Tie
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-3, -7, 6, 12);

      // Pale Mask Head
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, -17, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tall Victorian Top Hat
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-14, -27, 28, 4);
      ctx.fillRect(-9, -41, 18, 15);
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-9, -30, 18, 3);

      // Hollow Red Eye Slits
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-6, -18, 4, 2.2);
      ctx.fillRect(2, -18, 4, 2.2);

      // Long Steel Claw Blades
      const clawAng = Math.atan2(actor.facingY, actor.facingX);
      ctx.save();
      ctx.translate(Math.cos(clawAng) * 14, Math.sin(clawAng) * 14 - 3);
      ctx.rotate(clawAng + (actor.attackPhase === 'recovery' ? -0.75 : 0.15));
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      for (const offset of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.moveTo(0, offset);
        ctx.lineTo(18, offset + 1);
        ctx.stroke();
      }
      ctx.restore();
    } else if (actor.characterId === 'wu_chang') {
      // === WU CHANG (White / Black Guard) ===
      const isWhite = actor.wuChangForm === 'white';
      ctx.fillStyle = isWhite ? '#e2e8f0' : '#18181b';
      ctx.beginPath();
      ctx.moveTo(-16, 15);
      ctx.lineTo(-10, -9);
      ctx.lineTo(10, -9);
      ctx.lineTo(16, 15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isWhite ? '#334155' : '#e11d48';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Collar Sash
      ctx.fillStyle = isWhite ? '#475569' : '#be123c';
      ctx.fillRect(-9, -5, 18, 5);

      // Head
      ctx.fillStyle = isWhite ? '#f8fafc' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, -17, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tall Conical Wu Chang Hat
      ctx.fillStyle = isWhite ? '#f1f5f9' : '#09090b';
      ctx.fillRect(-8, -44, 16, 20);
      ctx.strokeStyle = isWhite ? '#475569' : '#eab308';
      ctx.strokeRect(-8, -44, 16, 20);
      ctx.fillStyle = isWhite ? '#0f172a' : '#f43f5e';
      ctx.fillRect(-4, -38, 8, 8);

      // Eyes
      ctx.fillStyle = isWhite ? '#0f172a' : '#ef4444';
      ctx.beginPath();
      ctx.arc(-4.5, -17, 2, 0, Math.PI * 2);
      ctx.arc(4.5, -17, 2, 0, Math.PI * 2);
      ctx.fill();

      // Spirit Umbrella Weapon
      const uAng = Math.atan2(actor.facingY, actor.facingX);
      ctx.save();
      ctx.translate(Math.cos(uAng) * 14, Math.sin(uAng) * 14 - 4);
      ctx.rotate(uAng + (actor.attackPhase === 'recovery' ? -0.8 : 0.25));
      ctx.strokeStyle = isWhite ? '#0f172a' : '#f8fafc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
      ctx.fillStyle = isWhite ? '#cbd5e1' : '#9f1239';
      ctx.beginPath();
      ctx.arc(16, 0, 10, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // === GEISHA (Michiko) ===
      const isPrajna = actor.geishaForm === 'prajna';
      ctx.fillStyle = isPrajna ? '#7f1d1d' : '#9f1239';
      ctx.beginPath();
      ctx.moveTo(-16, 14);
      ctx.lineTo(-10, -8);
      ctx.lineTo(10, -8);
      ctx.lineTo(16, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#eab308';
      ctx.fillRect(-10, -2, 20, 5);

      ctx.fillStyle = isPrajna ? '#fee2e2' : '#fef2f2';
      ctx.beginPath();
      ctx.arc(0, -17, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, -23, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(-9, -25, 3.5, 0, Math.PI * 2);
      ctx.arc(9, -25, 3.5, 0, Math.PI * 2);
      ctx.fill();

      if (isPrajna) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-8, -28);
        ctx.lineTo(-12, -37);
        ctx.lineTo(-3, -29);
        ctx.moveTo(8, -28);
        ctx.lineTo(12, -37);
        ctx.lineTo(3, -29);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-6, -18, 4, 2.5);
        ctx.fillRect(2, -18, 4, 2.5);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(-4.5, -16, 1.8, 0, Math.PI * 2);
        ctx.arc(4.5, -16, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      const fanAngle = Math.atan2(actor.facingY, actor.facingX);
      ctx.save();
      ctx.translate(Math.cos(fanAngle) * 14, Math.sin(fanAngle) * 14 - 4);
      ctx.rotate(fanAngle + (actor.attackPhase === 'recovery' ? -0.9 : 0.3));
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 14, -0.55, 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // === SURVIVOR STITCHED DOLLS ===
    const profile = CHARACTER_PROFILES[actor.characterId];
    const bodyColor = profile.primaryColor;
    const accent = profile.accentColor;

    // Cloak / Dress Body
    ctx.fillStyle = actor.state === 'downed' ? '#475569' : bodyColor;
    ctx.beginPath();
    ctx.roundRect(-11, -7, 22, 21, 7);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Doll Head (yarn/cloth tone)
    ctx.fillStyle = '#e7d7c9';
    ctx.beginPath();
    ctx.arc(0, -16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Characteristic Headgear
    if (actor.characterId === 'perfumer') {
      ctx.fillStyle = '#6b21a8';
      ctx.beginPath();
      ctx.ellipse(0, -24, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(10, -3, 6, 9);
    } else if (actor.characterId === 'doctor') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-8, -28, 16, 7);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-1.5, -27, 3, 5);
      ctx.fillRect(-2.5, -26, 5, 3);
    } else if (actor.characterId === 'mercenary') {
      ctx.strokeStyle = '#3f6212';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -16, 12, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(-14, -2, 4, 7);
      ctx.fillRect(10, -2, 4, 7);
    } else if (actor.characterId === 'seer') {
      // Deep Indigo Mystic Hood + White Blindfold
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, -16, 12.2, Math.PI * 0.88, Math.PI * 2.12);
      ctx.stroke();
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(-9, -19, 18, 4.5);
    } else if (actor.characterId === 'prospector') {
      // Miner Helmet + Glowing Headlamp + Magnet Satchel
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(0, -21, 11.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -24, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(12, 2, 4, Math.PI, 0);
      ctx.stroke();
    }

    // Iconic Identity V Stitched Button Eyes ('X')
    ctx.strokeStyle = '#1e1b2e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(-2, -14);
    ctx.moveTo(-2, -18);
    ctx.lineTo(-6, -14);
    ctx.moveTo(2, -18);
    ctx.lineTo(6, -14);
    ctx.moveTo(6, -18);
    ctx.lineTo(2, -14);
    ctx.stroke();

    // Seer Companion White Owl + Active Shield Aura!
    if (actor.characterId === 'seer' && (actor.state === 'healthy' || actor.state === 'injured')) {
      const shieldOn = actor.owlShieldTimer > 0;
      const ox = shieldOn ? Math.cos(t * 6) * 18 : 16;
      const oy = shieldOn ? Math.sin(t * 6) * 18 - 6 : -26 + Math.sin(t * 3.5) * 3;
      if (shieldOn) {
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -2, actor.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(ox, oy, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox - 1, oy, 2, 2);
    }

    // Slowed by Wu Chang Bell / Teleport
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

  // Attached Swallowtail Butterfly Mark above Marked Survivors!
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
  if (actor.role === 'survivor' && hunter && hunter.geishaDashTargetActorId === actor.id && hunter.geishaDashTimer > 0) {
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
  ctx.fillStyle = 'rgba(11, 11, 18, 0.72)';
  const label = `${actor.name}${hpTag}`;
  const tw = ctx.measureText(label).width + 10;
  ctx.fillRect(-tw / 2, -45, tw, 16);
  ctx.fillStyle = actor.role === 'hunter' ? '#fca5a5' : actor.health === 1 ? '#fcd34d' : '#f1f5f9';
  ctx.fillText(label, 0, -33);

  // Quick Chat Bubble
  if (actor.quickChatText) {
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    const cw = ctx.measureText(actor.quickChatText).width + 14;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -68, cw, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText(actor.quickChatText, 0, -54);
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

  // Simplified obstacle & river blocks
  for (const obs of world.obstacles) {
    if (!obs.blocksMovement) continue;
    ctx.fillStyle = obs.kind === 'water' ? 'rgba(56, 189, 248, 0.42)' : 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(obs.x * scaleX, obs.y * scaleY, Math.max(1.5, obs.w * scaleX), Math.max(1.5, obs.h * scaleY));
  }

  // 1v4 Cipher blips
  if (world.mode === '1v4') {
    for (const cip of world.ciphers) {
      ctx.fillStyle = cip.decoded ? '#38bdf8' : '#cbd5e1';
      ctx.fillRect(cip.x * scaleX - 2, cip.y * scaleY - 2, 4, 4);
    }
  }

  // Actor dots
  const local = world.getLocalActor();
  for (const a of world.actors) {
    if (a.state === 'eliminated' || a.state === 'escaped') continue;
    // Fog of war: in 1v4 Survivor sees Hunter only within terror radius; in 1v1 chase always show both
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
  void viewW;
}

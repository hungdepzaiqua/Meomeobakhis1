import {
  HUNTER_HIT_RECOVERY_SEC,
  KITE_WIN_SECONDS_1V1,
  MAP_HEIGHT,
  MAP_WIDTH,
} from './idvData';
import type {
  ActorEntity,
  MatchMode,
  ObstacleRect,
  PalletObject,
  RoleType,
  WindowVault,
} from './idvTypes';

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  rect: RectBox,
): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

export function resolveCircleMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  solidRects: RectBox[],
): { x: number; y: number; collided: boolean } {
  let nextX = Math.max(radius + 4, Math.min(MAP_WIDTH - radius - 4, x + dx));
  let nextY = Math.max(radius + 4, Math.min(MAP_HEIGHT - radius - 4, y + dy));
  let collided = false;

  // Resolve X and Y separately for silky wall-sliding while kiting around loops!
  let testX = nextX;
  for (const r of solidRects) {
    if (circleIntersectsRect(testX, y, radius, r)) {
      collided = true;
      if (dx > 0) testX = r.x - radius - 0.1;
      else if (dx < 0) testX = r.x + r.w + radius + 0.1;
      else testX = x;
    }
  }

  let testY = nextY;
  for (const r of solidRects) {
    if (circleIntersectsRect(testX, testY, radius, r)) {
      collided = true;
      if (dy > 0) testY = r.y - radius - 0.1;
      else if (dy < 0) testY = r.y + r.h + radius + 0.1;
      else testY = y;
    }
  }

  return {
    x: Math.max(radius + 4, Math.min(MAP_WIDTH - radius - 4, testX)),
    y: Math.max(radius + 4, Math.min(MAP_HEIGHT - radius - 4, testY)),
    collided,
  };
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy);
}

export function hasLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: ObstacleRect[],
): boolean {
  for (const obs of obstacles) {
    if (!obs.blocksSight) continue;
    const rx1 = obs.x;
    const ry1 = obs.y;
    const rx2 = obs.x + obs.w;
    const ry2 = obs.y + obs.h;

    if (
      segmentsIntersect(x1, y1, x2, y2, rx1, ry1, rx2, ry1) ||
      segmentsIntersect(x1, y1, x2, y2, rx2, ry1, rx2, ry2) ||
      segmentsIntersect(x1, y1, x2, y2, rx2, ry2, rx1, ry2) ||
      segmentsIntersect(x1, y1, x2, y2, rx1, ry2, rx1, ry1)
    ) {
      return false;
    }
  }
  return true;
}

export function computeVaultCrossTarget(
  actorX: number,
  actorY: number,
  box: { x: number; y: number; w: number; h: number; orientation: 'h' | 'v' },
  clearance = 34,
): { startX: number; startY: number; endX: number; endY: number } {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  if (box.orientation === 'h') {
    // Horizontal wall/pallet -> cross along Y axis
    const fromTop = actorY < cy;
    return {
      startX: cx,
      startY: fromTop ? box.y - clearance * 0.6 : box.y + box.h + clearance * 0.6,
      endX: cx,
      endY: fromTop ? box.y + box.h + clearance : box.y - clearance,
    };
  } else {
    // Vertical wall/pallet -> cross along X axis
    const fromLeft = actorX < cx;
    return {
      startX: fromLeft ? box.x - clearance * 0.6 : box.x + box.w + clearance * 0.6,
      startY: cy,
      endX: fromLeft ? box.x + box.w + clearance : box.x - clearance,
      endY: cy,
    };
  }
}

export function isActorNearWindow(actor: Pick<ActorEntity, 'x' | 'y'>, win: WindowVault, maxDist = 66): boolean {
  const cx = win.x + win.w / 2;
  const cy = win.y + win.h / 2;
  return Math.hypot(actor.x - cx, actor.y - cy) <= maxDist;
}

export function isActorNearPallet(actor: Pick<ActorEntity, 'x' | 'y'>, pal: PalletObject, maxDist = 72): boolean {
  const cx = pal.x + pal.w / 2;
  const cy = pal.y + pal.h / 2;
  return Math.hypot(actor.x - cx, actor.y - cy) <= maxDist;
}

export function evaluatePalletDropStun(hunter: Pick<ActorEntity, 'x' | 'y' | 'radius'>, pallet: PalletObject): boolean {
  const cx = pallet.x + pallet.w / 2;
  const cy = pallet.y + pallet.h / 2;
  return Math.hypot(hunter.x - cx, hunter.y - cy) <= Math.max(pallet.w, pallet.h) * 0.65 + hunter.radius + 10;
}

export function applyHunterHitToSurvivor(
  hunter: ActorEntity,
  survivor: ActorEntity,
  isTerrorShock: boolean,
): {
  damageDealt: number;
  triggeredIronWill: boolean;
  wasTerrorShock: boolean;
  blockedByOwl: boolean;
  hunterRecoverySec: number;
} {
  // Strictly 2.0s recovery on any hit for ALL Hunters!
  hunter.attackPhase = 'recovery';
  hunter.attackTimer = HUNTER_HIT_RECOVERY_SEC;
  hunter.attackDidHit = true;
  hunter.hitsLanded += 1;
  hunter.presence = Math.min(1000, hunter.presence + (isTerrorShock ? 500 : 320));

  // Seer's White Owl absorbs 1 hit (including Terror Shock) with 0 HP damage!
  if (survivor.owlShieldTimer > 0) {
    survivor.owlShieldTimer = 0;
    survivor.invulnTimer = 0.85;
    survivor.hitSpeedBoostTimer = Math.max(survivor.hitSpeedBoostTimer, 0.9);
    return {
      damageDealt: 0,
      triggeredIronWill: false,
      wasTerrorShock: false,
      blockedByOwl: true,
      hunterRecoverySec: HUNTER_HIT_RECOVERY_SEC,
    };
  }

  const rawDmg = isTerrorShock ? 2 : 1;
  let actualDmg = rawDmg;
  let triggeredIronWill = false;

  if (survivor.characterId === 'mercenary' && survivor.health > 0) {
    // Mercenary Iron Will delays dropping to downed state by 5.5s on lethal hit
    if (survivor.health - rawDmg <= 0 && survivor.delayedHitTimer <= 0) {
      survivor.health = 1;
      survivor.state = 'injured';
      survivor.delayedHitTimer = 5.5;
      triggeredIronWill = true;
    } else {
      survivor.health = Math.max(0, survivor.health - rawDmg);
    }
  } else {
    survivor.health = Math.max(0, survivor.health - rawDmg);
  }

  if (survivor.health <= 0) {
    survivor.state = 'downed';
    survivor.isHealingSelf = false;
    survivor.selfHealProgress = 0;
  } else if (survivor.health === 1) {
    survivor.state = 'injured';
  }

  // Cancel active vault if Terror Shocked
  if (isTerrorShock && survivor.vaultTimer > 0) {
    survivor.vaultTimer = 0;
    survivor.vaultKind = null;
  }

  survivor.hitSpeedBoostTimer = survivor.health > 0 ? 1.65 : 0;
  survivor.invulnTimer = 0.65;

  return {
    damageDealt: actualDmg,
    triggeredIronWill,
    wasTerrorShock: isTerrorShock,
    blockedByOwl: false,
    hunterRecoverySec: HUNTER_HIT_RECOVERY_SEC,
  };
}

export function evaluateMatchOutcome(
  mode: MatchMode,
  elapsedSec: number,
  actors: ActorEntity[],
): { finished: boolean; winner: RoleType | null; reason: string } {
  const survivors = actors.filter((a) => a.role === 'survivor');
  const hunter = actors.find((a) => a.role === 'hunter');
  const hunterLabel = hunter ? hunter.name : 'Thợ Săn';

  if (survivors.length === 0) {
    return { finished: false, winner: null, reason: '' };
  }

  if (mode === '1v1') {
    const sur = survivors[0];
    // In 1v1: Survivor wins if kite lasts 240s! Hunter wins if Survivor is downed/eliminated.
    if (sur.state === 'downed' || sur.state === 'chaired' || sur.state === 'eliminated' || sur.health <= 0) {
      return {
        finished: true,
        winner: 'hunter',
        reason: `${hunterLabel} đã hạ gục ${sur.name} sau ${Math.floor(elapsedSec)}s truy đuổi!`,
      };
    }
    if (elapsedSec >= KITE_WIN_SECONDS_1V1) {
      return {
        finished: true,
        winner: 'survivor',
        reason: `${sur.name} đã kite thành công trọn vẹn ${KITE_WIN_SECONDS_1V1} giây! ${hunterLabel} thất bại!`,
      };
    }
    return { finished: false, winner: null, reason: '' };
  }

  // 1v4 Mode Resolution
  const escapedCount = survivors.filter((s) => s.state === 'escaped').length;
  const eliminatedCount = survivors.filter((s) => s.state === 'eliminated').length;
  const activeRemaining = survivors.filter(
    (s) => s.state !== 'escaped' && s.state !== 'eliminated',
  ).length;

  if (activeRemaining === 0) {
    if (escapedCount >= 3) {
      return {
        finished: true,
        winner: 'survivor',
        reason: `${escapedCount}/4 Người Sinh Tồn đã trốn thoát khỏi trang viên!`,
      };
    }
    if (eliminatedCount >= 3) {
      return {
        finished: true,
        winner: 'hunter',
        reason: `${hunterLabel} đã loại ${eliminatedCount}/4 Người Sinh Tồn!`,
      };
    }
    // 2v2 tiebreaker leans to Survivor escape effort if >= 2 escaped
    return {
      finished: true,
      winner: escapedCount >= 2 ? 'survivor' : 'hunter',
      reason: `Trận đấu kết thúc (${escapedCount} thoát · ${eliminatedCount} bị loại)!`,
    };
  }

  return { finished: false, winner: null, reason: '' };
}

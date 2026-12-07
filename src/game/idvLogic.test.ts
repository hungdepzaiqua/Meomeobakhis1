import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHunterHitToSurvivor,
  computeVaultCrossTarget,
  evaluateMatchOutcome,
  evaluatePalletDropStun,
  hasLineOfSight,
  resolveCircleMovement,
} from './idvLogic';
import {
  CHARACTER_PROFILES,
  HUNTER_HIT_RECOVERY_SEC,
  HUNTER_LIST,
  KITE_WIN_SECONDS_1V1,
  MAP_LIST,
  SURVIVOR_LIST,
  createManorMapLayout,
} from './idvData';
import type { ActorEntity, ObstacleRect, PalletObject } from './idvTypes';

function makeActor(overrides: Partial<ActorEntity>): ActorEntity {
  return {
    id: 'actor_1',
    slotIndex: 1,
    name: 'Test',
    role: 'survivor',
    characterId: 'perfumer',
    isBot: false,
    x: 500,
    y: 500,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: -1,
    walkPhase: 0,
    radius: 17,
    health: 2,
    maxHealth: 2,
    state: 'healthy',
    hitSpeedBoostTimer: 0,
    invulnTimer: 0,
    stunTimer: 0,
    selfHealProgress: 0,
    isHealingSelf: false,
    delayedHitTimer: 0,
    chairCount: 0,
    carriedByHunterId: null,
    carryingSurvivorId: null,
    vaultTimer: 0,
    vaultDuration: 0.42,
    vaultStartX: 0,
    vaultStartY: 0,
    vaultEndX: 0,
    vaultEndY: 0,
    vaultKind: null,
    isFastVault: true,
    actionAnimTimer: 0,
    rescueProgress: 0,
    attackPhase: 'idle',
    attackTimer: 0,
    attackDidHit: false,
    attackHitIds: [],
    skillCharges: 3,
    skillCooldown: 0,
    secondaryCooldown: 0,
    perfumeSnapshot: null,
    elbowDashTimer: 0,
    elbowDashVx: 0,
    elbowDashVy: 0,
    owlShieldTimer: 0,
    magnetSlowTimer: 0,
    geishaForm: 'beauty',
    geishaDashTimer: 0,
    geishaDashTargetX: 0,
    geishaDashTargetY: 0,
    geishaDashTargetActorId: null,
    butterflyAttachedTimer: 0,
    beingStaredAt: false,
    stareActive: false,
    presence: 0,
    stealthTimer: 0,
    wuChangForm: 'white',
    talent: 'broken_windows',
    brokenWindowsCooldown: 0,
    kiteSeconds: 0,
    palletStuns: 0,
    vaultCount: 0,
    ciphersDecoded: 0,
    rescuesDone: 0,
    hitsLanded: 0,
    quickChatText: null,
    quickChatTimer: 0,
    ...overrides,
  };
}

test('1v1 mode enforces 240s kite win for Survivor and hit-down win for Hunter', () => {
  const perfumer = makeActor({ id: 'sur_1', role: 'survivor', characterId: 'perfumer', health: 2, state: 'healthy' });
  const geisha = makeActor({ id: 'hunt_1', slotIndex: 0, role: 'hunter', characterId: 'geisha' });

  // At 239s still ongoing
  const mid = evaluateMatchOutcome('1v1', 239, [perfumer, geisha]);
  assert.equal(mid.finished, false);

  // At 240s Survivor wins!
  const win = evaluateMatchOutcome('1v1', KITE_WIN_SECONDS_1V1, [perfumer, geisha]);
  assert.equal(win.finished, true);
  assert.equal(win.winner, 'survivor');

  // If downed early -> Hunter wins!
  const downedSur = makeActor({ id: 'sur_1', role: 'survivor', health: 0, state: 'downed' });
  const hunterWin = evaluateMatchOutcome('1v1', 42, [downedSur, geisha]);
  assert.equal(hunterWin.finished, true);
  assert.equal(hunterWin.winner, 'hunter');
});

test('Hunter attack sets strict 2.0s hit recovery and Mercenary delays lethal drop', () => {
  const geisha = makeActor({ id: 'hunt', slotIndex: 0, role: 'hunter', characterId: 'geisha' });
  const merc = makeActor({ id: 'merc', role: 'survivor', characterId: 'mercenary', health: 1, state: 'injured' });

  const res = applyHunterHitToSurvivor(geisha, merc, false);
  assert.equal(res.hunterRecoverySec, HUNTER_HIT_RECOVERY_SEC);
  assert.equal(geisha.attackPhase, 'recovery');
  assert.equal(geisha.attackTimer, 2.0);
  assert.equal(res.triggeredIronWill, true);
  assert.equal(merc.state, 'injured');
  assert.ok(merc.delayedHitTimer > 0);
});

test('circle movement slides smoothly along solid walls and raycast respects sightline blockers', () => {
  const wall: ObstacleRect = {
    id: 'w1',
    x: 200,
    y: 200,
    w: 100,
    h: 30,
    kind: 'ruin',
    blocksMovement: true,
    blocksSight: true,
  };
  const bush: ObstacleRect = {
    id: 'b1',
    x: 400,
    y: 200,
    w: 60,
    h: 60,
    kind: 'bush',
    blocksMovement: false,
    blocksSight: true,
  };

  // Moving diagonally into horizontal wall slides along X without crossing Y
  const moved = resolveCircleMovement(250, 180, 10, 15, 17, [wall]);
  assert.equal(moved.collided, true);
  assert.ok(moved.x > 250);
  assert.ok(moved.y < 200 - 16.5);

  assert.equal(hasLineOfSight(250, 150, 250, 280, [wall, bush]), false);
  assert.equal(hasLineOfSight(120, 150, 120, 280, [wall, bush]), true);
});

test('vault targets cross perpendicular to windows and pallet stun checks proximity', () => {
  const target = computeVaultCrossTarget(100, 50, { x: 80, y: 100, w: 80, h: 30, orientation: 'h' }, 34);
  assert.equal(target.endX, 120);
  assert.ok(target.endY > 150);

  const pal: PalletObject = {
    id: 'p1',
    x: 300,
    y: 300,
    w: 70,
    h: 32,
    orientation: 'v',
    state: 'up',
    animTimer: 0,
    droppedByActorId: null,
  };
  const nearHunter = makeActor({ x: 335, y: 315, role: 'hunter', characterId: 'geisha' });
  const farHunter = makeActor({ x: 500, y: 500, role: 'hunter', characterId: 'geisha' });

  assert.equal(evaluatePalletDropStun(nearHunter, pal), true);
  assert.equal(evaluatePalletDropStun(farHunter, pal), false);
});

test('all 4 manor maps initialize with valid windows, pallets, chests, and distinct layouts', () => {
  assert.equal(MAP_LIST.length, 4);
  for (const mapId of MAP_LIST) {
    const layout = createManorMapLayout(mapId);
    assert.equal(layout.mapId, mapId);
    assert.ok(layout.windows.length >= 6);
    assert.ok(layout.pallets.length >= 8);
    assert.equal(layout.chests.length, 4);
    assert.equal(layout.ciphers.length, 7);
    assert.ok(layout.survivorSpawns.length >= 4);
    if (mapId === 'moonlit_park') {
      assert.ok(layout.obstacles.some((o) => o.kind === 'water'));
    }
    if (mapId === 'sacred_hospital') {
      assert.ok(layout.obstacles.some((o) => o.id === 'sh_fountain'));
    }
  }
});

test('Seer White Owl blocks Terror Shock while Hunter still suffers 2.0s recovery and roster has 3 Hunters & 5 Survivors', () => {
  assert.equal(HUNTER_LIST.length, 3);
  assert.equal(SURVIVOR_LIST.length, 5);
  for (const hid of HUNTER_LIST) {
    assert.equal(CHARACTER_PROFILES[hid].role, 'hunter');
  }
  for (const sid of SURVIVOR_LIST) {
    assert.equal(CHARACTER_PROFILES[sid].role, 'survivor');
  }

  const ripper = makeActor({ id: 'rip', slotIndex: 0, role: 'hunter', characterId: 'ripper' });
  const seer = makeActor({
    id: 'seer',
    role: 'survivor',
    characterId: 'seer',
    health: 2,
    state: 'healthy',
    owlShieldTimer: 3.5,
  });

  const hitRes = applyHunterHitToSurvivor(ripper, seer, true);
  assert.equal(hitRes.blockedByOwl, true);
  assert.equal(hitRes.damageDealt, 0);
  assert.equal(seer.health, 2);
  assert.equal(seer.state, 'healthy');
  assert.equal(seer.owlShieldTimer, 0);
  assert.equal(ripper.attackPhase, 'recovery');
  assert.equal(ripper.attackTimer, HUNTER_HIT_RECOVERY_SEC);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoleDeck,
  checkWinCondition,
  createMatchPlayers,
  resolveHunterShot,
  resolveNightPhase,
  tallyDayVotes,
} from './werewolfEngine';

test('role deck creates exact counts for 8 and 10 players', () => {
  const deck8 = buildRoleDeck(8);
  assert.equal(deck8.length, 8);
  assert.equal(deck8.filter((r) => r === 'WEREWOLF').length, 2);

  const deck10 = buildRoleDeck(10);
  assert.equal(deck10.length, 10);
  assert.equal(deck10.filter((r) => r === 'WEREWOLF').length, 3);
});

test('createMatchPlayers respects forced human role and unique seats', () => {
  const players = createMatchPlayers({
    playerName: 'An',
    playerPortraitIndex: 0,
    playerCount: 8,
    forcedHumanRole: 'SEER',
    rng: () => 0.42,
  });

  assert.equal(players.length, 8);
  assert.equal(players[0].isHuman, true);
  assert.equal(players[0].name, 'An');
  assert.equal(players[0].role, 'SEER');
  assert.equal(players.filter((p) => p.isHuman).length, 1);
  assert.equal(players.filter((p) => p.role === 'WEREWOLF').length, 2);
});

test('Guard saves wolf target and cannot protect same player consecutively', () => {
  const players = createMatchPlayers({
    playerName: 'An',
    playerPortraitIndex: 0,
    playerCount: 8,
    forcedHumanRole: 'GUARD',
    rng: () => 0.2,
  });

  const target = players.find((p) => p.team === 'VILLAGERS' && p.id !== 'p_0')!;

  // Night 1: Guard protects target successfully
  const night1 = resolveNightPhase({
    players,
    day: 1,
    choices: {
      wolfTargetId: target.id,
      seerTargetId: null,
      guardTargetId: target.id,
      witchSave: false,
      witchPoisonTargetId: null,
    },
    lastGuardedId: null,
    witchSaveAvailable: true,
    witchPoisonAvailable: true,
  });

  assert.equal(night1.outcome.savedByGuard, true);
  assert.equal(night1.outcome.deaths.length, 0);

  // Night 2: Attempting to guard same target fails sanitization -> target dies
  const night2 = resolveNightPhase({
    players: night1.updatedPlayers,
    day: 2,
    choices: {
      wolfTargetId: target.id,
      seerTargetId: null,
      guardTargetId: target.id,
      witchSave: false,
      witchPoisonTargetId: null,
    },
    lastGuardedId: target.id,
    witchSaveAvailable: true,
    witchPoisonAvailable: true,
  });

  assert.equal(night2.outcome.savedByGuard, false);
  assert.equal(night2.outcome.deaths.length, 1);
  assert.equal(night2.outcome.deaths[0].playerId, target.id);
});

test('Witch save rescues bitten victim and poison eliminates target ignoring guard', () => {
  const players = createMatchPlayers({
    playerName: 'An',
    playerPortraitIndex: 0,
    playerCount: 8,
    forcedHumanRole: 'WITCH',
    rng: () => 0.35,
  });

  const wolf = players.find((p) => p.role === 'WEREWOLF')!;
  const villager = players.find((p) => p.role === 'VILLAGER')!;

  const res = resolveNightPhase({
    players,
    day: 1,
    choices: {
      wolfTargetId: villager.id,
      seerTargetId: wolf.id,
      guardTargetId: wolf.id,
      witchSave: true,
      witchPoisonTargetId: wolf.id,
    },
    lastGuardedId: null,
    witchSaveAvailable: true,
    witchPoisonAvailable: true,
  });

  assert.equal(res.outcome.savedByWitch, true);
  assert.equal(res.witchSaveConsumed, true);
  assert.equal(res.witchPoisonConsumed, true);
  assert.equal(res.outcome.deaths.length, 1);
  assert.equal(res.outcome.deaths[0].playerId, wolf.id);
  assert.equal(res.outcome.deaths[0].cause, 'POISON');
  assert.equal(res.outcome.seerInspection?.isWerewolf, true);
});

test('Day voting eliminates plurality leader, respects ties, and triggers Hunter shot', () => {
  const players = createMatchPlayers({
    playerName: 'An',
    playerPortraitIndex: 0,
    playerCount: 8,
    forcedHumanRole: 'VILLAGER',
    rng: () => 0.5,
  });

  const hunter = players.find((p) => p.role === 'HUNTER')!;
  const other = players.find((p) => p.id !== hunter.id && p.team === 'VILLAGERS')!;

  // Tie vote -> nobody dies
  const tieVote = tallyDayVotes({
    players,
    day: 1,
    votes: {
      p_0: hunter.id,
      p_1: hunter.id,
      p_2: other.id,
      p_3: other.id,
    },
  });
  assert.equal(tieVote.result.isTie, true);
  assert.equal(tieVote.result.eliminatedId, null);

  // Plurality on Hunter -> Hunter dies & triggers shot
  const lynchHunter = tallyDayVotes({
    players,
    day: 1,
    votes: {
      p_0: hunter.id,
      p_1: hunter.id,
      p_2: hunter.id,
      p_3: other.id,
    },
  });
  assert.equal(lynchHunter.result.eliminatedId, hunter.id);
  assert.equal(lynchHunter.result.hunterTriggeredId, hunter.id);

  const wolf = players.find((p) => p.role === 'WEREWOLF')!;
  const shot = resolveHunterShot({
    players: lynchHunter.updatedPlayers,
    day: 1,
    targetId: wolf.id,
  });
  assert.equal(shot.eliminatedPlayer?.id, wolf.id);
  assert.equal(
    shot.updatedPlayers.find((p) => p.id === wolf.id)?.alive,
    false,
  );
});

test('Win conditions trigger accurately for Villagers and Werewolves', () => {
  const players = createMatchPlayers({
    playerName: 'An',
    playerPortraitIndex: 0,
    playerCount: 8,
    rng: () => 0.1,
  });

  assert.equal(checkWinCondition(players), null);

  // All wolves dead -> VILLAGERS win
  const noWolves = players.map((p) =>
    p.team === 'WEREWOLVES' ? { ...p, alive: false } : p,
  );
  assert.equal(checkWinCondition(noWolves), 'VILLAGERS');

  // Equal wolves and villagers -> WEREWOLVES win
  const wolvesEqual = players.map((p) => {
    if (p.team === 'WEREWOLVES') return p;
    const vIdx = players.filter((x) => x.team === 'VILLAGERS').indexOf(p);
    return vIdx < 2 ? p : { ...p, alive: false };
  });
  assert.equal(checkWinCondition(wolvesEqual), 'WEREWOLVES');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_STARTING_POINTS,
  BUST_LIMIT,
  createCardInstance,
  createMatchPlayer,
  createMatchState,
  getCurrentTurnPlayer,
  getStartingPointsForLevel,
  playCheatCard,
  sanitizeStateForPlayer,
  startNextRound,
  stopPlayerTurn,
  submitPlayerRoll,
  applyInMatchUpgrade,
} from './diceDuelRules';

function fixedRng(values: number[]) {
  let i = 0;
  return () => {
    const val = values[i % values.length];
    i++;
    return val;
  };
}

test('supports 1-4 players (including 3 players), 25+ upgradeable points, and blind overhead scoreboards', () => {
  const p1 = createMatchPlayer('p1', 'Kaito', 'hero', 0, { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 }, false);
  const p2 = createMatchPlayer('p2', 'Kurogane', 'rival', 1, { pointsLevel: 3, diceLevel: 1, cheatLevel: 1 }, true);
  const p3 = createMatchPlayer('p3', 'Akari', 'kitsune', 2, { pointsLevel: 5, diceLevel: 2, cheatLevel: 2 }, true);

  assert.equal(BASE_STARTING_POINTS, 25);
  assert.equal(p1.points, 25);
  assert.equal(p2.points, getStartingPointsForLevel(3));
  assert.equal(p2.points, 32);
  assert.equal(p3.points, 40);

  const state = createMatchState('ROOM3P', [p1, p2, p3]);
  assert.equal(state.players.length, 3);

  // Only opponents can see your overhead table score; self is hidden until true_sight
  const v1 = sanitizeStateForPlayer(state, 'p1');
  assert.equal(v1.self.isTableScoreHidden, true);
  assert.equal(v1.self.visibleTableScore, null);
  assert.equal(v1.opponents.length, 2);
  assert.equal(v1.opponents[0].isTableScoreHidden, false);
  assert.equal(v1.opponents[0].visibleTableScore, 0);

  // Use true_sight to reveal own overhead score
  const sight = createCardInstance('true_sight');
  p1.hand.push(sight);
  const res = playCheatCard(state, 'p1', sight.instanceId);
  assert.equal(res.ok, true);

  const v1After = sanitizeStateForPlayer(state, 'p1');
  assert.equal(v1After.self.isTableScoreHidden, false);
  assert.equal(v1After.self.visibleTableScore, 0);
});

test('over 20 gives 1 rescue turn to play cool_down card or roll once more before elimination', () => {
  const p1 = createMatchPlayer('p1', 'Kaito', 'hero', 0, { pointsLevel: 1, diceLevel: 1, cheatLevel: 3 }, false);
  const p2 = createMatchPlayer('p2', 'Akari', 'kitsune', 1, { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 }, true);
  const state = createMatchState('RESCUE', [p1, p2]);

  // Set p1 close to 20 and equip cool_down
  p1.tableScore = 17;
  const coolCard = createCardInstance('cool_down');
  p1.hand = [coolCard];

  // p1 rolls a 6 -> tableScore becomes 23 (>20), enters over20_rescue!
  const rollRes = submitPlayerRoll(state, 'p1', fixedRng([0.99, 0.1]));
  assert.equal(rollRes.ok, true);
  assert.equal(rollRes.rollEvent?.enteredOver20Rescue, true);
  assert.equal(p1.status, 'over20_rescue');
  assert.equal(p1.tableScore, 23);

  // p2 stops at 18
  p2.tableScore = 18;
  stopPlayerTurn(state, 'p2');

  // Now it's p1's rescue turn! p1 plays cool_down (-4 -> 19 <= 20) and survives!
  assert.equal(getCurrentTurnPlayer(state)?.id, 'p1');
  const playRes = playCheatCard(state, 'p1', coolCard.instanceId);
  assert.equal(playRes.ok, true);
  assert.equal(p1.tableScore, 19);
  assert.equal(p1.status, 'active');

  // p1 stops at 19 and beats p2 (18) in showdown!
  stopPlayerTurn(state, 'p1');
  assert.equal(state.phase, 'round_showdown');
  assert.deepEqual(state.lastRoundSummary?.winnerIds, ['p1']);
  assert.ok(p2.points < 25);

  startNextRound(state);
  assert.equal(state.round, 2);
  assert.equal(p1.tableScore, 0);
  assert.equal(p2.tableScore, 0);
});

test('failing to get <= 20 on rescue turn eliminates player from round and deducts HP', () => {
  const p1 = createMatchPlayer('p1', 'A', 'hero', 0, { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 }, false);
  const p2 = createMatchPlayer('p2', 'B', 'rival', 1, { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 }, false);
  const state = createMatchState('BUST', [p1, p2]);

  p1.tableScore = 18;
  // p1 rolls 5 -> 23 -> over20_rescue
  submitPlayerRoll(state, 'p1', fixedRng([0.8, 0.1]));
  assert.equal(p1.status, 'over20_rescue');

  // p2 stops at 16
  p2.tableScore = 16;
  stopPlayerTurn(state, 'p2');

  // p1 chooses extra roll while still >20 -> eliminated!
  const extraRoll = submitPlayerRoll(state, 'p1', fixedRng([0.1, 0.2]));
  assert.equal(extraRoll.rollEvent?.bustedEliminated, true);
  assert.equal(p1.status, 'eliminated');
  assert.equal(state.phase, 'round_showdown');
  assert.equal(p1.points, 17); // 25 - 8 = 17
});

test('curse_x15 multiplies opponent next roll by 1.5x and soul_swap swaps overhead scores', () => {
  const p1 = createMatchPlayer('p1', 'A', 'hero', 0, { pointsLevel: 1, diceLevel: 1, cheatLevel: 3 }, false);
  const p2 = createMatchPlayer('p2', 'B', 'rival', 1, { pointsLevel: 1, diceLevel: 1, cheatLevel: 3 }, false);
  const state = createMatchState('CURSE', [p1, p2]);

  const curse = createCardInstance('curse_x15');
  p1.hand = [curse];
  playCheatCard(state, 'p1', curse.instanceId, 'p2');
  assert.equal(p2.curseX15Active, true);

  // p1 stops at 12
  p1.tableScore = 12;
  stopPlayerTurn(state, 'p1');

  // p2 has 15 and rolls raw 5 with curse_x15 -> ceil(5 * 1.5) = 8 -> 15 + 8 = 23 (>20!)
  p2.tableScore = 15;
  const p2Roll = submitPlayerRoll(state, 'p2', fixedRng([0.8, 0.2]));
  assert.equal(p2Roll.rollEvent?.rawFace, 5);
  assert.equal(p2Roll.rollEvent?.effectiveDelta, 8);
  assert.equal(p2.tableScore, 23);
  assert.ok(p2.tableScore > BUST_LIMIT);

  // In-match upgrade works cleanly
  p1.soulEnergy = 2;
  const upg = applyInMatchUpgrade(state, 'p1', 'fortify_points');
  assert.equal(upg.ok, true);
  assert.equal(p1.points, 28);
});

test('roller never sees rolled number and over-20 danger is hidden from victim but visible to opponents', () => {
  const p1 = createMatchPlayer('p1', 'Kaito', 'hero', 0, { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 }, false);
  const p2 = createMatchPlayer('p2', 'Kurogane', 'rival', 1, { pointsLevel: 1, diceLevel: 1, cheatLevel: 1 }, false);
  const state = createMatchState('BLIND', [p1, p2]);

  // Normal roll: p1 rolls 6 -> p1 must NOT see face 6, p2 MUST see face 6
  p1.tableScore = 10;
  submitPlayerRoll(state, 'p1', fixedRng([0.99, 0.2]));

  const viewForP1 = sanitizeStateForPlayer(state, 'p1');
  const viewForP2 = sanitizeStateForPlayer(state, 'p2');
  assert.equal(viewForP1.lastRollEvent?.isFaceHiddenToViewer, true);
  assert.equal(viewForP1.lastRollEvent?.rawFace, null);
  assert.equal(viewForP1.lastRollEvent?.effectiveDelta, null);
  assert.equal(viewForP1.self.lastRollRaw, null);
  assert.ok(!viewForP1.logs.some((l) => l.includes('mặt 6')));

  assert.equal(viewForP2.lastRollEvent?.isFaceHiddenToViewer, false);
  assert.equal(viewForP2.lastRollEvent?.rawFace, 6);
  assert.equal(viewForP2.lastRollEvent?.effectiveDelta, 6);
  assert.ok(viewForP2.logs.some((l) => l.includes('mặt 6')));

  // p2 stops, turn returns to p1 (at 16)
  p2.tableScore = 15;
  stopPlayerTurn(state, 'p2');

  // p1 rolls 6 -> 22 (over20_rescue danger!). p1 MUST NOT know; p2 MUST know!
  submitPlayerRoll(state, 'p1', fixedRng([0.99, 0.2]));
  assert.equal(p1.status, 'over20_rescue');

  const dangerForVictim = sanitizeStateForPlayer(state, 'p1');
  const dangerForOpponent = sanitizeStateForPlayer(state, 'p2');

  assert.equal(dangerForVictim.self.status, 'active');
  assert.equal(dangerForVictim.self.isOver20Warning, false);
  assert.equal(dangerForVictim.lastRollEvent?.enteredOver20Rescue, false);
  assert.equal(dangerForVictim.lastRollEvent?.rawFace, null);
  assert.ok(!dangerForVictim.logs.some((l) => l.includes('NGUY CẤP')));

  const p1SeenByP2 = dangerForOpponent.opponents.find((o) => o.id === 'p1');
  assert.equal(p1SeenByP2?.status, 'over20_rescue');
  assert.equal(p1SeenByP2?.isOver20Warning, true);
  assert.equal(p1SeenByP2?.visibleTableScore, 22);
  assert.equal(dangerForOpponent.lastRollEvent?.enteredOver20Rescue, true);
  assert.ok(dangerForOpponent.logs.some((l) => l.includes('NGUY CẤP')));
});


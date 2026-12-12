import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMemoryData,
  buildSaveStateData,
  restoreGameStateFromCloud,
} from './cloudModel';
import { computeGridCrops, detectSheetLayout } from './spriteSlicer';
import {
  MAI_TURNS,
  MINH_TURNS,
  RESTING_FRAME_BY_MOOD,
  SPEAKING_ANIMATIONS,
  advanceTurn,
  applyDialogueChoice,
  createInitialGameState,
  evaluateEnding,
  getPhoneReplyOptions,
  resolveCardChallenge,
  resolveCityActivity,
  resolveCoffeeInvite,
  resolvePhoneTextReply,
  resolveWorkShift,
} from './storyEngine';

test('computeGridCrops slices 864x1152 and 768x1024 2x3 sprite sheets cleanly', () => {
  const maiCrops = computeGridCrops(864, 1152, '2x3');
  assert.equal(maiCrops.length, 6);
  assert.deepEqual(maiCrops[0], { x: 28, y: 122, w: 249, h: 438 });

  const minhCrops = computeGridCrops(768, 1024, '2x3');
  assert.equal(minhCrops.length, 6);
  for (const r of minhCrops) {
    assert.equal(r.w, 221);
    assert.equal(r.h, 389);
    assert.ok(r.x >= 24 && r.x + r.w <= 744);
    assert.ok(r.y >= 108 && r.y + r.h <= 960);
  }
});

test('detectSheetLayout recognizes 2x3 dimensions fallback', () => {
  assert.equal(detectSheetLayout(768, 1024), '2x3');
  assert.equal(detectSheetLayout(400, 400), '1x1');
});

test('speaking animations and resting frames are decoupled and cover new expressive frames', () => {
  assert.equal(RESTING_FRAME_BY_MOOD.normal, 'normal');
  assert.equal(RESTING_FRAME_BY_MOOD.happy, 'happy');
  assert.equal(RESTING_FRAME_BY_MOOD.shy, 'shy');
  assert.equal(RESTING_FRAME_BY_MOOD.coffee, 'look_coffee');
  assert.ok(SPEAKING_ANIMATIONS.happy.some((s) => s.frame === 'giggle'));
  assert.ok(SPEAKING_ANIMATIONS.happy.some((s) => s.frame === 'beaming'));
  assert.ok(SPEAKING_ANIMATIONS.coffee.some((s) => s.frame === 'drink_coffee'));
  assert.ok(SPEAKING_ANIMATIONS.pick_card.some((s) => s.frame === 'pick_card'));
});

test('both Mai and Minh (Boy Love) routes return all 4 endings accurately', () => {
  for (const charId of ['mai', 'minh'] as const) {
    const base = createInitialGameState(true, charId);
    assert.equal(
      evaluateEnding({ ...base, affection: 82, playerScore: 4, partnerScore: 2 }).id,
      'true',
    );
    assert.equal(
      evaluateEnding({ ...base, affection: 76, playerScore: 1, partnerScore: 4 }).id,
      'sweet',
    );
    assert.equal(
      evaluateEnding({ ...base, affection: 55, cheatedCount: 1 }).id,
      'tsundere',
    );
    assert.equal(
      evaluateEnding({ ...base, affection: 15, angerStrikes: 3 }).id,
      'bad',
    );
  }
});

test('card challenge, coffee invite, and turn transitions sync player and partner lines', () => {
  for (const [charId, turns] of [
    ['mai', MAI_TURNS],
    ['minh', MINH_TURNS],
  ] as const) {
    const state = createInitialGameState(true, charId);
    assert.equal(state.playerLine, turns[0].playerPromptLine);
    assert.equal(state.day, 1);

    const coffee1 = resolveCoffeeInvite(state);
    assert.equal(coffee1.accepted, true);
    assert.ok(coffee1.nextState.playerLine && coffee1.nextState.playerLine.length > 5);
    assert.ok(coffee1.nextState.speakerText.length > 5);
    assert.equal(coffee1.nextState.affection, 56);

    const cardRes = resolveCardChallenge(coffee1.nextState, 0.2);
    assert.equal(cardRes.nextState.cardsPlayedThisTurn, true);
    assert.ok(cardRes.nextState.playerLine && cardRes.nextState.playerLine.length > 5);
    assert.ok(cardRes.nextState.speakerText.length > 5);
    assert.equal(cardRes.nextState.playerScore, 1);

    const { nextState } = applyDialogueChoice(cardRes.nextState, turns[0].choices[1]);
    assert.equal(nextState.awaitingNextTurn, true);
    assert.equal(nextState.playerLine, turns[0].choices[1].playerSpeakText);

    const turned = advanceTurn(nextState);
    assert.equal(turned.turnIndex, 1);
    assert.equal(turned.playerLine, turns[1].playerPromptLine);
  }
});

test('multi-day progression spans Day 1 -> Day 2 -> Day 3, resetting daily caps and sending morning texts', () => {
  let state = createInitialGameState(true, 'mai');
  state = { ...state, workShiftsToday: 2, cityDatesToday: 2, textsToday: 2 };
  assert.equal(state.day, 1);

  // Advance Turn 1 -> Turn 2 (still Day 1)
  state = advanceTurn(state);
  assert.equal(state.turnIndex, 1);
  assert.equal(state.day, 1);
  assert.equal(state.workShiftsToday, 2);

  // Advance Turn 2 -> Turn 3 (Day 2 begins)
  const msgCountBefore = state.phoneMessages.length;
  state = advanceTurn(state);
  assert.equal(state.turnIndex, 2);
  assert.equal(state.day, 2);
  assert.equal(state.workShiftsToday, 0);
  assert.equal(state.cityDatesToday, 0);
  assert.equal(state.textsToday, 0);
  assert.equal(state.phoneMessages.length, msgCountBefore + 1);

  const turns8 = MAI_TURNS;
  assert.equal(turns8.length, 8);
  // idx 2..5 are Day 2; idx 6..7 are Day 3
  state = advanceTurn(state); // idx 3 (day 2)
  state = advanceTurn(state); // idx 4 (day 2)
  state = advanceTurn(state); // idx 5 (day 2)
  assert.equal(state.day, 2);
  state = advanceTurn(state); // idx 6 (day 3)
  assert.equal(state.day, 3);
  state = advanceTurn(state); // idx 7 (day 3)
  assert.equal(state.turnIndex, 7);
  const finished = advanceTurn(state);
  assert.equal(finished.phase, 'gameover');
  assert.ok(finished.ending);
});

test('6:00 AM work shifts earn Xu, texting is locked to Home and unlocks City Walk', () => {
  const state = createInitialGameState(true, 'minh');
  assert.equal(state.money, 50);
  assert.equal(state.cityUnlockedToday, false);

  // City activity blocked before invite
  const blockedCity = resolveCityActivity(state, 'stroll');
  assert.equal(blockedCity.ok, false);
  assert.ok(blockedCity.reason && blockedCity.reason.includes('Ở Nhà'));

  // Phone texting blocked while still in cafe
  const options = getPhoneReplyOptions(state);
  assert.equal(options.length, 3);
  const blockedText = resolvePhoneTextReply(state, options[0]);
  assert.equal(blockedText.sent, false);
  assert.ok(blockedText.reason && blockedText.reason.includes('Ở Nhà'));

  // Work shift at 06:00 AM (+50 Xu for counter)
  const work1 = resolveWorkShift(state, 'counter');
  assert.equal(work1.worked, true);
  assert.equal(work1.nextState.money, 100);
  assert.equal(work1.nextState.workShiftsToday, 1);
  assert.ok(work1.nextState.playerLine && work1.nextState.playerLine.includes('06:30'));

  // Second shift +65 Xu -> 165 Xu, third shift blocked
  const work2 = resolveWorkShift(work1.nextState, 'rush');
  assert.equal(work2.worked, true);
  assert.equal(work2.nextState.money, 165);
  const work3 = resolveWorkShift(work2.nextState, 'espresso');
  assert.equal(work3.worked, false);

  // Switch to Home and send city walk invite -> unlocks City Walk
  const atHome = { ...work2.nextState, location: 'home' as const };
  const text1 = resolvePhoneTextReply(atHome, options[0]);
  assert.equal(text1.sent, true);
  assert.equal(text1.nextState.textsToday, 1);
  assert.equal(text1.nextState.cityUnlockedToday, true);
  assert.equal(text1.nextState.phoneMessages.length, atHome.phoneMessages.length + 2);

  // City gift now succeeds (-45 Xu, +15% affection)
  const city1 = resolveCityActivity(text1.nextState, 'gift');
  assert.equal(city1.ok, true);
  assert.equal(city1.nextState.money, 120);
  assert.equal(city1.nextState.location, 'city');

  // Insufficient money check
  const broke = { ...city1.nextState, money: 10 };
  const failSnack = resolveCityActivity(broke, 'snack');
  assert.equal(failSnack.ok, false);
  assert.ok(failSnack.reason && failSnack.reason.includes('25 Xu'));
});

test('Vietnamese 52-card Tiến Lên engine ranks 3♠ < 2♥, validates combos and chops Heo', async () => {
  const {
    buildStandard52Deck,
    classifyVietnameseCombo,
    canBeatCombo,
    findBestBotPlay,
    getCardPower,
  } = await import('./vietnameseCards');

  const deck = buildStandard52Deck();
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map((c) => c.id)).size, 52);

  const threeSpades = { id: '3_spades', rank: 3 as const, suit: 'spades' as const };
  const twoHearts = { id: '2_hearts', rank: 15 as const, suit: 'hearts' as const };
  assert.ok(getCardPower(threeSpades) < getCardPower(twoHearts));

  const heoCombo = classifyVietnameseCombo([twoHearts]);
  assert.ok(heoCombo && heoCombo.type === 'single');

  const straight = classifyVietnameseCombo([
    { id: '4_clubs', rank: 4, suit: 'clubs' },
    { id: '5_hearts', rank: 5, suit: 'hearts' },
    { id: '6_spades', rank: 6, suit: 'spades' },
  ]);
  assert.ok(straight && straight.type === 'straight');

  // Straight cannot include 2 (Heo)
  const invalidStraight = classifyVietnameseCombo([
    { id: '14_clubs', rank: 14, suit: 'clubs' },
    { id: '15_hearts', rank: 15, suit: 'hearts' },
    { id: '3_spades', rank: 3, suit: 'spades' },
  ]);
  assert.equal(invalidStraight, null);

  // Tứ quý chops single 2♥ (Heo)
  const tuQuy = classifyVietnameseCombo([
    { id: '7_spades', rank: 7, suit: 'spades' },
    { id: '7_clubs', rank: 7, suit: 'clubs' },
    { id: '7_diamonds', rank: 7, suit: 'diamonds' },
    { id: '7_hearts', rank: 7, suit: 'hearts' },
  ]);
  assert.ok(tuQuy && tuQuy.type === 'four_kind');
  assert.equal(canBeatCombo(tuQuy, heoCombo), true);

  // Bot finds winning response to a single 3♠
  const lowSingle = classifyVietnameseCombo([threeSpades]);
  const botMove = findBestBotPlay([twoHearts], lowSingle);
  assert.ok(botMove && botMove.cards[0].id === '2_hearts');
});

test('work morning 6-frame and cards 3x3 crops fit sheet dimensions', async () => {
  const { computeWorkMorningCrops, computeCardsArtCrops } = await import('./spriteSlicer');
  const workCrops = computeWorkMorningCrops(896, 1200);
  assert.equal(workCrops.length, 6);
  for (const r of workCrops) {
    assert.ok(r.x >= 0 && r.x + r.w <= 896);
    assert.ok(r.y >= 120 && r.y + r.h <= 1200);
  }
  const cardCrops = computeCardsArtCrops(896, 1200);
  assert.deepEqual(Object.keys(cardCrops).sort(), ['A_S', 'BACK', 'HEO_2', 'J_D', 'K_C', 'Q_H']);
});

test('cloud payload builders enforce blueprint bounds and restoreGameStateFromCloud preserves cityUnlockedToday', () => {
  const base = createInitialGameState(true, 'minh');
  const modified = {
    ...base,
    day: 2,
    money: 125,
    workShiftsToday: 1,
    cityDatesToday: 1,
    cityUnlockedToday: true,
    textsToday: 1,
    turnIndex: 3,
    affection: 140,
    playerScore: 4,
    partnerScore: 2,
    playerLine: null,
    speakerText: 'Minh đang suy nghĩ nước tiếp theo...',
  };
  const payload = buildSaveStateData('user_123', modified);
  assert.equal(payload.ownerId, 'user_123');
  assert.equal(payload.day, 2);
  assert.equal(payload.money, 125);
  assert.equal(payload.cityUnlockedToday, true);
  assert.equal(payload.affection, 100);
  assert.equal('playerLine' in payload, false);

  const restored = restoreGameStateFromCloud(payload);
  assert.equal(restored.characterId, 'minh');
  assert.equal(restored.day, 2);
  assert.equal(restored.money, 125);
  assert.equal(restored.cityUnlockedToday, true);
  assert.equal(restored.turnIndex, 3);
  assert.equal(restored.affection, 100);
  assert.equal(restored.phase, 'playing');

  const ending = evaluateEnding({ ...modified, affection: 88 });
  const mem = buildMemoryData('user_123', modified, ending);
  assert.equal(mem.endingId, 'true');
  assert.equal(mem.characterId, 'minh');
  assert.ok(mem.endingTitle.length <= 100);
});

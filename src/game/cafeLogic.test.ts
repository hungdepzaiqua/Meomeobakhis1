import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateDaySummary,
  buyDecoration,
  buySupplyPack,
  buyUpgrade,
  canAddIngredientToMixer,
  canExtendToRecipe,
  createInitialCafeState,
  findMatchingRecipe,
  getCafeBonuses,
  getDifficultyConfig,
  getUnlockedDrinks,
} from './cafeLogic';

test('difficulty scales customer count, concurrency, and patience by player count', () => {
  const solo = getDifficultyConfig(1, 1);
  const duo = getDifficultyConfig(2, 1);
  const quad = getDifficultyConfig(4, 1);

  assert.equal(solo.playerCount, 1);
  assert.ok(solo.totalCustomers < duo.totalCustomers);
  assert.ok(duo.totalCustomers < quad.totalCustomers);
  assert.ok(solo.maxConcurrent < quad.maxConcurrent);
  assert.ok(solo.patienceMultiplier > quad.patienceMultiplier);
  assert.ok(solo.spawnIntervalSec > quad.spawnIntervalSec);
});

test('recipe matching finds exact drinks regardless of ingredient order', () => {
  const starter = getUnlockedDrinks([]);
  const milkCoffee = findMatchingRecipe(['milk', 'coffee'], starter);
  assert.equal(milkCoffee?.id, 'ca_phe_sua');

  const bacXiu = findMatchingRecipe(['ice', 'milk', 'coffee'], starter);
  assert.equal(bacXiu?.id, 'bac_xiu');

  // Tea pack is still locked
  const milkTea = findMatchingRecipe(['tea', 'milk', 'boba'], starter);
  assert.equal(milkTea, null);

  // Can extend coffee + milk to bac xiu (by adding ice)
  assert.equal(canExtendToRecipe(['coffee', 'milk'], starter), true);
  // Cannot add random tea when tea pack is locked
  assert.equal(canAddIngredientToMixer(['coffee'], 'tea', starter), false);
});

test('phone supply ordering deducts money and increments stock', () => {
  const initial = createInitialCafeState('Quán Góc Phố');
  assert.equal(initial.shopName, 'Quán Góc Phố');

  const res = buySupplyPack(initial, 'milk', 0);
  assert.equal(res.ok, true);
  assert.equal(res.state.money, initial.money - res.cost);
  assert.equal(res.state.stock.milk, initial.stock.milk + 8);

  const broke = { ...initial, money: 5 };
  const failRes = buySupplyPack(broke, 'coffee', 0);
  assert.equal(failRes.ok, false);
  assert.equal(failRes.state.stock.coffee, initial.stock.coffee);
});

test('decorations and upgrades apply bonuses and prevent duplicate purchases', () => {
  let state = { ...createInitialCafeState('Tiệm Sữa Đá'), money: 500 };

  const decoRes = buyDecoration(state, 'lanterns');
  assert.equal(decoRes.ok, true);
  state = decoRes.state;

  const dupDeco = buyDecoration(state, 'lanterns');
  assert.equal(dupDeco.ok, false);

  const upgRes = buyUpgrade(state, 'recipe_tea_pack');
  assert.equal(upgRes.ok, true);
  state = upgRes.state;

  const unlocked = getUnlockedDrinks(state.upgrades);
  assert.ok(unlocked.some((d) => d.id === 'tra_sua_tran_chau'));

  const bonuses = getCafeBonuses(state.upgrades, state.decorations);
  assert.equal(bonuses.tipBonusPct, 12);
});

test('day summary aggregates served drinks, tips, and net profit', () => {
  const summary = aggregateDaySummary(
    [
      {
        id: '1',
        drinkId: 'ca_phe_sua',
        drinkName: 'Cà Phê Sữa Đá',
        customerType: 'student',
        customerName: 'Sinh Viên',
        basePrice: 25,
        tip: 6,
        viralBonus: 0,
        speedRating: 'perfect',
        servedByPlayerId: 1,
      },
      {
        id: '2',
        drinkId: 'ca_phe_sua',
        drinkName: 'Cà Phê Sữa Đá',
        customerType: 'kol',
        customerName: 'KOL Review',
        basePrice: 25,
        tip: 10,
        viralBonus: 15,
        speedRating: 'perfect',
        isMasterwork: true,
        servedByPlayerId: 2,
      },
    ],
    1,
    0,
    24,
    1,
  );

  assert.equal(summary.totalServed, 2);
  assert.equal(summary.totalRevenue, 50);
  assert.equal(summary.totalTips, 16);
  assert.equal(summary.totalViralBonus, 15);
  assert.equal(summary.netProfit, 57);
  assert.equal(summary.masterworkCount, 1);
  assert.equal(summary.stars, 3);
  assert.equal(summary.drinkBreakdown[0].count, 2);
});

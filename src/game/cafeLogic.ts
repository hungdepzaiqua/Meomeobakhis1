import {
  DECORATION_CATALOG,
  DRINK_RECIPES,
  PHONE_SUPPLY_CATALOG,
  UPGRADE_CATALOG,
} from './cafeData';
import type {
  CafePersistentState,
  CustomerType,
  DaySummaryData,
  DecorationId,
  DifficultyConfig,
  DrinkId,
  DrinkRecipe,
  IngredientId,
  ServedOrderLog,
  UpgradeId,
  WeatherType,
} from './cafeTypes';

export function createInitialCafeState(shopName = 'Cà Phê Sữa Phố Nhỏ'): CafePersistentState {
  const cleanName = shopName.trim() || 'Cà Phê Sữa Phố Nhỏ';
  return {
    shopName: cleanName,
    day: 1,
    money: 150,
    reputation: 100,
    stock: {
      coffee: 12,
      milk: 12,
      tea: 6,
      boba: 4,
      matcha: 4,
      peach: 4,
    },
    decorations: [],
    upgrades: [],
    bestDayProfit: 0,
    totalAllTimeServed: 0,
  };
}

export function getWeatherForDay(day: number): WeatherType {
  const order: WeatherType[] = ['sunny', 'breezy', 'rainy', 'festival'];
  return order[(Math.max(1, day) - 1) % order.length];
}

export function getDifficultyConfig(playerCount: number, day: number): DifficultyConfig {
  const clampedPlayers = Math.max(1, Math.min(4, Math.round(playerCount)));
  const safeDay = Math.max(1, Math.round(day));
  const dayGrowth = safeDay - 1;

  const presets: Record<number, Omit<DifficultyConfig, 'totalCustomers' | 'spawnIntervalSec'>> = {
    1: {
      playerCount: 1,
      label: 'Thư Thái (1 Người)',
      description: 'Nhịp độ vừa vặn, khách kiên nhẫn hơn, tự do xoay sở một mình.',
      maxConcurrent: Math.min(5, 3 + Math.floor(dayGrowth / 2)),
      patienceMultiplier: 1.18,
      rewardMultiplier: 1.0,
      kolAndVipWeight: 0.14 + Math.min(0.12, dayGrowth * 0.02),
    },
    2: {
      playerCount: 2,
      label: 'Ăn Ý (2 Người)',
      description: 'Khách vào đều đặn, phối hợp lấy nguyên liệu và pha chế song song.',
      maxConcurrent: Math.min(6, 4 + Math.floor(dayGrowth / 2)),
      patienceMultiplier: 1.0,
      rewardMultiplier: 1.08,
      kolAndVipWeight: 0.2 + Math.min(0.14, dayGrowth * 0.025),
    },
    3: {
      playerCount: 3,
      label: 'Nhộn Nhịp (3 Người)',
      description: 'Giờ cao điểm đông đúc, nhiều khách VIP & KOL đòi hỏi phân công rõ ràng.',
      maxConcurrent: Math.min(8, 5 + Math.floor(dayGrowth / 2)),
      patienceMultiplier: 0.92,
      rewardMultiplier: 1.15,
      kolAndVipWeight: 0.26 + Math.min(0.16, dayGrowth * 0.03),
    },
    4: {
      playerCount: 4,
      label: 'Bão Đơn (4 Người)',
      description: 'Siêu đông thượng đế! Cần 1 người canh điện thoại nhập hàng & cả team tăng tốc.',
      maxConcurrent: Math.min(9, 7 + Math.floor(dayGrowth / 2)),
      patienceMultiplier: 0.85,
      rewardMultiplier: 1.25,
      kolAndVipWeight: 0.32 + Math.min(0.18, dayGrowth * 0.03),
    },
  };

  const base = presets[clampedPlayers];
  const baseCustomersByPlayers = [0, 5, 8, 11, 14][clampedPlayers];
  const totalCustomers = baseCustomersByPlayers + dayGrowth * (clampedPlayers + 1);

  const baseSpawnByPlayers = [0, 6.8, 5.2, 4.0, 3.1][clampedPlayers];
  const spawnIntervalSec = Math.max(1.8, Number((baseSpawnByPlayers - dayGrowth * 0.25).toFixed(2)));

  return {
    ...base,
    totalCustomers,
    spawnIntervalSec,
  };
}

export function getUnlockedDrinks(upgrades: UpgradeId[]): DrinkRecipe[] {
  return DRINK_RECIPES.filter((recipe) => {
    if (recipe.unlockGroup === 'starter') return true;
    if (recipe.unlockGroup === 'tea_pack') return upgrades.includes('recipe_tea_pack');
    if (recipe.unlockGroup === 'signature_pack') return upgrades.includes('recipe_signature_pack');
    return false;
  });
}

export interface CafeBonuses {
  brewSpeedMultiplier: number;
  moveSpeedMultiplier: number;
  patienceBonusPct: number;
  tipBonusPct: number;
  kolChanceBonus: number;
  hasThirdBrewStation: boolean;
  extraTables: boolean;
}

export function getCafeBonuses(upgrades: UpgradeId[], decorations: DecorationId[]): CafeBonuses {
  let brewSpeedMultiplier = 1;
  let moveSpeedMultiplier = 1;
  let patienceBonusPct = 0;
  let tipBonusPct = 0;
  let kolChanceBonus = 0;
  let extraTables = false;

  if (upgrades.includes('double_phin')) brewSpeedMultiplier *= 1.35;
  if (upgrades.includes('speed_skates')) moveSpeedMultiplier *= 1.28;
  if (upgrades.includes('tip_jar')) tipBonusPct += 25;

  for (const decoId of decorations) {
    const item = DECORATION_CATALOG.find((d) => d.id === decoId);
    if (!item) continue;
    patienceBonusPct += item.patienceBonus;
    tipBonusPct += item.tipBonusPct;
    kolChanceBonus += item.kolChanceBonus;
    if (item.extraSeat) extraTables = true;
  }

  return {
    brewSpeedMultiplier,
    moveSpeedMultiplier,
    patienceBonusPct,
    tipBonusPct,
    kolChanceBonus,
    hasThirdBrewStation: upgrades.includes('shaker_pro'),
    extraTables,
  };
}

function sameMultiset(a: IngredientId[], b: IngredientId[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((val, idx) => val === sortedB[idx]);
}

function isStrictSubset(candidate: IngredientId[], target: IngredientId[]): boolean {
  if (candidate.length >= target.length) return false;
  const pool = [...target];
  for (const item of candidate) {
    const idx = pool.indexOf(item);
    if (idx === -1) return false;
    pool.splice(idx, 1);
  }
  return true;
}

export function findMatchingRecipe(
  ingredients: IngredientId[],
  unlockedDrinks: DrinkRecipe[],
): DrinkRecipe | null {
  for (const recipe of unlockedDrinks) {
    if (sameMultiset(ingredients, recipe.ingredients)) {
      return recipe;
    }
  }
  return null;
}

export function canExtendToRecipe(
  ingredients: IngredientId[],
  unlockedDrinks: DrinkRecipe[],
): boolean {
  return unlockedDrinks.some((recipe) => isStrictSubset(ingredients, recipe.ingredients));
}

export function canAddIngredientToMixer(
  currentIngredients: IngredientId[],
  nextIngredient: IngredientId,
  unlockedDrinks: DrinkRecipe[],
): boolean {
  if (currentIngredients.length >= 3) return false;
  const proposed = [...currentIngredients, nextIngredient];
  return unlockedDrinks.some(
    (recipe) => sameMultiset(proposed, recipe.ingredients) || isStrictSubset(proposed, recipe.ingredients),
  );
}

export function buySupplyPack(
  state: CafePersistentState,
  ingredientId: Exclude<IngredientId, 'ice'>,
  discountPct = 0,
): { ok: boolean; state: CafePersistentState; cost: number; error?: string } {
  const item = PHONE_SUPPLY_CATALOG.find((c) => c.id === ingredientId);
  if (!item) {
    return { ok: false, state, cost: 0, error: 'Nguyên liệu không tồn tại.' };
  }
  const cost = Math.max(1, Math.round(item.packPrice * (1 - discountPct / 100)));
  if (state.money < cost) {
    return { ok: false, state, cost, error: 'Quỹ quán chưa đủ tiền để đặt hàng!' };
  }
  return {
    ok: true,
    cost,
    state: {
      ...state,
      money: state.money - cost,
      stock: {
        ...state.stock,
        [ingredientId]: (state.stock[ingredientId] ?? 0) + item.packSize,
      },
    },
  };
}

export function buyDecoration(
  state: CafePersistentState,
  decoId: DecorationId,
): { ok: boolean; state: CafePersistentState; error?: string } {
  const deco = DECORATION_CATALOG.find((d) => d.id === decoId);
  if (!deco) {
    return { ok: false, state, error: 'Món trang trí không tồn tại.' };
  }
  if (state.decorations.includes(decoId)) {
    return { ok: false, state, error: 'Quán đã sở hữu món trang trí này rồi.' };
  }
  if (state.money < deco.price) {
    return { ok: false, state, error: 'Chưa đủ xu để mua món trang trí này.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      money: state.money - deco.price,
      decorations: [...state.decorations, decoId],
    },
  };
}

export function buyUpgrade(
  state: CafePersistentState,
  upgradeId: UpgradeId,
): { ok: boolean; state: CafePersistentState; error?: string } {
  const upg = UPGRADE_CATALOG.find((u) => u.id === upgradeId);
  if (!upg) {
    return { ok: false, state, error: 'Nâng cấp không tồn tại.' };
  }
  if (state.upgrades.includes(upgradeId)) {
    return { ok: false, state, error: 'Đã nâng cấp hạng mục này rồi.' };
  }
  if (state.money < upg.price) {
    return { ok: false, state, error: 'Chưa đủ xu để nâng cấp.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      money: state.money - upg.price,
      upgrades: [...state.upgrades, upgradeId],
    },
  };
}

export function aggregateDaySummary(
  logs: ServedOrderLog[],
  day: number,
  totalAngry: number,
  totalExpenses: number,
  viralEventsTriggered: number,
): DaySummaryData {
  const drinkMap = new Map<
    DrinkId,
    { drinkId: DrinkId; drinkName: string; count: number; revenue: number; color: string }
  >();
  const customerMap = new Map<
    CustomerType,
    { customerType: CustomerType; customerName: string; count: number }
  >();

  let totalRevenue = 0;
  let totalTips = 0;
  let totalViralBonus = 0;
  let perfectCount = 0;
  let masterworkCount = 0;

  for (const log of logs) {
    totalRevenue += log.basePrice;
    totalTips += log.tip;
    totalViralBonus += log.viralBonus;
    if (log.speedRating === 'perfect') perfectCount += 1;
    if (log.isMasterwork) masterworkCount += 1;

    const recipe = DRINK_RECIPES.find((r) => r.id === log.drinkId);
    const existingDrink = drinkMap.get(log.drinkId);
    if (existingDrink) {
      existingDrink.count += 1;
      existingDrink.revenue += log.basePrice + log.tip + log.viralBonus;
    } else {
      drinkMap.set(log.drinkId, {
        drinkId: log.drinkId,
        drinkName: log.drinkName,
        count: 1,
        revenue: log.basePrice + log.tip + log.viralBonus,
        color: recipe?.color ?? '#A16638',
      });
    }

    const existingCustomer = customerMap.get(log.customerType);
    if (existingCustomer) {
      existingCustomer.count += 1;
    } else {
      customerMap.set(log.customerType, {
        customerType: log.customerType,
        customerName: log.customerName,
        count: 1,
      });
    }
  }

  const gross = totalRevenue + totalTips + totalViralBonus;
  const totalServed = logs.length;
  let stars: 1 | 2 | 3 = 1;
  if (
    totalServed > 0 &&
    totalAngry === 0 &&
    (perfectCount >= Math.ceil(totalServed * 0.5) || masterworkCount >= 1)
  ) {
    stars = 3;
  } else if (totalServed > 0 && totalAngry <= 1) {
    stars = 2;
  }

  return {
    day,
    totalServed,
    totalAngry,
    totalRevenue,
    totalTips,
    totalViralBonus,
    totalExpenses,
    netProfit: gross - totalExpenses,
    perfectCount,
    masterworkCount,
    viralEventsTriggered,
    stars,
    drinkBreakdown: Array.from(drinkMap.values()).sort((a, b) => b.count - a.count),
    customerHighlights: Array.from(customerMap.values()).sort((a, b) => b.count - a.count),
  };
}

export type GamePhase = 'title' | 'playing' | 'paused' | 'day_summary' | 'gameover';

export type PlayMode = 'local' | 'online';

export type IngredientId = 'coffee' | 'milk' | 'tea' | 'boba' | 'matcha' | 'peach' | 'ice';

export type DrinkId =
  | 'ca_phe_den'
  | 'ca_phe_sua'
  | 'bac_xiu'
  | 'tra_sua_tran_chau'
  | 'matcha_kem_sua'
  | 'tra_dao_cam_sa'
  | 'ca_phe_kem_matcha';

export type CustomerType =
  | 'student'
  | 'office'
  | 'auntie'
  | 'kol'
  | 'vip_couple'
  | 'shipper'
  | 'critic';

export type DecorationId =
  | 'plants'
  | 'lanterns'
  | 'vinyl_player'
  | 'checkin_corner'
  | 'oak_tables'
  | 'woven_rug'
  | 'pastry_case'
  | 'lucky_cat';

export type UpgradeId =
  | 'double_phin'
  | 'shaker_pro'
  | 'speed_skates'
  | 'tip_jar'
  | 'recipe_tea_pack'
  | 'recipe_signature_pack';

export type WeatherType = 'sunny' | 'breezy' | 'rainy' | 'festival';

export interface DrinkRecipe {
  id: DrinkId;
  name: string;
  shortName: string;
  ingredients: IngredientId[];
  price: number;
  brewTime: number; // seconds
  color: string;
  accentColor: string;
  hasBoba?: boolean;
  hasFoam?: boolean;
  isHot?: boolean;
  unlockGroup: 'starter' | 'tea_pack' | 'signature_pack';
  description: string;
}

export interface IngredientCatalogItem {
  id: Exclude<IngredientId, 'ice'>;
  name: string;
  unitLabel: string;
  packSize: number;
  packPrice: number;
  color: string;
  description: string;
}

export interface DecorationItem {
  id: DecorationId;
  name: string;
  price: number;
  effectLabel: string;
  description: string;
  patienceBonus: number;
  tipBonusPct: number;
  kolChanceBonus: number;
  extraSeat?: boolean;
}

export interface UpgradeItem {
  id: UpgradeId;
  name: string;
  price: number;
  effectLabel: string;
  description: string;
}

export interface DifficultyConfig {
  playerCount: number;
  label: string;
  description: string;
  totalCustomers: number;
  maxConcurrent: number;
  spawnIntervalSec: number;
  patienceMultiplier: number;
  rewardMultiplier: number;
  kolAndVipWeight: number;
}

export interface ServedOrderLog {
  id: string;
  drinkId: DrinkId;
  drinkName: string;
  customerType: CustomerType;
  customerName: string;
  basePrice: number;
  tip: number;
  viralBonus: number;
  speedRating: 'perfect' | 'good' | 'ok';
  isMasterwork?: boolean;
  servedByPlayerId: number;
}

export interface DaySummaryData {
  day: number;
  totalServed: number;
  totalAngry: number;
  totalRevenue: number;
  totalTips: number;
  totalViralBonus: number;
  totalExpenses: number;
  netProfit: number;
  perfectCount: number;
  masterworkCount: number;
  viralEventsTriggered: number;
  stars: 1 | 2 | 3;
  drinkBreakdown: Array<{
    drinkId: DrinkId;
    drinkName: string;
    count: number;
    revenue: number;
    color: string;
  }>;
  customerHighlights: Array<{
    customerType: CustomerType;
    customerName: string;
    count: number;
  }>;
}

export type HeldItem =
  | { kind: 'ingredient'; ingredientId: IngredientId }
  | { kind: 'drink'; drinkId: DrinkId; quality: 'normal' | 'masterwork' }
  | { kind: 'dirty_cup' };

export interface PlayerActor {
  id: number;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  walkPhase: number;
  dashTimer: number;
  dashCooldown: number;
  actionAnimTimer: number;
  actionKind: 'none' | 'brew' | 'serve' | 'clean' | 'phone';
  held: HeldItem | null;
  emoteText: string | null;
  emoteTimer: number;
  primaryColor: string;
  apronColor: string;
  hatStyle: 'cap' | 'beret' | 'headband' | 'glasses';
  targetX: number | null;
  targetY: number | null;
  pendingStationId: string | null;
  pendingCustomerId: string | null;
}

export type CustomerAnimState =
  | 'walking_in'
  | 'waiting_counter'
  | 'sitting_sipping'
  | 'celebrating'
  | 'angry_leaving'
  | 'happy_leaving';

export interface CustomerActor {
  id: string;
  type: CustomerType;
  displayName: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  walkPhase: number;
  animTimer: number;
  state: CustomerAnimState;
  desiredDrink: DrinkId;
  secondaryDrink?: DrinkId; // VIP couple can order 2 drinks!
  servedPrimary: boolean;
  servedSecondary: boolean;
  patience: number;
  maxPatience: number;
  seatIndex: number | null;
  queueIndex: number | null;
  reactionTimer: number;
  flashTimer: number;
  shirtColor: string;
  hairColor: string;
  accessory: 'backpack' | 'briefcase' | 'sunhat' | 'camera' | 'crown_pin' | 'helmet' | 'monocle';
}

export interface BrewStationState {
  id: string;
  label: string;
  x: number;
  y: number;
  ingredients: IngredientId[];
  brewingDrink: DrinkId | null;
  brewProgress: number; // 0..1
  brewDuration: number;
  readyDrink: DrinkId | null;
  sweetSpotTimer: number; // >0 means grabbing now produces 'masterwork'!
}

export interface CounterSlotState {
  id: string;
  x: number;
  y: number;
  item: HeldItem | null;
}

export interface CafeTableState {
  id: string;
  x: number;
  y: number;
  occupiedBy: string | null;
  hasDirtyCup: boolean;
  tipCoinValue: number;
  requiresOakUpgrade?: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'steam' | 'sparkle' | 'dust' | 'heart' | 'anger' | 'note' | 'flash' | 'coin';
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface DeliveryScooterAnim {
  active: boolean;
  x: number;
  y: number;
  crateText: string;
  progress: number;
}

export interface CafePersistentState {
  shopName: string;
  day: number;
  money: number;
  reputation: number;
  stock: Record<Exclude<IngredientId, 'ice'>, number>;
  decorations: DecorationId[];
  upgrades: UpgradeId[];
  bestDayProfit: number;
  totalAllTimeServed: number;
}

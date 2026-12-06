import {
  CUSTOMER_ARCHETYPES,
  DRINK_RECIPES,
  INGREDIENT_LABELS,
  PLAYER_PALETTES,
} from './cafeData';
import {
  aggregateDaySummary,
  canAddIngredientToMixer,
  canExtendToRecipe,
  findMatchingRecipe,
  getCafeBonuses,
  getDifficultyConfig,
  getUnlockedDrinks,
  getWeatherForDay,
} from './cafeLogic';
import type {
  BrewStationState,
  CafePersistentState,
  CafeTableState,
  CounterSlotState,
  CustomerActor,
  CustomerType,
  DaySummaryData,
  DeliveryScooterAnim,
  DrinkId,
  FloatingText,
  HeldItem,
  IngredientId,
  Particle,
  PlayerActor,
  ServedOrderLog,
  WeatherType,
} from './cafeTypes';
import { soundFx } from './soundFx';

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;

export interface IngredientStation {
  id: string;
  ingredientId: IngredientId;
  label: string;
  x: number;
  y: number;
}

export interface HudSnapshot {
  money: number;
  day: number;
  reputation: number;
  servedCount: number;
  totalCustomers: number;
  combo: number;
  feverActive: boolean;
  viralTimer: number;
  weather: WeatherType;
  stock: Record<Exclude<IngredientId, 'ice'>, number>;
  lowStockKeys: Exclude<IngredientId, 'ice'>[];
  activeEventText: string | null;
}

export interface WorldCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onStockChange: (stock: Record<Exclude<IngredientId, 'ice'>, number>, money: number) => void;
  onOpenPhone: () => void;
  onDayComplete: (summary: DaySummaryData, updatedPersistent: CafePersistentState) => void;
  onGameOver: (summary: DaySummaryData, updatedPersistent: CafePersistentState) => void;
}

const QUEUE_SLOTS = [
  { x: 245, y: 318 },
  { x: 370, y: 318 },
  { x: 495, y: 318 },
  { x: 620, y: 318 },
  { x: 745, y: 318 },
  { x: 870, y: 318 },
  { x: 995, y: 318 },
];

const SHIPPER_SLOT = { x: 1110, y: 318 };

export const INGREDIENT_STATIONS: IngredientStation[] = [
  { id: 'bin_coffee', ingredientId: 'coffee', label: 'Cà Phê', x: 175, y: 645 },
  { id: 'bin_milk', ingredientId: 'milk', label: 'Sữa Đặc', x: 330, y: 645 },
  { id: 'bin_tea', ingredientId: 'tea', label: 'Trà Ô Long', x: 485, y: 645 },
  { id: 'bin_boba', ingredientId: 'boba', label: 'Trân Châu', x: 640, y: 645 },
  { id: 'bin_matcha', ingredientId: 'matcha', label: 'Matcha', x: 795, y: 645 },
  { id: 'bin_peach', ingredientId: 'peach', label: 'Đào & Sả', x: 950, y: 645 },
  { id: 'bin_ice', ingredientId: 'ice', label: 'Đá Viên', x: 1105, y: 645 },
];

export const TRASH_STATION = { id: 'trash_sink', label: 'Bồn Rửa', x: 235, y: 392 };
export const PHONE_DESK_STATION = { id: 'phone_desk', label: 'Đặt Hàng', x: 1095, y: 392 };

const PARTICLE_POOL_SIZE = 140;

export class CafeWorldSimulation {
  public persistent: CafePersistentState;
  public playerCount: number;
  public players: PlayerActor[] = [];
  public customers: CustomerActor[] = [];
  public brewStations: BrewStationState[] = [];
  public passSlots: CounterSlotState[] = [];
  public tables: CafeTableState[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public scooter: DeliveryScooterAnim = {
    active: false,
    x: -140,
    y: 42,
    crateText: 'Hàng mới!',
    progress: 0,
  };

  public time = 0;
  public cameraShake = 0;
  public hitstopTimer = 0;
  public combo = 0;
  public viralTimer = 0;
  public viralEventsTriggered = 0;
  public activeEventText: string | null = null;
  public activeEventTimer = 0;

  private spawnedCount = 0;
  private spawnTimer = 0.25;
  private rushWaveTriggered = false;
  public rushTimer = 0;
  private totalAngry = 0;
  private dayExpenses = 0;
  private servedLogs: ServedOrderLog[] = [];
  private dayEnded = false;
  private endDelayTimer = 0;
  private particleCursor = 0;
  private hudEmitTimer = 0;
  private lastHudSignature = '';
  private callbacks: WorldCallbacks;
  private customerCounter = 0;
  private weather: WeatherType;

  // Input states
  private heldKeys = new Set<string>();
  private justPressedKeys = new Set<string>();
  private remoteInputs = new Map<number, { dx: number; dy: number; interact: boolean; dash: boolean }>();

  constructor(
    persistent: CafePersistentState,
    playerCount: number,
    callbacks: WorldCallbacks,
  ) {
    this.persistent = structuredClone(persistent);
    this.playerCount = Math.max(1, Math.min(4, playerCount));
    this.callbacks = callbacks;
    this.weather = getWeatherForDay(this.persistent.day);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 4,
        color: '#fff',
        kind: 'steam',
      });
    }

    this.initWorldEntities();
  }

  private initWorldEntities() {
    const bonuses = getCafeBonuses(this.persistent.upgrades, this.persistent.decorations);

    this.players = [];
    const spawnXs = [440, 580, 720, 860];
    for (let i = 0; i < this.playerCount; i++) {
      const pal = PLAYER_PALETTES[i];
      this.players.push({
        id: i + 1,
        name: `P${i + 1}`,
        x: spawnXs[i],
        y: 515,
        vx: 0,
        vy: 0,
        facingX: 0,
        facingY: -1,
        walkPhase: 0,
        dashTimer: 0,
        dashCooldown: 0,
        actionAnimTimer: 0,
        actionKind: 'none',
        held: null,
        emoteText: null,
        emoteTimer: 0,
        primaryColor: pal.primary,
        apronColor: pal.apron,
        hatStyle: pal.hat,
        targetX: null,
        targetY: null,
        pendingStationId: null,
        pendingCustomerId: null,
      });
    }

    this.brewStations = [
      {
        id: 'brew_1',
        label: 'Phin Pha #1',
        x: 380,
        y: 392,
        ingredients: [],
        brewingDrink: null,
        brewProgress: 0,
        brewDuration: 1,
        readyDrink: null,
        sweetSpotTimer: 0,
      },
      {
        id: 'brew_2',
        label: 'Phin Pha #2',
        x: 660,
        y: 392,
        ingredients: [],
        brewingDrink: null,
        brewProgress: 0,
        brewDuration: 1,
        readyDrink: null,
        sweetSpotTimer: 0,
      },
    ];

    if (bonuses.hasThirdBrewStation) {
      this.brewStations.push({
        id: 'brew_3',
        label: 'Máy Lắc #3',
        x: 940,
        y: 392,
        ingredients: [],
        brewingDrink: null,
        brewProgress: 0,
        brewDuration: 1,
        readyDrink: null,
        sweetSpotTimer: 0,
      });
    }

    this.passSlots = [
      { id: 'pass_1', x: 520, y: 392, item: null },
      { id: 'pass_2', x: 800, y: 392, item: null },
    ];

    this.tables = [
      { id: 'table_1', x: 410, y: 198, occupiedBy: null, hasDirtyCup: false, tipCoinValue: 0 },
      { id: 'table_2', x: 870, y: 198, occupiedBy: null, hasDirtyCup: false, tipCoinValue: 0 },
    ];
    if (bonuses.extraTables) {
      this.tables.push(
        { id: 'table_3', x: 205, y: 198, occupiedBy: null, hasDirtyCup: false, tipCoinValue: 0, requiresOakUpgrade: true },
        { id: 'table_4', x: 1075, y: 198, occupiedBy: null, hasDirtyCup: false, tipCoinValue: 0, requiresOakUpgrade: true },
      );
    }

    this.emitHud();
  }

  public onKeyDown(code: string) {
    if (!this.heldKeys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.heldKeys.add(code);
  }

  public onKeyUp(code: string) {
    this.heldKeys.delete(code);
  }

  public clearInputs() {
    this.heldKeys.clear();
    this.justPressedKeys.clear();
  }

  public setRemotePlayerInput(
    playerId: number,
    input: { dx: number; dy: number; interact: boolean; dash: boolean },
  ) {
    const existing = this.remoteInputs.get(playerId);
    this.remoteInputs.set(playerId, {
      dx: input.dx,
      dy: input.dy,
      interact: Boolean(input.interact || existing?.interact),
      dash: Boolean(input.dash || existing?.dash),
    });
  }

  public triggerEmote(playerId: number, text: string) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return;
    player.emoteText = text;
    player.emoteTimer = 2.2;
  }

  public addStockFromPhone(
    ingredientId: Exclude<IngredientId, 'ice'>,
    packSize: number,
    cost: number,
  ) {
    this.persistent.money = Math.max(0, this.persistent.money - cost);
    this.persistent.stock[ingredientId] = (this.persistent.stock[ingredientId] ?? 0) + packSize;
    this.dayExpenses += cost;
    this.scooter = {
      active: true,
      x: -140,
      y: 42,
      crateText: `+${packSize} ${INGREDIENT_LABELS[ingredientId].short}`,
      progress: 0,
    };
    this.addFloatingText(PHONE_DESK_STATION.x, PHONE_DESK_STATION.y - 30, `Giao +${packSize} ${INGREDIENT_LABELS[ingredientId].short}`, '#15803D');
    this.spawnBurst(640, 120, 12, '#FBBF24', 'sparkle');
    soundFx.phoneOrder();
    this.callbacks.onStockChange({ ...this.persistent.stock }, this.persistent.money);
    this.emitHud();
  }

  public handleCanvasClick(worldX: number, worldY: number) {
    // Allow direct click-to-move & interact for Player 1 (great for solo play & accessibility)
    const p1 = this.players[0];
    if (!p1) return;

    // Check if clicked on a waiting customer
    for (const c of this.customers) {
      if (c.state === 'waiting_counter' && Math.hypot(c.x - worldX, c.y - worldY) < 42) {
        p1.targetX = Math.max(180, Math.min(1150, c.x));
        p1.targetY = 442;
        p1.pendingCustomerId = c.id;
        p1.pendingStationId = null;
        return;
      }
    }

    // Check if clicked on a dirty table
    for (const t of this.tables) {
      if (t.hasDirtyCup && Math.hypot(t.x - worldX, t.y - worldY) < 46) {
        p1.targetX = t.x;
        p1.targetY = t.y + 42;
        p1.pendingStationId = t.id;
        p1.pendingCustomerId = null;
        return;
      }
    }

    // Check if clicked on any station
    const allStations: Array<{ id: string; x: number; y: number; approachY: number }> = [
      ...INGREDIENT_STATIONS.map((s) => ({ id: s.id, x: s.x, y: s.y, approachY: 590 })),
      ...this.brewStations.map((s) => ({ id: s.id, x: s.x, y: s.y, approachY: 445 })),
      ...this.passSlots.map((s) => ({ id: s.id, x: s.x, y: s.y, approachY: 445 })),
      { id: TRASH_STATION.id, x: TRASH_STATION.x, y: TRASH_STATION.y, approachY: 445 },
      { id: PHONE_DESK_STATION.id, x: PHONE_DESK_STATION.x, y: PHONE_DESK_STATION.y, approachY: 445 },
    ];

    for (const st of allStations) {
      if (Math.hypot(st.x - worldX, st.y - worldY) < 46) {
        p1.targetX = st.x;
        p1.targetY = st.approachY;
        p1.pendingStationId = st.id;
        p1.pendingCustomerId = null;
        return;
      }
    }

    // Otherwise walk to clicked position
    p1.targetX = Math.max(70, Math.min(WORLD_WIDTH - 70, worldX));
    p1.targetY = Math.max(150, Math.min(605, worldY));
    p1.pendingStationId = null;
    p1.pendingCustomerId = null;
  }

  public step(rawDt: number) {
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.5);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    if (this.viralTimer > 0) {
      this.viralTimer = Math.max(0, this.viralTimer - dt);
    }
    if (this.rushTimer > 0) {
      this.rushTimer = Math.max(0, this.rushTimer - dt);
    }
    if (this.activeEventTimer > 0) {
      this.activeEventTimer = Math.max(0, this.activeEventTimer - dt);
      if (this.activeEventTimer <= 0) {
        this.activeEventText = null;
      }
    }

    this.updateScooter(dt);
    this.updatePlayers(dt);
    this.updateBrewStations(dt);
    this.updateCustomers(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateAmbientDecorParticles(dt);
    this.checkDayCompletion(dt);

    this.justPressedKeys.clear();
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.12) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateScooter(dt: number) {
    if (!this.scooter.active) return;
    this.scooter.progress += dt * 0.45;
    this.scooter.x = -140 + this.scooter.progress * (WORLD_WIDTH + 280);
    if (Math.random() < 0.35) {
      this.spawnParticle(this.scooter.x - 28, this.scooter.y + 8, -30, -10, 0.45, 5, '#E7E5E4', 'dust');
    }
    if (this.scooter.progress >= 1) {
      this.scooter.active = false;
    }
  }

  private getKeyboardInputForPlayer(playerId: number): {
    dx: number;
    dy: number;
    interact: boolean;
    dash: boolean;
  } {
    let dx = 0;
    let dy = 0;
    let interact = false;
    let dash = false;

    if (playerId === 1) {
      if (this.heldKeys.has('KeyA') || (this.playerCount === 1 && this.heldKeys.has('ArrowLeft'))) dx -= 1;
      if (this.heldKeys.has('KeyD') || (this.playerCount === 1 && this.heldKeys.has('ArrowRight'))) dx += 1;
      if (this.heldKeys.has('KeyW') || (this.playerCount === 1 && this.heldKeys.has('ArrowUp'))) dy -= 1;
      if (this.heldKeys.has('KeyS') || (this.playerCount === 1 && this.heldKeys.has('ArrowDown'))) dy += 1;
      interact =
        this.justPressedKeys.has('KeyE') ||
        this.justPressedKeys.has('Space') ||
        (this.playerCount === 1 && this.justPressedKeys.has('Enter'));
      dash = this.justPressedKeys.has('ShiftLeft');
    } else if (playerId === 2) {
      if (this.heldKeys.has('ArrowLeft')) dx -= 1;
      if (this.heldKeys.has('ArrowRight')) dx += 1;
      if (this.heldKeys.has('ArrowUp')) dy -= 1;
      if (this.heldKeys.has('ArrowDown')) dy += 1;
      interact = this.justPressedKeys.has('Enter') || this.justPressedKeys.has('Slash');
      dash = this.justPressedKeys.has('ShiftRight') || this.justPressedKeys.has('Period');
    } else if (playerId === 3) {
      if (this.heldKeys.has('KeyJ')) dx -= 1;
      if (this.heldKeys.has('KeyL')) dx += 1;
      if (this.heldKeys.has('KeyI')) dy -= 1;
      if (this.heldKeys.has('KeyK')) dy += 1;
      interact = this.justPressedKeys.has('KeyU');
      dash = this.justPressedKeys.has('KeyO');
    } else if (playerId === 4) {
      if (this.heldKeys.has('KeyF')) dx -= 1;
      if (this.heldKeys.has('KeyH')) dx += 1;
      if (this.heldKeys.has('KeyT')) dy -= 1;
      if (this.heldKeys.has('KeyG')) dy += 1;
      interact = this.justPressedKeys.has('KeyR');
      dash = this.justPressedKeys.has('KeyY');
    }

    // Merge remote WebSocket input if present
    const remote = this.remoteInputs.get(playerId);
    if (remote) {
      if (remote.dx !== 0 || remote.dy !== 0) {
        dx = remote.dx;
        dy = remote.dy;
      }
      if (remote.interact) interact = true;
      if (remote.dash) dash = true;
      remote.interact = false;
      remote.dash = false;
    }

    return { dx, dy, interact, dash };
  }

  private updatePlayers(dt: number) {
    const bonuses = getCafeBonuses(this.persistent.upgrades, this.persistent.decorations);
    const baseSpeed = 245 * bonuses.moveSpeedMultiplier;

    for (const p of this.players) {
      if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.actionAnimTimer > 0) {
        p.actionAnimTimer = Math.max(0, p.actionAnimTimer - dt);
        if (p.actionAnimTimer === 0) p.actionKind = 'none';
      }
      if (p.emoteTimer > 0) {
        p.emoteTimer = Math.max(0, p.emoteTimer - dt);
        if (p.emoteTimer === 0) p.emoteText = null;
      }

      const input = this.getKeyboardInputForPlayer(p.id);
      let moveX = input.dx;
      let moveY = input.dy;

      // Cancel click-to-move if keyboard used
      if (moveX !== 0 || moveY !== 0) {
        p.targetX = null;
        p.targetY = null;
        p.pendingStationId = null;
        p.pendingCustomerId = null;
      } else if (p.targetX !== null && p.targetY !== null) {
        const diffX = p.targetX - p.x;
        const diffY = p.targetY - p.y;
        const dist = Math.hypot(diffX, diffY);
        if (dist > 10) {
          moveX = diffX / dist;
          moveY = diffY / dist;
        } else {
          p.targetX = null;
          p.targetY = null;
          if (p.pendingCustomerId) {
            this.tryInteractWithSpecificCustomer(p, p.pendingCustomerId);
            p.pendingCustomerId = null;
          } else if (p.pendingStationId) {
            this.tryInteractWithStationId(p, p.pendingStationId);
            p.pendingStationId = null;
          }
        }
      }

      if (input.dash && p.dashCooldown <= 0 && (moveX !== 0 || moveY !== 0)) {
        p.dashTimer = 0.16;
        p.dashCooldown = 0.75;
        soundFx.dash();
        this.spawnBurst(p.x, p.y + 12, 6, '#F5EFE6', 'dust');
      }

      const mag = Math.hypot(moveX, moveY);
      const speedMult = p.dashTimer > 0 ? 2.25 : 1;
      if (mag > 0.01) {
        const nx = moveX / mag;
        const ny = moveY / mag;
        p.vx = nx * baseSpeed * speedMult;
        p.vy = ny * baseSpeed * speedMult;
        p.facingX = nx;
        p.facingY = ny;
        p.walkPhase += Math.hypot(p.vx * dt, p.vy * dt) * 0.055;
      } else {
        p.vx = 0;
        p.vy = 0;
      }

      const nextX = p.x + p.vx * dt;
      const nextY = p.y + p.vy * dt;
      const resolved = this.resolveBaristaCollision(p.x, p.y, nextX, nextY);
      p.x = resolved.x;
      p.y = resolved.y;

      if (input.interact) {
        this.handlePlayerInteract(p);
      }
    }
  }

  private resolveBaristaCollision(oldX: number, oldY: number, newX: number, newY: number) {
    // Keep within cafe interior bounds
    let x = Math.max(64, Math.min(WORLD_WIDTH - 64, newX));
    let y = Math.max(152, Math.min(608, newY));

    // Main counter barrier: x from 175 to 1185, y from 352 to 424
    // Left swing gate is x < 175 so players can walk into dining floor to clean tables!
    const counterMinX = 175;
    const counterMaxX = 1185;
    const counterMinY = 352;
    const counterMaxY = 424;

    if (x > counterMinX && x < counterMaxX && y > counterMinY && y < counterMaxY) {
      if (oldY >= counterMaxY) {
        y = counterMaxY;
      } else if (oldY <= counterMinY) {
        y = counterMinY;
      } else if (oldX <= counterMinX) {
        x = counterMinX;
      } else {
        x = counterMaxX;
      }
    }

    return { x, y };
  }

  private tryInteractWithSpecificCustomer(p: PlayerActor, customerId: string) {
    const customer = this.customers.find((c) => c.id === customerId && c.state === 'waiting_counter');
    if (!customer) return;
    if (p.held?.kind === 'drink') {
      this.serveCustomer(p, customer);
    } else {
      this.addFloatingText(customer.x, customer.y - 45, 'Cần đồ uống!', '#DC2626');
    }
  }

  private tryInteractWithStationId(p: PlayerActor, stationId: string) {
    const ingBin = INGREDIENT_STATIONS.find((s) => s.id === stationId);
    if (ingBin) {
      this.interactWithIngredientBin(p, ingBin);
      return;
    }
    const brew = this.brewStations.find((s) => s.id === stationId);
    if (brew) {
      this.interactWithBrewStation(p, brew);
      return;
    }
    const pass = this.passSlots.find((s) => s.id === stationId);
    if (pass) {
      this.interactWithPassSlot(p, pass);
      return;
    }
    const table = this.tables.find((t) => t.id === stationId);
    if (table && table.hasDirtyCup) {
      this.cleanTable(p, table);
      return;
    }
    if (stationId === TRASH_STATION.id) {
      this.interactWithTrash(p);
      return;
    }
    if (stationId === PHONE_DESK_STATION.id) {
      p.actionAnimTimer = 0.25;
      p.actionKind = 'phone';
      this.callbacks.onOpenPhone();
    }
  }

  private handlePlayerInteract(p: PlayerActor) {
    // 1. Check nearby dirty table if in dining floor
    if (p.y < 365) {
      for (const table of this.tables) {
        if (table.hasDirtyCup && Math.hypot(p.x - table.x, p.y - table.y) < 75) {
          this.cleanTable(p, table);
          return;
        }
      }
    }

    // 2. Check nearby waiting customer across counter if holding a drink
    if (p.held?.kind === 'drink') {
      let closestCustomer: CustomerActor | null = null;
      let closestDist = 118;
      for (const c of this.customers) {
        if (c.state !== 'waiting_counter') continue;
        const dist = Math.hypot(p.x - c.x, p.y - c.y);
        if (dist < closestDist) {
          closestDist = dist;
          closestCustomer = c;
        }
      }
      if (closestCustomer) {
        this.serveCustomer(p, closestCustomer);
        return;
      }
    }

    // 3. Find closest interactive station within range
    let bestAction: (() => void) | null = null;
    let bestDist = 78;

    for (const bin of INGREDIENT_STATIONS) {
      const d = Math.hypot(p.x - bin.x, p.y - bin.y);
      if (d < bestDist) {
        bestDist = d;
        bestAction = () => this.interactWithIngredientBin(p, bin);
      }
    }

    for (const brew of this.brewStations) {
      const d = Math.hypot(p.x - brew.x, p.y - brew.y);
      if (d < bestDist) {
        bestDist = d;
        bestAction = () => this.interactWithBrewStation(p, brew);
      }
    }

    for (const pass of this.passSlots) {
      const d = Math.hypot(p.x - pass.x, p.y - pass.y);
      if (d < bestDist) {
        bestDist = d;
        bestAction = () => this.interactWithPassSlot(p, pass);
      }
    }

    const trashDist = Math.hypot(p.x - TRASH_STATION.x, p.y - TRASH_STATION.y);
    if (trashDist < bestDist) {
      bestDist = trashDist;
      bestAction = () => this.interactWithTrash(p);
    }

    const phoneDist = Math.hypot(p.x - PHONE_DESK_STATION.x, p.y - PHONE_DESK_STATION.y);
    if (phoneDist < bestDist) {
      bestDist = phoneDist;
      bestAction = () => {
        p.actionAnimTimer = 0.25;
        p.actionKind = 'phone';
        this.callbacks.onOpenPhone();
      };
    }

    if (bestAction) {
      bestAction();
    }
  }

  public getNearestInteractiveTarget(
    p: PlayerActor,
  ): { x: number; y: number; prompt: string; kind: 'station' | 'customer' | 'table' } | null {
    if (p.y < 365) {
      for (const table of this.tables) {
        if (table.hasDirtyCup && Math.hypot(p.x - table.x, p.y - table.y) < 78) {
          return { x: table.x, y: table.y, prompt: 'Dọn bàn', kind: 'table' };
        }
      }
    }

    if (p.held?.kind === 'drink') {
      let closestCustomer: CustomerActor | null = null;
      let closestDist = 122;
      for (const c of this.customers) {
        if (c.state !== 'waiting_counter') continue;
        const dist = Math.hypot(p.x - c.x, p.y - c.y);
        if (dist < closestDist) {
          closestDist = dist;
          closestCustomer = c;
        }
      }
      if (closestCustomer) {
        return {
          x: closestCustomer.x,
          y: closestCustomer.y,
          prompt: 'Giao ly!',
          kind: 'customer',
        };
      }
    }

    let bestTarget: { x: number; y: number; prompt: string; kind: 'station' } | null = null;
    let bestDist = 78;

    for (const bin of INGREDIENT_STATIONS) {
      const d = Math.hypot(p.x - bin.x, p.y - bin.y);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = { x: bin.x, y: bin.y, prompt: `Lấy ${INGREDIENT_LABELS[bin.ingredientId].short}`, kind: 'station' };
      }
    }

    for (const brew of this.brewStations) {
      const d = Math.hypot(p.x - brew.x, p.y - brew.y);
      if (d < bestDist) {
        bestDist = d;
        let prompt = 'Pha chế';
        if (brew.readyDrink) {
          prompt = brew.sweetSpotTimer > 0 ? 'Lấy Ly ★!' : 'Lấy ly';
        } else if (brew.brewingDrink) {
          prompt = 'Khuấy nhanh!';
        } else if (p.held?.kind === 'ingredient') {
          prompt = 'Bỏ vào phin';
        } else if (brew.ingredients.length > 0) {
          prompt = 'Bấm Pha!';
        }
        bestTarget = { x: brew.x, y: brew.y, prompt, kind: 'station' };
      }
    }

    for (const pass of this.passSlots) {
      const d = Math.hypot(p.x - pass.x, p.y - pass.y);
      if (d < bestDist) {
        bestDist = d;
        bestTarget = {
          x: pass.x,
          y: pass.y,
          prompt: pass.item ? 'Lấy đồ' : p.held ? 'Đặt tạm' : 'Quầy chuyền',
          kind: 'station',
        };
      }
    }

    const trashDist = Math.hypot(p.x - TRASH_STATION.x, p.y - TRASH_STATION.y);
    if (trashDist < bestDist) {
      bestDist = trashDist;
      bestTarget = { x: TRASH_STATION.x, y: TRASH_STATION.y, prompt: 'Rửa ly / Dọn', kind: 'station' };
    }

    const phoneDist = Math.hypot(p.x - PHONE_DESK_STATION.x, p.y - PHONE_DESK_STATION.y);
    if (phoneDist < bestDist) {
      bestTarget = { x: PHONE_DESK_STATION.x, y: PHONE_DESK_STATION.y, prompt: 'Đặt hàng', kind: 'station' };
    }

    return bestTarget;
  }

  private interactWithIngredientBin(p: PlayerActor, bin: IngredientStation) {
    if (p.held) {
      this.addFloatingText(p.x, p.y - 36, 'Tay đang bận!', '#B45309');
      return;
    }

    if (bin.ingredientId !== 'ice') {
      const currentStock = this.persistent.stock[bin.ingredientId] ?? 0;
      if (currentStock <= 0) {
        this.addFloatingText(bin.x, bin.y - 40, 'Hết hàng! Bấm Điện Thoại', '#DC2626');
        soundFx.customerAngry();
        return;
      }
      this.persistent.stock[bin.ingredientId] = currentStock - 1;
      this.callbacks.onStockChange({ ...this.persistent.stock }, this.persistent.money);
    }

    p.held = { kind: 'ingredient', ingredientId: bin.ingredientId };
    p.actionAnimTimer = 0.18;
    p.actionKind = 'brew';
    if (bin.ingredientId === 'ice') {
      soundFx.iceClink();
    } else {
      soundFx.pickup();
    }
    this.spawnBurst(bin.x, bin.y - 16, 5, INGREDIENT_LABELS[bin.ingredientId].color, 'sparkle');
    this.emitHud();
  }

  private interactWithBrewStation(p: PlayerActor, brew: BrewStationState) {
    const unlocked = getUnlockedDrinks(this.persistent.upgrades);
    const bonuses = getCafeBonuses(this.persistent.upgrades, this.persistent.decorations);

    // Case A: Station has a finished drink ready -> pick it up if hands free
    if (brew.readyDrink) {
      if (p.held) {
        this.addFloatingText(p.x, p.y - 36, 'Hãy đặt đồ trên tay xuống trước!', '#B45309');
        return;
      }
      const isMasterwork = brew.sweetSpotTimer > 0;
      p.held = {
        kind: 'drink',
        drinkId: brew.readyDrink,
        quality: isMasterwork ? 'masterwork' : 'normal',
      };
      brew.readyDrink = null;
      brew.ingredients = [];
      brew.brewProgress = 0;
      brew.sweetSpotTimer = 0;
      p.actionAnimTimer = 0.22;
      p.actionKind = 'brew';
      if (isMasterwork) {
        soundFx.serveSuccess(true);
        this.spawnBurst(brew.x, brew.y - 18, 12, '#FBBF24', 'sparkle');
        this.addFloatingText(brew.x, brew.y - 42, 'Ly Thượng Hạng ★!', '#D97706');
      } else {
        soundFx.pickup();
      }
      return;
    }

    // Currently brewing -> Active Stir/Shake boost!
    if (brew.brewingDrink) {
      brew.brewProgress += 0.24;
      p.actionAnimTimer = 0.16;
      p.actionKind = 'brew';
      soundFx.shakeBoost();
      this.spawnBurst(brew.x, brew.y - 16, 5, '#FDE047', 'steam');
      if (brew.brewProgress >= 1) {
        brew.readyDrink = brew.brewingDrink;
        brew.brewingDrink = null;
        brew.brewProgress = 1;
        brew.sweetSpotTimer = 2.6;
        soundFx.brewDone();
        this.spawnBurst(brew.x, brew.y - 20, 12, '#FBBF24', 'sparkle');
      } else {
        this.addFloatingText(brew.x, brew.y - 40, 'Khuấy nhanh!', '#D97706');
      }
      return;
    }

    // Case B: Player is holding an ingredient -> drop into station
    if (p.held?.kind === 'ingredient') {
      const ing = p.held.ingredientId;
      if (!canAddIngredientToMixer(brew.ingredients, ing, unlocked)) {
        this.addFloatingText(brew.x, brew.y - 42, 'Không hợp công thức!', '#DC2626');
        soundFx.customerAngry();
        return;
      }
      brew.ingredients.push(ing);
      p.held = null;
      p.actionAnimTimer = 0.22;
      p.actionKind = 'brew';
      if (ing === 'ice') {
        soundFx.iceClink();
      } else {
        soundFx.drop();
      }
      this.spawnBurst(brew.x, brew.y - 18, 6, INGREDIENT_LABELS[ing].color, 'sparkle');

      // Check if it's an exact match AND cannot be extended further (e.g., 3 ingredients) -> auto brew!
      const match = findMatchingRecipe(brew.ingredients, unlocked);
      if (match && !canExtendToRecipe(brew.ingredients, unlocked)) {
        brew.brewingDrink = match.id;
        brew.brewProgress = 0;
        brew.brewDuration = match.brewTime / bonuses.brewSpeedMultiplier;
        soundFx.brewStart();
      }
      return;
    }

    // Case C: Player has empty hands & current ingredients match a recipe -> start brewing!
    if (!p.held && brew.ingredients.length > 0) {
      const match = findMatchingRecipe(brew.ingredients, unlocked);
      if (match) {
        brew.brewingDrink = match.id;
        brew.brewProgress = 0;
        brew.brewDuration = match.brewTime / bonuses.brewSpeedMultiplier;
        p.actionAnimTimer = 0.28;
        p.actionKind = 'brew';
        soundFx.brewStart();
      } else {
        this.addFloatingText(brew.x, brew.y - 42, 'Thiếu nguyên liệu!', '#B45309');
      }
    }
  }

  private interactWithPassSlot(p: PlayerActor, slot: CounterSlotState) {
    if (p.held && !slot.item) {
      slot.item = p.held;
      p.held = null;
      soundFx.drop();
    } else if (!p.held && slot.item) {
      p.held = slot.item;
      slot.item = null;
      soundFx.pickup();
    } else if (p.held && slot.item) {
      const tmp = slot.item;
      slot.item = p.held;
      p.held = tmp;
      soundFx.pickup();
    }
  }

  private interactWithTrash(p: PlayerActor) {
    if (p.held) {
      if (p.held.kind === 'dirty_cup') {
        this.persistent.money += 8;
        this.addFloatingText(TRASH_STATION.x, TRASH_STATION.y - 34, '+8 xu Rửa Ly!', '#15803D');
        soundFx.coin();
      } else {
        this.addFloatingText(TRASH_STATION.x, TRASH_STATION.y - 34, 'Đã dọn sạch', '#78716C');
        soundFx.drop();
      }
      p.held = null;
      p.actionAnimTimer = 0.2;
      p.actionKind = 'clean';
      this.emitHud();
      return;
    }

    // Also allow clearing nearest brew station if stuck with partial ingredients
    for (const brew of this.brewStations) {
      if (!brew.brewingDrink && !brew.readyDrink && brew.ingredients.length > 0) {
        brew.ingredients = [];
        this.addFloatingText(brew.x, brew.y - 34, 'Đã rửa phin!', '#78716C');
        soundFx.drop();
        return;
      }
    }
  }

  private cleanTable(p: PlayerActor, table: CafeTableState) {
    if (!table.hasDirtyCup) return;
    table.hasDirtyCup = false;
    const tipEarned = table.tipCoinValue;
    table.tipCoinValue = 0;
    this.persistent.money += tipEarned;
    p.actionAnimTimer = 0.3;
    p.actionKind = 'clean';
    soundFx.coin();
    this.spawnBurst(table.x, table.y - 12, 10, '#FBBF24', 'coin');
    this.addFloatingText(table.x, table.y - 32, `+${tipEarned} xu dọn bàn!`, '#D97706');
    this.emitHud();
  }

  private serveCustomer(p: PlayerActor, customer: CustomerActor) {
    if (p.held?.kind !== 'drink') return;
    const heldDrinkId = p.held.drinkId;

    let matchedSlot: 'primary' | 'secondary' | null = null;
    if (!customer.servedPrimary && customer.desiredDrink === heldDrinkId) {
      matchedSlot = 'primary';
    } else if (
      customer.secondaryDrink &&
      !customer.servedSecondary &&
      customer.secondaryDrink === heldDrinkId
    ) {
      matchedSlot = 'secondary';
    }

    if (!matchedSlot) {
      this.addFloatingText(customer.x, customer.y - 52, 'Sai món rồi!', '#DC2626');
      soundFx.customerAngry();
      return;
    }

    // Consume drink
    const isMasterwork = p.held.quality === 'masterwork';
    p.held = null;
    p.actionAnimTimer = 0.25;
    p.actionKind = 'serve';

    if (matchedSlot === 'primary') {
      customer.servedPrimary = true;
    } else {
      customer.servedSecondary = true;
    }

    const recipe = DRINK_RECIPES.find((r) => r.id === heldDrinkId)!;
    const diff = getDifficultyConfig(this.playerCount, this.persistent.day);
    const bonuses = getCafeBonuses(this.persistent.upgrades, this.persistent.decorations);
    const arch = CUSTOMER_ARCHETYPES[customer.type];

    const patienceRatio = customer.patience / customer.maxPatience;
    const speedRating: 'perfect' | 'good' | 'ok' =
      patienceRatio >= 0.55 ? 'perfect' : patienceRatio >= 0.28 ? 'good' : 'ok';

    const qualityMult = isMasterwork ? 1.35 : 1.0;
    const basePrice = Math.round(recipe.price * diff.rewardMultiplier * qualityMult);
    let tip = Math.round(
      (speedRating === 'perfect' ? 8 : speedRating === 'good' ? 4 : 1) *
        arch.tipMultiplier *
        (1 + bonuses.tipBonusPct / 100) *
        qualityMult,
    );
    if (this.combo >= 4) {
      tip = Math.round(tip * 1.3);
    }
    if (this.rushTimer > 0) {
      tip = Math.round(tip * 1.25);
    }

    let viralBonus = 0;
    if (customer.type === 'kol' && (speedRating === 'perfect' || isMasterwork)) {
      viralBonus = Math.round(basePrice * 0.5);
      this.viralTimer = 18;
      this.viralEventsTriggered += 1;
      this.activeEventText = 'KOL Review Tích Cực! Viral Boost +40% thưởng!';
      this.activeEventTimer = 6;
      soundFx.cameraFlash();
      this.spawnBurst(customer.x, customer.y - 25, 16, '#FEF08A', 'flash');
      for (const other of this.customers) {
        if (other.state === 'waiting_counter') {
          other.patience = Math.min(other.maxPatience, other.patience + 8);
        }
      }
    } else if (customer.type === 'critic' && (isMasterwork || speedRating === 'perfect')) {
      viralBonus = 85;
      this.persistent.reputation = Math.min(100, this.persistent.reputation + 15);
      this.activeEventText = 'Nhà Phê Bình Chấm 5★! +85 xu & +15% Uy tín!';
      this.activeEventTimer = 6;
      soundFx.cameraFlash();
      this.spawnBurst(customer.x, customer.y - 25, 18, '#FBBF24', 'sparkle');
    }

    if (this.viralTimer > 0 && viralBonus === 0) {
      viralBonus = Math.round(basePrice * 0.25);
    }

    const totalGain = basePrice + tip + viralBonus;
    this.persistent.money += totalGain;
    this.persistent.reputation = Math.min(100, this.persistent.reputation + 2);
    this.persistent.totalAllTimeServed += 1;

    this.combo += 1;
    soundFx.setFeverMode(this.combo >= 4);
    this.hitstopTimer = speedRating === 'perfect' || isMasterwork ? 0.035 : 0;
    this.cameraShake = speedRating === 'perfect' || isMasterwork ? 0.24 : 0.1;

    this.servedLogs.push({
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      drinkId: recipe.id,
      drinkName: recipe.name,
      customerType: customer.type,
      customerName: customer.displayName,
      basePrice,
      tip,
      viralBonus,
      speedRating,
      isMasterwork,
      servedByPlayerId: p.id,
    });

    soundFx.serveSuccess(isMasterwork || speedRating === 'perfect');
    this.spawnBurst(customer.x, customer.y - 24, 12, '#FB7185', 'heart');
    this.spawnBurst(customer.x, customer.y - 20, 8, '#FBBF24', 'coin');
    this.addFloatingText(
      customer.x,
      customer.y - 54,
      `+${totalGain} xu${isMasterwork ? ' ★ Thượng Hạng!' : tip >= 8 ? ' (Tuyệt vời!)' : ''}`,
      isMasterwork ? '#D97706' : '#15803D',
    );

    // Check if all ordered drinks for this customer are fulfilled
    const allFulfilled =
      customer.servedPrimary && (!customer.secondaryDrink || customer.servedSecondary);

    if (allFulfilled) {
      // Shippers rush right out; others try to sit at an open table or celebrate & leave!
      const openTable =
        customer.type !== 'shipper'
          ? this.tables.find((t) => !t.occupiedBy && !t.hasDirtyCup)
          : undefined;

      if (openTable) {
        openTable.occupiedBy = customer.id;
        customer.seatIndex = this.tables.indexOf(openTable);
        customer.queueIndex = null;
        customer.state = 'sitting_sipping';
        customer.targetX = openTable.x;
        customer.targetY = openTable.y - 10;
        customer.animTimer = 4.6;
      } else {
        customer.queueIndex = null;
        customer.state = 'celebrating';
        customer.animTimer = 0.9;
      }
    } else {
      // VIP couple got 1 of 2 drinks -> boost patience while waiting for second cup
      customer.patience = Math.min(customer.maxPatience, customer.patience + 10);
    }

    this.callbacks.onStockChange({ ...this.persistent.stock }, this.persistent.money);
    this.emitHud();
  }

  private updateBrewStations(dt: number) {
    for (const brew of this.brewStations) {
      if (brew.readyDrink && brew.sweetSpotTimer > 0) {
        brew.sweetSpotTimer = Math.max(0, brew.sweetSpotTimer - dt);
      }
      if (!brew.brewingDrink) continue;
      brew.brewProgress += dt / brew.brewDuration;
      if (Math.random() < 0.35) {
        this.spawnParticle(
          brew.x + (Math.random() - 0.5) * 14,
          brew.y - 24,
          (Math.random() - 0.5) * 10,
          -26,
          0.7,
          5,
          '#FFFBEB',
          'steam',
        );
      }
      if (brew.brewProgress >= 1) {
        brew.readyDrink = brew.brewingDrink;
        brew.brewingDrink = null;
        brew.brewProgress = 1;
        brew.sweetSpotTimer = 2.6;
        soundFx.brewDone();
        this.spawnBurst(brew.x, brew.y - 20, 10, '#FBBF24', 'sparkle');
      }
    }
  }

  private updateCustomers(dt: number) {
    const diff = getDifficultyConfig(this.playerCount, this.persistent.day);
    const bonuses = getCafeBonuses(this.persistent.upgrades, this.persistent.decorations);

    const activeCustomers = this.customers.filter(
      (c) => c.state === 'walking_in' || c.state === 'waiting_counter',
    ).length;

    // Mid-Day Rush Wave event around halfway through the shift
    if (
      !this.rushWaveTriggered &&
      diff.totalCustomers >= 5 &&
      this.spawnedCount >= Math.floor(diff.totalCustomers * 0.5)
    ) {
      this.rushWaveTriggered = true;
      this.rushTimer = 16;
      this.activeEventText = 'Giờ Tan Tầm! Khách kéo đến đông vui (+25% Tip)!';
      this.activeEventTimer = 6;
      soundFx.rushAlert();
      for (let w = 0; w < 2; w++) {
        if (this.spawnedCount < diff.totalCustomers) {
          const rushSpawned = this.trySpawnCustomer(
            diff.kolAndVipWeight,
            bonuses.kolChanceBonus,
            diff.patienceMultiplier,
            bonuses.patienceBonusPct,
          );
          if (rushSpawned) this.spawnedCount += 1;
        }
      }
    }

    // Spawn logic
    if (this.spawnedCount < diff.totalCustomers) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && activeCustomers < diff.maxConcurrent) {
        const spawned = this.trySpawnCustomer(diff.kolAndVipWeight, bonuses.kolChanceBonus, diff.patienceMultiplier, bonuses.patienceBonusPct);
        if (spawned) {
          this.spawnedCount += 1;
          this.spawnTimer = diff.spawnIntervalSec * (0.85 + Math.random() * 0.3);
        } else {
          this.spawnTimer = 1.0;
        }
      }
    }

    // Count aunties waiting for passive aura
    const hasAuntieWaiting = this.customers.some(
      (c) => c.type === 'auntie' && c.state === 'waiting_counter',
    );

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const arch = CUSTOMER_ARCHETYPES[c.type];
      c.animTimer = Math.max(0, c.animTimer - dt);
      if (c.flashTimer > 0) c.flashTimer = Math.max(0, c.flashTimer - dt);

      if (c.state === 'walking_in') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const stepDist = arch.speed * dt;
          c.x += (dx / dist) * stepDist;
          c.y += (dy / dist) * stepDist;
          c.walkPhase += stepDist * 0.07;
        } else {
          c.x = c.targetX;
          c.y = c.targetY;
          c.state = 'waiting_counter';
        }
      } else if (c.state === 'waiting_counter') {
        const drainRate = hasAuntieWaiting && c.type !== 'auntie' ? 0.78 : 1.0;
        c.patience -= dt * drainRate;

        // KOL periodically takes camera flash photos!
        if (c.type === 'kol' && Math.random() < dt * 0.32) {
          c.flashTimer = 0.25;
          this.spawnBurst(c.x + 12, c.y - 22, 6, '#FEF9C3', 'flash');
        }

        if (c.patience <= 0) {
          c.patience = 0;
          c.state = 'angry_leaving';
          c.targetX = 640;
          c.targetY = 65;
          c.queueIndex = null;
          this.totalAngry += 1;
          this.combo = 0;
          soundFx.setFeverMode(false);
          this.persistent.reputation = Math.max(0, this.persistent.reputation - 15);
          soundFx.customerAngry();
          this.spawnBurst(c.x, c.y - 28, 10, '#EF4444', 'anger');
          this.addFloatingText(c.x, c.y - 48, 'Chờ lâu quá!', '#DC2626');
          this.emitHud();
        }
      } else if (c.state === 'celebrating') {
        c.walkPhase += dt * 10;
        if (c.animTimer <= 0) {
          c.state = 'happy_leaving';
          c.targetX = c.type === 'shipper' ? 1110 : 640;
          c.targetY = 65;
        }
      } else if (c.state === 'sitting_sipping') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const stepDist = arch.speed * dt;
          c.x += (dx / dist) * stepDist;
          c.y += (dy / dist) * stepDist;
          c.walkPhase += stepDist * 0.07;
        } else {
          c.x = c.targetX;
          c.y = c.targetY;
          if (Math.random() < 0.1) {
            this.spawnParticle(c.x + 8, c.y - 18, 0, -22, 0.9, 4, '#FFFBEB', 'steam');
          }
          if (c.animTimer <= 0) {
            // Leave dirty cup & bonus tip coin on table
            if (c.seatIndex !== null && this.tables[c.seatIndex]) {
              const t = this.tables[c.seatIndex];
              t.occupiedBy = null;
              t.hasDirtyCup = true;
              t.tipCoinValue = Math.round(6 + bonuses.tipBonusPct * 0.1);
            }
            c.state = 'happy_leaving';
            c.targetX = 640;
            c.targetY = 65;
          }
        }
      } else if (c.state === 'happy_leaving' || c.state === 'angry_leaving') {
        const dx = c.targetX - c.x;
        const dy = c.targetY - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const stepDist = arch.speed * 1.15 * dt;
          c.x += (dx / dist) * stepDist;
          c.y += (dy / dist) * stepDist;
          c.walkPhase += stepDist * 0.08;
        } else {
          this.customers.splice(i, 1);
        }
      }
    }
  }

  private trySpawnCustomer(
    kolAndVipWeight: number,
    kolBonus: number,
    patienceMultiplier: number,
    patienceBonusPct: number,
  ): boolean {
    const unlocked = getUnlockedDrinks(this.persistent.upgrades);
    if (unlocked.length === 0) return false;

    // Pick customer type
    const roll = Math.random();
    let type: CustomerType = 'student';
    const vipChance = kolAndVipWeight + kolBonus;
    const criticChance = this.persistent.day >= 2 ? 0.14 : 0.07;
    if (roll < criticChance) {
      type = 'critic';
    } else if (roll < criticChance + vipChance * 0.45) {
      type = 'kol';
    } else if (roll < criticChance + vipChance) {
      type = 'vip_couple';
    } else if (roll < criticChance + vipChance + 0.16) {
      type = 'shipper';
    } else if (roll < criticChance + vipChance + 0.42) {
      type = 'office';
    } else if (roll < criticChance + vipChance + 0.6) {
      type = 'auntie';
    } else {
      type = 'student';
    }

    // Find slot
    let queueIndex: number | null = null;
    let slotPos = SHIPPER_SLOT;
    if (type === 'shipper') {
      const shipperOccupied = this.customers.some(
        (c) => (c.state === 'walking_in' || c.state === 'waiting_counter') && c.type === 'shipper',
      );
      if (shipperOccupied) {
        type = 'student';
      }
    }

    if (type !== 'shipper') {
      const usedIndices = new Set(
        this.customers
          .filter((c) => c.queueIndex !== null)
          .map((c) => c.queueIndex as number),
      );
      const freeIdx = QUEUE_SLOTS.findIndex((_, idx) => !usedIndices.has(idx));
      if (freeIdx === -1) return false;
      queueIndex = freeIdx;
      slotPos = QUEUE_SLOTS[freeIdx];
    }

    // Bias drink choice softly by weather
    const pickDrink = (): DrinkId => {
      const pool = [...unlocked];
      if (this.weather === 'sunny') {
        const sunnyFav = pool.find((d) => d.id === 'tra_dao_cam_sa' || d.id === 'bac_xiu');
        if (sunnyFav && Math.random() < 0.42) return sunnyFav.id;
      } else if (this.weather === 'rainy') {
        const rainyFav = pool.find((d) => d.id === 'ca_phe_sua' || d.id === 'ca_phe_den');
        if (rainyFav && Math.random() < 0.48) return rainyFav.id;
      }
      return pool[Math.floor(Math.random() * pool.length)].id;
    };

    const arch = CUSTOMER_ARCHETYPES[type];
    const maxPatience = arch.basePatience * patienceMultiplier * (1 + patienceBonusPct);
    const shirt = arch.shirtColors[Math.floor(Math.random() * arch.shirtColors.length)];
    const hair = arch.hairColors[Math.floor(Math.random() * arch.hairColors.length)];
    this.customerCounter += 1;

    const actor: CustomerActor = {
      id: `cust_${this.customerCounter}`,
      type,
      displayName: arch.label,
      x: type === 'shipper' ? 1110 : 640,
      y: 122,
      targetX: slotPos.x,
      targetY: slotPos.y,
      walkPhase: 0,
      animTimer: 0,
      state: 'walking_in',
      desiredDrink: pickDrink(),
      secondaryDrink: type === 'vip_couple' ? pickDrink() : undefined,
      servedPrimary: false,
      servedSecondary: false,
      patience: maxPatience,
      maxPatience,
      seatIndex: null,
      queueIndex,
      reactionTimer: 0,
      flashTimer: 0,
      shirtColor: shirt,
      hairColor: hair,
      accessory: arch.accessory,
    };

    this.customers.push(actor);
    soundFx.doorbell();
    return true;
  }

  private checkDayCompletion(dt: number) {
    if (this.dayEnded) return;
    const diff = getDifficultyConfig(this.playerCount, this.persistent.day);

    // Loss check: if reputation reaches 0
    if (this.persistent.reputation <= 0) {
      this.endDelayTimer += dt;
      if (this.endDelayTimer >= 0.5) {
        this.dayEnded = true;
        const summary = aggregateDaySummary(
          this.servedLogs,
          this.persistent.day,
          this.totalAngry,
          this.dayExpenses,
          this.viralEventsTriggered,
        );
        soundFx.customerAngry();
        this.callbacks.onGameOver(summary, structuredClone(this.persistent));
      }
      return;
    }

    // All customers spawned and no customers still walking_in or waiting_counter (or celebrating)
    const pendingCustomers = this.customers.some(
      (c) => c.state === 'walking_in' || c.state === 'waiting_counter' || c.state === 'celebrating',
    );
    if (this.spawnedCount >= diff.totalCustomers && !pendingCustomers) {
      this.endDelayTimer += dt;
      if (this.endDelayTimer >= 0.8) {
        this.dayEnded = true;
        const summary = aggregateDaySummary(
          this.servedLogs,
          this.persistent.day,
          this.totalAngry,
          this.dayExpenses,
          this.viralEventsTriggered,
        );
        if (summary.netProfit > this.persistent.bestDayProfit) {
          this.persistent.bestDayProfit = summary.netProfit;
        }
        soundFx.dayComplete();
        this.callbacks.onDayComplete(summary, structuredClone(this.persistent));
      }
    }
  }

  // Used for automated/fast verification or "Đóng Sớm" if all remaining are served
  public forceFinishDayForTest() {
    const diff = getDifficultyConfig(this.playerCount, this.persistent.day);
    this.spawnedCount = diff.totalCustomers;
    this.customers = [];
    this.dayEnded = true;
    const summary = aggregateDaySummary(
      this.servedLogs,
      this.persistent.day,
      this.totalAngry,
      this.dayExpenses,
      this.viralEventsTriggered,
    );
    this.callbacks.onDayComplete(summary, structuredClone(this.persistent));
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string,
    kind: Particle['kind'],
  ) {
    const pt = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    pt.active = true;
    pt.x = x;
    pt.y = y;
    pt.vx = vx;
    pt.vy = vy;
    pt.life = maxLife;
    pt.maxLife = maxLife;
    pt.size = size;
    pt.color = color;
    pt.kind = kind;
  }

  private spawnBurst(x: number, y: number, count: number, color: string, kind: Particle['kind']) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 32 + Math.random() * 68;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 20,
        0.5 + Math.random() * 0.35,
        4 + Math.random() * 3,
        color,
        kind,
      );
    }
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind !== 'steam' && pt.kind !== 'note') {
        pt.vy += 85 * dt;
      }
    }
  }

  private updateAmbientDecorParticles(dt: number) {
    if (this.persistent.decorations.includes('vinyl_player') && Math.random() < dt * 2.2) {
      this.spawnParticle(140, 265, (Math.random() - 0.5) * 14, -26, 1.3, 8, '#F59E0B', 'note');
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({
      id: `ft_${Math.random().toString(36).slice(2, 8)}`,
      x,
      y,
      text,
      color,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 24 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private emitHud() {
    const diff = getDifficultyConfig(this.playerCount, this.persistent.day);
    const lowStockKeys = (Object.keys(this.persistent.stock) as Array<Exclude<IngredientId, 'ice'>>).filter(
      (k) => this.persistent.stock[k] <= 2,
    );
    const sig = `${Math.round(this.persistent.money)}|${this.persistent.day}|${Math.round(this.persistent.reputation)}|${this.servedLogs.length}|${this.combo}|${Math.ceil(this.viralTimer)}|${lowStockKeys.join(',')}|${this.activeEventText ?? ''}`;
    if (sig === this.lastHudSignature) return;
    this.lastHudSignature = sig;

    this.callbacks.onHudUpdate({
      money: this.persistent.money,
      day: this.persistent.day,
      reputation: this.persistent.reputation,
      servedCount: this.servedLogs.length,
      totalCustomers: diff.totalCustomers,
      combo: this.combo,
      feverActive: this.combo >= 4,
      viralTimer: this.viralTimer,
      weather: this.weather,
      stock: { ...this.persistent.stock },
      lowStockKeys,
      activeEventText: this.activeEventText,
    });
  }
}

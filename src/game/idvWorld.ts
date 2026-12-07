import { idvAudio } from './idvAudio';
import {
  CHARACTER_PROFILES,
  HUNTER_ATTACK_ACTIVE_SEC,
  HUNTER_ATTACK_WINDUP_SEC,
  HUNTER_BASE_SPEED,
  HUNTER_MISS_RECOVERY_SEC,
  KITE_WIN_SECONDS_1V1,
  MAP_HEIGHT,
  MAP_WIDTH,
  SURVIVOR_BASE_SPEED,
  SURVIVOR_LIST,
  createManorMapLayout,
} from './idvData';
import {
  applyHunterHitToSurvivor,
  computeVaultCrossTarget,
  evaluateMatchOutcome,
  evaluatePalletDropStun,
  hasLineOfSight,
  isActorNearPallet,
  isActorNearWindow,
  resolveCircleMovement,
} from './idvLogic';
import type {
  ActorEntity,
  ButterflyMark,
  CharacterId,
  CipherMachine,
  DungeonHatch,
  ExitGate,
  FloatingNotice,
  LanternLight,
  MatchMode,
  MatchResultSummary,
  ObstacleRect,
  PalletObject,
  Particle,
  RocketChair,
  RoleType,
  TalentId,
  WindowVault,
} from './idvTypes';

export interface PlayerMoveInput {
  moveX: number;
  moveY: number;
}

export type PlayerActionType = 'interact' | 'attack' | 'skill' | 'secondary' | 'stare';

export interface OnlineSlotConfig {
  playerSlot: number;
  name: string;
  role: RoleType;
  characterId: CharacterId;
  talent?: TalentId;
}

export interface MatchStartConfig {
  mode: MatchMode;
  localSlot: number;
  localRole: RoleType;
  localCharacter: CharacterId;
  localTalent: TalentId;
  localName: string;
  onlineSlots?: OnlineSlotConfig[];
}

export interface HudSnapshot {
  mode: MatchMode;
  elapsedSec: number;
  kiteTargetSec: number;
  ciphersDone: number;
  totalCiphersRequired: number;
  gatesPowered: boolean;
  localActorId: string;
  localRole: RoleType;
  localCharacter: CharacterId;
  localHealth: number;
  localMaxHealth: number;
  localState: ActorEntity['state'];
  localSkillCharges: number;
  localSkillCooldown: number;
  localPerfumeActive: boolean;
  localHealingSelf: boolean;
  localSelfHealProgress: number;
  localStareActive: boolean;
  hunterRecoveryTimer: number;
  hunterStunTimer: number;
  hunterForm: 'beauty' | 'prajna';
  beingStaredAt: boolean;
  terrorLevel: number;
  promptText: string | null;
  secondaryPromptText: string | null;
  survivors: Array<{
    id: string;
    name: string;
    characterId: CharacterId;
    health: number;
    state: ActorEntity['state'];
    chairCount: number;
    kiteSeconds: number;
  }>;
}

export interface NetWorldSnapshot {
  elapsedSec: number;
  actors: ActorEntity[];
  pallets: Array<Pick<PalletObject, 'id' | 'state' | 'animTimer' | 'droppedByActorId'>>;
  ciphers: Array<Pick<CipherMachine, 'id' | 'progress' | 'decoded'>>;
  exitGates: Array<Pick<ExitGate, 'id' | 'powered' | 'progress' | 'open'>>;
  chairs: Array<Pick<RocketChair, 'id' | 'occupiedBy' | 'countdown'>>;
  hatchOpen: boolean;
  butterflies: ButterflyMark[];
}

const MAX_PARTICLES = 180;

export class IdvWorldSimulation {
  public mode: MatchMode;
  public elapsedSec = 0;
  public finished = false;
  public result: MatchResultSummary | null = null;
  public isAuthoritativeHost = true;

  public obstacles: ObstacleRect[] = [];
  public windows: WindowVault[] = [];
  public pallets: PalletObject[] = [];
  public ciphers: CipherMachine[] = [];
  public exitGates: ExitGate[] = [];
  public chairs: RocketChair[] = [];
  public hatch!: DungeonHatch;
  public lanterns: LanternLight[] = [];
  public butterflies: ButterflyMark[] = [];

  public actors: ActorEntity[] = [];
  public localSlot: number;
  public particles: Particle[] = [];
  public notices: FloatingNotice[] = [];

  public cameraX = MAP_WIDTH / 2 - 640;
  public cameraY = MAP_HEIGHT / 2 - 400;
  public screenShake = 0;
  public terrorLevel = 0;
  public inChase = false;

  private slotInputs = new Map<number, PlayerMoveInput>();
  private cipherBeepAccum = 0;
  private localPrompt: string | null = null;
  private localSecondaryPrompt: string | null = null;

  constructor(config: MatchStartConfig, isAuthoritativeHost = true) {
    this.mode = config.mode;
    this.localSlot = config.localSlot;
    this.isAuthoritativeHost = isAuthoritativeHost;

    const layout = createManorMapLayout();
    this.obstacles = layout.obstacles;
    this.windows = layout.windows;
    this.pallets = layout.pallets;
    this.ciphers = layout.ciphers;
    this.exitGates = layout.exitGates;
    this.chairs = layout.chairs;
    this.hatch = layout.hatch;
    this.lanterns = layout.lanterns;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 3,
        color: '#ffffff',
        kind: 'mist',
      });
    }

    this.spawnActors(config, layout.hunterSpawn, layout.survivorSpawns);
    const local = this.getLocalActor();
    if (local) {
      this.cameraX = local.x - 640;
      this.cameraY = local.y - 400;
    }
  }

  private createActor(params: {
    id: string;
    slotIndex: number;
    name: string;
    role: RoleType;
    characterId: CharacterId;
    isBot: boolean;
    x: number;
    y: number;
    talent: TalentId;
  }): ActorEntity {
    const profile = CHARACTER_PROFILES[params.characterId];
    return {
      id: params.id,
      slotIndex: params.slotIndex,
      name: params.name,
      role: params.role,
      characterId: params.characterId,
      isBot: params.isBot,
      x: params.x,
      y: params.y,
      vx: 0,
      vy: 0,
      facingX: params.role === 'hunter' ? 0 : 0,
      facingY: params.role === 'hunter' ? 1 : -1,
      walkPhase: 0,
      radius: params.role === 'hunter' ? 21 : 18,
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
      vaultDuration: 0.45,
      vaultStartX: params.x,
      vaultStartY: params.y,
      vaultEndX: params.x,
      vaultEndY: params.y,
      vaultKind: null,
      isFastVault: false,
      actionAnimTimer: 0,
      rescueProgress: 0,
      attackPhase: 'idle',
      attackTimer: 0,
      attackDidHit: false,
      attackHitIds: [],
      skillCharges: profile.charges,
      skillCooldown: 0,
      perfumeSnapshot: null,
      elbowDashTimer: 0,
      elbowDashVx: 0,
      elbowDashVy: 0,
      geishaForm: 'beauty',
      geishaDashTimer: 0,
      geishaDashTargetX: params.x,
      geishaDashTargetY: params.y,
      beingStaredAt: false,
      stareActive: false,
      presence: 0,
      talent: params.talent,
      brokenWindowsCooldown: 0,
      kiteSeconds: 0,
      palletStuns: 0,
      vaultCount: 0,
      ciphersDecoded: 0,
      rescuesDone: 0,
      hitsLanded: 0,
      quickChatText: null,
      quickChatTimer: 0,
    };
  }

  private spawnActors(
    config: MatchStartConfig,
    hunterSpawn: { x: number; y: number },
    survivorSpawns: Array<{ x: number; y: number }>,
  ) {
    const onlineMap = new Map<number, OnlineSlotConfig>();
    if (config.onlineSlots) {
      for (const s of config.onlineSlots) {
        onlineMap.set(s.playerSlot, s);
      }
    }

    // Slot 0 = Hunter Geisha
    const hunterOnline = onlineMap.get(0);
    const isLocalHunter = config.localSlot === 0;
    this.actors.push(
      this.createActor({
        id: 'hunter_0',
        slotIndex: 0,
        name: isLocalHunter
          ? config.localName || 'Geisha'
          : hunterOnline
            ? hunterOnline.name
            : 'Michiko (Bot)',
        role: 'hunter',
        characterId: 'geisha',
        isBot: !isLocalHunter && !hunterOnline,
        x: hunterSpawn.x,
        y: hunterSpawn.y,
        talent: isLocalHunter ? config.localTalent : 'detention',
      }),
    );

    const survivorCount = this.mode === '1v1' ? 1 : 4;
    for (let i = 1; i <= survivorCount; i++) {
      const spawn = survivorSpawns[(i - 1) % survivorSpawns.length];
      const online = onlineMap.get(i);
      const isLocal = config.localSlot === i;
      const defaultChar = SURVIVOR_LIST[(i - 1) % SURVIVOR_LIST.length];
      const charId: CharacterId = isLocal
        ? config.localCharacter === 'geisha'
          ? 'perfumer'
          : config.localCharacter
        : online && online.characterId !== 'geisha'
          ? online.characterId
          : defaultChar;

      const profile = CHARACTER_PROFILES[charId];
      this.actors.push(
        this.createActor({
          id: `sur_${i}`,
          slotIndex: i,
          name: isLocal
            ? config.localName || profile.name
            : online
              ? online.name
              : `${profile.name} (Bot)`,
          role: 'survivor',
          characterId: charId,
          isBot: !isLocal && !online,
          x: spawn.x,
          y: spawn.y,
          talent: isLocal ? config.localTalent : 'broken_windows',
        }),
      );
    }
  }

  public getLocalActor(): ActorEntity | undefined {
    return this.actors.find((a) => a.slotIndex === this.localSlot) ?? this.actors[0];
  }

  public getHunter(): ActorEntity {
    return this.actors.find((a) => a.role === 'hunter')!;
  }

  public getSurvivors(): ActorEntity[] {
    return this.actors.filter((a) => a.role === 'survivor');
  }

  public setSlotInput(slotIndex: number, input: PlayerMoveInput) {
    this.slotInputs.set(slotIndex, input);
  }

  public triggerQuickChat(slotIndex: number, text: string) {
    const actor = this.actors.find((a) => a.slotIndex === slotIndex);
    if (!actor) return;
    actor.quickChatText = text;
    actor.quickChatTimer = 3.5;
  }

  public handleSlotAction(slotIndex: number, action: PlayerActionType) {
    if (this.finished) return;
    const actor = this.actors.find((a) => a.slotIndex === slotIndex);
    if (!actor || actor.stunTimer > 0) return;

    if (actor.role === 'hunter') {
      this.performHunterAction(actor, action);
    } else {
      this.performSurvivorAction(actor, action);
    }
  }

  private getSolidRectsForActor(actor: ActorEntity) {
    const rects = this.obstacles
      .filter((o) => o.blocksMovement)
      .map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h }));

    // Dropped / dropping / breaking pallets block movement; windows block movement unless vaulting
    for (const p of this.pallets) {
      if (p.state === 'dropped' || p.state === 'dropping' || p.state === 'breaking') {
        rects.push({ x: p.x, y: p.y, w: p.w, h: p.h });
      }
    }
    for (const w of this.windows) {
      rects.push({ x: w.x, y: w.y, w: w.w, h: w.h });
    }
    // Closed exit gates block movement
    for (const g of this.exitGates) {
      if (!g.open) {
        rects.push({ x: g.x, y: g.y, w: g.w, h: g.h });
      }
    }
    void actor;
    return rects;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    size: number,
    color: string,
    kind: Particle['kind'],
  ) {
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = life;
        p.maxLife = life;
        p.size = size;
        p.color = color;
        p.kind = kind;
        return;
      }
    }
  }

  private addNotice(x: number, y: number, text: string, color: string) {
    this.notices.push({
      id: `${Date.now()}_${Math.random()}`,
      x,
      y: y - 28,
      text,
      color,
      life: 1.55,
      maxLife: 1.55,
    });
    if (this.notices.length > 16) this.notices.shift();
  }

  private isLocalSoundNear(x: number, y: number): boolean {
    const local = this.getLocalActor();
    if (!local) return true;
    return Math.hypot(local.x - x, local.y - y) < 620;
  }

  private performSurvivorAction(sur: ActorEntity, action: PlayerActionType) {
    if (sur.state === 'downed' || sur.state === 'chaired' || sur.state === 'eliminated' || sur.state === 'escaped') {
      return;
    }

    if (action === 'stare') {
      sur.stareActive = !sur.stareActive;
      if (sur.stareActive && sur.slotIndex === this.localSlot) {
        idvAudio.stareBack();
      }
      return;
    }

    if (action === 'skill') {
      this.activateSurvivorSkill(sur);
      return;
    }

    if (action === 'interact' || action === 'attack') {
      if (sur.vaultTimer > 0 || sur.elbowDashTimer > 0) return;

      // 1. Rescue / Heal downed or chaired teammate (1v4)
      if (this.mode === '1v4') {
        const chairedAlly = this.actors.find(
          (a) => a.id !== sur.id && a.role === 'survivor' && a.state === 'chaired' && Math.hypot(a.x - sur.x, a.y - sur.y) < 82,
        );
        if (chairedAlly) {
          chairedAlly.state = 'injured';
          chairedAlly.health = 1;
          chairedAlly.invulnTimer = 1.6;
          chairedAlly.hitSpeedBoostTimer = 1.5;
          const chair = this.chairs.find((c) => c.occupiedBy === chairedAlly.id);
          if (chair) chair.occupiedBy = null;
          sur.rescuesDone += 1;
          this.addNotice(chairedAlly.x, chairedAlly.y, 'Giải Cứu Thành Công!', '#6ee7b7');
          if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.doctorHeal();
          return;
        }

        const downedAlly = this.actors.find(
          (a) => a.id !== sur.id && a.role === 'survivor' && a.state === 'downed' && Math.hypot(a.x - sur.x, a.y - sur.y) < 76,
        );
        if (downedAlly) {
          downedAlly.state = 'injured';
          downedAlly.health = 1;
          downedAlly.invulnTimer = 1.2;
          sur.rescuesDone += 1;
          this.addNotice(downedAlly.x, downedAlly.y, 'Đã Dìu Dậy!', '#6ee7b7');
          if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.doctorHeal();
          return;
        }
      }

      // 2. Drop upright Pallet nearby
      const upPallet = this.pallets.find((p) => p.state === 'up' && isActorNearPallet(sur, p, 72));
      if (upPallet) {
        upPallet.state = 'dropping';
        upPallet.animTimer = 0.22;
        upPallet.droppedByActorId = sur.id;
        sur.actionAnimTimer = 0.25;

        // Nudge Survivor safely out of the pallet rect onto the side they dropped from
        const cx = upPallet.x + upPallet.w / 2;
        const cy = upPallet.y + upPallet.h / 2;
        if (upPallet.orientation === 'h') {
          sur.y = sur.y < cy ? upPallet.y - sur.radius - 4 : upPallet.y + upPallet.h + sur.radius + 4;
        } else {
          sur.x = sur.x < cx ? upPallet.x - sur.radius - 4 : upPallet.x + upPallet.w + sur.radius + 4;
        }

        const hunter = this.getHunter();
        if (evaluatePalletDropStun(hunter, upPallet) && hunter.geishaDashTimer <= 0) {
          hunter.stunTimer = 2.5;
          hunter.attackPhase = 'idle';
          hunter.attackTimer = 0;
          sur.palletStuns += 1;
          this.screenShake = 10;
          this.addNotice(hunter.x, hunter.y, 'CHOÁNG VÁN PALLET! +2.5s', '#fbbf24');
          for (let k = 0; k < 14; k++) {
            const ang = (k / 14) * Math.PI * 2;
            this.spawnParticle(hunter.x, hunter.y, Math.cos(ang) * 90, Math.sin(ang) * 90, 0.7, 4, '#fbbf24', 'star');
          }
          if (this.isLocalSoundNear(upPallet.x, upPallet.y)) idvAudio.palletStun();
        } else {
          for (let k = 0; k < 8; k++) {
            this.spawnParticle(cx, cy, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, 0.45, 4, '#b48a5a', 'wood');
          }
          if (this.isLocalSoundNear(upPallet.x, upPallet.y)) idvAudio.palletSlam();
        }
        return;
      }

      // 3. Vault dropped Pallet
      const droppedPallet = this.pallets.find((p) => p.state === 'dropped' && isActorNearPallet(sur, p, 70));
      if (droppedPallet) {
        const target = computeVaultCrossTarget(sur.x, sur.y, droppedPallet, 34);
        sur.vaultTimer = 0.46;
        sur.vaultDuration = 0.46;
        sur.vaultStartX = sur.x;
        sur.vaultStartY = sur.y;
        sur.vaultEndX = target.endX;
        sur.vaultEndY = target.endY;
        sur.vaultKind = 'pallet';
        sur.isFastVault = true;
        sur.vaultCount += 1;
        sur.isHealingSelf = false;
        if (sur.talent === 'broken_windows' && sur.brokenWindowsCooldown <= 0) {
          sur.hitSpeedBoostTimer = Math.max(sur.hitSpeedBoostTimer, 2.3);
          sur.brokenWindowsCooldown = 28;
          this.addNotice(sur.x, sur.y, 'Phá Vỡ Cửa Sổ! +Tốc', '#a7f3d0');
        }
        if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.vault(true);
        return;
      }

      // 4. Vault Window
      const win = this.windows.find((w) => isActorNearWindow(sur, w, 68));
      if (win) {
        const target = computeVaultCrossTarget(sur.x, sur.y, win, 36);
        const fast = Math.hypot(sur.vx, sur.vy) > 90;
        const dur = fast ? 0.42 : 0.62;
        sur.vaultTimer = dur;
        sur.vaultDuration = dur;
        sur.vaultStartX = sur.x;
        sur.vaultStartY = sur.y;
        sur.vaultEndX = target.endX;
        sur.vaultEndY = target.endY;
        sur.vaultKind = 'window';
        sur.isFastVault = fast;
        sur.vaultCount += 1;
        sur.isHealingSelf = false;
        if (sur.talent === 'broken_windows' && sur.brokenWindowsCooldown <= 0) {
          sur.hitSpeedBoostTimer = Math.max(sur.hitSpeedBoostTimer, 2.5);
          sur.brokenWindowsCooldown = 28;
          this.addNotice(sur.x, sur.y, 'Phá Vỡ Cửa Sổ! +Tốc', '#a7f3d0');
        }
        if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.vault(fast);
        return;
      }

      // 5. Escape through Dungeon Hatch (1v4 when open)
      if (this.mode === '1v4' && this.hatch.open && Math.hypot(sur.x - this.hatch.x, sur.y - this.hatch.y) < 62) {
        sur.state = 'escaped';
        this.addNotice(sur.x, sur.y, `${sur.name} Thoát Qua Hầm!`, '#fde047');
        return;
      }
    }
  }

  private activateSurvivorSkill(sur: ActorEntity) {
    if (sur.characterId === 'perfumer') {
      if (sur.perfumeSnapshot) {
        // Rewind back to perfume spot and restore health!
        const snap = sur.perfumeSnapshot;
        sur.x = snap.x;
        sur.y = snap.y;
        sur.health = snap.health;
        sur.state = snap.state;
        sur.delayedHitTimer = 0;
        sur.perfumeSnapshot = null;
        this.addNotice(sur.x, sur.y, 'Hồi Hương Vong Ưu!', '#e9d5ff');
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          this.spawnParticle(sur.x, sur.y, Math.cos(a) * 85, Math.sin(a) * 85, 0.7, 5, '#d8b4fe', 'perfume');
        }
        if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.perfumeRewind();
      } else if (sur.skillCharges > 0 && sur.skillCooldown <= 0) {
        sur.skillCharges -= 1;
        sur.skillCooldown = 1.0;
        sur.perfumeSnapshot = {
          x: sur.x,
          y: sur.y,
          health: sur.health,
          state: sur.state,
          timer: 4.0,
        };
        this.addNotice(sur.x, sur.y, 'Xịt Nước Hoa (4s)', '#c084fc');
        for (let i = 0; i < 12; i++) {
          this.spawnParticle(sur.x, sur.y, (Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50, 0.8, 6, '#c084fc', 'perfume');
        }
        if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.perfumeSpray();
      }
    } else if (sur.characterId === 'doctor') {
      if (sur.health < sur.maxHealth) {
        sur.isHealingSelf = !sur.isHealingSelf;
        if (sur.isHealingSelf) {
          this.addNotice(sur.x, sur.y, 'Đang Tự Chữa Trị...', '#5eead4');
        }
      } else {
        this.addNotice(sur.x, sur.y, 'Máu Đã Đầy', '#99f6e4');
      }
    } else if (sur.characterId === 'mercenary') {
      if (sur.skillCharges > 0 && sur.skillCooldown <= 0 && sur.vaultTimer <= 0) {
        sur.skillCharges -= 1;
        sur.skillCooldown = 2.6;
        const inp = this.slotInputs.get(sur.slotIndex);
        let dx = inp?.moveX || sur.facingX;
        let dy = inp?.moveY || sur.facingY;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
        sur.elbowDashTimer = 0.42;
        sur.elbowDashVx = dx * 560;
        sur.elbowDashVy = dy * 560;
        sur.facingX = dx;
        sur.facingY = dy;
        this.addNotice(sur.x, sur.y, 'Lướt Đệm Khuỷu Tay!', '#bef264');
        for (let i = 0; i < 10; i++) {
          this.spawnParticle(sur.x, sur.y, -dx * 120 + (Math.random() - 0.5) * 60, -dy * 120 + (Math.random() - 0.5) * 60, 0.45, 5, '#a3e635', 'mist');
        }
        if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.elbowDash();
      }
    }
  }

  private performHunterAction(hunter: ActorEntity, action: PlayerActionType) {
    if (hunter.vaultTimer > 0) return;

    if (action === 'attack') {
      if (hunter.attackPhase !== 'idle' || hunter.geishaDashTimer > 0) return;
      hunter.attackPhase = 'windup';
      hunter.attackTimer = HUNTER_ATTACK_WINDUP_SEC;
      hunter.attackDidHit = false;
      hunter.attackHitIds = [];
      if (this.isLocalSoundNear(hunter.x, hunter.y)) idvAudio.geishaSwing();
      return;
    }

    if (action === 'skill') {
      // Geisha Swallowtail Dash!
      if (hunter.skillCooldown > 0 || hunter.attackPhase === 'recovery') return;
      const target = this.findGeishaDashTarget(hunter);
      if (!target) {
        this.addNotice(hunter.x, hunter.y, 'Không Có Mục Tiêu / Đang Bị Nhìn Mặt!', '#fca5a5');
        if (hunter.beingStaredAt && this.isLocalSoundNear(hunter.x, hunter.y)) {
          idvAudio.stareBack();
        }
        return;
      }
      hunter.geishaForm = 'prajna';
      hunter.geishaDashTimer = 0.46;
      hunter.geishaDashTargetX = target.x;
      hunter.geishaDashTargetY = target.y;
      hunter.skillCooldown = hunter.talent === 'detention' ? 6.5 : 7.5;
      const dx = target.x - hunter.x;
      const dy = target.y - hunter.y;
      const d = Math.hypot(dx, dy) || 1;
      hunter.facingX = dx / d;
      hunter.facingY = dy / d;
      this.addNotice(hunter.x, hunter.y, 'Sát Na · Bướm Quỷ!', '#f87171');
      for (let i = 0; i < 14; i++) {
        this.spawnParticle(hunter.x, hunter.y, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140, 0.7, 5, '#ef4444', 'petal');
      }
      if (this.isLocalSoundNear(hunter.x, hunter.y)) idvAudio.butterflyDash();
      return;
    }

    if (action === 'secondary') {
      // Drop Swallowtail Butterfly ahead
      if (hunter.actionAnimTimer > 0) return;
      const tx = Math.max(80, Math.min(MAP_WIDTH - 80, hunter.x + hunter.facingX * 260));
      const ty = Math.max(80, Math.min(MAP_HEIGHT - 80, hunter.y + hunter.facingY * 260));
      this.butterflies.push({
        id: `bf_${Date.now()}_${Math.random()}`,
        x: tx,
        y: ty,
        life: 25,
      });
      if (this.butterflies.length > 3) this.butterflies.shift();
      hunter.actionAnimTimer = 0.35;
      this.addNotice(tx, ty, 'Yến Vĩ Điệp', '#fb7185');
      for (let i = 0; i < 8; i++) {
        this.spawnParticle(tx, ty, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.6, 4, '#fb7185', 'petal');
      }
      return;
    }

    if (action === 'interact') {
      // 1. If carrying downed Survivor (1v4), place on nearby empty Rocket Chair
      if (hunter.carryingSurvivorId) {
        const emptyChair = this.chairs.find(
          (c) => !c.occupiedBy && Math.hypot(c.x - hunter.x, c.y - hunter.y) < 88,
        );
        if (emptyChair) {
          const sur = this.actors.find((a) => a.id === hunter.carryingSurvivorId);
          if (sur) {
            hunter.carryingSurvivorId = null;
            sur.carriedByHunterId = null;
            sur.chairCount += 1;
            if (sur.chairCount >= 3) {
              sur.state = 'eliminated';
              this.addNotice(emptyChair.x, emptyChair.y, `${sur.name} Bị Loại!`, '#ef4444');
            } else {
              sur.state = 'chaired';
              sur.x = emptyChair.x;
              sur.y = emptyChair.y;
              emptyChair.occupiedBy = sur.id;
              emptyChair.countdown = sur.chairCount === 2 ? 24 : 45;
              emptyChair.maxCountdown = emptyChair.countdown;
              this.addNotice(emptyChair.x, emptyChair.y, 'Đã Trói Lên Ghế Tên Lửa!', '#f87171');
            }
            if (this.isLocalSoundNear(emptyChair.x, emptyChair.y)) idvAudio.chairLock();
          }
          return;
        }
      }

      // 2. Pick up downed Survivor in 1v4
      if (this.mode === '1v4' && !hunter.carryingSurvivorId) {
        const downed = this.actors.find(
          (a) => a.role === 'survivor' && a.state === 'downed' && !a.carriedByHunterId && Math.hypot(a.x - hunter.x, a.y - hunter.y) < 76,
        );
        if (downed) {
          hunter.carryingSurvivorId = downed.id;
          downed.carriedByHunterId = hunter.id;
          this.addNotice(hunter.x, hunter.y, `Đang Bế ${downed.name}`, '#fca5a5');
          return;
        }
      }

      // 3. Smash dropped pallet
      const droppedPallet = this.pallets.find((p) => p.state === 'dropped' && isActorNearPallet(hunter, p, 78));
      if (droppedPallet) {
        droppedPallet.state = 'breaking';
        droppedPallet.animTimer = hunter.talent === 'trump_card' ? 0.92 : 1.2;
        hunter.stunTimer = droppedPallet.animTimer;
        if (this.isLocalSoundNear(droppedPallet.x, droppedPallet.y)) idvAudio.palletSlam();
        return;
      }

      // 4. Vault window
      const win = this.windows.find((w) => isActorNearWindow(hunter, w, 72));
      if (win) {
        const target = computeVaultCrossTarget(hunter.x, hunter.y, win, 38);
        const dur = hunter.talent === 'trump_card' ? 0.72 : 0.94;
        hunter.vaultTimer = dur;
        hunter.vaultDuration = dur;
        hunter.vaultStartX = hunter.x;
        hunter.vaultStartY = hunter.y;
        hunter.vaultEndX = target.endX;
        hunter.vaultEndY = target.endY;
        hunter.vaultKind = 'window';
        hunter.isFastVault = false;
        if (this.isLocalSoundNear(hunter.x, hunter.y)) idvAudio.vault(false);
        return;
      }
    }
  }

  private findGeishaDashTarget(hunter: ActorEntity): { x: number; y: number } | null {
    // 1. Check nearby dropped Butterfly first (bypasses stare!)
    const activeSurvivors = this.getSurvivors().filter(
      (s) => s.state === 'healthy' || s.state === 'injured',
    );
    let bestButterfly: ButterflyMark | null = null;
    let bestBfScore = Infinity;
    for (const bf of this.butterflies) {
      const distFromHunter = Math.hypot(bf.x - hunter.x, bf.y - hunter.y);
      if (distFromHunter > 480 || distFromHunter < 45) continue;
      for (const s of activeSurvivors) {
        const dSur = Math.hypot(s.x - bf.x, s.y - bf.y);
        if (dSur < bestBfScore) {
          bestBfScore = dSur;
          bestButterfly = bf;
        }
      }
    }
    if (bestButterfly && bestBfScore < 260) {
      return { x: bestButterfly.x, y: bestButterfly.y };
    }

    // 2. Otherwise dash directly to nearest unobstructed Survivor if NOT stared at
    if (hunter.beingStaredAt) return null;

    let bestSur: ActorEntity | null = null;
    let bestDist = 470;
    for (const s of activeSurvivors) {
      const d = Math.hypot(s.x - hunter.x, s.y - hunter.y);
      if (d > 65 && d < bestDist && hasLineOfSight(hunter.x, hunter.y, s.x, s.y, this.obstacles)) {
        bestDist = d;
        bestSur = s;
      }
    }
    if (bestSur) {
      return { x: bestSur.x, y: bestSur.y };
    }

    if (bestButterfly) {
      return { x: bestButterfly.x, y: bestButterfly.y };
    }
    return null;
  }

  public step(dt: number, viewWidth = 1280, viewHeight = 760) {
    if (this.finished) {
      this.updateParticles(dt);
      this.updateNotices(dt);
      return;
    }

    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    this.elapsedSec += clampedDt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - clampedDt * 24);

    // Update Butterflies & Pallets
    for (let i = this.butterflies.length - 1; i >= 0; i--) {
      this.butterflies[i].life -= clampedDt;
      if (this.butterflies[i].life <= 0) this.butterflies.splice(i, 1);
    }

    for (const p of this.pallets) {
      if (p.state === 'dropping') {
        p.animTimer -= clampedDt;
        if (p.animTimer <= 0) p.state = 'dropped';
      } else if (p.state === 'breaking') {
        p.animTimer -= clampedDt;
        if (p.animTimer <= 0) p.state = 'broken';
      }
    }

    // Update Geisha Stare Check
    const hunter = this.getHunter();
    const survivors = this.getSurvivors();
    let stared = false;
    for (const s of survivors) {
      if ((s.state === 'healthy' || s.state === 'injured') && s.stareActive) {
        const d = Math.hypot(hunter.x - s.x, hunter.y - s.y);
        if (d < 460 && hasLineOfSight(s.x, s.y, hunter.x, hunter.y, this.obstacles)) {
          stared = true;
          // Auto face Geisha while holding Stare Back
          s.facingX = (hunter.x - s.x) / (d || 1);
          s.facingY = (hunter.y - s.y) / (d || 1);
        }
      }
    }
    hunter.beingStaredAt = stared;
    if (stared && hunter.geishaDashTimer > 0) {
      // Cancel direct stare dash if no nearby butterfly!
      const nearBf = this.butterflies.some((b) => Math.hypot(b.x - hunter.geishaDashTargetX, b.y - hunter.geishaDashTargetY) < 40);
      if (!nearBf) {
        hunter.geishaDashTimer = 0;
        this.addNotice(hunter.x, hunter.y, 'Bị Nhìn Mặt · Hủy Lướt!', '#fcd34d');
      }
    }

    // Run Bots & Actors
    for (const actor of this.actors) {
      this.updateActorTimers(actor, clampedDt);
      if (actor.isBot && this.isAuthoritativeHost) {
        this.runBotBrain(actor, clampedDt);
      }
      this.moveAndSimulateActor(actor, clampedDt);
    }

    // 1v4 Objectives: Ciphers, Chairs, Gates, Hatch
    if (this.mode === '1v4') {
      this.update1v4Objectives(clampedDt);
    }

    // Update Kite Seconds & Terror Radius Audio
    this.updateChaseAndTension(clampedDt);

    // Update camera smoothly onto local player
    const local = this.getLocalActor();
    if (local) {
      const targetCamX = Math.max(0, Math.min(MAP_WIDTH - viewWidth, local.x - viewWidth / 2));
      const targetCamY = Math.max(0, Math.min(MAP_HEIGHT - viewHeight, local.y - viewHeight / 2));
      const lerp = 1 - Math.exp(-8.5 * clampedDt);
      this.cameraX += (targetCamX - this.cameraX) * lerp;
      this.cameraY += (targetCamY - this.cameraY) * lerp;
      this.updateLocalPrompts(local);
    }

    this.updateParticles(clampedDt);
    this.updateNotices(clampedDt);

    // Evaluate Win / Loss (1v1 240s kite rule or 1v4 outcome)
    const outcome = evaluateMatchOutcome(this.mode, this.elapsedSec, this.actors);
    if (outcome.finished && outcome.winner) {
      this.finished = true;
      idvAudio.stopChaseEngine();
      const localWon = outcome.winner === (local?.role ?? 'survivor');
      idvAudio.matchEnd(localWon);
      this.result = {
        mode: this.mode,
        winner: outcome.winner,
        reason: outcome.reason,
        durationSec: this.elapsedSec,
        kiteTargetSec: KITE_WIN_SECONDS_1V1,
        ciphersDone: this.ciphers.filter((c) => c.decoded).length,
        totalCiphersRequired: this.mode === '1v1' ? 0 : 5,
        survivorsEscaped: survivors.filter((s) => s.state === 'escaped').length,
        survivorsEliminated: survivors.filter((s) => s.state === 'eliminated').length,
        actors: this.actors.map((a) => ({
          id: a.id,
          name: a.name,
          role: a.role,
          characterId: a.characterId,
          state: a.state,
          kiteSeconds: a.kiteSeconds,
          palletStuns: a.palletStuns,
          vaultCount: a.vaultCount,
          ciphersDecoded: a.ciphersDecoded,
          rescuesDone: a.rescuesDone,
          hitsLanded: a.hitsLanded,
        })),
      };
    }
  }

  private updateActorTimers(actor: ActorEntity, dt: number) {
    if (actor.hitSpeedBoostTimer > 0) actor.hitSpeedBoostTimer = Math.max(0, actor.hitSpeedBoostTimer - dt);
    if (actor.invulnTimer > 0) actor.invulnTimer = Math.max(0, actor.invulnTimer - dt);
    if (actor.stunTimer > 0) actor.stunTimer = Math.max(0, actor.stunTimer - dt);
    if (actor.skillCooldown > 0) actor.skillCooldown = Math.max(0, actor.skillCooldown - dt);
    if (actor.brokenWindowsCooldown > 0) actor.brokenWindowsCooldown = Math.max(0, actor.brokenWindowsCooldown - dt);
    if (actor.actionAnimTimer > 0) actor.actionAnimTimer = Math.max(0, actor.actionAnimTimer - dt);
    if (actor.quickChatTimer > 0) {
      actor.quickChatTimer -= dt;
      if (actor.quickChatTimer <= 0) actor.quickChatText = null;
    }

    // Perfumer 4s Euphoria timer
    if (actor.perfumeSnapshot) {
      actor.perfumeSnapshot.timer -= dt;
      if (actor.perfumeSnapshot.timer <= 0) {
        actor.perfumeSnapshot = null;
      }
    }

    // Mercenary Iron Will delayed fear
    if (actor.delayedHitTimer > 0 && actor.state === 'injured') {
      actor.delayedHitTimer -= dt;
      if (actor.delayedHitTimer <= 0) {
        actor.delayedHitTimer = 0;
        actor.health = 0;
        actor.state = 'downed';
        actor.isHealingSelf = false;
        this.addNotice(actor.x, actor.y, 'Kiên Cường Hết Hiệu Lực!', '#f87171');
      }
    }

    // Doctor self-heal syringe progress
    if (actor.isHealingSelf && actor.state === 'injured') {
      const healRate = actor.characterId === 'doctor' ? 1 / 3.8 : 1 / 6.0;
      actor.selfHealProgress += dt * healRate;
      if (Math.random() < dt * 7) {
        this.spawnParticle(actor.x, actor.y - 12, (Math.random() - 0.5) * 24, -25, 0.55, 3.5, '#5eead4', 'heal');
      }
      if (actor.selfHealProgress >= 1) {
        actor.selfHealProgress = 0;
        actor.isHealingSelf = false;
        actor.health = Math.min(actor.maxHealth, actor.health + 1);
        actor.state = 'healthy';
        this.addNotice(actor.x, actor.y, '+1 Máu Hồi Phục!', '#5eead4');
        if (this.isLocalSoundNear(actor.x, actor.y)) idvAudio.doctorHeal();
      }
    } else if (!actor.isHealingSelf && actor.selfHealProgress > 0 && actor.state !== 'injured') {
      actor.selfHealProgress = 0;
    }

    // Hunter attack state machine (strict 2.0s hit recovery!)
    if (actor.role === 'hunter' && actor.attackPhase !== 'idle') {
      actor.attackTimer -= dt;
      if (actor.attackPhase === 'windup' && actor.attackTimer <= 0) {
        actor.attackPhase = 'active';
        actor.attackTimer = HUNTER_ATTACK_ACTIVE_SEC;
      } else if (actor.attackPhase === 'active') {
        this.checkHunterMeleeHit(actor);
        if (actor.attackPhase === 'active' && actor.attackTimer <= 0) {
          // Missed attack
          actor.attackPhase = 'recovery';
          actor.attackTimer = HUNTER_MISS_RECOVERY_SEC;
        }
      } else if (actor.attackPhase === 'recovery' && actor.attackTimer <= 0) {
        actor.attackPhase = 'idle';
        actor.attackTimer = 0;
        actor.attackDidHit = false;
      }
    }
  }

  private checkHunterMeleeHit(hunter: ActorEntity) {
    const reach = 74;
    const survivors = this.getSurvivors();
    for (const sur of survivors) {
      if (
        sur.state === 'downed' ||
        sur.state === 'chaired' ||
        sur.state === 'eliminated' ||
        sur.state === 'escaped' ||
        sur.invulnTimer > 0 ||
        hunter.attackHitIds.includes(sur.id)
      ) {
        continue;
      }

      const dx = sur.x - hunter.x;
      const dy = sur.y - hunter.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + sur.radius) {
        const dot = (dx * hunter.facingX + dy * hunter.facingY) / (dist || 1);
        if (dot > -0.15 || dist < 44) {
          hunter.attackHitIds.push(sur.id);
          const isTerrorShock = sur.vaultTimer > 0 || sur.actionAnimTimer > 0.05;
          const res = applyHunterHitToSurvivor(hunter, sur, isTerrorShock);

          this.screenShake = isTerrorShock ? 15 : 9;
          for (let i = 0; i < 16; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 60 + Math.random() * 110;
            this.spawnParticle(sur.x, sur.y, Math.cos(ang) * spd, Math.sin(ang) * spd, 0.55, 4, '#ef4444', 'blood');
          }

          if (res.wasTerrorShock) {
            this.addNotice(sur.x, sur.y, 'CHẤN ĐỘNG KINH HOÀNG! (2x)', '#f43f5e');
            if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.terrorShock();
          } else if (res.triggeredIronWill) {
            this.addNotice(sur.x, sur.y, 'Kiên Cường: Trì Hoãn Gục 5.5s!', '#bef264');
            if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.geishaHit();
          } else {
            this.addNotice(hunter.x, hunter.y, 'Trúng Đòn · Hồi Đòn 2.0s', '#fca5a5');
            if (this.isLocalSoundNear(sur.x, sur.y)) idvAudio.geishaHit();
          }
          break;
        }
      }
    }
  }

  private moveAndSimulateActor(actor: ActorEntity, dt: number) {
    // Carried Survivor follows Hunter
    if (actor.carriedByHunterId) {
      const h = this.actors.find((a) => a.id === actor.carriedByHunterId);
      if (h) {
        actor.x = h.x - h.facingX * 14;
        actor.y = h.y - 16;
      }
      return;
    }

    if (actor.state === 'chaired' || actor.state === 'eliminated' || actor.state === 'escaped') {
      return;
    }

    // Vault interpolation
    if (actor.vaultTimer > 0) {
      actor.vaultTimer = Math.max(0, actor.vaultTimer - dt);
      const t = 1 - actor.vaultTimer / actor.vaultDuration;
      actor.x = actor.vaultStartX + (actor.vaultEndX - actor.vaultStartX) * t;
      actor.y = actor.vaultStartY + (actor.vaultEndY - actor.vaultStartY) * t;
      actor.walkPhase += dt * 10;
      if (actor.vaultTimer <= 0) {
        actor.vaultKind = null;
      }
      return;
    }

    // Geisha Swallowtail Dash movement (flies over walls!)
    if (actor.role === 'hunter' && actor.geishaDashTimer > 0) {
      actor.geishaDashTimer = Math.max(0, actor.geishaDashTimer - dt);
      const dx = actor.geishaDashTargetX - actor.x;
      const dy = actor.geishaDashTargetY - actor.y;
      const d = Math.hypot(dx, dy);
      if (d < 22) {
        actor.geishaDashTimer = 0;
      } else {
        const stepDist = Math.min(d, 740 * dt);
        actor.x = Math.max(60, Math.min(MAP_WIDTH - 60, actor.x + (dx / d) * stepDist));
        actor.y = Math.max(60, Math.min(MAP_HEIGHT - 60, actor.y + (dy / d) * stepDist));
        if (Math.random() < 0.7) {
          this.spawnParticle(actor.x, actor.y, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 0.5, 4.5, '#f43f5e', 'petal');
        }
      }
      if (actor.geishaDashTimer <= 0) {
        // Ensure Geisha isn't stuck inside an obstacle after dash
        const solid = this.getSolidRectsForActor(actor);
        const safe = resolveCircleMovement(actor.x, actor.y, 0, 0, actor.radius, solid);
        actor.x = safe.x;
        actor.y = safe.y;
      }
      return;
    }

    // Mercenary Elbow Pad Dash
    if (actor.elbowDashTimer > 0) {
      actor.elbowDashTimer = Math.max(0, actor.elbowDashTimer - dt);
      const solid = this.getSolidRectsForActor(actor);
      const moved = resolveCircleMovement(
        actor.x,
        actor.y,
        actor.elbowDashVx * dt,
        actor.elbowDashVy * dt,
        actor.radius,
        solid,
      );
      actor.x = moved.x;
      actor.y = moved.y;
      actor.walkPhase += dt * 18;
      return;
    }

    if (actor.stunTimer > 0) {
      actor.vx = 0;
      actor.vy = 0;
      return;
    }

    const inp = this.slotInputs.get(actor.slotIndex) ?? { moveX: 0, moveY: 0 };
    let mx = inp.moveX;
    let my = inp.moveY;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }

    let speed = actor.role === 'hunter' ? HUNTER_BASE_SPEED : SURVIVOR_BASE_SPEED;
    if (actor.role === 'hunter') {
      if (actor.attackPhase === 'recovery') {
        // Nearly stationary blade wipe during strict 2.0s recovery!
        speed *= actor.attackDidHit ? 0.24 : 0.42;
      } else if (actor.attackPhase === 'windup' || actor.attackPhase === 'active') {
        speed *= 1.12; // Slight lunge
      }
      if (actor.beingStaredAt) speed *= 0.9;
      if (actor.carryingSurvivorId) speed *= 0.85;
      actor.geishaForm = this.inChase || actor.beingStaredAt || actor.attackPhase !== 'idle' ? 'prajna' : 'beauty';
    } else {
      if (actor.state === 'downed') {
        speed *= 0.28;
      } else {
        if (actor.hitSpeedBoostTimer > 0) speed *= 1.48;
        if (actor.isHealingSelf) speed *= 0.56;
        if (actor.talent === 'borrowed_time' && actor.health === 1) speed *= 1.1;
        if (actor.stareActive) speed *= 0.86;
      }
    }

    actor.vx = mx * speed;
    actor.vy = my * speed;
    if (Math.hypot(actor.vx, actor.vy) > 10) {
      if (!actor.stareActive) {
        const l = Math.hypot(actor.vx, actor.vy);
        actor.facingX = actor.vx / l;
        actor.facingY = actor.vy / l;
      }
      actor.walkPhase += dt * (speed * 0.048);
      if (actor.role === 'survivor' && actor.isHealingSelf && Math.hypot(mx, my) > 0.6) {
        // Fast sprint pauses syringe heal in 1v1 chase balance? Allow slow walk or stop heal only if sprint!
      }
    }

    const solid = this.getSolidRectsForActor(actor);
    const next = resolveCircleMovement(actor.x, actor.y, actor.vx * dt, actor.vy * dt, actor.radius, solid);
    actor.x = next.x;
    actor.y = next.y;
  }

  private update1v4Objectives(dt: number) {
    const survivors = this.getSurvivors();
    let anyDecoding = false;

    for (const cip of this.ciphers) {
      cip.beingDecodedBy = [];
      if (cip.decoded) continue;

      for (const s of survivors) {
        if (
          (s.state === 'healthy' || s.state === 'injured') &&
          Math.hypot(s.vx, s.vy) < 40 &&
          !s.isHealingSelf &&
          s.vaultTimer <= 0 &&
          Math.hypot(s.x - cip.x, s.y - cip.y) < 76
        ) {
          cip.beingDecodedBy.push(s.id);
        }
      }

      if (cip.beingDecodedBy.length > 0) {
        anyDecoding = true;
        const mult = cip.beingDecodedBy.length > 1 ? 1.65 : 1.0;
        cip.progress += (dt / 18) * mult; // ~18s solo cipher decode
        cip.sparkTimer += dt;
        if (cip.sparkTimer > 0.45) {
          cip.sparkTimer = 0;
          this.spawnParticle(cip.x, cip.y - 26, (Math.random() - 0.5) * 40, -35, 0.4, 3, '#60a5fa', 'spark');
        }
        if (cip.progress >= 1) {
          cip.progress = 1;
          cip.decoded = true;
          for (const sid of cip.beingDecodedBy) {
            const dec = survivors.find((s) => s.id === sid);
            if (dec) dec.ciphersDecoded += 1;
          }
          this.addNotice(cip.x, cip.y, 'Máy Mật Mã Hoàn Thành!', '#60a5fa');
          idvAudio.cipherDone();
        }
      }
    }

    if (anyDecoding) {
      this.cipherBeepAccum += dt;
      if (this.cipherBeepAccum > 0.65) {
        this.cipherBeepAccum = 0;
        const local = this.getLocalActor();
        if (local && local.role === 'survivor') idvAudio.cipherBeep();
      }
    }

    const ciphersDone = this.ciphers.filter((c) => c.decoded).length;
    const powered = ciphersDone >= 5;
    if (powered) {
      for (const gate of this.exitGates) {
        if (!gate.powered) {
          gate.powered = true;
          this.addNotice(gate.x + gate.w / 2, gate.y + 40, 'Cổng Thoát Đã Có Điện!', '#fde047');
        }
        if (!gate.open) {
          for (const s of survivors) {
            if ((s.state === 'healthy' || s.state === 'injured') && Math.hypot(s.x - gate.switchX, s.y - gate.switchY) < 72) {
              gate.progress += dt / 8.5;
              if (gate.progress >= 1) {
                gate.progress = 1;
                gate.open = true;
                this.addNotice(gate.x + gate.w / 2, gate.y + 40, `${gate.label} ĐÃ MỞ!`, '#4ade80');
                idvAudio.gateOpen();
              }
            }
          }
        } else {
          // Survivor walks out of open gate
          for (const s of survivors) {
            if ((s.state === 'healthy' || s.state === 'injured') && Math.hypot(s.x - (gate.x + gate.w / 2), s.y - (gate.y + gate.h / 2)) < 95) {
              s.state = 'escaped';
              this.addNotice(s.x, s.y, `${s.name} Đã Trốn Thoát!`, '#4ade80');
            }
          }
        }
      }
    }

    // Rocket Chair countdowns
    for (const chair of this.chairs) {
      if (chair.occupiedBy) {
        const sur = survivors.find((s) => s.id === chair.occupiedBy);
        if (!sur || sur.state !== 'chaired') {
          chair.occupiedBy = null;
          continue;
        }
        chair.countdown -= dt;
        if (chair.countdown <= 0) {
          chair.countdown = 0;
          chair.occupiedBy = null;
          sur.state = 'eliminated';
          this.addNotice(chair.x, chair.y, `${sur.name} Đã Bay Khỏi Trang Viên!`, '#ef4444');
        }
      }
    }

    // Hatch opens when <= 1 active survivor remains & >= 2 ciphers done
    const aliveCount = survivors.filter((s) => s.state !== 'eliminated' && s.state !== 'escaped').length;
    if (!this.hatch.open && aliveCount <= 1 && ciphersDone >= 2) {
      this.hatch.open = true;
      this.addNotice(this.hatch.x, this.hatch.y, 'Hầm Địa Đạo Đã Mở!', '#fde047');
    }
  }

  private updateChaseAndTension(dt: number) {
    const hunter = this.getHunter();
    const survivors = this.getSurvivors();
    const local = this.getLocalActor();
    let nearestDist = Infinity;

    for (const s of survivors) {
      if (s.state !== 'healthy' && s.state !== 'injured') continue;
      const d = Math.hypot(hunter.x - s.x, hunter.y - s.y);
      if (d < nearestDist) nearestDist = d;
      if (d < 440) {
        s.kiteSeconds += dt;
      }
    }

    let refDist = nearestDist;
    if (local && local.role === 'survivor') {
      refDist = Math.hypot(hunter.x - local.x, hunter.y - local.y);
    }

    const radius = 440;
    this.terrorLevel = Math.max(0, Math.min(1, 1 - refDist / radius));
    this.inChase = refDist < 340;
    idvAudio.setTension(this.terrorLevel, this.inChase);
  }

  private updateLocalPrompts(local: ActorEntity) {
    this.localPrompt = null;
    this.localSecondaryPrompt = null;
    if (local.state === 'eliminated' || local.state === 'escaped' || local.state === 'chaired') return;

    if (local.role === 'hunter') {
      if (local.carryingSurvivorId) {
        const chair = this.chairs.find((c) => !c.occupiedBy && Math.hypot(c.x - local.x, c.y - local.y) < 88);
        if (chair) this.localPrompt = '[E] Trói Lên Ghế Tên Lửa';
      } else if (this.mode === '1v4') {
        const downed = this.actors.find((a) => a.role === 'survivor' && a.state === 'downed' && Math.hypot(a.x - local.x, a.y - local.y) < 76);
        if (downed) this.localPrompt = `[E] Bế ${downed.name}`;
      }
      if (!this.localPrompt) {
        const pal = this.pallets.find((p) => p.state === 'dropped' && isActorNearPallet(local, p, 78));
        if (pal) this.localPrompt = '[E] Phá Ván Pallet';
      }
      if (!this.localPrompt) {
        const win = this.windows.find((w) => isActorNearWindow(local, w, 72));
        if (win) this.localPrompt = '[E] Vượt Cửa Sổ';
      }
    } else {
      if (this.mode === '1v4') {
        const chaired = this.actors.find((a) => a.role === 'survivor' && a.state === 'chaired' && Math.hypot(a.x - local.x, a.y - local.y) < 82);
        if (chaired) {
          this.localPrompt = `[E] Cứu ${chaired.name}`;
          return;
        }
        const downed = this.actors.find((a) => a.role === 'survivor' && a.state === 'downed' && Math.hypot(a.x - local.x, a.y - local.y) < 76);
        if (downed) {
          this.localPrompt = `[E] Dìu ${downed.name} Dậy`;
          return;
        }
      }
      const upPal = this.pallets.find((p) => p.state === 'up' && isActorNearPallet(local, p, 72));
      if (upPal) {
        this.localPrompt = '[E] Đẩy Ván Pallet';
        return;
      }
      const dropPal = this.pallets.find((p) => p.state === 'dropped' && isActorNearPallet(local, p, 70));
      if (dropPal) {
        this.localPrompt = '[E] Nhảy Qua Ván';
        return;
      }
      const win = this.windows.find((w) => isActorNearWindow(local, w, 68));
      if (win) {
        this.localPrompt = '[E] Nhảy Cửa Sổ';
        return;
      }
      if (this.mode === '1v4') {
        if (this.hatch.open && Math.hypot(local.x - this.hatch.x, local.y - this.hatch.y) < 62) {
          this.localPrompt = '[E] Nhảy Xuống Hầm Thoát';
          return;
        }
        const gate = this.exitGates.find((g) => g.powered && !g.open && Math.hypot(local.x - g.switchX, local.y - g.switchY) < 72);
        if (gate) {
          this.localPrompt = 'Đang Mở Cổng Thoát...';
          return;
        }
        const cip = this.ciphers.find((c) => !c.decoded && Math.hypot(local.x - c.x, local.y - c.y) < 76);
        if (cip) {
          this.localPrompt = `Đang Giải Mã (${Math.round(cip.progress * 100)}%)`;
        }
      }
    }
  }

  private runBotBrain(actor: ActorEntity, dt: number) {
    if (actor.stunTimer > 0 || actor.vaultTimer > 0) {
      this.setSlotInput(actor.slotIndex, { moveX: 0, moveY: 0 });
      return;
    }

    if (actor.role === 'hunter') {
      this.runHunterBot(actor);
    } else {
      this.runSurvivorBot(actor, dt);
    }
  }

  private runHunterBot(hunter: ActorEntity) {
    const survivors = this.getSurvivors();

    // If carrying downed Sur in 1v4, go to nearest free chair
    if (hunter.carryingSurvivorId) {
      const chair = this.chairs
        .filter((c) => !c.occupiedBy)
        .sort((a, b) => Math.hypot(a.x - hunter.x, a.y - hunter.y) - Math.hypot(b.x - hunter.x, b.y - hunter.y))[0];
      if (chair) {
        const dx = chair.x - hunter.x;
        const dy = chair.y - hunter.y;
        const d = Math.hypot(dx, dy) || 1;
        this.setSlotInput(hunter.slotIndex, { moveX: dx / d, moveY: dy / d });
        if (d < 78) this.performHunterAction(hunter, 'interact');
        return;
      }
    }

    // In 1v4, pick up downed Sur if close
    if (this.mode === '1v4') {
      const downed = survivors.find((s) => s.state === 'downed' && !s.carriedByHunterId);
      if (downed && Math.hypot(downed.x - hunter.x, downed.y - hunter.y) < 220) {
        const dx = downed.x - hunter.x;
        const dy = downed.y - hunter.y;
        const d = Math.hypot(dx, dy) || 1;
        this.setSlotInput(hunter.slotIndex, { moveX: dx / d, moveY: dy / d });
        if (d < 68) this.performHunterAction(hunter, 'interact');
        return;
      }
    }

    // Target nearest standing Survivor
    const target = survivors
      .filter((s) => s.state === 'healthy' || s.state === 'injured')
      .sort((a, b) => Math.hypot(a.x - hunter.x, a.y - hunter.y) - Math.hypot(b.x - hunter.x, b.y - hunter.y))[0];

    if (!target) {
      this.setSlotInput(hunter.slotIndex, { moveX: 0, moveY: 0 });
      return;
    }

    const dx = target.x - hunter.x;
    const dy = target.y - hunter.y;
    const dist = Math.hypot(dx, dy) || 1;
    let mx = dx / dist;
    let my = dy / dist;

    // Obstacle avoidance steering
    const aheadX = hunter.x + mx * 46;
    const aheadY = hunter.y + my * 46;
    const dropped = this.pallets.find((p) => p.state === 'dropped' && isActorNearPallet(hunter, p, 70));
    if (dropped) {
      this.performHunterAction(hunter, 'interact'); // smash blocking pallet
      return;
    }

    const nearWin = this.windows.find((w) => isActorNearWindow(hunter, w, 60));
    if (nearWin && !hasLineOfSight(hunter.x, hunter.y, target.x, target.y, this.obstacles)) {
      this.performHunterAction(hunter, 'interact'); // vault window in pursuit
      return;
    }

    // Steer gently around solid obstacles if no direct path
    const blocked = this.obstacles.some(
      (o) => o.blocksMovement && aheadX >= o.x - 16 && aheadX <= o.x + o.w + 16 && aheadY >= o.y - 16 && aheadY <= o.y + o.h + 16,
    );
    if (blocked) {
      const sign = ((Math.floor(this.elapsedSec / 2.2) + hunter.slotIndex) % 2 === 0 ? 1 : -1);
      const perpX = -my * sign;
      const perpY = mx * sign;
      mx = mx * 0.25 + perpX * 0.9;
      my = my * 0.25 + perpY * 0.9;
    }

    this.setSlotInput(hunter.slotIndex, { moveX: mx, moveY: my });

    // Dash if far enough & unobstructed
    if (dist > 175 && dist < 440 && hunter.skillCooldown <= 0 && !hunter.beingStaredAt && Math.random() < 0.08) {
      this.performHunterAction(hunter, 'skill');
    }

    // Swing when in range!
    if (dist <= 78 && hunter.attackPhase === 'idle') {
      hunter.facingX = dx / dist;
      hunter.facingY = dy / dist;
      this.performHunterAction(hunter, 'attack');
    }
  }

  private runSurvivorBot(sur: ActorEntity, _dt: number) {
    if (sur.state === 'chaired' || sur.state === 'eliminated' || sur.state === 'escaped' || sur.state === 'downed') {
      this.setSlotInput(sur.slotIndex, { moveX: 0, moveY: 0 });
      return;
    }

    const hunter = this.getHunter();
    const distToHunter = Math.hypot(sur.x - hunter.x, sur.y - hunter.y);

    // Doctor bot heals when safe
    if (sur.characterId === 'doctor' && sur.health === 1 && distToHunter > 320 && !sur.isHealingSelf) {
      this.activateSurvivorSkill(sur);
    } else if (sur.isHealingSelf && distToHunter < 190) {
      sur.isHealingSelf = false;
    }

    // In Chase (Geisha within 340px or 1v1 mode always kiting!)
    if (distToHunter < 360 || this.mode === '1v1') {
      // Perfumer sprays before taking a hit
      if (
        sur.characterId === 'perfumer' &&
        !sur.perfumeSnapshot &&
        sur.skillCharges > 0 &&
        distToHunter < 165 &&
        sur.health === 2 &&
        Math.random() < 0.08
      ) {
        this.activateSurvivorSkill(sur);
      }
      if (sur.characterId === 'perfumer' && sur.perfumeSnapshot && sur.health < sur.perfumeSnapshot.health) {
        this.activateSurvivorSkill(sur);
      }
      // Mercenary dashes away when Geisha closes in
      if (sur.characterId === 'mercenary' && sur.skillCharges > 0 && sur.skillCooldown <= 0 && distToHunter < 135) {
        this.activateSurvivorSkill(sur);
      }

      // Drop Pallet if Geisha right behind!
      const nearUpPallet = this.pallets.find((p) => p.state === 'up' && isActorNearPallet(sur, p, 62));
      if (nearUpPallet && distToHunter < 135) {
        this.performSurvivorAction(sur, 'interact');
        return;
      }

      // Vault window if chased close
      const nearWin = this.windows.find((w) => isActorNearWindow(sur, w, 58));
      if (nearWin && distToHunter < 195 && Math.random() < 0.14) {
        this.performSurvivorAction(sur, 'interact');
        return;
      }

      // Run away from Hunter toward central map / nearby loops (avoid corners!)
      let rx = sur.x - hunter.x;
      let ry = sur.y - hunter.y;
      const rl = Math.hypot(rx, ry) || 1;
      rx /= rl;
      ry /= rl;

      // Pull toward map center so bot keeps looping around Red Church instead of hugging edges
      const cx = MAP_WIDTH / 2 - sur.x;
      const cy = MAP_HEIGHT / 2 - sur.y;
      const cl = Math.hypot(cx, cy) || 1;
      const edgeBias = (sur.x < 340 || sur.x > MAP_WIDTH - 340 || sur.y < 320 || sur.y > MAP_HEIGHT - 320) ? 0.85 : 0.25;

      let mx = rx + (cx / cl) * edgeBias;
      let my = ry + (cy / cl) * edgeBias;
      const aheadX = sur.x + mx * 46;
      const aheadY = sur.y + my * 46;
      const blocked = this.obstacles.some(
        (o) => o.blocksMovement && aheadX >= o.x - 16 && aheadX <= o.x + o.w + 16 && aheadY >= o.y - 16 && aheadY <= o.y + o.h + 16,
      );
      if (blocked) {
        const tmp = mx;
        mx = -my;
        my = tmp;
      }
      this.setSlotInput(sur.slotIndex, { moveX: mx, moveY: my });
      return;
    }

    // 1v4 Out-of-chase goals: Rescue chaired ally -> Open Exit Gate -> Decode Cipher
    if (this.mode === '1v4') {
      const chaired = this.actors.find((a) => a.role === 'survivor' && a.state === 'chaired');
      if (chaired && (sur.characterId === 'mercenary' || distToHunter > 220)) {
        const dx = chaired.x - sur.x;
        const dy = chaired.y - sur.y;
        const d = Math.hypot(dx, dy) || 1;
        this.setSlotInput(sur.slotIndex, { moveX: dx / d, moveY: dy / d });
        if (d < 74) this.performSurvivorAction(sur, 'interact');
        return;
      }

      const openGate = this.exitGates.find((g) => g.open);
      if (openGate) {
        const gx = openGate.x + openGate.w / 2;
        const gy = openGate.y + openGate.h / 2;
        const dx = gx - sur.x;
        const dy = gy - sur.y;
        const d = Math.hypot(dx, dy) || 1;
        this.setSlotInput(sur.slotIndex, { moveX: dx / d, moveY: dy / d });
        return;
      }

      const poweredGate = this.exitGates.find((g) => g.powered && !g.open);
      if (poweredGate) {
        const dx = poweredGate.switchX - sur.x;
        const dy = poweredGate.switchY - sur.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 48) {
          this.setSlotInput(sur.slotIndex, { moveX: dx / d, moveY: dy / d });
        } else {
          this.setSlotInput(sur.slotIndex, { moveX: 0, moveY: 0 });
        }
        return;
      }

      const cipher = this.ciphers
        .filter((c) => !c.decoded)
        .sort((a, b) => Math.hypot(a.x - sur.x, a.y - sur.y) - Math.hypot(b.x - sur.x, b.y - sur.y))[0];
      if (cipher) {
        const dx = cipher.x - sur.x;
        const dy = cipher.y - sur.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 50) {
          this.setSlotInput(sur.slotIndex, { moveX: dx / d, moveY: dy / d });
        } else {
          this.setSlotInput(sur.slotIndex, { moveX: 0, moveY: 0 });
        }
        return;
      }
    }

    this.setSlotInput(sur.slotIndex, { moveX: 0, moveY: 0 });
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
  }

  private updateNotices(dt: number) {
    for (let i = this.notices.length - 1; i >= 0; i--) {
      this.notices[i].life -= dt;
      this.notices[i].y -= 18 * dt;
      if (this.notices[i].life <= 0) {
        this.notices.splice(i, 1);
      }
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const local = this.getLocalActor()!;
    const hunter = this.getHunter();
    const ciphersDone = this.ciphers.filter((c) => c.decoded).length;
    return {
      mode: this.mode,
      elapsedSec: this.elapsedSec,
      kiteTargetSec: KITE_WIN_SECONDS_1V1,
      ciphersDone,
      totalCiphersRequired: this.mode === '1v1' ? 0 : 5,
      gatesPowered: ciphersDone >= 5,
      localActorId: local.id,
      localRole: local.role,
      localCharacter: local.characterId,
      localHealth: local.health,
      localMaxHealth: local.maxHealth,
      localState: local.state,
      localSkillCharges: local.skillCharges,
      localSkillCooldown: local.skillCooldown,
      localPerfumeActive: Boolean(local.perfumeSnapshot),
      localHealingSelf: local.isHealingSelf,
      localSelfHealProgress: local.selfHealProgress,
      localStareActive: local.stareActive,
      hunterRecoveryTimer: hunter.attackPhase === 'recovery' ? hunter.attackTimer : 0,
      hunterStunTimer: hunter.stunTimer,
      hunterForm: hunter.geishaForm,
      beingStaredAt: hunter.beingStaredAt,
      terrorLevel: this.terrorLevel,
      promptText: this.localPrompt,
      secondaryPromptText: this.localSecondaryPrompt,
      survivors: this.getSurvivors().map((s) => ({
        id: s.id,
        name: s.name,
        characterId: s.characterId,
        health: s.health,
        state: s.state,
        chairCount: s.chairCount,
        kiteSeconds: s.kiteSeconds,
      })),
    };
  }

  public exportNetSnapshot(): NetWorldSnapshot {
    return {
      elapsedSec: this.elapsedSec,
      actors: this.actors.map((a) => ({ ...a })),
      pallets: this.pallets.map((p) => ({
        id: p.id,
        state: p.state,
        animTimer: p.animTimer,
        droppedByActorId: p.droppedByActorId,
      })),
      ciphers: this.ciphers.map((c) => ({
        id: c.id,
        progress: c.progress,
        decoded: c.decoded,
      })),
      exitGates: this.exitGates.map((g) => ({
        id: g.id,
        powered: g.powered,
        progress: g.progress,
        open: g.open,
      })),
      chairs: this.chairs.map((c) => ({
        id: c.id,
        occupiedBy: c.occupiedBy,
        countdown: c.countdown,
      })),
      hatchOpen: this.hatch.open,
      butterflies: this.butterflies.map((b) => ({ ...b })),
    };
  }

  public applyNetSnapshot(snap: NetWorldSnapshot) {
    this.elapsedSec = snap.elapsedSec;
    this.actors = snap.actors;
    this.hatch.open = snap.hatchOpen;
    this.butterflies = snap.butterflies;
    for (const ps of snap.pallets) {
      const target = this.pallets.find((p) => p.id === ps.id);
      if (target) Object.assign(target, ps);
    }
    for (const cs of snap.ciphers) {
      const target = this.ciphers.find((c) => c.id === cs.id);
      if (target) Object.assign(target, cs);
    }
    for (const gs of snap.exitGates) {
      const target = this.exitGates.find((g) => g.id === gs.id);
      if (target) Object.assign(target, gs);
    }
    for (const ch of snap.chairs) {
      const target = this.chairs.find((c) => c.id === ch.id);
      if (target) Object.assign(target, ch);
    }
  }
}

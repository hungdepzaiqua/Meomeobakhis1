export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type MatchMode = '1v1' | '1v4';

export type MapId = 'red_church' | 'arms_factory' | 'moonlit_park' | 'sacred_hospital';

export type PlayFormat = 'solo_vs_ai' | 'online';

export type RoleType = 'survivor' | 'hunter';

export type SurvivorId = 'perfumer' | 'doctor' | 'mercenary' | 'seer' | 'prospector';

export type HunterId = 'geisha' | 'ripper' | 'wu_chang';

export type CharacterId = SurvivorId | HunterId;

export type TalentId = 'broken_windows' | 'borrowed_time' | 'detention' | 'trump_card';

export type ActorHealthState =
  | 'healthy'
  | 'injured'
  | 'downed'
  | 'chaired'
  | 'eliminated'
  | 'escaped';

export interface ObstacleRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'ruin' | 'pillar' | 'crate' | 'grave' | 'bush' | 'water';
  blocksMovement: boolean;
  blocksSight: boolean;
}

export interface WindowVault {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'h' | 'v';
}

export interface PalletObject {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'h' | 'v';
  state: 'up' | 'dropping' | 'dropped' | 'breaking' | 'broken';
  animTimer: number;
  droppedByActorId: string | null;
}

export interface CipherMachine {
  id: string;
  x: number;
  y: number;
  progress: number;
  decoded: boolean;
  beingDecodedBy: string[];
  sparkTimer: number;
}

export interface SupplyChest {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  rewardLabel: string;
}

export interface ScratchMark {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

export interface ExitGate {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  switchX: number;
  switchY: number;
  powered: boolean;
  progress: number;
  open: boolean;
}

export interface RocketChair {
  id: string;
  x: number;
  y: number;
  occupiedBy: string | null;
  countdown: number;
  maxCountdown: number;
}

export interface DungeonHatch {
  x: number;
  y: number;
  open: boolean;
}

export interface LanternLight {
  x: number;
  y: number;
  radius: number;
}

export interface ButterflyMark {
  id: string;
  x: number;
  y: number;
  life: number;
}

export interface FogBladeProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hitIds: string[];
}

export interface PulseEffect {
  id: string;
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ActorEntity {
  id: string;
  slotIndex: number;
  name: string;
  role: RoleType;
  characterId: CharacterId;
  isBot: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  walkPhase: number;
  radius: number;

  // Health & Status
  health: number;
  maxHealth: number;
  state: ActorHealthState;
  hitSpeedBoostTimer: number;
  invulnTimer: number;
  stunTimer: number;
  selfHealProgress: number;
  isHealingSelf: boolean;
  delayedHitTimer: number;
  chairCount: number;
  carriedByHunterId: string | null;
  carryingSurvivorId: string | null;

  // Vaulting / Interaction anims
  vaultTimer: number;
  vaultDuration: number;
  vaultStartX: number;
  vaultStartY: number;
  vaultEndX: number;
  vaultEndY: number;
  vaultKind: 'window' | 'pallet' | null;
  isFastVault: boolean;
  actionAnimTimer: number;
  rescueProgress: number;

  // Hunter Attack & Recovery (strict 2.0s hit recovery!)
  attackPhase: 'idle' | 'windup' | 'active' | 'recovery';
  attackTimer: number;
  attackDidHit: boolean;
  attackHitIds: string[];

  // Character Skills
  skillCharges: number;
  skillCooldown: number;
  secondaryCooldown: number;
  perfumeSnapshot: {
    x: number;
    y: number;
    health: number;
    state: ActorHealthState;
    timer: number;
  } | null;
  elbowDashTimer: number;
  elbowDashVx: number;
  elbowDashVy: number;
  owlShieldTimer: number;
  magnetSlowTimer: number;

  // Hunter-specific
  geishaForm: 'beauty' | 'prajna';
  geishaDashTimer: number;
  geishaDashTargetX: number;
  geishaDashTargetY: number;
  geishaDashTargetActorId: string | null;
  butterflyAttachedTimer: number; // Survivor marked with Swallowtail Butterfly!
  beingStaredAt: boolean;
  stareActive: boolean;
  presence: number;
  stealthTimer: number;
  wuChangForm: 'white' | 'black';

  // Telemetry & Social
  talent: TalentId;
  brokenWindowsCooldown: number;
  kiteSeconds: number;
  palletStuns: number;
  vaultCount: number;
  ciphersDecoded: number;
  rescuesDone: number;
  hitsLanded: number;
  quickChatText: string | null;
  quickChatTimer: number;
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
  kind: 'mist' | 'spark' | 'petal' | 'blood' | 'perfume' | 'heal' | 'wood' | 'star';
}

export interface FloatingNotice {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface MatchResultSummary {
  mode: MatchMode;
  mapId: MapId;
  winner: RoleType;
  reason: string;
  durationSec: number;
  kiteTargetSec: number;
  ciphersDone: number;
  totalCiphersRequired: number;
  survivorsEscaped: number;
  survivorsEliminated: number;
  actors: Array<{
    id: string;
    name: string;
    role: RoleType;
    characterId: CharacterId;
    state: ActorHealthState;
    kiteSeconds: number;
    palletStuns: number;
    vaultCount: number;
    ciphersDecoded: number;
    rescuesDone: number;
    hitsLanded: number;
  }>;
}

export interface OnlineLobbyMember {
  clientId: string;
  playerSlot: number;
  name: string;
  role: RoleType;
  characterId: CharacterId;
}

export interface OnlineLobbyRoom {
  code: string;
  hostClientId: string;
  mode: MatchMode;
  mapId: MapId;
  started: boolean;
  members: OnlineLobbyMember[];
}

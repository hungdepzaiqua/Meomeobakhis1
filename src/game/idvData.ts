import type {
  CharacterId,
  CipherMachine,
  DungeonHatch,
  ExitGate,
  LanternLight,
  ObstacleRect,
  PalletObject,
  RocketChair,
  RoleType,
  SurvivorId,
  TalentId,
  WindowVault,
} from './idvTypes';

export const MAP_WIDTH = 2600;
export const MAP_HEIGHT = 1800;

export const KITE_WIN_SECONDS_1V1 = 240;
export const HUNTER_HIT_RECOVERY_SEC = 2.0; // Strictly 2.0s weapon wipe recovery on hit!
export const HUNTER_MISS_RECOVERY_SEC = 0.95;
export const HUNTER_ATTACK_WINDUP_SEC = 0.24;
export const HUNTER_ATTACK_ACTIVE_SEC = 0.16;

export const SURVIVOR_BASE_SPEED = 205;
export const HUNTER_BASE_SPEED = 228; // Slightly faster than Survivor so pallets & windows matter!

export interface CharacterProfile {
  id: CharacterId;
  role: RoleType;
  name: string;
  title: string;
  skillName: string;
  skillKeyHint: string;
  skillSummary: string;
  passiveText: string;
  primaryColor: string;
  accentColor: string;
  charges: number;
}

export const CHARACTER_PROFILES: Record<CharacterId, CharacterProfile> = {
  perfumer: {
    id: 'perfumer',
    role: 'survivor',
    name: 'Nhà Điều Hương',
    title: 'Vera Nair · Hương Sư',
    skillName: 'Nước Hoa Vong Ưu',
    skillKeyHint: '[F] Xịt / Quay Lại',
    skillSummary:
      'Xịt nước hoa ghi dấu vị trí và máu trong 4s. Nhấn lần nữa để quay ngược thời gian hồi máu & vị trí!',
    passiveText: 'Bậc thầy kiting: 3 bình nước hoa, tốc độ nhảy cửa sổ chuẩn xác.',
    primaryColor: '#7E22CE',
    accentColor: '#E9D5FF',
    charges: 3,
  },
  doctor: {
    id: 'doctor',
    role: 'survivor',
    name: 'Bác Sĩ',
    title: 'Emily Dyer',
    skillName: 'Ống Tiêm Y Tế',
    skillKeyHint: '[F] Tự Chữa Trị',
    skillSummary:
      'Tự chữa thương mọi lúc (không giới hạn lượt). Vừa kiting vừa hồi máu khi có khoảng trống!',
    passiveText: 'Y Thuật Cao Siêu: Cứu đồng đội & tự hồi phục nhanh hơn 35%.',
    primaryColor: '#0F766E',
    accentColor: '#CCFBF1',
    charges: -1,
  },
  mercenary: {
    id: 'mercenary',
    role: 'survivor',
    name: 'Lính Đánh Thuê',
    title: 'Naib Subedar',
    skillName: 'Đệm Khuỷu Tay',
    skillKeyHint: '[F] Lướt Đệm',
    skillSummary:
      'Bật lướt tốc độ cao 3 lần để cắt đuôi Geisha qua các khúc cua dài!',
    passiveText: 'Kiên Cường: Khi trúng đòn, trì hoãn gục thêm 5.5 giây để kịp chạy xa hoặc cứu đồng đội.',
    primaryColor: '#3F6212',
    accentColor: '#D9F99D',
    charges: 3,
  },
  geisha: {
    id: 'geisha',
    role: 'hunter',
    name: 'Geisha',
    title: 'Michiko · Hồng Điệp',
    skillName: 'Sát Na & Yến Vĩ Điệp',
    skillKeyHint: '[F] Lướt Sát Na · [R] Thả Bướm',
    skillSummary:
      'Biến Dạng Quỷ lướt xuyên chướng ngại vật tới mục tiêu hoặc bướm đỏ! Cẩn thận khi Sur quay lại Nhìn Mặt [Q].',
    passiveText: 'Hồi đòn đúng 2.0s sau mỗi nhát chém trúng. Terror Shock khi chém trúng Sur đang nhảy cửa sổ/đẩy ván!',
    primaryColor: '#991B1B',
    accentColor: '#FCA5A5',
    charges: -1,
  },
};

export const SURVIVOR_LIST: SurvivorId[] = ['perfumer', 'doctor', 'mercenary'];

export const TALENT_PROFILES: Record<
  TalentId,
  { id: TalentId; role: RoleType; name: string; description: string }
> = {
  broken_windows: {
    id: 'broken_windows',
    role: 'survivor',
    name: 'Phá Vỡ Cửa Sổ',
    description: 'Tăng +28% tốc chạy trong 2.5s sau khi nhảy qua cửa sổ hoặc ván pallet.',
  },
  borrowed_time: {
    id: 'borrowed_time',
    role: 'survivor',
    name: 'Hồi Quang Phản Chiếu',
    description: 'Tăng +12% tốc chạy khi đang bị thương hoặc khi cổng thoát mở điện.',
  },
  detention: {
    id: 'detention',
    role: 'hunter',
    name: 'Giữ Chân (Mắt Đỏ)',
    description: 'Tăng +12% tốc độ hồi chiêu Lướt Sát Na và tăng tầm quét ánh đỏ.',
  },
  trump_card: {
    id: 'trump_card',
    role: 'hunter',
    name: 'Át Chủ Bài',
    description: 'Tăng +25% tốc độ phá pallet và nhảy cửa sổ nhanh hơn.',
  },
};

export interface ManorMapLayout {
  obstacles: ObstacleRect[];
  windows: WindowVault[];
  pallets: PalletObject[];
  ciphers: CipherMachine[];
  exitGates: ExitGate[];
  chairs: RocketChair[];
  hatch: DungeonHatch;
  lanterns: LanternLight[];
  hunterSpawn: { x: number; y: number };
  survivorSpawns: Array<{ x: number; y: number }>;
}

export function createManorMapLayout(): ManorMapLayout {
  const obstacles: ObstacleRect[] = [
    // Outer Boundary Walls (top/bottom have Exit Gate openings x: 1210..1390)
    { id: 'bound_top_l', x: 0, y: 0, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_top_r', x: 1390, y: 0, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_bot_l', x: 0, y: 1752, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_bot_r', x: 1390, y: 1752, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_left', x: 0, y: 48, w: 48, h: 1704, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_right', x: 2552, y: 48, w: 48, h: 1704, kind: 'wall', blocksMovement: true, blocksSight: true },

    // === ZONE 1: CENTRAL RED CHURCH RUINS (x: 1000..1600, y: 660..1140) ===
    // North Chapel wall with Center Window Vault (x: 1256..1344)
    { id: 'ch_n_l', x: 1000, y: 660, w: 256, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_n_r', x: 1344, y: 660, w: 256, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // South Chapel wall with Center Window Vault (x: 1256..1344)
    { id: 'ch_s_l', x: 1000, y: 1108, w: 256, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_s_r', x: 1344, y: 1108, w: 256, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // West Chapel wall with top/bottom doorways + center Window (y: 856..944)
    { id: 'ch_w_t', x: 1000, y: 692, w: 32, h: 80, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_w_mt', x: 1000, y: 840, w: 32, h: 16, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_w_mb', x: 1000, y: 944, w: 32, h: 16, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_w_b', x: 1000, y: 1028, w: 32, h: 80, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // East Chapel wall with doorways + center Window (y: 856..944)
    { id: 'ch_e_t', x: 1568, y: 692, w: 32, h: 80, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_e_mt', x: 1568, y: 840, w: 32, h: 16, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_e_mb', x: 1568, y: 944, w: 32, h: 16, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ch_e_b', x: 1568, y: 1028, w: 32, h: 80, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // Interior Chapel Altar & Pews (solid loop obstacles inside church)
    { id: 'ch_altar', x: 1255, y: 865, w: 90, h: 70, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'ch_pew_1', x: 1120, y: 780, w: 80, h: 30, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'ch_pew_2', x: 1400, y: 990, w: 80, h: 30, kind: 'crate', blocksMovement: true, blocksSight: false },

    // === ZONE 2: NORTHWEST GRAVEYARD MAZE (x: 200..840, y: 200..660) ===
    { id: 'nw_l1', x: 240, y: 240, w: 220, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'nw_l2', x: 240, y: 270, w: 30, h: 130, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // NW Pallet #1 pillar pair (lane y: 400..470)
    { id: 'nw_p1_b', x: 240, y: 470, w: 30, h: 150, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // NW Parallel Wall with Window Vault (y: 356..444)
    { id: 'nw_mid_t', x: 520, y: 240, w: 30, h: 116, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'nw_mid_b', x: 520, y: 444, w: 30, h: 176, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // Tombstones & Pallet #2 loop
    { id: 'nw_tomb_1', x: 640, y: 240, w: 140, h: 32, kind: 'grave', blocksMovement: true, blocksSight: true },
    { id: 'nw_tomb_2', x: 640, y: 342, w: 140, h: 32, kind: 'grave', blocksMovement: true, blocksSight: true },
    { id: 'nw_bush_1', x: 340, y: 500, w: 96, h: 68, kind: 'bush', blocksMovement: false, blocksSight: true },

    // === ZONE 3: NORTHEAST CRYPT & HEDGE GARDEN (x: 1760..2360, y: 200..660) ===
    { id: 'ne_top', x: 1840, y: 220, w: 240, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // Window at x: 2080..2168
    { id: 'ne_top_r', x: 2168, y: 220, w: 160, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ne_side_r', x: 2298, y: 250, w: 30, h: 200, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // Crypt inner pillars & Pallet corridor
    { id: 'ne_pil_1', x: 1860, y: 360, w: 110, h: 36, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'ne_pil_2', x: 2040, y: 360, w: 110, h: 36, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'ne_bot_w', x: 1860, y: 520, w: 240, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'ne_bush_1', x: 2160, y: 470, w: 96, h: 72, kind: 'bush', blocksMovement: false, blocksSight: true },

    // === ZONE 4: SOUTHWEST CLOCKTOWER COURTYARD (x: 200..840, y: 1140..1600) ===
    { id: 'sw_tower', x: 340, y: 1240, w: 140, h: 120, kind: 'pillar', blocksMovement: true, blocksSight: true },
    // Outer SW wall with Window (x: 240..328)
    { id: 'sw_wall_l', x: 200, y: 1160, w: 40, h: 320, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sw_wall_b', x: 240, y: 1450, w: 120, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // Window x: 360..448
    { id: 'sw_wall_br', x: 448, y: 1450, w: 210, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sw_crate_1', x: 560, y: 1220, w: 80, h: 40, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'sw_crate_2', x: 640, y: 1330, w: 150, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sw_bush_1', x: 255, y: 1310, w: 72, h: 90, kind: 'bush', blocksMovement: false, blocksSight: true },

    // === ZONE 5: SOUTHEAST ROSE GAZEBO (x: 1760..2360, y: 1140..1600) ===
    { id: 'se_n', x: 1840, y: 1180, w: 180, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    // Window x: 2020..2108
    { id: 'se_nr', x: 2108, y: 1180, w: 180, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'se_e', x: 2258, y: 1210, w: 30, h: 280, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'se_s', x: 1840, y: 1460, w: 418, h: 30, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'se_center', x: 2000, y: 1300, w: 110, h: 65, kind: 'grave', blocksMovement: true, blocksSight: true },
    { id: 'se_bush', x: 1850, y: 1290, w: 96, h: 74, kind: 'bush', blocksMovement: false, blocksSight: true },

    // === MID CORRIDOR LOOPING WALLS & PALLET PILLARS ===
    // West flank loop (around x: 840, y: 840..960)
    { id: 'mid_w_t', x: 830, y: 740, w: 34, h: 120, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'mid_w_b', x: 830, y: 940, w: 34, h: 120, kind: 'pillar', blocksMovement: true, blocksSight: true },
    // East flank loop (around x: 1736, y: 840..960)
    { id: 'mid_e_t', x: 1736, y: 740, w: 34, h: 120, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'mid_e_b', x: 1736, y: 940, w: 34, h: 120, kind: 'pillar', blocksMovement: true, blocksSight: true },
    // North center garden obstacles
    { id: 'mid_n_1', x: 1020, y: 310, w: 140, h: 32, kind: 'grave', blocksMovement: true, blocksSight: true },
    { id: 'mid_n_2', x: 1440, y: 310, w: 140, h: 32, kind: 'grave', blocksMovement: true, blocksSight: true },
    // South center garden obstacles
    { id: 'mid_s_1', x: 1020, y: 1440, w: 140, h: 32, kind: 'grave', blocksMovement: true, blocksSight: true },
    { id: 'mid_s_2', x: 1440, y: 1440, w: 140, h: 32, kind: 'grave', blocksMovement: true, blocksSight: true },

    // Additional flanking crate piles for pallet chokepoints
    { id: 'c_nw_gate', x: 780, y: 490, w: 90, h: 32, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'c_sw_gate', x: 740, y: 1040, w: 36, h: 100, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'c_ne_gate', x: 1760, y: 600, w: 36, h: 90, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'c_se_gate', x: 1740, y: 1210, w: 36, h: 100, kind: 'crate', blocksMovement: true, blocksSight: false },
  ];

  const windows: WindowVault[] = [
    // Central Church 4 windows
    { id: 'win_ch_n', x: 1256, y: 660, w: 88, h: 32, orientation: 'h' },
    { id: 'win_ch_s', x: 1256, y: 1108, w: 88, h: 32, orientation: 'h' },
    { id: 'win_ch_w', x: 1000, y: 856, w: 32, h: 88, orientation: 'v' },
    { id: 'win_ch_e', x: 1568, y: 856, w: 32, h: 88, orientation: 'v' },
    // NW Graveyard Window
    { id: 'win_nw_mid', x: 520, y: 356, w: 30, h: 88, orientation: 'v' },
    // NE Crypt Window
    { id: 'win_ne_top', x: 2080, y: 220, w: 88, h: 30, orientation: 'h' },
    // SW Clocktower Window
    { id: 'win_sw_bot', x: 360, y: 1450, w: 88, h: 30, orientation: 'h' },
    // SE Rose Gazebo Window
    { id: 'win_se_top', x: 2020, y: 1180, w: 88, h: 30, orientation: 'h' },
  ];

  const pallets: PalletObject[] = [
    // NW Pallet 1 (gap in nw_l2 .. nw_p1_b)
    { id: 'pal_nw_1', x: 240, y: 400, w: 30, h: 70, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    // NW Pallet 2 (between tomb_1 and tomb_2)
    { id: 'pal_nw_2', x: 675, y: 272, w: 70, h: 70, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    // NW-Mid connector pallet
    { id: 'pal_nw_3', x: 550, y: 490, w: 90, h: 32, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },

    // NE Pallet 1 (between ne_pil_1 and ne_pil_2)
    { id: 'pal_ne_1', x: 1970, y: 360, w: 70, h: 36, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    // NE Pallet 2 (west of ne_pil_1)
    { id: 'pal_ne_2', x: 1790, y: 420, w: 32, h: 76, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },

    // West & East Mid Flank Pallets (between pillars)
    { id: 'pal_mid_w', x: 830, y: 860, w: 34, h: 80, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mid_e', x: 1736, y: 860, w: 34, h: 80, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },

    // Church Doorway Pallets
    { id: 'pal_ch_nw', x: 1000, y: 772, w: 32, h: 68, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_ch_se', x: 1568, y: 960, w: 32, h: 68, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },

    // North & South Center Pallets
    { id: 'pal_mid_n', x: 1265, y: 310, w: 70, h: 32, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mid_s', x: 1265, y: 1440, w: 70, h: 32, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },

    // SW Clocktower Pallets
    { id: 'pal_sw_1', x: 480, y: 1260, w: 80, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sw_2', x: 570, y: 1365, w: 34, h: 85, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },

    // SE Rose Gazebo Pallet
    { id: 'pal_se_1', x: 1930, y: 1320, w: 70, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
  ];

  const ciphers: CipherMachine[] = [
    { id: 'cip_1', x: 390, y: 320, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_2', x: 1300, y: 980, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_3', x: 2130, y: 300, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_4', x: 410, y: 1130, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_5', x: 2140, y: 1390, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_6', x: 1300, y: 205, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_7', x: 1300, y: 1580, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
  ];

  const exitGates: ExitGate[] = [
    {
      id: 'gate_north',
      label: 'Cổng Bắc',
      x: 1210,
      y: 0,
      w: 180,
      h: 48,
      switchX: 1190,
      switchY: 64,
      powered: false,
      progress: 0,
      open: false,
    },
    {
      id: 'gate_south',
      label: 'Cổng Nam',
      x: 1210,
      y: 1752,
      w: 180,
      h: 48,
      switchX: 1410,
      switchY: 1736,
      powered: false,
      progress: 0,
      open: false,
    },
  ];

  const chairs: RocketChair[] = [
    { id: 'chair_1', x: 1120, y: 920, occupiedBy: null, countdown: 45, maxCountdown: 45 },
    { id: 'chair_2', x: 600, y: 580, occupiedBy: null, countdown: 45, maxCountdown: 45 },
    { id: 'chair_3', x: 2020, y: 610, occupiedBy: null, countdown: 45, maxCountdown: 45 },
    { id: 'chair_4', x: 660, y: 1190, occupiedBy: null, countdown: 45, maxCountdown: 45 },
    { id: 'chair_5', x: 1960, y: 1120, occupiedBy: null, countdown: 45, maxCountdown: 45 },
  ];

  const hatch: DungeonHatch = { x: 1490, y: 800, open: false };

  const lanterns: LanternLight[] = [
    { x: 1300, y: 740, radius: 190 },
    { x: 1300, y: 1050, radius: 190 },
    { x: 420, y: 420, radius: 180 },
    { x: 2050, y: 420, radius: 180 },
    { x: 420, y: 1360, radius: 180 },
    { x: 2050, y: 1360, radius: 180 },
    { x: 860, y: 900, radius: 170 },
    { x: 1740, y: 900, radius: 170 },
    { x: 1300, y: 110, radius: 160 },
    { x: 1300, y: 1690, radius: 160 },
  ];

  return {
    obstacles,
    windows,
    pallets,
    ciphers,
    exitGates,
    chairs,
    hatch,
    lanterns,
    hunterSpawn: { x: 1300, y: 510 },
    survivorSpawns: [
      { x: 1300, y: 1300 },
      { x: 450, y: 620 },
      { x: 2150, y: 620 },
      { x: 460, y: 1550 },
    ],
  };
}

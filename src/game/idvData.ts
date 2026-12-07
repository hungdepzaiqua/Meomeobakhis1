import type {
  CharacterId,
  CipherMachine,
  DungeonHatch,
  ExitGate,
  HunterId,
  LanternLight,
  MapId,
  ObstacleRect,
  PalletObject,
  RocketChair,
  RoleType,
  SupplyChest,
  SurvivorId,
  TalentId,
  WindowVault,
} from './idvTypes';

export interface MapMeta {
  id: MapId;
  name: string;
  subtitle: string;
  description: string;
  accent: string;
}

export const MAP_CONFIGS: Record<MapId, MapMeta> = {
  red_church: {
    id: 'red_church',
    name: 'Nhà Thờ Đỏ',
    subtitle: 'Red Church · Oletus',
    description: 'Thánh đường cổ điển, 4 cửa sổ trung tâm & 14 ván pallet cân bằng.',
    accent: '#9f1239',
  },
  arms_factory: {
    id: 'arms_factory',
    name: 'Xưởng Quân Giới',
    subtitle: 'Arms Factory · KCN',
    description: 'Nhà xưởng sắt thép rộng lớn nhiều thùng gỗ, vòng lặp dài và 4 rương tiếp tế.',
    accent: '#b45309',
  },
  moonlit_park: {
    id: 'moonlit_park',
    name: 'Công Viên Ánh Trăng',
    subtitle: 'Moonlit River Park',
    description: 'Sông trăng chia đôi 2 bờ, 3 cây cầu gỗ, rạp xiếc ma & vòng chạy dài.',
    accent: '#4338ca',
  },
  sacred_hospital: {
    id: 'sacred_hospital',
    name: 'Bệnh Viện Thánh Tâm',
    subtitle: 'Sacred Heart Hospital',
    description: 'Tòa bệnh viện cổ trung tâm với 3 cửa sổ mạnh, tượng Nữ Thần & dãy nhà T-Wall.',
    accent: '#0f766e',
  },
};

export const MAP_LIST: MapId[] = ['red_church', 'arms_factory', 'moonlit_park', 'sacred_hospital'];

export const MAP_WIDTH = 2600;
export const MAP_HEIGHT = 1800;

export const KITE_WIN_SECONDS_1V1 = 240;
export const HUNTER_HIT_RECOVERY_SEC = 2.0; // Strictly 2.0s weapon wipe recovery on hit!
export const HUNTER_MISS_RECOVERY_SEC = 0.78;
export const HUNTER_ATTACK_WINDUP_SEC = 0.2;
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
      'Bật lướt tốc độ cao 3 lần để cắt đuôi Thợ Săn qua các khúc cua dài!',
    passiveText: 'Kiên Cường: Khi trúng đòn, trì hoãn gục thêm 5.5 giây để kịp chạy xa hoặc cứu đồng đội.',
    primaryColor: '#3F6212',
    accentColor: '#D9F99D',
    charges: 3,
  },
  seer: {
    id: 'seer',
    role: 'survivor',
    name: 'Tiên Tri',
    title: 'Eli Clark',
    skillName: 'Cú Bảo Vệ',
    skillKeyHint: '[F] Gọi Cú Khiên',
    skillSummary:
      'Triệu hồi Cú Trắng bảo hộ 4 giây (2 lượt), chặn hoàn toàn 1 đòn đánh thường, Sương Đao hoặc Terror Shock!',
    passiveText: 'Mắt Thần: Khi nhìn mặt Thợ Săn [Q], tốc chạy hầu như không bị giảm.',
    primaryColor: '#1E3A8A',
    accentColor: '#BFDBFE',
    charges: 2,
  },
  prospector: {
    id: 'prospector',
    role: 'survivor',
    name: 'Thợ Mỏ',
    title: 'Norton Campbell',
    skillName: 'Nam Châm Đẩy',
    skillKeyHint: '[F] Xung Từ Trường',
    skillSummary:
      'Phóng xung từ trường (3 lượt) đẩy văng Thợ Săn ra xa và làm choáng 1.8s nếu ở cự ly gần hoặc va vào tường, kèm tăng tốc!',
    passiveText: 'Chuyên Gia Địa Chất: Tốc độ giải mã máy mật mã nhanh hơn 15%.',
    primaryColor: '#92400E',
    accentColor: '#FDE68A',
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
  ripper: {
    id: 'ripper',
    role: 'hunter',
    name: 'Đồ Tể',
    title: 'Jack · The Ripper',
    skillName: 'Sương Đao & Ẩn Thân',
    skillKeyHint: '[F] Phóng Sương Đao · [R] Sương Mù',
    skillSummary:
      'Phóng luồng kiếm khí Sương Đao xuyên tường gây 1 sát thương từ xa! Dùng [R] ẩn thân trong sương mù tăng +16% tốc chạy.',
    passiveText: 'Hồi đòn đúng 2.0s chuẩn mực. Sương Đao giúp truy sát qua các vòng tường cao.',
    primaryColor: '#1E293B',
    accentColor: '#F43F5E',
    charges: -1,
  },
  wu_chang: {
    id: 'wu_chang',
    role: 'hunter',
    name: 'Vô Thường',
    title: 'Hắc Bạch Vô Thường',
    skillName: 'Triệu Hồn Dù & Chuông Hồn',
    skillKeyHint: '[F] Truyền Tống Dù · [R] Chuông Đoạt Hồn',
    skillSummary:
      'Ném Dù Hồn dịch chuyển tức thời xuyên địa hình & luân chuyển Bạch (nhanh, tầm xa) / Hắc (gây choáng chậm). [R] Rung chuông làm chậm diện rộng!',
    passiveText: 'Hồi đòn đúng 2.0s. Rung chuông áp chế tốc độ chạy của Người Sinh Tồn cực mạnh.',
    primaryColor: '#312E81',
    accentColor: '#E2E8F0',
    charges: -1,
  },
};

export const SURVIVOR_LIST: SurvivorId[] = ['perfumer', 'doctor', 'mercenary', 'seer', 'prospector'];
export const HUNTER_LIST: HunterId[] = ['geisha', 'ripper', 'wu_chang'];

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
  mapId: MapId;
  obstacles: ObstacleRect[];
  windows: WindowVault[];
  pallets: PalletObject[];
  ciphers: CipherMachine[];
  chests: SupplyChest[];
  exitGates: ExitGate[];
  chairs: RocketChair[];
  hatch: DungeonHatch;
  lanterns: LanternLight[];
  hunterSpawn: { x: number; y: number };
  survivorSpawns: Array<{ x: number; y: number }>;
}

export function createManorMapLayout(mapId: MapId = 'red_church'): ManorMapLayout {
  if (mapId === 'arms_factory') {
    return createArmsFactoryLayout();
  }
  if (mapId === 'moonlit_park') {
    return createMoonlitParkLayout();
  }
  if (mapId === 'sacred_hospital') {
    return createSacredHospitalLayout();
  }
  return createRedChurchLayout();
}

function createBaseOuterWalls(): ObstacleRect[] {
  return [
    { id: 'bound_top_l', x: 0, y: 0, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_top_r', x: 1390, y: 0, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_bot_l', x: 0, y: 1752, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_bot_r', x: 1390, y: 1752, w: 1210, h: 48, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_left', x: 0, y: 48, w: 48, h: 1704, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'bound_right', x: 2552, y: 48, w: 48, h: 1704, kind: 'wall', blocksMovement: true, blocksSight: true },
  ];
}

function createSharedEndgameObjects() {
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
  const chests: SupplyChest[] = [
    { id: 'chest_1', x: 1080, y: 740, opened: false, rewardLabel: '+1 Kỹ Năng' },
    { id: 'chest_2', x: 420, y: 580, opened: false, rewardLabel: 'Tăng Tốc 3s' },
    { id: 'chest_3', x: 2140, y: 560, opened: false, rewardLabel: '+1 Kỹ Năng' },
    { id: 'chest_4', x: 1490, y: 1260, opened: false, rewardLabel: 'Hồi Phục Nhanh' },
  ];
  return { exitGates, chairs, chests };
}

function createRedChurchLayout(): ManorMapLayout {
  const obstacles: ObstacleRect[] = [
    ...createBaseOuterWalls(),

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

  const { exitGates, chairs, chests } = createSharedEndgameObjects();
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
    mapId: 'red_church',
    obstacles,
    windows,
    pallets,
    ciphers,
    chests,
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

function createArmsFactoryLayout(): ManorMapLayout {
  const obstacles: ObstacleRect[] = [
    ...createBaseOuterWalls(),
    // Central Giant Steel Foundry Warehouse (x: 920..1680, y: 640..1160)
    { id: 'af_n_l', x: 920, y: 640, w: 336, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_n_r', x: 1344, y: 640, w: 336, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_s_l', x: 920, y: 1124, w: 336, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_s_r', x: 1344, y: 1124, w: 336, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_w_t', x: 920, y: 676, w: 36, h: 170, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_w_b', x: 920, y: 954, w: 36, h: 170, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_e_t', x: 1644, y: 676, w: 36, h: 170, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_e_b', x: 1644, y: 954, w: 36, h: 170, kind: 'wall', blocksMovement: true, blocksSight: true },
    // Interior Warehouse machinery crates (good for tight jukes)
    { id: 'af_m1', x: 1100, y: 790, w: 120, h: 64, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'af_m2', x: 1380, y: 940, w: 120, h: 64, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'af_pil', x: 1270, y: 865, w: 60, h: 70, kind: 'pillar', blocksMovement: true, blocksSight: true },

    // NW Munitions Yard (long kiting walls + crates)
    { id: 'af_nw1', x: 260, y: 260, w: 280, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'af_nw2', x: 260, y: 292, w: 32, h: 210, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'af_nw_w1', x: 540, y: 380, w: 32, h: 120, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'af_nw_w2', x: 540, y: 588, w: 32, h: 110, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'af_nw_c', x: 690, y: 260, w: 130, h: 54, kind: 'crate', blocksMovement: true, blocksSight: false },

    // NE Container Maze
    { id: 'af_ne1', x: 1850, y: 240, w: 180, h: 48, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'af_ne2', x: 2118, y: 240, w: 180, h: 48, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'af_ne3', x: 1850, y: 420, w: 170, h: 48, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'af_ne4', x: 2100, y: 420, w: 170, h: 48, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'af_ne_b', x: 1940, y: 540, w: 100, h: 70, kind: 'bush', blocksMovement: false, blocksSight: true },

    // SW Fuel Tanks & Looping Corridors
    { id: 'af_sw1', x: 280, y: 1200, w: 160, h: 90, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'af_sw2', x: 530, y: 1210, w: 220, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'af_sw3', x: 280, y: 1450, w: 160, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'af_sw4', x: 528, y: 1450, w: 220, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },

    // SE Armory Bunker
    { id: 'af_se1', x: 1860, y: 1210, w: 190, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_se2', x: 2138, y: 1210, w: 190, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_se3', x: 1860, y: 1460, w: 468, h: 36, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'af_se_c', x: 2020, y: 1320, w: 130, h: 55, kind: 'crate', blocksMovement: true, blocksSight: false },

    // Mid lane cover
    { id: 'af_mid_n', x: 1120, y: 280, w: 130, h: 40, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'af_mid_n2', x: 1350, y: 280, w: 130, h: 40, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'af_mid_s', x: 1120, y: 1470, w: 130, h: 40, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'af_mid_s2', x: 1350, y: 1470, w: 130, h: 40, kind: 'crate', blocksMovement: true, blocksSight: true },
  ];

  const windows: WindowVault[] = [
    { id: 'win_af_n', x: 1256, y: 640, w: 88, h: 36, orientation: 'h' },
    { id: 'win_af_s', x: 1256, y: 1124, w: 88, h: 36, orientation: 'h' },
    { id: 'win_af_nw', x: 540, y: 500, w: 32, h: 88, orientation: 'v' },
    { id: 'win_af_ne', x: 2030, y: 240, w: 88, h: 48, orientation: 'h' },
    { id: 'win_af_sw', x: 440, y: 1450, w: 88, h: 32, orientation: 'h' },
    { id: 'win_af_se', x: 2050, y: 1210, w: 88, h: 36, orientation: 'h' },
  ];

  const pallets: PalletObject[] = [
    { id: 'pal_af_w', x: 920, y: 846, w: 36, h: 108, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_e', x: 1644, y: 846, w: 36, h: 108, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_nw', x: 460, y: 310, w: 80, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_ne', x: 2020, y: 420, w: 80, h: 48, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_sw', x: 440, y: 1210, w: 90, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_se', x: 1940, y: 1320, w: 80, h: 45, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_mn', x: 1250, y: 280, w: 100, h: 40, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_ms', x: 1250, y: 1470, w: 100, h: 40, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_f1', x: 760, y: 860, w: 34, h: 80, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_af_f2', x: 1790, y: 860, w: 34, h: 80, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
  ];

  const ciphers: CipherMachine[] = [
    { id: 'cip_1', x: 400, y: 390, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_2', x: 1300, y: 980, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_3', x: 2150, y: 340, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_4', x: 420, y: 1120, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_5', x: 2160, y: 1380, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_6', x: 1300, y: 170, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_7', x: 1300, y: 1610, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
  ];

  const { exitGates, chairs, chests } = createSharedEndgameObjects();
  const lanterns: LanternLight[] = [
    { x: 1300, y: 740, radius: 190 },
    { x: 1300, y: 1040, radius: 190 },
    { x: 420, y: 400, radius: 180 },
    { x: 2050, y: 360, radius: 180 },
    { x: 420, y: 1340, radius: 180 },
    { x: 2060, y: 1340, radius: 180 },
  ];

  return {
    mapId: 'arms_factory',
    obstacles,
    windows,
    pallets,
    ciphers,
    chests,
    exitGates,
    chairs,
    hatch: { x: 1480, y: 770, open: false },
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

function createMoonlitParkLayout(): ManorMapLayout {
  const obstacles: ObstacleRect[] = [
    ...createBaseOuterWalls(),
    // Moonlit River running horizontally across center-ish (y: 840..960), with North & South Side Bridges + Center Bridge!
    // Left Bank - Bridge 1 gap (x: 420..620) - Center Carnival Bridge gap (x: 1180..1420) - Bridge 3 gap (x: 1980..2180)
    { id: 'mp_riv_1', x: 48, y: 845, w: 372, h: 110, kind: 'water', blocksMovement: true, blocksSight: false },
    { id: 'mp_riv_2', x: 620, y: 845, w: 560, h: 110, kind: 'water', blocksMovement: true, blocksSight: false },
    { id: 'mp_riv_3', x: 1420, y: 845, w: 560, h: 110, kind: 'water', blocksMovement: true, blocksSight: false },
    { id: 'mp_riv_4', x: 2180, y: 845, w: 372, h: 110, kind: 'water', blocksMovement: true, blocksSight: false },

    // North Bank Two-Story Circus Tent Ruins (x: 1020..1580, y: 360..660)
    { id: 'mp_nt_t1', x: 1020, y: 360, w: 236, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_nt_t2', x: 1344, y: 360, w: 236, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_nt_b1', x: 1020, y: 628, w: 236, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_nt_b2', x: 1344, y: 628, w: 236, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_nt_l', x: 1020, y: 392, w: 32, h: 110, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_nt_r', x: 1548, y: 500, w: 32, h: 128, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_nt_mid', x: 1230, y: 470, w: 140, h: 52, kind: 'pillar', blocksMovement: true, blocksSight: true },

    // South Bank Merry-Go-Round Plaza (x: 1020..1580, y: 1140..1460)
    { id: 'mp_st_t1', x: 1020, y: 1140, w: 236, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_st_t2', x: 1344, y: 1140, w: 236, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_st_b', x: 1020, y: 1430, w: 560, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_st_c', x: 1235, y: 1265, w: 130, h: 68, kind: 'pillar', blocksMovement: true, blocksSight: true },

    // Quadrants Fairground Booths & Bushes
    { id: 'mp_nw1', x: 260, y: 280, w: 180, h: 42, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'mp_nw2', x: 540, y: 460, w: 180, h: 42, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'mp_nw_b', x: 300, y: 520, w: 100, h: 72, kind: 'bush', blocksMovement: false, blocksSight: true },

    { id: 'mp_ne1', x: 1880, y: 300, w: 170, h: 40, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'mp_ne2', x: 2138, y: 300, w: 170, h: 40, kind: 'crate', blocksMovement: true, blocksSight: true },
    { id: 'mp_ne_b', x: 1960, y: 540, w: 110, h: 72, kind: 'bush', blocksMovement: false, blocksSight: true },

    { id: 'mp_sw1', x: 260, y: 1200, w: 200, h: 36, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_sw2', x: 548, y: 1200, w: 200, h: 36, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_sw3', x: 350, y: 1440, w: 180, h: 44, kind: 'crate', blocksMovement: true, blocksSight: false },

    { id: 'mp_se1', x: 1860, y: 1200, w: 200, h: 36, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_se2', x: 2148, y: 1200, w: 200, h: 36, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'mp_se_b', x: 1980, y: 1360, w: 110, h: 72, kind: 'bush', blocksMovement: false, blocksSight: true },
  ];

  const windows: WindowVault[] = [
    { id: 'win_mp_n1', x: 1256, y: 360, w: 88, h: 32, orientation: 'h' },
    { id: 'win_mp_n2', x: 1256, y: 628, w: 88, h: 32, orientation: 'h' },
    { id: 'win_mp_s1', x: 1256, y: 1140, w: 88, h: 32, orientation: 'h' },
    { id: 'win_mp_ne', x: 2050, y: 300, w: 88, h: 40, orientation: 'h' },
    { id: 'win_mp_sw', x: 460, y: 1200, w: 88, h: 36, orientation: 'h' },
    { id: 'win_mp_se', x: 2060, y: 1200, w: 88, h: 36, orientation: 'h' },
  ];

  const pallets: PalletObject[] = [
    // Bridge bottleneck pallets!
    { id: 'pal_mp_bw', x: 480, y: 845, w: 80, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_bc', x: 1260, y: 845, w: 80, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_be', x: 2040, y: 845, w: 80, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    // Tent & plaza pallets
    { id: 'pal_mp_nw', x: 440, y: 310, w: 90, h: 36, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_ne', x: 2050, y: 420, w: 80, h: 36, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_sw', x: 400, y: 1320, w: 34, h: 90, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_se', x: 2050, y: 1320, w: 80, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_t1', x: 1020, y: 502, w: 32, h: 80, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_mp_t2', x: 1548, y: 420, w: 32, h: 80, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
  ];

  const ciphers: CipherMachine[] = [
    { id: 'cip_1', x: 370, y: 390, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_2', x: 1300, y: 560, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_3', x: 2150, y: 390, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_4', x: 420, y: 1120, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_5', x: 2150, y: 1380, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_6', x: 1300, y: 190, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_7', x: 1300, y: 1610, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
  ];

  const { exitGates, chairs, chests } = createSharedEndgameObjects();
  const lanterns: LanternLight[] = [
    { x: 520, y: 830, radius: 190 },
    { x: 1300, y: 830, radius: 210 },
    { x: 2080, y: 830, radius: 190 },
    { x: 1300, y: 490, radius: 190 },
    { x: 1300, y: 1300, radius: 190 },
    { x: 420, y: 420, radius: 170 },
    { x: 2060, y: 420, radius: 170 },
  ];

  return {
    mapId: 'moonlit_park',
    obstacles,
    windows,
    pallets,
    ciphers,
    chests,
    exitGates,
    chairs,
    hatch: { x: 1480, y: 1030, open: false },
    lanterns,
    hunterSpawn: { x: 1300, y: 575 },
    survivorSpawns: [
      { x: 1300, y: 1210 },
      { x: 460, y: 620 },
      { x: 2150, y: 620 },
      { x: 460, y: 1520 },
    ],
  };
}

function createSacredHospitalLayout(): ManorMapLayout {
  const obstacles: ObstacleRect[] = [
    ...createBaseOuterWalls(),

    // === CENTRAL SACRED HEART HOSPITAL BUILDING (x: 960..1640, y: 620..1180) ===
    { id: 'sh_n_l', x: 960, y: 620, w: 296, h: 34, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'sh_n_r', x: 1344, y: 620, w: 296, h: 34, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'sh_s_l', x: 960, y: 1146, w: 296, h: 34, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'sh_s_r', x: 1344, y: 1146, w: 296, h: 34, kind: 'wall', blocksMovement: true, blocksSight: true },
    // West & East Hospital Walls with wide doorways + windows
    { id: 'sh_w_t', x: 960, y: 654, w: 34, h: 110, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'sh_w_b', x: 960, y: 1036, w: 34, h: 110, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'sh_w_m', x: 960, y: 856, w: 34, h: 88, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_e_t', x: 1606, y: 654, w: 34, h: 110, kind: 'wall', blocksMovement: true, blocksSight: true },
    { id: 'sh_e_b', x: 1606, y: 1036, w: 34, h: 110, kind: 'wall', blocksMovement: true, blocksSight: true },
    // Goddess Fountain & Hospital Reception Ward
    { id: 'sh_fountain', x: 1245, y: 845, w: 110, h: 110, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'sh_ward_1', x: 1085, y: 745, w: 100, h: 36, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'sh_ward_2', x: 1415, y: 1015, w: 100, h: 36, kind: 'crate', blocksMovement: true, blocksSight: false },

    // === NW SHACK & COURTYARD (x: 220..760, y: 220..640) ===
    { id: 'sh_nw_n', x: 260, y: 240, w: 260, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_nw_w', x: 260, y: 272, w: 32, h: 240, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_nw_s', x: 380, y: 480, w: 220, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_nw_b', x: 610, y: 290, w: 100, h: 70, kind: 'bush', blocksMovement: false, blocksSight: true },

    // === NE T-WALL LOOP (x: 1840..2360, y: 220..640) ===
    { id: 'sh_ne_t1', x: 1860, y: 250, w: 190, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_ne_t2', x: 2138, y: 250, w: 190, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_ne_v', x: 2040, y: 282, w: 32, h: 170, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'sh_ne_b', x: 1860, y: 500, w: 220, h: 34, kind: 'crate', blocksMovement: true, blocksSight: false },

    // === SW RUINS & HEDGE (x: 220..760, y: 1160..1580) ===
    { id: 'sh_sw_l', x: 260, y: 1200, w: 34, h: 270, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_sw_b1', x: 294, y: 1438, w: 160, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_sw_b2', x: 542, y: 1438, w: 160, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_sw_c', x: 430, y: 1240, w: 120, h: 52, kind: 'crate', blocksMovement: true, blocksSight: false },
    { id: 'sh_sw_bush', x: 640, y: 1220, w: 96, h: 72, kind: 'bush', blocksMovement: false, blocksSight: true },

    // === SE STATUE GARDEN (x: 1840..2360, y: 1160..1580) ===
    { id: 'sh_se_n1', x: 1860, y: 1200, w: 170, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_se_n2', x: 2118, y: 1200, w: 170, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_se_e', x: 2256, y: 1232, w: 32, h: 250, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_se_s', x: 1880, y: 1450, w: 376, h: 32, kind: 'ruin', blocksMovement: true, blocksSight: true },
    { id: 'sh_se_mid', x: 2010, y: 1315, w: 110, h: 55, kind: 'grave', blocksMovement: true, blocksSight: true },

    // === FLANKING LANE COVER ===
    { id: 'sh_fl_n', x: 1230, y: 280, w: 140, h: 38, kind: 'pillar', blocksMovement: true, blocksSight: true },
    { id: 'sh_fl_s', x: 1230, y: 1480, w: 140, h: 38, kind: 'pillar', blocksMovement: true, blocksSight: true },
  ];

  const windows: WindowVault[] = [
    { id: 'win_sh_n', x: 1256, y: 620, w: 88, h: 34, orientation: 'h' },
    { id: 'win_sh_s', x: 1256, y: 1146, w: 88, h: 34, orientation: 'h' },
    { id: 'win_sh_e', x: 1606, y: 856, w: 34, h: 88, orientation: 'v' },
    { id: 'win_sh_ne', x: 2050, y: 250, w: 88, h: 32, orientation: 'h' },
    { id: 'win_sh_sw', x: 454, y: 1438, w: 88, h: 32, orientation: 'h' },
    { id: 'win_sh_se', x: 2030, y: 1200, w: 88, h: 32, orientation: 'h' },
  ];

  const pallets: PalletObject[] = [
    { id: 'pal_sh_w1', x: 960, y: 764, w: 34, h: 92, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_w2', x: 960, y: 944, w: 34, h: 92, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_e1', x: 1606, y: 764, w: 34, h: 92, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_e2', x: 1606, y: 944, w: 34, h: 92, orientation: 'h', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_nw', x: 520, y: 240, w: 86, h: 34, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_ne', x: 1960, y: 400, w: 80, h: 36, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_sw', x: 350, y: 1240, w: 80, h: 36, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_se', x: 1920, y: 1320, w: 86, h: 36, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_mn', x: 1140, y: 280, w: 90, h: 38, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
    { id: 'pal_sh_ms', x: 1370, y: 1480, w: 90, h: 38, orientation: 'v', state: 'up', animTimer: 0, droppedByActorId: null },
  ];

  const ciphers: CipherMachine[] = [
    { id: 'cip_1', x: 400, y: 360, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_2', x: 1300, y: 1020, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_3', x: 2150, y: 380, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_4', x: 420, y: 1140, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_5', x: 2160, y: 1380, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_6', x: 1300, y: 175, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
    { id: 'cip_7', x: 1300, y: 1615, progress: 0, decoded: false, beingDecodedBy: [], sparkTimer: 0 },
  ];

  const { exitGates, chairs, chests } = createSharedEndgameObjects();
  const lanterns: LanternLight[] = [
    { x: 1300, y: 740, radius: 195 },
    { x: 1300, y: 1060, radius: 195 },
    { x: 410, y: 390, radius: 185 },
    { x: 2050, y: 380, radius: 185 },
    { x: 410, y: 1340, radius: 185 },
    { x: 2050, y: 1340, radius: 185 },
  ];

  return {
    mapId: 'sacred_hospital',
    obstacles,
    windows,
    pallets,
    ciphers,
    chests,
    exitGates,
    chairs,
    hatch: { x: 1475, y: 775, open: false },
    lanterns,
    hunterSpawn: { x: 1300, y: 495 },
    survivorSpawns: [
      { x: 1300, y: 1310 },
      { x: 460, y: 620 },
      { x: 2150, y: 620 },
      { x: 460, y: 1520 },
    ],
  };
}


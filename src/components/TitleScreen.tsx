import React from 'react';
import {
  ArrowLeftRight,
  Compass,
  Crosshair,
  Eye,
  Flame,
  HeartPulse,
  MapPin,
  Maximize2,
  Minimize2,
  Shield,
  Skull,
  Smartphone,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  CHARACTER_PROFILES,
  HUNTER_LIST,
  MAP_CONFIGS,
  MAP_LIST,
  SURVIVOR_LIST,
  TALENT_PROFILES,
} from '../game/idvData';
import type {
  CharacterId,
  MapId,
  MatchMode,
  OnlineLobbyRoom,
  PlayFormat,
  RoleType,
  TalentId,
} from '../game/idvTypes';

interface TitleScreenProps {
  mode: MatchMode;
  onChangeMode: (mode: MatchMode) => void;
  mapId: MapId;
  onChangeMap: (id: MapId) => void;
  playFormat: PlayFormat;
  onChangePlayFormat: (fmt: PlayFormat) => void;
  role: RoleType;
  onChangeRole: (role: RoleType) => void;
  characterId: CharacterId;
  onChangeCharacter: (id: CharacterId) => void;
  talentId: TalentId;
  onChangeTalent: (id: TalentId) => void;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  muted: boolean;
  onToggleMute: () => void;
  landscapeMode: boolean;
  onToggleLandscape: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onlineRoom: OnlineLobbyRoom | null;
  localClientId: string;
  joinCode: string;
  onChangeJoinCode: (code: string) => void;
  lobbyError: string | null;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  onSwapRoleInRoom: (targetRole?: RoleType) => void;
  onStartMatch: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  mode,
  onChangeMode,
  mapId,
  onChangeMap,
  playFormat,
  onChangePlayFormat,
  role,
  onChangeRole,
  characterId,
  onChangeCharacter,
  talentId,
  onChangeTalent,
  playerName,
  onChangePlayerName,
  muted,
  onToggleMute,
  landscapeMode,
  onToggleLandscape,
  isFullscreen,
  onToggleFullscreen,
  onlineRoom,
  localClientId,
  joinCode,
  onChangeJoinCode,
  lobbyError,
  onCreateRoom,
  onJoinRoom,
  onSwapRoleInRoom,
  onStartMatch,
}) => {
  const activeProfile = CHARACTER_PROFILES[characterId];
  const activeMap = MAP_CONFIGS[mapId];
  const roleTalents = Object.values(TALENT_PROFILES).filter((t) => t.role === role);
  const isHost = !onlineRoom || onlineRoom.hostClientId === localClientId;
  const myRoomMember = onlineRoom?.members.find((m) => m.clientId === localClientId);
  const myRoomRole = myRoomMember?.role ?? role;

  const charIcon = (id: CharacterId) => {
    if (id === 'perfumer') return <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />;
    if (id === 'doctor') return <HeartPulse className="w-4 h-4 text-teal-300 shrink-0" />;
    if (id === 'mercenary') return <Shield className="w-4 h-4 text-lime-300 shrink-0" />;
    if (id === 'seer') return <Eye className="w-4 h-4 text-sky-300 shrink-0" />;
    if (id === 'prospector') return <Compass className="w-4 h-4 text-amber-300 shrink-0" />;
    if (id === 'ripper') return <Swords className="w-4 h-4 text-rose-300 shrink-0" />;
    if (id === 'wu_chang') return <Flame className="w-4 h-4 text-indigo-300 shrink-0" />;
    return <Skull className="w-4 h-4 text-rose-400 shrink-0" />;
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 md:p-7 bg-gradient-to-r from-[#0b0b12]/95 via-[#0b0b12]/80 to-[#0b0b12]/45 overflow-y-auto touch-pan-y manor-scroll">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* Custom SVG Gothic Butterfly Crest */}
          <svg
            width="42"
            height="42"
            viewBox="0 0 64 64"
            fill="none"
            className="shrink-0"
            aria-hidden="true"
          >
            <path
              d="M32 10 L36 32 L32 54 L28 32 Z"
              fill="#eab308"
            />
            <path
              d="M30 28 C16 8, 4 16, 8 32 C11 40, 22 40, 30 34 Z"
              fill="#9f1239"
              stroke="#fda4af"
              strokeWidth="1.8"
            />
            <path
              d="M34 28 C48 8, 60 16, 56 32 C53 40, 42 40, 34 34 Z"
              fill="#9f1239"
              stroke="#fda4af"
              strokeWidth="1.8"
            />
            <path
              d="M29 36 C19 42, 13 52, 22 54 C27 55, 29 45, 30 38 Z"
              fill="#4c1d95"
              stroke="#d8b4fe"
              strokeWidth="1.4"
            />
            <path
              d="M35 36 C45 42, 51 52, 42 54 C37 55, 35 45, 34 38 Z"
              fill="#4c1d95"
              stroke="#d8b4fe"
              strokeWidth="1.4"
            />
          </svg>
          <div>
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-amber-400/85 font-semibold">
              {activeMap.subtitle} · Trang Viên Oletus
            </p>
            <h1 className="font-display text-xl sm:text-2xl md:text-4xl font-extrabold tracking-wide text-slate-100 leading-tight">
              IDENTITY V: HUYẾT NGUYỆT
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Thoát Toàn Màn Hình' : 'Toàn Màn Hình (Ẩn Thanh Tìm Kiếm)'}
            className={`px-2.5 py-2 rounded-lg border flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              isFullscreen
                ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-200'
                : 'bg-[#161625] border-slate-700 text-slate-200 hover:border-amber-500'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <Maximize2 className="w-4 h-4 text-amber-400" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Thu Nhỏ' : 'Toàn Màn Hình'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLandscape}
            title="Chuyển Ngang/Dọc trên Điện Thoại"
            className={`px-2.5 py-2 rounded-lg border flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              landscapeMode
                ? 'bg-amber-950/60 border-amber-500/70 text-amber-200'
                : 'bg-[#161625] border-slate-700 text-slate-300'
            }`}
          >
            <Smartphone className="w-4 h-4 rotate-90" />
            <span className="hidden sm:inline">{landscapeMode ? 'Màn Hình Ngang' : 'Màn Hình Dọc'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="px-3 py-2 rounded-lg bg-[#161625] border border-amber-700/40 text-slate-200 hover:border-amber-500 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            <span className="hidden sm:inline">{muted ? 'Đang Tắt Tiếng' : 'Âm Thanh Bật'}</span>
          </button>
        </div>
      </div>

      {/* Main Asymmetric Manor Configuration Card */}
      <div className="my-auto py-4 max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Setup Panel */}
        <div className="lg:col-span-7 bg-[#12121e]/95 border border-amber-700/35 rounded-xl p-5 flex flex-col gap-4 shadow-2xl">
          {/* Mode + Play Format */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 font-semibold">
                Chế Độ Chơi
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeMode('1v1')}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    mode === '1v1'
                      ? 'bg-rose-950/70 border-rose-500 text-rose-100'
                      : 'bg-[#181828] border-slate-700/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-sm font-bold flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" /> 1v1 Đấu Đơn
                  </div>
                  <div className="text-[11px] text-slate-300/80">Kite 240s để thắng</div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('1v4')}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    mode === '1v4'
                      ? 'bg-indigo-950/70 border-indigo-400 text-indigo-100'
                      : 'bg-[#181828] border-slate-700/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-sm font-bold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-400" /> 1v4 Sinh Tồn
                  </div>
                  <div className="text-[11px] text-slate-300/80">5 Máy · Cổng Thoát</div>
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 font-semibold">
                Hình Thức
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangePlayFormat('solo_vs_ai')}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    playFormat === 'solo_vs_ai'
                      ? 'bg-amber-950/60 border-amber-500 text-amber-100'
                      : 'bg-[#181828] border-slate-700/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-sm font-bold">Đấu Với Bot</div>
                  <div className="text-[11px] text-slate-300/80">Chơi ngay tức thì</div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangePlayFormat('online')}
                  className={`px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    playFormat === 'online'
                      ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100'
                      : 'bg-[#181828] border-slate-700/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="text-sm font-bold">Với Bạn Bè</div>
                  <div className="text-[11px] text-slate-300/80">Phòng Online (WS)</div>
                </button>
              </div>
            </div>
          </div>

          {/* Selectable Map Picker (4 Maps) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> Chọn Bản Đồ (4 Map)
              </span>
              {onlineRoom && !isHost && (
                <span className="text-[10px] text-slate-400">Chủ phòng chọn map</span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MAP_LIST.map((mid) => {
                const m = MAP_CONFIGS[mid];
                const selected = mapId === mid;
                return (
                  <button
                    key={mid}
                    type="button"
                    disabled={Boolean(onlineRoom) && !isHost}
                    onClick={() => onChangeMap(mid)}
                    className={`p-2 rounded-lg border text-left transition cursor-pointer disabled:opacity-65 ${
                      selected
                        ? 'bg-amber-950/55 border-amber-400 text-amber-100'
                        : 'bg-[#181828] border-slate-700/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{m.name}</div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{m.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Player Name & Role Switch */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1 font-semibold">
                Tên Người Chơi
              </label>
              <input
                type="text"
                maxLength={18}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="Nhập tên..."
                className="w-full px-3 py-2 rounded-lg bg-[#0d0d17] border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-7">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1 font-semibold">
                Chọn Phe
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeRole('survivor')}
                  className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    role === 'survivor'
                      ? 'bg-sky-950/75 border-sky-400 text-sky-100'
                      : 'bg-[#181828] border-slate-700 text-slate-300'
                  }`}
                >
                  <Wind className="w-3.5 h-3.5" /> Người Sinh Tồn
                </button>
                <button
                  type="button"
                  onClick={() => onChangeRole('hunter')}
                  className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    role === 'hunter'
                      ? 'bg-rose-950/80 border-rose-500 text-rose-100'
                      : 'bg-[#181828] border-slate-700 text-slate-300'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5 shrink-0" /> <span className="whitespace-nowrap">Thợ Săn</span>
                </button>
              </div>
            </div>
          </div>

          {/* Character Selector */}
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 font-semibold">
              {role === 'survivor'
                ? `Chọn Người Sinh Tồn (${SURVIVOR_LIST.length} Nhân Vật)`
                : `Chọn Thợ Săn (${HUNTER_LIST.length} Nhân Vật)`}
            </span>
            {role === 'survivor' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SURVIVOR_LIST.map((sid) => {
                  const p = CHARACTER_PROFILES[sid];
                  const selected = characterId === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => onChangeCharacter(sid)}
                      className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                        selected
                          ? 'bg-amber-950/45 border-amber-400 text-slate-100'
                          : 'bg-[#181828] border-slate-700/80 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        {charIcon(sid)}
                        <span className="truncate">{p.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">{p.skillName}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {HUNTER_LIST.map((hid) => {
                  const p = CHARACTER_PROFILES[hid];
                  const selected = characterId === hid;
                  return (
                    <button
                      key={hid}
                      type="button"
                      onClick={() => onChangeCharacter(hid)}
                      className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                        selected
                          ? 'bg-rose-950/55 border-rose-400 text-rose-100'
                          : 'bg-[#181828] border-slate-700/80 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        {charIcon(hid)}
                        <span className="truncate">{p.name}</span>
                      </div>
                      <div className="text-[11px] text-rose-200/75 mt-0.5 truncate">{p.skillName}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Talent Selection */}
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 font-semibold">
              Nhánh Thiên Phú
            </span>
            <div className="grid grid-cols-2 gap-2">
              {roleTalents.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTalent(t.id)}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                    talentId === t.id
                      ? 'bg-[#221c33] border-amber-400 text-amber-100'
                      : 'bg-[#171725] border-slate-700/70 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">{t.name}</div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{t.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Online Room Controls when PlayFormat === 'online' */}
          {playFormat === 'online' && (
            <div className="p-3.5 rounded-lg bg-[#0d0d17] border border-emerald-700/50 space-y-2.5">
              {!onlineRoom ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onCreateRoom}
                    className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Tạo Phòng Mới
                  </button>
                  <input
                    type="text"
                    maxLength={4}
                    value={joinCode}
                    onChange={(e) => onChangeJoinCode(e.target.value.toUpperCase())}
                    placeholder="MÃ PHÒNG"
                    className="w-28 px-3 py-2 rounded-lg bg-[#161625] border border-slate-700 text-amber-300 font-mono text-xs uppercase tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={onJoinRoom}
                    className="px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Vào Phòng
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-emerald-300 font-bold">
                      Mã Phòng: <span className="font-mono text-amber-300 text-sm tracking-widest">{onlineRoom.code}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onSwapRoleInRoom()}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                        myRoomRole === 'hunter'
                          ? 'bg-sky-950/80 border-sky-400 text-sky-100 hover:bg-sky-900'
                          : 'bg-rose-950/80 border-rose-400 text-rose-100 hover:bg-rose-900'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>
                        {myRoomRole === 'hunter' ? 'Đổi Sang Sur (Sinh Tồn)' : 'Đổi Sang Thợ Săn'}
                      </span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Map: <strong className="text-amber-300">{MAP_CONFIGS[onlineRoom.mapId]?.name ?? activeMap.name}</strong></span>
                    <span className="tabular-nums">
                      {onlineRoom.members.length} / {onlineRoom.mode === '1v1' ? 2 : 5} người (Bot bù ô trống)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {onlineRoom.members.map((m) => (
                      <div
                        key={m.clientId}
                        className={`px-2.5 py-1.5 rounded border text-[11px] flex items-center justify-between ${
                          m.clientId === localClientId
                            ? 'bg-amber-950/35 border-amber-500/60'
                            : 'bg-[#181828] border-slate-700'
                        }`}
                      >
                        <span className="truncate font-semibold text-slate-200">{m.name}</span>
                        <span className={m.role === 'hunter' ? 'text-rose-400 font-bold' : 'text-sky-300'}>
                          {CHARACTER_PROFILES[m.characterId].name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {lobbyError && <p className="text-xs text-rose-400 font-medium">{lobbyError}</p>}
            </div>
          )}
        </div>

        {/* Right Character Dossier & Primary Start CTA */}
        <div className="lg:col-span-5 bg-[#14121f]/95 border border-amber-700/35 rounded-xl p-5 flex flex-col justify-between shadow-2xl">
          <div className="space-y-4">
            <div className="border-b border-amber-700/30 pb-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-widest text-amber-400 font-semibold">
                  Hồ Sơ Nhân Vật
                </span>
                <span className="text-xs font-semibold text-slate-400">{activeProfile.title}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-100 mt-1 flex items-center gap-2">
                {charIcon(characterId)}
                <span>{activeProfile.name}</span>
              </h2>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0d0d16] border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-amber-300">
                Kỹ Năng Chính: {activeProfile.skillName}
              </div>
              <div className="text-[11px] font-mono text-slate-400">{activeProfile.skillKeyHint}</div>
              <p className="text-xs text-slate-200 leading-relaxed">{activeProfile.skillSummary}</p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0d0d16] border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-rose-300">Đặc Tính Nội Tại</div>
              <p className="text-xs text-slate-300 leading-relaxed">{activeProfile.passiveText}</p>
            </div>

            <div className="p-3 rounded-lg bg-[#1a1524] border border-amber-800/30 text-xs text-slate-300 space-y-1">
              <div className="font-bold text-amber-200">Luật & Điều Khiển Nhanh</div>
              {mode === '1v1' ? (
                <p>
                  <strong className="text-amber-300">Luật 1v1:</strong> Sur kite đủ{' '}
                  <strong className="text-slate-100 tabular-nums">240 giây</strong> sẽ thắng! Thợ Săn hạ Sur trước 240s thắng, mỗi đòn chém trúng hồi đòn <strong className="text-rose-300 tabular-nums">2.0s</strong>.
                </p>
              ) : (
                <p>
                  <strong className="text-sky-300">Luật 1v4:</strong> Giải mã 5 máy mật mã mở Cổng Thoát. Thợ Săn trói Sur lên Ghế Tên Lửa để loại!
                </p>
              )}
              <p className="text-[11px] text-slate-400 pt-1">
                WASD di chuyển · [E/Space] Đẩy Pallet / Nhảy Cửa Sổ / Phá Ván · {activeProfile.skillKeyHint} ·{' '}
                {role === 'hunter' ? '[Chuột Trái/J] Chém' : '[Q] Nhìn Mặt Geisha'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-start="true"
            disabled={playFormat === 'online' && Boolean(onlineRoom) && !isHost}
            onClick={onStartMatch}
            className="mt-5 w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-rose-800 via-red-700 to-amber-700 hover:from-rose-700 hover:to-amber-600 disabled:opacity-50 text-white font-display font-bold text-base tracking-wider uppercase shadow-lg border border-amber-400/40 cursor-pointer transition"
          >
            {playFormat === 'online' && onlineRoom && !isHost
              ? 'Đang Chờ Chủ Phòng Bắt Đầu...'
              : 'Vào Trang Viên Bắt Đầu'}
          </button>
        </div>
      </div>

      {/* Bottom Controls Legend */}
      <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-2">
        <span>4 Bản Đồ · Rương Tiếp Tế (+Kỹ năng / Tốc độ) · Dấu Chân Đỏ · Pallet & Cửa Sổ</span>
        <span>Hỗ trợ Màn Hình Ngang Điện Thoại · Đấu Bot AI & Bạn Bè Online</span>
      </div>
    </div>
  );
};

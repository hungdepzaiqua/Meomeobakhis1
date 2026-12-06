import React from 'react';
import { Users, Wifi, Play, RotateCcw } from 'lucide-react';
import { getDifficultyConfig } from '../game/cafeLogic';
import type { PlayMode } from '../game/cafeTypes';
import { PLAYER_PALETTES } from '../game/cafeData';

export interface OnlineRoomInfo {
  code: string;
  hostClientId: string;
  shopName: string;
  started: boolean;
  members: Array<{ clientId: string; playerSlot: number; name: string }>;
}

interface TitleScreenProps {
  shopName: string;
  onChangeShopName: (name: string) => void;
  playerCount: number;
  onChangePlayerCount: (count: number) => void;
  playMode: PlayMode;
  onChangePlayMode: (mode: PlayMode) => void;
  savedDay: number;
  savedMoney: number;
  onStartGame: (useSaved: boolean) => void;
  onResetSave: () => void;
  // Online co-op props
  onlineRoom: OnlineRoomInfo | null;
  onlineError: string | null;
  myClientId: string;
  joinCodeInput: string;
  onJoinCodeInput: (val: string) => void;
  playerNameInput: string;
  onPlayerNameInput: (val: string) => void;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: () => void;
  onStartOnlineRoom: () => void;
  onLeaveOnlineRoom: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  shopName,
  onChangeShopName,
  playerCount,
  onChangePlayerCount,
  playMode,
  onChangePlayMode,
  savedDay,
  savedMoney,
  onStartGame,
  onResetSave,
  onlineRoom,
  onlineError,
  myClientId,
  joinCodeInput,
  onJoinCodeInput,
  playerNameInput,
  onPlayerNameInput,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onStartOnlineRoom,
  onLeaveOnlineRoom,
}) => {
  const diff = getDifficultyConfig(playerCount, savedDay > 1 ? savedDay : 1);
  const isHost = onlineRoom ? onlineRoom.hostClientId === myClientId : false;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Calm dark espresso vignette on left third so live animated 2D cafe breathes on right */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(24,15,10,0.92) 0%, rgba(24,15,10,0.82) 46%, rgba(24,15,10,0.28) 100%)',
        }}
      />

      <div className="relative z-10 flex-1 flex items-center">
        <div className="w-full max-w-[540px] bg-[#2D1E17]/95 border border-[#8B5A2B]/45 rounded-2xl p-6 md:p-7 shadow-2xl pointer-events-auto">
          {/* Custom SVG Milk Coffee Phin Emblem + Title */}
          <div className="flex items-center gap-4 mb-5">
            <svg
              viewBox="0 0 64 64"
              className="w-14 h-14 shrink-0"
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="30" fill="#4A2C1D" stroke="#D97706" strokeWidth="2.5" />
              <path d="M22 24h20l-2 17c-.2 2-1.8 3.5-3.8 3.5h-8.4c-2 0-3.6-1.5-3.8-3.5L22 24z" fill="#F5E6D3" />
              <path d="M23.5 32h17l-1.3 9c-.2 1.2-1.2 2-2.4 2h-9.6c-1.2 0-2.2-.8-2.4-2l-1.3-9z" fill="#A16638" />
              <rect x="20" y="20" width="24" height="4" rx="2" fill="#D97706" />
              <path d="M27 14c0-2.5 2-4 2-6M33 15c0-2.5 2-4 2-6M39 14c0-2.5 2-4 2-6" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" fill="none" />
              <line x1="36" y1="22" x2="43" y2="11" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div>
              <h1
                className="text-2xl md:text-3xl font-bold text-[#FBF6EE] leading-tight"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                Quán Cà Phê Sữa 2D
              </h1>
              <p className="text-sm text-[#D6C7B2] mt-0.5">
                Pha chế · Giao hàng · Trang trí tiệm Co-op 1–4 người
              </p>
            </div>
          </div>

          {/* Shop Name Input */}
          <div className="mb-4">
            <label
              htmlFor="shop-name-input"
              className="block text-xs font-semibold text-[#F5E6D3] mb-1.5"
            >
              Tên quán của tụi mình
            </label>
            <input
              id="shop-name-input"
              type="text"
              maxLength={28}
              value={shopName}
              onChange={(e) => onChangeShopName(e.target.value)}
              placeholder="Ví dụ: Cà Phê Sữa Sài Gòn"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#1F1510] border border-[#8B5A2B]/60 text-[#FBF6EE] placeholder-[#8B735B] text-base font-medium focus:outline-none focus:border-[#F59E0B]"
            />
          </div>

          {/* Mode Switcher: Local vs Online Co-op */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#1F1510] rounded-xl border border-[#8B5A2B]/35 mb-4">
            <button
              type="button"
              onClick={() => onChangePlayMode('local')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                playMode === 'local'
                  ? 'bg-[#D97706] text-[#FFFDF9]'
                  : 'text-[#D6C7B2] hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Chơi Tại Chỗ (1–4P)</span>
            </button>
            <button
              type="button"
              onClick={() => onChangePlayMode('online')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                playMode === 'online'
                  ? 'bg-[#15803D] text-[#FFFDF9]'
                  : 'text-[#D6C7B2] hover:text-white'
              }`}
            >
              <Wifi className="w-4 h-4 shrink-0" />
              <span>Phòng Online Co-op</span>
            </button>
          </div>

          {playMode === 'local' ? (
            <>
              {/* 1-4 Player Count & Difficulty Scaling */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#F5E6D3] mb-1.5">
                  <span>Số người chơi & Độ khó tự động</span>
                  <span className="text-[#FBBF24]">{diff.label}</span>
                </div>
                <div className="grid grid-cols-4 gap-2 mb-2.5">
                  {[1, 2, 3, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => onChangePlayerCount(cnt)}
                      className={`py-2 px-2 rounded-xl border text-sm font-bold transition-colors whitespace-nowrap ${
                        playerCount === cnt
                          ? 'bg-[#FEF3C7] text-[#3B2316] border-[#F59E0B]'
                          : 'bg-[#1F1510] text-[#D6C7B2] border-[#8B5A2B]/40 hover:border-[#D97706]'
                      }`}
                    >
                      {cnt} Người
                    </button>
                  ))}
                </div>
                <div className="bg-[#1F1510]/85 border border-[#8B5A2B]/30 rounded-xl px-3.5 py-2.5 text-xs text-[#E7D8C5] space-y-1">
                  <div className="flex items-center justify-between font-medium">
                    <span>{diff.description}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[#FBBF24] font-mono tabular-nums pt-0.5">
                    <span>Khách ngày: {diff.totalCustomers}</span>
                    <span aria-hidden="true">·</span>
                    <span>Tối đa cùng lúc: {diff.maxConcurrent}</span>
                    <span aria-hidden="true">·</span>
                    <span>Thưởng: ×{diff.rewardMultiplier.toFixed(2)}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#B8A68E] pt-1">
                    {PLAYER_PALETTES.slice(0, playerCount).map((p) => (
                      <span key={p.label}>{p.label}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Start Buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                {savedDay > 1 ? (
                  <>
                    <button
                      type="button"
                      data-start="true"
                      onClick={() => onStartGame(true)}
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-[#FFFDF9] font-bold text-base transition-colors whitespace-nowrap"
                    >
                      <Play className="w-4 h-4 shrink-0" />
                      <span>Tiếp Tục Ngày {savedDay} ({savedMoney} xu)</span>
                    </button>
                    <button
                      type="button"
                      onClick={onResetSave}
                      title="Bắt đầu lại từ Ngày 1"
                      className="flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-[#1F1510] hover:bg-[#3B2316] border border-[#8B5A2B]/50 text-[#E7D8C5] font-semibold text-sm transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>Mở Mới</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => onStartGame(false)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-[#FFFDF9] font-bold text-base transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 shrink-0" />
                    <span>Mở Quán Ngay</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            /* Online Co-op Room Panel */
            <div className="space-y-3">
              {!onlineRoom ? (
                <>
                  <div>
                    <label
                      htmlFor="player-name-input"
                      className="block text-xs font-semibold text-[#F5E6D3] mb-1"
                    >
                      Tên của bạn trong phòng
                    </label>
                    <input
                      id="player-name-input"
                      type="text"
                      maxLength={18}
                      value={playerNameInput}
                      onChange={(e) => onPlayerNameInput(e.target.value)}
                      placeholder="Barista Minh"
                      className="w-full px-3 py-2 rounded-xl bg-[#1F1510] border border-[#8B5A2B]/50 text-[#FBF6EE] text-sm focus:outline-none focus:border-[#16A34A]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={onCreateOnlineRoom}
                      className="py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm transition-colors whitespace-nowrap"
                    >
                      Tạo Phòng Mới
                    </button>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={4}
                        value={joinCodeInput}
                        onChange={(e) => onJoinCodeInput(e.target.value.toUpperCase())}
                        placeholder="Mã phòng"
                        aria-label="Mã phòng"
                        className="w-full px-3 py-2 rounded-xl bg-[#1F1510] border border-[#8B5A2B]/50 text-[#FBF6EE] text-sm font-mono uppercase focus:outline-none focus:border-[#16A34A]"
                      />
                      <button
                        type="button"
                        onClick={onJoinOnlineRoom}
                        className="py-2 px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm transition-colors whitespace-nowrap shrink-0"
                      >
                        Vào
                      </button>
                    </div>
                  </div>
                  {onlineError && (
                    <p className="text-xs text-[#FCA5A5] font-medium">{onlineError}</p>
                  )}
                </>
              ) : (
                <div className="bg-[#1F1510] border border-[#15803D]/60 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#D6C7B2]">
                      Mã phòng: <strong className="text-base font-mono text-[#FBBF24]">{onlineRoom.code}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={onLeaveOnlineRoom}
                      className="text-xs text-[#FCA5A5] hover:underline"
                    >
                      Rời phòng
                    </button>
                  </div>
                  <div className="space-y-1">
                    {onlineRoom.members.map((m) => (
                      <div
                        key={m.clientId}
                        className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-[#2D1E17]"
                      >
                        <span className="font-semibold text-[#FBF6EE]">
                          P{m.playerSlot} · {m.name}
                        </span>
                        <span className="text-[#B8A68E]">
                          {m.clientId === onlineRoom.hostClientId ? 'Chủ quán' : 'Đồng đội'}
                        </span>
                      </div>
                    ))}
                  </div>
                  {isHost ? (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onStartOnlineRoom}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm transition-colors"
                    >
                      Mở Quán Online ({onlineRoom.members.length} Người)
                    </button>
                  ) : (
                    <p className="text-xs text-center text-[#FBBF24]">
                      Đang chờ chủ quán bấm Mở Quán...
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom single-line flat control hints */}
      <div className="relative z-10 text-xs text-[#D6C7B2] flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>WASD / Click: Di chuyển (P1)</span>
        <span aria-hidden="true">·</span>
        <span>E / Space: Lấy nguyên liệu & Pha chế</span>
        <span aria-hidden="true">·</span>
        <span>Shift: Lướt nhanh</span>
        <span aria-hidden="true">·</span>
        <span>Tab: Mở Điện Thoại Đặt Hàng</span>
        <span aria-hidden="true">·</span>
        <span>Esc: Tạm dừng</span>
      </div>
    </div>
  );
};

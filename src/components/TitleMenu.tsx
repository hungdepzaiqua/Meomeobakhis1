import React from 'react';
import { BookOpen, Play, Users } from 'lucide-react';
import { GENERATED_IMAGE_PATHS, type SlicedGameAssets } from '../game/assetSlicer';
import { AmbientCanvas } from './AmbientCanvas';

interface TitleMenuProps {
  assets: SlicedGameAssets | null;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  playerPortraitIndex: number;
  onSelectPortrait: (index: number) => void;
  playerCount: 8 | 10;
  onSelectPlayerCount: (count: 8 | 10) => void;
  onStartGame: () => void;
  onOpenGallery: () => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  assets,
  playerName,
  onPlayerNameChange,
  playerPortraitIndex,
  onSelectPortrait,
  playerCount,
  onSelectPlayerCount,
  onStartGame,
  onOpenGallery,
}) => {
  const portraits = assets?.portraits ?? [];

  return (
    <main className="relative flex h-full w-full overflow-hidden bg-[#0b0e14]">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={GENERATED_IMAGE_PATHS.menuBackdrop}
        alt="Ngôi làng Ma Sói dưới ánh trăng máu"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
      />

      {/* Left-third negative-space contrast scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#090c12] via-[#090c12]/88 to-[#090c12]/25"
      />

      {/* Ambient Firefly & Mist Canvas */}
      <div className="pointer-events-none absolute inset-0">
        <AmbientCanvas mode="title" />
      </div>

      {/* Main Content Layout: Left Negative Space Anchor */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-6 sm:px-10 lg:px-14 lg:py-8">
        <div className="my-auto max-w-xl">
          {/* Custom Inline SVG Emblem & Title Lockup */}
          <div className="flex items-center gap-3.5">
            <svg
              viewBox="0 0 64 64"
              className="h-14 w-14 shrink-0 text-[#d8a657]"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r="29"
                fill="#141824"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M36 13a17 17 0 1 0 15 24.5A14 14 0 1 1 36 13Z"
                fill="#c93138"
              />
              <path
                d="M25 46l4-12-5-5 5-3 3-6 4 6 5 3-5 5 3 12-7-4-7 4Z"
                fill="#f4ede0"
              />
            </svg>
            <div>
              <h1 className="font-display text-4xl font-bold tracking-wide text-[#f4ede0] sm:text-5xl">
                Đêm Trăng Máu
              </h1>
              <p className="mt-1 text-sm font-medium text-[#d8a657]">
                Ma Sói 2D · Trí Tuệ Nhân Tạo Đấu Trí Như Người Thật
              </p>
            </div>
          </div>

          {/* Setup Card */}
          <div className="gothic-panel mt-6 rounded-2xl p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="player-name-input"
                  className="block text-xs font-semibold text-[#c5cedf]"
                >
                  Tên nhân vật của bạn
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={playerName}
                  onChange={(e) => onPlayerNameChange(e.target.value)}
                  placeholder="Nhập tên của bạn..."
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#0b0e14] px-3.5 py-2.5 text-sm font-medium text-[#f4ede0] placeholder:text-[#6e788d] focus:border-[#d8a657] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#c5cedf]">
                  Số người chơi trong bàn
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectPlayerCount(8)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${
                      playerCount === 8
                        ? 'border-[#d8a657] bg-[#d8a657]/18 text-[#f7e7c4]'
                        : 'border-white/10 bg-[#0b0e14] text-[#98a3b8] hover:text-white'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span>8 Người</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPlayerCount(10)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${
                      playerCount === 10
                        ? 'border-[#d8a657] bg-[#d8a657]/18 text-[#f7e7c4]'
                        : 'border-white/10 bg-[#0b0e14] text-[#98a3b8] hover:text-white'
                    }`}
                  >
                    <Users className="h-4 w-4" />
                    <span>10 Người</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Portrait Picker */}
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#c5cedf]">
                  Chọn chân dung đại diện
                </span>
                <span className="text-xs text-[#98a3b8] tabular-nums">
                  {portraits.length > 0 ? `${playerPortraitIndex + 1} / ${portraits.length}` : 'Đang cắt ảnh...'}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {(portraits.length > 0 ? portraits : Array.from({ length: 12 }, () => '')).map(
                  (url, idx) => {
                    const selected = idx === playerPortraitIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onSelectPortrait(idx)}
                        aria-label={`Chọn chân dung số ${idx + 1}`}
                        aria-pressed={selected}
                        className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-transform ${
                          selected
                            ? 'scale-105 border-[#d8a657] shadow-[0_0_0_2px_rgba(216,166,87,0.35)]'
                            : 'border-white/10 opacity-75 hover:opacity-100'
                        }`}
                      >
                        {url ? (
                          <img
                            src={url}
                            alt={`Chân dung ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#181e2c] text-xs font-bold text-[#98a3b8]">
                            {idx + 1}
                          </div>
                        )}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {/* Primary Actions (<= 3 menu actions) */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onStartGame}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#c93138] px-6 py-3 text-base font-bold text-white shadow-lg transition-colors hover:bg-[#dc3c43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ede0] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Bắt Đầu Ván Chơi</span>
              </button>
              <button
                type="button"
                onClick={onOpenGallery}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-[#f4ede0] transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 text-[#d8a657]" />
                <span>Bộ Bài &amp; Luật</span>
              </button>
            </div>
          </div>
        </div>

        {/* Single flat bottom control hint */}
        <p className="text-xs text-[#9aa5ba]">
          Enter Bắt đầu · P Tạm dừng · C Bộ bài · M Âm thanh
        </p>
      </div>
    </main>
  );
};

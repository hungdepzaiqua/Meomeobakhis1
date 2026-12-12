import React from 'react';
import { Eye, Heart, Shield, Skull, Swords, Volume2, VolumeX, BookOpen, Pause } from 'lucide-react';
import { GENERATED_IMAGE_PATHS, type SlicedGameAssets } from '../game/assetSlicer';
import { ROLE_DEFINITIONS } from '../game/werewolfEngine';
import type { GamePhase, Player, RoleId } from '../game/werewolfTypes';
import { AmbientCanvas, type AmbientMode } from './AmbientCanvas';
import { RoleCardView } from './RoleCardView';

interface TableBoardProps {
  assets: SlicedGameAssets | null;
  players: Player[];
  humanPlayer: Player;
  day: number;
  phase: GamePhase;
  paused: boolean;
  muted: boolean;
  cardFaceDown: boolean;
  onToggleCardFlip: () => void;
  onToggleMute: () => void;
  onOpenGallery: () => void;
  onOpenPause: () => void;
  // Interactive targeting
  canSelectTarget: boolean;
  isTargetEligible: (p: Player) => boolean;
  selectedTargetId: string | null;
  onSelectTarget: (playerId: string) => void;
  activeSpeakerId: string | null;
  voteCounts: Record<string, number>;
  seerChecks: Array<{ targetId: string; isWerewolf: boolean }>;
  // Center action controls
  actionTitle: string;
  actionSubtitle: string;
  aiBusy: boolean;
  // Witch specific UI at night
  witchBittenPlayer: Player | null;
  witchSaveAvailable: boolean;
  witchPoisonAvailable: boolean;
  witchSaveSelected: boolean;
  onToggleWitchSave: () => void;
  onConfirmNightAction: () => void;
  onSkipVote: () => void;
  onProceedMorning: () => void;
  onConfirmHunterShot: () => void;
  humanHasVoted: boolean;
}

export const TableBoard: React.FC<TableBoardProps> = ({
  assets,
  players,
  humanPlayer,
  day,
  phase,
  paused,
  muted,
  cardFaceDown,
  onToggleCardFlip,
  onToggleMute,
  onOpenGallery,
  onOpenPause,
  canSelectTarget,
  isTargetEligible,
  selectedTargetId,
  onSelectTarget,
  activeSpeakerId,
  voteCounts,
  seerChecks,
  actionTitle,
  actionSubtitle,
  aiBusy,
  witchBittenPlayer,
  witchSaveAvailable,
  witchPoisonAvailable,
  witchSaveSelected,
  onToggleWitchSave,
  onConfirmNightAction,
  onSkipVote,
  onProceedMorning,
  onConfirmHunterShot,
  humanHasVoted,
}) => {
  const ambientMode: AmbientMode =
    phase === 'NIGHT'
      ? 'night'
      : phase === 'DAY_VOTE'
        ? 'vote'
        : 'day';

  const phaseBanner =
    phase === 'NIGHT'
      ? assets?.nightMoonBanner
      : phase === 'DAY_VOTE'
        ? assets?.voteScalesBanner
        : assets?.dayDawnBanner;

  const seerCheckMap = new Map(seerChecks.map((c) => [c.targetId, c.isWerewolf]));
  const humanIsWolf = humanPlayer.role === 'WEREWOLF';

  const renderSeatCard = (p: Player, isCircular: boolean) => {
    const eligible = canSelectTarget && isTargetEligible(p);
    const isSelected = selectedTargetId === p.id;
    const isSpeaking = activeSpeakerId === p.id;
    const votes = voteCounts[p.id] ?? 0;
    const portraitUrl = assets?.portraits[p.portraitIndex];
    const seerResult = humanPlayer.role === 'SEER' ? seerCheckMap.get(p.id) : undefined;
    const showWolfAlly = humanIsWolf && p.role === 'WEREWOLF' && !p.isHuman;
    const deadRoleDef = !p.alive ? ROLE_DEFINITIONS[p.role] : null;

    const cardInner = (
      <div
        className={`relative flex flex-col items-center rounded-xl border p-1.5 transition-all duration-150 ${
          isCircular ? 'w-24 sm:w-28' : 'w-full'
        } ${
          !p.alive
            ? 'border-white/10 bg-[#0b0e14]/88 opacity-65'
            : isSelected
              ? 'border-[#f59e0b] bg-[#2a1d0f]/95 shadow-[0_0_0_2px_rgba(245,158,11,0.45)]'
              : isSpeaking
                ? 'border-[#d8a657] bg-[#1b2232]/95 shadow-[0_0_16px_rgba(216,166,87,0.35)]'
                : eligible
                  ? 'border-[#c93138]/75 bg-[#151a26]/95 hover:border-[#f06066] hover:-translate-y-0.5'
                  : 'border-white/15 bg-[#121622]/92'
        }`}
      >
        <div className="relative h-14 w-14 overflow-hidden rounded-lg bg-[#0d1018] sm:h-16 sm:w-16">
          {portraitUrl ? (
            <img
              src={portraitUrl}
              alt={`Chân dung ${p.name}`}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover ${!p.alive ? 'grayscale contrast-125' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm font-bold text-[#9ca6b8]">
              {p.name.slice(0, 2).toUpperCase()}
            </div>
          )}

          {!p.alive && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55">
              <Skull className="h-6 w-6 text-[#dc3b42]" />
            </div>
          )}

          {votes > 0 && p.alive && (
            <span
              className="absolute right-1 top-1 rounded bg-[#c93138] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums"
              title={`${votes} phiếu`}
            >
              {votes}
            </span>
          )}
        </div>

        <div className="mt-1 w-full text-center">
          <p className="truncate text-xs font-bold text-[#f4ede0]">
            {p.name}
            {p.isHuman ? ' (Bạn)' : ''}
          </p>

          {!p.alive && deadRoleDef ? (
            <p
              className="truncate text-[10px] font-semibold"
              style={{ color: deadRoleDef.accentHex }}
            >
              {deadRoleDef.nameVi}
            </p>
          ) : showWolfAlly ? (
            <p className="truncate text-[10px] font-semibold text-[#ec5960]">
              Đồng bọn Sói
            </p>
          ) : seerResult !== undefined ? (
            <p
              className={`truncate text-[10px] font-semibold ${
                seerResult ? 'text-[#ec5960]' : 'text-[#4ade80]'
              }`}
            >
              {seerResult ? 'Soi: Ma Sói' : 'Soi: Phe Dân'}
            </p>
          ) : p.claimedRole ? (
            <p className="truncate text-[10px] font-medium text-[#d8a657]">
              Nhận: {ROLE_DEFINITIONS[p.claimedRole as RoleId].nameVi}
            </p>
          ) : (
            <p className="truncate text-[10px] text-[#96a1b5]">
              {p.isHuman ? 'Người chơi' : p.archetype.split(' ')[0]}
            </p>
          )}
        </div>
      </div>
    );

    if (eligible) {
      return (
        <button
          type="button"
          onClick={() => onSelectTarget(p.id)}
          aria-label={`Chọn ${p.name}`}
          aria-pressed={isSelected}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8a657]"
        >
          {cardInner}
        </button>
      );
    }

    return cardInner;
  };

  return (
    <section
      aria-label="Bàn chơi Ma Sói 2D"
      className="relative flex h-full w-full flex-col overflow-hidden bg-[#0a0d13]"
    >
      {/* 2D Village Campfire Board Artwork */}
      <img
        src={GENERATED_IMAGE_PATHS.ingameBoard}
        alt="Quảng trường làng đêm Ma Sói"
        referrerPolicy="no-referrer"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          phase === 'NIGHT' ? 'brightness-75 saturate-75' : 'brightness-100 saturate-110'
        }`}
      />

      {/* Phase Mood Tint */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${
          phase === 'NIGHT'
            ? 'bg-[#080d1d]/62'
            : phase === 'DAY_VOTE'
              ? 'bg-[#1c100c]/42'
              : 'bg-[#1a150e]/28'
        }`}
      />

      {/* Decoupled Canvas2D Particles & Fire Glow */}
      <div className="pointer-events-none absolute inset-0">
        <AmbientCanvas mode={ambientMode} paused={paused} />
      </div>

      {/* Top HUD Bar inside Board */}
      <div className="relative z-20 flex items-center justify-between px-4 py-3">
        <div className="gothic-panel flex items-center gap-3 rounded-xl px-3.5 py-2">
          <span className="font-display text-lg font-bold text-[#f4ede0] tabular-nums">
            Ngày {day}
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span className="text-xs font-semibold text-[#d8a657]">
            {phase === 'NIGHT'
              ? 'Màn Đêm Buông Xuống'
              : phase === 'MORNING_REPORT'
                ? 'Bình Minh Ló Dạng'
                : phase === 'DAY_DISCUSS'
                  ? 'Thảo Luận Tìm Sói'
                  : phase === 'DAY_VOTE'
                    ? 'Bỏ Phiếu Treo Cổ'
                    : phase === 'HUNTER_SHOT'
                      ? 'Phát Bắn Cuối Cùng'
                      : 'Kết Thúc Ván'}
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span className="font-mono text-xs text-[#b5bfd1] tabular-nums">
            Sống {players.filter((p) => p.alive).length}/{players.length}
          </span>
        </div>

        {/* Compact Top-Right Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGallery();
            }}
            aria-label="Xem bộ bài [C]"
            title="Bộ bài & Luật [C]"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0f131c]/90 text-[#f4ede0] transition-colors hover:border-[#d8a657]/60 hover:bg-[#19202e]"
          >
            <BookOpen className="h-4 w-4 text-[#d8a657]" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Bật âm thanh [M]' : 'Tắt âm thanh [M]'}
            title="Âm thanh [M]"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0f131c]/90 text-[#f4ede0] transition-colors hover:border-[#d8a657]/60 hover:bg-[#19202e]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#9aa5ba]" /> : <Volume2 className="h-4 w-4 text-[#d8a657]" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            aria-label="Tạm dừng [P]"
            title="Tạm dừng [P]"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0f131c]/90 text-[#f4ede0] transition-colors hover:border-[#d8a657]/60 hover:bg-[#19202e]"
          >
            <Pause className="h-4 w-4 text-[#f4ede0]" />
          </button>
        </div>
      </div>

      {/* Desktop Circular 2D Table Arena */}
      <div className="relative z-10 hidden flex-1 md:block">
        {players.map((p, idx) => {
          // Place human player (idx === 0) at bottom center (PI / 2)
          const angle = Math.PI / 2 + (idx / players.length) * Math.PI * 2;
          const xPct = 50 + Math.cos(angle) * 38;
          const yPct = 49 + Math.sin(angle) * 36;
          return (
            <div
              key={p.id}
              style={{
                left: `${xPct}%`,
                top: `${yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute z-20"
            >
              {renderSeatCard(p, true)}
            </div>
          );
        })}

        {/* Center Campfire Action Hub */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="gothic-panel pointer-events-auto flex w-72 flex-col items-center rounded-2xl p-3.5 text-center shadow-2xl">
            {phaseBanner && (
              <div className="h-20 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0b0e14]">
                <img
                  src={phaseBanner}
                  alt={actionTitle}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <h2 className="mt-2.5 font-display text-xl font-bold text-[#f4ede0]">
              {actionTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#b7c0d1]">
              {actionSubtitle}
            </p>

            {/* Night Controls */}
            {phase === 'NIGHT' && (
              <div className="mt-3 flex w-full flex-col gap-2">
                {humanPlayer.alive && humanPlayer.role === 'WITCH' && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-[#0b0e14]/80 p-2 text-xs">
                    <p className="text-[#c5cedf]">
                      {witchBittenPlayer
                        ? `Đêm nay ${witchBittenPlayer.name} bị Ma Sói cắn.`
                        : 'Đang theo dõi đêm nay...'}
                    </p>
                    {witchBittenPlayer && witchSaveAvailable && (
                      <button
                        type="button"
                        onClick={onToggleWitchSave}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                          witchSaveSelected
                            ? 'border-[#2fc486] bg-[#2fc486]/20 text-[#72f0b8]'
                            : 'border-white/15 bg-white/5 text-[#e4ebf5] hover:bg-white/10'
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5" />
                        <span>{witchSaveSelected ? 'Đã chọn Cứu' : `Dùng Thuốc Cứu ${witchBittenPlayer.name}`}</span>
                      </button>
                    )}
                    {!witchPoisonAvailable && (
                      <span className="text-[11px] text-[#8d98ad]">Thuốc Độc đã hết</span>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={onConfirmNightAction}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#c93138] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#dc3c43] disabled:opacity-50"
                >
                  {humanPlayer.role === 'GUARD' && <Shield className="h-3.5 w-3.5" />}
                  {humanPlayer.role === 'SEER' && <Eye className="h-3.5 w-3.5" />}
                  {humanPlayer.role === 'WEREWOLF' && <Swords className="h-3.5 w-3.5" />}
                  <span>
                    {aiBusy
                      ? 'Đang xử lý màn đêm...'
                      : !humanPlayer.alive || humanPlayer.role === 'VILLAGER' || humanPlayer.role === 'HUNTER'
                        ? 'Ngủ qua đêm'
                        : selectedTargetId
                          ? 'Xác nhận hành động đêm'
                          : 'Bỏ qua / Xong đêm nay'}
                  </span>
                </button>
              </div>
            )}

            {/* Morning Report Continue */}
            {phase === 'MORNING_REPORT' && (
              <button
                type="button"
                disabled={aiBusy}
                onClick={onProceedMorning}
                className="mt-3 w-full rounded-xl bg-[#d8a657] px-4 py-2 text-xs font-bold text-[#14110b] transition-colors hover:bg-[#e5b668] disabled:opacity-50"
              >
                {aiBusy ? 'Đang tập hợp làng...' : 'Bắt đầu Thảo luận'}
              </button>
            )}

            {/* Day Vote Controls */}
            {phase === 'DAY_VOTE' && humanPlayer.alive && !humanHasVoted && (
              <div className="mt-3 flex w-full gap-2">
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={onSkipVote}
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#e6edf7] transition-colors hover:bg-white/10 disabled:opacity-50"
                >
                  Bỏ phiếu trắng
                </button>
              </div>
            )}

            {/* Hunter Shot Confirm */}
            {phase === 'HUNTER_SHOT' && humanPlayer.role === 'HUNTER' && (
              <button
                type="button"
                disabled={!selectedTargetId || aiBusy}
                onClick={onConfirmHunterShot}
                className="mt-3 w-full rounded-xl bg-[#d89b44] px-4 py-2 text-xs font-bold text-[#161008] transition-colors hover:bg-[#e7ac56] disabled:opacity-45"
              >
                {selectedTargetId ? 'Nổ Súng Hạ Mục Tiêu' : 'Chọn 1 người trên bàn'}
              </button>
            )}
          </div>
        </div>

        {/* Bottom-Left Secret Role Card Dock */}
        <div className="absolute bottom-4 left-4 z-30">
          <RoleCardView
            role={humanPlayer.role}
            artUrl={assets?.roleArt[humanPlayer.role]}
            cardBackUrl={assets?.cardBack}
            faceDown={cardFaceDown}
            onClick={onToggleCardFlip}
            compact
            showDescription={false}
          />
        </div>
      </div>

      {/* Mobile Compact 2D Layout */}
      <div className="relative z-10 flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3 md:hidden">
        <div className="gothic-panel flex flex-col items-center rounded-xl p-3 text-center">
          <h2 className="font-display text-lg font-bold text-[#f4ede0]">{actionTitle}</h2>
          <p className="mt-0.5 text-xs text-[#b7c0d1]">{actionSubtitle}</p>

          {phase === 'NIGHT' && (
            <div className="mt-2.5 flex w-full flex-col gap-2">
              {humanPlayer.alive && humanPlayer.role === 'WITCH' && witchBittenPlayer && witchSaveAvailable && (
                <button
                  type="button"
                  onClick={onToggleWitchSave}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    witchSaveSelected
                      ? 'border-[#2fc486] bg-[#2fc486]/20 text-[#72f0b8]'
                      : 'border-white/15 bg-white/5 text-[#e4ebf5]'
                  }`}
                >
                  {witchSaveSelected ? 'Đã chọn Cứu' : `Cứu ${witchBittenPlayer.name}`}
                </button>
              )}
              <button
                type="button"
                disabled={aiBusy}
                onClick={onConfirmNightAction}
                className="w-full rounded-lg bg-[#c93138] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {aiBusy ? 'Đang xử lý...' : 'Xác nhận Ban Đêm'}
              </button>
            </div>
          )}

          {phase === 'MORNING_REPORT' && (
            <button
              type="button"
              disabled={aiBusy}
              onClick={onProceedMorning}
              className="mt-2.5 w-full rounded-lg bg-[#d8a657] px-4 py-2 text-xs font-bold text-[#14110b]"
            >
              Bắt đầu Thảo luận
            </button>
          )}

          {phase === 'DAY_VOTE' && humanPlayer.alive && !humanHasVoted && (
            <button
              type="button"
              disabled={aiBusy}
              onClick={onSkipVote}
              className="mt-2.5 w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white"
            >
              Bỏ phiếu trắng
            </button>
          )}

          {phase === 'HUNTER_SHOT' && humanPlayer.role === 'HUNTER' && (
            <button
              type="button"
              disabled={!selectedTargetId || aiBusy}
              onClick={onConfirmHunterShot}
              className="mt-2.5 w-full rounded-lg bg-[#d89b44] px-4 py-2 text-xs font-bold text-[#161008] disabled:opacity-45"
            >
              Nổ Súng Hạ Mục Tiêu
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {players.map((p) => (
            <div key={p.id}>{renderSeatCard(p, false)}</div>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/15 bg-[#121622]/90 px-3 py-2">
          <div className="flex items-center gap-2.5">
            {assets?.roleArt[humanPlayer.role] && (
              <img
                src={cardFaceDown ? assets.cardBack : assets.roleArt[humanPlayer.role]}
                alt="Lá bài của bạn"
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-lg object-cover"
              />
            )}
            <div>
              <p className="text-xs font-bold text-[#f4ede0]">
                {cardFaceDown ? 'Bài đang úp' : ROLE_DEFINITIONS[humanPlayer.role].nameVi}
              </p>
              <p className="text-[11px] text-[#98a3b8]">Nhấn lật bài để kiểm tra</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleCardFlip}
            className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#d8a657]"
          >
            {cardFaceDown ? 'Xem bài' : 'Úp bài'}
          </button>
        </div>
      </div>
    </section>
  );
};

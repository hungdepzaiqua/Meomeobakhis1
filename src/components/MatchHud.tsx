import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  Gamepad2,
  Hand,
  Heart,
  Maximize2,
  MessageSquare,
  Minimize2,
  Music,
  Pause,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTER_PROFILES } from '../game/idvData';
import type { HudSnapshot, PlayerActionType } from '../game/idvWorld';

interface MatchHudProps {
  hud: HudSnapshot;
  muted: boolean;
  bgmEnabled: boolean;
  isRotatedPortrait: boolean;
  landscapeMode: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleLandscape: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onTogglePause: () => void;
  onTriggerAction: (action: PlayerActionType) => void;
  onSendQuickChat: (text: string) => void;
  onJoystickMove: (vx: number, vy: number) => void;
}

const QUICK_CHATS = [
  'Tập trung giải mã!',
  'Cẩn thận Thợ Săn!',
  'Đừng cứu tôi!',
  'Lối thoát đã mở!',
];

export const MatchHud: React.FC<MatchHudProps> = ({
  hud,
  muted,
  bgmEnabled,
  isRotatedPortrait,
  landscapeMode,
  isFullscreen,
  onToggleFullscreen,
  onToggleLandscape,
  onToggleMute,
  onToggleBgm,
  onTogglePause,
  onTriggerAction,
  onSendQuickChat,
  onJoystickMove,
}) => {
  const [chatOpen, setChatOpen] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 1024 ||
      window.innerHeight <= 600
    );
  });
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const padRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth <= 1024 || window.innerHeight <= 600 || navigator.maxTouchPoints > 0) {
        setShowTouchPad(true);
      }
    };
    const onTouch = () => setShowTouchPad(true);
    window.addEventListener('resize', onResize);
    window.addEventListener('touchstart', onTouch, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('touchstart', onTouch);
    };
  }, []);

  const updateJoystickFromPoint = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.min(34, rect.width * 0.36);

    const screenDx = clientX - cx;
    const screenDy = clientY - cy;
    // Transform screen delta into rotated 90deg-CW local game coordinates if portrait mobile is rotated
    const dx = isRotatedPortrait ? screenDy : screenDx;
    const dy = isRotatedPortrait ? -screenDx : screenDy;

    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);

    const kx = dist > 2 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 2 ? Math.sin(angle) * clampedDist : 0;
    setKnobOffset({ x: kx, y: ky });

    if (dist < 4) {
      onJoystickMove(0, 0);
    } else {
      const norm = Math.min(1, dist / maxRadius);
      onJoystickMove(Math.cos(angle) * norm, Math.sin(angle) * norm);
    }
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const remain1v1 = Math.max(0, Math.ceil(hud.kiteTargetSec - hud.elapsedSec));
  const mins = Math.floor(remain1v1 / 60);
  const secs = remain1v1 % 60;
  const pct1v1 = Math.min(100, (hud.elapsedSec / hud.kiteTargetSec) * 100);
  const profile = CHARACTER_PROFILES[hud.localCharacter];

  return (
    <div className="absolute inset-0 z-10 pointer-events-none p-2 sm:p-3.5 flex flex-col justify-between touch-none select-none">
      {/* TOP ROW: Perimeter Left & Perimeter Right */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Objective & HP Cluster */}
        <div className="pointer-events-auto bg-[#0d0d16]/88 border border-amber-700/35 rounded-xl px-3 py-2 sm:px-4 sm:py-3 min-w-[168px] sm:min-w-[240px] max-w-[235px] sm:max-w-[300px] shadow-xl">
          {hud.mode === '1v1' ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                <span>1v1 · 240s</span>
                <span className="font-mono text-sm sm:text-base text-slate-100 tabular-nums">
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
              </div>
              <div className="w-full h-1.5 sm:h-2 rounded bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-[width] duration-150"
                  style={{ width: `${pct1v1}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold">
                <span className="text-sky-300 uppercase tracking-wider">1v4 · Máy</span>
                <span className="font-mono text-xs sm:text-sm text-slate-100 tabular-nums">
                  {hud.gatesPowered
                    ? 'MỞ CỔNG!'
                    : `${Math.min(hud.ciphersDone, hud.totalCiphersRequired)} / ${hud.totalCiphersRequired}`}
                </span>
              </div>
            </div>
          )}

          {/* Survivor Roster Mini-Bars */}
          <div className="mt-2 space-y-1">
            {hud.survivors.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                <span className="truncate font-semibold text-slate-200 max-w-[104px] sm:max-w-[130px]">{s.name}</span>
                <div className="flex items-center gap-1">
                  {s.state === 'escaped' ? (
                    <span className="text-[10px] sm:text-[11px] font-bold text-emerald-400">Thoát</span>
                  ) : s.state === 'eliminated' ? (
                    <span className="text-[10px] sm:text-[11px] font-bold text-rose-500">Loại</span>
                  ) : s.state === 'chaired' ? (
                    <span className="text-[10px] sm:text-[11px] font-bold text-amber-400">Ghế</span>
                  ) : (
                    <div className="flex items-center gap-0.5">
                      {[0, 1].map((idx) => (
                        <Heart
                          key={idx}
                          className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${
                            idx < s.health
                              ? 'text-rose-400 fill-rose-500'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Hunter 2.0s Hit Recovery / Stun Indicator */}
          {(hud.hunterRecoveryTimer > 0 || hud.hunterStunTimer > 0) && (
            <div className="mt-1.5 pt-1.5 border-t border-slate-800 flex items-center justify-between text-[10px] sm:text-[11px] font-bold tabular-nums">
              <span className={hud.hunterStunTimer > 0 ? 'text-amber-300' : 'text-rose-300'}>
                {hud.hunterStunTimer > 0 ? 'Thợ Săn Choáng' : 'Hồi Đòn'}
              </span>
              <span className="font-mono text-slate-100">
                {(hud.hunterStunTimer > 0 ? hud.hunterStunTimer : hud.hunterRecoveryTimer).toFixed(1)}s
              </span>
            </div>
          )}

          {hud.localHealingSelf && (
            <div className="mt-1.5 pt-1.5 border-t border-slate-800 space-y-1">
              <div className="flex justify-between text-[10px] sm:text-[11px] text-teal-300 font-semibold tabular-nums">
                <span>Tự Chữa Trị</span>
                <span>{Math.round(hud.localSelfHealProgress * 100)}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
                <div
                  className="h-full bg-teal-400"
                  style={{ width: `${Math.round(hud.localSelfHealProgress * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Compact Controls (Minimap sits directly underneath this toolbar) */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 bg-[#0d0d16]/88 border border-slate-700/70 rounded-xl p-1 sm:p-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              title="Bật/Tắt Cần Điều Khiển"
              className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Gamepad2 className={`w-4 h-4 ${showTouchPad ? 'text-amber-300' : 'text-slate-500'}`} />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Thu Nhỏ Màn Hình' : 'Toàn Màn Hình'}
              className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <Maximize2 className="w-4 h-4 text-amber-300" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleLandscape}
              title="Xoay Màn Hình Ngang/Dọc"
              className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Smartphone className={`w-4 h-4 rotate-90 ${landscapeMode ? 'text-amber-300' : 'text-slate-500'}`} />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title="Bật/Tắt Âm Thanh"
              className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={onToggleBgm}
              title="Nhạc Truy Đuổi"
              className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Music className={`w-4 h-4 ${bgmEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
            </button>
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              title="Tin Nhắn Nhanh"
              className="p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-sky-300" />
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              title="Tạm Dừng [Esc]"
              className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tạm Dừng</span>
            </button>
          </div>

          {chatOpen && (
            <div className="bg-[#0d0d16]/95 border border-slate-700 rounded-xl p-2 flex flex-col gap-1 w-48 shadow-2xl">
              {QUICK_CHATS.map((msg) => (
                <button
                  key={msg}
                  type="button"
                  onClick={() => {
                    onSendQuickChat(msg);
                    setChatOpen(false);
                  }}
                  className="text-left px-2.5 py-1.5 rounded-lg text-xs text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  {msg}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ROW: Virtual Joystick (Bottom-Left) + Prompt (Center) + Action Buttons (Bottom-Right) */}
      <div className="flex items-end justify-between gap-2 sm:gap-4">
        {/* Bottom-Left Touch Virtual Joystick */}
        <div className="flex items-end">
          {showTouchPad && (
            <div
              ref={padRef}
              data-joystick="true"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                joyPointerIdRef.current = e.pointerId;
                updateJoystickFromPoint(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointerIdRef.current === e.pointerId) {
                  e.stopPropagation();
                  updateJoystickFromPoint(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (joyPointerIdRef.current === e.pointerId) {
                  e.stopPropagation();
                  resetJoystick();
                }
              }}
              onPointerCancel={(e) => {
                if (joyPointerIdRef.current === e.pointerId) {
                  resetJoystick();
                }
              }}
              className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#0d0d16]/70 border-2 border-amber-500/45 shadow-2xl flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
              aria-label="Cần điều khiển di chuyển"
            >
              <div className="absolute w-16 h-16 rounded-full border border-slate-600/40 pointer-events-none" />
              <div
                className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-amber-400 to-rose-600 border-2 border-amber-100/80 shadow-lg pointer-events-none"
                style={{
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
              />
            </div>
          )}
        </div>

        {/* Center Contextual Prompt */}
        <div className="mb-1 sm:mb-2">
          {hud.promptText && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTriggerAction('interact');
              }}
              className="pointer-events-auto px-3.5 py-2 rounded-lg bg-[#0d0d16]/92 border border-amber-400/75 text-amber-200 font-bold text-xs sm:text-sm shadow-xl cursor-pointer hover:bg-amber-950/60"
            >
              {hud.promptText}
            </button>
          )}
        </div>

        {/* Bottom-Right Skill & Tactical Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 flex-wrap justify-end">
          {/* Persistent Mobile Interact / Vault / Pallet Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onTriggerAction('interact');
            }}
            className={`px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-xl border flex flex-col items-center min-w-[66px] sm:min-w-[82px] cursor-pointer touch-none ${
              hud.promptText
                ? 'bg-amber-900/90 border-amber-400 text-amber-100'
                : 'bg-[#121320]/88 border-slate-600/70 text-slate-300'
            }`}
          >
            <Hand className="w-4 h-4 text-amber-300" />
            <span className="text-[10px] sm:text-[11px] font-bold mt-1">[E] Đẩy/Nhảy</span>
          </button>

          {hud.localRole === 'hunter' ? (
            <>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTriggerAction('secondary');
                }}
                disabled={hud.localSecondaryCooldown > 0}
                className="px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-xl bg-[#151221]/92 border border-rose-500/60 hover:border-rose-400 disabled:opacity-50 text-rose-100 flex flex-col items-center min-w-[68px] sm:min-w-[84px] cursor-pointer touch-none"
              >
                <Sparkles className="w-4 h-4 text-rose-300" />
                <span className="text-[10px] sm:text-[11px] font-bold mt-1 tabular-nums whitespace-nowrap">
                  {hud.localSecondaryCooldown > 0
                    ? `${hud.localSecondaryCooldown.toFixed(1)}s`
                    : hud.hunterCharacter === 'ripper'
                      ? '[R] Sương Mù'
                      : hud.hunterCharacter === 'wu_chang'
                        ? '[R] Chuông'
                        : '[R] Bướm'}
                </span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTriggerAction('skill');
                }}
                disabled={hud.localSkillCooldown > 0}
                className="px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-[#1a1122]/92 border border-amber-500/70 disabled:opacity-50 text-amber-100 flex flex-col items-center min-w-[76px] sm:min-w-[96px] cursor-pointer touch-none"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="text-[10px] sm:text-[11px] font-bold mt-1 tabular-nums whitespace-nowrap">
                  {hud.localSkillCooldown > 0
                    ? `${hud.localSkillCooldown.toFixed(1)}s`
                    : hud.hunterCharacter === 'ripper'
                      ? '[F] Sương Đao'
                      : hud.hunterCharacter === 'wu_chang'
                        ? `[F] ${hud.wuChangForm === 'white' ? 'Đổi Hắc' : 'Đổi Bạch'}`
                        : '[F] Sát Na'}
                </span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTriggerAction('attack');
                }}
                className="px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-rose-900/90 hover:bg-rose-800 border border-rose-400/70 text-white flex flex-col items-center min-w-[74px] sm:min-w-[92px] cursor-pointer touch-none"
              >
                <Swords className="w-4 h-4" />
                <span className="text-[10px] sm:text-[11px] font-bold mt-1">Chém</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTriggerAction('stare');
                }}
                className={`px-2.5 py-2 sm:px-3 sm:py-2.5 rounded-xl border flex flex-col items-center min-w-[68px] sm:min-w-[88px] cursor-pointer touch-none ${
                  hud.localStareActive
                    ? 'bg-amber-900/90 border-amber-400 text-amber-100'
                    : 'bg-[#121320]/90 border-slate-600/80 text-slate-200 hover:border-amber-400'
                }`}
              >
                <Eye className="w-4 h-4 text-amber-300" />
                <span className="text-[10px] sm:text-[11px] font-bold mt-1 whitespace-nowrap">[Q] Nhìn Mặt</span>
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTriggerAction('skill');
                }}
                disabled={hud.localSkillCharges === 0 && !hud.localPerfumeActive}
                className={`px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border disabled:opacity-45 flex flex-col items-center min-w-[84px] sm:min-w-[116px] cursor-pointer touch-none ${
                  hud.localOwlActive
                    ? 'bg-sky-900/90 border-sky-300 text-sky-100'
                    : 'bg-[#181228]/92 border-purple-400/70 text-purple-100'
                }`}
              >
                <Sparkles className="w-4 h-4 text-purple-300" />
                <span className="text-[10px] sm:text-[11px] font-bold mt-1 tabular-nums whitespace-nowrap">
                  {hud.localPerfumeActive
                    ? '[F] Quay Lại!'
                    : hud.localOwlActive
                      ? 'Cú Đang Bảo Vệ!'
                      : (() => {
                          const shortSkill =
                            hud.localCharacter === 'perfumer'
                              ? 'Nước Hoa'
                              : hud.localCharacter === 'doctor'
                                ? 'Ống Tiêm'
                                : hud.localCharacter === 'mercenary'
                                  ? 'Lướt Đệm'
                                  : hud.localCharacter === 'seer'
                                    ? 'Cú Khiên'
                                    : hud.localCharacter === 'prospector'
                                      ? 'Nam Châm'
                                      : profile.skillName;
                          return hud.localSkillCharges > 0
                            ? `[F] ${shortSkill} (${hud.localSkillCharges})`
                            : `[F] ${shortSkill}`;
                        })()}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

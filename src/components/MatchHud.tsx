import React, { useState } from 'react';
import {
  Eye,
  Heart,
  MessageSquare,
  Music,
  Pause,
  ShieldAlert,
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
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onTogglePause: () => void;
  onTriggerAction: (action: PlayerActionType) => void;
  onSendQuickChat: (text: string) => void;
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
  onToggleMute,
  onToggleBgm,
  onTogglePause,
  onTriggerAction,
  onSendQuickChat,
}) => {
  const [chatOpen, setChatOpen] = useState(false);

  const remain1v1 = Math.max(0, Math.ceil(hud.kiteTargetSec - hud.elapsedSec));
  const mins = Math.floor(remain1v1 / 60);
  const secs = remain1v1 % 60;
  const pct1v1 = Math.min(100, (hud.elapsedSec / hud.kiteTargetSec) * 100);
  const profile = CHARACTER_PROFILES[hud.localCharacter];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none p-4 flex flex-col justify-between">
      {/* TOP ROW: Perimeter Left & Perimeter Right */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Objective & HP Cluster */}
        <div className="pointer-events-auto bg-[#0d0d16]/88 border border-amber-700/35 rounded-xl px-4 py-3 min-w-[240px] max-w-[300px] shadow-xl">
          {hud.mode === '1v1' ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                <span>1v1 · Sinh Tồn 240s</span>
                <span className="font-mono text-base text-slate-100 tabular-nums">
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
              </div>
              <div className="w-full h-2 rounded bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-[width] duration-150"
                  style={{ width: `${pct1v1}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-sky-300 uppercase tracking-wider">1v4 · Máy Mật Mã</span>
                <span className="font-mono text-sm text-slate-100 tabular-nums">
                  {hud.gatesPowered
                    ? 'CỔNG ĐÃ CÓ ĐIỆN!'
                    : `${Math.min(hud.ciphersDone, hud.totalCiphersRequired)} / ${hud.totalCiphersRequired}`}
                </span>
              </div>
            </div>
          )}

          {/* Survivor Roster Mini-Bars */}
          <div className="mt-2.5 space-y-1.5">
            {hud.survivors.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-slate-200 max-w-[130px]">{s.name}</span>
                <div className="flex items-center gap-1.5">
                  {s.state === 'escaped' ? (
                    <span className="text-[11px] font-bold text-emerald-400">Đã Thoát</span>
                  ) : s.state === 'eliminated' ? (
                    <span className="text-[11px] font-bold text-rose-500">Bị Loại</span>
                  ) : s.state === 'chaired' ? (
                    <span className="text-[11px] font-bold text-amber-400">Trên Ghế</span>
                  ) : (
                    <div className="flex items-center gap-0.5">
                      {[0, 1].map((idx) => (
                        <Heart
                          key={idx}
                          className={`w-3.5 h-3.5 ${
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

          {/* Geisha 2.0s Hit Recovery / Stun Indicator */}
          {(hud.hunterRecoveryTimer > 0 || hud.hunterStunTimer > 0) && (
            <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] font-bold tabular-nums">
              <span className={hud.hunterStunTimer > 0 ? 'text-amber-300' : 'text-rose-300'}>
                {hud.hunterStunTimer > 0 ? 'Geisha Bị Choáng' : 'Geisha Lau Quạt (Hồi Đòn)'}
              </span>
              <span className="font-mono text-slate-100">
                {(hud.hunterStunTimer > 0 ? hud.hunterStunTimer : hud.hunterRecoveryTimer).toFixed(1)}s
              </span>
            </div>
          )}

          {hud.localHealingSelf && (
            <div className="mt-2 pt-2 border-t border-slate-800 space-y-1">
              <div className="flex justify-between text-[11px] text-teal-300 font-semibold tabular-nums">
                <span>Đang Tự Chữa Trị</span>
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

        {/* Top-Right Compact Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 bg-[#0d0d16]/88 border border-slate-700/70 rounded-xl p-1.5 shadow-xl">
            <button
              type="button"
              onClick={onToggleMute}
              title="Bật/Tắt Âm Thanh"
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={onToggleBgm}
              title="Nhạc Truy Đuổi"
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <Music className={`w-4 h-4 ${bgmEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
            </button>
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              title="Tin Nhắn Nhanh"
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-200 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-sky-300" />
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              title="Tạm Dừng [Esc]"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Tạm Dừng</span>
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

      {/* BOTTOM ROW: Center Prompt + Right Action Controls */}
      <div className="flex items-end justify-between gap-4">
        {/* Left bottom space reserved cleanly for Canvas Minimap (184x128) */}
        <div className="w-[200px]" />

        {/* Center Contextual Prompt */}
        <div className="mb-2">
          {hud.promptText && (
            <button
              type="button"
              onClick={() => onTriggerAction('interact')}
              className="pointer-events-auto px-4 py-2 rounded-lg bg-[#0d0d16]/92 border border-amber-400/70 text-amber-200 font-bold text-sm shadow-xl cursor-pointer hover:bg-amber-950/60"
            >
              {hud.promptText}
            </button>
          )}
        </div>

        {/* Bottom-Right Skill & Tactical Buttons */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          {hud.localRole === 'hunter' ? (
            <>
              <button
                type="button"
                onClick={() => onTriggerAction('secondary')}
                className="px-3 py-2.5 rounded-xl bg-[#151221]/92 border border-rose-500/60 hover:border-rose-400 text-rose-100 flex flex-col items-center min-w-[78px] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-rose-300" />
                <span className="text-[11px] font-bold mt-1">[R] Bướm</span>
              </button>
              <button
                type="button"
                onClick={() => onTriggerAction('skill')}
                disabled={hud.localSkillCooldown > 0}
                className="px-3.5 py-2.5 rounded-xl bg-[#1a1122]/92 border border-amber-500/70 disabled:opacity-50 text-amber-100 flex flex-col items-center min-w-[92px] cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="text-[11px] font-bold mt-1 tabular-nums">
                  {hud.localSkillCooldown > 0
                    ? `Sát Na ${hud.localSkillCooldown.toFixed(1)}s`
                    : '[F] Sát Na'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onTriggerAction('attack')}
                className="px-4 py-2.5 rounded-xl bg-rose-900/90 hover:bg-rose-800 border border-rose-400/70 text-white flex flex-col items-center min-w-[92px] cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span className="text-[11px] font-bold mt-1">[Click / J] Chém</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onTriggerAction('stare')}
                className={`px-3 py-2.5 rounded-xl border flex flex-col items-center min-w-[88px] cursor-pointer ${
                  hud.localStareActive
                    ? 'bg-amber-900/90 border-amber-400 text-amber-100'
                    : 'bg-[#121320]/90 border-slate-600/80 text-slate-200 hover:border-amber-400'
                }`}
              >
                <Eye className="w-4 h-4 text-amber-300" />
                <span className="text-[11px] font-bold mt-1">[Q] Nhìn Mặt</span>
              </button>
              <button
                type="button"
                onClick={() => onTriggerAction('skill')}
                disabled={hud.localSkillCharges === 0 && !hud.localPerfumeActive}
                className="px-3.5 py-2.5 rounded-xl bg-[#181228]/92 border border-purple-400/70 disabled:opacity-45 text-purple-100 flex flex-col items-center min-w-[112px] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-purple-300" />
                <span className="text-[11px] font-bold mt-1 tabular-nums">
                  {hud.localPerfumeActive
                    ? '[F] Quay Lại!'
                    : (() => {
                        const shortSkill =
                          hud.localCharacter === 'perfumer'
                            ? 'Nước Hoa'
                            : hud.localCharacter === 'doctor'
                              ? 'Ống Tiêm'
                              : hud.localCharacter === 'mercenary'
                                ? 'Lướt Đệm'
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

import React from 'react';
import { Award, RotateCcw, Shield, Skull } from 'lucide-react';
import { CHARACTER_PROFILES, MAP_CONFIGS } from '../game/idvData';
import type { MatchResultSummary, RoleType } from '../game/idvTypes';

interface MatchResultModalProps {
  result: MatchResultSummary;
  localRole: RoleType;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export const MatchResultModal: React.FC<MatchResultModalProps> = ({
  result,
  localRole,
  onPlayAgain,
  onReturnTitle,
}) => {
  const localWon = result.winner === localRole;
  const mapName = MAP_CONFIGS[result.mapId]?.name ?? 'Nhà Thờ Đỏ';

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#07070d]/85 overflow-y-auto">
      <div className="w-full max-w-2xl bg-[#13121f] border border-amber-600/45 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            {localWon ? (
              <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-500/50">
                <Award className="w-7 h-7 text-amber-400" />
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50">
                <Skull className="w-7 h-7 text-rose-400" />
              </div>
            )}
            <div>
              <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
                {result.mode === '1v1' ? 'Kết Quả Đấu Đơn 1v1' : 'Kết Quả Sinh Tồn 1v4'} · {mapName}
              </p>
              <h2
                className={`font-display text-2xl md:text-3xl font-extrabold ${
                  localWon ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                {localWon ? 'CHIẾN THẮNG TRANG VIÊN!' : 'THẤT BẠI TRONG ĐÊM'}
              </h2>
            </div>
          </div>

          <div className="text-right font-mono text-sm text-slate-300 tabular-nums">
            <div className="text-[11px] uppercase text-slate-400">Thời Gian</div>
            <div className="text-lg font-bold text-slate-100">{Math.round(result.durationSec)}s</div>
          </div>
        </div>

        <p className="text-sm text-slate-200 bg-[#0d0d17] border border-slate-800 rounded-xl px-4 py-3">
          {result.reason}
        </p>

        {/* Per-player Scorecard */}
        <div className="space-y-2 max-h-60 overflow-y-auto manor-scroll">
          {result.actors.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#191828] border border-slate-800 text-xs"
            >
              <div className="flex items-center gap-2.5">
                {a.role === 'hunter' ? (
                  <Skull className="w-4 h-4 text-rose-400" />
                ) : (
                  <Shield className="w-4 h-4 text-sky-400" />
                )}
                <div>
                  <div className="font-bold text-slate-100">{a.name}</div>
                  <div className="text-[11px] text-slate-400">{CHARACTER_PROFILES[a.characterId].name}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 font-mono tabular-nums text-slate-300">
                {a.role === 'hunter' ? (
                  <span>Chém trúng: {a.hitsLanded}</span>
                ) : (
                  <>
                    <span>Kite: {Math.round(a.kiteSeconds)}s</span>
                    <span>Choáng Ván: {a.palletStuns}</span>
                    <span>Nhảy: {a.vaultCount}</span>
                    {result.mode === '1v4' && <span>Giải mã: {a.ciphersDecoded}</span>}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onReturnTitle}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold cursor-pointer"
          >
            Về Sảnh Trang Viên
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-700 to-amber-600 hover:from-rose-600 hover:to-amber-500 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi Lại Ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
};

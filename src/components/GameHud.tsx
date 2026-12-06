import React, { useState } from 'react';
import { Phone, Pause, Volume2, VolumeX, MessageCircle, Music, BookOpen } from 'lucide-react';
import { INGREDIENT_LABELS, WEATHER_FORECASTS } from '../game/cafeData';
import { getUnlockedDrinks } from '../game/cafeLogic';
import type { UpgradeId } from '../game/cafeTypes';
import type { HudSnapshot } from '../game/cafeWorld';

interface GameHudProps {
  shopName: string;
  hud: HudSnapshot;
  upgrades: UpgradeId[];
  muted: boolean;
  bgmEnabled: boolean;
  onOpenPhone: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onPause: () => void;
  onSendEmote: (text: string) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  shopName,
  hud,
  upgrades,
  muted,
  bgmEnabled,
  onOpenPhone,
  onToggleMute,
  onToggleBgm,
  onPause,
  onSendEmote,
}) => {
  const [showRecipes, setShowRecipes] = useState(false);
  const weatherLabel = WEATHER_FORECASTS[hud.weather].label;
  const hasLowStock = hud.lowStockKeys.length > 0;
  const unlockedDrinks = getUnlockedDrinks(upgrades);
  const comboProgressPct = Math.min(100, (hud.combo / 4) * 100);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Cafe Stats Plaque */}
        <div className="pointer-events-auto bg-[#2D1E17]/92 border border-[#8B5A2B]/60 rounded-xl px-4 py-2 shadow-lg flex items-center gap-4">
          <div>
            <div
              className="text-sm font-bold text-[#FEF3C7] leading-tight max-w-[180px] truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {shopName}
            </div>
            <div className="text-[11px] text-[#D6C7B2]">
              Ngày {hud.day} · {weatherLabel}
            </div>
          </div>

          <div className="h-7 w-px bg-[#8B5A2B]/40" />

          <div className="flex items-center gap-4 font-mono tabular-nums">
            <div>
              <div className="text-[10px] text-[#D6C7B2]">QUỸ</div>
              <div className="text-base font-bold text-[#FDE047]" data-testid="hud-money">
                {Math.round(hud.money)} xu
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#D6C7B2]">THƯỢNG ĐẾ</div>
              <div className="text-base font-bold text-[#FBF6EE]" data-testid="hud-served">
                {hud.servedCount}/{hud.totalCustomers}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#D6C7B2]">UY TÍN</div>
              <div
                className={`text-base font-bold ${
                  hud.reputation > 45 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                }`}
              >
                {Math.round(hud.reputation)}%
              </div>
            </div>
            {hud.combo > 0 && (
              <div>
                <div className="text-[10px] text-[#FDE68A]">COMBO ×{hud.combo}</div>
                <div className="w-16 h-2 bg-[#4A2C1D] rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full transition-all ${
                      hud.feverActive ? 'bg-[#FACC15]' : 'bg-[#F59E0B]'
                    }`}
                    style={{ width: `${comboProgressPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top-Center Live Status Callout */}
        {(hud.feverActive || hud.viralTimer > 0 || hud.activeEventText) && (
          <div className="bg-[#92400E]/95 border border-[#FBBF24] rounded-xl px-4 py-1.5 shadow-lg text-xs font-bold text-[#FEF3C7] whitespace-nowrap">
            {hud.activeEventText
              ? hud.activeEventText
              : hud.viralTimer > 0
                ? `Viral Boost đang bật (${Math.ceil(hud.viralTimer)}s)`
                : `Combo ×${hud.combo} · Giờ Vàng +30% Tip!`}
          </div>
        )}

        {/* Top-Right: Phone Order Button + Recipe Quick View + Music + Mute + Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPhone();
            }}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-bold text-xs shadow-lg transition-colors whitespace-nowrap ${
              hasLowStock
                ? 'bg-[#B91C1C] hover:bg-[#991B1B] border-[#FCA5A5] text-white'
                : 'bg-[#15803D] hover:bg-[#166534] border-[#86EFAC]/50 text-white'
            }`}
          >
            <Phone className="w-4 h-4 shrink-0" />
            <span>
              {hasLowStock ? 'Sắp hết hàng! Điện thoại [Tab]' : 'Điện Thoại [Tab]'}
            </span>
          </button>

          <button
            type="button"
            aria-label="Công thức pha chế"
            title="Xem nhanh công thức"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setShowRecipes((prev) => !prev);
            }}
            className={`p-2.5 rounded-xl border shadow-lg transition-colors ${
              showRecipes
                ? 'bg-[#D97706] border-[#FDE047] text-white'
                : 'bg-[#2D1E17]/92 hover:bg-[#4A2C1D] border-[#8B5A2B]/60 text-[#FBF6EE]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={bgmEnabled && !muted ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            title={bgmEnabled && !muted ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleBgm();
            }}
            className={`p-2.5 rounded-xl border shadow-lg transition-colors ${
              bgmEnabled && !muted
                ? 'bg-[#2D1E17]/92 hover:bg-[#4A2C1D] border-[#FBBF24]/60 text-[#FDE047]'
                : 'bg-[#2D1E17]/92 hover:bg-[#4A2C1D] border-[#8B5A2B]/60 text-[#A8A29E]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="p-2.5 rounded-xl bg-[#2D1E17]/92 hover:bg-[#4A2C1D] border border-[#8B5A2B]/60 text-[#FBF6EE] shadow-lg transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            aria-label="Tạm dừng"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="p-2.5 rounded-xl bg-[#2D1E17]/92 hover:bg-[#4A2C1D] border border-[#8B5A2B]/60 text-[#FBF6EE] shadow-lg transition-colors"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Compact Co-op Emotes, Quick Recipe Strip & Guide */}
      <div className="space-y-2">
        {showRecipes && (
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 bg-[#2D1E17]/95 border border-[#FBBF24]/50 rounded-xl px-3 py-2 text-[11px] text-[#FEF3C7] shadow-lg">
            {unlockedDrinks.map((d) => (
              <div key={d.id} className="px-2 py-1 rounded-lg bg-[#4A2C1D]">
                <strong className="text-[#FDE047]">{d.shortName}:</strong>{' '}
                {d.ingredients.map((ing) => INGREDIENT_LABELS[ing].short).join(' + ')}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end justify-between gap-3">
          <div className="pointer-events-auto flex items-center gap-1.5 bg-[#2D1E17]/88 border border-[#8B5A2B]/50 rounded-xl px-2.5 py-1.5">
            <MessageCircle className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
            {['Cà phê đây!', 'Thiếu sữa!', 'Cố lên!'].map((txt) => (
              <button
                key={txt}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSendEmote(txt);
                }}
                className="px-2 py-1 rounded-lg bg-[#4A2C1D] hover:bg-[#6D3B21] text-[11px] font-semibold text-[#FEF3C7] transition-colors whitespace-nowrap"
              >
                {txt}
              </button>
            ))}
          </div>

          <div className="hidden md:block text-[11px] text-[#EFE3D0] bg-[#2D1E17]/85 px-3 py-1.5 rounded-lg border border-[#8B5A2B]/35">
            Bỏ nguyên liệu vào Phin → Nhấn [E] Khuấy nhanh → Chụp lấy ly khi vòng vàng sáng để pha Ly Thượng Hạng ★!
          </div>
        </div>
      </div>
    </div>
  );
};

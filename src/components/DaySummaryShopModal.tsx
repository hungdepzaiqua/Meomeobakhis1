import React, { useState } from 'react';
import { Award, ShoppingBag, Sparkles, ArrowRight, Phone, Check, RotateCcw, Star } from 'lucide-react';
import { DECORATION_CATALOG, UPGRADE_CATALOG } from '../game/cafeData';
import type {
  CafePersistentState,
  DaySummaryData,
  DecorationId,
  UpgradeId,
} from '../game/cafeTypes';

interface DaySummaryShopModalProps {
  isGameOver: boolean;
  summary: DaySummaryData;
  persistent: CafePersistentState;
  onBuyDecoration: (id: DecorationId) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onOpenPhone: () => void;
  onNextDay: () => void;
  onRetryDay: () => void;
}

export const DaySummaryShopModal: React.FC<DaySummaryShopModalProps> = ({
  isGameOver,
  summary,
  persistent,
  onBuyDecoration,
  onBuyUpgrade,
  onOpenPhone,
  onNextDay,
  onRetryDay,
}) => {
  const [activeView, setActiveView] = useState<'ledger' | 'shop'>('ledger');
  const [shopTab, setShopTab] = useState<'decorations' | 'upgrades'>('decorations');

  const grossEarned = summary.totalRevenue + summary.totalTips + summary.totalViralBonus;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-6 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label="Tổng kết ngày và nâng cấp quán"
    >
      <div className="w-full max-w-[780px] max-h-[90vh] bg-[#FBF6EE] text-[#2D1E17] border-2 border-[#8B5A2B] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-[#3B2316] text-[#FBF6EE] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2
                className="text-xl md:text-2xl font-bold leading-snug"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isGameOver
                  ? `Quán Đóng Cửa Sớm · Ngày ${summary.day}`
                  : `Tổng Kết Ngày ${summary.day} · ${persistent.shopName}`}
              </h2>
              {!isGameOver && (
                <div className="flex items-center gap-0.5" aria-label={`Đánh giá ${summary.stars} sao`}>
                  {[1, 2, 3].map((idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${
                        idx <= summary.stars
                          ? 'text-[#FACC15] fill-[#FACC15]'
                          : 'text-[#6D4C3D]'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-[#E7D8C5] mt-0.5">
              {isGameOver
                ? 'Danh tiếng quán giảm hết rồi, cả nhóm rút kinh nghiệm và mở lại nhé!'
                : 'Bạn đã phục vụ hết thượng đế trong ngày hôm nay!'}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#D6C7B2]">Quỹ nhóm hiện có</div>
            <div className="text-xl font-bold font-mono text-[#FDE047] tabular-nums">
              {persistent.money} xu
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        {!isGameOver && (
          <div className="grid grid-cols-2 gap-1.5 p-2 bg-[#EFE3D0] border-b border-[#D6C7B2]">
            <button
              type="button"
              onClick={() => setActiveView('ledger')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-colors ${
                activeView === 'ledger'
                  ? 'bg-[#FFFDF9] text-[#3B2316] shadow-sm'
                  : 'text-[#6D4C3D] hover:text-[#2D1E17]'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Menu Đã Phục Vụ Hôm Nay</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('shop')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-colors ${
                activeView === 'shop'
                  ? 'bg-[#FFFDF9] text-[#3B2316] shadow-sm'
                  : 'text-[#6D4C3D] hover:text-[#2D1E17]'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Trang Trí & Nâng Cấp Quán</span>
            </button>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto cafe-scroll p-5 md:p-6">
          {activeView === 'ledger' || isGameOver ? (
            <div className="space-y-5">
              {/* Key KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0]">
                  <div className="text-xs text-[#6D4C3D]">Thượng đế phục vụ</div>
                  <div className="text-2xl font-bold font-mono text-[#2D1E17] tabular-nums mt-0.5">
                    {summary.totalServed}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0]">
                  <div className="text-xs text-[#6D4C3D]">Tổng thu hôm nay</div>
                  <div className="text-2xl font-bold font-mono text-[#15803D] tabular-nums mt-0.5">
                    +{grossEarned} xu
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0]">
                  <div className="text-xs text-[#6D4C3D]">Tiền Tip & Viral</div>
                  <div className="text-2xl font-bold font-mono text-[#D97706] tabular-nums mt-0.5">
                    +{summary.totalTips + summary.totalViralBonus} xu
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0]">
                  <div className="text-xs text-[#6D4C3D]">Ly Thượng Hạng ★</div>
                  <div className="text-2xl font-bold font-mono text-[#B45309] tabular-nums mt-0.5">
                    {summary.masterworkCount}/{summary.totalServed}
                  </div>
                </div>
              </div>

              {/* Menu Served Today */}
              <div>
                <h3 className="text-sm font-bold text-[#3B2316] mb-2.5">
                  Thực đơn đã phục vụ thượng đế hôm nay
                </h3>
                {summary.drinkBreakdown.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0] text-sm text-[#6D4C3D]">
                    Chưa có ly nước nào được giao trong ca này.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E2D4C0] rounded-xl bg-[#FFFDF9] border border-[#E2D4C0] overflow-hidden">
                    {summary.drinkBreakdown.map((item) => (
                      <div
                        key={item.drinkId}
                        className="flex items-center justify-between px-4 py-2.5 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-sm shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-semibold text-[#2D1E17]">{item.drinkName}</span>
                        </div>
                        <div className="flex items-center gap-4 font-mono tabular-nums">
                          <span className="text-[#6D4C3D]">× {item.count} ly</span>
                          <span className="font-bold text-[#15803D] min-w-[68px] text-right">
                            +{item.revenue} xu
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer Highlights & Expenses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0]">
                  <div className="font-bold text-[#3B2316] mb-1.5">Khách đã ghé thăm</div>
                  {summary.customerHighlights.length === 0 ? (
                    <span className="text-[#6D4C3D]">Chưa có dữ liệu khách.</span>
                  ) : (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[#5C3422]">
                      {summary.customerHighlights.map((c) => (
                        <span key={c.customerType} className="tabular-nums">
                          {c.customerName}: <strong>{c.count}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0] space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#6D4C3D]">Chi phí nhập hàng qua điện thoại:</span>
                    <span className="font-mono font-bold text-[#B45309] tabular-nums">
                      -{summary.totalExpenses} xu
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6D4C3D]">Khách bỏ về:</span>
                    <span className="font-mono font-bold text-[#DC2626] tabular-nums">
                      {summary.totalAngry} khách
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Group Decoration & Upgrade Shop */
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShopTab('decorations')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    shopTab === 'decorations'
                      ? 'bg-[#3B2316] text-[#FBF6EE]'
                      : 'bg-[#EFE3D0] text-[#5C3422] hover:bg-[#E2D4C0]'
                  }`}
                >
                  Trang Trí Tiệm ({persistent.decorations.length}/{DECORATION_CATALOG.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShopTab('upgrades')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    shopTab === 'upgrades'
                      ? 'bg-[#3B2316] text-[#FBF6EE]'
                      : 'bg-[#EFE3D0] text-[#5C3422] hover:bg-[#E2D4C0]'
                  }`}
                >
                  Nâng Cấp & Menu ({persistent.upgrades.length}/{UPGRADE_CATALOG.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shopTab === 'decorations'
                  ? DECORATION_CATALOG.map((item) => {
                      const owned = persistent.decorations.includes(item.id);
                      const canAfford = persistent.money >= item.price;
                      return (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0] flex flex-col justify-between gap-2.5"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-bold text-sm text-[#2D1E17]">{item.name}</h4>
                              <span className="text-xs font-bold text-[#15803D] shrink-0">
                                {item.effectLabel}
                              </span>
                            </div>
                            <p className="text-xs text-[#6D4C3D] mt-1">{item.description}</p>
                          </div>
                          {owned ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                              <Check className="w-4 h-4" />
                              <span>Đã trang trí trong quán</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyDecoration(item.id)}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors tabular-nums ${
                                canAfford
                                  ? 'bg-[#D97706] hover:bg-[#B45309] text-white'
                                  : 'bg-[#E7E5E4] text-[#A8A29E] cursor-not-allowed'
                              }`}
                            >
                              Mua trang trí · {item.price} xu
                            </button>
                          )}
                        </div>
                      );
                    })
                  : UPGRADE_CATALOG.map((upg) => {
                      const owned = persistent.upgrades.includes(upg.id);
                      const canAfford = persistent.money >= upg.price;
                      return (
                        <div
                          key={upg.id}
                          className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0] flex flex-col justify-between gap-2.5"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-bold text-sm text-[#2D1E17]">{upg.name}</h4>
                              <span className="text-xs font-bold text-[#B45309] shrink-0">
                                {upg.effectLabel}
                              </span>
                            </div>
                            <p className="text-xs text-[#6D4C3D] mt-1">{upg.description}</p>
                          </div>
                          {owned ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                              <Check className="w-4 h-4" />
                              <span>Đã nâng cấp</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onBuyUpgrade(upg.id)}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors tabular-nums ${
                                canAfford
                                  ? 'bg-[#15803D] hover:bg-[#166534] text-white'
                                  : 'bg-[#E7E5E4] text-[#A8A29E] cursor-not-allowed'
                              }`}
                            >
                              Nâng cấp · {upg.price} xu
                            </button>
                          )}
                        </div>
                      );
                    })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#EFE3D0] border-t border-[#D6C7B2] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onOpenPhone}
            className="flex items-center gap-2 py-2.5 px-4 rounded-xl bg-[#FFFDF9] hover:bg-[#FEF3C7] border border-[#8B5A2B]/40 text-[#3B2316] font-bold text-sm transition-colors"
          >
            <Phone className="w-4 h-4 text-[#15803D]" />
            <span>Bấm Điện Thoại Nhập Hàng</span>
          </button>

          <div className="flex items-center gap-2.5">
            {!isGameOver && activeView === 'ledger' && (
              <button
                type="button"
                onClick={() => setActiveView('shop')}
                className="flex items-center gap-2 py-2.5 px-4 rounded-xl bg-[#3B2316] hover:bg-[#5C3422] text-[#FBF6EE] font-bold text-sm transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#FBBF24]" />
                <span>Mua Đồ Trang Trí</span>
              </button>
            )}

            {isGameOver ? (
              <button
                type="button"
                data-start="true"
                onClick={onRetryDay}
                className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Mở Lại Ngày {summary.day}</span>
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onNextDay}
                className="flex items-center gap-2 py-2.5 px-5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm transition-colors"
              >
                <span>Mở Quán Ngày {summary.day + 1}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

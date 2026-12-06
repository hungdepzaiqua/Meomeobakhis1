import React, { useState } from 'react';
import { Phone, ShoppingBag, BookOpen, CloudSun, X } from 'lucide-react';
import {
  DRINK_RECIPES,
  INGREDIENT_LABELS,
  PHONE_SUPPLY_CATALOG,
  WEATHER_FORECASTS,
} from '../game/cafeData';
import { getUnlockedDrinks, getWeatherForDay } from '../game/cafeLogic';
import type { IngredientId, UpgradeId } from '../game/cafeTypes';

interface SmartphoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  money: number;
  day: number;
  stock: Record<Exclude<IngredientId, 'ice'>, number>;
  upgrades: UpgradeId[];
  flashSaleId: Exclude<IngredientId, 'ice'>;
  onOrderIngredient: (ingredientId: Exclude<IngredientId, 'ice'>, discountPct: number) => void;
}

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  isOpen,
  onClose,
  money,
  day,
  stock,
  upgrades,
  flashSaleId,
  onOrderIngredient,
}) => {
  const [tab, setTab] = useState<'market' | 'recipes'>('market');
  if (!isOpen) return null;

  const unlockedDrinks = getUnlockedDrinks(upgrades);
  const tomorrowWeather = getWeatherForDay(day + 1);
  const weatherInfo = WEATHER_FORECASTS[tomorrowWeather];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Điện Thoại Đặt Nguyên Liệu"
    >
      {/* Smartphone Frame */}
      <div className="w-full max-w-[410px] bg-[#18181B] border-4 border-[#3F3F46] rounded-[34px] p-3 shadow-2xl">
        {/* Speaker notch */}
        <div className="w-24 h-4 bg-[#27272A] rounded-full mx-auto mb-2.5 flex items-center justify-center">
          <div className="w-8 h-1 bg-[#52525B] rounded-full" />
        </div>

        {/* Phone Screen */}
        <div className="bg-[#FBF6EE] text-[#2D1E17] rounded-[22px] overflow-hidden flex flex-col max-h-[76vh]">
          {/* App Top Bar */}
          <div className="bg-[#3B2316] text-[#FBF6EE] px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#FBBF24]" />
              <span className="font-bold text-sm">Alo Nguyên Liệu 24/7</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-sm text-[#FDE047] tabular-nums">
                {money} xu
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng điện thoại"
                className="p-1 rounded-lg bg-[#5C3422] hover:bg-[#78350F] text-[#FBF6EE] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* App Sub-Navigation Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1.5 bg-[#EFE3D0] border-b border-[#D6C7B2]">
            <button
              type="button"
              onClick={() => setTab('market')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                tab === 'market'
                  ? 'bg-[#FFFDF9] text-[#3B2316] shadow-sm'
                  : 'text-[#6D4C3D] hover:text-[#2D1E17]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Nhập Nguyên Liệu</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('recipes')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                tab === 'recipes'
                  ? 'bg-[#FFFDF9] text-[#3B2316] shadow-sm'
                  : 'text-[#6D4C3D] hover:text-[#2D1E17]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Công Thức & Thời Tiết</span>
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto cafe-scroll p-3.5 space-y-2.5">
            {tab === 'market' ? (
              <>
                <p className="text-xs text-[#6D4C3D]">
                  Đặt hàng trực tiếp — shipper xe máy sẽ giao ngay tới cửa quán!
                </p>
                {PHONE_SUPPLY_CATALOG.map((item) => {
                  const isSale = item.id === flashSaleId;
                  const discountPct = isSale ? 20 : 0;
                  const finalPrice = Math.max(1, Math.round(item.packPrice * (1 - discountPct / 100)));
                  const currentCount = stock[item.id] ?? 0;
                  const canAfford = money >= finalPrice;

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <h3 className="font-bold text-sm text-[#2D1E17] truncate">
                            {item.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#6D4C3D] mt-0.5 font-mono tabular-nums">
                          <span>Kho: {currentCount}</span>
                          <span aria-hidden="true">·</span>
                          <span>+{item.packSize} {item.unitLabel}/gói</span>
                          {isSale && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-[#DC2626]">Giảm 20%</span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onOrderIngredient(item.id, discountPct)}
                        className={`px-3 py-2 rounded-xl font-bold text-xs whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                          canAfford
                            ? 'bg-[#15803D] hover:bg-[#166534] text-white'
                            : 'bg-[#E7E5E4] text-[#A8A29E] cursor-not-allowed'
                        }`}
                      >
                        Mua {finalPrice} xu
                      </button>
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="space-y-3">
                {/* Tomorrow Weather Forecast */}
                <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/50">
                  <div className="flex items-center gap-2 font-bold text-xs text-[#92400E] mb-1">
                    <CloudSun className="w-4 h-4" />
                    <span>Dự báo Ngày {day + 1}: {weatherInfo.label}</span>
                  </div>
                  <p className="text-xs text-[#78350F]">{weatherInfo.description}</p>
                  <p className="text-xs font-semibold text-[#B45309] mt-1">
                    Món chuộng: {weatherInfo.boostedDrinks}
                  </p>
                </div>

                {/* Recipe Book */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#5C3422]">
                    Công thức đang bán ({unlockedDrinks.length}/{DRINK_RECIPES.length})
                  </h3>
                  {unlockedDrinks.map((r) => (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#E2D4C0] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-sm text-[#2D1E17]">{r.name}</div>
                        <div className="text-xs text-[#6D4C3D] mt-0.5">
                          {r.ingredients.map((ing) => INGREDIENT_LABELS[ing].short).join(' + ')}
                        </div>
                      </div>
                      <span className="font-mono font-bold text-xs text-[#15803D] tabular-nums shrink-0">
                        {r.price} xu
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

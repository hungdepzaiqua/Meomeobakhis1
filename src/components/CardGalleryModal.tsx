import React from 'react';
import { X } from 'lucide-react';
import type { SlicedGameAssets } from '../game/assetSlicer';
import { ROLE_DEFINITIONS } from '../game/werewolfEngine';
import type { RoleId } from '../game/werewolfTypes';
import { RoleCardView } from './RoleCardView';

const ROLE_ORDER: RoleId[] = [
  'WEREWOLF',
  'SEER',
  'GUARD',
  'WITCH',
  'HUNTER',
  'VILLAGER',
];

export const CardGalleryModal: React.FC<{
  assets: SlicedGameAssets | null;
  onClose: () => void;
}> = ({ assets, onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bộ bài và luật chơi Ma Sói"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="gothic-panel custom-scroll relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4ede0]">
              Bộ Bài &amp; Luật Chơi Đêm Trăng Máu
            </h2>
            <p className="mt-1 text-sm text-[#a8b2c4]">
              Mỗi lá bài nắm giữ quyền năng riêng. Phe Dân thắng khi loại bỏ toàn bộ Ma Sói; Phe Sói thắng khi số Sói bằng hoặc vượt số Dân.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bộ bài"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#f4ede0] transition-colors hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {ROLE_ORDER.map((roleId) => (
            <div key={roleId} className="flex justify-center">
              <RoleCardView
                role={roleId}
                artUrl={assets?.roleArt[roleId]}
                cardBackUrl={assets?.cardBack}
              />
            </div>
          ))}

          {assets?.cardBack && (
            <div className="flex justify-center">
              <div className="gothic-card-frame flex w-44 flex-col overflow-hidden rounded-xl">
                <div className="aspect-[4/4.6] w-full overflow-hidden bg-[#121622]">
                  <img
                    src={assets.cardBack}
                    alt="Mặt lưng lá bài Ma Sói"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="px-3 pb-3 pt-2">
                  <h3 className="font-display text-lg font-bold text-[#d8a657]">
                    Mặt Lưng Bài
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#b9c1d1]">
                    Ấn ký Trăng Khuyết giữ bí mật thân phận của bạn trước những người chơi khác.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-3 border-t border-white/10 pt-4 text-xs leading-relaxed text-[#c4ccd9] sm:grid-cols-3">
          <div>
            <p className="font-semibold text-[#f4ede0]">1. Ban Đêm</p>
            <p className="mt-1">
              Bảo Vệ chọn người che chở (không trùng 2 đêm liên tiếp). Ma Sói thống nhất mục tiêu cắn. Tiên Tri soi phe thật. Phù Thủy quyết định dùng Thuốc Cứu hoặc Thuốc Độc.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#f4ede0]">2. Tranh Luận Ban Ngày</p>
            <p className="mt-1">
              Cả làng nghe tin bình minh và tranh luận tự do. Các người chơi AI nhớ lịch sử bỏ phiếu, biết nghi ngờ mâu thuẫn, thậm chí giả danh Tiên Tri để đánh lạc hướng.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#f4ede0]">3. Bỏ Phiếu Treo Cổ</p>
            <p className="mt-1">
              Người nhận nhiều phiếu nhất sẽ bị loại (nếu hòa phiếu hoặc bỏ phiếu trắng nhiều hơn thì không ai bị treo). Thợ Săn khi chết được quyền bắn hạ 1 người.
            </p>
          </div>
        </div>

        <div className="mt-4 flex justify-between border-t border-white/10 pt-4 text-xs text-[#9ca6b8]">
          <span>Đội hình 8 người: {ROLE_DEFINITIONS.WEREWOLF.nameVi} x2 · Tiên Tri · Bảo Vệ · Phù Thủy · Thợ Săn · Dân x2</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#c93138] px-4 py-2 font-semibold text-white transition-colors hover:bg-[#dc3c43]"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
};

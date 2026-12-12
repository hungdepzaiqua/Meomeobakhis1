import React, { useState } from 'react';
import { Upload, RotateCcw, X, Grid } from 'lucide-react';
import { sliceCustomUploadedFiles } from '../game/spriteSlicer';
import type { CharacterId, FrameKey, SheetLayout, SlicedSpriteLibrary } from '../game/types';

interface CustomSpriteModalProps {
  open: boolean;
  characterId: CharacterId;
  onClose: () => void;
  onApplyLibrary: (lib: SlicedSpriteLibrary) => void;
  onResetDefault: () => void;
}

export const CustomSpriteModal: React.FC<CustomSpriteModalProps> = ({
  open,
  characterId,
  onClose,
  onApplyLibrary,
  onResetDefault,
}) => {
  const [layoutMode, setLayoutMode] = useState<SheetLayout | 'auto'>('auto');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previews, setPreviews] = useState<
    Array<{ key: FrameKey; label: string; dataUrl: string }>
  >([]);
  const [pendingLib, setPendingLib] = useState<SlicedSpriteLibrary | null>(null);

  if (!open) return null;

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const files = Array.from(fileList);
      const { library, previewFrames } = await sliceCustomUploadedFiles(
        files,
        characterId,
        layoutMode,
      );
      setPendingLib(library);
      setPreviews(
        previewFrames.map((pf) => ({
          key: pf.key,
          label: pf.label,
          dataUrl: pf.canvas.toDataURL('image/png'),
        })),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi cắt ảnh');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tải ảnh riêng cho nhân vật"
    >
      <div className="pixel-box w-full max-w-lg p-5 text-[#f6e9d5]">
        <div className="flex items-center justify-between border-b border-[#6b4423] pb-3">
          <div className="flex items-center gap-2">
            <Grid className="h-4 w-4 text-[#f2b777]" />
            <h2 className="font-display text-lg font-bold text-[#ffd48e]">
              Tải Ảnh Riêng &amp; Cắt Khung Hình
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng tải ảnh"
            className="pixel-btn p-1.5 text-[#e8d1b2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#dfc7a7]">
          Chọn 1 hoặc nhiều ảnh (bảng lưới 2x3, lưới 2x2 hoặc ảnh chân dung đơn). Bộ
          Sprite Slicer sẽ tự động cắt sạch viền chữ và trích xuất khung hình vào game.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#c8a882]">Chế độ cắt:</span>
          {(['auto', '2x3', '2x2', '1x1'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLayoutMode(mode)}
              className={`px-2.5 py-1 font-semibold whitespace-nowrap shrink-0 ${
                layoutMode === mode ? 'pixel-btn-primary' : 'pixel-btn text-[#e7cfaf]'
              }`}
            >
              {mode === 'auto'
                ? 'Tự nhận diện'
                : mode === '2x3'
                  ? 'Lưới 2x3'
                  : mode === '2x2'
                    ? 'Lưới 2x2'
                    : 'Ảnh đơn 1x1'}
            </button>
          ))}
        </div>

        <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 border-2 border-dashed border-[#966439] bg-[#140b06] px-4 py-4 text-sm font-semibold text-[#ffd79e] hover:border-[#f2b777]">
          <Upload className="h-4 w-4" />
          <span>{busy ? 'Đang cắt khung hình...' : 'Chọn tệp ảnh từ máy (PNG / JPG)'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={handleFiles}
          />
        </label>

        {errorMsg && (
          <p className="mt-2 text-xs text-red-400">{errorMsg}</p>
        )}

        {previews.length > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-[#d6b894]">
              Đã cắt thành công {previews.length} khung hình:
            </div>
            <div className="cafe-scroll grid max-h-48 grid-cols-4 gap-2 overflow-y-auto bg-[#120905] p-2">
              {previews.map((item, idx) => (
                <div key={`${item.key}_${idx}`} className="flex flex-col items-center gap-1">
                  <img
                    src={item.dataUrl}
                    alt={item.label}
                    className="h-20 w-full border border-[#6e4626] object-cover"
                  />
                  <span className="truncate text-[10px] text-[#d6b894]">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#6b4423] pt-3">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              setPreviews([]);
              setPendingLib(null);
              onClose();
            }}
            className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#e7cfaf]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Khôi phục ảnh gốc
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn px-3 py-1.5 text-xs text-[#e7cfaf]"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!pendingLib}
              onClick={() => {
                if (pendingLib) {
                  onApplyLibrary(pendingLib);
                  onClose();
                }
              }}
              className="pixel-btn-primary px-4 py-1.5 text-xs font-bold disabled:opacity-45"
            >
              Áp dụng vào game
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

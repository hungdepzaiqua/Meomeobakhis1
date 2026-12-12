import React from 'react';
import type { User } from 'firebase/auth';
import { Award, Cloud, LogIn, LogOut, Play, Trash2, X } from 'lucide-react';
import type { CloudMemoryRecord, CloudSaveRecord } from '../game/cloudSync';
import type { CharacterId, EndingId } from '../game/types';

interface CloudMemoriesModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  syncBusy: boolean;
  syncError: string | null;
  cloudSave: CloudSaveRecord | null;
  memories: CloudMemoryRecord[];
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onResumeSave: () => void;
  onDeleteSave: () => void;
}

const ENDING_SLOTS: { characterId: CharacterId; endingId: EndingId; label: string }[] = [
  { characterId: 'mai', endingId: 'true', label: 'Mai · True Ending' },
  { characterId: 'mai', endingId: 'sweet', label: 'Mai · Sweet Ending' },
  { characterId: 'mai', endingId: 'tsundere', label: 'Mai · Tsundere Ending' },
  { characterId: 'mai', endingId: 'bad', label: 'Mai · Bad Ending' },
  { characterId: 'minh', endingId: 'true', label: 'Minh · True Ending' },
  { characterId: 'minh', endingId: 'sweet', label: 'Minh · Sweet Ending' },
  { characterId: 'minh', endingId: 'tsundere', label: 'Minh · Tsundere Ending' },
  { characterId: 'minh', endingId: 'bad', label: 'Minh · Bad Ending' },
];

export const CloudMemoriesModal: React.FC<CloudMemoriesModalProps> = ({
  open,
  user,
  authReady,
  syncBusy,
  syncError,
  cloudSave,
  memories,
  onClose,
  onSignIn,
  onSignOut,
  onResumeSave,
  onDeleteSave,
}) => {
  if (!open) return null;

  const memoryMap = new Map<string, CloudMemoryRecord>();
  for (const m of memories) {
    memoryMap.set(`${m.characterId}_${m.endingId}`, m);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Lưu Cloud và Bộ Sưu Tập Kỷ Niệm"
    >
      <div className="pixel-box w-full max-w-md space-y-3 bg-[#1d110a] p-4 text-[#f5e6cf]">
        <div className="flex items-center justify-between border-b border-[#6e4624] pb-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[#ffd28a]" />
            <h2 className="font-display text-base font-bold text-[#ffd28a]">
              Lưu Cloud & Kỷ Niệm
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng Lưu Cloud"
            className="pixel-btn p-1 text-[#e8d5bc]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Account Section */}
        <div className="border border-[#5a3a1f] bg-[#140b06] p-3">
          {!authReady ? (
            <p className="text-xs text-[#cbb08c]">Đang kiểm tra phiên đăng nhập…</p>
          ) : user ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-[#ffe2b3]">
                  {user.displayName || 'Người chơi Quán Cà Phê'}
                </div>
                <div className="truncate text-[11px] text-[#bfa07a]">
                  Đã đồng bộ tiến trình & bộ sưu tập
                </div>
              </div>
              <button
                type="button"
                disabled={syncBusy}
                onClick={onSignOut}
                className="pixel-btn flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#f2dcc0]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-[#d9bd98]">
                Đăng nhập Google để lưu ván đang chơi và giữ lại các kết thúc đã mở khóa.
              </p>
              <button
                type="button"
                disabled={syncBusy}
                onClick={onSignIn}
                className="pixel-btn-primary flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập Google</span>
              </button>
            </div>
          )}
        </div>

        {syncError && (
          <div className="border border-red-700/60 bg-red-950/50 px-3 py-1.5 text-[11px] text-red-200">
            {syncError}
          </div>
        )}

        {/* Resumable Cloud Save */}
        {user && (
          <div className="space-y-1.5 border border-[#5a3a1f] bg-[#140b06] p-3">
            <div className="text-xs font-bold text-[#ffd28a]">Buổi hẹn đang lưu</div>
            {cloudSave ? (
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] text-[#e6ceb0]">
                  <div>
                    Tuyến <strong className="text-[#ffd896]">{cloudSave.characterId === 'minh' ? 'Minh' : 'Mai'}</strong> · Lượt {cloudSave.turnIndex + 1}/7
                  </div>
                  <div className="text-[#bfa07a]">
                    Thân mật {cloudSave.affection}% · Cờ {cloudSave.playerScore}-{cloudSave.partnerScore}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={onResumeSave}
                    className="pixel-btn-primary flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold"
                  >
                    <Play className="h-3 w-3" />
                    <span>Tiếp tục</span>
                  </button>
                  <button
                    type="button"
                    disabled={syncBusy}
                    onClick={onDeleteSave}
                    aria-label="Xóa bản lưu hiện tại"
                    className="pixel-btn p-1.5 text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#a88b68]">
                Chưa có buổi hẹn nào đang dở. Tiến trình sẽ tự động lưu theo từng lượt chơi.
              </p>
            )}
          </div>
        )}

        {/* Unlocked Endings Gallery */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-[#ffd28a]">
            <span className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5" />
              Kỷ Niệm Đã Mở Khóa
            </span>
            <span className="font-mono text-[11px] text-[#e6ceb0]">
              {memoryMap.size}/{ENDING_SLOTS.length}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ENDING_SLOTS.map((slot) => {
              const unlocked = memoryMap.get(`${slot.characterId}_${slot.endingId}`);
              return (
                <div
                  key={`${slot.characterId}_${slot.endingId}`}
                  className={`border px-2 py-1.5 text-[11px] ${
                    unlocked
                      ? 'border-[#b87b3f] bg-[#2a190d] text-[#ffe5bd]'
                      : 'border-[#4a301a] bg-[#120a05] text-[#8d7458]'
                  }`}
                >
                  <div className="truncate font-semibold">{slot.label}</div>
                  <div className="truncate text-[10px]">
                    {unlocked
                      ? `${unlocked.affection}% · Cờ ${unlocked.playerScore}-${unlocked.partnerScore}`
                      : 'Chưa mở khóa'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

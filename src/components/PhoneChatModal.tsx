import React from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import type { CharacterId, PhoneMessage, PhoneReplyOption } from '../game/types';

interface PhoneChatModalProps {
  open: boolean;
  characterId: CharacterId;
  day: number;
  textsToday: number;
  canSend: boolean;
  messages: PhoneMessage[];
  options: PhoneReplyOption[];
  onClose: () => void;
  onGoHome: () => void;
  onSendReply: (option: PhoneReplyOption) => void;
}

export const PhoneChatModal: React.FC<PhoneChatModalProps> = ({
  open,
  characterId,
  day,
  textsToday,
  canSend,
  messages,
  options,
  onClose,
  onGoHome,
  onSendReply,
}) => {
  if (!open) return null;
  const partnerName = characterId === 'minh' ? 'Minh' : 'Mai';
  const remaining = Math.max(0, 2 - textsToday);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Tin nhắn với ${partnerName}`}
    >
      <div className="pixel-box flex max-h-[85vh] w-full max-w-md flex-col gap-3 bg-[#1d110a] p-4 text-[#f5e6cf]">
        <div className="flex items-center justify-between border-b border-[#6e4624] pb-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#ffd28a]" />
            <h2 className="font-display text-base font-bold text-[#ffd28a]">
              Nhắn Tin · {partnerName}
            </h2>
            <span className="border border-[#754c29] bg-[#140b06] px-1.5 py-0.5 font-mono text-[10px] text-[#e5cba8]">
              Ngày {day} · Còn {remaining} lượt
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tin nhắn"
            className="pixel-btn p-1 text-[#e8d5bc]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto border border-[#5a3a1f] bg-[#120a05] p-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.sender === 'player' ? 'items-end' : 'items-start'
              }`}
            >
              <span className="mb-0.5 text-[10px] text-[#aa8b66]">
                {msg.sender === 'player' ? 'Bạn' : partnerName} · Ngày {msg.day}
              </span>
              <div
                className={`max-w-[84%] border px-2.5 py-1.5 text-xs leading-snug ${
                  msg.sender === 'player'
                    ? 'border-[#b87b3f] bg-[#361e10] text-[#ffe8c5]'
                    : 'border-[#6b4423] bg-[#21130b] text-[#f4e5d0]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          {!canSend ? (
            <div className="flex flex-col gap-2 border border-[#a85f32] bg-[#2d170b] p-2.5 text-xs text-[#ffd8aa]">
              <span>
                Bạn đang ở ngoài — hãy về mục <strong>Ở Nhà</strong> mới cầm điện thoại nhắn tin hẹn {partnerName} đi dạo phố được nhé!
              </span>
              <button
                type="button"
                onClick={onGoHome}
                className="pixel-btn-primary self-start px-3 py-1 text-xs font-bold"
              >
                Về Ở Nhà ngay →
              </button>
            </div>
          ) : (
            <div className="text-[11px] font-semibold text-[#d9bc98]">
              {remaining > 0
                ? `Đang Ở Nhà — chọn tin nhắn gửi cho ${partnerName}:`
                : 'Hôm nay bạn đã nhắn đủ 2 tin rồi, sang ngày mới nhắn tiếp nhé!'}
            </div>
          )}

          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={!canSend || remaining <= 0}
              onClick={() => onSendReply(opt)}
              className="pixel-btn flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11.5px] leading-tight text-[#f7ebd8] disabled:opacity-45"
            >
              <span>
                {opt.unlocksCityWalk && (
                  <strong className="mr-1 text-[#ffd48e]">[Hẹn Dạo Phố]</strong>
                )}
                {opt.playerText}
              </span>
              <Send className="h-3.5 w-3.5 shrink-0 text-[#ffd28a]" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

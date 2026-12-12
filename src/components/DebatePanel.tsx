import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ShieldAlert, Vote } from 'lucide-react';
import type { SlicedGameAssets } from '../game/assetSlicer';
import { ROLE_DEFINITIONS } from '../game/werewolfEngine';
import type { ChatMessage, GamePhase, Player, RoleId } from '../game/werewolfTypes';

interface DebatePanelProps {
  assets: SlicedGameAssets | null;
  players: Player[];
  humanPlayer: Player;
  phase: GamePhase;
  messages: ChatMessage[];
  aiBusy: boolean;
  errorMsg: string | null;
  onRetryAi: () => void;
  onSendSpeech: (text: string, claimedRole?: RoleId | null) => void;
  onAskAiMore: () => void;
  onGoToVote: () => void;
}

export const DebatePanel: React.FC<DebatePanelProps> = ({
  assets,
  players,
  humanPlayer,
  phase,
  messages,
  aiBusy,
  errorMsg,
  onRetryAi,
  onSendSpeech,
  onAskAiMore,
  onGoToVote,
}) => {
  const [draft, setDraft] = useState('');
  const [claimRole, setClaimRole] = useState<RoleId | ''>('');
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = logRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, aiBusy]);

  const canSpeak = phase === 'DAY_DISCUSS' && humanPlayer.alive && !aiBusy;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !canSpeak) return;
    onSendSpeech(trimmed, claimRole || null);
    setDraft('');
    setClaimRole('');
  };

  const quickPrompts = [
    'Mình là Dân Làng bình thường, đêm qua không có tin gì.',
    'Tiên Tri nếu đã soi ra Sói thì lên tiếng dẫn dắt đi!',
    'Mình thấy mọi người đang bỏ qua những người ít nói đấy.',
    'Khoan hãy vội treo, nghe giải thích kỹ đã.',
  ];

  const playerMap = new Map(players.map((p) => [p.id, p]));

  return (
    <aside
      aria-label="Bảng tranh luận và suy luận"
      className="flex h-full w-full flex-col border-t border-white/10 bg-[#0d111a] md:w-[410px] md:border-l md:border-t-0 xl:w-[450px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#d8a657]" />
          <h2 className="font-display text-lg font-bold text-[#f4ede0]">
            Phiên Tranh Luận
          </h2>
        </div>
        <span className="text-xs text-[#9aa5ba] tabular-nums">
          {messages.length} lượt ghi nhận
        </span>
      </div>

      {/* API Error Notice */}
      {errorMsg && (
        <div
          role="alert"
          className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#c93138]/50 bg-[#2b1216] px-3 py-2 text-xs text-[#f9c7c9]"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#ec5960]" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={onRetryAi}
            className="shrink-0 rounded-lg bg-[#c93138] px-2.5 py-1 font-semibold text-white hover:bg-[#dc3c43]"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Transcript Log */}
      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        className="custom-scroll flex-1 space-y-2.5 overflow-y-auto px-4 py-3"
      >
        {messages.map((msg) => {
          if (msg.kind === 'system' || msg.kind === 'secret') {
            const isSecret = msg.kind === 'secret';
            return (
              <div
                key={msg.id}
                className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                  isSecret
                    ? 'border-[#8c6ef2]/40 bg-[#18142c] text-[#dcd3ff]'
                    : 'border-white/10 bg-[#141925] text-[#d6deec]'
                }`}
              >
                <span className="font-semibold text-[#d8a657]">
                  {isSecret ? 'Thông tin mật · ' : ''}
                </span>
                {msg.text}
              </div>
            );
          }

          if (msg.kind === 'vote' || msg.kind === 'action') {
            return (
              <div
                key={msg.id}
                className="flex items-center gap-2 px-1 py-0.5 text-xs text-[#a5b0c4]"
              >
                <Vote className="h-3.5 w-3.5 shrink-0 text-[#d8a657]" />
                <span>
                  <strong className="text-[#f4ede0]">{msg.senderName}</strong>{' '}
                  {msg.text}
                </span>
              </div>
            );
          }

          const speaker = playerMap.get(msg.senderId);
          const portraitUrl =
            msg.portraitIndex !== undefined
              ? assets?.portraits[msg.portraitIndex]
              : speaker
                ? assets?.portraits[speaker.portraitIndex]
                : undefined;

          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 rounded-xl border p-2.5 ${
                speaker?.isHuman
                  ? 'border-[#d8a657]/35 bg-[#1b1914]'
                  : 'border-white/8 bg-[#131824]'
              }`}
            >
              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#0b0e14]">
                {portraitUrl ? (
                  <img
                    src={portraitUrl}
                    alt={msg.senderName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#9aa5ba]">
                    {msg.senderName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="font-bold text-[#f4ede0]">
                    {msg.senderName}
                  </span>
                  {speaker?.claimedRole && (
                    <>
                      <span className="text-white/25" aria-hidden="true">·</span>
                      <span className="font-semibold text-[#d8a657]">
                        Nhận {ROLE_DEFINITIONS[speaker.claimedRole].nameVi}
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-[#dce2ee]">
                  {msg.text}
                </p>
              </div>
            </div>
          );
        })}

        {aiBusy && (
          <div className="rounded-xl border border-white/10 bg-[#131824] px-3 py-2 text-xs text-[#b5bfd1]">
            Các người chơi AI đang cân nhắc lập luận...
          </div>
        )}
      </div>

      {/* Debate Input & Phase Controls */}
      <div className="border-t border-white/10 bg-[#0b0e14] p-3">
        {phase === 'DAY_DISCUSS' && (
          <>
            {humanPlayer.alive ? (
              <div className="space-y-2">
                {/* Quick Tactical Suggestions */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {quickPrompts.map((text, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canSpeak}
                      onClick={() => onSendSpeech(text)}
                      className="shrink-0 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#cfd7e6] transition-colors hover:border-[#d8a657]/50 hover:text-white disabled:opacity-45"
                    >
                      {text.length > 30 ? `${text.slice(0, 28)}…` : text}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <label htmlFor="claim-role-select" className="sr-only">
                      Khai vai kèm theo
                    </label>
                    <select
                      id="claim-role-select"
                      value={claimRole}
                      disabled={!canSpeak}
                      onChange={(e) => setClaimRole(e.target.value as RoleId | '')}
                      className="rounded-lg border border-white/15 bg-[#121622] px-2.5 py-2 text-xs text-[#d6deec] focus:border-[#d8a657] focus:outline-none disabled:opacity-50"
                    >
                      <option value="">Không khai vai</option>
                      <option value="VILLAGER">Nhận Dân Làng</option>
                      <option value="SEER">Nhận Tiên Tri</option>
                      <option value="GUARD">Nhận Bảo Vệ</option>
                      <option value="WITCH">Nhận Phù Thủy</option>
                      <option value="HUNTER">Nhận Thợ Săn</option>
                    </select>

                    <label htmlFor="human-chat-input" className="sr-only">
                      Nhập lời thoại tranh luận
                    </label>
                    <input
                      id="human-chat-input"
                      type="text"
                      value={draft}
                      disabled={!canSpeak}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Nhập lập luận hoặc chất vấn AI..."
                      className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#121622] px-3 py-2 text-xs text-[#f4ede0] placeholder:text-[#6f7a90] focus:border-[#d8a657] focus:outline-none disabled:opacity-50"
                    />

                    <button
                      type="submit"
                      disabled={!canSpeak || !draft.trim()}
                      aria-label="Gửi lời thoại"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d8a657] text-[#14110b] transition-colors hover:bg-[#e5b668] disabled:opacity-45"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <p className="mb-2 text-center text-xs text-[#9aa5ba]">
                Bạn đã bị loại khỏi ván và đang theo dõi cuộc tranh luận.
              </p>
            )}

            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                disabled={aiBusy}
                onClick={onAskAiMore}
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#e2e8f4] transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                Nghe AI nói tiếp
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={onGoToVote}
                className="flex-1 rounded-xl bg-[#c93138] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#dc3c43] disabled:opacity-50"
              >
                Chuyển sang Bỏ Phiếu
              </button>
            </div>
          </>
        )}

        {phase !== 'DAY_DISCUSS' && (
          <p className="text-center text-xs text-[#9aa5ba]">
            {phase === 'NIGHT'
              ? 'Thực hiện thao tác ban đêm trên bàn chơi bên trái.'
              : phase === 'MORNING_REPORT'
                ? 'Xem kết quả đêm qua và bắt đầu thảo luận.'
                : phase === 'DAY_VOTE'
                  ? 'Chọn 1 người chơi trên bàn để bỏ phiếu treo cổ hoặc bỏ phiếu trắng.'
                  : phase === 'HUNTER_SHOT'
                    ? 'Thợ Săn đang chọn mục tiêu cuối cùng.'
                    : 'Ván đấu đã khép lại.'}
          </p>
        )}
      </div>
    </aside>
  );
};

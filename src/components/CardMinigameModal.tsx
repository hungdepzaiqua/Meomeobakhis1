import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Shuffle, Spade, Trophy, X } from 'lucide-react';
import { cafeAudio } from '../game/audioEngine';
import { MOOD_LABELS_VI } from '../game/storyEngine';
import type { CardArtKey, CardCombo, CharacterId, MoodState, PlayingCard } from '../game/types';
import {
  canBeatCombo,
  classifyVietnameseCombo,
  dealVietnameseDuel,
  describeComboMoveDialogues,
  findBestBotPlay,
  sortVietnameseHand,
} from '../game/vietnameseCards';
import { PixelPlayingCard } from './PixelPlayingCard';

interface CardMinigameModalProps {
  open: boolean;
  characterId: CharacterId;
  artUrls: Partial<Record<CardArtKey, string>>;
  onClose: () => void;
  onFinishMatch: (playerWon: boolean, summaryLine: string) => void;
}

export const CardMinigameModal: React.FC<CardMinigameModalProps> = ({
  open,
  characterId,
  artUrls,
  onClose,
  onFinishMatch,
}) => {
  const isMinh = characterId === 'minh';
  const partnerName = isMinh ? 'Minh' : 'Mai';

  const [playerHand, setPlayerHand] = useState<PlayingCard[]>([]);
  const [partnerHand, setPartnerHand] = useState<PlayingCard[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [tableCombo, setTableCombo] = useState<CardCombo | null>(null);
  const [turnOwner, setTurnOwner] = useState<'player' | 'partner'>('player');
  const [matchWinner, setMatchWinner] = useState<'player' | 'partner' | null>(null);
  const [partnerMood, setPartnerMood] = useState<MoodState>('happy');
  const [playerLine, setPlayerLine] = useState<string>('');
  const [partnerLine, setPartnerLine] = useState<string>('');

  const startNewDeal = React.useCallback(() => {
    const deal = dealVietnameseDuel(8);
    setPlayerHand(deal.playerHand);
    setPartnerHand(deal.partnerHand);
    setSelectedIds(new Set());
    setTableCombo(null);
    setTurnOwner('player');
    setMatchWinner(null);
    setPartnerMood('happy');
    setPlayerLine(`Chia đều 8 lá bài tây từ bộ 52 lá — tớ xin phép đi trước nha ${partnerName}!`);
    setPartnerLine(
      isMinh
        ? 'Ok luôn! Luật Tiến Lên Việt Nam từ 3♠ tới 2♥ (Heo), có Tứ quý chặt Heo đó nha!'
        : 'Sẵn sàng nè! Luật Tiến Lên từ 3♠ tới 2♥ (Heo) nha anh, coi chừng Mai chặt Heo đó!',
    );
  }, [isMinh, partnerName]);

  useEffect(() => {
    if (open) {
      startNewDeal();
    }
  }, [open, startNewDeal]);

  // Bot automated turn with clean timer cancellation
  useEffect(() => {
    if (!open || matchWinner || turnOwner !== 'partner') return;

    const timer = window.setTimeout(() => {
      const botPlay = findBestBotPlay(partnerHand, tableCombo);
      if (!botPlay) {
        setTableCombo(null);
        setTurnOwner('player');
        setPartnerMood('thinking');
        setPlayerLine(`${partnerName} hết bài đỡ rồi — lượt này mình được ra bài tự do!`);
        setPartnerLine(
          isMinh
            ? 'Á, vòng này tớ hết quân chặn rồi nên xin bỏ lượt! Tới cậu đi bài tự do nha.'
            : 'Hừm… vòng này Mai chịu thua bỏ lượt nhé! Anh ra nước mới đi nào.',
        );
        cafeAudio.playCardSfx();
        return;
      }

      const playedIds = new Set(botPlay.cards.map((c) => c.id));
      const nextPartner = partnerHand.filter((c) => !playedIds.has(c.id));
      const dialogue = describeComboMoveDialogues(characterId, botPlay, tableCombo, 'partner');

      setPartnerHand(nextPartner);
      setTableCombo(botPlay);
      setPlayerLine(dialogue.playerLine);
      setPartnerLine(dialogue.partnerLine);
      setPartnerMood(dialogue.mood);
      cafeAudio.playCardSfx();

      if (nextPartner.length === 0) {
        setMatchWinner('partner');
        setPartnerMood('smug');
        setPlayerLine(`Ôi, ${partnerName} về nhất hết 8 lá trước mất rồi!`);
        setPartnerLine(
          isMinh
            ? 'Hehe tớ về nhất rồi nha! Chơi bài tây với cậu vui cực kỳ!'
            : 'Hí hí! Mai về nhất ván này rồi nhé! Không dễ thắng Mai đâu nha!',
        );
      } else {
        setTurnOwner('player');
      }
    }, 620);

    return () => window.clearTimeout(timer);
  }, [open, matchWinner, turnOwner, partnerHand, tableCombo, characterId, isMinh, partnerName]);

  const selectedCards = useMemo(
    () => playerHand.filter((c) => selectedIds.has(c.id)),
    [playerHand, selectedIds],
  );

  const selectedCombo = useMemo(
    () => classifyVietnameseCombo(selectedCards),
    [selectedCards],
  );

  const canPlaySelected =
    turnOwner === 'player' &&
    !matchWinner &&
    selectedCombo !== null &&
    canBeatCombo(selectedCombo, tableCombo);

  const selectionStatus = useMemo(() => {
    if (matchWinner) {
      return matchWinner === 'player'
        ? 'Bạn đã về nhất!'
        : `${partnerName} đã hết bài trước.`;
    }
    if (turnOwner === 'partner') return `${partnerName} đang suy nghĩ nước bài…`;
    if (selectedCards.length === 0) {
      return tableCombo
        ? `Chọn bài lớn hơn ${tableCombo.label} hoặc Bỏ lượt`
        : 'Chọn 1 lá, Đôi, Sám, Sảnh hoặc Tứ quý để đánh';
    }
    if (!selectedCombo) return 'Tổ hợp bài chưa hợp lệ theo luật Tiến Lên';
    if (!canBeatCombo(selectedCombo, tableCombo)) {
      return `${selectedCombo.label} chưa chặt/đè được ${tableCombo?.label}`;
    }
    return `Sẵn sàng đánh: ${selectedCombo.label}`;
  }, [matchWinner, turnOwner, selectedCards.length, selectedCombo, tableCombo, partnerName]);

  const toggleCard = (id: string) => {
    if (matchWinner || turnOwner !== 'player') return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePlayerPlay = () => {
    if (!canPlaySelected || !selectedCombo) return;
    const playedIds = new Set(selectedCombo.cards.map((c) => c.id));
    const nextPlayer = playerHand.filter((c) => !playedIds.has(c.id));
    const dialogue = describeComboMoveDialogues(characterId, selectedCombo, tableCombo, 'player');

    setPlayerHand(nextPlayer);
    setSelectedIds(new Set());
    setTableCombo(selectedCombo);
    setPlayerLine(dialogue.playerLine);
    setPartnerLine(dialogue.partnerLine);
    setPartnerMood(dialogue.mood);
    cafeAudio.playCardSfx();

    if (nextPlayer.length === 0) {
      setMatchWinner('player');
      setPartnerMood('surprised');
      setPlayerLine(`Hết sạch bài rồi! Ván Tiến Lên này mình thắng rồi nhé ${partnerName}!`);
      setPartnerLine(
        isMinh
          ? 'Á! Cậu về nhất đẹp quá! Tớ tâm phục khẩu phục, cộng cậu 15 Xu thưởng nè!'
          : 'Trời ơi! Anh về nhất mượt thế?! Mai chịu thua luôn, tặng anh 15 Xu thưởng nè!',
      );
      cafeAudio.playHeartChime();
    } else {
      setTurnOwner('partner');
    }
  };

  const handlePlayerPass = () => {
    if (turnOwner !== 'player' || !tableCombo || matchWinner) return;
    setSelectedIds(new Set());
    setTableCombo(null);
    setTurnOwner('partner');
    setPartnerMood('smug');
    setPlayerLine('Nước này cao quá, mình xin bỏ lượt nhường vòng mới nhé!');
    setPartnerLine(
      isMinh
        ? 'Ồ, cậu bỏ lượt nha! Vậy tới tớ nắm vòng đánh quân mới nè.'
        : 'Hí hí, anh bỏ lượt rồi hả? Vậy để Mai đánh mở vòng mới nha!',
    );
    cafeAudio.playCardSfx();
  };

  const handleSortHand = () => {
    setPlayerHand((prev) => sortVietnameseHand(prev));
    setSelectedIds(new Set());
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={`Đánh bài Tây 52 lá cùng ${partnerName}`}
    >
      <div className="pixel-box flex max-h-[92vh] w-full max-w-xl flex-col gap-2.5 overflow-y-auto bg-[#1b1009] p-3.5 text-[#f5e6cf]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#6e4624] pb-2">
          <div className="flex items-center gap-2">
            <Spade className="h-4 w-4 shrink-0 text-[#ffd28a]" />
            <h2 className="font-display text-sm font-bold text-[#ffd28a] sm:text-base">
              Tiến Lên 52 Lá · Đấu Cùng {partnerName}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSortHand}
              className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] text-[#e8d5bc]"
              title="Xếp bài & bỏ chọn"
            >
              <Shuffle className="h-3 w-3" />
              <span>Xếp bài</span>
            </button>
            <button
              type="button"
              onClick={startNewDeal}
              className="pixel-btn flex items-center gap-1 px-2 py-1 text-[11px] text-[#e8d5bc]"
              title="Chia ván mới"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Ván mới</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bàn bài tây"
              className="pixel-btn p-1 text-[#e8d5bc]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Partner Row (face-down card count + mood) */}
        <div className="flex items-center justify-between gap-2 border border-[#5a3a1f] bg-[#140b06] px-2.5 py-1.5">
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#ffd48e]">
              {partnerName} · còn {partnerHand.length} lá
            </div>
            <div className="text-[10.5px] text-[#c9a67d]">
              Biểu cảm: {MOOD_LABELS_VI[partnerMood]} · Luật: 3♠ nhỏ nhất → 2♥ (Heo) lớn nhất
            </div>
          </div>
          <div className="flex shrink-0 items-center -space-x-6 overflow-hidden pr-1">
            {partnerHand.slice(0, 6).map((c) => (
              <PixelPlayingCard key={c.id} faceDown compact artUrls={artUrls} />
            ))}
          </div>
        </div>

        {/* Center Felt Table */}
        <div className="flex min-h-[104px] flex-col items-center justify-center gap-1.5 border-2 border-[#4e341c] bg-[radial-gradient(circle_at_50%_45%,#28452c_0%,#172a1a_85%)] p-2.5">
          {tableCombo ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {tableCombo.cards.map((c) => (
                  <PixelPlayingCard key={c.id} card={c} compact artUrls={artUrls} />
                ))}
              </div>
              <div className="text-[11px] font-semibold text-[#ffe8b8]">
                Trên bàn: {tableCombo.label}
              </div>
            </>
          ) : (
            <div className="text-center text-xs text-[#cce0cd]">
              Bàn trống — Bạn được quyền đánh mở vòng (1 lá, Đôi, Sám, Sảnh hoặc Tứ quý).
            </div>
          )}
        </div>

        {/* Synced Two-Way Banter */}
        <div className="space-y-1 border border-[#5a3a1f] bg-[#140b06] p-2 text-[11px]">
          <div className="text-[#f4be7d]">
            <span className="font-bold text-[#ffd791]">Bạn:</span> “{playerLine}”
          </div>
          <div className="text-[#f7ebd8]">
            <span className="font-bold text-[#ffd48e]">{partnerName}:</span> {partnerLine}
          </div>
        </div>

        {/* Winner Banner or Action Bar */}
        {matchWinner ? (
          <div className="flex flex-col gap-2 border border-[#b87b3f] bg-[#2a170c] p-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[#ffd896]">
              <Trophy className="h-4 w-4 shrink-0 text-[#ffd46e]" />
              <span>
                {matchWinner === 'player'
                  ? `Bạn thắng ván bài Tây! (+15 Xu · +1 điểm Cờ · +6% Thân Mật)`
                  : `${partnerName} về nhất ván này! (+1 điểm Cờ cho ${partnerName} · +5% Thân Mật)`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onFinishMatch(matchWinner === 'player', playerLine)}
              className="pixel-btn-primary shrink-0 px-3 py-1.5 text-xs font-bold"
            >
              Nhận kết quả & Quay lại Quán →
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#e5cba8]" data-testid="card-selection-status">
              {selectionStatus}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={turnOwner !== 'player' || tableCombo === null}
                onClick={handlePlayerPass}
                className="pixel-btn px-3 py-1 text-xs font-semibold text-[#ffe0b2] disabled:opacity-45"
              >
                Bỏ lượt
              </button>
              <button
                type="button"
                disabled={!canPlaySelected}
                onClick={handlePlayerPlay}
                className="pixel-btn-primary px-4 py-1 text-xs font-bold disabled:opacity-45"
              >
                Đánh bài ({selectedCards.length})
              </button>
            </div>
          </div>
        )}

        {/* Player Hand */}
        <div className="border-t border-[#5a3a1f] pt-2">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#cfa97c]">
            <span>Bài trên tay bạn ({playerHand.length} lá):</span>
            <span>Bấm lá bài để chọn / bỏ chọn</span>
          </div>
          <div
            className="flex flex-wrap items-end justify-center gap-1.5 py-2"
            data-testid="player-card-hand"
          >
            {playerHand.map((card) => (
              <PixelPlayingCard
                key={card.id}
                card={card}
                selected={selectedIds.has(card.id)}
                disabled={Boolean(matchWinner) || turnOwner !== 'player'}
                artUrls={artUrls}
                onClick={() => toggleCard(card.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

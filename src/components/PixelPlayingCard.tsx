import React from 'react';
import { RANK_LABEL, SUIT_SYMBOL, formatCardLabel, isRedSuit } from '../game/vietnameseCards';
import type { CardArtKey, CardRank, PlayingCard } from '../game/types';

interface PixelPlayingCardProps {
  card?: PlayingCard;
  faceDown?: boolean;
  selected?: boolean;
  compact?: boolean;
  disabled?: boolean;
  artUrls?: Partial<Record<CardArtKey, string>>;
  onClick?: () => void;
}

const ART_KEY_BY_RANK: Partial<Record<CardRank, CardArtKey>> = {
  11: 'J_D',
  12: 'Q_H',
  13: 'K_C',
  14: 'A_S',
  15: 'HEO_2',
};

const PIP_LAYOUTS: Record<number, Array<[number, number, boolean?]>> = {
  3: [
    [50, 20],
    [50, 50],
    [50, 80, true],
  ],
  4: [
    [32, 22],
    [68, 22],
    [32, 78, true],
    [68, 78, true],
  ],
  5: [
    [32, 22],
    [68, 22],
    [50, 50],
    [32, 78, true],
    [68, 78, true],
  ],
  6: [
    [32, 20],
    [68, 20],
    [32, 50],
    [68, 50],
    [32, 80, true],
    [68, 80, true],
  ],
  7: [
    [32, 20],
    [68, 20],
    [50, 35],
    [32, 50],
    [68, 50],
    [32, 80, true],
    [68, 80, true],
  ],
  8: [
    [32, 20],
    [68, 20],
    [50, 35],
    [32, 50],
    [68, 50],
    [50, 65, true],
    [32, 80, true],
    [68, 80, true],
  ],
  9: [
    [31, 18],
    [69, 18],
    [31, 39],
    [69, 39],
    [50, 50],
    [31, 61, true],
    [69, 61, true],
    [31, 82, true],
    [69, 82, true],
  ],
  10: [
    [31, 18],
    [69, 18],
    [50, 29],
    [31, 39],
    [69, 39],
    [31, 61, true],
    [69, 61, true],
    [50, 71, true],
    [31, 82, true],
    [69, 82, true],
  ],
};

export const PixelPlayingCard: React.FC<PixelPlayingCardProps> = ({
  card,
  faceDown = false,
  selected = false,
  compact = false,
  disabled = false,
  artUrls,
  onClick,
}) => {
  const sizeClass = compact
    ? 'h-[66px] w-[48px]'
    : 'h-[86px] w-[60px] sm:h-[96px] sm:w-[68px]';

  if (faceDown || !card) {
    const backUrl = artUrls?.BACK;
    return (
      <div
        className={`${sizeClass} relative shrink-0 overflow-hidden border-2 border-[#c88d4f] bg-[#2a170d] shadow-md`}
        aria-hidden="true"
      >
        {backUrl ? (
          <img
            src={backUrl}
            alt=""
            className="h-full w-full object-cover"
            style={{ imageRendering: 'pixelated' }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center border border-[#754c29] bg-[#361c10] text-xs font-bold text-[#ffd28a]">
            ✦
          </div>
        )}
      </div>
    );
  }

  const red = isRedSuit(card.suit);
  const inkColor = red ? 'text-[#b91c1c]' : 'text-[#1c130f]';
  const rankStr = RANK_LABEL[card.rank];
  const suitStr = SUIT_SYMBOL[card.suit];
  const artKey = ART_KEY_BY_RANK[card.rank];
  const artSrc = artKey ? artUrls?.[artKey] : undefined;
  const pips = PIP_LAYOUTS[card.rank];

  const cardInner = (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden border-2 bg-[#f5e7cf] transition-transform duration-150 ${
        selected
          ? '-translate-y-2.5 border-[#ffd46e] shadow-[0_6px_0_#7c4a1e,0_0_0_2px_#ffd46e]'
          : 'border-[#6f4826] shadow-[0_3px_0_#38210f]'
      }`}
    >
      {artSrc ? (
        <>
          <img
            src={artSrc}
            alt={formatCardLabel(card)}
            className="h-full w-full object-cover"
            style={{ imageRendering: 'pixelated' }}
          />
          <div
            className={`absolute top-0.5 left-0.5 flex flex-col items-center rounded-[2px] border border-[#b48a5c]/80 bg-[#f7ebd4]/95 px-1 py-0.5 leading-none ${inkColor}`}
          >
            <span className="font-mono text-[10px] font-extrabold">{rankStr}</span>
            <span className="text-[10px] leading-none">{suitStr}</span>
          </div>
          <div
            className={`absolute right-0.5 bottom-0.5 flex flex-col items-center rounded-[2px] border border-[#b48a5c]/80 bg-[#f7ebd4]/95 px-1 py-0.5 leading-none ${inkColor}`}
          >
            <span className="text-[9px] leading-none">{suitStr}</span>
            <span className="font-mono text-[9px] font-extrabold">{rankStr}</span>
          </div>
          {card.rank === 15 && (
            <span className="absolute right-0.5 top-0.5 border border-[#a16207] bg-[#fef08a]/95 px-1 text-[8px] font-extrabold text-[#713f12]">
              HEO
            </span>
          )}
        </>
      ) : (
        <div className={`relative h-full w-full p-1 ${inkColor}`}>
          {/* Top-left rank + suit */}
          <div className="flex flex-col items-center self-start leading-none" style={{ width: '16px' }}>
            <span className={`font-mono font-extrabold ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
              {rankStr}
            </span>
            <span className={compact ? 'text-[9px]' : 'text-[10px]'}>{suitStr}</span>
          </div>

          {/* Authentic geometric pips */}
          <div
            className={`pointer-events-none absolute ${
              compact ? 'inset-x-[13px] inset-y-[12px]' : 'inset-x-[16px] inset-y-[13px]'
            }`}
          >
            {pips ? (
              pips.map(([px, py, flip], idx) => (
                <span
                  key={idx}
                  className={`absolute leading-none ${
                    compact ? 'text-[8.5px]' : 'text-[10.5px]'
                  }`}
                  style={{
                    left: `${px}%`,
                    top: `${py}%`,
                    transform: `translate(-50%, -50%) ${flip ? 'rotate(180deg)' : ''}`,
                  }}
                >
                  {suitStr}
                </span>
              ))
            ) : (
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-lg">
                {suitStr}
              </span>
            )}
          </div>

          {/* Bottom-right mirrored corner */}
          <div
            className="absolute right-1 bottom-1 flex rotate-180 flex-col items-center leading-none"
            style={{ width: '16px' }}
          >
            <span className={`font-mono font-extrabold ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
              {rankStr}
            </span>
            <span className={compact ? 'text-[9px]' : 'text-[10px]'}>{suitStr}</span>
          </div>
        </div>
      )}
    </div>
  );

  if (!onClick) {
    return <div className={`${sizeClass} shrink-0`}>{cardInner}</div>;
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={formatCardLabel(card)}
      className={`${sizeClass} shrink-0 cursor-pointer bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd46e] disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {cardInner}
    </button>
  );
};

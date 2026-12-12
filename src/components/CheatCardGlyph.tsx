import React, { useEffect, useState } from 'react';
import { CHEAT_CARD_CATALOG, type CheatCardId } from '../game/diceDuelRules';
import { ANIME_IMAGES, resolveCardArtUrl } from '../game/animeAssets';

export const DiceFaceSvg: React.FC<{
  value: number;
  size?: number;
  highlight?: boolean;
}> = ({ value, size = 34, highlight = false }) => {
  const pipsMap: Record<number, Array<[number, number]>> = {
    1: [[12, 12]],
    2: [
      [7, 7],
      [17, 17],
    ],
    3: [
      [7, 7],
      [12, 12],
      [17, 17],
    ],
    4: [
      [7, 7],
      [17, 7],
      [7, 17],
      [17, 17],
    ],
    5: [
      [7, 7],
      [17, 7],
      [12, 12],
      [7, 17],
      [17, 17],
    ],
    6: [
      [7, 6.5],
      [17, 6.5],
      [7, 12],
      [17, 12],
      [7, 17.5],
      [17, 17.5],
    ],
  };

  const pips = pipsMap[Math.max(1, Math.min(6, value))] ?? pipsMap[1];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label={`Mặt xúc xắc ${value}`}
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="4.5"
        fill={highlight ? '#FEF3C7' : '#F8F4EC'}
        stroke={highlight ? '#D97706' : '#1E1B2E'}
        strokeWidth="2"
      />
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="3"
        stroke={highlight ? 'rgba(217,119,6,0.35)' : 'rgba(15,23,42,0.12)'}
        strokeWidth="1"
      />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={value === 1 ? 2.6 : 1.75}
          fill={value === 1 || value === 6 ? '#DC2626' : '#1E1B2E'}
        />
      ))}
    </svg>
  );
};

export const CheatCardGlyph: React.FC<{
  cardId: CheatCardId;
  color: string;
  size?: number;
}> = ({ cardId, color, size = 32 }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#131624" stroke="#090B12" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.3" strokeOpacity="0.85" />
      {cardId === 'cool_down' && (
        <>
          <path
            d="M12 5C9.5 8.5 7.5 11.2 7.5 13.8C7.5 16.3 9.5 18.4 12 18.4C14.5 18.4 16.5 16.3 16.5 13.8C16.5 11.2 14.5 8.5 12 5Z"
            fill={color}
            stroke="#E0F2FE"
            strokeWidth="1.2"
          />
          <path d="M9.5 13.5H14.5" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {cardId === 'curse_x15' && (
        <>
          <path d="M6.5 8L11.5 16M11.5 8L6.5 16" stroke="#F3E8FF" strokeWidth="2" strokeLinecap="round" />
          <path d="M14.5 15.5V9L13 10.3M17.5 15.5H18.2" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="16.5" cy="15.5" r="1.1" fill="#FDE047" />
        </>
      )}
      {cardId === 'soul_swap' && (
        <>
          <path d="M7 9H17L14.5 6.5" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 15H7L9.5 17.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {cardId === 'true_sight' && (
        <>
          <path
            d="M4.5 12C6.5 8.5 9.2 7 12 7C14.8 7 17.5 8.5 19.5 12C17.5 15.5 14.8 17 12 17C9.2 17 6.5 15.5 4.5 12Z"
            fill="#0C4A6E"
            stroke="#BAE6FD"
            strokeWidth="1.4"
          />
          <circle cx="12" cy="12" r="2.6" fill={color} stroke="#F8FAFC" strokeWidth="1" />
        </>
      )}
      {cardId === 'heal_talisman' && (
        <>
          <rect x="10.2" y="6" width="3.6" height="12" rx="1" fill={color} stroke="#ECFDF5" strokeWidth="1.1" />
          <rect x="6" y="10.2" width="12" height="3.6" rx="1" fill={color} stroke="#ECFDF5" strokeWidth="1.1" />
        </>
      )}
      {cardId === 'pump_opponent' && (
        <>
          <circle cx="11.5" cy="13.5" r="4.8" fill={color} stroke="#FFE4E6" strokeWidth="1.2" />
          <path d="M14.8 8.8L17.5 6M15.5 6H18V8.5" stroke="#FDE047" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {cardId === 'mirror_shield' && (
        <>
          <path
            d="M12 5L17.5 7.5V12.2C17.5 15.6 15.1 18.2 12 19.3C8.9 18.2 6.5 15.6 6.5 12.2V7.5L12 5Z"
            fill="#0F766E"
            stroke="#CCFBF1"
            strokeWidth="1.4"
          />
          <path d="M12 7.2V16.8" stroke="#5EEAD4" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
      {cardId === 'steal_card' && (
        <>
          <rect x="7" y="6.5" width="7" height="10" rx="1.5" transform="rotate(-10 7 6.5)" fill="#FEF3C7" stroke={color} strokeWidth="1.4" />
          <path d="M12 13L18 16.5" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {(cardId === 'loaded_high' || cardId === 'calm_low') && (
        <>
          <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="#FEF3C7" stroke={color} strokeWidth="1.6" />
          <circle cx="9.5" cy="9.5" r="1.2" fill={cardId === 'loaded_high' ? '#B91C1C' : '#0F766E'} />
          <circle cx="14.5" cy="14.5" r="1.2" fill={cardId === 'loaded_high' ? '#B91C1C' : '#0F766E'} />
          {cardId === 'loaded_high' && <circle cx="12" cy="12" r="1.2" fill="#B91C1C" />}
        </>
      )}
      {cardId === 'force_roll' && (
        <>
          <path d="M7 9.5A5.5 5.5 0 0 1 17 9.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M15.5 7L17.5 9.8L14.5 10.5" stroke="#FFE4E6" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M17 14.5A5.5 5.5 0 0 1 7 14.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {cardId === 'freeze_turn' && (
        <>
          <path d="M12 5.5V18.5M6.5 8.8L17.5 15.2M17.5 8.8L6.5 15.2" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2" fill="#E0F2FE" />
        </>
      )}
    </svg>
  );
};

export const CheatCardArtwork: React.FC<{
  cardId: CheatCardId;
  className?: string;
}> = ({ cardId, className = '' }) => {
  const def = CHEAT_CARD_CATALOG[cardId];
  const [artUrl, setArtUrl] = useState<string>(ANIME_IMAGES.cardEmblem);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let active = true;
    setImgError(false);
    resolveCardArtUrl(cardId).then((url) => {
      if (active) setArtUrl(url);
    });
    return () => {
      active = false;
    };
  }, [cardId]);

  if (imgError) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden ${className}`}
        style={{
          background: `radial-gradient(circle at 50% 35%, ${def.accentColor}44, #0f1322 78%)`,
        }}
      >
        <CheatCardGlyph cardId={cardId} color={def.accentColor} size={46} />
      </div>
    );
  }

  return (
    <img
      src={artUrl}
      alt={def.name}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`object-cover ${className}`}
    />
  );
};

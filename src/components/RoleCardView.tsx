import React from 'react';
import { ROLE_DEFINITIONS } from '../game/werewolfEngine';
import type { RoleId } from '../game/werewolfTypes';

interface RoleCardViewProps {
  role: RoleId;
  artUrl?: string;
  cardBackUrl?: string;
  faceDown?: boolean;
  onClick?: () => void;
  compact?: boolean;
  showDescription?: boolean;
}

export const RoleCardView: React.FC<RoleCardViewProps> = ({
  role,
  artUrl,
  cardBackUrl,
  faceDown = false,
  onClick,
  compact = false,
  showDescription = true,
}) => {
  const def = ROLE_DEFINITIONS[role];
  const displayUrl = faceDown ? cardBackUrl : artUrl;

  const content = (
    <div
      className={`gothic-card-frame relative flex flex-col overflow-hidden rounded-xl transition-transform duration-200 ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      } ${compact ? 'w-32' : 'w-44'}`}
    >
      <div className={`relative w-full overflow-hidden bg-[#121622] ${compact ? 'aspect-[4/4.3]' : 'aspect-[4/4.6]'}`}>
        {displayUrl ? (
          <img
            src={displayUrl}
            alt={faceDown ? 'Mặt sau lá bài Ma Sói' : `Lá bài ${def.nameVi}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#181e2c] text-[#d8a657]">
            <svg viewBox="0 0 24 24" className="h-10 w-10 fill-current opacity-70" aria-hidden="true">
              <path d="M12 2a9.93 9.93 0 0 0-7.07 2.93A10 10 0 1 0 19.07 19.07 9.93 9.93 0 0 0 12 2Zm0 16a6 6 0 1 1 0-12 6 6 0 0 1 0 12Z" />
            </svg>
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0d1018] via-[#0d1018]/60 to-transparent"
          aria-hidden="true"
        />
      </div>

      <div className={compact ? 'px-2.5 pb-2.5 pt-1.5 text-left' : 'px-3 pb-3 pt-2 text-left'}>
        {faceDown ? (
          <div>
            <p className="font-display text-base font-bold tracking-wide text-[#d8a657]">
              Ẩn Vai Trò
            </p>
            <p className="mt-0.5 text-[11px] text-[#a7b0c2]">
              Nhấn để lật xem bài
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <h3
                className={`font-display font-bold tracking-wide text-[#f4ede0] ${
                  compact ? 'text-base' : 'text-lg'
                }`}
              >
                {def.nameVi}
              </h3>
              <span
                className="text-[11px] font-semibold"
                style={{ color: def.accentHex }}
              >
                {def.team === 'WEREWOLVES' ? 'Phe Sói' : 'Phe Dân'}
              </span>
            </div>
            {showDescription && (
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#b9c1d1]">
                {def.shortDesc}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={faceDown ? 'Lật xem lá bài bí mật của bạn' : `Úp lá bài ${def.nameVi}`}
        className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8a657]"
      >
        {content}
      </button>
    );
  }

  return content;
};

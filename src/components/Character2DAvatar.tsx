import React, { useEffect, useRef } from 'react';
import type { AvatarId } from '../game/diceDuelRules';
import { drawCharacter2D, type CharacterMood } from '../game/character2DRenderer';

interface Character2DAvatarProps {
  avatarId: AvatarId;
  lookX?: number;
  lookY?: number;
  mood?: CharacterMood;
  size?: number;
  className?: string;
}

export const Character2DAvatar: React.FC<Character2DAvatarProps> = ({
  avatarId,
  lookX = 0,
  lookY = 0,
  mood = 'idle',
  size = 88,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Subtle soft warm circular backdrop
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.08, size * 0.5, size * 0.5, size * 0.6);
    bg.addColorStop(0, '#2A334D');
    bg.addColorStop(1, '#141929');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    drawCharacter2D(ctx, {
      avatarId,
      x: size * 0.5,
      y: size * 0.54,
      radius: size * 0.31,
      lookX,
      lookY,
      mood,
      blink: 0,
      isCurrentTurn: false,
      elapsed: 0.4,
    });
  }, [avatarId, lookX, lookY, mood, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block ${className}`}
      aria-hidden="true"
    />
  );
};

import React, { useEffect, useRef } from 'react';

export type AmbientMode = 'title' | 'night' | 'day' | 'vote';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  life: number;
  maxLife: number;
}

const POOL_SIZE = 38;

export const AmbientCanvas: React.FC<{
  mode: AmbientMode;
  paused?: boolean;
  className?: string;
}> = ({ mode, paused = false, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<AmbientMode>(mode);
  const pausedRef = useRef<boolean>(paused);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const particles: Particle[] = Array.from({ length: POOL_SIZE }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.015,
      vy: -0.015 - Math.random() * 0.025,
      size: 1.5 + (i % 3) * 1.1,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      life: Math.random() * 6,
      maxLife: 4 + Math.random() * 4,
    }));

    let width = 1;
    let height = 1;
    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    updateSize();
    const resizeObs = new ResizeObserver(updateSize);
    resizeObs.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      if (pausedRef.current || document.hidden) return;
      const dt = Math.min(rawDt, 0.05);

      ctx.clearRect(0, 0, width, height);

      const curMode = modeRef.current;
      const centerX = width * 0.5;
      const centerY = height * 0.5;

      // Subtle radial campfire glow in-game
      if (curMode !== 'title') {
        const pulse = reducedMotion ? 1 : 0.92 + Math.sin(now * 0.004) * 0.08;
        const radius = Math.min(width, height) * 0.26 * pulse;
        const grad = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, radius);
        if (curMode === 'night') {
          grad.addColorStop(0, 'rgba(255, 136, 48, 0.28)');
          grad.addColorStop(0.5, 'rgba(201, 49, 56, 0.08)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          grad.addColorStop(0, 'rgba(255, 198, 110, 0.24)');
          grad.addColorStop(0.6, 'rgba(216, 166, 87, 0.06)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      if (reducedMotion) return;

      for (let i = 0; i < POOL_SIZE; i++) {
        const p = particles[i];
        p.life += dt;
        p.x += p.vx * dt + Math.sin(now * 0.0012 + p.phase) * 0.006 * dt;
        p.y += p.vy * dt;

        if (p.life >= p.maxLife || p.y < -0.05 || p.x < -0.05 || p.x > 1.05) {
          p.life = 0;
          if (curMode === 'title') {
            p.x = Math.random();
            p.y = 0.2 + Math.random() * 0.8;
            p.vy = -0.012 - Math.random() * 0.018;
          } else {
            p.x = 0.42 + (Math.random() - 0.5) * 0.16;
            p.y = 0.56 + (Math.random() - 0.5) * 0.1;
            p.vy = -0.04 - Math.random() * 0.06;
          }
          p.vx = (Math.random() - 0.5) * 0.03;
        }

        const lifeRatio = p.life / p.maxLife;
        const fade = Math.sin(lifeRatio * Math.PI);
        const alpha = Math.max(0, Math.min(1, p.alpha * fade));

        const px = p.x * width;
        const py = p.y * height;

        if (curMode === 'night') {
          ctx.fillStyle = i % 3 === 0 ? `rgba(235, 76, 76, ${alpha})` : `rgba(255, 174, 82, ${alpha})`;
        } else if (curMode === 'day') {
          ctx.fillStyle = `rgba(246, 214, 146, ${alpha * 0.85})`;
        } else if (curMode === 'vote') {
          ctx.fillStyle = `rgba(240, 128, 72, ${alpha})`;
        } else {
          ctx.fillStyle = i % 2 === 0 ? `rgba(216, 166, 87, ${alpha * 0.75})` : `rgba(176, 198, 232, ${alpha * 0.6})`;
        }

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
};

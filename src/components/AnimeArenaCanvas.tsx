import React, { useEffect, useRef } from 'react';
import {
  BUST_LIMIT,
  CHEAT_CARD_CATALOG,
  type SanitizedMatchView,
  type SanitizedPlayerView,
} from '../game/diceDuelRules';
import { drawCharacter2D, type CharacterMood } from '../game/character2DRenderer';

interface AnimeArenaCanvasProps {
  view: SanitizedMatchView;
}

interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

interface SeatCoords {
  x: number;
  y: number;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function draw2DDie(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  value: number | null,
  angle: number,
  scaleX: number,
  scaleY: number,
  glowTint: 'gold' | 'crimson' | 'violet',
  glowAlpha: number
): void {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scaleX, scaleY);

  const strokeCol =
    glowTint === 'violet' ? '#A855F7' : glowTint === 'crimson' ? '#F43F5E' : '#F59E0B';

  if (glowAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = glowAlpha * 0.45;
    drawRoundedRectPath(ctx, -half - 5, -half - 5, size + 10, size + 10, size * 0.25);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }

  // Crisp 2D drop shadow on felt
  drawRoundedRectPath(ctx, -half + 3, -half + 5, size, size, size * 0.22);
  ctx.fillStyle = 'rgba(12, 16, 20, 0.55)';
  ctx.fill();

  // Ivory die face with bold 2D ink outline
  drawRoundedRectPath(ctx, -half, -half, size, size, size * 0.22);
  ctx.fillStyle = value === null ? '#FEF3C7' : '#FFFDF7';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#181424';
  ctx.stroke();

  // Inner bevel
  drawRoundedRectPath(ctx, -half + 4, -half + 4, size - 8, size - 8, size * 0.15);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(24, 20, 36, 0.18)';
  ctx.stroke();

  if (value === null) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(size * 0.56)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#D97706';
    ctx.fillText('?', 0, 2);
    ctx.restore();
    return;
  }

  const off = size * 0.24;
  const pipMap: Record<number, Array<[number, number]>> = {
    1: [[0, 0]],
    2: [
      [-off, -off],
      [off, off],
    ],
    3: [
      [-off, -off],
      [0, 0],
      [off, off],
    ],
    4: [
      [-off, -off],
      [off, -off],
      [-off, off],
      [off, off],
    ],
    5: [
      [-off, -off],
      [off, -off],
      [0, 0],
      [-off, off],
      [off, off],
    ],
    6: [
      [-off, -off * 1.05],
      [off, -off * 1.05],
      [-off, 0],
      [off, 0],
      [-off, off * 1.05],
      [off, off * 1.05],
    ],
  };

  const pips = pipMap[Math.max(1, Math.min(6, value))] ?? pipMap[1];
  for (const [px, py] of pips) {
    ctx.beginPath();
    ctx.arc(px, py, value === 1 ? size * 0.13 : size * 0.088, 0, Math.PI * 2);
    ctx.fillStyle = value === 1 || value === 6 ? '#E11D48' : '#181424';
    ctx.fill();
  }

  ctx.restore();
}

function getTabletopLayout(
  totalPlayers: number,
  oppCount: number,
  width: number,
  height: number
): {
  selfPos: SeatCoords;
  oppPositions: SeatCoords[];
  diePos: SeatCoords;
  tableCenter: SeatCoords;
  tableRx: number;
  tableRy: number;
} {
  const isCompact = width < 768;

  if (totalPlayers <= 2) {
    const cy = height * (isCompact ? 0.43 : 0.46);
    return {
      selfPos: { x: width * (isCompact ? 0.2 : 0.24), y: cy },
      oppPositions: [{ x: width * (isCompact ? 0.8 : 0.76), y: cy }],
      diePos: { x: width * 0.5, y: cy + 6 },
      tableCenter: { x: width * 0.5, y: cy + 20 },
      tableRx: width * (isCompact ? 0.24 : 0.21),
      tableRy: height * (isCompact ? 0.13 : 0.16),
    };
  }

  if (totalPlayers === 3) {
    return {
      selfPos: { x: width * (isCompact ? 0.2 : 0.24), y: height * (isCompact ? 0.49 : 0.52) },
      oppPositions: [
        { x: width * 0.5, y: height * (isCompact ? 0.255 : 0.275) },
        { x: width * (isCompact ? 0.8 : 0.76), y: height * (isCompact ? 0.49 : 0.52) },
      ],
      diePos: { x: width * 0.5, y: height * (isCompact ? 0.46 : 0.48) },
      tableCenter: { x: width * 0.5, y: height * (isCompact ? 0.46 : 0.48) },
      tableRx: width * (isCompact ? 0.26 : 0.22),
      tableRy: height * (isCompact ? 0.13 : 0.145),
    };
  }

  // 4 Players sitting around the 2D table looking across at each other
  const opps: SeatCoords[] = [
    { x: width * (isCompact ? 0.36 : 0.38), y: height * (isCompact ? 0.255 : 0.275) },
    { x: width * (isCompact ? 0.64 : 0.62), y: height * (isCompact ? 0.255 : 0.275) },
    { x: width * (isCompact ? 0.85 : 0.81), y: height * (isCompact ? 0.46 : 0.5) },
  ];
  return {
    selfPos: { x: width * (isCompact ? 0.15 : 0.19), y: height * (isCompact ? 0.46 : 0.5) },
    oppPositions: opps.slice(0, oppCount),
    diePos: { x: width * 0.5, y: height * (isCompact ? 0.45 : 0.48) },
    tableCenter: { x: width * 0.5, y: height * (isCompact ? 0.45 : 0.48) },
    tableRx: width * (isCompact ? 0.3 : 0.26),
    tableRy: height * (isCompact ? 0.135 : 0.15),
  };
}

export const AnimeArenaCanvas: React.FC<AnimeArenaCanvasProps> = ({ view }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const viewRef = useRef<SanitizedMatchView>(view);
  viewRef.current = view;

  const animRef = useRef({
    lastRollTick: view.lastRollEvent?.tick ?? 0,
    lastCardTick: view.lastCardEvent?.tick ?? 0,
    diceAnimating: false,
    diceAnimTime: 0,
    displayedRollFace: (view.lastRollEvent?.isFaceHiddenToViewer
      ? null
      : view.lastRollEvent?.rawFace ?? 6) as number | null,
    displayedFaceHidden: view.lastRollEvent?.isFaceHiddenToViewer ?? false,
    displayedRollerId: view.lastRollEvent?.playerId ?? '',
    displayedCurseX15: false,
    hitstopTimer: 0,
    trauma: 0,
    lungeByPlayer: {} as Record<string, number>,
    waveByPlayer: {} as Record<string, number>,
    moodOverrideUntil: {} as Record<string, { mood: CharacterMood; until: number }>,
    callouts: [] as FloatingCallout[],
  });

  useEffect(() => {
    const ev = view.lastRollEvent;
    if (!ev || ev.tick === animRef.current.lastRollTick) return;
    const st = animRef.current;
    st.lastRollTick = ev.tick;
    st.diceAnimating = true;
    st.diceAnimTime = 0;
    st.displayedFaceHidden = ev.isFaceHiddenToViewer || ev.rawFace === null;
    st.displayedRollFace = st.displayedFaceHidden ? null : ev.rawFace;
    st.displayedRollerId = ev.playerId;
    st.displayedCurseX15 = ev.curseX15Triggered;
    st.lungeByPlayer[ev.playerId] = 14;
    st.waveByPlayer[ev.playerId] = 1;

    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 1280;
    const h = canvas ? canvas.clientHeight : 720;
    const { selfPos, oppPositions, diePos } = getTabletopLayout(
      view.allPlayersOrdered.length,
      view.opponents.length,
      w,
      h
    );
    const posMap: Record<string, SeatCoords> = { [view.self.id]: selfPos };
    view.opponents.forEach((o, i) => {
      if (oppPositions[i]) posMap[o.id] = oppPositions[i];
    });
    const actorPos = posMap[ev.playerId] ?? diePos;

    setTimeout(() => {
      st.hitstopTimer = ev.bustedEliminated || ev.curseX15Triggered ? 0.055 : 0.025;
      st.trauma = ev.bustedEliminated ? 0.75 : ev.curseX15Triggered ? 0.55 : 0.28;

      const isHiddenFace = ev.isFaceHiddenToViewer || ev.rawFace === null;
      st.callouts.push({
        x: diePos.x,
        y: diePos.y - 34,
        vy: -14,
        text: isHiddenFace
          ? ev.curseX15Triggered
            ? 'ĐÃ TUNG (x1,5 · ẨN SỐ)!'
            : 'ĐÃ TUNG! (ẨN MẶT)'
          : ev.curseX15Triggered
            ? `MẶT ${ev.rawFace} x1,5 → +${ev.effectiveDelta}!`
            : `+${ev.effectiveDelta} ĐIỂM`,
        color: isHiddenFace ? '#FBBF24' : ev.curseX15Triggered ? '#C084FC' : '#FDE047',
        life: 0,
        maxLife: 1.35,
        scale: ev.curseX15Triggered ? 1.15 : 1.0,
      });

      const nowMs = performance.now();
      if (ev.enteredOver20Rescue) {
        st.moodOverrideUntil[ev.playerId] = { mood: 'panic', until: nowMs + 2200 };
        st.callouts.push({
          x: (actorPos.x + diePos.x) * 0.5,
          y: actorPos.y + 42,
          vy: -24,
          text: 'NGUY CẤP (>20)! CHỈ ĐỐI THỦ THẤY!',
          color: '#FB923C',
          life: 0,
          maxLife: 1.6,
          scale: 1.02,
        });
      } else if (ev.bustedEliminated) {
        st.moodOverrideUntil[ev.playerId] = { mood: 'eliminated', until: nowMs + 3000 };
        st.callouts.push({
          x: (actorPos.x + diePos.x) * 0.5,
          y: actorPos.y + 42,
          vy: -24,
          text: 'BỊ LOẠI (>20)!',
          color: '#F43F5E',
          life: 0,
          maxLife: 1.65,
          scale: 1.15,
        });
      }
    }, 520);
  }, [view.lastRollEvent, view.allPlayersOrdered.length, view.opponents, view.self.id]);

  useEffect(() => {
    const ev = view.lastCardEvent;
    if (!ev || ev.tick === animRef.current.lastCardTick) return;
    const st = animRef.current;
    st.lastCardTick = ev.tick;
    st.lungeByPlayer[ev.actorId] = 14;
    st.waveByPlayer[ev.actorId] = 1;
    st.trauma = Math.max(st.trauma, 0.3);

    const nowMs = performance.now();
    st.moodOverrideUntil[ev.actorId] = { mood: 'smug', until: nowMs + 2000 };
    if (ev.targetId !== ev.actorId) {
      st.moodOverrideUntil[ev.targetId] = { mood: 'shocked', until: nowMs + 2000 };
    }

    const canvas = canvasRef.current;
    const w = canvas ? canvas.clientWidth : 1280;
    const h = canvas ? canvas.clientHeight : 720;
    const { selfPos, oppPositions, diePos } = getTabletopLayout(
      view.allPlayersOrdered.length,
      view.opponents.length,
      w,
      h
    );
    const posMap: Record<string, SeatCoords> = { [view.self.id]: selfPos };
    view.opponents.forEach((o, i) => {
      if (oppPositions[i]) posMap[o.id] = oppPositions[i];
    });
    const targetPos = posMap[ev.targetId] ?? diePos;
    const def = CHEAT_CARD_CATALOG[ev.cardId];

    // Spawn card callout over the open felt between target and center die so character faces & scoreboards stay clean
    st.callouts.push({
      x: targetPos.x * 0.45 + diePos.x * 0.55,
      y: targetPos.y * 0.4 + diePos.y * 0.6 - 18,
      vy: -28,
      text: ev.reflected ? `PHẢN ĐÒN! ${def.name}` : def.name,
      color: ev.reflected ? '#2DD4BF' : def.accentColor,
      life: 0,
      maxLife: 1.45,
      scale: 0.96,
    });
  }, [view.lastCardEvent, view.allPlayersOrdered.length, view.opponents, view.self.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let bgCacheCanvas: HTMLCanvasElement | null = null;
    const buildBgCache = (w: number, h: number) => {
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(w));
      off.height = Math.max(1, Math.round(h));
      const bctx = off.getContext('2d');
      if (!bctx) return off;

      // Cozy warm 2D tavern wooden parlor floor
      const grad = bctx.createRadialGradient(w * 0.5, h * 0.42, h * 0.08, w * 0.5, h * 0.45, w * 0.78);
      grad.addColorStop(0, '#362922');
      grad.addColorStop(0.65, '#221A18');
      grad.addColorStop(1, '#141118');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, w, h);

      // Subtle crisp 2D wood plank lines
      bctx.strokeStyle = 'rgba(15, 10, 10, 0.25)';
      bctx.lineWidth = 1.5;
      const plankStep = 56;
      for (let py = 0; py < h; py += plankStep) {
        bctx.beginPath();
        bctx.moveTo(0, py);
        bctx.lineTo(w, py);
        bctx.stroke();
      }
      return off;
    };

    const POOL_SIZE = 72;
    const sparks: SparkParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      rot: 0,
      vrot: 0,
      alpha: 1,
      color: '#FBBF24',
      life: 0,
      maxLife: 0.5,
    }));
    let poolCursor = 0;

    const spawnBurst = (cx: number, cy: number, count: number, color: string) => {
      for (let i = 0; i < count; i++) {
        const p = sparks[poolCursor % POOL_SIZE];
        poolCursor = (poolCursor + 1) % POOL_SIZE;
        const angle = Math.random() * Math.PI * 2;
        const speed = 75 + Math.random() * 170;
        p.active = true;
        p.x = cx;
        p.y = cy;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 30;
        p.size = 3 + Math.random() * 3.5;
        p.rot = angle;
        p.vrot = (Math.random() - 0.5) * 6;
        p.alpha = 1;
        p.color = color;
        p.life = 0;
        p.maxLife = 0.45 + Math.random() * 0.3;
      }
    };

    let width = container.clientWidth || 1280;
    let height = container.clientHeight || 720;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = container.clientWidth || 1280;
      height = container.clientHeight || 720;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCacheCanvas = null;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let prevBurstTick = -1;

    const renderFrame = (now: number) => {
      const rawDt = (now - prevTime) / 1000;
      prevTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const st = animRef.current;
      const curView = viewRef.current;

      let simDt = dt;
      if (st.hitstopTimer > 0) {
        st.hitstopTimer = Math.max(0, st.hitstopTimer - dt);
        simDt = 0;
      }
      elapsed += simDt;

      st.trauma = Math.max(0, st.trauma - dt * 2.1);
      for (const pid of Object.keys(st.lungeByPlayer)) {
        st.lungeByPlayer[pid] = Math.max(0, st.lungeByPlayer[pid] - dt * 52);
      }
      for (const pid of Object.keys(st.waveByPlayer)) {
        st.waveByPlayer[pid] = Math.max(0, st.waveByPlayer[pid] - dt * 1.8);
      }

      if (st.diceAnimating) {
        st.diceAnimTime += simDt;
        if (st.diceAnimTime >= 1.1) {
          st.diceAnimating = false;
        }
      }

      const shakeMag = st.trauma * st.trauma * 12;
      const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
      const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

      ctx.save();
      ctx.clearRect(0, 0, width, height);
      ctx.translate(shakeX, shakeY);

      if (!bgCacheCanvas) {
        bgCacheCanvas = buildBgCache(width, height);
      }
      ctx.drawImage(bgCacheCanvas, 0, 0, width, height);

      const totalPlayers = curView.allPlayersOrdered.length;
      const { selfPos, oppPositions, diePos, tableCenter, tableRx, tableRy } = getTabletopLayout(
        totalPlayers,
        curView.opponents.length,
        width,
        height
      );

      if (curView.lastRollEvent && curView.lastRollEvent.tick !== prevBurstTick && !st.diceAnimating) {
        prevBurstTick = curView.lastRollEvent.tick;
        spawnBurst(
          diePos.x,
          diePos.y,
          16,
          curView.lastRollEvent.curseX15Triggered ? '#C084FC' : '#FBBF24'
        );
      }

      // Draw Back-Row Players BEFORE the Tabletop Rim so characters sit behind the table!
      const isCompact = width < 768;
      const charRadius =
        totalPlayers >= 4
          ? isCompact
            ? Math.min(24, width * 0.058)
            : Math.min(39, width * 0.03)
          : totalPlayers === 3
            ? isCompact
              ? Math.min(26, width * 0.065)
              : Math.min(42, width * 0.033)
            : isCompact
              ? Math.min(30, width * 0.075)
              : Math.min(46, width * 0.036);

      const seatList: Array<{ p: SanitizedPlayerView; pos: SeatCoords; isSelf: boolean }> = [
        { p: curView.self, pos: selfPos, isSelf: true },
        ...curView.opponents.map((opp, idx) => ({
          p: opp,
          pos: oppPositions[idx] ?? tableCenter,
          isSelf: false,
        })),
      ];

      // Find current turn position so everyone looks at whoever is acting!
      const turnSeat =
        seatList.find((s) => s.p.id === curView.currentTurnPlayerId) ?? seatList[0];

      const computeLookVector = (
        me: SanitizedPlayerView,
        myPos: SeatCoords
      ): { lx: number; ly: number } => {
        // When die is spinning, every player watches the die!
        let target: SeatCoords = diePos;

        if (!st.diceAnimating) {
          if (curView.lastCardEvent && st.moodOverrideUntil[me.id]?.until > now) {
            const ev = curView.lastCardEvent;
            const otherId = me.id === ev.actorId ? ev.targetId : ev.actorId;
            const found = seatList.find((s) => s.p.id === otherId);
            if (found) target = found.pos;
          } else if (curView.currentTurnPlayerId === me.id) {
            // Active player looks across the table at opposite opponent!
            const aliveOthers = seatList.filter((s) => s.p.id !== me.id && s.p.status !== 'eliminated');
            if (aliveOthers.length > 0) {
              // Pick farthest/across opponent
              let best = aliveOthers[0];
              let bestDist = 0;
              for (const cand of aliveOthers) {
                const d = Math.hypot(cand.pos.x - myPos.x, cand.pos.y - myPos.y);
                if (d > bestDist) {
                  bestDist = d;
                  best = cand;
                }
              }
              target = best.pos;
            }
          } else if (turnSeat && turnSeat.p.id !== me.id) {
            // Other players look directly at the player taking their turn!
            target = turnSeat.pos;
          }
        }

        const dx = target.x - myPos.x;
        const dy = target.y - myPos.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        return { lx: dx / dist, ly: dy / dist };
      };

      const computeMood = (p: SanitizedPlayerView, isSelf: boolean): CharacterMood => {
        if (p.status === 'eliminated' || p.status === 'knocked_out') return 'eliminated';
        const override = st.moodOverrideUntil[p.id];
        if (override && override.until > now) return override.mood;
        // Player in critical >20 danger does not know they are in danger; only opponents see panic!
        if (!isSelf && (p.status === 'over20_rescue' || p.isOver20Warning)) return 'panic';
        if (p.status === 'stopped') return 'stopped';
        if (
          !isSelf &&
          p.visibleTableScore !== null &&
          p.visibleTableScore >= 17 &&
          p.visibleTableScore <= BUST_LIMIT
        ) {
          return 'nervous';
        }
        if (st.diceAnimating && st.displayedRollerId === p.id) return 'rolling';
        return 'idle';
      };

      // Draw Top-row seats FIRST (behind tabletop), then Tabletop, then Side-front seats (on top of rim edges!)
      const topSeats = seatList.filter((s) => s.pos.y < tableCenter.y - tableRy * 0.25);
      const frontSeats = seatList.filter((s) => s.pos.y >= tableCenter.y - tableRy * 0.25);

      const renderSeatCharacter = (entry: {
        p: SanitizedPlayerView;
        pos: SeatCoords;
        isSelf: boolean;
      }) => {
        const { p, pos, isSelf } = entry;
        const isCurrentTurn =
          curView.phase === 'active' && curView.currentTurnPlayerId === p.id;
        const { lx, ly } = computeLookVector(p, pos);
        const mood = computeMood(p, isSelf);
        const lunge = st.lungeByPlayer[p.id] ?? 0;
        const wave = st.waveByPlayer[p.id] ?? 0;

        const cx = pos.x + lx * lunge;
        const cy = pos.y + Math.sin(elapsed * 2.4 + p.seatIndex * 1.4) * 2.8 + ly * lunge * 0.4;

        // Blink timer staggered per seat
        const blinkPhase = (elapsed + p.seatIndex * 1.15) % 4.2;
        const blink = blinkPhase > 4.02 ? 1 : 0;

        if (isCurrentTurn) {
          ctx.save();
          ctx.strokeStyle =
            p.status === 'over20_rescue'
              ? 'rgba(251, 146, 60, 0.85)'
              : 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(
            cx,
            cy + charRadius * 0.15,
            charRadius * 1.28 + Math.sin(elapsed * 5) * 3,
            charRadius * 1.22 + Math.sin(elapsed * 5) * 3,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        drawCharacter2D(ctx, {
          avatarId: p.avatarId,
          x: cx,
          y: cy,
          radius: charRadius,
          lookX: lx,
          lookY: ly,
          mood,
          blink,
          isCurrentTurn,
          handWave: wave,
          elapsed,
        });
      };

      // 1. Back-row characters behind the 2D table
      topSeats.forEach(renderSeatCharacter);

      // 2. Central 2D Wooden & Green Felt Tabletop
      ctx.save();
      // Drop shadow under table
      ctx.beginPath();
      ctx.ellipse(tableCenter.x, tableCenter.y + 14, tableRx + 24, tableRy + 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 6, 12, 0.48)';
      ctx.fill();

      // Warm oak wooden rim
      ctx.beginPath();
      ctx.ellipse(tableCenter.x, tableCenter.y, tableRx + 20, tableRy + 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#7C4A2B';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#181424';
      ctx.stroke();

      // Inner wooden highlight bevel
      ctx.beginPath();
      ctx.ellipse(tableCenter.x, tableCenter.y - 2, tableRx + 11, tableRy + 8, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#A86E44';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Crisp 2D Green-Teal Dice Mat Felt
      ctx.beginPath();
      ctx.ellipse(tableCenter.x, tableCenter.y, tableRx, tableRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#145843';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#181424';
      ctx.stroke();

      // Subtle golden dice ring in the center of the felt
      ctx.beginPath();
      ctx.ellipse(diePos.x, diePos.y + 4, tableRx * 0.42, tableRy * 0.44, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // 3. Side/Front characters leaning around the 2D table
      frontSeats.forEach(renderSeatCharacter);

      // 4. Overhead Scoreboards + Clean Name/HP Pills (drawn ABOVE characters so always legible!)
      seatList.forEach((entry) => {
        const { p, pos, isSelf } = entry;
        const isCurrentTurn =
          curView.phase === 'active' && curView.currentTurnPlayerId === p.id;
        const { lx, ly } = computeLookVector(p, pos);
        const lunge = st.lungeByPlayer[p.id] ?? 0;
        const cx = pos.x + lx * lunge;
        const cy = pos.y + Math.sin(elapsed * 2.4 + p.seatIndex * 1.4) * 2.8 + ly * lunge * 0.4;

        // Nameplate & 25+ Vitality HP bar cleanly below character hands
        const plateW = totalPlayers >= 4 ? (isCompact ? 86 : 132) : isCompact ? 98 : 146;
        const plateH = isCompact ? 30 : 34;
        const plateX = cx - plateW / 2;
        const plateY = cy + charRadius * 1.18;

        ctx.save();
        drawRoundedRectPath(ctx, plateX, plateY, plateW, plateH, 9);
        ctx.fillStyle = isSelf ? 'rgba(30, 18, 32, 0.94)' : 'rgba(17, 24, 39, 0.94)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = isCurrentTurn ? '#FBBF24' : isSelf ? '#F43F5E' : '#475569';
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = `800 ${isCompact ? 10 : 12}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(isSelf ? `${p.name} (Bạn)` : p.name, cx, plateY + 13);

        const hpBarW = plateW - 18;
        const hpBarX = plateX + 9;
        const hpBarY = plateY + plateH - 11;
        const hpRatio = Math.max(0, Math.min(1, p.points / Math.max(1, p.maxPoints)));
        drawRoundedRectPath(ctx, hpBarX, hpBarY, hpBarW, 5, 2.5);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fill();
        drawRoundedRectPath(ctx, hpBarX, hpBarY, hpBarW * hpRatio, 5, 2.5);
        ctx.fillStyle = hpRatio > 0.5 ? '#10B981' : hpRatio > 0.25 ? '#F59E0B' : '#EF4444';
        ctx.fill();
        ctx.restore();

        // Compact HP numbers + Status Badges below nameplate
        const badges: Array<{ label: string; color: string }> = [
          { label: `HP ${p.points}/${p.maxPoints}`, color: '#CBD5E1' },
        ];
        if (isCurrentTurn) badges.push({ label: 'ĐANG LƯỢT', color: '#FDE047' });
        if (!isSelf && p.status === 'over20_rescue') badges.push({ label: 'NGUY CẤP (>20)', color: '#FB923C' });
        if (p.status === 'stopped') badges.push({ label: 'ĐÃ DỪNG', color: '#34D399' });
        if (p.status === 'eliminated') badges.push({ label: 'BỊ LOẠI', color: '#F87171' });
        if (p.curseX15Active) badges.push({ label: 'NGUYỀN x1,5', color: '#C084FC' });
        if (p.mirrorShieldActive) badges.push({ label: 'KHIÊN PHẢN', color: '#2DD4BF' });
        if (p.frozenTurns > 0) badges.push({ label: 'ĐÓNG BĂNG', color: '#60A5FA' });

        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = `700 ${isCompact ? 9 : 10.5}px "Plus Jakarta Sans", sans-serif`;
        badges.slice(0, 3).forEach((b, idx) => {
          ctx.fillStyle = b.color;
          ctx.fillText(b.label, cx, plateY + plateH + 13 + idx * 13);
        });
        ctx.restore();

        // OVERHEAD SCOREBOARD suspended right above each 2D head!
        const boardW = totalPlayers >= 4 ? (isCompact ? 92 : 148) : isCompact ? 108 : 162;
        const boardH = isCompact ? 42 : 52;
        const boardX = cx - boardW / 2;
        const headTopY = cy - charRadius * 1.1;
        const boardY = Math.max(
          54,
          headTopY - boardH - (isCompact ? 8 : 12) + Math.sin(elapsed * 2.6 + p.seatIndex) * 1.8
        );

        ctx.save();
        ctx.strokeStyle = p.isTableScoreHidden ? '#F59E0B' : '#A855F7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, headTopY);
        ctx.lineTo(cx, boardY + boardH);
        ctx.stroke();

        drawRoundedRectPath(ctx, boardX, boardY, boardW, boardH, 10);
        ctx.fillStyle = p.isTableScoreHidden ? 'rgba(31, 20, 24, 0.96)' : 'rgba(15, 22, 36, 0.96)';
        ctx.fill();
        ctx.lineWidth = 2.4;
        const over20 =
          !isSelf &&
          (p.isOver20Warning || (p.visibleTableScore !== null && p.visibleTableScore > BUST_LIMIT));
        ctx.strokeStyle =
          p.status === 'eliminated'
            ? '#EF4444'
            : over20
              ? '#FB923C'
              : p.isTableScoreHidden
                ? '#F59E0B'
                : p.trueSightTurns > 0
                  ? '#38BDF8'
                  : '#A855F7';
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = `700 ${isCompact ? 8 : 9.5}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = over20
          ? '#FDBA74'
          : p.isTableScoreHidden
            ? '#FDE68A'
            : '#DDD6FE';

        const headerTxt = isSelf
          ? p.isTableScoreHidden
            ? 'ĐIỂM TRÊN ĐẦU (ẨN)'
            : 'THIÊN NHÃN SOI'
          : p.status === 'eliminated'
            ? 'BỊ LOẠI (>20)'
            : p.status === 'stopped'
              ? 'ĐÃ DỪNG CHỐT'
              : over20
                ? 'NGUY CẤP (>20!)'
                : 'ĐIỂM ĐỐI THỦ';
        ctx.fillText(headerTxt, cx, boardY + 13);

        if (p.isTableScoreHidden || p.visibleTableScore === null) {
          ctx.font = `800 ${isCompact ? 15 : 19}px "JetBrains Mono", monospace`;
          ctx.fillStyle = over20 ? '#FB923C' : '#FBBF24';
          ctx.fillText(`??? / ${BUST_LIMIT}`, cx, boardY + (isCompact ? 33 : 38));
        } else {
          ctx.font = `800 ${isCompact ? 15 : 18}px "JetBrains Mono", monospace`;
          ctx.fillStyle = p.visibleTableScore > BUST_LIMIT ? '#FB7185' : '#FFFFFF';
          ctx.fillText(
            `${p.visibleTableScore} / ${BUST_LIMIT}`,
            cx,
            boardY + (isCompact ? 31 : 35)
          );

          const barX = boardX + 10;
          const barY = boardY + boardH - 9;
          const barW = boardW - 20;
          drawRoundedRectPath(ctx, barX, barY, barW, 4.5, 2.2);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fill();
          const ratio20 = Math.max(0, Math.min(1, p.visibleTableScore / BUST_LIMIT));
          drawRoundedRectPath(ctx, barX, barY, barW * ratio20, 4.5, 2.2);
          ctx.fillStyle =
            p.visibleTableScore > BUST_LIMIT
              ? '#EF4444'
              : p.visibleTableScore >= 17
                ? '#F59E0B'
                : '#38BDF8';
          ctx.fill();
        }
        ctx.restore();
      });

      // 5. Center Frame-by-Frame 2D Die on the green felt
      const dieSize = isCompact ? 46 : 62;
      if (st.diceAnimating || curView.lastRollEvent) {
        const animProg = st.diceAnimating ? Math.min(1, st.diceAnimTime / 0.5) : 1;
        const isSpinning = st.diceAnimating && animProg < 0.86;
        const bounce = st.diceAnimating
          ? Math.abs(Math.sin(animProg * Math.PI * 2.2)) * (1 - animProg) * 44
          : 0;
        const face: number | null = isSpinning
          ? st.displayedFaceHidden && animProg >= 0.45
            ? null
            : ((Math.floor(st.diceAnimTime * 20) % 6) + 1)
          : st.displayedFaceHidden
            ? null
            : st.displayedRollFace;
        const angle = isSpinning ? st.diceAnimTime * 16 : 0;
        const squash = !isSpinning && st.diceAnimating ? 1.15 - (st.diceAnimTime - 0.56) * 0.25 : 1;

        if (isSpinning) {
          for (let g = 1; g <= 2; g++) {
            ctx.save();
            ctx.globalAlpha = 0.24 / g;
            const ghostFace = (((face ?? 1) + g) % 6) + 1;
            draw2DDie(
              ctx,
              diePos.x - g * 9,
              diePos.y - bounce - g * 8,
              dieSize * 0.92,
              ghostFace,
              angle - g * 0.45,
              1,
              1,
              st.displayedCurseX15 ? 'violet' : 'gold',
              0
            );
            ctx.restore();
          }
        }

        draw2DDie(
          ctx,
          diePos.x,
          diePos.y - bounce,
          dieSize,
          face,
          angle,
          squash,
          2 - squash,
          st.displayedCurseX15 ? 'violet' : 'crimson',
          0.75
        );

        if (!isSpinning && curView.lastRollEvent) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#FEF08A';
          const rollSubLabel =
            curView.lastRollEvent.isFaceHiddenToViewer ||
            curView.lastRollEvent.rawFace === null
              ? 'Bạn vừa tung xúc xắc (Mặt số ẩn với người tung!)'
              : `${curView.lastRollEvent.playerName} vừa tung mặt ${curView.lastRollEvent.rawFace}`;
          ctx.fillText(rollSubLabel, diePos.x, diePos.y + dieSize * 0.72 + 15);
          ctx.restore();
        }
      } else {
        draw2DDie(
          ctx,
          diePos.x,
          diePos.y + Math.sin(elapsed * 2.2) * 3,
          dieSize * 0.92,
          6,
          Math.sin(elapsed * 1.2) * 0.08,
          1,
          1,
          'gold',
          0.4
        );
      }

      // 6. Pooled Impact Sparks
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = sparks[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        ctx.save();
        ctx.globalAlpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
        ctx.restore();
      }

      // 7. Floating Callouts
      for (let i = st.callouts.length - 1; i >= 0; i--) {
        const c = st.callouts[i];
        c.life += dt;
        if (c.life >= c.maxLife) {
          st.callouts.splice(i, 1);
          continue;
        }
        c.y += c.vy * dt;
        const alpha = Math.min(1, (1 - c.life / c.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${Math.round(18 * c.scale)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(8, 10, 18, 0.94)';
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, c.x, c.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden"
      data-testid="anime-arena-stage"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};

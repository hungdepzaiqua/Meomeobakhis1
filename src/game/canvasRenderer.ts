import { RESTING_FRAME_BY_MOOD, SPEAKING_ANIMATIONS } from './storyEngine';
import type { CharacterId, FrameKey, MoodState, SceneLocation, SlicedSpriteLibrary } from './types';

export interface TableHitTarget {
  id: 'cards' | 'coffee';
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SteamParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  age: number;
  life: number;
}

interface FireflyParticle {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
  size: number;
  hue: 'gold' | 'amber';
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  age: number;
  life: number;
  kind: 'heart' | 'anger' | 'spark' | 'coin';
}

export const TABLE_HIT_TARGETS: TableHitTarget[] = [
  {
    id: 'cards',
    x: 0.26,
    y: 0.78,
    w: 0.23,
    h: 0.21,
  },
  {
    id: 'coffee',
    x: 0.73,
    y: 0.62,
    w: 0.15,
    h: 0.24,
  },
];

export class CafeSceneRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private library: SlicedSpriteLibrary | null = null;
  private featherBuffer: HTMLCanvasElement;
  private featherCtx: CanvasRenderingContext2D;
  private maskCanvas: HTMLCanvasElement;
  private maskCtx: CanvasRenderingContext2D;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;

  private characterId: CharacterId = 'mai';
  private location: SceneLocation = 'cafe';
  private currentMood: MoodState = 'normal';
  private sequenceQueue: MoodState[] = [];
  private isSpeaking = false;
  private animStepIdx = 0;
  private animStepTimerMs = 0;
  private idleBlinkCooldown = 4.2;
  private idleBlinkRemaining = 0;

  private workFrameIdx = 0;
  private workFrameTimer = 0;
  private workBurstRemaining = 0;

  private shakeTrauma = 0;

  private hoveredTarget: 'cards' | 'coffee' | null = null;
  private interactiveEnabled = false;
  private cardsAvailable = true;
  private coffeeAvailable = true;

  private steamPool: SteamParticle[] = [];
  private steamSpawnTimer = 0;
  private fireflies: FireflyParticle[] = [];
  private burstPool: BurstParticle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D không khả dụng');
    this.ctx = ctx;

    this.featherBuffer = document.createElement('canvas');
    this.featherBuffer.width = 249;
    this.featherBuffer.height = 438;
    const fctx = this.featherBuffer.getContext('2d');
    if (!fctx) throw new Error('Feather buffer failed');
    this.featherCtx = fctx;

    this.maskCanvas = document.createElement('canvas');
    this.maskCanvas.width = 249;
    this.maskCanvas.height = 438;
    const mctx = this.maskCanvas.getContext('2d');
    if (!mctx) throw new Error('Mask buffer failed');
    this.maskCtx = mctx;

    this.initParticlePools();
  }

  private initParticlePools(): void {
    this.steamPool = Array.from({ length: 28 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      alpha: 0,
      age: 0,
      life: 1,
    }));

    this.fireflies = Array.from({ length: 24 }, (_, i) => {
      const aroundLamp = i < 12;
      const baseX = aroundLamp
        ? 0.84 + Math.random() * 0.14
        : 0.08 + Math.random() * 0.84;
      const baseY = aroundLamp
        ? 0.48 + Math.random() * 0.25
        : 0.1 + Math.random() * 0.58;
      return {
        x: baseX,
        y: baseY,
        baseX,
        baseY,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.2,
        size: aroundLamp ? 2.5 + Math.random() * 2 : 1.5 + Math.random() * 1.8,
        hue: aroundLamp ? 'gold' : 'amber',
      };
    });

    this.burstPool = Array.from({ length: 20 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      alpha: 0,
      age: 0,
      life: 1,
      kind: 'spark',
    }));
  }

  public setLibrary(lib: SlicedSpriteLibrary): void {
    this.library = lib;
    this.characterId = lib.characterId;
  }

  public setLocation(loc: SceneLocation): void {
    this.location = loc;
  }

  public setSpeaking(speaking: boolean): void {
    if (this.isSpeaking !== speaking) {
      this.isSpeaking = speaking;
      if (speaking) {
        this.animStepIdx = 0;
        this.animStepTimerMs = 0;
      }
    }
  }

  public setInteractionFlags(opts: {
    interactive: boolean;
    cardsAvailable: boolean;
    coffeeAvailable: boolean;
    hovered: 'cards' | 'coffee' | null;
  }): void {
    this.interactiveEnabled = opts.interactive;
    this.cardsAvailable = opts.cardsAvailable;
    this.coffeeAvailable = opts.coffeeAvailable;
    this.hoveredTarget = opts.hovered;
  }

  public playMood(mood: MoodState, sequence?: MoodState[]): void {
    if (sequence && sequence.length > 1) {
      this.sequenceQueue = sequence.slice(0, -1);
      this.currentMood = sequence[sequence.length - 1];
    } else {
      this.sequenceQueue = [];
      this.currentMood = mood;
    }
    this.animStepIdx = 0;
    this.animStepTimerMs = 0;

    if (mood === 'happy' || mood === 'shy') {
      this.spawnBurst('heart', 6);
    } else if (mood === 'angry') {
      this.spawnBurst('anger', 6);
      this.triggerShake(0.85);
    } else if (mood === 'surprised') {
      this.spawnBurst('spark', 8);
    }
  }

  public triggerShake(intensity = 0.85): void {
    this.shakeTrauma = Math.min(1, Math.max(this.shakeTrauma, intensity));
  }

  public spawnCoffeeBoostSteam(): void {
    for (let i = 0; i < 8; i++) {
      this.spawnSingleSteam(true);
    }
    this.spawnBurst('heart', 5);
  }

  public spawnCoinBurst(): void {
    this.spawnBurst('coin', 9);
  }

  public spawnHeartBurst(): void {
    this.spawnBurst('heart', 7);
  }

  public triggerWorkActionAnim(): void {
    this.workBurstRemaining = 3.8;
    this.workFrameTimer = 0;
    this.workFrameIdx = (this.workFrameIdx + 1) % 6;
    for (let i = 0; i < 6; i++) {
      this.spawnSingleSteam(true);
    }
    this.spawnBurst('coin', 10);
  }

  private spawnBurst(kind: 'heart' | 'anger' | 'spark' | 'coin', count: number): void {
    let spawned = 0;
    for (const p of this.burstPool) {
      if (p.active) continue;
      p.active = true;
      p.kind = kind;
      p.x = 0.5 + (Math.random() - 0.5) * 0.3;
      p.y = 0.36 + (Math.random() - 0.5) * 0.18;
      p.vx = (Math.random() - 0.5) * 0.14;
      p.vy = -0.14 - Math.random() * 0.14;
      p.age = 0;
      p.life = 0.9 + Math.random() * 0.45;
      p.alpha = 1;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnSingleSteam(boost = false): void {
    for (const p of this.steamPool) {
      if (p.active) continue;
      p.active = true;
      if (this.location === 'work') {
        p.x = 0.56 + (Math.random() - 0.5) * 0.24;
        p.y = 0.58 + (Math.random() - 0.5) * 0.06;
      } else if (this.location === 'home') {
        p.x = 0.31 + (Math.random() - 0.5) * 0.04;
        p.y = 0.56 + (Math.random() - 0.5) * 0.02;
      } else if (this.location === 'city') {
        p.x = 0.62 + (Math.random() - 0.5) * 0.06;
        p.y = 0.46 + (Math.random() - 0.5) * 0.02;
      } else {
        p.x = (this.library?.isCustomMode ? 0.85 : 0.83) + (Math.random() - 0.5) * 0.04;
        p.y = (this.library?.isCustomMode ? 0.65 : 0.62) + (Math.random() - 0.5) * 0.02;
      }
      p.vx = (Math.random() - 0.4) * 0.025;
      p.vy = -(boost ? 0.09 : 0.055) - Math.random() * 0.03;
      p.size = boost ? 5 + Math.random() * 4 : 3 + Math.random() * 3.5;
      p.age = 0;
      p.life = 1.6 + Math.random() * 0.9;
      p.alpha = 0;
      return;
    }
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(rawDt, 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private getActiveFrameKey(): FrameKey {
    if (this.sequenceQueue.length > 0) {
      const seqMood = this.sequenceQueue[0];
      const steps = SPEAKING_ANIMATIONS[seqMood] ?? SPEAKING_ANIMATIONS.normal;
      return steps[this.animStepIdx % steps.length].frame;
    }

    if (this.isSpeaking) {
      const steps = SPEAKING_ANIMATIONS[this.currentMood] ?? SPEAKING_ANIMATIONS.normal;
      return steps[this.animStepIdx % steps.length].frame;
    }

    if (
      this.currentMood === 'normal' &&
      this.idleBlinkRemaining > 0 &&
      this.library?.frames.blink
    ) {
      return 'blink';
    }

    return RESTING_FRAME_BY_MOOD[this.currentMood] ?? 'normal';
  }

  private update(dt: number): void {
    this.elapsed += dt;

    if (this.sequenceQueue.length > 0) {
      this.animStepTimerMs += dt * 1000;
      if (this.animStepTimerMs >= 520) {
        this.animStepTimerMs = 0;
        this.sequenceQueue.shift();
        this.animStepIdx = 0;
      }
    } else if (this.isSpeaking) {
      const steps = SPEAKING_ANIMATIONS[this.currentMood] ?? SPEAKING_ANIMATIONS.normal;
      const currentStep = steps[this.animStepIdx % steps.length];
      this.animStepTimerMs += dt * 1000;
      if (this.animStepTimerMs >= currentStep.durationMs) {
        this.animStepTimerMs = 0;
        this.animStepIdx = (this.animStepIdx + 1) % steps.length;
      }
    } else {
      if (this.idleBlinkRemaining > 0) {
        this.idleBlinkRemaining = Math.max(0, this.idleBlinkRemaining - dt);
      } else {
        this.idleBlinkCooldown -= dt;
        if (this.idleBlinkCooldown <= 0) {
          this.idleBlinkRemaining = 0.16;
          this.idleBlinkCooldown = 4.6 + Math.random() * 2.2;
        }
      }
    }

    if (this.location === 'work') {
      const frameCount = Math.max(1, this.library?.workMorningFrames.length ?? 0);
      if (this.workBurstRemaining > 0) {
        this.workBurstRemaining = Math.max(0, this.workBurstRemaining - dt);
      }
      const stepSec = this.workBurstRemaining > 0 ? 0.45 : 1.05;
      this.workFrameTimer += dt;
      if (this.workFrameTimer >= stepSec) {
        this.workFrameTimer = 0;
        this.workFrameIdx = (this.workFrameIdx + 1) % frameCount;
      }
    }

    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.9);
    }

    this.steamSpawnTimer += dt;
    if (this.steamSpawnTimer >= 0.24) {
      this.steamSpawnTimer = 0;
      this.spawnSingleSteam(false);
    }
    for (const p of this.steamPool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        continue;
      }
      const progress = p.age / p.life;
      p.x += (p.vx + Math.sin(this.elapsed * 2.4 + p.age * 4) * 0.015) * dt;
      p.y += p.vy * dt;
      p.alpha = progress < 0.25 ? progress / 0.25 : 1 - (progress - 0.25) / 0.75;
    }

    for (const f of this.fireflies) {
      f.x = f.baseX + Math.sin(this.elapsed * f.speed + f.phase) * 0.018;
      f.y = f.baseY + Math.cos(this.elapsed * (f.speed * 0.85) + f.phase) * 0.018;
    }

    for (const b of this.burstPool) {
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.life) {
        b.active = false;
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.alpha = 1 - b.age / b.life;
    }
  }

  private resolveFrameCanvas(key: FrameKey): HTMLCanvasElement | null {
    if (!this.library) return null;
    const direct = this.library.frames[key];
    if (direct) return direct;
    const fallbackMap: Partial<Record<FrameKey, FrameKey[]>> = {
      beaming: ['happy', 'normal'],
      gentle_smile: ['happy', 'normal'],
      head_tilt: ['normal', 'happy'],
      sway: ['normal', 'happy'],
      lean_forward: ['surprised', 'normal'],
      blink: ['normal'],
      look_coffee: ['happy', 'normal'],
      peek_cards: ['thinking', 'normal'],
      pick_card: ['thinking', 'happy'],
      pouting: ['angry', 'shy'],
      smug: ['happy', 'thinking'],
      sleepy: ['shy', 'normal'],
      drink_coffee: ['look_coffee', 'happy', 'normal'],
      giggle: ['beaming', 'happy'],
      chin_gaze: ['gentle_smile', 'normal'],
      reach_hand: ['shy', 'gentle_smile'],
      wink_peace: ['smug', 'happy'],
      gasp_cards: ['surprised', 'thinking'],
    };
    const candidates = fallbackMap[key] ?? ['normal', 'happy', 'surprised', 'shy', 'angry'];
    for (const fk of candidates) {
      if (this.library.frames[fk]) return this.library.frames[fk]!;
    }
    const anyFrame = Object.values(this.library.frames).find(Boolean);
    return anyFrame ?? null;
  }

  private renderCoverBackdrop(
    ctx: CanvasRenderingContext2D,
    img: HTMLCanvasElement,
    W: number,
    H: number,
  ): void {
    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (W - dw) * 0.5;
    const dy = (H - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  private render(): void {
    const { width: W, height: H } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#1b1009';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (this.shakeTrauma > 0) {
      const mag = this.shakeTrauma * this.shakeTrauma * 12;
      const sx = (Math.random() - 0.5) * 2 * mag;
      const sy = (Math.random() - 0.5) * 2 * mag;
      ctx.translate(sx, sy);
    }

    ctx.imageSmoothingEnabled = false;

    if (this.location === 'city' && this.library?.cityBackdrop) {
      this.renderCoverBackdrop(ctx, this.library.cityBackdrop, W, H);
    } else if (this.location === 'home' && this.library?.homeBackdrop) {
      this.renderCoverBackdrop(ctx, this.library.homeBackdrop, W, H);
      const deskGlow = 0.16 + 0.06 * Math.sin(this.elapsed * 3.1);
      const glow = ctx.createRadialGradient(W * 0.42, H * 0.45, 6, W * 0.42, H * 0.45, W * 0.36);
      glow.addColorStop(0, `rgba(255, 198, 102, ${deskGlow})`);
      glow.addColorStop(1, 'rgba(255, 198, 102, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    } else if (this.location === 'work') {
      const animFrames = this.library?.workMorningFrames;
      if (animFrames && animFrames.length > 0) {
        const cur = animFrames[this.workFrameIdx % animFrames.length];
        this.renderCoverBackdrop(ctx, cur, W, H);
        // 6:00 AM warm sunrise shimmer
        const sunAlpha = 0.08 + 0.05 * Math.sin(this.elapsed * 2.2);
        const sunGrad = ctx.createLinearGradient(0, 0, W * 0.7, H * 0.7);
        sunGrad.addColorStop(0, `rgba(255, 224, 145, ${sunAlpha})`);
        sunGrad.addColorStop(1, 'rgba(255, 200, 110, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, W, H);
      } else if (this.library?.workBackdrop) {
        this.renderCoverBackdrop(ctx, this.library.workBackdrop, W, H);
      }
    } else {
      const activeKey = this.getActiveFrameKey();
      const frameCanvas = this.resolveFrameCanvas(activeKey);

      if (frameCanvas) {
        if (this.library?.wideBackdrop && !this.library.isCustomMode) {
          const bg = this.library.wideBackdrop;
          const scale = W / bg.width;
          const drawH = bg.height * scale;
          const offsetY = (H - drawH) * 0.48;
          ctx.drawImage(bg, 0, 0, bg.width, bg.height, 0, offsetY, W, drawH);

          if (
            this.featherBuffer.width !== frameCanvas.width ||
            this.featherBuffer.height !== frameCanvas.height
          ) {
            this.featherBuffer.width = frameCanvas.width;
            this.featherBuffer.height = frameCanvas.height;
            this.maskCanvas.width = frameCanvas.width;
            this.maskCanvas.height = frameCanvas.height;
          }
          const fc = this.featherCtx;
          fc.clearRect(0, 0, frameCanvas.width, frameCanvas.height);
          fc.globalCompositeOperation = 'source-over';
          fc.drawImage(frameCanvas, 0, 0);

          const mc = this.maskCtx;
          mc.clearRect(0, 0, frameCanvas.width, frameCanvas.height);
          mc.globalCompositeOperation = 'source-over';
          const topMaskH = Math.round(frameCanvas.height * 0.64);
          const topGrad = mc.createLinearGradient(0, 0, frameCanvas.width, 0);
          topGrad.addColorStop(0, 'rgba(0,0,0,0)');
          topGrad.addColorStop(0.04, 'rgba(0,0,0,1)');
          topGrad.addColorStop(0.95, 'rgba(0,0,0,1)');
          topGrad.addColorStop(1, 'rgba(0,0,0,0)');
          mc.fillStyle = topGrad;
          mc.fillRect(0, 0, frameCanvas.width, topMaskH);

          const botGrad = mc.createLinearGradient(0, 0, frameCanvas.width, 0);
          botGrad.addColorStop(0, 'rgba(0,0,0,0)');
          botGrad.addColorStop(0.04, 'rgba(0,0,0,1)');
          botGrad.addColorStop(0.84, 'rgba(0,0,0,1)');
          botGrad.addColorStop(0.89, 'rgba(0,0,0,0)');
          botGrad.addColorStop(1, 'rgba(0,0,0,0)');
          mc.fillStyle = botGrad;
          mc.fillRect(0, topMaskH, frameCanvas.width, frameCanvas.height - topMaskH);

          fc.globalCompositeOperation = 'destination-in';
          fc.drawImage(this.maskCanvas, 0, 0);
          fc.globalCompositeOperation = 'source-over';

          const refScale = 249 / frameCanvas.width;
          const centerW = frameCanvas.width * refScale * 1.185 * scale;
          const centerH = frameCanvas.height * refScale * 1.165 * scale;
          const centerX = (W - centerW) * 0.5;
          const centerY = offsetY + (166 - 177 * 1.165) * scale + 6;
          ctx.drawImage(this.featherBuffer, centerX, centerY, centerW, centerH);
        } else {
          const scale = Math.max(W / frameCanvas.width, H / frameCanvas.height);
          const dw = frameCanvas.width * scale;
          const dh = frameCanvas.height * scale;
          const dx = (W - dw) * 0.5;
          const dy = (H - dh) * 0.35;
          ctx.drawImage(frameCanvas, dx, dy, dw, dh);
        }
      }
    }

    if (this.location === 'cafe') {
      const lampPulse = 0.2 + 0.08 * Math.sin(this.elapsed * 3.8);
      const lampGlow = ctx.createRadialGradient(
        W * 0.94,
        H * 0.57,
        4,
        W * 0.94,
        H * 0.57,
        W * 0.34,
      );
      lampGlow.addColorStop(0, `rgba(255, 200, 95, ${lampPulse})`);
      lampGlow.addColorStop(0.5, `rgba(240, 145, 50, ${lampPulse * 0.38})`);
      lampGlow.addColorStop(1, 'rgba(240, 145, 50, 0)');
      ctx.fillStyle = lampGlow;
      ctx.fillRect(0, 0, W, H);
    }

    // Coffee / street-food / espresso steam particles
    for (const p of this.steamPool) {
      if (!p.active || p.alpha <= 0.01) continue;
      ctx.fillStyle = `rgba(255, 244, 224, ${(p.alpha * 0.42).toFixed(3)})`;
      const px = Math.round(p.x * W);
      const py = Math.round(p.y * H);
      const ps = Math.round(p.size);
      ctx.fillRect(px, py, ps, ps);
    }

    // Fireflies / city lantern sparkles
    for (const f of this.fireflies) {
      const flicker = 0.45 + 0.55 * Math.sin(this.elapsed * f.speed * 2.2 + f.phase);
      const fx = Math.round(f.x * W);
      const fy = Math.round(f.y * H);
      ctx.fillStyle =
        f.hue === 'gold'
          ? `rgba(255, 226, 130, ${(flicker * 0.78).toFixed(3)})`
          : `rgba(255, 198, 112, ${(flicker * 0.48).toFixed(3)})`;
      ctx.fillRect(fx, fy, Math.ceil(f.size), Math.ceil(f.size));
    }

    // Mood & coin burst particles
    for (const b of this.burstPool) {
      if (!b.active) continue;
      const bx = Math.round(b.x * W);
      const by = Math.round(b.y * H);
      ctx.save();
      ctx.globalAlpha = b.alpha;
      if (b.kind === 'heart') {
        this.drawPixelHeart(ctx, bx, by, 2.2);
      } else if (b.kind === 'anger') {
        ctx.fillStyle = '#ff4d4d';
        ctx.fillRect(bx - 4, by - 1, 8, 2);
        ctx.fillRect(bx - 1, by - 4, 2, 8);
      } else if (b.kind === 'coin') {
        ctx.fillStyle = '#ffd55a';
        ctx.fillRect(bx - 3, by - 3, 6, 6);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(bx - 1, by - 1, 2, 2);
      } else {
        ctx.fillStyle = '#ffd770';
        ctx.fillRect(bx - 2, by - 2, 4, 4);
      }
      ctx.restore();
    }

    // Interactive hover affordances for Cards & Coffee (Cafe mode only)
    const partnerName = this.characterId === 'minh' ? 'Minh' : 'Mai';
    if (this.location === 'cafe' && this.interactiveEnabled) {
      for (const t of TABLE_HIT_TARGETS) {
        const available = t.id === 'cards' ? this.cardsAvailable : this.coffeeAvailable;
        const isHovered = this.hoveredTarget === t.id;
        if (!available && !isHovered) continue;

        const rx = t.x * W;
        const ry = t.y * H;
        const rw = t.w * W;
        const rh = t.h * H;

        if (isHovered) {
          ctx.strokeStyle = available ? 'rgba(255, 214, 130, 0.92)' : 'rgba(180, 140, 100, 0.5)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(rx, ry, rw, rh);
          ctx.setLineDash([]);

          const label = available
            ? t.id === 'cards'
              ? `Đánh bài thử thách ${partnerName}`
              : `Mời ${partnerName} uống cà phê`
            : t.id === 'cards'
              ? 'Đã đánh bài lượt này'
              : 'Lượt này đã mời cà phê';
          ctx.font = '600 11px "Chakra Petch", sans-serif';
          const tw = ctx.measureText(label).width + 14;
          const tx = Math.max(8, Math.min(W - tw - 8, rx + rw * 0.5 - tw * 0.5));
          const ty = Math.max(8, ry - 26);
          ctx.fillStyle = 'rgba(20, 11, 6, 0.9)';
          ctx.fillRect(tx, ty, tw, 20);
          ctx.strokeStyle = '#c88c4b';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx, ty, tw, 20);
          ctx.fillStyle = '#ffe8c2';
          ctx.fillText(label, tx + 7, ty + 14);
        } else if (available) {
          const pulse = 0.35 + 0.25 * Math.sin(this.elapsed * 3.2);
          ctx.strokeStyle = `rgba(255, 212, 132, ${pulse.toFixed(2)})`;
          ctx.lineWidth = 1.5;
          const cl = 8;
          ctx.beginPath();
          ctx.moveTo(rx, ry + cl);
          ctx.lineTo(rx, ry);
          ctx.lineTo(rx + cl, ry);
          ctx.moveTo(rx + rw - cl, ry + rh);
          ctx.lineTo(rx + rw, ry + rh);
          ctx.lineTo(rx + rw, ry + rh - cl);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  private drawPixelHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
    ctx.fillStyle = '#ff6b8b';
    const pattern = [
      [0, 1, 1, 0, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 0, 0, 1, 0, 0, 0],
    ];
    const ox = cx - (7 * s) / 2;
    const oy = cy - (6 * s) / 2;
    for (let r = 0; r < pattern.length; r++) {
      for (let c = 0; c < pattern[r].length; c++) {
        if (pattern[r][c]) {
          ctx.fillRect(ox + c * s, oy + r * s, s, s);
        }
      }
    }
  }
}

export function hitTestTableTarget(
  normX: number,
  normY: number,
): 'cards' | 'coffee' | null {
  for (const t of TABLE_HIT_TARGETS) {
    if (normX >= t.x && normX <= t.x + t.w && normY >= t.y && normY <= t.y + t.h) {
      return t.id;
    }
  }
  return null;
}

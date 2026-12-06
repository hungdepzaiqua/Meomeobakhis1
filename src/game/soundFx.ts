class CafeSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmFever = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (!enabled) {
      this.stopBgm();
    }
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setFeverMode(fever: boolean) {
    this.bgmFever = fever;
  }

  // Warm cozy Vietnamese cafe lo-fi bossa chord progression: Fmaj7 -> Em7 -> Dm7 -> Cmaj7
  public startBgm() {
    if (this.muted || !this.bgmEnabled || typeof window === 'undefined') return;
    if (this.bgmTimer !== null) return;
    this.ensureContext();

    const chords = [
      { bass: 174.61, notes: [261.63, 329.63, 349.23, 440.0], lead: 523.25 }, // Fmaj7
      { bass: 164.81, notes: [246.94, 293.66, 329.63, 392.0], lead: 493.88 }, // Em7
      { bass: 146.83, notes: [220.0, 261.63, 293.66, 349.23], lead: 440.0 }, // Dm7
      { bass: 130.81, notes: [196.0, 246.94, 261.63, 329.63], lead: 392.0 }, // Cmaj7
    ];

    const melodyOffsets = [1, 1.122, 1.26, 1, 1.5, 1.335, 1.122, 1];

    const tick = () => {
      if (this.muted || !this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const stepInBar = this.bgmStep % 8;
      const chordIdx = Math.floor(this.bgmStep / 8) % chords.length;
      const chord = chords[chordIdx];
      const now = ctx.currentTime;

      // Soft warm Rhodes chord pad on beats 0 and 3
      if (stepInBar === 0 || stepInBar === 3) {
        const vel = stepInBar === 0 ? 0.022 : 0.015;
        chord.notes.forEach((freq, idx) => {
          this.scheduleNote(ctx, now + idx * 0.018, freq, 0.42, 'sine', vel);
        });
      }

      // Warm walking bass on beats 0, 2, 4, 6
      if (stepInBar % 2 === 0) {
        const bassFreq = stepInBar === 4 ? chord.bass * 1.498 : chord.bass;
        this.scheduleNote(ctx, now, bassFreq * 0.5, 0.28, 'triangle', 0.045);
      }

      // Gentle cafe marimba / acoustic pluck melody
      if (stepInBar === 1 || stepInBar === 2 || stepInBar === 5 || stepInBar === 6) {
        const mult = melodyOffsets[stepInBar];
        this.scheduleNote(ctx, now, chord.lead * mult, 0.19, 'sine', 0.024);
      }

      // Soft brushed shaker percussion using filtered white noise
      if (stepInBar % 2 === 1 || this.bgmFever) {
        this.scheduleShakerTick(ctx, now, stepInBar === 3 || stepInBar === 7 ? 0.016 : 0.008);
      }

      this.bgmStep += 1;
      const intervalMs = this.bgmFever ? 210 : 270;
      this.bgmTimer = window.setTimeout(tick, intervalMs);
    };

    this.bgmTimer = window.setTimeout(tick, 120);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private scheduleNote(
    ctx: AudioContext,
    startTime: number,
    freq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private scheduleShakerTick(ctx: AudioContext, startTime: number, peakGain: number) {
    const len = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3800, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.14,
    endFreq?: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public doorbell() {
    this.playTone(987.77, 0.16, 'sine', 0.11);
    this.playTone(1318.51, 0.28, 'sine', 0.1, undefined, 0.1);
  }

  public pickup() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(520 * jitter, 0.08, 'triangle', 0.14, 760 * jitter);
  }

  public drop() {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(390 * jitter, 0.09, 'sine', 0.13, 280 * jitter);
  }

  public iceClink() {
    this.playTone(1567.98, 0.08, 'sine', 0.09);
    this.playTone(2093.0, 0.1, 'sine', 0.08, undefined, 0.045);
  }

  public shakeBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.scheduleShakerTick(ctx, ctx.currentTime, 0.09);
    this.playTone(620 + Math.random() * 140, 0.06, 'triangle', 0.08, 780);
  }

  public brewStart() {
    this.playTone(330, 0.12, 'triangle', 0.12, 480);
    this.playTone(587.33, 0.16, 'sine', 0.1, 740, 0.08);
  }

  public brewDone() {
    this.playTone(659.25, 0.12, 'triangle', 0.14);
    this.playTone(987.77, 0.2, 'sine', 0.13, undefined, 0.09);
  }

  public serveSuccess(isMasterwork: boolean) {
    this.playTone(587.33, 0.09, 'triangle', 0.14);
    this.playTone(783.99, 0.09, 'triangle', 0.14, undefined, 0.07);
    this.playTone(987.77, 0.14, 'sine', 0.15, undefined, 0.14);
    if (isMasterwork) {
      this.playTone(1318.5, 0.25, 'sine', 0.16, undefined, 0.21);
      this.playTone(1567.98, 0.28, 'sine', 0.12, undefined, 0.28);
    }
  }

  public rushAlert() {
    this.playTone(523.25, 0.11, 'triangle', 0.13);
    this.playTone(659.25, 0.11, 'triangle', 0.13, undefined, 0.11);
    this.playTone(783.99, 0.18, 'triangle', 0.14, undefined, 0.22);
  }

  public customerAngry() {
    this.playTone(230, 0.18, 'sawtooth', 0.09, 150);
    this.playTone(165, 0.24, 'sawtooth', 0.09, 105, 0.14);
  }

  public phoneOrder() {
    this.playTone(784, 0.08, 'sine', 0.13);
    this.playTone(1046.5, 0.15, 'sine', 0.13, undefined, 0.08);
    // Cute scooter double beep
    this.playTone(460, 0.07, 'square', 0.05, 480, 0.22);
    this.playTone(460, 0.09, 'square', 0.05, 480, 0.33);
  }

  public dash() {
    this.playTone(320, 0.12, 'sine', 0.1, 140);
  }

  public coin() {
    this.playTone(1046.5, 0.07, 'sine', 0.13);
    this.playTone(1567.98, 0.18, 'sine', 0.13, undefined, 0.06);
  }

  public dayComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.13, undefined, idx * 0.09);
    });
  }

  public cameraFlash() {
    this.playTone(1250, 0.06, 'square', 0.06, 520);
  }
}

export const soundFx = new CafeSoundEngine();

// Procedural Web Audio API engine for Identity V Gothic Chase Music, Heartbeat & SFX

class IdvAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private muted = false;
  private bgmEnabled = true;
  private running = false;

  private terrorLevel = 0; // 0..1
  private inChase = false;

  private bgmTimer: number | null = null;
  private heartTimer: number | null = null;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.42 : 0;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;

      this.bgmGain.connect(comp);
      this.sfxGain.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.42 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public setTension(terror01: number, inChase: boolean) {
    this.terrorLevel = Math.max(0, Math.min(1, terror01));
    this.inChase = inChase;
  }

  public startChaseEngine() {
    this.ensureContext();
    if (this.running) return;
    this.running = true;
    this.stepIdx = 0;

    const scheduleStep = () => {
      if (!this.running) return;
      this.playBgmBeat(this.stepIdx++);
      // Tempo speeds up slightly during active chase: 125 BPM -> 148 BPM
      const bpm = this.inChase ? 142 + this.terrorLevel * 14 : 114 + this.terrorLevel * 18;
      const eighthMs = (60 / bpm / 2) * 1000;
      this.bgmTimer = window.setTimeout(scheduleStep, eighthMs);
    };
    scheduleStep();

    const scheduleHeartbeat = () => {
      if (!this.running) return;
      if (this.terrorLevel > 0.06 && !this.muted) {
        this.playHeartbeatPulse(this.terrorLevel);
      }
      // Heartbeat BPM: 52 BPM at far terror edge -> 146 BPM right behind you!
      const hbBpm = 52 + this.terrorLevel * 94;
      const hbMs = (60 / hbBpm) * 1000;
      this.heartTimer = window.setTimeout(scheduleHeartbeat, hbMs);
    };
    scheduleHeartbeat();
  }

  public stopChaseEngine() {
    this.running = false;
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.heartTimer !== null) {
      clearTimeout(this.heartTimer);
      this.heartTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    target: 'bgm' | 'sfx',
    delay = 0,
    freqEnd?: number,
  ) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const dest = target === 'bgm' ? this.bgmGain : this.sfxGain;
    if (!dest) return;
    if (target === 'bgm' && !this.bgmEnabled) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playNoise(duration: number, volume: number, filterFreq: number, filterType: BiquadFilterType, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.sfxGain) return;
    const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  private playBgmBeat(step: number) {
    if (!this.ctx || !this.bgmEnabled || this.muted) return;
    // C harmonic minor gothic ostinato (Identity V manor chase feel)
    const melody = [
      523.25, 622.25, 783.99, 830.61, 783.99, 622.25, 587.33, 493.88,
      523.25, 622.25, 783.99, 987.77, 1046.5, 987.77, 830.61, 783.99,
    ];
    const bass = [130.81, 130.81, 103.83, 103.83, 116.54, 116.54, 98.0, 98.0];
    const idx16 = step % 16;
    const bassFreq = bass[Math.floor(idx16 / 2) % bass.length];

    // Delicate manor music-box / harpsichord always audible
    const note = melody[idx16];
    this.playTone(note, 0.22, 'triangle', this.inChase ? 0.14 : 0.1, 'bgm', 0);
    // Octave shimmer on strong beats
    if (idx16 % 4 === 0) {
      this.playTone(note * 0.5, 0.34, 'sine', 0.12, 'bgm', 0);
    }

    // Bass pulse scales with terror level
    if (step % 2 === 0) {
      const bassVol = 0.08 + this.terrorLevel * 0.22;
      this.playTone(bassFreq, 0.28, this.inChase ? 'sawtooth' : 'triangle', bassVol, 'bgm', 0, bassFreq * 0.96);
    }

    // Intense chase percussion & violin stabs when terror > 0.35 or inChase
    if (this.inChase || this.terrorLevel > 0.35) {
      const drive = Math.max(this.terrorLevel, this.inChase ? 0.72 : 0);
      if (step % 2 === 0) {
        // Kick thump
        this.playTone(115, 0.14, 'sine', 0.25 * drive, 'bgm', 0, 42);
      }
      if (step % 4 === 2) {
        // Sharp gothic snare/tick
        this.playTone(320, 0.07, 'square', 0.07 * drive, 'bgm', 0, 140);
      }
      if (idx16 === 0 || idx16 === 6 || idx16 === 12) {
        // Suspense high string dissonance (Eb5 / B4)
        this.playTone(idx16 === 6 ? 987.77 : 622.25, 0.36, 'sawtooth', 0.06 * drive, 'bgm', 0);
      }
    }
  }

  private playHeartbeatPulse(terror01: number) {
    const vol = 0.14 + terror01 * 0.52;
    // Lub
    this.playTone(68, 0.12, 'sine', vol, 'sfx', 0, 38);
    // Dub
    this.playTone(58, 0.15, 'sine', vol * 0.78, 'sfx', 0.13, 32);
  }

  // === SOUND EFFECTS ===
  public palletSlam() {
    this.ensureContext();
    this.playTone(145, 0.18, 'triangle', 0.45, 'sfx', 0, 52);
    this.playNoise(0.16, 0.35, 900, 'lowpass', 0);
  }

  public palletStun() {
    this.ensureContext();
    this.playTone(180, 0.26, 'sawtooth', 0.42, 'sfx', 0, 62);
    this.playTone(587.33, 0.22, 'triangle', 0.35, 'sfx', 0.03, 440);
    this.playNoise(0.22, 0.45, 1600, 'bandpass', 0);
  }

  public vault(fast: boolean) {
    this.ensureContext();
    this.playNoise(0.1, fast ? 0.25 : 0.16, fast ? 2200 : 1200, 'bandpass', 0);
    this.playTone(fast ? 390 : 280, 0.09, 'sine', 0.2, 'sfx', 0, fast ? 520 : 340);
  }

  public geishaSwing() {
    this.ensureContext();
    this.playNoise(0.15, 0.28, 2800, 'highpass', 0);
    this.playTone(460, 0.14, 'triangle', 0.22, 'sfx', 0, 170);
  }

  public geishaHit() {
    this.ensureContext();
    // Blade strike + signature razor-fan metallic wipe chime
    this.playNoise(0.24, 0.46, 1500, 'bandpass', 0);
    this.playTone(210, 0.24, 'sawtooth', 0.44, 'sfx', 0, 68);
    this.playTone(1320, 0.34, 'sine', 0.22, 'sfx', 0.12, 880);
  }

  public terrorShock() {
    this.ensureContext();
    this.playTone(110, 0.52, 'sawtooth', 0.5, 'sfx', 0, 48);
    this.playTone(622.25, 0.45, 'square', 0.25, 'sfx', 0.02, 311);
    this.playNoise(0.32, 0.5, 2400, 'highpass', 0);
  }

  public perfumeSpray() {
    this.ensureContext();
    this.playNoise(0.22, 0.25, 4200, 'highpass', 0);
    this.playTone(880, 0.2, 'sine', 0.22, 'sfx', 0, 1318.5);
    this.playTone(1174.66, 0.22, 'sine', 0.18, 'sfx', 0.06, 1567.98);
  }

  public perfumeRewind() {
    this.ensureContext();
    this.playTone(1567.98, 0.28, 'sine', 0.26, 'sfx', 0, 659.25);
    this.playTone(1046.5, 0.26, 'triangle', 0.2, 'sfx', 0.05, 523.25);
  }

  public doctorHeal() {
    this.ensureContext();
    this.playTone(523.25, 0.16, 'sine', 0.22, 'sfx', 0);
    this.playTone(659.25, 0.18, 'sine', 0.24, 'sfx', 0.09);
    this.playTone(783.99, 0.26, 'sine', 0.26, 'sfx', 0.18);
  }

  public elbowDash() {
    this.ensureContext();
    this.playNoise(0.2, 0.34, 1400, 'bandpass', 0);
    this.playTone(220, 0.18, 'triangle', 0.32, 'sfx', 0, 520);
  }

  public butterflyDash() {
    this.ensureContext();
    this.playNoise(0.26, 0.3, 3200, 'bandpass', 0);
    this.playTone(340, 0.24, 'sawtooth', 0.24, 'sfx', 0, 740);
    this.playTone(987.77, 0.25, 'sine', 0.18, 'sfx', 0.04, 1318.5);
  }

  public stareBack() {
    this.ensureContext();
    this.playTone(740, 0.14, 'triangle', 0.22, 'sfx', 0, 587.33);
  }

  public cipherBeep() {
    this.ensureContext();
    this.playTone(980, 0.045, 'square', 0.07, 'sfx', 0);
  }

  public cipherDone() {
    this.ensureContext();
    this.playTone(523.25, 0.18, 'triangle', 0.28, 'sfx', 0);
    this.playTone(659.25, 0.18, 'triangle', 0.28, 'sfx', 0.1);
    this.playTone(783.99, 0.32, 'triangle', 0.34, 'sfx', 0.2);
  }

  public gateOpen() {
    this.ensureContext();
    this.playTone(146.83, 0.65, 'sawtooth', 0.34, 'sfx', 0, 110);
    this.playTone(440, 0.55, 'triangle', 0.26, 'sfx', 0.08);
  }

  public chairLock() {
    this.ensureContext();
    this.playTone(130.81, 0.45, 'sawtooth', 0.35, 'sfx', 0, 82.41);
    this.playNoise(0.18, 0.3, 1800, 'bandpass', 0);
  }

  public matchEnd(win: boolean) {
    this.ensureContext();
    if (win) {
      this.playTone(523.25, 0.22, 'triangle', 0.3, 'sfx', 0);
      this.playTone(659.25, 0.22, 'triangle', 0.3, 'sfx', 0.12);
      this.playTone(783.99, 0.24, 'triangle', 0.32, 'sfx', 0.24);
      this.playTone(1046.5, 0.55, 'triangle', 0.36, 'sfx', 0.36);
    } else {
      this.playTone(392.0, 0.26, 'sawtooth', 0.26, 'sfx', 0);
      this.playTone(349.23, 0.26, 'sawtooth', 0.26, 'sfx', 0.16);
      this.playTone(311.13, 0.3, 'sawtooth', 0.28, 'sfx', 0.32);
      this.playTone(261.63, 0.65, 'sawtooth', 0.32, 'sfx', 0.48);
    }
  }
}

export const idvAudio = new IdvAudioEngine();

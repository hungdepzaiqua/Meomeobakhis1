import type { MoodState } from './types';

class CafeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private lofiTimer: number | null = null;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.26;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.48;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.ensureContext();
    }
    return this.muted;
  }

  public startLofiMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.lofiTimer !== null) return;

    // Warm Lo-fi progression: Fmaj7 -> Em7 -> Dm7 -> Cmaj7 (cozy night cafe vibe)
    const chords: number[][] = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ];
    const melodyNotes = [523.25, 493.88, 440.0, 392.0, 349.23, 392.0, 440.0, 523.25];

    const tick = () => {
      if (!this.ctx || !this.musicGain || this.muted) {
        this.stepIdx = (this.stepIdx + 1) % 16;
        return;
      }
      const now = this.ctx.currentTime;
      const barStep = this.stepIdx % 4;
      const chordIdx = Math.floor(this.stepIdx / 4) % chords.length;

      // Play warm Rhodes chord on beat 0 of each 4-step bar
      if (barStep === 0) {
        const chord = chords[chordIdx];
        chord.forEach((freq, i) => {
          if (!this.ctx || !this.musicGain) return;
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.025);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(780, now);

          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(0.11, now + 0.08 + i * 0.02);
          env.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);

          osc.connect(filter);
          filter.connect(env);
          env.connect(this.musicGain);
          osc.start(now + i * 0.025);
          osc.stop(now + 2.3);
        });
      }

      // Soft lo-fi Rhodes melody pluck on off-beats
      if (this.stepIdx % 2 === 1 && Math.random() < 0.72) {
        const note = melodyNotes[(this.stepIdx + chordIdx) % melodyNotes.length];
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.065, now + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0006, now + 0.52);
        osc.connect(env);
        env.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.56);
      }

      // Soft muted bass / kick thump on beats 0 & 2
      if (barStep === 0 || barStep === 2) {
        const kick = this.ctx.createOscillator();
        const kEnv = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(105, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        kEnv.gain.setValueAtTime(0.14, now);
        kEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        kick.connect(kEnv);
        kEnv.connect(this.musicGain);
        kick.start(now);
        kick.stop(now + 0.2);
      }

      this.stepIdx = (this.stepIdx + 1) % 16;
    };

    this.lofiTimer = window.setInterval(tick, 540);
  }

  public stopLofiMusic(): void {
    if (this.lofiTimer !== null) {
      window.clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
  }

  public playTypeBeep(mood: MoodState): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    let baseFreq = 560;
    if (mood === 'happy' || mood === 'shy') baseFreq = 640;
    else if (mood === 'surprised') baseFreq = 710;
    else if (mood === 'angry' || mood === 'pouting') baseFreq = 390;
    else if (mood === 'thinking' || mood === 'sleepy') baseFreq = 470;

    osc.type = 'square';
    osc.frequency.setValueAtTime(baseFreq + (Math.random() - 0.5) * 45, now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.04, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  public playCardSfx(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playCoffeeSfx(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [587.33, 880.0].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      env.gain.setValueAtTime(0.14, now + idx * 0.07);
      env.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.28);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.3);
    });
  }

  public playTableSlamSfx(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    env.gain.setValueAtTime(0.32, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playHeartChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      env.gain.setValueAtTime(0.11, now + i * 0.06);
      env.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.24);
    });
  }
}

export const cafeAudio = new CafeAudioEngine();

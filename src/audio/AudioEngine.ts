import type { GameSettings } from '../types/game';

/**
 * 100% procedural Web Audio API synthesizer for NEON DASH.
 * Zero external MP3/OGG downloads — instant, reliable, and low CPU.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private isMusicPlaying = false;
  private isMenuMode = true;
  private lifecycleBound = false;
  private unlockedByGesture = false;
  private coinComboCount = 0;
  private lastCoinTime = 0;
  private settings: GameSettings = {
    graphicsQuality: 'medium',
    masterVolume: 0.75,
    musicVolume: 0.48,
    sfxVolume: 0.85,
    muted: false,
    cameraShake: true,
    autoPause: true,
    showTouchHint: true,
    showMobileControls: false,
  };

  public applySettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.syncGains();
  }

  private bindLifecycleListeners(): void {
    if (this.lifecycleBound || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clearMusicTimer();
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (this.unlockedByGesture && this.isMusicPlaying) {
        this.resumeContextSafely();
        this.scheduleMusicLoop();
      }
    });

    window.addEventListener('pagehide', () => {
      this.clearMusicTimer();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    });

    window.addEventListener('pageshow', () => {
      if (!document.hidden && this.unlockedByGesture && this.isMusicPlaying) {
        this.resumeContextSafely();
        this.scheduleMusicLoop();
      }
    });

    window.addEventListener('focus', () => {
      if (!document.hidden && this.unlockedByGesture && this.isMusicPlaying) {
        this.resumeContextSafely();
        this.scheduleMusicLoop();
      }
    });
  }

  private resumeContextSafely(): void {
    if (!this.ctx) return;
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }
  }

  private clearMusicTimer(): void {
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public unlock(): void {
    try {
      this.unlockedByGesture = true;
      this.bindLifecycleListeners();
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.syncGains();
      }
      this.resumeContextSafely();
      if (!this.isMusicPlaying) {
        this.startMusicLoop();
      } else if (!document.hidden) {
        this.scheduleMusicLoop();
      }
    } catch {
      // Audio unavailable
    }
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicVolume * (this.isMenuMode ? 0.55 : 0.85),
      now,
      0.08
    );
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
  }

  public setMusicMode(mode: 'menu' | 'playing' | 'paused'): void {
    this.isMenuMode = mode !== 'playing';
    this.syncGains();
  }

  public startMusicLoop(): void {
    if (this.isMusicPlaying && this.musicTimer !== null) return;
    this.isMusicPlaying = true;
    this.scheduleMusicLoop();
  }

  private scheduleMusicLoop(): void {
    if (this.musicTimer !== null || !this.isMusicPlaying) return;
    // Driving 126 BPM synthwave bass + arpeggio pattern (8th notes ~238ms)
    const bassNotes = [55, 55, 65.41, 55, 49, 49, 61.74, 49, 43.65, 43.65, 55, 43.65, 49, 49, 55, 65.41];
    const arpNotes = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88, 349.23, 440, 523.25, 440, 392, 493.88, 659.25, 783.99];

    const scheduleStep = () => {
      this.musicTimer = null;
      if (!this.isMusicPlaying || document.hidden) return;
      if (this.ctx && this.ctx.state === 'running' && this.musicGain && !this.settings.muted && this.settings.masterVolume > 0.01 && this.settings.musicVolume > 0.01) {
        const now = this.ctx.currentTime;
        const idx = this.step % 16;

        // Kick on quarter beats when playing
        if (!this.isMenuMode && idx % 4 === 0) {
          this.playKick(now);
        } else if (this.isMenuMode && idx % 8 === 0) {
          this.playKick(now, 0.35);
        }

        // Crisp hi-hat on offbeats during gameplay
        if (!this.isMenuMode && idx % 2 === 1) {
          this.playHat(now, idx % 4 === 3 ? 0.06 : 0.035);
        }

        // Snare on 4 & 12 during gameplay
        if (!this.isMenuMode && (idx === 4 || idx === 12)) {
          this.playSnare(now);
        }

        // Pulsing synth bass
        const bassFreq = bassNotes[idx];
        const bOsc = this.ctx.createOscillator();
        const bFilter = this.ctx.createBiquadFilter();
        const bEnv = this.ctx.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bFilter.type = 'lowpass';
        bFilter.frequency.setValueAtTime(this.isMenuMode ? 280 : 520, now);
        bFilter.frequency.exponentialRampToValueAtTime(140, now + 0.18);
        bEnv.gain.setValueAtTime(0.0001, now);
        bEnv.gain.linearRampToValueAtTime(this.isMenuMode ? 0.11 : 0.18, now + 0.012);
        bEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
        bOsc.connect(bFilter);
        bFilter.connect(bEnv);
        bEnv.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + 0.22);

        // Bright synth arpeggio
        if (!this.isMenuMode || idx % 2 === 0) {
          const aOsc = this.ctx.createOscillator();
          const aEnv = this.ctx.createGain();
          aOsc.type = 'triangle';
          aOsc.frequency.setValueAtTime(arpNotes[idx], now);
          aEnv.gain.setValueAtTime(0.0001, now);
          aEnv.gain.linearRampToValueAtTime(this.isMenuMode ? 0.045 : 0.065, now + 0.01);
          aEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
          aOsc.connect(aEnv);
          aEnv.connect(this.musicGain);
          aOsc.start(now);
          aOsc.stop(now + 0.18);
        }
      }
      this.step = (this.step + 1) % 16;
      this.musicTimer = window.setTimeout(scheduleStep, 238);
    };

    scheduleStep();
  }

  private playKick(time: number, vol = 0.55): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.13);
    env.gain.setValueAtTime(vol, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playHat(time: number, vol = 0.05): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.04);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(vol, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.038);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    src.start(time);
  }

  private playSnare(time: number): void {
    if (!this.ctx || !this.musicGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.11);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.14, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    src.start(time);
  }

  public stop(): void {
    this.isMusicPlaying = false;
    this.clearMusicTimer();
  }

  public playCoin(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCoinTime < 0.45) {
      this.coinComboCount = Math.min(8, this.coinComboCount + 1);
    } else {
      this.coinComboCount = 0;
    }
    this.lastCoinTime = now;
    const baseFreq = 780 + this.coinComboCount * 52;

    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.setValueAtTime(baseFreq * 1.33, now + 0.055);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playRare(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.2, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playSignature(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.22, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playSlide(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.22);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.2);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(now);
  }

  public playLaneSwitch(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.055);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPowerUp(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [330, 440, 554.37, 659.25, 880];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.11, t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(filter);
      filter.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playShieldBreak(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [960, 680, 420, 260];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.03;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.2);
      env.gain.setValueAtTime(0.2, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playCrash(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    // Low thump
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
    env.gain.setValueAtTime(0.32, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);

    // Impact noise
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.28);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.26);
    const nEnv = this.ctx.createGain();
    nEnv.gain.setValueAtTime(0.26, now);
    nEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    src.connect(filter);
    filter.connect(nEnv);
    nEnv.connect(this.sfxGain);
    src.start(now);
  }

  public playClick(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);
    env.gain.setValueAtTime(0.11, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playPurchase(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(0.14, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playError(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.setValueAtTime(145, now + 0.08);
    env.gain.setValueAtTime(0.09, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export const audioEngine = new AudioEngine();

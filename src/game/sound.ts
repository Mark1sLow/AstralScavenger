import { DebrisType } from './types';

export interface SoundConfig {
  masterSound: boolean;
  uiSound: boolean;
  fxSound: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private config: SoundConfig = {
    masterSound: true,
    uiSound: true,
    fxSound: true,
  };

  setConfig(config: SoundConfig): void {
    this.config = { ...config };
  }

  getConfig(): SoundConfig {
    return this.config;
  }

  private ensureContext(category: 'ui' | 'fx'): AudioContext | null {
    if (!this.config.masterSound) return null;
    if (category === 'ui' && !this.config.uiSound) return null;
    if (category === 'fx' && !this.config.fxSound) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playClick(): void {
    const ctx = this.ensureContext('ui');
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playCollect(type: DebrisType): void {
    const ctx = this.ensureContext('fx');
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === DebrisType.Diamond) {
      this.playTone(ctx, 880, 1318.5, 0.14, 'triangle', 0.09, now);
      this.playTone(ctx, 1318.5, 1760, 0.16, 'sine', 0.07, now + 0.06);
    } else if (type === DebrisType.Gold) {
      this.playTone(ctx, 659.25, 987.77, 0.12, 'triangle', 0.08, now);
    } else if (type === DebrisType.Fuel) {
      this.playTone(ctx, 330, 660, 0.18, 'sine', 0.09, now);
    } else if (type === DebrisType.Energy) {
      this.playTone(ctx, 523.25, 783.99, 0.16, 'sine', 0.09, now);
    } else {
      this.playTone(ctx, 440, 620, 0.09, 'triangle', 0.07, now);
    }
  }

  playStepComplete(): void {
    const ctx = this.ensureContext('fx');
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 587.33, 783.99, 0.11, 'triangle', 0.08, now);
    this.playTone(ctx, 783.99, 1046.5, 0.15, 'sine', 0.08, now + 0.08);
  }

  playWarning(): void {
    const ctx = this.ensureContext('fx');
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 420, 280, 0.14, 'square', 0.055, now);
    this.playTone(ctx, 420, 240, 0.16, 'square', 0.055, now + 0.16);
  }

  playHit(fatal = false): void {
    const ctx = this.ensureContext('fx');
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(fatal ? 160 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (fatal ? 0.35 : 0.18));

    gain.gain.setValueAtTime(fatal ? 0.16 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (fatal ? 0.36 : 0.19));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + (fatal ? 0.38 : 0.2));
  }

  playLevelComplete(): void {
    const ctx = this.ensureContext('fx');
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, freq, freq * 1.02, 0.18, 'triangle', 0.08, now + idx * 0.075);
    });
  }

  playGameOver(): void {
    const ctx = this.ensureContext('fx');
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 293.66, 220.0];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, freq, freq * 0.96, 0.22, 'sawtooth', 0.065, now + idx * 0.1);
    });
  }

  private playTone(
    ctx: AudioContext,
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }
}

export const soundEngine = new SoundEngine();

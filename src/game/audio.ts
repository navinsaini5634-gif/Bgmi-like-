import type { WeaponId } from './types';

/**
 * Zero-dependency Web Audio procedural tactical SFX synthesizer.
 * Generates punchy gunshots, hitmarkers, headshots, footsteps, reloads, heals,
 * sniper warning glints, airdrop plane rumble, and victory/defeat stings.
 */
export class TacticalAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);

      // Pre-generate 1.5s white noise buffer for gunshots/impacts
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 1.5);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getReady(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted) return null;
    if (!this.ctx || !this.masterGain) this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, out: this.masterGain };
  }

  public playGunshot(weaponId: WeaponId, distanceScale = 1): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const vol = Math.max(0.05, Math.min(1, distanceScale));
    const jitter = 0.94 + Math.random() * 0.12;

    // Noise burst (muzzle blast)
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    const osc = ctx.createOscillator();
    const oscEnv = ctx.createGain();

    if (weaponId === 'kar98k' || weaponId === 'awm') {
      // Heavy thunderous sniper boom + crack
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((weaponId === 'awm' ? 780 : 950) * jitter, now);
      filter.Q.value = 0.7;

      env.gain.setValueAtTime(0.95 * vol, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + (weaponId === 'awm' ? 0.42 : 0.34));

      osc.type = 'triangle';
      osc.frequency.setValueAtTime((weaponId === 'awm' ? 125 : 150) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
      oscEnv.gain.setValueAtTime(0.85 * vol, now);
      oscEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    } else if (weaponId === 'ump45') {
      // Crisp tight SMG thump
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 * jitter, now);
      filter.Q.value = 1.1;

      env.gain.setValueAtTime(0.55 * vol, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(210 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
      oscEnv.gain.setValueAtTime(0.45 * vol, now);
      oscEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else {
      // M416 punchy 5.56 tactical crack
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650 * jitter, now);
      filter.Q.value = 0.9;

      env.gain.setValueAtTime(0.72 * vol, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      oscEnv.gain.setValueAtTime(0.48 * vol, now);
      oscEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    }

    src.connect(filter);
    filter.connect(env);
    env.connect(out);
    src.start(now);
    src.stop(now + 0.45);

    osc.connect(oscEnv);
    oscEnv.connect(out);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playHitMarker(headshot: boolean): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    if (headshot) {
      // Metallic helmet dink!
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1920, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      env.gain.setValueAtTime(0.5, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.05);
      env.gain.setValueAtTime(0.32, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }
    osc.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playKillConfirm(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const notes = [660, 990];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      env.gain.setValueAtTime(0.35, now + i * 0.07);
      env.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
      osc.connect(env);
      env.connect(out);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.2);
    });
  }

  public playPlayerHurt(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    env.gain.setValueAtTime(0.45, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playFootstep(sprinting: boolean): void {
    const ready = this.getReady();
    if (!ready || !this.noiseBuffer) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = (sprinting ? 460 : 320) * (0.9 + Math.random() * 0.2);

    const env = ctx.createGain();
    env.gain.setValueAtTime(sprinting ? 0.18 : 0.11, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(filter);
    filter.connect(env);
    env.connect(out);
    src.start(now);
    src.stop(now + 0.08);
  }

  public playReloadClick(stage: 'start' | 'end'): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(stage === 'start' ? 380 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(stage === 'start' ? 220 : 880, now + 0.05);
    env.gain.setValueAtTime(0.18, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playLootPickup(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    [520, 740].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      env.gain.setValueAtTime(0.22, now + idx * 0.055);
      env.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.12);
      osc.connect(env);
      env.connect(out);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.14);
    });
  }

  public playSniperTelegraph(): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.linearRampToValueAtTime(1640, now + 0.25);
    env.gain.setValueAtTime(0.16, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playOutcomeSting(victory: boolean): void {
    const ready = this.getReady();
    if (!ready) return;
    const { ctx, out } = ready;
    const now = ctx.currentTime;
    const seq = victory ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 277.18, 220];
    seq.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      const t = now + i * (victory ? 0.11 : 0.18);
      osc.frequency.setValueAtTime(freq, t);
      env.gain.setValueAtTime(victory ? 0.32 : 0.22, t);
      env.gain.exponentialRampToValueAtTime(0.001, t + (victory ? 0.45 : 0.5));
      osc.connect(env);
      env.connect(out);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }
}

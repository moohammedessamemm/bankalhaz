'use client';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDice() {
    for (let i = 0; i < 5; i++) {
      this.tone(180 + Math.random() * 240, 0.05, 'triangle', 0.07, i * 0.055);
    }
  }

  playStep() {
    this.tone(520, 0.06, 'sine', 0.05);
  }

  playCashIn() {
    this.tone(587.33, 0.1, 'triangle', 0.09, 0);
    this.tone(880, 0.18, 'triangle', 0.09, 0.07);
  }

  playCashOut() {
    this.tone(330, 0.12, 'sawtooth', 0.05, 0);
    this.tone(246.94, 0.18, 'sawtooth', 0.05, 0.09);
  }

  playBuild() {
    this.tone(392, 0.08, 'square', 0.05, 0);
    this.tone(523.25, 0.09, 'square', 0.05, 0.07);
    this.tone(659.25, 0.14, 'square', 0.05, 0.14);
  }

  playPrison() {
    this.tone(196, 0.2, 'sawtooth', 0.07, 0);
    this.tone(146.83, 0.35, 'sawtooth', 0.07, 0.16);
  }

  playBid() {
    // Crisp wooden tap + warm rising two-note bell chime
    this.tone(240, 0.045, 'triangle', 0.08, 0);
    this.tone(783.99, 0.09, 'sine', 0.065, 0.02); // G5
    this.tone(1046.5, 0.14, 'triangle', 0.055, 0.065); // C6
  }

  playAuctionWon() {
    // Double gavel tap + winning chord
    this.tone(220, 0.055, 'triangle', 0.09, 0);
    this.tone(220, 0.055, 'triangle', 0.09, 0.08);
    this.tone(523.25, 0.14, 'triangle', 0.075, 0.16);
    this.tone(659.25, 0.16, 'triangle', 0.075, 0.22);
    this.tone(783.99, 0.22, 'sine', 0.08, 0.28);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.25, 'triangle', 0.1, i * 0.11));
  }
}

export const soundFX = new SoundEngine();

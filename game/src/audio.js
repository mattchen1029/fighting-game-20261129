// Ember Clash — tiny synthesized sound effects. No audio files: every
// sound is an oscillator burst through WebAudio, so the game ships no
// media and makes no network request. Silently inert until the first
// user gesture unlocks the audio context.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._unlock = () => this.unlock();
    window.addEventListener('keydown', this._unlock, { once: true });
    window.addEventListener('mousedown', this._unlock, { once: true });
  }

  unlock() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, duration, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {
      // Audio is decoration; a failure must never break the fight.
    }
  }

  punch() { this._tone(190, 0.08, 'square', 0.16, 90); }
  kick() { this._tone(130, 0.12, 'square', 0.2, 55); }
  block() { this._tone(520, 0.05, 'triangle', 0.1, 420); }
  special() { this._tone(880, 0.28, 'sawtooth', 0.14, 180); }
  jump() { this._tone(300, 0.12, 'sine', 0.08, 520); }
  ko() {
    this._tone(220, 0.5, 'sawtooth', 0.2, 55);
    this._tone(110, 0.7, 'square', 0.14, 40);
  }
  round() { this._tone(660, 0.14, 'triangle', 0.16, 660); this._tone(990, 0.2, 'triangle', 0.14, 990); }
}

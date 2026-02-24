// ============================================================
// AudioManager.js — Procedural Web Audio API sound effects
// ============================================================

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.initialized = false;
    this.muted = false;
  }

  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    } catch (e) {
      console.warn('Audio not available:', e);
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _osc(type, freq, duration, volume = 0.3, detune = 0) {
    if (!this.initialized || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + duration);
  }

  _noise(duration, volume = 0.2) {
    if (!this.initialized || this.muted) return;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1000;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();
  }

  playShoot() {
    // Pew! — quick rising frequency
    this._osc('square', 400, 0.1, 0.15);
    this._osc('sine', 800, 0.08, 0.1);
    setTimeout(() => this._osc('sine', 1200, 0.05, 0.08), 30);
  }

  playCandy() {
    // Pop! — bubbly candy sound
    this._osc('sine', 600, 0.15, 0.2);
    this._osc('sine', 900, 0.1, 0.15, 50);
    setTimeout(() => this._osc('sine', 1100, 0.08, 0.12), 50);
    setTimeout(() => this._osc('triangle', 1400, 0.06, 0.1), 80);
  }

  playTailWhip() {
    // Swoosh!
    if (!this.initialized || this.muted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
    this._noise(0.15, 0.1);
  }

  playHit() {
    // Splat!
    this._noise(0.15, 0.2);
    this._osc('square', 200, 0.1, 0.15);
    this._osc('sine', 150, 0.15, 0.1);
  }

  playEnemyHit() {
    // Enemy gets hit — comic bonk
    this._osc('sine', 500, 0.08, 0.2);
    this._osc('square', 300, 0.12, 0.1);
    setTimeout(() => this._osc('sine', 250, 0.1, 0.1), 50);
  }

  playEnemyShoot() {
    // Enemy projectile
    this._osc('sawtooth', 200, 0.15, 0.08);
    this._osc('square', 150, 0.1, 0.06);
  }

  playBossStun() {
    // Bonk! Boss gets stunned by candy
    this._osc('sine', 800, 0.1, 0.25);
    setTimeout(() => this._osc('sine', 600, 0.15, 0.2), 80);
    setTimeout(() => this._osc('sine', 400, 0.2, 0.15), 160);
    setTimeout(() => {
      // Dizzy swirl sound
      if (!this.initialized || this.muted) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, this.ctx.currentTime);
      const now = this.ctx.currentTime;
      for (let i = 0; i < 8; i++) {
        osc.frequency.setValueAtTime(500 + (i % 2) * 200, now + i * 0.1);
      }
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      osc.stop(now + 0.8);
    }, 300);
  }

  playDamage() {
    // Player takes damage
    this._osc('sawtooth', 100, 0.3, 0.2);
    this._noise(0.2, 0.15);
    this._osc('square', 80, 0.25, 0.15);
  }

  playExplosion() {
    this._noise(0.4, 0.3);
    this._osc('sine', 60, 0.5, 0.2);
    this._osc('sawtooth', 40, 0.3, 0.15);
  }

  playCelebration() {
    // Fanfare!
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this._osc('square', freq, 0.2, 0.15);
        this._osc('sine', freq, 0.3, 0.1);
      }, i * 120);
    });
  }

  playVictory() {
    const notes = [523, 587, 659, 784, 880, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this._osc('square', freq, 0.3, 0.15);
        this._osc('triangle', freq * 2, 0.2, 0.08);
      }, i * 150);
    });
  }

  playGameOver() {
    const notes = [400, 350, 300, 200];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this._osc('sawtooth', freq, 0.4, 0.15);
      }, i * 200);
    });
  }

  playMenuClick() {
    this._osc('sine', 800, 0.05, 0.1);
    this._osc('sine', 1200, 0.03, 0.08);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 0.4;
    }
    return this.muted;
  }
}

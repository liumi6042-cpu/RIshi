// Cozy procedural Japanese bathhouse Web Audio synth (zero external audio files)
class BathhouseAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.stepToggle = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  playTone(freq, duration = 0.16, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration = 0.12, volume = 0.08, filterFreq = 900) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  footstep(sprinting = false) {
    this.stepToggle = 1 - this.stepToggle;
    const base = this.stepToggle ? 155 : 185;
    this.playTone(base, 0.045, 'triangle', sprinting ? 0.075 : 0.045, 78);
  }

  pickup() {
    this.playTone(440, 0.08, 'triangle', 0.1, 620);
  }

  splash() {
    this.playNoise(0.26, 0.12, 650);
    this.playTone(320, 0.18, 'sine', 0.11, 560, 0.02);
    this.playTone(540, 0.18, 'sine', 0.08, 720, 0.09);
  }

  scrub() {
    this.playNoise(0.11, 0.09, 1750);
  }

  cleanSparkle() {
    this.playTone(587.3, 0.14, 'triangle', 0.1, null, 0);
    this.playTone(880, 0.16, 'triangle', 0.1, null, 0.08);
    this.playTone(1174.7, 0.24, 'sine', 0.11, null, 0.16);
  }

  coalFire() {
    this.playNoise(0.22, 0.14, 340);
    this.playTone(140, 0.16, 'sawtooth', 0.07, 230, 0.02);
  }

  coin(big = false) {
    this.playTone(987.8, 0.12, 'triangle', 0.11, null, 0);
    this.playTone(1318.5, 0.22, 'triangle', 0.12, null, 0.07);
    if (big) {
      this.playTone(1568, 0.28, 'sine', 0.12, null, 0.14);
      this.playTone(1975.5, 0.34, 'sine', 0.1, null, 0.21);
    }
  }

  catchFake() {
    this.playTone(280, 0.12, 'square', 0.08, 560, 0);
    this.playTone(560, 0.16, 'triangle', 0.11, 880, 0.09);
    this.coin(true);
  }

  gong() {
    this.playTone(196, 1.1, 'triangle', 0.16, 184);
    this.playTone(392, 0.9, 'sine', 0.09, 382);
    this.playTone(587.3, 0.7, 'sine', 0.05);
  }

  bellStart() {
    // Japanese pentatonic Yo-scale wind chime arpeggio
    const notes = [523.25, 587.33, 783.99, 880, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.35, 'sine', 0.09, null, idx * 0.09));
  }

  startAmbientChimes() {
    if (this.bgmTimer) return;
    // Gentle Japanese Hirajoshi pentatonic plucks every couple seconds
    const scale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      if (Math.random() < 0.65) {
        const note = scale[Math.floor(Math.random() * scale.length)];
        this.playTone(note, 0.65, 'sine', 0.032);
        if (Math.random() < 0.35) {
          const harmony = scale[Math.floor(Math.random() * scale.length)];
          this.playTone(harmony, 0.5, 'triangle', 0.02, null, 0.22);
        }
      }
    }, 1800);
  }
}

export const sound = new BathhouseAudio();

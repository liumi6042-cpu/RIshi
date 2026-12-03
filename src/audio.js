// Studio Audio Engine powered by sound-skills rendered MP3 assets in public/audio/
const SOUND_MANIFEST = {
  bgm: './audio/bgm_bathhouse.mp3',
  step1: './audio/sfx_step_1.mp3',
  step2: './audio/sfx_step_2.mp3',
  pickup: './audio/sfx_pickup.mp3',
  splash: './audio/sfx_splash.mp3',
  scrub: './audio/sfx_scrub.mp3',
  clean: './audio/sfx_clean.mp3',
  coal: './audio/sfx_coal.mp3',
  coin: './audio/sfx_coin.mp3',
  coinBig: './audio/sfx_coin_big.mp3',
  catchFake: './audio/sfx_catch_fake.mp3',
  gong: './audio/sfx_gong.mp3',
  bellStart: './audio/sfx_bell_start.mp3',
  teaPerfect: './audio/sfx_tea_perfect.mp3',
  teaMiss: './audio/sfx_tea_miss.mp3',
  bossPurify: './audio/sfx_boss_purify.mp3',
};

class BathhouseAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.buffers = new Map();
    this.loadingPromise = null;
    this.bgmSource = null;
    this.muted = false;
    this.stepToggle = 0;
    this.lastScrubTime = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.42;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this.preloadAll();
    }
    return this.ctx;
  }

  async preloadAll() {
    if (!this.ctx) return;
    const entries = Object.entries(SOUND_MANIFEST);
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          const buf = await this.ctx.decodeAudioData(arr);
          this.buffers.set(key, buf);
        } catch {
          // Graceful skip if individual clip fails
        }
      })
    );
    if (this._wantsBgm && !this.bgmSource) {
      this._startBgmLoop();
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.04);
    }
  }

  playBuffer(key, { volume = 1.0, rate = 1.0, jitter = 0.0 } = {}) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const buf = this.buffers.get(key);
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const finalRate = jitter > 0 ? rate * (1 + (Math.random() - 0.5) * 2 * jitter) : rate;
    src.playbackRate.value = Math.max(0.5, Math.min(2.0, finalRate));

    const g = ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(0);
  }

  _startBgmLoop() {
    if (!this.ctx || this.bgmSource) return;
    const buf = this.buffers.get('bgm');
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.bgmGain);
    src.start(0);
    this.bgmSource = src;
  }

  startAmbientChimes() {
    this._wantsBgm = true;
    this.ensureContext();
    if (this.buffers.has('bgm')) {
      this._startBgmLoop();
    } else if (this.loadingPromise) {
      this.loadingPromise.then(() => {
        if (this._wantsBgm && !this.bgmSource) this._startBgmLoop();
      });
    }
  }

  footstep(sprinting = false) {
    this.stepToggle = 1 - this.stepToggle;
    this.playBuffer(this.stepToggle ? 'step1' : 'step2', {
      volume: sprinting ? 0.34 : 0.22,
      rate: sprinting ? 1.12 : 1.0,
      jitter: 0.08,
    });
  }

  pickup() {
    this.playBuffer('pickup', { volume: 0.65, jitter: 0.05 });
  }

  splash() {
    this.playBuffer('splash', { volume: 0.78, jitter: 0.06 });
  }

  scrub() {
    const now = performance.now();
    if (now - this.lastScrubTime < 150) return;
    this.lastScrubTime = now;
    this.playBuffer('scrub', { volume: 0.55, jitter: 0.1 });
  }

  cleanSparkle() {
    this.playBuffer('clean', { volume: 0.75 });
  }

  coalFire() {
    this.playBuffer('coal', { volume: 0.72, jitter: 0.06 });
  }

  coin(big = false) {
    this.playBuffer(big ? 'coinBig' : 'coin', { volume: big ? 0.8 : 0.68, jitter: 0.04 });
  }

  catchFake() {
    this.playBuffer('catchFake', { volume: 0.85 });
  }

  gong() {
    this.playBuffer('gong', { volume: 0.85 });
  }

  bellStart() {
    this.playBuffer('bellStart', { volume: 0.78 });
  }

  teaPerfect(combo = 1) {
    const pitchBoost = 1 + Math.min(4, Math.max(0, combo - 1)) * 0.045;
    this.playBuffer('teaPerfect', { volume: 0.82, rate: pitchBoost });
  }

  teaMiss() {
    this.playBuffer('teaMiss', { volume: 0.7 });
  }

  bossPurify() {
    this.playBuffer('bossPurify', { volume: 0.92 });
  }
}

export const sound = new BathhouseAudio();

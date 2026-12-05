// Studio Audio Engine powered by sound-skills (18 categories x 5 variants = 90 handcrafted MP3 clips)
const CHOICE_STORAGE_KEY = 'yokai_bathhouse_sound_choices_v2';
const LEGACY_CHOICE_STORAGE_KEY = 'yokai_bathhouse_sound_choices_v1';
const VOLUME_STORAGE_KEY = 'yokai_bathhouse_volume_v1';

export const SOUND_VARIANTS = ['a', 'b', 'c', 'd', 'e'];

export const SOUND_PRESETS = {
  a: '方案 A · 温润和风',
  b: '方案 B · 清脆灵动',
  c: '方案 C · 梦幻治愈',
  d: '方案 D · 复古像素',
  e: '方案 E · 奇幻空灵',
};

export const SOUND_CATEGORIES = [
  {
    id: 'bgm',
    icon: '🏮',
    name: '汤屋背景音乐',
    desc: '店内循环播放的主旋律',
    fileBase: 'bgm',
    isBgm: true,
    variants: {
      a: '古筝笛韵',
      b: '灵动卡林巴',
      c: '星空钢琴',
      d: '像素町屋',
      e: '百鬼夜游',
    },
  },
  {
    id: 'step',
    icon: '🩴',
    name: '走动脚步声',
    desc: '在木地板走动与冲刺',
    fileBase: 'sfx_step',
    variants: {
      a: '温润木屐',
      b: '清脆竹屐',
      c: '柔和榻榻米',
      d: '像素轻步',
      e: '轻盈木箱',
    },
  },
  {
    id: 'pickup',
    icon: '🪵',
    name: '拿取与旋转',
    desc: '拿药浴牌、小食、旋转家具',
    fileBase: 'sfx_pickup',
    variants: {
      a: '木牌脆敲',
      b: '卡林巴轻拨',
      c: '古筝丝弦',
      d: '像素叮咚',
      e: '姆比拉玉响',
    },
  },
  {
    id: 'splash',
    icon: '♨️',
    name: '投放药浴水花',
    desc: '把柚子/樱花/硫磺投入池中',
    fileBase: 'sfx_splash',
    variants: {
      a: '温润清泉',
      b: '气泡噗咚',
      c: '灵泉涌动',
      d: '像素波纹',
      e: '秘境仙泉',
    },
  },
  {
    id: 'scrub',
    icon: '🧼',
    name: '刷池与搓澡',
    desc: '左右晃动刷脏池或帮河神搓泥',
    fileBase: 'sfx_scrub',
    variants: {
      a: '竹刷沙沙',
      b: '泡泡啵啵',
      c: '厚巾揉搓',
      d: '砂锤刷擦',
      e: '木刮哗啦',
    },
  },
  {
    id: 'clean',
    icon: '✨',
    name: '刷净与摆好家具',
    desc: '刷干净汤池、放好新家具、收碗',
    fileBase: 'sfx_clean',
    variants: {
      a: '编钟清辉',
      b: '木琴闪星',
      c: '琴瑟和鸣',
      d: '像素过关',
      e: '仙境回响',
    },
  },
  {
    id: 'coal',
    icon: '🔥',
    name: '锅炉添煤生火',
    desc: '往砖炉加煤炭与疏通烟道',
    fileBase: 'sfx_coal',
    variants: {
      a: '炭火轰鸣',
      b: '柴火爆裂',
      c: '熔炉重燃',
      d: '鼓风燃火',
      e: '太鼓烈焰',
    },
  },
  {
    id: 'sizzle',
    icon: '🍢',
    name: '二楼烤炉滋滋',
    desc: '炭火烤鳗鱼/盐烤香鱼与翻面刷酱',
    fileBase: 'sfx_sizzle',
    variants: {
      a: '炭火滋啦',
      b: '铁夹翻烤',
      c: '酱汁微沸',
      d: '像素煎烤',
      e: '炭炉爆香',
    },
  },
  {
    id: 'chop',
    icon: '🔪',
    name: '案板切寿司',
    desc: '二楼桧木案板切黄瓜卷寿司',
    fileBase: 'sfx_chop',
    variants: {
      a: '桧木剁切',
      b: '快刀连斩',
      c: '软竹卷帘',
      d: '像素切菜',
      e: '厨师利刃',
    },
  },
  {
    id: 'wok',
    icon: '🍲',
    name: '猛火颠勺翻炒',
    desc: '二楼拉面与关东煮汤锅翻炒锅气',
    fileBase: 'sfx_wok',
    variants: {
      a: '铁勺咕嘟',
      b: '猛火锅气',
      c: '暖汤轻舀',
      d: '像素爆炒',
      e: '大厨甩锅',
    },
  },
  {
    id: 'coin',
    icon: '💰',
    name: '结账收妖币',
    desc: '收银结账与普通小费',
    fileBase: 'sfx_coin',
    variants: {
      a: '尼泊尔铜铃',
      b: '银币叮当',
      c: '算盘落钱',
      d: '像素吃币',
      e: '灵玉清鸣',
    },
  },
  {
    id: 'coinBig',
    icon: '💎',
    name: '高额大奖赏金',
    desc: '大额结账、极品小费暴击',
    fileBase: 'sfx_coin_big',
    variants: {
      a: '竖琴金雨',
      b: '欢快掉宝',
      c: '古筝招财',
      d: '像素爆金',
      e: '招财铃雨',
    },
  },
  {
    id: 'catchFake',
    icon: '🍃',
    name: '拆穿树叶假钱',
    desc: '识破贪吃狸猫的假树叶钱',
    fileBase: 'sfx_catch_fake',
    variants: {
      a: '拍子木捉贼',
      b: '俏皮拨弦',
      c: '惊堂木重拍',
      d: '侦探指认',
      e: '神乐断案',
    },
  },
  {
    id: 'gong',
    icon: '🥁',
    name: '神明与 BOSS 驾到',
    desc: '稻荷狐神、淤泥河神进门铜锣',
    fileBase: 'sfx_gong',
    variants: {
      a: '古寺大锣',
      b: '神乐急鼓',
      c: '深渊重锣',
      d: '合成神威',
      e: '神社太鼓',
    },
  },
  {
    id: 'bellStart',
    icon: '🔔',
    name: '开张与扩建摇铃',
    desc: '夜晚开张、打烊、店铺升级',
    fileBase: 'sfx_bell_start',
    variants: {
      a: '迎客竖琴',
      b: '暖帘风铃',
      c: '华丽古筝',
      d: '像素开店',
      e: '神社祝祷',
    },
  },
  {
    id: 'teaPerfect',
    icon: '🍵',
    name: '控温与出餐极品',
    desc: '冲泡极品抹茶、神明汤或极品菜',
    fileBase: 'sfx_tea_perfect',
    variants: {
      a: '金钟清茗',
      b: '灵动叮咚',
      c: '仙露琼浆',
      d: '像素完美',
      e: '空灵玉露',
    },
  },
  {
    id: 'teaMiss',
    icon: '💨',
    name: '失误与卡壳提示',
    desc: '控温偏离、烤焦冒烟、钱不够',
    fileBase: 'sfx_tea_miss',
    variants: {
      a: '闷鼓轻叹',
      b: '俏皮噗嗤',
      c: '沉闷木鱼',
      d: '像素失手',
      e: '咕咚叹气',
    },
  },
  {
    id: 'bossPurify',
    icon: '🌊',
    name: '河神净化大庆典',
    desc: '洗净淤泥河神爆金币雨高潮',
    fileBase: 'sfx_boss_purify',
    variants: {
      a: '破泥金钟',
      b: '盛典狂欢',
      c: '神明飞升',
      d: '像素大胜',
      e: '龙神苏醒',
    },
  },
];

const CATEGORY_MAP = Object.fromEntries(SOUND_CATEGORIES.map((c) => [c.id, c]));

function clipUrl(categoryId, variant) {
  const cat = CATEGORY_MAP[categoryId];
  if (!cat) return null;
  const v = SOUND_VARIANTS.includes(variant) ? variant : 'a';
  return `./audio/${cat.fileBase}_${v}.mp3`;
}

function clipKey(categoryId, variant) {
  return `${categoryId}:${variant}`;
}

class BathhouseAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.buffers = new Map();
    this.inflight = new Map();
    this.bgmSource = null;
    this.lastAuditionSource = null;
    this.activeBgmVariant = null;
    this.muted = false;
    this.volumes = this._loadVolumes();
    this.stepToggle = 0;
    this.lastScrubTime = 0;
    this._wantsBgm = false;
    this.choices = this._loadChoices();
  }

  _loadVolumes() {
    const defaults = { master: 0.85, bgm: 0.70, sfx: 0.90 };
    try {
      const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
      if (!raw) return defaults;
      const p = JSON.parse(raw);
      return {
        master: typeof p.master === 'number' ? Math.max(0, Math.min(1, p.master)) : defaults.master,
        bgm: typeof p.bgm === 'number' ? Math.max(0, Math.min(1, p.bgm)) : defaults.bgm,
        sfx: typeof p.sfx === 'number' ? Math.max(0, Math.min(1, p.sfx)) : defaults.sfx,
      };
    } catch {
      return defaults;
    }
  }

  _saveVolumes() {
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, JSON.stringify(this.volumes));
    } catch {
      // Ignore storage quota errors
    }
  }

  _applyGains(smooth = true) {
    if (!this.ctx || !this.masterGain || !this.bgmGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.muted ? 0 : this.volumes.master;
    const bgmTarget = 0.62 * this.volumes.bgm;
    const sfxTarget = 1.0 * this.volumes.sfx;
    if (smooth) {
      this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.03);
      this.bgmGain.gain.setTargetAtTime(bgmTarget, now, 0.03);
      this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.03);
    } else {
      this.masterGain.gain.value = masterTarget;
      this.bgmGain.gain.value = bgmTarget;
      this.sfxGain.gain.value = sfxTarget;
    }
  }

  getVolumes() {
    return { ...this.volumes, muted: this.muted };
  }

  setMasterVolume(v) {
    this.volumes.master = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.volumes.master > 0 && this.muted) this.muted = false;
    this._saveVolumes();
    this._applyGains(true);
  }

  setBgmVolume(v) {
    this.volumes.bgm = Math.max(0, Math.min(1, Number(v) || 0));
    this._saveVolumes();
    this._applyGains(true);
  }

  setSfxVolume(v) {
    this.volumes.sfx = Math.max(0, Math.min(1, Number(v) || 0));
    this._saveVolumes();
    this._applyGains(true);
  }

  _loadChoices() {
    const defaults = {};
    for (const c of SOUND_CATEGORIES) defaults[c.id] = 'a';
    try {
      const raw = localStorage.getItem(CHOICE_STORAGE_KEY) || localStorage.getItem(LEGACY_CHOICE_STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      for (const c of SOUND_CATEGORIES) {
        if (SOUND_VARIANTS.includes(parsed[c.id])) {
          defaults[c.id] = parsed[c.id];
        }
      }
    } catch {
      // Ignore storage errors
    }
    return defaults;
  }

  _saveChoices() {
    try {
      localStorage.setItem(CHOICE_STORAGE_KEY, JSON.stringify(this.choices));
    } catch {
      // Ignore storage quota errors
    }
  }

  getChoice(categoryId) {
    return this.choices[categoryId] || 'a';
  }

  setChoice(categoryId, variant) {
    if (!CATEGORY_MAP[categoryId] || !SOUND_VARIANTS.includes(variant)) return;
    this.choices[categoryId] = variant;
    this._saveChoices();
    if (categoryId === 'bgm' && this._wantsBgm) {
      this._switchBgm(variant);
    } else {
      this.loadClip(categoryId, variant);
    }
  }

  applyStylePreset(variant) {
    if (!SOUND_VARIANTS.includes(variant)) return;
    for (const c of SOUND_CATEGORIES) {
      this.choices[c.id] = variant;
    }
    this._saveChoices();
    this.ensureContext();
    this.preloadSelected();
    if (this._wantsBgm || this.bgmSource) {
      this._switchBgm(variant);
    }
    this.audition('bellStart', variant);
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);

      this._applyGains(false);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this._startedInitialPreload) {
      this._startedInitialPreload = true;
      this.preloadSelected();
    }
    return this.ctx;
  }

  async loadClip(categoryId, variant) {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    const key = clipKey(categoryId, variant);
    if (this.buffers.has(key)) return this.buffers.get(key);
    if (this.inflight.has(key)) return this.inflight.get(key);

    const url = clipUrl(categoryId, variant);
    if (!url) return null;

    const promise = (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr);
        this.buffers.set(key, buf);
        return buf;
      } catch {
        return null;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    return promise;
  }

  async preloadSelected() {
    await Promise.all(SOUND_CATEGORIES.map((c) => this.loadClip(c.id, this.getChoice(c.id))));
    if (this._wantsBgm && !this.bgmSource) {
      this._switchBgm(this.getChoice('bgm'));
    }
  }

  preloadAllVariants() {
    // Only warm up active clips immediately; other variants preload lazily on hover/click so opening the studio is instant!
    this.ensureContext();
    this.preloadSelected();
  }

  setMuted(muted) {
    this.muted = muted;
    this._applyGains(true);
  }

  suspendForBackground() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      this.ctx.suspend().catch(() => {});
    } catch {
      // Ignore suspend errors
    }
  }

  resumeFromBackground() {
    if (!this.ctx || this.ctx.state !== 'suspended' || this.muted) return;
    try {
      this.ctx.resume().catch(() => {});
    } catch {
      // Ignore resume errors
    }
  }

  shutdown() {
    this._wantsBgm = false;
    if (this.lastAuditionSource) {
      try {
        this.lastAuditionSource.stop();
        this.lastAuditionSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.lastAuditionSource = null;
    }
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.bgmSource = null;
    }
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.value = 0;
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      try {
        this.ctx.close().catch(() => {});
      } catch {
        // Ignore close errors
      }
    }
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
  }

  _playDecodedBuffer(buf, { volume = 1.0, rate = 1.0, jitter = 0.0, isAudition = false } = {}) {
    if (!this.ctx || !buf || this.muted) return;
    if (isAudition && this.lastAuditionSource) {
      try {
        this.lastAuditionSource.stop();
        this.lastAuditionSource.disconnect();
      } catch {
        // Ignore already-finished audition clip
      }
      this.lastAuditionSource = null;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const finalRate = jitter > 0 ? rate * (1 + (Math.random() - 0.5) * 2 * jitter) : rate;
    src.playbackRate.value = Math.max(0.5, Math.min(2.0, finalRate));

    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(this.sfxGain);
    if (isAudition) {
      this.lastAuditionSource = src;
      src.onended = () => {
        if (this.lastAuditionSource === src) this.lastAuditionSource = null;
      };
    }
    src.start(0);
  }

  playCategory(categoryId, opts = {}) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const variant = this.getChoice(categoryId);
    const key = clipKey(categoryId, variant);
    const buf = this.buffers.get(key);
    if (buf) {
      this._playDecodedBuffer(buf, opts);
    } else {
      this.loadClip(categoryId, variant).then((loaded) => {
        if (loaded) this._playDecodedBuffer(loaded, opts);
      });
    }
  }

  async _switchBgm(variant) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.activeBgmVariant = variant;
    const buf = await this.loadClip('bgm', variant);
    if (!buf || this.activeBgmVariant !== variant) return;

    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
        this.bgmSource.disconnect();
      } catch {
        // Already stopped
      }
      this.bgmSource = null;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.bgmGain);
    src.start(0);
    this.bgmSource = src;
  }

  async audition(categoryId, variant) {
    if (!CATEGORY_MAP[categoryId] || !SOUND_VARIANTS.includes(variant)) return;
    this.ensureContext();
    if (this.muted) {
      this.setMuted(false);
    }
    this.choices[categoryId] = variant;
    this._saveChoices();

    if (categoryId === 'bgm') {
      this._wantsBgm = true;
      await this._switchBgm(variant);
      return;
    }

    const buf = await this.loadClip(categoryId, variant);
    if (buf) {
      this._playDecodedBuffer(buf, { volume: 0.9, rate: 1.0, jitter: 0.0, isAudition: true });
    }
  }

  startAmbientChimes() {
    this._wantsBgm = true;
    this.ensureContext();
    if (!this.bgmSource) {
      this._switchBgm(this.getChoice('bgm'));
    }
  }

  footstep(sprinting = false) {
    this.stepToggle = 1 - this.stepToggle;
    const stepPitch = this.stepToggle ? 1.04 : 0.96;
    this.playCategory('step', {
      volume: sprinting ? 0.36 : 0.24,
      rate: (sprinting ? 1.12 : 1.0) * stepPitch,
      jitter: 0.05,
    });
  }

  pickup() {
    this.playCategory('pickup', { volume: 0.68, jitter: 0.05 });
  }

  splash() {
    this.playCategory('splash', { volume: 0.78, jitter: 0.05 });
  }

  scrub() {
    const now = performance.now();
    if (now - this.lastScrubTime < 150) return;
    this.lastScrubTime = now;
    this.playCategory('scrub', { volume: 0.56, jitter: 0.08 });
  }

  cleanSparkle() {
    this.playCategory('clean', { volume: 0.78 });
  }

  coalFire() {
    this.playCategory('coal', { volume: 0.74, jitter: 0.05 });
  }

  sizzle() {
    this.playCategory('sizzle', { volume: 0.80, jitter: 0.06 });
  }

  chop() {
    this.playCategory('chop', { volume: 0.76, jitter: 0.07 });
  }

  wok() {
    this.playCategory('wok', { volume: 0.78, jitter: 0.06 });
  }

  coin(big = false) {
    this.playCategory(big ? 'coinBig' : 'coin', { volume: big ? 0.82 : 0.70, jitter: 0.04 });
  }

  catchFake() {
    this.playCategory('catchFake', { volume: 0.86 });
  }

  gong() {
    this.playCategory('gong', { volume: 0.86 });
  }

  bellStart() {
    this.playCategory('bellStart', { volume: 0.78 });
  }

  teaPerfect(combo = 1) {
    const pitchBoost = 1 + Math.min(4, Math.max(0, combo - 1)) * 0.045;
    this.playCategory('teaPerfect', { volume: 0.84, rate: pitchBoost });
  }

  teaMiss() {
    this.playCategory('teaMiss', { volume: 0.72 });
  }

  bossPurify() {
    this.playCategory('bossPurify', { volume: 0.92 });
  }
}

export const sound = new BathhouseAudio();

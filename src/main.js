import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildBathhouseScene, HERB_STYLES } from './bathhouseScene.js';
import { createBathhouseEnvMap } from './voxelEngine.js';
import { buildWorkerMesh, buildYokaiMesh, YOKAI_CATALOG } from './yokaiModels.js';
import { createFirstPersonHand, ITEM_LABELS } from './firstPersonHand.js';
import { updateBubbleSprite } from './voxelBuilder.js';
import { sound } from './audio.js';

const NIGHT_DURATION = 150;
const SAVE_KEY = 'yokai_bathhouse_save_v2';

// --- 5 Strategic Night Policies (pick 1 of 3 before every night!) ---
const NIGHT_POLICIES = [
  {
    id: 'sakura_chill',
    icon: '🌸',
    name: '樱花悠闲夜',
    desc: '微风暖夜，客人更有耐心，泡「樱花汤」额外 +50% 小费，适合轻松攒钱扩建。',
    tag: '舒缓 · 樱花小费 +50%',
    weather: 'clear',
    spawnRateMult: 0.92,
    payMult: 1.05,
    pool: ['kappa', 'lantern', 'tanuki', 'yukionna'],
    bossGuarantee: false,
  },
  {
    id: 'tea_ceremony',
    icon: '🍵',
    name: '茶道品鉴夜',
    desc: '今晚客人们专程来品茶！现沏抹茶与小食需求大增，小食/极品茶小费 +60%！',
    tag: '控温冲泡 · 小食 +60%',
    weather: 'clear',
    spawnRateMult: 1.0,
    payMult: 1.1,
    snackBonusMult: 1.6,
    forceMatchaChance: 0.65,
    pool: ['yukionna', 'tanuki', 'kappa', 'lantern'],
    bossGuarantee: false,
  },
  {
    id: 'storm_rush',
    icon: '🌧️',
    name: '暴雨雷电夜',
    desc: '桥外下起大雨，避雨妖怪蜂拥而来！全店收益 +25%，但客流更快且偶尔带进水渍。',
    tag: '雨夜高潮 · 全收益 +25%',
    weather: 'rain',
    spawnRateMult: 1.28,
    payMult: 1.25,
    rainPuddleChance: 0.35,
    pool: ['kappa', 'lantern', 'tanuki', 'yukionna'],
    bossGuarantee: false,
  },
  {
    id: 'tanuki_prank',
    icon: '🍃',
    name: '狸猫捣蛋夜',
    desc: '一群调皮贪吃狸猫结伴来泡澡！拆穿树叶假钱奖励翻倍 (+32 妖币)，眼疾手快赚翻天！',
    tag: '抓假钱专场 · 罚金翻倍',
    weather: 'clear',
    spawnRateMult: 1.12,
    payMult: 1.0,
    fakeCatchBonus: 32,
    pool: ['tanuki', 'tanuki', 'tanuki', 'kappa', 'lantern'],
    bossGuarantee: false,
  },
  {
    id: 'boss_gods',
    icon: '🌊',
    name: '百神驾临夜',
    desc: '浑身黑泥的「淤泥河神 BOSS」与「稻荷狐神」联袂登场！调配秘制神明汤+狂刷搓澡赢金币雨！',
    tag: 'BOSS 高燃 · 巨额赏赐',
    weather: 'rain',
    spawnRateMult: 1.05,
    payMult: 1.2,
    pool: ['kappa', 'yukionna', 'tanuki', 'lantern'],
    bossGuarantee: true,
  },
];

// --- Multi-Level Workers (Lv.1~3) & Bathhouse Expansion Upgrades ---
const SHOP_CATALOG = [
  {
    id: 'shoes',
    kind: 'upgrade',
    title: '👟 轻便木屐草鞋',
    desc: '跑腿速度 +28%，冲刺体力恢复快一倍！',
    cost: 75,
  },
  {
    id: 'soot',
    kind: 'worker',
    role: 'soot',
    title: '⚫ 小煤球（烧水帮手）',
    costs: [110, 170, 260],
    levelDescs: [
      'Lv.1：两只小煤球自动往砖炉添煤保持水温。',
      'Lv.2：奔跑更快，单次添煤升温大幅提升。',
      'Lv.3：解锁绝技「烟道神修」——自动疏通卡壳冒黑烟的锅炉！',
    ],
  },
  {
    id: 'bigBoiler',
    kind: 'upgrade',
    title: '🔥 紫铜保温大锅炉',
    desc: '全店水温掉温速度减半，单次添煤保温更持久！',
    cost: 150,
  },
  {
    id: 'frog',
    kind: 'worker',
    role: 'frog',
    title: '🐸 青蛙伙计（刷池保洁）',
    costs: [200, 260, 360],
    levelDescs: [
      'Lv.1：扛大木刷自动刷净脏池、擦干河童水渍。',
      'Lv.2：解锁绝技「合力洗神」——主动冲去帮刷淤泥河神 BOSS！',
      'Lv.3：极速刷洗，每次刷净汤池额外送 +6 妖币洁净好评！',
    ],
  },
  {
    id: 'luxuryTub',
    kind: 'expansion',
    title: '🏗️ 扩建：4号豪华金边大池',
    desc: '把大堂榻榻米空位原地扩建成金边大池！该池汤费 +50%，客流上限增至 6 位！',
    cost: 280,
  },
  {
    id: 'foxClerk',
    kind: 'worker',
    role: 'foxClerk',
    title: '🦊 狐狸账房（迎客收银）',
    costs: [320, 380, 480],
    levelDescs: [
      'Lv.1：守在玄关收银台自动结账、一眼拆穿狸猫树叶假钱！',
      'Lv.2：口才极佳，全店客人结账小费永久 +20%！',
      'Lv.3：解锁绝技「顺手送饮」——自动帮泡澡客人递冰牛奶/毛巾！',
    ],
  },
  {
    id: 'deluxe',
    kind: 'expansion',
    title: '🏮 汤屋豪华扩装（樱花灯笼）',
    desc: '玄关添置盛开樱花盆景、大堂加挂喜庆灯笼，全店所有收入永久 +25%！',
    cost: 460,
  },
];

// --- Three.js Renderer, Shadows, EnvMap, UnrealBloom & First-Person Camera ---
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.environment = createBathhouseEnvMap(renderer);

const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 95);
camera.rotation.order = 'YXZ';
scene.add(camera);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.44,
  0.78,
  0.86
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const world = buildBathhouseScene(scene);
const fpHand = createFirstPersonHand(camera);

// --- DOM References ---
const elTopHud = document.getElementById('top-hud');
const elNight = document.getElementById('hud-night');
const elClock = document.getElementById('hud-clock');
const elPolicyPill = document.getElementById('pill-policy');
const elCoins = document.getElementById('hud-coins');
const elBoilerPill = document.getElementById('pill-boiler');
const elBoilerBar = document.getElementById('boiler-bar');
const elBoilerText = document.getElementById('hud-boiler-text');
const elComboPill = document.getElementById('pill-combo');
const elBlessingPill = document.getElementById('pill-blessing');
const elBlessingSec = document.getElementById('blessing-sec');
const elBanner = document.getElementById('event-banner');
const elCrosshairWrap = document.getElementById('crosshair-wrap');
const elCrosshair = document.getElementById('crosshair');
const elActionHint = document.getElementById('action-hint');
const elBrewMeter = document.getElementById('brew-meter');
const elBrewTitle = document.getElementById('brew-title');
const elBrewCursor = document.getElementById('brew-cursor');
const elBottomStatus = document.getElementById('bottom-status');
const elHeldName = document.getElementById('held-name');
const elStaminaFill = document.getElementById('stamina-fill');
const elPcTips = document.getElementById('pc-tips');
const elVignette = document.getElementById('temp-vignette');
const elTouchControls = document.getElementById('touch-controls');
const elStartOverlay = document.getElementById('start-overlay');
const elResetSaveBtn = document.getElementById('btn-reset-save');
const elPolicyModal = document.getElementById('policy-modal');
const elPolicyGrid = document.getElementById('policy-grid');
const elPolicyBadge = document.getElementById('policy-night-badge');
const elHireModal = document.getElementById('hire-modal');
const elHireCoins = document.getElementById('hire-coins');
const elHireList = document.getElementById('hire-list');
const elCodexModal = document.getElementById('codex-modal');
const elCodexList = document.getElementById('codex-list');
const elCodexCount = document.getElementById('codex-count');
const elSummaryModal = document.getElementById('summary-modal');

// --- Game State (Persisted to localStorage!) ---
const state = {
  phase: 'title', // title | policy | playing | hire | codex | summary
  returnPhase: 'playing',
  night: 1,
  timeLeft: NIGHT_DURATION,
  coins: 20,
  nightEarned: 0,
  nightGuestsServed: 0,
  combo: 1,
  maxComboThisNight: 1,
  activePolicy: NIGHT_POLICIES[0],
  boilerTemp: 92,
  boilerClogged: false,
  boilerClogHits: 0,
  clogCooldown: 48,
  boilerWentCold: false,
  caughtTanukiCount: 0,
  servedInariCount: 0,
  purifiedBossCount: 0,
  blessingTimer: 0,
  heldItem: null,
  heldQuality: 'normal', // 'normal' | 'perfect'
  stamina: 100,
  owned: new Set(),
  workerLevels: { soot: 0, frog: 0, foxClerk: 0 },
  servedStats: { kappa: 0, tanuki: 0, lantern: 0, yukionna: 0, inari: 0, rivergod: 0 },
  souvenirs: new Set(),
  spawnTimer: 2.0,
  spawnedThisNight: 0,
  vipSpawnedThisNight: false,
  bossSpawnedThisNight: false,
  touchMode: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
  bannerTimer: 0,
  brewing: { active: false, itemId: null, value: 0, dir: 1 },
};

const player = {
  pos: new THREE.Vector3(2.4, 1.58, 5.8),
  yaw: 0.28,
  pitch: -0.06,
  radius: 0.42,
  stepAccum: 0,
};

const guests = [];
const workers = [];
const raycaster = new THREE.Raycaster();
const centerNDC = new THREE.Vector2(0, 0);
let currentTarget = null;

// --- Persistence (localStorage Auto-Save) ---
function saveProgress() {
  try {
    const payload = {
      night: state.night,
      coins: state.coins,
      owned: Array.from(state.owned),
      workerLevels: state.workerLevels,
      servedStats: state.servedStats,
      souvenirs: Array.from(state.souvenirs),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {}
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || typeof data.night !== 'number') return false;
    state.night = Math.max(1, data.night);
    state.coins = Math.max(0, data.coins ?? 20);
    state.owned = new Set(data.owned || []);
    state.workerLevels = { soot: 0, frog: 0, foxClerk: 0, ...(data.workerLevels || {}) };
    state.servedStats = { kappa: 0, tanuki: 0, lantern: 0, yukionna: 0, inari: 0, rivergod: 0, ...(data.servedStats || {}) };
    state.souvenirs = new Set(data.souvenirs || []);

    // Restore unlocked 3D scene expansions, workers & 3D souvenir trophies!
    if (state.owned.has('luxuryTub')) world.unlockLuxuryTub();
    if (state.owned.has('deluxe')) world.unlockDeluxeDecor();
    for (const [role, lv] of Object.entries(state.workerLevels)) {
      if (lv > 0) spawnWorker(role);
    }
    for (const sid of state.souvenirs) {
      world.unlockSouvenirVisual(sid, false);
    }
    elCoins.textContent = String(state.coins);
    document.getElementById('btn-start').textContent = `🔔 继续第 ${state.night} 晚经营`;
    elResetSaveBtn.classList.remove('hidden');
    return true;
  } catch {
    return false;
  }
}

// --- HUD Helpers ---
function showBanner(msg, duration = 3.2) {
  elBanner.textContent = msg;
  elBanner.classList.remove('hidden');
  state.bannerTimer = duration;
}

function bumpCombo(delta = 1) {
  if (delta > 0) {
    state.combo = Math.min(5, state.combo + delta);
    state.maxComboThisNight = Math.max(state.maxComboThisNight, state.combo);
  } else {
    state.combo = 1;
  }
  if (state.combo >= 2) {
    const pct = (state.combo - 1) * 10;
    elComboPill.textContent = `🔥 连击 x${state.combo} (+${pct}%)`;
    elComboPill.classList.remove('hidden');
  } else {
    elComboPill.classList.add('hidden');
  }
}

function addCoins(amount, burstPos = null) {
  let mult = state.activePolicy?.payMult || 1.0;
  mult *= 1 + (state.combo - 1) * 0.1; // up to +40% combo bonus!
  if (state.blessingTimer > 0) mult *= 1.5;
  if (state.workerLevels.foxClerk >= 2) mult *= 1.2;
  if (state.owned.has('deluxe')) mult *= 1.25;
  if (state.souvenirs.has('inari')) mult *= 1.1; // Inari Red Torii souvenir permanent buff!

  const total = Math.max(1, Math.round(amount * mult));
  state.coins += total;
  state.nightEarned += total;
  elCoins.textContent = String(state.coins);
  elHireCoins.textContent = String(state.coins);
  if (burstPos) {
    world.spawnCoinBurst(burstPos.x, burstPos.y, burstPos.z, Math.min(14, Math.max(3, Math.floor(total / 7))));
  }
  sound.coin(total >= 36);
  saveProgress();
  return total;
}

function setHeldItem(itemId, quality = 'normal') {
  state.heldItem = itemId;
  state.heldQuality = itemId ? quality : 'normal';
  fpHand.setItem(itemId);
  if (!itemId) {
    elHeldName.textContent = '空手（对准脏池左右晃动即可刷）';
  } else {
    const qPrefix = quality === 'perfect' ? '✨ 极品·' : '';
    elHeldName.textContent = `${qPrefix}${ITEM_LABELS[itemId]}`;
  }
}

function recordGuestServed(kind) {
  state.servedStats[kind] = (state.servedStats[kind] || 0) + 1;
  const def = YOKAI_CATALOG[kind];
  if (def?.souvenir && !state.souvenirs.has(kind) && state.servedStats[kind] >= def.souvenir.targetCount) {
    state.souvenirs.add(kind);
    world.unlockSouvenirVisual(kind, true);
    sound.bellStart();
    showBanner(`🏆 解锁纪念品「${def.souvenir.name}」！已摆上玄关陈列架（${def.souvenir.buff}）`, 4.6);
  }
  saveProgress();
}

// --- Spawn & AI for Yokai Guests (Including Mud River God BOSS!) ---
function getBridgeY(z) {
  const bz = world.bridgeStartZ ?? -10.8;
  if (z >= bz) return 0;
  const t = Math.max(0, Math.min(1, (bz - z) / 13.5));
  return Math.sin(t * Math.PI) * 0.68;
}

function spawnGuest(forcedKind = null) {
  const maxGuests = state.owned.has('luxuryTub') ? 6 : 4;
  if (!forcedKind && guests.length >= maxGuests) return;
  if (guests.length >= maxGuests + 1) return;

  let kind = forcedKind;
  if (!kind) {
    const pool = state.activePolicy?.pool || ['kappa', 'tanuki', 'lantern', 'yukionna'];
    const coldTub = world.tubs.find((t) => t.isCold);
    kind = pool[Math.floor(Math.random() * pool.length)];
    if (kind === 'yukionna' && coldTub && coldTub.occupant) {
      kind = 'tanuki';
    }
  }

  const def = YOKAI_CATALOG[kind];
  const visual = buildYokaiMesh(kind);
  visual.root.position.set((Math.random() - 0.5) * 1.6, getBridgeY(-23.2), -23.2);
  scene.add(visual.root);

  const wantedHerb = def.herbs[Math.floor(Math.random() * def.herbs.length)];
  let wantedSnack = def.snacks.length > 0 ? def.snacks[Math.floor(Math.random() * def.snacks.length)] : null;
  if (wantedSnack && state.activePolicy?.forceMatchaChance && Math.random() < state.activePolicy.forceMatchaChance) {
    wantedSnack = 'matcha';
  }

  const guest = {
    id: `guest_${Date.now()}_${Math.random()}`,
    kind,
    def,
    ...visual,
    state: 'entering',
    targetTub: null,
    wantedHerb,
    wantedSnack,
    herbSatisfied: false,
    snackRequested: false,
    snackSatisfied: false,
    soakTimer: 0,
    soakDuration: def.boss ? 999 : def.vip ? 28 : 24,
    // Mud River God BOSS two-stage purification progress!
    bossElixirApplied: false,
    bossScrubProgress: 0,
    bossPurified: false,
    patience: 1,
    tipBonus: 0,
    chilled: false,
    usedLuxuryTub: false,
    fakeCoinActive: false,
    fakeCoinCaught: false,
    fakeCoinTimer: 0,
    walkPhase: Math.random() * 6.28,
    slipTimer: 0,
    speed: def.boss ? 1.55 : def.vip ? 2.25 : 2.0 + Math.random() * 0.3,
  };

  world.interactables.push({
    mesh: visual.hitProxy,
    type: 'guest',
    id: guest.id,
    data: guest,
  });
  guests.push(guest);
  state.spawnedThisNight++;

  if (def.boss) {
    sound.gong();
    showBanner('🌊 BOSS大事件：「淤泥河神」踏桥而来！快调配「秘制神明汤」再狂刷洗净！', 5.2);
  } else if (def.vip) {
    sound.gong();
    showBanner('✨ 稀有贵客「稻荷狐神」踏过红桥来泡汤啦！', 4.4);
  }
}

function findAvailableTub(guest) {
  const freeTubs = world.tubs.filter((t) => t.unlocked && !t.occupant && !t.dirty && !t.muddyBoss);
  if (freeTubs.length === 0) return null;
  if (guest.def.strictCold) {
    return freeTubs.find((t) => t.isCold) || null;
  }
  if (guest.def.boss || guest.def.vip) {
    return freeTubs.find((t) => t.isLuxury) || freeTubs.find((t) => !t.isCold) || freeTubs[0];
  }
  if (guest.def.prefersCold) {
    return freeTubs.find((t) => t.isCold) || freeTubs[0];
  }
  return freeTubs.find((t) => !t.isCold) || freeTubs[0];
}

function moveToward(obj, targetVec, speed, dt) {
  const dx = targetVec.x - obj.position.x;
  const dz = targetVec.z - obj.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.14) return true;
  const step = Math.min(dist, speed * dt);
  obj.position.x += (dx / dist) * step;
  obj.position.z += (dz / dist) * step;
  obj.position.y = getBridgeY(obj.position.z);
  const desiredYaw = Math.atan2(dx, dz);
  let diff = desiredYaw - obj.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  obj.rotation.y += diff * Math.min(1, dt * 8);
  return false;
}

function removeGuest(guest) {
  scene.remove(guest.root);
  const idx = guests.indexOf(guest);
  if (idx >= 0) guests.splice(idx, 1);
  const iIdx = world.interactables.findIndex((it) => it.data === guest);
  if (iIdx >= 0) world.interactables.splice(iIdx, 1);
}

function triggerBossPurification(guest, tub) {
  if (guest.bossPurified) return;
  guest.bossPurified = true;
  if (guest.extras.mudForm) guest.extras.mudForm.visible = false;
  if (guest.extras.pureForm) guest.extras.pureForm.visible = true;
  tub.muddyBoss = false;
  tub.dirty = false;
  tub.herb = 'yuzu';
  world.applyTubVisual(tub);

  // Epic golden burst + coin rain + audio fanfare!
  sound.bossPurify();
  world.spawnScrubBubbles(tub.x, 1.3, tub.z, 0xffe066, 26);
  world.spawnCoinBurst(tub.x, 1.4, tub.z, 16);
  state.purifiedBossCount++;
  bumpCombo(2);
  const reward = addCoins(guest.def.basePay + guest.tipBonus, tub.soakPoint);
  recordGuestServed('rivergod');
  showBanner(`✨ 淤泥褪去！金光河神欣喜蜕变，豪撒金币雨 +${reward} 妖币！！`, 5.0);

  // Let the radiant Golden River God soak blissfully for 4s before heading out!
  guest.soakTimer = 0;
  guest.soakDuration = 4.0;
}

function completeGuestCheckout(guest, byWorker = false) {
  if (guest.state !== 'checkout') return;
  let base = guest.def.basePay;
  if (guest.usedLuxuryTub) base = Math.round(base * 1.5);
  if (guest.chilled) base = Math.round(base * 0.7);
  let pay = base + guest.tipBonus;

  if (guest.fakeCoinActive) {
    guest.fakeCoinCaught = true;
    guest.fakeCoinActive = false;
    let penalty = state.activePolicy?.fakeCatchBonus || 18;
    if (state.souvenirs.has('tanuki')) penalty += 8;
    pay += penalty;
    state.caughtTanukiCount++;
    bumpCombo(1);
    sound.catchFake();
    const earned = addCoins(pay, guest.root.position);
    showBanner(`🍃 拆穿贪吃狸猫的树叶假钱！它害羞赔了 ${earned} 妖币！`, 3.2);
  } else {
    if (!guest.chilled) bumpCombo(1);
    const earned = addCoins(pay, guest.root.position);
    if (guest.def.vip && !guest.def.boss) {
      state.servedInariCount++;
      state.blessingTimer = 20;
      sound.bellStart();
      showBanner(`🦊 稻荷狐神心满意足！赏赐 ${earned} 妖币 + 20秒妖币+50%祝福！`, 4.2);
    } else if (!byWorker) {
      showBanner(`🪙 招待了「${guest.def.name}」，进账 +${earned} 妖币`, 2.0);
    }
  }
  state.nightGuestsServed++;
  recordGuestServed(guest.kind);
  guest.state = 'exiting';
  updateBubbleSprite(guest.bubble, {
    icon: '😊',
    label: '好舒坦！',
    progress: 1,
    border: '#63e688',
    barColor: '#63e688',
  });
}

function updateGuests(dt, elapsed) {
  for (let i = guests.length - 1; i >= 0; i--) {
    const g = guests[i];

    if (g.extras.sparkles) g.extras.sparkles.rotation.y += dt * 1.8;
    if (g.extras.tails) g.extras.tails.rotation.y = Math.sin(elapsed * 3.2 + g.walkPhase) * 0.22;

    if (g.slipTimer > 0) {
      g.slipTimer -= dt;
      g.body.rotation.z = Math.sin(elapsed * 26) * 0.35;
      updateBubbleSprite(g.bubble, { icon: '💦', label: '哎呀好滑!', progress: 0.5, border: '#55c6ff', barColor: '#55c6ff' });
      continue;
    }

    if (g.state === 'entering') {
      const arrived = moveToward(g.root, world.foyerEntryPoint, g.speed, dt);
      g.walkPhase += dt * (g.def.boss ? 5.5 : 9);
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, {
        icon: g.def.boss ? '🌊' : '♨️',
        label: g.def.name,
        progress: g.patience,
        border: g.def.boss ? '#c978ff' : '#ffbe55',
      });
      if (arrived) {
        // Stormy night guests occasionally track in rain puddles at entrance!
        if (state.activePolicy?.rainPuddleChance && world.puddles.length < 4 && Math.random() < state.activePolicy.rainPuddleChance * dt * 2) {
          world.spawnPuddle((Math.random() - 0.5) * 2.4, -7.2);
        }
        const tub = findAvailableTub(g);
        if (tub) {
          tub.occupant = g;
          g.targetTub = tub;
          g.state = 'toTub';
        } else {
          const patienceDrain = state.souvenirs.has('yukionna') ? 0.01 : 0.022;
          g.patience = Math.max(0.15, g.patience - dt * patienceDrain);
          updateBubbleSprite(g.bubble, {
            icon: '⏳',
            label: g.def.strictCold ? '等冷泉池' : '等空汤池',
            progress: g.patience,
            border: '#ff944d',
            barColor: '#ff944d',
          });
        }
      }
    } else if (g.state === 'toTub') {
      const arrived = moveToward(g.root, g.targetTub.entryPoint, g.speed, dt);
      g.walkPhase += dt * (g.def.boss ? 5.5 : 9);
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, { icon: g.def.boss ? '🌊' : '♨️', label: '去泡汤', progress: 1, border: '#ffbe55', barColor: '#ffbe55' });

      if (!g.def.leavesPuddle) {
        for (const p of world.puddles) {
          if (!p.cleaned && Math.hypot(g.root.position.x - p.x, g.root.position.z - p.z) < 0.65) {
            g.slipTimer = 1.5;
            break;
          }
        }
      }

      if (arrived) {
        g.state = 'soaking';
        g.usedLuxuryTub = Boolean(g.targetTub.isLuxury);
        g.root.position.copy(g.targetTub.soakPoint);
        g.root.rotation.y = Math.atan2(player.pos.x - g.root.position.x, player.pos.z - g.root.position.z);
        g.body.position.y = 0;
        g.body.rotation.z = 0;
        if (g.extras.headTowel) g.extras.headTowel.visible = true;
        if (g.def.boss) {
          // Mud River God turns entire tub pitch black mud immediately!
          g.targetTub.muddyBoss = true;
          world.applyTubVisual(g.targetTub);
          world.spawnScrubBubbles(g.targetTub.x, 0.85, g.targetTub.z, 0x3b3123, 14);
        } else if (g.targetTub.isCold || g.targetTub.herb === g.wantedHerb) {
          g.herbSatisfied = true;
          g.tipBonus += 3;
        }
        sound.splash();
      }
    } else if (g.state === 'soaking') {
      if (g.def.boss) {
        // --- Mud River God BOSS 2-Stage Loop ---
        g.body.position.y = Math.sin(elapsed * 2.2) * 0.05;
        if (!g.bossElixirApplied) {
          updateBubbleSprite(g.bubble, {
            icon: '🟣',
            label: '需秘制神明汤!',
            progress: 1,
            border: '#c77dff',
            barColor: '#c77dff',
          });
        } else if (!g.bossPurified) {
          const pct = Math.round(g.bossScrubProgress * 100);
          updateBubbleSprite(g.bubble, {
            icon: '🧽',
            label: `晃动狂刷 ${pct}%`,
            progress: g.bossScrubProgress,
            border: '#ffe066',
            barColor: '#ffe066',
          });
        } else {
          g.soakTimer += dt;
          updateBubbleSprite(g.bubble, {
            icon: '✨',
            label: '神清气爽!',
            progress: 1 - g.soakTimer / g.soakDuration,
            border: '#ffe066',
            barColor: '#ffe066',
          });
          if (g.soakTimer >= g.soakDuration) {
            const tub = g.targetTub;
            g.root.position.copy(tub.entryPoint);
            tub.occupant = null;
            g.targetTub = null;
            state.nightGuestsServed++;
            g.state = 'exiting'; // Already showered coins in tub!
          }
        }
        continue;
      }

      const coldRoom = !g.targetTub.isCold && state.boilerTemp < 35;
      if (coldRoom) {
        g.chilled = true;
        bumpCombo(0);
        g.body.position.x = Math.sin(elapsed * 42) * 0.04;
        g.patience = Math.max(0.1, g.patience - dt * (g.def.coldSensitive ? 0.09 : 0.04));
        updateBubbleSprite(g.bubble, {
          icon: '🥶',
          label: '水凉啦!',
          progress: g.patience,
          border: '#66c2ff',
          barColor: '#66c2ff',
        });
      } else {
        g.body.position.x = 0;
        g.body.position.y = Math.sin(elapsed * 2.4 + g.walkPhase) * 0.04;
        const waitingForService = !g.herbSatisfied || (g.snackRequested && !g.snackSatisfied);
        const speedMult = waitingForService ? 0.68 : 1.25;
        g.soakTimer += dt * speedMult;

        if (!g.herbSatisfied) {
          const herbIcon = g.wantedHerb === 'yuzu' ? '🍋' : g.wantedHerb === 'mugwort' ? '🌿' : g.wantedHerb === 'elixir' ? '🟣' : '🌸';
          updateBubbleSprite(g.bubble, {
            icon: herbIcon,
            label: `要${HERB_STYLES[g.wantedHerb].name}`,
            progress: Math.max(0.2, 1 - g.soakTimer / g.soakDuration),
            border: '#ffd052',
            barColor: '#ffd052',
          });
        } else if (g.wantedSnack && !g.snackSatisfied && g.soakTimer > g.soakDuration * 0.34) {
          g.snackRequested = true;
          const snackIcon = g.wantedSnack === 'milk' ? '🥛' : g.wantedSnack === 'dango' ? '🍡' : g.wantedSnack === 'matcha' ? '🍵' : '🧺';
          updateBubbleSprite(g.bubble, {
            icon: snackIcon,
            label: `要${ITEM_LABELS[g.wantedSnack]}`,
            progress: Math.max(0.15, 1 - (g.soakTimer - g.soakDuration * 0.34) / (g.soakDuration * 0.66)),
            border: '#ff96c5',
            barColor: '#ff96c5',
          });
        } else {
          const pct = Math.min(1, g.soakTimer / g.soakDuration);
          updateBubbleSprite(g.bubble, {
            icon: '♨️',
            label: '泡澡中',
            progress: pct,
            border: '#63e688',
            barColor: '#63e688',
          });
        }
      }

      if (g.soakTimer >= g.soakDuration) {
        const tub = g.targetTub;
        g.root.position.copy(tub.entryPoint);
        g.body.position.set(0, 0, 0);
        if (g.extras.headTowel) g.extras.headTowel.visible = false;
        tub.occupant = null;
        if (!tub.isCold || Math.random() < 0.7) {
          tub.dirty = true;
          tub.scrubProgress = 0;
          world.applyTubVisual(tub);
        }
        const puddleChance = state.souvenirs.has('kappa') ? 0.45 : 1.0;
        if (g.def.leavesPuddle && world.puddles.length < 4 && Math.random() < puddleChance) {
          world.spawnPuddle(tub.entryPoint.x + 0.5, tub.entryPoint.z + 0.4);
          showBanner('💧 河童走过留下了一滩水渍，晃动刷干它吧！', 2.4);
        }
        g.targetTub = null;
        g.snackRequested = false;
        g.state = 'toCheckout';
        updateBubbleSprite(g.bubble, { icon: '🪙', label: '去结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
      }
    } else if (g.state === 'toCheckout') {
      const checkoutPos = world.receptionPoint.clone().add(new THREE.Vector3((i % 2) * 0.55 - 0.25, 0, 0.5));
      const arrived = moveToward(g.root, checkoutPos, g.speed, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, { icon: '🪙', label: '去结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
      if (arrived) {
        g.state = 'checkout';
        g.body.position.y = 0;
        g.body.rotation.z = 0;
        if (g.def.fakeCoinChance > 0 && Math.random() < g.def.fakeCoinChance) {
          g.fakeCoinActive = true;
          g.fakeCoinTimer = 8.0;
          showBanner('🍃 贪吃狸猫掏出了树叶假钱！快去收银台拆穿它！', 3.4);
        }
      }
    } else if (g.state === 'checkout') {
      if (g.fakeCoinActive) {
        g.fakeCoinTimer -= dt;
        updateBubbleSprite(g.bubble, {
          icon: '🍃',
          label: '树叶假钱!',
          progress: Math.max(0, g.fakeCoinTimer / 8.0),
          border: '#72eb59',
          barColor: '#72eb59',
        });
        if (g.fakeCoinTimer <= 0) {
          g.fakeCoinActive = false;
          bumpCombo(0);
          showBanner('😅 狸猫用树叶糊弄过去了，连击中断啦！', 2.5);
          state.nightGuestsServed++;
          g.state = 'exiting';
          updateBubbleSprite(g.bubble, { icon: '🍃', label: '嘿嘿溜啦', progress: 1, border: '#9be06c', barColor: '#9be06c' });
        }
      } else {
        updateBubbleSprite(g.bubble, { icon: '🪙', label: '等结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
      }
    } else if (g.state === 'exiting') {
      const wp = g.root.position.z > -10.8 ? new THREE.Vector3(0, 0, -11.4) : new THREE.Vector3(0, 0, -24.4);
      const arrived = moveToward(g.root, wp, g.speed * 1.15, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      if (arrived && g.root.position.z < -23.5) {
        removeGuest(g);
      }
    }
  }
}

// --- Spawn & Multi-Level AI for Hired Yokai Workers ---
function spawnWorker(role) {
  if (workers.some((w) => w.role === role)) return;
  if (role === 'soot') {
    for (let k = 0; k < 2; k++) {
      const visual = buildWorkerMesh('soot');
      visual.root.position.set(5.4 + k * 0.65, 0, -1.8 - k * 0.6);
      scene.add(visual.root);
      world.spawnScrubBubbles(visual.root.position.x, 0.8, visual.root.position.z, 0xffe485, 10);
      workers.push({ role: 'soot', ...visual, phase: k * 2.1, workCooldown: k * 0.9, homeOffset: k * 0.7 });
    }
    return;
  }
  const visual = buildWorkerMesh(role);
  if (role === 'frog') {
    visual.root.position.set(-2.6, 0, 0.6);
  } else if (role === 'foxClerk') {
    visual.root.position.copy(world.foxClerkPos);
    visual.root.rotation.y = 0;
  }
  scene.add(visual.root);
  world.spawnScrubBubbles(visual.root.position.x, 0.8, visual.root.position.z, 0xffe485, 14);
  workers.push({ role, ...visual, phase: Math.random() * 6.28, workCooldown: 0, homeOffset: 0, autoServeCd: 4 });
}

function updateWorkers(dt, elapsed) {
  for (const w of workers) {
    w.phase += dt * 7;
    if (w.workCooldown > 0) w.workCooldown -= dt;

    if (w.role === 'soot') {
      const lv = state.workerLevels.soot || 1;
      const off = w.homeOffset || 0;
      const coalBasket = new THREE.Vector3(5.55 + off * 0.45, 0, -2.1 - off * 0.5);
      const furnaceMouth = new THREE.Vector3(6.1, 0, -3.0 - off * 0.45);
      const speed = 2.2 + (lv - 1) * 0.6;

      // Lv.3 Soot-Sprite automatically unclogs blocked boiler flue!
      if (state.boilerClogged && lv >= 3) {
        const atFurnace = moveToward(w.root, furnaceMouth, speed + 0.5, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 2.2)) * 0.25;
        if (atFurnace && w.workCooldown <= 0) {
          state.boilerClogged = false;
          state.boilerClogHits = 0;
          world.setBoilerClogged(false);
          state.boilerTemp = Math.min(100, state.boilerTemp + 35);
          sound.coalFire();
          showBanner('⚫ Lv.3 小煤球麻利地疏通了卡壳锅炉！', 2.6);
          w.workCooldown = 2.0;
        }
      } else if (state.boilerTemp < 85 && !state.boilerClogged) {
        const atFurnace = moveToward(w.root, furnaceMouth, speed, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.7)) * 0.22;
        if (atFurnace && w.workCooldown <= 0) {
          state.boilerTemp = Math.min(100, state.boilerTemp + 20 + lv * 6);
          world.spawnScrubBubbles(6.6, 0.8, -3.2, 0xff7b24, 6);
          sound.coalFire();
          w.workCooldown = Math.max(1.2, 2.5 - lv * 0.35);
        }
      } else {
        moveToward(w.root, coalBasket, 1.6, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 0.7)) * 0.08;
      }
    } else if (w.role === 'frog') {
      const lv = state.workerLevels.frog || 1;
      const bossGuest = lv >= 2 ? guests.find((g) => g.def.boss && g.state === 'soaking' && g.bossElixirApplied && !g.bossPurified) : null;
      const dirtyTub = world.tubs.find((t) => t.unlocked && t.dirty && !t.occupant);
      const puddle = world.puddles.find((p) => !p.cleaned);
      const scrubRate = 0.55 + (lv - 1) * 0.28;

      if (bossGuest && bossGuest.targetTub) {
        // Lv.2+ Frog rushes over to help scrub the Mud River God BOSS!
        const arrived = moveToward(w.root, bossGuest.targetTub.entryPoint, 2.9, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.9)) * 0.22;
        if (arrived) {
          if (w.extras.rightArm) w.extras.rightArm.rotation.x = Math.sin(elapsed * 26) * 0.65;
          bossGuest.bossScrubProgress = Math.min(1, bossGuest.bossScrubProgress + dt * 0.14 * lv);
          if (Math.random() < dt * 7) world.spawnScrubBubbles(bossGuest.targetTub.x, 1.0, bossGuest.targetTub.z, 0xffffff, 2);
          if (bossGuest.bossScrubProgress >= 1) triggerBossPurification(bossGuest, bossGuest.targetTub);
        }
      } else if (dirtyTub) {
        const arrived = moveToward(w.root, dirtyTub.entryPoint, 2.5 + lv * 0.3, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.5)) * 0.2;
        if (arrived) {
          if (w.extras.rightArm) w.extras.rightArm.rotation.x = Math.sin(elapsed * 22) * 0.6;
          dirtyTub.scrubProgress += dt * scrubRate;
          if (Math.random() < dt * 7) world.spawnScrubBubbles(dirtyTub.x, 0.72, dirtyTub.z, 0xffffff, 2);
          if (dirtyTub.scrubProgress >= 1) {
            dirtyTub.dirty = false;
            dirtyTub.scrubProgress = 0;
            world.applyTubVisual(dirtyTub);
            world.spawnScrubBubbles(dirtyTub.x, 0.8, dirtyTub.z, 0x9ef7ff, 10);
            sound.cleanSparkle();
            if (lv >= 3) addCoins(6, dirtyTub.soakPoint);
          }
        }
      } else if (puddle) {
        const arrived = moveToward(w.root, new THREE.Vector3(puddle.x, 0, puddle.z), 2.7, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.5)) * 0.2;
        if (arrived) {
          world.spawnScrubBubbles(puddle.x, 0.25, puddle.z, 0xd4f7ff, 8);
          world.removePuddle(puddle);
          sound.cleanSparkle();
        }
      } else {
        moveToward(w.root, new THREE.Vector3(-2.6, 0, 0.6), 1.5, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 0.8)) * 0.1;
        if (w.extras.rightArm) w.extras.rightArm.rotation.x = 0;
      }
    } else if (w.role === 'foxClerk') {
      const lv = state.workerLevels.foxClerk || 1;
      w.body.position.y = Math.sin(elapsed * 2.5) * 0.04;
      const waitingGuest = guests.find((g) => g.state === 'checkout');
      if (waitingGuest && w.workCooldown <= 0) {
        w.workCooldown = Math.max(0.8, 1.8 - lv * 0.3);
        completeGuestCheckout(waitingGuest, true);
      }
      // Lv.3 Fox Clerk periodically delivers milk/towels automatically to soaking guests!
      if (lv >= 3) {
        w.autoServeCd = (w.autoServeCd || 0) - dt;
        if (w.autoServeCd <= 0) {
          const needy = guests.find(
            (g) => g.state === 'soaking' && g.snackRequested && !g.snackSatisfied && (g.wantedSnack === 'milk' || g.wantedSnack === 'towel')
          );
          if (needy) {
            needy.snackSatisfied = true;
            needy.tipBonus += 8;
            world.spawnScrubBubbles(needy.root.position.x, 1.35, needy.root.position.z, 0xffd754, 8);
            sound.coin(false);
            showBanner(`🦊 Lv.3 狐狸账房顺手给 ${needy.def.name} 送去了「${ITEM_LABELS[needy.wantedSnack]}」！`, 2.2);
            w.autoServeCd = 7.5;
          } else {
            w.autoServeCd = 1.5;
          }
        }
      }
    }
  }
}

// --- Raycast Targeting, Hold-to-Brew Skill Game & Wiggle-to-Scrub! ---
function describeTarget(hit) {
  if (!hit) return null;
  if (hit.type === 'pickup') return `✋ ${hit.label}`;
  if (hit.type === 'brew') return `🎯 ${hit.label}（松手在金色区出极品！）`;
  if (hit.type === 'boiler') {
    if (state.boilerClogged) return `🔧 敲击疏通卡壳锅炉！（剩 ${2 - state.boilerClogHits} 下）`;
    return `🔥 铲煤升温（当前水温 ${Math.round(state.boilerTemp)}%）`;
  }
  if (hit.type === 'puddle') return `🧽 左右晃动鼠标（或点击）擦干水渍`;
  if (hit.type === 'tub' || hit.type === 'guest') {
    const tub = hit.type === 'tub' ? hit.data : hit.data.targetTub;
    const guest = hit.type === 'guest' ? hit.data : hit.data.occupant;

    if (guest && guest.def.boss && guest.state === 'soaking') {
      if (!guest.bossElixirApplied) {
        if (state.heldItem === 'elixir') return `✨ 倒入「${state.heldQuality === 'perfect' ? '极品' : ''}秘制神明汤」软化淤泥！`;
        return `🟣 先去右边紫金药槽按住调配「秘制神明汤」`;
      }
      if (!guest.bossPurified) {
        return `🧽 左右晃动鼠标狂刷淤泥河神！（已洗净 ${Math.round(guest.bossScrubProgress * 100)}%）`;
      }
      return `✨ 金光河神正在享受温泉`;
    }

    if (guest && guest.state === 'checkout') {
      const pen = (state.activePolicy?.fakeCatchBonus || 18) + (state.souvenirs.has('tanuki') ? 8 : 0);
      return guest.fakeCoinActive
        ? `🍃 拆穿「${guest.def.name}」树叶假钱！（多赔 +${pen} 妖币）`
        : `🪙 帮「${guest.def.name}」收银结账`;
    }
    if (guest && guest.state === 'toCheckout') return `🪙 ${guest.def.name} 泡完正走向收银台`;

    if (tub && tub.dirty) {
      return `🧽 左右晃动鼠标（或点击）刷净「${tub.name}」(${Math.round(tub.scrubProgress * 100)}%)`;
    }
    if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura', 'elixir'].includes(state.heldItem)) {
      return `💦 丢入「${state.heldQuality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」→ ${tub.name}`;
    }
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      return `🎁 给 ${guest.def.name} 递上「${state.heldQuality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」`;
    }
    if (tub) return `♨️ ${tub.name}（${HERB_STYLES[tub.herb].name}）`;
    if (guest) return `🏮 ${guest.def.name}`;
  }
  return null;
}

function updateRaycast() {
  raycaster.setFromCamera(centerNDC, camera);
  raycaster.far = 4.9;
  const meshes = world.interactables.map((it) => it.mesh);
  const hits = raycaster.intersectObjects(meshes, false);
  currentTarget = hits.length > 0 ? world.interactables.find((it) => it.mesh === hits[0].object) || null : null;

  const hint = describeTarget(currentTarget);
  if (hint) {
    elCrosshair.classList.add('active');
    elActionHint.textContent = hint;
    elActionHint.classList.remove('hidden');
  } else {
    elCrosshair.classList.remove('active');
    elActionHint.classList.add('hidden');
  }
}

// --- Hold-to-Brew Precision Timing Mini-Game ---
function beginBrewing(itemId) {
  state.brewing = { active: true, itemId, value: 0, dir: 1 };
  elBrewTitle.textContent = itemId === 'matcha' ? '🍵 按住冲泡热抹茶 · 金色区松手出极品！' : '🟣 按住调配秘制神明汤 · 金色区松手出极品！';
  elBrewCursor.style.left = '0%';
  elBrewMeter.classList.remove('hidden');
  sound.pickup();
}

function finishBrewing() {
  if (!state.brewing.active) return;
  const { itemId, value } = state.brewing;
  state.brewing.active = false;
  elBrewMeter.classList.add('hidden');

  const isPerfect = value >= 0.64 && value <= 0.84;
  setHeldItem(itemId, isPerfect ? 'perfect' : 'normal');
  fpHand.triggerSwing(false);

  if (isPerfect) {
    bumpCombo(1);
    sound.teaPerfect(state.combo);
    showBanner(`✨ 完美火候！调出「极品·${ITEM_LABELS[itemId]}」（小费暴击 +80%）`, 2.4);
  } else {
    sound.teaMiss();
    showBanner(`👌 做好了「${ITEM_LABELS[itemId]}」（停在金色区可出极品哦）`, 1.9);
  }
}

// --- Scrub Action (Works via Mouse Left-Right Wiggle OR Clicking!) ---
function applyScrubStroke(power = 0.24) {
  if (!currentTarget) return false;
  const speedMult = state.souvenirs.has('rivergod') ? 1.35 : 1.0;
  const amt = power * speedMult;

  if (currentTarget.type === 'puddle') {
    fpHand.triggerSwing(true);
    world.spawnScrubBubbles(currentTarget.data.x, 0.2, currentTarget.data.z, 0xdbf8ff, 10);
    world.removePuddle(currentTarget.data);
    sound.cleanSparkle();
    return true;
  }

  const tub = currentTarget.type === 'tub' ? currentTarget.data : currentTarget.data?.targetTub;
  const guest = currentTarget.type === 'guest' ? currentTarget.data : currentTarget.data?.occupant;

  if (guest && guest.def.boss && guest.state === 'soaking' && guest.bossElixirApplied && !guest.bossPurified) {
    fpHand.triggerSwing(true);
    sound.scrub();
    guest.bossScrubProgress = Math.min(1, guest.bossScrubProgress + amt * 0.55);
    world.spawnScrubBubbles(tub.x, 0.95, tub.z, 0xffffff, 6);
    if (guest.bossScrubProgress >= 1) triggerBossPurification(guest, tub);
    return true;
  }

  if (tub && tub.dirty) {
    fpHand.triggerSwing(true);
    sound.scrub();
    tub.scrubProgress += amt * 1.25;
    world.spawnScrubBubbles(tub.x, 0.72, tub.z, 0xffffff, 5);
    if (tub.scrubProgress >= 1) {
      tub.dirty = false;
      tub.scrubProgress = 0;
      world.applyTubVisual(tub);
      world.spawnScrubBubbles(tub.x, 0.85, tub.z, 0x9ef7ff, 14);
      sound.cleanSparkle();
    }
    return true;
  }
  return false;
}

function performInteractStart() {
  if (state.phase !== 'playing' || !currentTarget) return;
  sound.ensureContext();
  const t = currentTarget;

  if (t.type === 'brew') {
    beginBrewing(t.data.itemId);
    return;
  }
  if (t.type === 'pickup') {
    setHeldItem(t.data.itemId, 'normal');
    fpHand.triggerSwing(false);
    sound.pickup();
    return;
  }
  if (t.type === 'boiler') {
    fpHand.triggerSwing(false);
    if (state.boilerClogged) {
      state.boilerClogHits++;
      sound.coalFire();
      world.spawnScrubBubbles(6.6, 1.0, -3.2, 0x45403d, 8);
      if (state.boilerClogHits >= 2) {
        state.boilerClogged = false;
        state.boilerClogHits = 0;
        world.setBoilerClogged(false);
        state.boilerTemp = Math.min(100, state.boilerTemp + 42);
        const bonus = addCoins(12, world.boilerPoint);
        showBanner(`🔧 锅炉疏通啦！炉火轰然重燃，额外获修理奖 +${bonus} 妖币！`, 2.8);
      }
      return;
    }
    const add = state.owned.has('bigBoiler') ? 45 : 32;
    state.boilerTemp = Math.min(100, state.boilerTemp + add);
    world.spawnScrubBubbles(6.6, 0.85, -3.2, 0xff8022, 8);
    sound.coalFire();
    return;
  }

  if (t.type === 'puddle') {
    applyScrubStroke(0.5);
    return;
  }

  if (t.type === 'tub' || t.type === 'guest') {
    const tub = t.type === 'tub' ? t.data : t.data.targetTub;
    const guest = t.type === 'guest' ? t.data : t.data.occupant;

    if (guest && guest.state === 'checkout') {
      fpHand.triggerSwing(false);
      completeGuestCheckout(guest, false);
      return;
    }

    // Mud River God BOSS stage 1: pour Elixir! Stage 2: scrub!
    if (guest && guest.def.boss && guest.state === 'soaking') {
      if (!guest.bossElixirApplied && state.heldItem === 'elixir') {
        guest.bossElixirApplied = true;
        if (state.heldQuality === 'perfect') guest.tipBonus += 24;
        fpHand.triggerSwing(false);
        sound.splash();
        world.spawnScrubBubbles(tub.x, 1.0, tub.z, 0xc278ff, 18);
        setHeldItem(null);
        showBanner('🟣 秘制神明汤生效！淤泥软化了，快左右晃动鼠标狂刷搓澡！', 3.4);
        return;
      }
      if (guest.bossElixirApplied && !guest.bossPurified) {
        applyScrubStroke(0.28);
        return;
      }
    }

    if (tub && tub.dirty) {
      applyScrubStroke(0.32);
      return;
    }

    // Toss herbal bath plaque into hot tub
    if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura', 'elixir'].includes(state.heldItem)) {
      const quality = state.heldQuality;
      tub.herb = state.heldItem;
      world.applyTubVisual(tub);
      world.spawnScrubBubbles(tub.x, 0.72, tub.z, HERB_STYLES[tub.herb].color, 12);
      fpHand.triggerSwing(false);
      sound.splash();
      if (guest && guest.state === 'soaking' && !guest.herbSatisfied && (guest.wantedHerb === state.heldItem || state.heldItem === 'elixir')) {
        guest.herbSatisfied = true;
        let tip = state.heldItem === 'elixir' ? 14 : 6;
        if (state.heldItem === 'sakura' && state.activePolicy?.id === 'sakura_chill') tip = Math.round(tip * 1.5);
        if (quality === 'perfect') tip = Math.round(tip * 1.8);
        guest.tipBonus += tip;
        bumpCombo(1);
        showBanner(`✨ ${guest.def.name} 超爱这池${quality === 'perfect' ? '极品' : ''}${HERB_STYLES[tub.herb].name}！小费 +${tip}`, 2.3);
      }
      setHeldItem(null);
      return;
    }

    // Serve requested bath treat / matcha!
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      const quality = state.heldQuality;
      guest.snackSatisfied = true;
      let bonus = state.heldItem === 'matcha' ? 14 : state.heldItem === 'dango' ? 10 : state.heldItem === 'milk' ? 8 : 6;
      if (quality === 'perfect') bonus = Math.round(bonus * 1.8);
      if (state.activePolicy?.snackBonusMult) bonus = Math.round(bonus * state.activePolicy.snackBonusMult);
      guest.tipBonus += bonus;
      bumpCombo(1);
      fpHand.triggerSwing(false);
      world.spawnScrubBubbles(guest.root.position.x, 1.35, guest.root.position.z, 0xffd754, 10);
      sound.coin(quality === 'perfect');
      showBanner(`🎁 给 ${guest.def.name} 递上「${quality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」小费 +${bonus}`, 2.2);
      setHeldItem(null);
      return;
    }
  }
}

// --- Input Handling (Effortless Hover Look + Wiggle Scrub + Hold-to-Brew + Touch) ---
const keys = new Set();
let hoverLookReady = false;
let lastLookX = 0;
let lastLookY = 0;
let cursorOverHud = false;
let scrubWiggleAccum = 0;
let lastWiggleSign = 0;
const touchJoy = { active: false, id: null, dx: 0, dy: 0 };
let touchLookId = null;
let touchSprinting = false;

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const code = e.code;
  keys.add(code);
  if (state.phase === 'playing') {
    if (code === 'KeyE' || code === 'Space') performInteractStart();
    if (code === 'KeyQ') setHeldItem(null);
    if (code === 'KeyH' || code === 'Tab') {
      e.preventDefault();
      openHireModal();
    }
    if (code === 'KeyB') openCodexModal();
    if (code === 'KeyM') toggleMute();
  } else if (state.phase === 'hire' && (code === 'Escape' || code === 'KeyH' || code === 'Tab')) {
    e.preventDefault();
    closeHireModal();
  } else if (state.phase === 'codex' && (code === 'Escape' || code === 'KeyB')) {
    closeCodexModal();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (state.brewing.active && (e.code === 'KeyE' || e.code === 'Space')) {
    finishBrewing();
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (state.phase !== 'playing') return;
  sound.ensureContext();
  if (e.button === 0) performInteractStart();
  else if (e.button === 2) setHeldItem(null);
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0 && state.brewing.active) finishBrewing();
});

function isAimingScrubbable() {
  if (!currentTarget) return false;
  if (currentTarget.type === 'puddle') return true;
  const tub = currentTarget.type === 'tub' ? currentTarget.data : currentTarget.data?.targetTub;
  const guest = currentTarget.type === 'guest' ? currentTarget.data : currentTarget.data?.occupant;
  if (tub && tub.dirty) return true;
  if (guest && guest.def.boss && guest.state === 'soaking' && guest.bossElixirApplied && !guest.bossPurified) return true;
  return false;
}

window.addEventListener('mousemove', (e) => {
  if (state.phase !== 'playing' || state.touchMode) {
    hoverLookReady = false;
    return;
  }
  cursorOverHud = Boolean(e.target && e.target.closest && e.target.closest('#top-hud, button'));

  if (!hoverLookReady) {
    hoverLookReady = true;
    lastLookX = e.clientX;
    lastLookY = e.clientY;
    return;
  }

  const dx = e.clientX - lastLookX;
  const dy = e.clientY - lastLookY;
  lastLookX = e.clientX;
  lastLookY = e.clientY;

  if (Math.abs(dx) > 180 || Math.abs(dy) > 180) return;

  if (!cursorOverHud) {
    // Tactile Wiggle-to-Scrub! Swishing mouse left-right while aiming at dirty tub/boss/puddle scrubs briskly!
    if (isAimingScrubbable() && Math.abs(dx) >= 6) {
      const sign = Math.sign(dx);
      if (lastWiggleSign !== 0 && sign !== lastWiggleSign) {
        scrubWiggleAccum += Math.abs(dx) * 1.4;
      } else {
        scrubWiggleAccum += Math.abs(dx) * 0.55;
      }
      lastWiggleSign = sign;
      if (scrubWiggleAccum >= 46) {
        scrubWiggleAccum = 0;
        applyScrubStroke(0.22);
      }
    }
    player.yaw -= dx * 0.0052;
    player.pitch = Math.max(-0.95, Math.min(0.82, player.pitch - dy * 0.0036));
  }
});

window.addEventListener('mouseleave', () => {
  hoverLookReady = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch Virtual Joystick & Swipe Look
const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');

joyZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.changedTouches[0];
  touchJoy.active = true;
  touchJoy.id = t.identifier;
  updateJoystick(t);
});
joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === touchJoy.id) updateJoystick(t);
  }
});
const resetJoy = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchJoy.id) {
      touchJoy.active = false;
      touchJoy.id = null;
      touchJoy.dx = 0;
      touchJoy.dy = 0;
      joyKnob.style.transform = 'translate(0, 0)';
    }
  }
};
joyZone.addEventListener('touchend', resetJoy);
joyZone.addEventListener('touchcancel', resetJoy);

function updateJoystick(touch) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.36;
  let dx = touch.clientX - cx;
  let dy = touch.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  touchJoy.dx = dx / maxR;
  touchJoy.dy = dy / maxR;
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

canvas.addEventListener('touchstart', (e) => {
  if (state.phase !== 'playing') return;
  sound.ensureContext();
  for (const t of e.changedTouches) {
    if (touchLookId === null && t.identifier !== touchJoy.id) {
      touchLookId = t.identifier;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
    }
  }
});
canvas.addEventListener('touchmove', (e) => {
  if (state.phase !== 'playing') return;
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      const dx = t.clientX - lastLookX;
      const dy = t.clientY - lastLookY;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
      if (isAimingScrubbable() && Math.abs(dx) >= 5) {
        scrubWiggleAccum += Math.abs(dx);
        if (scrubWiggleAccum >= 40) {
          scrubWiggleAccum = 0;
          applyScrubStroke(0.24);
        }
      }
      player.yaw -= dx * 0.0052;
      player.pitch = Math.max(-0.95, Math.min(0.82, player.pitch - dy * 0.0046));
    }
  }
});
canvas.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) touchLookId = null;
  }
});

document.getElementById('touch-interact').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  performInteractStart();
});
document.getElementById('touch-interact').addEventListener('pointerup', (e) => {
  e.preventDefault();
  if (state.brewing.active) finishBrewing();
});
document.getElementById('touch-drop').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  setHeldItem(null);
});
document.getElementById('touch-sprint').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  touchSprinting = true;
});
window.addEventListener('pointerup', () => {
  touchSprinting = false;
  if (state.brewing.active) finishBrewing();
});

function syncTouchModeUI() {
  if (state.phase === 'playing' && state.touchMode) {
    elTouchControls.classList.remove('hidden');
    elPcTips.classList.add('hidden');
  } else {
    elTouchControls.classList.add('hidden');
    if (state.phase === 'playing') elPcTips.classList.remove('hidden');
  }
}

// --- Movement & Collision ---
function tryMovePlayer(dx, dz) {
  const tryAxis = (nx, nz) => {
    for (const c of world.colliders) {
      if (
        nx + player.radius > c.minX &&
        nx - player.radius < c.maxX &&
        nz + player.radius > c.minZ &&
        nz - player.radius < c.maxZ
      ) {
        return false;
      }
    }
    return true;
  };
  if (tryAxis(player.pos.x + dx, player.pos.z)) player.pos.x += dx;
  if (tryAxis(player.pos.x, player.pos.z + dz)) player.pos.z += dz;
  player.pos.y = 1.58 + getBridgeY(player.pos.z);
}

function updatePlayer(dt) {
  let fwd = 0;
  let right = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;

  if (touchJoy.active) {
    fwd -= touchJoy.dy;
    right += touchJoy.dx;
  }

  const mag = Math.hypot(fwd, right);
  const moving = mag > 0.08;
  const wantsSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchSprinting) && moving;
  const sprinting = wantsSprint && state.stamina > 6;

  const hasShoes = state.owned.has('shoes');
  const blessBoost = state.blessingTimer > 0 ? 1.2 : 1.0;
  const baseSpeed = (hasShoes ? 4.4 : 3.5) * blessBoost;
  const speed = sprinting ? baseSpeed * 1.55 : baseSpeed;

  if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 28);
  else state.stamina = Math.min(100, state.stamina + dt * (hasShoes ? 32 : 18));
  elStaminaFill.style.width = `${Math.round(state.stamina)}%`;

  if (moving) {
    const nf = fwd / Math.max(1, mag);
    const nr = right / Math.max(1, mag);
    const sinY = Math.sin(player.yaw);
    const cosY = Math.cos(player.yaw);
    tryMovePlayer((-sinY * nf + cosY * nr) * speed * dt, (-cosY * nf - sinY * nr) * speed * dt);

    player.stepAccum += speed * dt;
    if (player.stepAccum > (sprinting ? 1.65 : 1.45)) {
      player.stepAccum = 0;
      sound.footstep(sprinting);
    }
  }

  camera.position.copy(player.pos);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  fpHand.update(dt, moving ? Math.min(1, mag) : 0, sprinting);
}

// --- Policy Picker (3-Choice Strategy Before Every Night!) ---
function openPolicyModal() {
  state.phase = 'policy';
  elStartOverlay.classList.add('hidden');
  elSummaryModal.classList.add('hidden');
  elPolicyBadge.textContent = `🎴 第 ${state.night} 晚经营策略`;

  // Pick 3 distinct options; from Night 2+, guarantee BOSS night appears frequently so player experiences it!
  const pool = [...NIGHT_POLICIES];
  const chosen = [];
  if (state.night >= 2) {
    const bossIdx = pool.findIndex((p) => p.id === 'boss_gods');
    if (bossIdx >= 0) chosen.push(pool.splice(bossIdx, 1)[0]);
  }
  while (chosen.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }

  elPolicyGrid.innerHTML = '';
  for (const pol of chosen) {
    const btn = document.createElement('button');
    btn.className = 'policy-option';
    btn.innerHTML = `
      <div>
        <div class="policy-icon">${pol.icon}</div>
        <div class="policy-name">${pol.name}</div>
        <div class="policy-desc">${pol.desc}</div>
      </div>
      <div><span class="policy-tag">${pol.tag}</span></div>
    `;
    btn.addEventListener('click', () => {
      state.activePolicy = pol;
      elPolicyModal.classList.add('hidden');
      startNight(state.night);
    });
    elPolicyGrid.appendChild(btn);
  }
  elPolicyModal.classList.remove('hidden');
}

// --- Shop, Multi-Level Workers (Lv.1~3) & Expansions Modal ---
function renderHireList() {
  elHireCoins.textContent = String(state.coins);
  elHireList.innerHTML = '';

  for (const item of SHOP_CATALOG) {
    const card = document.createElement('div');
    let isMaxed = false;
    let cost = item.cost;
    let title = item.title;
    let desc = item.desc;
    let btnLabel = '';

    if (item.kind === 'worker') {
      const lv = state.workerLevels[item.role] || 0;
      isMaxed = lv >= 3;
      cost = isMaxed ? 0 : item.costs[lv];
      title = `${item.title} ${lv > 0 ? `· Lv.${lv}` : ''}`;
      desc = isMaxed ? `已满级！${item.levelDescs[2]}` : item.levelDescs[lv];
      btnLabel = isMaxed ? '🌟 已满级在岗' : lv === 0 ? `🪙 ${cost} 妖币雇佣` : `⬆️ ${cost} 妖币升 Lv.${lv + 1}`;
    } else {
      isMaxed = state.owned.has(item.id);
      btnLabel = isMaxed ? '✅ 已建成生效' : `🪙 ${cost} 妖币解锁`;
    }

    card.className = `hire-item ${isMaxed ? 'owned' : ''}`;
    card.innerHTML = `
      <div>
        <div class="hire-title">${title}</div>
        <div class="hire-desc">${desc}</div>
      </div>
      <button class="hire-buy-btn" ${isMaxed || state.coins < cost ? 'disabled' : ''}>${btnLabel}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (isMaxed || state.coins < cost) return;
      state.coins -= cost;
      elCoins.textContent = String(state.coins);
      sound.bellStart();

      if (item.kind === 'worker') {
        const nextLv = (state.workerLevels[item.role] || 0) + 1;
        state.workerLevels[item.role] = nextLv;
        if (nextLv === 1) {
          spawnWorker(item.role);
          showBanner(`🎉 ${item.title} 正式上岗啦！`, 3.0);
        } else {
          showBanner(`⬆️ ${item.title} 升至 Lv.${nextLv}！${item.levelDescs[nextLv - 1]}`, 3.6);
        }
      } else {
        state.owned.add(item.id);
        if (item.id === 'luxuryTub') {
          world.unlockLuxuryTub();
          showBanner('🏗️ 4号豪华金边大池扩建落成！汤费+50%、客流增至6位！', 3.6);
        } else if (item.id === 'deluxe') {
          world.unlockDeluxeDecor();
          showBanner('🏮 汤屋豪华扩装完成！玄关樱花与大堂灯笼璀璨亮起！', 3.6);
        } else if (item.id === 'bigBoiler') {
          state.boilerTemp = 100;
          showBanner('🔥 紫铜保温大锅炉升级完成，水温更稳更暖啦！', 3.0);
        } else {
          showBanner('👟 换上轻便草鞋，跑腿速度飞起！', 2.6);
        }
      }
      saveProgress();
      renderHireList();
    });
    elHireList.appendChild(card);
  }
}

function openHireModal() {
  state.returnPhase = state.phase === 'summary' ? 'summary' : 'playing';
  state.phase = 'hire';
  renderHireList();
  elHireModal.classList.remove('hidden');
}

function closeHireModal() {
  elHireModal.classList.add('hidden');
  hoverLookReady = false;
  if (state.returnPhase === 'summary' || state.timeLeft <= 0) {
    state.phase = 'summary';
    elSummaryModal.classList.remove('hidden');
  } else {
    state.phase = 'playing';
    syncTouchModeUI();
  }
}

// --- Yokai Compendium & 3D Souvenir Shelf Modal ---
function renderCodex() {
  elCodexCount.textContent = `${state.souvenirs.size}/${Object.keys(YOKAI_CATALOG).length}`;
  elCodexList.innerHTML = '';
  for (const def of Object.values(YOKAI_CATALOG)) {
    const count = state.servedStats[def.id] || 0;
    const unlocked = state.souvenirs.has(def.id);
    const card = document.createElement('div');
    card.className = `codex-item ${unlocked ? 'unlocked' : ''}`;
    card.innerHTML = `
      <div class="codex-head">
        <span class="codex-name">${def.name} ${def.boss ? '👑BOSS' : def.vip ? '✨贵客' : ''}</span>
        <span class="codex-progress">${unlocked ? '🏆 纪念品已上架' : `招待 ${count}/${def.souvenir.targetCount}`}</span>
      </div>
      <div class="codex-bio">${def.bio}</div>
      <div class="codex-buff">${unlocked ? '✅ 已生效 · ' : '🔒 解锁可得：'}${def.souvenir.name}（${def.souvenir.buff}）</div>
    `;
    elCodexList.appendChild(card);
  }
}

function openCodexModal() {
  state.returnPhase = state.phase;
  state.phase = 'codex';
  renderCodex();
  elCodexModal.classList.remove('hidden');
}

function closeCodexModal() {
  elCodexModal.classList.add('hidden');
  hoverLookReady = false;
  state.phase = state.returnPhase === 'summary' ? 'summary' : 'playing';
  syncTouchModeUI();
}

// --- Night-End Settlement & Funny Review Wall ---
function openSummaryModal() {
  state.phase = 'summary';
  state.brewing.active = false;
  elBrewMeter.classList.add('hidden');
  elTouchControls.classList.add('hidden');

  const isVictoryNight = state.night === 10;
  document.getElementById('summary-badge').textContent = isVictoryNight ? '🏆 荣登「百鬼第一名汤」通关庆典！' : '🌙 午夜打烊结算';
  document.getElementById('summary-title').textContent = isVictoryNight
    ? '第 10 晚圆满通关！已解锁无尽名汤模式'
    : `第 ${state.night} 晚营业结束`;
  document.getElementById('sum-guests').textContent = `${state.nightGuestsServed} 位`;
  document.getElementById('sum-earned').textContent = `+${state.nightEarned} 妖币`;
  document.getElementById('sum-combo').textContent = `x${state.maxComboThisNight}`;

  const reviews = [];
  if (state.purifiedBossCount > 0) {
    reviews.push({ who: '金光河神', text: '“洗净千年淤泥浑身轻了八百斤，舒坦得想飞升！满地金元宝老板收好！” ★★★★★' });
  }
  if (state.caughtTanukiCount > 0) {
    reviews.push({ who: '贪吃狸猫', text: '“老板眼睛太毒了，树叶假钱一眼看穿，下次老实带真钱来吃团子！” ★★★★☆' });
  }
  if (state.servedInariCount > 0) {
    reviews.push({ who: '稻荷狐神', text: '“极品抹茶配樱花暖汤，本神极满意，已降下招财祝福！” ★★★★★' });
  }
  if (state.boilerWentCold) {
    reviews.push({ who: '提灯小鬼', text: '“中间水凉得我灯笼芯都打哆嗦啦，幸好老板赶紧添了煤！” ★★★☆☆' });
  }
  reviews.push({ who: '河童', text: '“晃动刷池子起泡太解压啦！就是毛巾小了点盖不住我头顶水碟～” ★★★★★' });
  reviews.push({ who: '雪女', text: '“朱红木桥夜景绝美，泡完冷泉再喝一口热抹茶或冰牛奶太幸福了！” ★★★★★' });

  document.getElementById('review-list').innerHTML = reviews
    .slice(0, 3)
    .map((r) => `<div class="review-item"><strong>${r.who}：</strong>${r.text}</div>`)
    .join('');

  state.night += 1;
  saveProgress();
  elSummaryModal.classList.remove('hidden');
  sound.bellStart();
}

function startNight(nightNum) {
  state.night = nightNum;
  state.timeLeft = NIGHT_DURATION;
  state.nightEarned = 0;
  state.nightGuestsServed = 0;
  state.combo = 1;
  state.maxComboThisNight = 1;
  state.boilerTemp = 92;
  state.boilerClogged = false;
  state.boilerClogHits = 0;
  state.clogCooldown = 42 + Math.random() * 25;
  state.boilerWentCold = false;
  state.caughtTanukiCount = 0;
  state.servedInariCount = 0;
  state.purifiedBossCount = 0;
  state.spawnedThisNight = 0;
  state.vipSpawnedThisNight = false;
  state.bossSpawnedThisNight = false;
  state.spawnTimer = 1.6;
  state.phase = 'playing';
  hoverLookReady = false;

  world.setWeather(state.activePolicy?.weather || 'clear');
  world.setBoilerClogged(false);
  elComboPill.classList.add('hidden');
  elPolicyPill.textContent = `${state.activePolicy.icon} ${state.activePolicy.name}`;
  elPolicyPill.classList.remove('hidden');

  for (let i = guests.length - 1; i >= 0; i--) {
    if (guests[i].targetTub) guests[i].targetTub.occupant = null;
    removeGuest(guests[i]);
  }
  for (let i = world.puddles.length - 1; i >= 0; i--) {
    world.removePuddle(world.puddles[i]);
  }
  for (const t of world.tubs) {
    t.occupant = null;
    t.dirty = false;
    t.muddyBoss = false;
    t.scrubProgress = 0;
    world.applyTubVisual(t);
  }

  elNight.textContent = state.night <= 10 ? `第 ${state.night}/10 晚` : `无尽第 ${state.night} 晚`;
  elCoins.textContent = String(state.coins);
  elStartOverlay.classList.add('hidden');
  elSummaryModal.classList.add('hidden');
  elHireModal.classList.add('hidden');
  elCodexModal.classList.add('hidden');
  elTopHud.classList.remove('hidden');
  elCrosshairWrap.classList.remove('hidden');
  elBottomStatus.classList.remove('hidden');
  syncTouchModeUI();

  setHeldItem('yuzu', 'normal');
  // Opening guest immediately soaking + 2 strolling in across foyer & red bridge!
  spawnGuest('kappa');
  const firstKappa = guests[guests.length - 1];
  if (firstKappa && world.tubs[0]) {
    const tub1 = world.tubs[0];
    tub1.occupant = firstKappa;
    firstKappa.targetTub = tub1;
    firstKappa.state = 'soaking';
    firstKappa.wantedHerb = 'yuzu';
    firstKappa.herbSatisfied = true;
    firstKappa.wantedSnack = state.activePolicy?.id === 'tea_ceremony' ? 'matcha' : 'milk';
    firstKappa.snackRequested = true;
    firstKappa.soakTimer = 8;
    firstKappa.root.position.copy(tub1.soakPoint);
    firstKappa.root.rotation.y = 0.72;
    if (firstKappa.extras.headTowel) firstKappa.extras.headTowel.visible = true;
  }
  spawnGuest(state.activePolicy?.id === 'tanuki_prank' ? 'tanuki' : 'tanuki');
  const firstTanuki = guests[guests.length - 1];
  if (firstTanuki) firstTanuki.root.position.set(0.5, 0, -7.8);
  spawnGuest('lantern');
  const firstLantern = guests[guests.length - 1];
  if (firstLantern) firstLantern.root.position.set(-0.5, getBridgeY(-13.5), -13.5);
  state.spawnTimer = 8.5;

  sound.ensureContext();
  sound.bellStart();
  sound.startAmbientChimes();
  showBanner(`🏮 ${state.activePolicy.icon} ${state.activePolicy.name}开张！妖怪们正踏桥进来～`, 3.6);
}

// --- UI Button Wiring ---
document.getElementById('btn-start').addEventListener('click', () => {
  sound.ensureContext();
  openPolicyModal();
});
elResetSaveBtn.addEventListener('click', () => {
  localStorage.removeItem(SAVE_KEY);
  window.location.reload();
});
document.getElementById('btn-hire').addEventListener('click', openHireModal);
document.getElementById('btn-close-hire').addEventListener('click', closeHireModal);
document.getElementById('btn-codex').addEventListener('click', openCodexModal);
document.getElementById('btn-close-codex').addEventListener('click', closeCodexModal);
document.getElementById('btn-summary-hire').addEventListener('click', () => {
  elSummaryModal.classList.add('hidden');
  openHireModal();
});
document.getElementById('btn-next-night').addEventListener('click', openPolicyModal);

document.getElementById('btn-touch-toggle').addEventListener('click', () => {
  state.touchMode = !state.touchMode;
  syncTouchModeUI();
  showBanner(state.touchMode ? '📱 已开启手机触屏键位预览' : '🖥️ 已切回电脑键鼠提示', 1.8);
});

const btnMute = document.getElementById('btn-mute');
function toggleMute() {
  sound.setMuted(!sound.muted);
  btnMute.textContent = sound.muted ? '🔇' : '🔊';
}
btnMute.addEventListener('click', toggleMute);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Load any saved progress before spawning title backdrop cast
loadProgress();

(function spawnTitleBackdropCast() {
  spawnGuest('kappa');
  const k = guests[guests.length - 1];
  if (k && world.tubs[0]) {
    k.root.position.copy(world.tubs[0].soakPoint);
    k.root.rotation.y = 0.72;
    if (k.extras.headTowel) k.extras.headTowel.visible = true;
    k.bubble.visible = false;
  }
  spawnGuest('tanuki');
  const t = guests[guests.length - 1];
  if (t) {
    t.root.position.set(1.8, 0, -0.4);
    t.root.rotation.y = -0.35;
    t.bubble.visible = false;
  }
  spawnGuest('lantern');
  const l = guests[guests.length - 1];
  if (l) {
    l.root.position.set(-1.2, 0, -6.2);
    l.root.rotation.y = 0.4;
    l.bubble.visible = false;
  }
})();

// --- Main Loop ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now / 1000;

  if (state.phase === 'title' || state.phase === 'policy') {
    camera.position.set(2.4, 1.65, 5.8);
    camera.lookAt(-2.0, 1.3, -2.8);
  } else if (state.phase === 'playing') {
    updatePlayer(dt);
    updateRaycast();

    // Update Hold-to-Brew Precision Timing Cursor!
    if (state.brewing.active) {
      state.brewing.value += dt * 0.85 * state.brewing.dir;
      if (state.brewing.value >= 1) {
        state.brewing.value = 1;
        state.brewing.dir = -1;
      } else if (state.brewing.value <= 0) {
        state.brewing.value = 0;
        state.brewing.dir = 1;
      }
      elBrewCursor.style.left = `${Math.round(state.brewing.value * 97)}%`;
    }

    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const mins = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
    elClock.textContent = `${mins}:${secs}`;

    // Mid-night Boiler Clog Mini-Event (adds lively variety!)
    if (!state.boilerClogged && state.timeLeft > 25) {
      state.clogCooldown -= dt;
      if (state.clogCooldown <= 0) {
        state.boilerClogged = true;
        state.boilerClogHits = 0;
        state.clogCooldown = 65 + Math.random() * 25;
        world.setBoilerClogged(true);
        sound.teaMiss();
        showBanner('⚠️ 锅炉烟道冒黑烟卡壳啦！快去敲两下修好（奖+12妖币）！', 4.0);
      }
    }

    let coolRate = state.owned.has('bigBoiler') ? 0.8 : 1.5;
    if (state.souvenirs.has('lantern')) coolRate *= 0.85;
    if (state.boilerClogged) coolRate *= 2.2;
    state.boilerTemp = Math.max(10, state.boilerTemp - dt * coolRate);
    if (state.boilerTemp < 35) state.boilerWentCold = true;
    const tempPct = Math.round(state.boilerTemp);
    elBoilerBar.style.width = `${tempPct}%`;
    elBoilerText.textContent = state.boilerClogged ? '卡壳!' : `${tempPct}%`;
    elBoilerPill.classList.toggle('danger', tempPct < 35 || state.boilerClogged);

    if (state.blessingTimer > 0) {
      state.blessingTimer = Math.max(0, state.blessingTimer - dt);
      elBlessingPill.classList.remove('hidden');
      elBlessingSec.textContent = String(Math.ceil(state.blessingTimer));
    } else {
      elBlessingPill.classList.add('hidden');
    }

    elVignette.className = state.blessingTimer > 0 ? 'blessed' : tempPct < 35 ? 'cold' : '';

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) elBanner.classList.add('hidden');
    }

    // Spawn regular, VIP Inari Fox & Mud River God BOSS!
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.timeLeft > 20) {
      const wantsBoss = (state.activePolicy?.bossGuarantee || state.night >= 3) && !state.bossSpawnedThisNight && state.spawnedThisNight >= 4;
      const wantsInari = !state.vipSpawnedThisNight && state.spawnedThisNight >= 3;
      if (wantsBoss) {
        state.bossSpawnedThisNight = true;
        spawnGuest('rivergod');
      } else if (wantsInari) {
        state.vipSpawnedThisNight = true;
        spawnGuest('inari');
      } else {
        spawnGuest();
      }
      const rateMult = state.activePolicy?.spawnRateMult || 1.0;
      state.spawnTimer = Math.max(5.5, (10.5 - state.night * 0.45) / rateMult);
    }

    updateGuests(dt, elapsed);
    updateWorkers(dt, elapsed);

    if (state.timeLeft <= 0 && guests.length === 0) {
      openSummaryModal();
    } else if (state.timeLeft <= 0) {
      state._overtime = (state._overtime || 0) + dt;
      if (state._overtime > 10) {
        state._overtime = 0;
        openSummaryModal();
      }
    }
  }

  world.updateAtmosphere(dt, elapsed, state.boilerTemp, player.pos, state.blessingTimer > 0);
  composer.render();
}

requestAnimationFrame(animate);

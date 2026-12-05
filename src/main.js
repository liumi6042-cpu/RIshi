import '@fontsource/ma-shan-zheng';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildBathhouseScene, HERB_STYLES } from './bathhouseScene.js';
import { createBathhouseEnvMap } from './voxelEngine.js';
import { buildDetailedHinokiTub } from './voxelArchitecture.js';
import { buildWorkerMesh, buildYokaiMesh, YOKAI_CATALOG } from './yokaiModels.js';
import { createFirstPersonHand, ITEM_LABELS } from './firstPersonHand.js';
import { DECOR_CATALOG, FLOOR_SKINS, getDecorDef, SHOP_STAGES, WALL_SKINS } from './decorCatalog.js';
import { updateBubbleSprite } from './voxelBuilder.js';
import { sound, SOUND_CATEGORIES } from './audio.js';
import {
  DECOR_ICONS,
  getDecorIcon,
  getHeldItemIcon,
  getReviewPortrait,
  getYokaiPortrait,
  POLICY_ICONS,
  renderPixelStars,
  SOUVENIR_ICONS,
  STAFF_PORTRAITS,
  UI_ICONS,
} from './uiIcons.js';

const NIGHT_DURATION = 150;
const SAVE_KEY = 'yokai_bathhouse_save_v3';

// Service counter & 2F Izakaya kitchen consumable stock + balanced restock cost!
const SUPPLY_CATALOG = {
  yuzu: { name: '柚子药牌', max: 6, restockCost: 18 },
  mugwort: { name: '艾草药牌', max: 6, restockCost: 18 },
  sakura: { name: '樱花药牌', max: 5, restockCost: 22 },
  elixir: { name: '秘制神明汤', max: 3, restockCost: 30 },
  towel: { name: '热毛巾', max: 6, restockCost: 0 }, // Free! Just needs quick refolding when stack runs out
  milk: { name: '冰牛奶', max: 5, restockCost: 24 },
  dango: { name: '三色团子', max: 5, restockCost: 28 },
  matcha: { name: '热抹茶', max: 4, restockCost: 32 },
  // 2F Yokai Izakaya Kitchen Dishes (solid margin, meaningful ingredient outlay!)
  eel: { name: '炭烤蒲烧鳗鱼', max: 4, restockCost: 52, isDish: true, kind: 'grill', price: 34, icon: '🍢' },
  fish: { name: '盐烤秋刀鱼', max: 5, restockCost: 45, isDish: true, kind: 'grill', price: 25, icon: '🐟' },
  ramen: { name: '妖怪豚骨拉面', max: 5, restockCost: 50, isDish: true, kind: 'pot', price: 28, icon: '🍜' },
  oden: { name: '暖胃关东煮', max: 5, restockCost: 35, isDish: true, kind: 'pot', price: 20, icon: '🍲' },
  sushi: { name: '河童黄瓜寿司', max: 5, restockCost: 40, isDish: true, kind: 'board', price: 22, icon: '🥒' },
  sake: { name: '温润樱花清酒', max: 5, restockCost: 48, isDish: true, kind: 'sake', price: 26, icon: '🍶' },
};

const DISH_IDS = Object.keys(SUPPLY_CATALOG).filter((k) => SUPPLY_CATALOG[k].isDish);

function createFullStock() {
  const s = {};
  for (const [k, def] of Object.entries(SUPPLY_CATALOG)) s[k] = def.max;
  return s;
}

const NIGHT_POLICIES = [
  {
    id: 'sakura_chill',
    icon: '🌸',
    name: '樱花悠闲夜',
    desc: '微风暖夜，客人更有耐心，泡「樱花汤」额外 +35% 小费，适合稳步攒钱买家具。',
    tag: '舒缓 · 樱花小费 +35%',
    weather: 'clear',
    spawnRateMult: 0.92,
    payMult: 1.0,
    pool: ['kappa', 'lantern', 'tanuki', 'yukionna'],
    bossGuarantee: false,
  },
  {
    id: 'tea_ceremony',
    icon: '🍵',
    name: '茶道品鉴夜',
    desc: '今晚客人们专程来品茶！现沏抹茶与小食需求大增，小食/极品茶小费 +40%！',
    tag: '控温冲泡 · 小食 +40%',
    weather: 'clear',
    spawnRateMult: 1.0,
    payMult: 1.05,
    snackBonusMult: 1.4,
    forceMatchaChance: 0.65,
    pool: ['yukionna', 'tanuki', 'kappa', 'lantern'],
    bossGuarantee: false,
  },
  {
    id: 'storm_rush',
    icon: '🌧️',
    name: '暴雨雷电夜',
    desc: '桥外下起大雨，避雨妖怪蜂拥而来！全店收益 +18%，但客流更快且偶尔带进水渍。',
    tag: '雨夜高潮 · 全收益 +18%',
    weather: 'rain',
    spawnRateMult: 1.28,
    payMult: 1.18,
    rainPuddleChance: 0.35,
    pool: ['kappa', 'lantern', 'tanuki', 'yukionna'],
    bossGuarantee: false,
  },
  {
    id: 'tanuki_prank',
    icon: '🍃',
    name: '狸猫捣蛋夜',
    desc: '一群调皮贪吃狸猫结伴来泡澡！拆穿树叶假钱罚金提升 (+24 妖币)，眼疾手快稳赚！',
    tag: '抓假钱专场 · 罚金提升',
    weather: 'clear',
    spawnRateMult: 1.12,
    payMult: 1.0,
    fakeCatchBonus: 24,
    pool: ['tanuki', 'tanuki', 'tanuki', 'kappa', 'lantern'],
    bossGuarantee: false,
  },
  {
    id: 'boss_gods',
    icon: '🌊',
    name: '百神驾临夜',
    desc: '浑身黑泥的「淤泥河神 BOSS」与「稻荷狐神」联袂登场！调配秘制神明汤+狂刷搓澡赢金币雨！',
    tag: 'BOSS 高燃 · 丰厚赏赐',
    weather: 'rain',
    spawnRateMult: 1.05,
    payMult: 1.12,
    pool: ['kappa', 'yukionna', 'tanuki', 'lantern'],
    bossGuarantee: true,
  },
];

// Staff & Utility Upgrades (Long-Term 30h Balanced Pricing + Nightly Wages!)
const SHOP_CATALOG = [
  {
    id: 'shoes',
    kind: 'upgrade',
    title: '👟 轻便木屐草鞋',
    desc: '跑腿速度 +28%，冲刺体力恢复快一倍！',
    cost: 260,
  },
  {
    id: 'bigBoiler',
    kind: 'upgrade',
    title: '🔥 紫铜保温大锅炉',
    desc: '全店水温掉温速度减半，单次添煤保温更持久！',
    cost: 580,
  },
  {
    id: 'soot',
    kind: 'worker',
    role: 'soot',
    title: '⚫ 小煤球（烧水帮手 · 夜薪12/级）',
    costs: [420, 880, 1650],
    levelDescs: [
      'Lv.1：两只小煤球自动往砖炉添煤保持水温。',
      'Lv.2（需阶段2）：奔跑更快，单次添煤升温大幅提升。',
      'Lv.3（需阶段3）：绝技「烟道神修」——自动疏通卡壳冒黑烟的锅炉！',
    ],
  },
  {
    id: 'frog',
    kind: 'worker',
    role: 'frog',
    title: '🐸 青蛙伙计（刷池保洁 · 夜薪12/级）',
    costs: [680, 1280, 2200],
    levelDescs: [
      'Lv.1：扛大木刷自动刷净脏池、擦干河童水渍。',
      'Lv.2（需阶段2）：绝技「合力洗神」——主动冲去帮刷淤泥河神 BOSS！',
      'Lv.3（需阶段3）：极速刷洗，每次刷净汤池额外送 +5 妖币洁净好评！',
    ],
  },
  {
    id: 'foxClerk',
    kind: 'worker',
    role: 'foxClerk',
    title: '🦊 狐狸账房（迎客收银 · 夜薪12/级）',
    costs: [1100, 1850, 3000],
    levelDescs: [
      'Lv.1：守在玄关收银台自动结账、一眼拆穿狸猫树叶假钱！',
      'Lv.2（需阶段2）：口才极佳，全店客人结账小费永久 +15%！',
      'Lv.3（需阶段3）：绝技「顺手送饮」——自动帮泡澡客人递冰牛奶/毛巾！',
    ],
  },
  {
    id: 'chef',
    kind: 'worker',
    role: 'chef',
    requiresSecondFloor: true,
    title: '👨‍🍳 河童大厨（二楼掌勺 · 夜薪12/级）',
    costs: [950, 1700, 2850],
    levelDescs: [
      'Lv.1（需开启二楼）：驻守二楼食堂，看护炭火烤炉绝不烤焦，并自动给等菜客人做菜送餐！',
      'Lv.2（需阶段2）：掌勺飞快，二楼全食堂菜品收入额外 +15%！',
      'Lv.3（需阶段3）：绝技「火候大师」——自动做菜 50% 出极品，还会顺手把脏桌擦净！',
    ],
  },
  {
    id: 'waiter',
    kind: 'worker',
    role: 'waiter',
    requiresSecondFloor: true,
    title: '🐱 三花猫娘（二楼传菜 · 夜薪12/级）',
    costs: [820, 1480, 2500],
    levelDescs: [
      'Lv.1（需开启二楼）：在二楼餐桌间穿梭，自动收拾脏碗筷擦桌，保持食堂干净！',
      'Lv.2（需阶段2）：笑容治愈，二楼客人等菜耐心掉速减缓 30%，每擦净一桌奖 +6 妖币！',
      'Lv.3（需阶段3）：绝技「干饭吆喝」——吸引更多路过干饭妖怪直奔二楼点高价大菜！',
    ],
  },
];

// --- Three.js Renderer, Shadows, EnvMap, Smart Fullscreen Scaling & First-Person Camera ---
const QUALITY_STORAGE_KEY = 'yokai_bathhouse_quality_v1';
let qualityMode = 'smooth';
try {
  if (localStorage.getItem(QUALITY_STORAGE_KEY) === 'bloom') qualityMode = 'bloom';
} catch {
  // Ignore storage errors
}

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.environment = createBathhouseEnvMap(renderer);

const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 100);
camera.rotation.order = 'YXZ';
scene.add(camera);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(256, Math.floor(window.innerWidth * 0.5)), Math.max(256, Math.floor(window.innerHeight * 0.5))),
  0.38,
  0.72,
  0.88
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function computeAdaptiveDpr(w, h) {
  const rawDpr = window.devicePixelRatio || 1;
  // Cap framebuffer pixel budget so 1080p/2K/4K Fullscreen runs at silky 60 FPS!
  const pixelBudget = qualityMode === 'bloom' ? 1_050_000 : 1_380_000;
  const budgetDpr = Math.sqrt(pixelBudget / Math.max(1, w * h));
  const maxDpr = qualityMode === 'bloom' ? 1.1 : 1.25;
  return Math.max(0.75, Math.min(rawDpr, maxDpr, budgetDpr));
}

function applyRenderViewport() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const dpr = computeAdaptiveDpr(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  if (qualityMode === 'bloom') {
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    bloomPass.resolution.set(Math.max(256, Math.floor(w * dpr * 0.5)), Math.max(256, Math.floor(h * dpr * 0.5)));
  }
}
applyRenderViewport();

const world = buildBathhouseScene(scene);
const fpHand = createFirstPersonHand(camera);

// --- DOM References ---
const elTopHud = document.getElementById('top-hud');
const elNight = document.getElementById('hud-night');
const elClock = document.getElementById('hud-clock');
const elPolicyPill = document.getElementById('pill-policy');
const elPolicyTagIcon = document.getElementById('policy-tag-icon');
const elPolicyTagText = document.getElementById('policy-tag-text');
const elFloorPill = document.getElementById('pill-floor');
const elGrillPill = document.getElementById('pill-grill');
const elCoins = document.getElementById('hud-coins');
const elElegance = document.getElementById('hud-elegance');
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
const elInspectCard = document.getElementById('inspect-coin-card');
const elInspectGuestName = document.getElementById('inspect-guest-name');
const elInspectCoinVisual = document.getElementById('inspect-coin-visual');
const elTouchExposeBtn = document.getElementById('touch-expose');
const elBottomStatus = document.getElementById('bottom-status');
const elHeldIcon = document.getElementById('held-icon');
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
const elSoundModal = document.getElementById('sound-modal');
const elSoundList = document.getElementById('sound-list');
const elSoundMuteSync = document.getElementById('btn-sound-mute-sync');
const elSoundPickerBtn = document.getElementById('btn-sound-picker');
const elVolumeBtn = document.getElementById('btn-volume');
const elVolumeIcon = document.getElementById('icon-btn-volume');
const elVolumePopover = document.getElementById('volume-popover');
const elPointerLockHint = document.getElementById('pointer-lock-hint');
const elQualityBtn = document.getElementById('btn-quality');
const elTouchToggleBtn = document.getElementById('btn-touch-toggle');
const elTouchToggleLabel = document.getElementById('touch-toggle-label');
const elFullscreenBtn = document.getElementById('btn-fullscreen');
const elFullscreenIcon = document.getElementById('icon-btn-fullscreen');
const elStartFullscreenBtn = document.getElementById('btn-start-fullscreen');
const elSummaryModal = document.getElementById('summary-modal');
const elDecorBtn = document.getElementById('btn-decor');
const elDecorBtnLabel = elDecorBtn ? elDecorBtn.querySelector('.plaque-label') : null;
const elDecorDock = document.getElementById('decor-dock');
const elDecorRow = document.getElementById('decor-items-row');
const elDecorQuota = document.getElementById('decor-quota');
const elDecorPickupBtn = document.getElementById('btn-decor-pickup');

// --- Game State (Persisted to localStorage!) ---
const state = {
  phase: 'title', // title | policy | playing | decorate | hire | codex | summary
  returnPhase: 'playing',
  night: 1,
  timeLeft: NIGHT_DURATION,
  coins: 35, // Tight starter cash — earn your way up to furniture & 2F!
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
  heldQuality: 'normal',
  stamina: 100,
  owned: new Set(),
  workerLevels: { soot: 0, frog: 0, foxClerk: 0, chef: 0, waiter: 0 },
  servedStats: { kappa: 0, tanuki: 0, lantern: 0, yukionna: 0, inari: 0, rivergod: 0 },
  souvenirs: new Set(),
  // --- DIY Decoration & 4-Stage Expansion State ---
  shopStage: 1,
  floorSkin: 'hinoki',
  wallSkin: 'classic',
  ownedFloorSkins: new Set(['hinoki']),
  ownedWallSkins: new Set(['classic']),
  decorBag: {}, // { defId: count } — picked-up items available for free re-placement!
  decorTab: 'decor', // decor | tub | dining | skins | expand
  decorSelectedId: 'carpet',
  decorPickupMode: false,
  decorRotY: 0,
  elegance: 0,
  stock: createFullStock(),
  grills: {
    eel: { active: false, progress: 0, flipped: false, phase: 'idle', alerted: false },
    fish: { active: false, progress: 0, flipped: false, phase: 'idle', alerted: false },
  },
  pots: {
    ramen: { active: false, stirs: 0, startTime: 0 },
    oden: { active: false, stirs: 0, startTime: 0 },
  },
  chopping: { hits: 0, firstHitTime: 0 },
  coinChimeQueue: [],
  spawnTimer: 2.0,
  spawnedThisNight: 0,
  vipSpawnedThisNight: false,
  bossSpawnedThisNight: false,
  touchMode: Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.innerWidth <= 1024),
  bannerTimer: 0,
  brewing: { active: false, itemId: null, value: 0, dir: 1 },
};

function hydrateStaticUiIcons() {
  const map = {
    'hud-lantern-icon': UI_ICONS.lantern,
    'hud-coin-icon': UI_ICONS.coin,
    'hud-sakura-icon': UI_ICONS.sakura,
    'hud-furnace-icon': UI_ICONS.furnace,
    'icon-btn-decor': UI_ICONS.chair,
    'icon-btn-hire': UI_ICONS.tanukiIcon,
    'icon-btn-codex': UI_ICONS.book,
    'icon-btn-volume': UI_ICONS.sound,
    'icon-btn-fullscreen': UI_ICONS.fullscreen,
    'icon-btn-settings': UI_ICONS.gear,
    'hud-bolt-icon': UI_ICONS.bolt,
    'icon-decor-rotate': UI_ICONS.rotate,
    'icon-decor-pickup': UI_ICONS.pickup,
    'icon-decor-done': UI_ICONS.check,
    'btn-x-hire': UI_ICONS.close,
    'btn-x-codex': UI_ICONS.close,
    'btn-x-sound': UI_ICONS.close,
  };
  for (const [id, svg] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = svg;
  }
  document.querySelectorAll('[data-lantern-slot]').forEach((el) => { el.innerHTML = UI_ICONS.lantern; });
  document.querySelectorAll('[data-coin-slot]').forEach((el) => { el.innerHTML = UI_ICONS.coin; });
  document.querySelectorAll('[data-chair-slot]').forEach((el) => { el.innerHTML = UI_ICONS.chair; });
  document.querySelectorAll('[data-tanuki-slot]').forEach((el) => { el.innerHTML = UI_ICONS.tanukiIcon; });
  document.querySelectorAll('[data-trophy-slot]').forEach((el) => { el.innerHTML = UI_ICONS.trophy; });
  if (elHeldIcon) elHeldIcon.innerHTML = getHeldItemIcon(null);
}
hydrateStaticUiIcons();

const player = {
  pos: new THREE.Vector3(0.8, 1.58, 1.4),
  yaw: 0.35,
  pitch: -0.05,
  radius: 0.40,
  stepAccum: 0,
};

const guests = [];
const workers = [];
const raycaster = new THREE.Raycaster();
const centerNDC = new THREE.Vector2(0, 0);
let currentTarget = null;

// --- 3D Translucent Ghost Preview for DIY Decorate Mode ---
const ghostMatValid = new THREE.MeshBasicMaterial({ color: 0x4dff94, transparent: true, opacity: 0.45, depthWrite: false });
const ghostMatInvalid = new THREE.MeshBasicMaterial({ color: 0xff4c4c, transparent: true, opacity: 0.45, depthWrite: false });
let decorGhost = null;
let decorGhostDefId = null;
let decorGhostPos = new THREE.Vector3();
let decorGhostValid = false;
let decorAimedPlacedUid = null;

function rebuildDecorGhost(defId) {
  if (decorGhost) {
    scene.remove(decorGhost);
    decorGhost = null;
  }
  decorGhostDefId = defId;
  if (!defId) return;
  const def = getDecorDef(defId);
  if (!def) return;

  const g = def.isTub
    ? buildDetailedHinokiTub(def.footprint.w, def.footprint.d, false, def.tubKind === 'luxury')
    : def.buildMesh();

  g.traverse((child) => {
    if (child.isMesh) {
      child.material = ghostMatValid;
      child.castShadow = false;
      child.receiveShadow = false;
    } else if (child.isSprite) {
      child.visible = false;
    }
  });
  g.visible = false;
  scene.add(g);
  decorGhost = g;
}

function getStageConfig() {
  return SHOP_STAGES[Math.min(SHOP_STAGES.length - 1, Math.max(0, state.shopStage - 1))];
}

function recalcElegance() {
  let total = 0;
  for (const item of world.placedDecorItems) {
    const def = getDecorDef(item.defId);
    if (def) total += def.elegance;
  }
  // Skins & souvenirs also add tasteful polish!
  if (state.floorSkin !== 'hinoki') total += 10;
  if (state.wallSkin !== 'classic') total += 10;
  total += state.souvenirs.size * 5;
  state.elegance = total;
  elElegance.textContent = String(total);
  updateDecorQuotaText();
}

function countPlacedType(defId) {
  return world.placedDecorItems.filter((it) => it.defId === defId).length;
}

function updateDecorQuotaText() {
  const cfg = getStageConfig();
  const decorCount = world.placedDecorItems.filter((it) => {
    const d = getDecorDef(it.defId);
    return !d?.isTub && !d?.isTable;
  }).length;
  const tblCount = world.diningTables.filter((t) => t.unlocked).length;
  const tblStr = state.shopStage >= 2 ? ` · 餐桌 ${tblCount}/${cfg.maxTables}` : '';
  elDecorQuota.textContent = `阶段${state.shopStage} · 家具 ${decorCount}/${cfg.maxDecor} · 汤池 ${world.tubs.length}/${cfg.maxTubs}${tblStr}`;
}

// --- Persistence (localStorage Auto-Save including Full DIY Layout!) ---
function saveProgress() {
  try {
    const payload = {
      night: state.night,
      coins: state.coins,
      owned: Array.from(state.owned),
      workerLevels: state.workerLevels,
      servedStats: state.servedStats,
      souvenirs: Array.from(state.souvenirs),
      shopStage: state.shopStage,
      floorSkin: state.floorSkin,
      wallSkin: state.wallSkin,
      ownedFloorSkins: Array.from(state.ownedFloorSkins),
      ownedWallSkins: Array.from(state.ownedWallSkins),
      decorBag: state.decorBag,
      stock: state.stock,
      placedLayout: world.placedDecorItems.map((it) => ({
        uid: it.uid,
        defId: it.defId,
        x: it.x,
        y: it.y,
        z: it.z,
        rotY: it.rotY,
      })),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {}
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      recalcElegance();
      return false;
    }
    const data = JSON.parse(raw);
    if (!data || typeof data.night !== 'number') return false;

    state.night = Math.max(1, data.night);
    state.coins = Math.max(0, data.coins ?? 60);
    state.owned = new Set(data.owned || []);
    state.workerLevels = { soot: 0, frog: 0, foxClerk: 0, chef: 0, waiter: 0, ...(data.workerLevels || {}) };
    state.servedStats = { kappa: 0, tanuki: 0, lantern: 0, yukionna: 0, inari: 0, rivergod: 0, ...(data.servedStats || {}) };
    state.souvenirs = new Set(data.souvenirs || []);

    state.shopStage = Math.max(1, Math.min(4, data.shopStage || 1));
    state.floorSkin = data.floorSkin || 'hinoki';
    state.wallSkin = data.wallSkin || 'classic';
    state.ownedFloorSkins = new Set(data.ownedFloorSkins || ['hinoki']);
    state.ownedWallSkins = new Set(data.ownedWallSkins || ['classic']);
    state.decorBag = data.decorBag || {};
    state.stock = createFullStock();
    if (data.stock && typeof data.stock === 'object') {
      for (const [k, def] of Object.entries(SUPPLY_CATALOG)) {
        if (typeof data.stock[k] === 'number') {
          state.stock[k] = Math.max(0, Math.min(def.max, Math.round(data.stock[k])));
        }
      }
    }
    syncAllStationStockVisuals();

    world.setShopStage(state.shopStage);
    world.applyFloorSkin(state.floorSkin);
    world.applyWallSkin(state.wallSkin);

    for (const item of data.placedLayout || []) {
      world.placeDecorItem(item);
    }
    for (const [role, lv] of Object.entries(state.workerLevels)) {
      if (lv > 0) spawnWorker(role);
    }
    for (const sid of state.souvenirs) {
      world.unlockSouvenirVisual(sid, false);
    }

    recalcElegance();
    elCoins.textContent = String(state.coins);
    document.getElementById('btn-start').textContent = `🔔 继续第 ${state.night} 晚经营`;
    elResetSaveBtn.classList.remove('hidden');
    return true;
  } catch {
    recalcElegance();
    return false;
  }
}

// --- Stock, Difficulty, Coin Inspection & Gold Rain Helpers ---
function syncStationStock(itemId) {
  const def = SUPPLY_CATALOG[itemId];
  if (!def) return;
  world.setStationStockVisual(itemId, state.stock[itemId] ?? 0, def.max);
}

function syncAllStationStockVisuals() {
  for (const itemId of Object.keys(SUPPLY_CATALOG)) syncStationStock(itemId);
}

function restockStation(itemId) {
  const def = SUPPLY_CATALOG[itemId];
  if (!def) return false;
  if (def.restockCost > 0 && state.coins < def.restockCost) {
    sound.teaMiss();
    showBanner(`💸 妖币不足！补满「${def.name}」需 ${def.restockCost} 妖币（先收银或用免费热毛巾吧）`, 2.6);
    return false;
  }
  if (def.restockCost > 0) {
    state.coins -= def.restockCost;
    elCoins.textContent = String(state.coins);
    elHireCoins.textContent = String(state.coins);
  }
  state.stock[itemId] = def.max;
  syncStationStock(itemId);
  fpHand.triggerSwing(false);
  world.spawnScrubBubbles(7.2, 1.35, 2.8, 0xffd754, 8);
  sound.pickup();
  saveProgress();
  if (def.restockCost === 0) {
    showBanner(`🧺 已免费叠满 ${def.max} 条「${def.name}」！`, 2.0);
  } else {
    showBanner(`📦 花 ${def.restockCost} 妖币进货补满「${def.name}」（${def.max} 份）！`, 2.2);
  }
  return true;
}

function returnHeldItemToShelf(itemId) {
  const def = SUPPLY_CATALOG[itemId];
  if (!def || state.heldItem !== itemId) return false;
  state.stock[itemId] = Math.min(def.max, (state.stock[itemId] ?? 0) + 1);
  syncStationStock(itemId);
  setHeldItem(null);
  fpHand.triggerSwing(false);
  sound.pickup();
  saveProgress();
  showBanner(`↩️ 已将「${def.name}」放回货架，未消耗库存`, 1.8);
  return true;
}

function getNightDifficulty() {
  const n = Math.max(1, state.night);
  const chillMult = state.activePolicy?.id === 'sakura_chill' ? 0.82 : 1.0;
  // Brisk, tense pacing from Night 1 and escalating sharply every night!
  const patienceDrainMult = (n === 1 ? 1.38 : n === 2 ? 1.62 : Math.min(3.4, 1.62 + (n - 2) * 0.24)) * chillMult;
  const soakScale = n === 1 ? 0.9 : n === 2 ? 0.84 : Math.max(0.56, 0.84 - (n - 2) * 0.045);
  const checkoutWaitSec = Math.max(9.5, (20 - (n - 1) * 1.25) / chillMult);
  return { patienceDrainMult, soakScale, checkoutWaitSec };
}

function queueGoldRainChimes(count = 6, spanSec = 1.9) {
  for (let i = 0; i < count; i++) {
    state.coinChimeQueue.push({
      delay: 0.16 + (i / Math.max(1, count - 1)) * spanSec,
      big: i === count - 1,
    });
  }
}

let lastInspectedGuestId = null;
function buildCoinInspectSvg(isFake, variant = 0) {
  if (!isFake) {
    return `
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <defs>
          <radialGradient id="realGold" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#fff4b0"/>
            <stop offset="52%" stop-color="#f5b832"/>
            <stop offset="100%" stop-color="#b86b0d"/>
          </radialGradient>
        </defs>
        <circle cx="55" cy="55" r="44" fill="url(#realGold)" stroke="#ffe88c" stroke-width="4.5"/>
        <circle cx="55" cy="55" r="35" fill="none" stroke="#995308" stroke-width="2" stroke-dasharray="4 3"/>
        <rect x="42" y="42" width="26" height="26" rx="3" fill="rgba(128,62,8,0.22)" stroke="#8c4806" stroke-width="2.2"/>
        <text x="55" y="63" text-anchor="middle" font-size="25" font-weight="900" fill="#6b3000" font-family="serif">汤</text>
        <path d="M27 31 L31 23 L35 31 L43 35 L35 39 L31 47 L27 39 L19 35 Z" fill="#fffbe0" opacity="0.9"/>
      </svg>
    `;
  }
  if (variant === 0) {
    // Flaw 1: Olive-green leaf tint + crisp diagonal leaf veins + tiny green stem poking out!
    return `
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <defs>
          <radialGradient id="fakeLeaf0" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#e3ee86"/>
            <stop offset="56%" stop-color="#a5c445"/>
            <stop offset="100%" stop-color="#5d8222"/>
          </radialGradient>
        </defs>
        <path d="M84 26 Q96 14 102 10" stroke="#477a1c" stroke-width="5" stroke-linecap="round" fill="none"/>
        <circle cx="55" cy="55" r="44" fill="url(#fakeLeaf0)" stroke="#c7df6c" stroke-width="4"/>
        <path d="M23 80 Q55 56 85 26" stroke="#4d781d" stroke-width="2.4" fill="none" opacity="0.8"/>
        <path d="M36 69 L30 48 M49 59 L44 34 M63 48 L60 24 M53 57 L76 62 M41 66 L64 74" stroke="#4d781d" stroke-width="1.8" fill="none" opacity="0.72"/>
        <text x="55" y="63" text-anchor="middle" font-size="24" font-weight="900" fill="#3b5c10" font-family="serif">汤</text>
      </svg>
    `;
  }
  if (variant === 1) {
    // Flaw 2: Gold-ish disguise, BUT wrong crooked character 「叶」 + green leaf bite notch!
    return `
      <svg viewBox="0 0 110 110" aria-hidden="true">
        <defs>
          <radialGradient id="fakeLeaf1" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#f7ee96"/>
            <stop offset="56%" stop-color="#d8bc38"/>
            <stop offset="100%" stop-color="#8a821c"/>
          </radialGradient>
        </defs>
        <circle cx="55" cy="55" r="44" fill="url(#fakeLeaf1)" stroke="#d9dc68" stroke-width="4.5"/>
        <path d="M16 74 L30 71 L24 85 Z" fill="#5aa832"/>
        <circle cx="55" cy="55" r="35" fill="none" stroke="#6f7314" stroke-width="2" stroke-dasharray="4 3"/>
        <rect x="42" y="42" width="26" height="26" rx="3" fill="rgba(96,120,24,0.22)" stroke="#5c6e12" stroke-width="2"/>
        <text x="56" y="64" text-anchor="middle" font-size="26" font-weight="900" fill="#465e0b" font-family="serif" transform="rotate(-8 55 55)">叶</text>
      </svg>
    `;
  }
  // Flaw 3: Slightly pointed leaf-oval coin with faint midrib & drifting green leaf flakes!
  return `
    <svg viewBox="0 0 110 110" aria-hidden="true">
      <defs>
        <radialGradient id="fakeLeaf2" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ebf28c"/>
          <stop offset="55%" stop-color="#b8c940"/>
          <stop offset="100%" stop-color="#6b851e"/>
        </radialGradient>
      </defs>
      <path d="M55 11 C82 14 98 34 97 56 C96 81 76 98 53 98 C28 97 12 79 14 55 C15 31 32 10 55 11 Z" fill="url(#fakeLeaf2)" stroke="#cfe06b" stroke-width="4"/>
      <path d="M22 60 Q55 52 90 48" stroke="#537a1c" stroke-width="2" fill="none" opacity="0.68"/>
      <text x="55" y="63" text-anchor="middle" font-size="24" font-weight="900" fill="#476111" font-family="serif">汤</text>
      <g class="inspect-leaf-drift">
        <ellipse cx="88" cy="76" rx="7" ry="4" transform="rotate(28 88 76)" fill="#58b83c"/>
        <ellipse cx="76" cy="88" rx="5" ry="3" transform="rotate(-18 76 88)" fill="#78cf4e"/>
      </g>
    </svg>
  `;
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
    const pct = (state.combo - 1) * 6;
    elComboPill.textContent = `🔥 连击 x${state.combo} (+${pct}%)`;
    elComboPill.classList.remove('hidden');
  } else {
    elComboPill.classList.add('hidden');
  }
}

function addCoins(amount, burstPos = null) {
  // Additive capped bonus curve — prevents runaway multiplicative inflation while rewarding upgrades!
  let bonus = (state.activePolicy?.payMult || 1.0) - 1.0;
  bonus += (state.combo - 1) * 0.06; // max +24%
  bonus += Math.min(0.30, Math.floor(state.elegance / 10) * 0.02); // +2% per 10 elegance, capped +30%
  bonus += Math.min(0.12, countPlacedType('screen') * 0.03); // max +12%
  if (state.blessingTimer > 0) bonus += 0.35;
  if (state.workerLevels.foxClerk >= 2) bonus += 0.15;
  if (state.souvenirs.has('inari')) bonus += 0.08;

  const mult = Math.max(0.5, Math.min(2.25, 1.0 + bonus));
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
  if (elHeldIcon) {
    elHeldIcon.innerHTML = getHeldItemIcon(itemId);
  }
  if (!itemId) {
    elHeldName.textContent = '空手（对准脏池左右晃动即可刷）';
  } else {
    const qPrefix = quality === 'perfect' ? '极品 · ' : '';
    elHeldName.textContent = `${qPrefix}${ITEM_LABELS[itemId]}`;
  }
}

function recordGuestServed(kind) {
  state.servedStats[kind] = (state.servedStats[kind] || 0) + 1;
  const def = YOKAI_CATALOG[kind];
  if (def?.souvenir && !state.souvenirs.has(kind) && state.servedStats[kind] >= def.souvenir.targetCount) {
    state.souvenirs.add(kind);
    world.unlockSouvenirVisual(kind, true);
    recalcElegance();
    sound.bellStart();
    showBanner(`🏆 解锁纪念品「${def.souvenir.name}」！已摆上玄关陈列架（${def.souvenir.buff}）`, 4.6);
  }
  saveProgress();
}

// --- DIY Decorate Mode Logic (First-Person Placement, Rotation, Pickup, Skins & Expansion!) ---
function renderDecorDock() {
  updateDecorQuotaText();
  elDecorPickupBtn.classList.toggle('active', state.decorPickupMode);
  document.querySelectorAll('.decor-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === state.decorTab);
  });

  elDecorRow.innerHTML = '';

  if (state.decorTab === 'decor' || state.decorTab === 'tub' || state.decorTab === 'dining') {
    if (state.decorTab === 'dining' && state.shopStage < 2) {
      const lockedCard = document.createElement('button');
      lockedCard.className = 'decor-card wide';
      lockedCard.innerHTML = `
        <div>
          <div class="decor-card-head"><span>🔒 二楼百鬼食堂尚未打通</span><span>阶段 2</span></div>
          <div class="decor-card-meta">先点右侧「🏗️ 店铺扩建」，攒够 880 妖币 + 25 雅致度拆掉楼梯封条就能上二楼做饭摆餐桌啦！</div>
        </div>
        <div class="decor-card-price">👉 点击前往扩建二楼</div>
      `;
      lockedCard.addEventListener('click', () => {
        state.decorTab = 'expand';
        rebuildDecorGhost(null);
        renderDecorDock();
      });
      elDecorRow.appendChild(lockedCard);
      return;
    }
    const list = DECOR_CATALOG.filter((d) => d.category === state.decorTab);
    for (const def of list) {
      const inBag = state.decorBag[def.id] || 0;
      const selected = !state.decorPickupMode && state.decorSelectedId === def.id;
      const card = document.createElement('button');
      card.className = `decor-card ${selected ? 'selected' : ''}`;
      card.title = def.desc;
      card.innerHTML = `
        <div class="decor-card-title">${def.name}</div>
        <div class="decor-card-mid">
          <div class="decor-thumb">${getDecorIcon(def.id)}</div>
          <span class="decor-eleg-badge">+${def.elegance} 雅致</span>
        </div>
        <div class="decor-card-price ${inBag > 0 ? 'free' : ''}">
          ${inBag > 0 ? `背包 x${inBag}（免费摆）` : `<span class="btn-ic">${UI_ICONS.coin}</span><span>${def.cost} 妖币</span>`}
        </div>
      `;
      card.addEventListener('click', () => {
        state.decorPickupMode = false;
        state.decorSelectedId = def.id;
        rebuildDecorGhost(def.id);
        renderDecorDock();
        sound.pickup();
      });
      elDecorRow.appendChild(card);
    }
  } else if (state.decorTab === 'skins') {
    const appendSkinGroup = (items, isFloor) => {
      for (const sk of items) {
        const owned = isFloor ? state.ownedFloorSkins.has(sk.id) : state.ownedWallSkins.has(sk.id);
        const equipped = isFloor ? state.floorSkin === sk.id : state.wallSkin === sk.id;
        const card = document.createElement('button');
        card.className = `decor-card wide ${equipped ? 'selected' : owned ? 'unlocked' : ''}`;
        card.innerHTML = `
          <div>
            <div class="decor-card-mid" style="margin-bottom:4px;">
              <div class="decor-thumb">${isFloor ? DECOR_ICONS.floorSkin : DECOR_ICONS.wallSkin}</div>
              <div style="flex:1;min-width:0;">
                <div class="decor-card-title" style="text-align:left;">${sk.name}</div>
                <div class="decor-card-meta">${sk.desc}</div>
              </div>
            </div>
          </div>
          <div class="decor-card-price ${owned ? 'free' : ''}">
            ${equipped ? '当前已装潢' : owned ? '点击一键更换' : `<span class="btn-ic">${UI_ICONS.coin}</span><span>${sk.cost} 妖币购买</span>`}
          </div>
        `;
        card.addEventListener('click', () => {
          if (!owned) {
            if (state.coins < sk.cost) {
              showBanner(`🪙 妖币不够哦，还需要 ${sk.cost - state.coins} 妖币！`, 2.0);
              return;
            }
            state.coins -= sk.cost;
            elCoins.textContent = String(state.coins);
            if (isFloor) state.ownedFloorSkins.add(sk.id);
            else state.ownedWallSkins.add(sk.id);
            sound.bellStart();
          } else {
            sound.pickup();
          }
          if (isFloor) {
            state.floorSkin = sk.id;
            world.applyFloorSkin(sk.id);
          } else {
            state.wallSkin = sk.id;
            world.applyWallSkin(sk.id);
          }
          recalcElegance();
          saveProgress();
          renderDecorDock();
          showBanner(`🎨 已换上「${sk.name}」！`, 2.2);
        });
        elDecorRow.appendChild(card);
      }
    };
    appendSkinGroup(FLOOR_SKINS, true);
    appendSkinGroup(WALL_SKINS, false);
  } else if (state.decorTab === 'expand') {
    for (const st of SHOP_STAGES) {
      const reached = state.shopStage >= st.stage;
      const isNext = state.shopStage + 1 === st.stage;
      const meetsEl = state.elegance >= st.minElegance;
      const meetsCoin = state.coins >= st.cost;
      const canBuy = isNext && meetsEl && meetsCoin;

      const card = document.createElement('button');
      card.className = `decor-card wide ${reached ? 'unlocked' : canBuy ? 'selected' : ''}`;
      card.innerHTML = `
        <div>
          <div class="decor-card-mid" style="margin-bottom:4px;">
            <div class="decor-thumb">${DECOR_ICONS.expand}</div>
            <div style="flex:1;min-width:0;">
              <div class="decor-card-title" style="text-align:left;">${st.name}</div>
              <div class="decor-card-meta">${st.desc}</div>
            </div>
          </div>
        </div>
        <div class="decor-card-price ${reached ? 'free' : ''}">
          ${
            reached
              ? '已扩建达成'
              : !isNext
              ? `先完成阶段 ${st.stage - 1}`
              : `<span class="btn-ic">${UI_ICONS.coin}</span><span>${st.cost} 币 + 雅致 ${st.minElegance}${!meetsEl ? `（差${st.minElegance - state.elegance}）` : ''}</span>`
          }
        </div>
      `;
      card.addEventListener('click', () => {
        if (!isNext) return;
        if (!meetsEl) {
          showBanner(`✨ 雅致度还不够哦！再摆点家具到 ${st.minElegance} 雅致就能扩建啦！`, 2.8);
          return;
        }
        if (!meetsCoin) {
          showBanner(`🪙 妖币还差 ${st.cost - state.coins}，再招待几位妖怪吧！`, 2.5);
          return;
        }
        state.coins -= st.cost;
        state.shopStage = st.stage;
        elCoins.textContent = String(state.coins);
        world.setShopStage(state.shopStage);
        sound.bossPurify();
        world.spawnScrubBubbles(player.pos.x, 1.5, player.pos.z - 2.0, 0xffe066, 22);
        saveProgress();
        renderDecorDock();
        if (st.stage === 2) {
          showBanner('🏮 红木楼梯封条已拆！二楼「百鬼食堂」正式开张，快走上南侧红木楼梯烤鳗鱼煮拉面吧！', 5.6);
        } else if (st.stage === 4) {
          showBanner('🌸 终极扩建落成！西侧木门已打通直通「露天樱花星空庭院」，快走出去摆露天池吧！', 5.2);
        } else {
          showBanner(`🏗️ 汤屋成功升级为「${st.name}」！汤池、二楼餐桌与家具上限大幅提升！`, 3.8);
        }
      });
      elDecorRow.appendChild(card);
    }
  }
}

function enterDecorateMode(defaultTab = 'decor') {
  state.returnPhase = state.phase === 'summary' ? 'summary' : 'playing';
  state.phase = 'decorate';
  state.decorTab = defaultTab;
  state.decorPickupMode = false;
  hoverLookReady = false;
  hideInspectCard();
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');

  elSummaryModal.classList.add('hidden');
  elHireModal.classList.add('hidden');
  elCodexModal.classList.add('hidden');
  elSoundModal.classList.add('hidden');
  elTopHud.classList.remove('hidden');
  elCrosshairWrap.classList.remove('hidden');
  elBottomStatus.classList.add('hidden');
  elPcTips.classList.add('hidden');
  elDecorBtn.classList.add('active');
  if (elDecorBtnLabel) elDecorBtnLabel.textContent = '退出装修';
  elDecorDock.classList.remove('hidden');
  if (state.touchMode) elTouchControls.classList.remove('hidden');

  if (defaultTab === 'decor' || defaultTab === 'tub' || defaultTab === 'dining') {
    const first = DECOR_CATALOG.find((d) => d.category === defaultTab);
    if (first && getDecorDef(state.decorSelectedId)?.category !== defaultTab) {
      state.decorSelectedId = first.id;
    }
    rebuildDecorGhost(state.decorSelectedId);
  } else {
    rebuildDecorGhost(null);
  }
  renderDecorDock();
  showBanner('🪑 已进入自由装修模式（营业计时已暂停）：对准地面摆家具，按 R 旋转，按 X 收回重摆！', 3.6);
}

function exitDecorateMode() {
  if (decorGhost) {
    scene.remove(decorGhost);
    decorGhost = null;
  }
  decorGhostDefId = null;
  decorAimedPlacedUid = null;
  elDecorDock.classList.add('hidden');
  elDecorBtn.classList.remove('active');
  if (elDecorBtnLabel) elDecorBtnLabel.textContent = '装修扩建';
  hoverLookReady = false;

  if (state.returnPhase === 'summary' || state.timeLeft <= 0) {
    state.phase = 'summary';
    elSummaryModal.classList.remove('hidden');
    elTouchControls.classList.add('hidden');
    syncPointerLockUI();
  } else {
    state.phase = 'playing';
    elBottomStatus.classList.remove('hidden');
    syncTouchModeUI();
    requestGamePointerLock();
  }
}

function updateDecorateRaycast() {
  raycaster.setFromCamera(centerNDC, camera);
  raycaster.far = 9.5;

  if (state.decorPickupMode) {
    if (decorGhost) decorGhost.visible = false;
    const proxies = world.placedDecorItems.map((it) => it.proxy).filter(Boolean);
    const hits = raycaster.intersectObjects(proxies, false);
    if (hits.length > 0) {
      const uid = hits[0].object.userData.placedDecorUid || world.placedDecorItems.find((it) => it.proxy === hits[0].object)?.uid;
      const rec = world.placedDecorItems.find((it) => it.uid === uid);
      if (rec) {
        const def = getDecorDef(rec.defId);
        decorAimedPlacedUid = uid;
        elCrosshair.classList.add('active');
        elActionHint.textContent = `📦 左键/E 收回「${def?.name || '家具'}」到背包（免费重摆）`;
        elActionHint.classList.remove('hidden');
        return;
      }
    }
    decorAimedPlacedUid = null;
    elCrosshair.classList.remove('active');
    elActionHint.textContent = '📦 对准你摆过的任意家具或新增汤池即可收回重摆';
    elActionHint.classList.remove('hidden');
    return;
  }

  // Placement ghost mode (when on decor, tub, or dining tab)
  if (state.decorTab !== 'decor' && state.decorTab !== 'tub' && state.decorTab !== 'dining') {
    if (decorGhost) decorGhost.visible = false;
    elCrosshair.classList.remove('active');
    elActionHint.classList.add('hidden');
    return;
  }

  const def = getDecorDef(state.decorSelectedId);
  if (!def) return;
  if (decorGhostDefId !== def.id) rebuildDecorGhost(def.id);

  const surfaces = def.allowTabletop ? world.placementSurfaces : world.placementSurfaces.filter((s) => s.userData.surfaceType !== 'table');
  const hits = raycaster.intersectObjects(surfaces, false);
  if (hits.length > 0 && decorGhost) {
    const pt = hits[0].point;
    const surfType = hits[0].object.userData.surfaceType;
    const isTable = surfType === 'table';
    const isFloor2 = surfType === 'floor2';
    const snap = isTable ? 0.2 : 0.5;
    const sx = Math.round(pt.x / snap) * snap;
    const sz = Math.round(pt.z / snap) * snap;
    const sy = isFloor2 ? world.FLOOR2_Y : isTable ? 1.0 : 0.0;

    decorGhostPos.set(sx, sy, sz);
    decorGhost.position.set(sx, sy + (def.walkable ? 0.01 : 0), sz);
    decorGhost.rotation.y = state.decorRotY;
    decorGhost.visible = true;

    const valid = world.canPlaceAt(def, sx, sy, sz, state.decorRotY);
    decorGhostValid = valid;
    decorGhost.traverse((ch) => {
      if (ch.isMesh) ch.material = valid ? ghostMatValid : ghostMatInvalid;
    });

    const inBag = state.decorBag[def.id] || 0;
    elCrosshair.classList.toggle('active', valid);
    let invalidMsg = '❌ 这里会挡住通道/楼梯、超界或与其他物品重叠';
    if (def.secondFloorOnly && !isFloor2) invalidMsg = '❌ 食堂餐桌请沿南侧红木楼梯上二楼摆放哦！';
    else if (def.isTub && isFloor2) invalidMsg = '❌ 汤池太重啦，请摆在一楼大堂或露天露台！';
    elActionHint.textContent = valid
      ? `✅ 左键/E 摆放「${def.name}」${inBag > 0 ? '（用背包免费）' : `（🪙${def.cost}妖币）`} · R 旋转`
      : invalidMsg;
    elActionHint.classList.remove('hidden');
  } else {
    decorGhostValid = false;
    if (decorGhost) decorGhost.visible = false;
    elCrosshair.classList.remove('active');
    elActionHint.textContent = '🪑 把准星对准一楼或二楼木地板摆放家具/餐桌';
    elActionHint.classList.remove('hidden');
  }
}

function performDecorateAction() {
  if (state.phase !== 'decorate') return;
  sound.ensureContext();

  if (state.decorPickupMode) {
    if (!decorAimedPlacedUid) return;
    const res = world.removeDecorItem(decorAimedPlacedUid);
    if (res?.blocked) {
      showBanner(`⏳ ${res.reason}`, 2.4);
      sound.teaMiss();
      return;
    }
    if (res?.removed) {
      state.decorBag[res.defId] = (state.decorBag[res.defId] || 0) + 1;
      decorAimedPlacedUid = null;
      recalcElegance();
      saveProgress();
      renderDecorDock();
      sound.pickup();
      showBanner(`📦 已收回「${getDecorDef(res.defId)?.name}」到背包，随时免费重新摆放！`, 2.2);
    }
    return;
  }

  if (state.decorTab !== 'decor' && state.decorTab !== 'tub' && state.decorTab !== 'dining') return;
  const def = getDecorDef(state.decorSelectedId);
  if (!def || !decorGhostValid) {
    sound.teaMiss();
    return;
  }

  // Enforce stage limits!
  const cfg = getStageConfig();
  if (def.isTub && world.tubs.length >= cfg.maxTubs) {
    showBanner(`🏗️ 当前阶段最多摆 ${cfg.maxTubs} 口汤池，去「🏗️ 店铺扩建」升级吧！`, 3.0);
    sound.teaMiss();
    return;
  }
  const activeTables = world.diningTables.filter((t) => t.unlocked).length;
  if (def.isTable && activeTables >= cfg.maxTables) {
    showBanner(`🏗️ 当前阶段二楼最多摆 ${cfg.maxTables} 张餐桌，继续扩建可增至更多！`, 3.0);
    sound.teaMiss();
    return;
  }
  const decorCount = world.placedDecorItems.filter((it) => {
    const d = getDecorDef(it.defId);
    return !d?.isTub && !d?.isTable;
  }).length;
  if (!def.isTub && !def.isTable && decorCount >= cfg.maxDecor) {
    showBanner(`🏗️ 当前阶段最多摆 ${cfg.maxDecor} 件家具，去「🏗️ 店铺扩建」升级吧！`, 3.0);
    sound.teaMiss();
    return;
  }

  const inBag = state.decorBag[def.id] || 0;
  if (inBag > 0) {
    state.decorBag[def.id] = inBag - 1;
  } else {
    if (state.coins < def.cost) {
      showBanner(`🪙 妖币不够哦，还需要 ${def.cost - state.coins} 妖币！`, 2.2);
      sound.teaMiss();
      return;
    }
    state.coins -= def.cost;
    elCoins.textContent = String(state.coins);
  }

  const uid = `dec_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  world.placeDecorItem({
    uid,
    defId: def.id,
    x: decorGhostPos.x,
    y: decorGhostPos.y,
    z: decorGhostPos.z,
    rotY: state.decorRotY,
  });
  world.spawnScrubBubbles(decorGhostPos.x, decorGhostPos.y + 0.7, decorGhostPos.z, 0xffe066, 12);
  sound.cleanSparkle();
  recalcElegance();
  saveProgress();
  renderDecorDock();
  showBanner(`✨ 摆好了「${def.name}」！雅致度 +${def.elegance}（当前 ${state.elegance}）`, 2.2);
}

// --- Spawn & AI for Yokai Guests ---
function getBridgeY(z) {
  const bz = world.bridgeStartZ ?? -10.8;
  if (z >= bz) return 0;
  const t = Math.max(0, Math.min(1, (bz - z) / 13.5));
  return Math.sin(t * Math.PI) * 0.68;
}

function spawnGuest(forcedKind = null) {
  const maxGuests = getStageConfig().maxGuests;
  if (!forcedKind && guests.length >= maxGuests) return;
  if (guests.length >= maxGuests + 1) return;

  let kind = forcedKind;
  if (!kind) {
    const pool = state.activePolicy?.pool || ['kappa', 'tanuki', 'lantern', 'yukionna'];
    const coldTub = world.tubs.find((t) => t.isCold);
    kind = pool[Math.floor(Math.random() * pool.length)];
    if (kind === 'yukionna' && coldTub && coldTub.occupant) kind = 'tanuki';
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

  const diff = getNightDifficulty();
  const baseSoak = def.boss ? 999 : def.vip ? 22 : 19;
  const guest = {
    id: `guest_${Date.now()}_${Math.random()}`,
    kind,
    def,
    ...visual,
    state: 'entering',
    targetTub: null,
    targetTable: null,
    wantedHerb,
    wantedSnack,
    wantedDish: null,
    servedDishQuality: 'normal',
    directTo2F: false,
    diningWaitTimer: 0,
    diningMaxWait: 24,
    eatTimer: 0,
    herbSatisfied: false,
    snackRequested: false,
    snackSatisfied: false,
    soakTimer: 0,
    soakDuration: def.boss ? 999 : Math.max(10.5, baseSoak * diff.soakScale),
    bossElixirApplied: false,
    bossScrubProgress: 0,
    bossPurified: false,
    patience: 1,
    tipBonus: 0,
    chilled: false,
    ignoredPenalty: false,
    tubPayMult: 1.0,
    fakeCoinActive: false,
    fakeCoinVariant: 0,
    fakeCoinCaught: false,
    fakeLeafTellCd: 0.9,
    checkoutTimer: diff.checkoutWaitSec,
    checkoutMaxWait: diff.checkoutWaitSec,
    walkPhase: Math.random() * 6.28,
    slipTimer: 0,
    speed: def.boss ? 1.55 : def.vip ? 2.25 : 2.0 + Math.random() * 0.3,
  };

  world.interactables.push({ mesh: visual.hitProxy, type: 'guest', id: guest.id, data: guest });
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
  const freeTubs = world.tubs.filter((t) => !t.occupant && !t.dirty && !t.muddyBoss);
  if (freeTubs.length === 0) return null;
  if (guest.def.strictCold) return freeTubs.find((t) => t.isCold) || null;
  if (guest.def.boss || guest.def.vip) {
    return freeTubs.find((t) => t.isLuxury) || freeTubs.find((t) => !t.isCold) || freeTubs[0];
  }
  if (guest.def.prefersCold) return freeTubs.find((t) => t.isCold) || freeTubs[0];
  return freeTubs.find((t) => !t.isCold) || freeTubs[0];
}

// --- 2F Yokai Izakaya Helpers (Table Selection, Dish Cravings, Smart 2F Pathing, Serving) ---
function findAvailableDiningTable(guest) {
  if (state.shopStage < 2) return null;
  const free = world.diningTables.filter((t) => t.unlocked && !t.occupant && !t.dirty);
  if (free.length === 0) return null;
  if (guest.def.vip) return free.find((t) => t.isVip) || free[0];
  return free[Math.floor(Math.random() * free.length)];
}

function pickWantedDish(kind) {
  if (kind === 'kappa') return Math.random() < 0.55 ? 'sushi' : 'oden';
  if (kind === 'tanuki') return Math.random() < 0.5 ? 'ramen' : 'eel';
  if (kind === 'inari') return Math.random() < 0.55 ? 'eel' : 'sake';
  if (kind === 'yukionna') return Math.random() < 0.55 ? 'sake' : 'oden';
  if (kind === 'lantern') return Math.random() < 0.55 ? 'fish' : 'ramen';
  return DISH_IDS[Math.floor(Math.random() * DISH_IDS.length)];
}

function sendGuestToSecondFloor(guest, table) {
  table.occupant = guest;
  guest.targetTable = table;
  guest.wantedDish = pickWantedDish(guest.kind);
  guest.diningMaxWait = Math.max(15, 29 - (state.night - 1) * 1.4);
  guest.diningWaitTimer = guest.diningMaxWait;
  guest.eatTimer = 6.5;
  guest.state = 'toStairsUp';
  updateBubbleSprite(guest.bubble, { icon: '🍜', label: '上二楼吃宵夜!', progress: 1, border: '#ffbe4d', barColor: '#ffbe4d' });
}

function serveDishToGuest(guest, dishId, quality = 'normal', byChef = false) {
  if (!guest || guest.state !== 'diningWait' || !guest.targetTable) return false;
  if (guest.wantedDish !== dishId) return false;
  guest.servedDishQuality = quality;
  guest.state = 'eating';
  guest.eatTimer = 7.0;
  world.setTableDishVisual(guest.targetTable, dishId);
  world.spawnScrubBubbles(guest.targetTable.x, world.FLOOR2_Y + 1.05, guest.targetTable.z, quality === 'perfect' ? 0xffe066 : 0xffb36b, 12);
  sound.coin(quality === 'perfect');
  if (!byChef) bumpCombo(1);
  const dishDef = SUPPLY_CATALOG[dishId];
  showBanner(
    byChef
      ? `👨‍🍳 河童大厨给二楼「${guest.def.name}」端上了「${quality === 'perfect' ? '极品·' : ''}${dishDef.name}」！`
      : `🍽️ 给「${guest.def.name}」端上「${quality === 'perfect' ? '极品·' : ''}${dishDef.name}」！香味四溢！`,
    2.4
  );
  return true;
}

// Walk directly across the wide-open 2F Banquet Hall (only steering cleanly around the South Stairwell opening!)
function moveToward2F(obj, targetVec, speed, dt) {
  let waypoint = targetVec;
  const curX = obj.position.x;
  const curZ = obj.position.z;
  const crossingStairwell =
    (curZ > 5.3 && targetVec.z > 5.3 && ((curX < -3.3 && targetVec.x > 3.2) || (curX > 3.2 && targetVec.x < -3.3))) ||
    (targetVec.z > 5.7 && targetVec.x < -3.5 && curX > -3.2 && curZ > 4.6);
  if (crossingStairwell) {
    waypoint = new THREE.Vector3(-4.4, world.FLOOR2_Y, 4.9);
  }
  const dx = waypoint.x - curX;
  const dz = waypoint.z - curZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.16) {
    if (waypoint === targetVec) return true;
    return false;
  }
  const step = Math.min(dist, speed * dt);
  obj.position.x += (dx / dist) * step;
  obj.position.z += (dz / dist) * step;
  obj.position.y = world.FLOOR2_Y;
  const desiredYaw = Math.atan2(dx, dz);
  let diff = desiredYaw - obj.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  obj.rotation.y += diff * Math.min(1, dt * 8);
  return false;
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

  sound.bossPurify();
  world.spawnScrubBubbles(tub.x, 1.3, tub.z, 0xffe066, 28);
  // Spectacular physical 3D gold coins & ingots erupting straight out of the River God's body onto the floor!
  world.spawnGodGoldRain(guest.root, { totalCoins: 76, duration: 2.1, spread: 4.1 });
  queueGoldRainChimes(7, 2.0);
  state.purifiedBossCount++;
  bumpCombo(2);
  const reward = addCoins(Math.round(guest.def.basePay * guest.tubPayMult) + guest.tipBonus, null);
  recordGuestServed('rivergod');
  showBanner(`✨ 淤泥褪去！金光河神浑身撒下漫天金币雨 +${reward} 妖币！！`, 5.4);
  guest.soakTimer = 0;
  guest.soakDuration = 5.8;
}

function completeGuestCheckout(guest, actionMode = 'accept') {
  if (guest.state !== 'checkout') return;
  const byWorker = actionMode === 'worker' || actionMode === true;
  const isExpose = actionMode === 'expose';

  let base = Math.round(guest.def.basePay * guest.tubPayMult);
  if (guest.chilled) base = Math.round(base * 0.7);
  if (guest.ignoredPenalty) base = Math.round(base * 0.8);
  let pay = base + guest.tipBonus;
  // Extra placed waving Maneki-Neko statues give lucky red-envelope bonus chance!
  if (countPlacedType('miniNeko') > 0 && Math.random() < 0.35) {
    pay += 6 * Math.min(3, countPlacedType('miniNeko'));
  }

  // Case 1: Guest handed FAKE Tanuki leaf coin!
  if (guest.fakeCoinActive) {
    if (isExpose || byWorker) {
      guest.fakeCoinCaught = true;
      guest.fakeCoinActive = false;
      let penalty = state.activePolicy?.fakeCatchBonus || 16;
      if (state.souvenirs.has('tanuki')) penalty += 6;
      pay += penalty;
      state.caughtTanukiCount++;
      bumpCombo(1);
      sound.catchFake();
      world.spawnLeafBurst(guest.root.position.x, guest.root.position.y, guest.root.position.z, 8);
      const earned = addCoins(pay, guest.root.position);
      showBanner(
        byWorker
          ? `🦊 狐狸账房火眼金睛拆穿狸猫树叶假钱！赔付 +${earned} 妖币！`
          : `💥 拍案拆穿！你一眼识破狸猫的树叶假钱，它吓得乖乖赔了 +${earned} 妖币！`,
        3.5
      );
      state.nightGuestsServed++;
      recordGuestServed(guest.kind);
      guest.state = 'exiting';
      updateBubbleSprite(guest.bubble, { icon: '💦', label: '被看穿啦!', progress: 1, border: '#ff8f52', barColor: '#ff8f52' });
      return;
    }
    // Player clicked Accept on a FAKE leaf coin — Fooled!
    guest.fakeCoinActive = false;
    bumpCombo(0);
    sound.teaMiss();
    world.spawnLeafBurst(guest.root.position.x, guest.root.position.y, guest.root.position.z, 12);
    showBanner(`🍃 哎呀看走眼了！狸猫递的妖币“啪”地变回树叶，这单 0 收入还断连击！`, 3.6);
    state.nightGuestsServed++;
    guest.state = 'exiting';
    updateBubbleSprite(guest.bubble, { icon: '🍃', label: '嘿嘿骗过啦', progress: 1, border: '#82d656', barColor: '#82d656' });
    return;
  }

  // Case 2: Guest handed a REAL coin, but player falsely accused them!
  if (isExpose) {
    bumpCombo(0);
    sound.teaMiss();
    const halfPay = Math.max(4, Math.round(base * 0.5));
    const earned = addCoins(halfPay, guest.root.position);
    showBanner(`💢 冤枉好客人啦！「${guest.def.name}」付的是真妖币，气鼓鼓只给了半价 +${earned} 妖币！`, 3.5);
    state.nightGuestsServed++;
    recordGuestServed(guest.kind);
    guest.state = 'exiting';
    updateBubbleSprite(guest.bubble, { icon: '💢', label: '冤枉人!', progress: 1, border: '#ff6357', barColor: '#ff6357' });
    return;
  }

  // Case 3: Honest real coin accepted cleanly!
  if (!guest.chilled && !guest.ignoredPenalty) bumpCombo(1);
  const isFoxGod = guest.def.vip && !guest.def.boss;
  const earned = addCoins(pay, isFoxGod ? null : guest.root.position);
  if (isFoxGod) {
    state.servedInariCount++;
    state.blessingTimer = 20;
    sound.bellStart();
    // Nine-Tailed Inari Fox God showers physical 3D gold coins straight from its body!
    world.spawnGodGoldRain(guest.root, { totalCoins: 46, duration: 1.5, spread: 3.3 });
    queueGoldRainChimes(5, 1.5);
    showBanner(`🦊 稻荷狐神心满意足！撒下满地金币 +${earned} 妖币 + 20秒妖币+35%祝福！`, 4.6);
  } else if (!byWorker) {
    showBanner(`🪙 收下真妖币！招待「${guest.def.name}」进账 +${earned} 妖币`, 2.0);
  }
  state.nightGuestsServed++;
  recordGuestServed(guest.kind);
  // Happy guests may climb upstairs to the 2nd Floor Yokai Izakaya for late-night dinner!
  const freeTable = !guest.def.boss ? findAvailableDiningTable(guest) : null;
  const hungryChance = guest.kind === 'tanuki' || guest.def.vip ? 0.85 : 0.58;
  if (freeTable && !guest.chilled && Math.random() < hungryChance) {
    sendGuestToSecondFloor(guest, freeTable);
    showBanner(`🍜 「${guest.def.name}」泡完肚子饿啦，正沿红木楼梯上二楼「百鬼食堂」点菜！`, 3.0);
  } else {
    guest.state = 'exiting';
    updateBubbleSprite(guest.bubble, { icon: '😊', label: '好舒坦！', progress: 1, border: '#63e688', barColor: '#63e688' });
  }
}

function updateGuests(dt, elapsed) {
  const benchCount = countPlacedType('bench');
  const diff = getNightDifficulty();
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
      updateBubbleSprite(g.bubble, { icon: g.def.boss ? '🌊' : '♨️', label: g.def.name, progress: g.patience, border: g.def.boss ? '#c978ff' : '#ffbe55' });
      if (arrived) {
        if (state.activePolicy?.rainPuddleChance && world.puddles.length < 4 && Math.random() < state.activePolicy.rainPuddleChance * dt * 2) {
          world.spawnPuddle((Math.random() - 0.5) * 2.4, -7.2);
        }
        const freeTable = !g.def.boss ? findAvailableDiningTable(g) : null;
        const foodieRate = state.workerLevels.waiter >= 3 ? 0.42 : 0.24;
        if (freeTable && !g.def.boss && Math.random() < foodieRate) {
          sendGuestToSecondFloor(g, freeTable);
          showBanner(`🍜 干饭妖怪「${g.def.name}」专程上二楼吃宵夜啦！`, 2.6);
          continue;
        }
        const tub = findAvailableTub(g);
        if (tub) {
          tub.occupant = g;
          g.targetTub = tub;
          g.state = 'toTub';
        } else {
          let drain = (state.souvenirs.has('yukionna') ? 0.024 : 0.044) * diff.patienceDrainMult;
          if (benchCount > 0) drain *= Math.max(0.35, 1 - benchCount * 0.24);
          g.patience = Math.max(0, g.patience - dt * drain);
          updateBubbleSprite(g.bubble, {
            icon: g.patience < 0.3 ? '😤' : '⏳',
            label: g.def.strictCold ? '等冷泉池' : '等空汤池',
            progress: g.patience,
            border: g.patience < 0.3 ? '#ff594d' : '#ff944d',
            barColor: g.patience < 0.3 ? '#ff594d' : '#ff944d',
          });
          if (g.patience <= 0 && !g.def.boss) {
            bumpCombo(0);
            sound.teaMiss();
            g.state = 'exiting';
            updateBubbleSprite(g.bubble, { icon: '💢', label: '等太久走啦!', progress: 1, border: '#ff594d', barColor: '#ff594d' });
            showBanner(`💢 「${g.def.name}」等空汤池等急了甩手走啦！（多摆长椅或加汤池能留客）`, 3.0);
          }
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
        g.tubPayMult = g.targetTub.isLuxury ? 1.4 : g.targetTub.isHerb ? 1.2 : 1.0;
        g.root.position.copy(g.targetTub.soakPoint);
        g.root.rotation.y = Math.atan2(player.pos.x - g.root.position.x, player.pos.z - g.root.position.z);
        g.body.position.y = 0;
        g.body.rotation.z = 0;
        if (g.extras.headTowel) g.extras.headTowel.visible = true;
        if (g.def.boss) {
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
        g.body.position.y = Math.sin(elapsed * 2.2) * 0.05;
        if (!g.bossElixirApplied) {
          updateBubbleSprite(g.bubble, { icon: '✨', label: '需秘制神明汤', progress: 1, border: '#c77dff', barColor: '#c77dff' });
        } else if (!g.bossPurified) {
          const pct = Math.round(g.bossScrubProgress * 100);
          updateBubbleSprite(g.bubble, { icon: '🧽', label: `晃动狂刷 ${pct}%`, progress: g.bossScrubProgress, border: '#ffe066', barColor: '#ffe066' });
        } else {
          g.soakTimer += dt;
          // Joyful golden bobbing while gold coins rain from the purified River God's body!
          g.body.position.y = Math.abs(Math.sin(elapsed * 6.8)) * 0.16;
          updateBubbleSprite(g.bubble, { icon: '✨', label: '豪撒金币雨!', progress: 1 - g.soakTimer / g.soakDuration, border: '#ffe066', barColor: '#ffe066' });
          if (g.soakTimer >= g.soakDuration) {
            const tub = g.targetTub;
            g.body.position.y = 0;
            g.root.position.copy(tub.entryPoint);
            tub.occupant = null;
            g.targetTub = null;
            state.nightGuestsServed++;
            g.state = 'exiting';
          }
        }
        continue;
      }

      const coldRoom = !g.targetTub.isCold && state.boilerTemp < 35;
      if (coldRoom) {
        g.chilled = true;
        bumpCombo(0);
        g.body.position.x = Math.sin(elapsed * 42) * 0.04;
        g.patience = Math.max(0.1, g.patience - dt * (g.def.coldSensitive ? 0.125 : 0.065) * diff.patienceDrainMult);
        updateBubbleSprite(g.bubble, { icon: '🥶', label: '水凉啦!', progress: g.patience, border: '#66c2ff', barColor: '#66c2ff' });
      } else {
        g.body.position.x = 0;
        g.body.position.y = Math.sin(elapsed * 2.4 + g.walkPhase) * 0.04;
        const waitingForService = !g.herbSatisfied || (g.snackRequested && !g.snackSatisfied);
        g.soakTimer += dt * (waitingForService ? 0.96 * Math.min(1.55, 0.92 + diff.patienceDrainMult * 0.22) : 1.32);

        if (!g.herbSatisfied) {
          const herbIcon = g.wantedHerb === 'yuzu' ? '🍋' : g.wantedHerb === 'mugwort' ? '🌿' : g.wantedHerb === 'elixir' ? '🟣' : '🌸';
          updateBubbleSprite(g.bubble, { icon: herbIcon, label: `要${HERB_STYLES[g.wantedHerb].name}`, progress: Math.max(0.2, 1 - g.soakTimer / g.soakDuration), border: '#ffd052', barColor: '#ffd052' });
        } else if (g.wantedSnack && !g.snackSatisfied && g.soakTimer > g.soakDuration * 0.34) {
          g.snackRequested = true;
          const snackIcon = g.wantedSnack === 'milk' ? '🥛' : g.wantedSnack === 'dango' ? '🍡' : g.wantedSnack === 'matcha' ? '🍵' : '🧺';
          updateBubbleSprite(g.bubble, { icon: snackIcon, label: `要${ITEM_LABELS[g.wantedSnack]}`, progress: Math.max(0.15, 1 - (g.soakTimer - g.soakDuration * 0.34) / (g.soakDuration * 0.66)), border: '#ff96c5', barColor: '#ff96c5' });
        } else {
          updateBubbleSprite(g.bubble, { icon: '♨️', label: '泡澡中', progress: Math.min(1, g.soakTimer / g.soakDuration), border: '#63e688', barColor: '#63e688' });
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
        if (!g.herbSatisfied && (!g.wantedSnack || !g.snackSatisfied)) {
          g.ignoredPenalty = true;
        }
        g.snackRequested = false;
        g.state = 'toCheckout';
        updateBubbleSprite(g.bubble, { icon: '💰', label: '去结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
      }
    } else if (g.state === 'toCheckout') {
      const checkoutPos = world.receptionPoint.clone().add(new THREE.Vector3((i % 2) * 0.55 - 0.25, 0, 0.5));
      const arrived = moveToward(g.root, checkoutPos, g.speed, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, { icon: '💰', label: '去结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
      if (arrived) {
        g.state = 'checkout';
        g.body.position.y = 0;
        g.body.rotation.z = 0;
        g.checkoutMaxWait = diff.checkoutWaitSec;
        g.checkoutTimer = g.checkoutMaxWait;
        // NO SPOILERS! Tanuki may slip a fake leaf coin — player must inspect the coin visually!
        const fakeRate = state.activePolicy?.id === 'tanuki_prank' ? Math.max(g.def.fakeCoinChance, 0.72) : Math.max(g.def.fakeCoinChance, g.kind === 'tanuki' ? 0.55 : 0);
        if (fakeRate > 0 && Math.random() < fakeRate) {
          g.fakeCoinActive = true;
          g.fakeCoinVariant = Math.floor(Math.random() * 3);
          g.fakeLeafTellCd = 1.0;
        }
      }
    } else if (g.state === 'checkout') {
      g.checkoutTimer -= dt;
      const pct = Math.max(0, g.checkoutTimer / Math.max(1, g.checkoutMaxWait));
      // Subtle 3D nervous tell on fake-paying Tanuki (slight guilty wiggle + occasional tiny drifting leaf!)
      if (g.fakeCoinActive) {
        g.body.rotation.y = Math.sin(elapsed * 8.5 + g.walkPhase) * 0.13;
        g.fakeLeafTellCd -= dt;
        if (g.fakeLeafTellCd <= 0) {
          g.fakeLeafTellCd = 1.35 + Math.random() * 0.75;
          world.spawnLeafBurst(g.root.position.x, g.root.position.y + 0.1, g.root.position.z, 1);
        }
      } else {
        g.body.rotation.y = 0;
      }
      // Always neutral checkout bubble — zero spoilers!
      updateBubbleSprite(g.bubble, {
        icon: pct < 0.28 ? '⏰' : '🪙',
        label: pct < 0.28 ? '快结账!' : '等结账',
        progress: pct,
        border: pct < 0.28 ? '#ff644d' : '#ffd64d',
        barColor: pct < 0.28 ? '#ff644d' : '#ffd64d',
      });
      if (g.checkoutTimer <= 0) {
        const wasFake = g.fakeCoinActive;
        g.fakeCoinActive = false;
        g.body.rotation.y = 0;
        bumpCombo(0);
        sound.teaMiss();
        state.nightGuestsServed++;
        g.state = 'exiting';
        if (wasFake) {
          showBanner('😅 狸猫趁你忙不过来，偷偷溜走逃单啦！', 2.6);
          updateBubbleSprite(g.bubble, { icon: '🍃', label: '溜之大吉', progress: 1, border: '#9be06c', barColor: '#9be06c' });
        } else {
          showBanner(`💢 「${g.def.name}」在收银台等太久气走了，逃单 + 断连击！`, 2.8);
          updateBubbleSprite(g.bubble, { icon: '💢', label: '等太久逃单!', progress: 1, border: '#ff594d', barColor: '#ff594d' });
        }
      }
    } else if (g.state === 'toStairsUp') {
      const arrived = moveToward(g.root, world.stairBottomPoint, g.speed * 1.05, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      if (arrived) {
        g.state = 'climbingUp';
      }
    } else if (g.state === 'climbingUp') {
      const target = world.stairTopPoint;
      const dx = target.x - g.root.position.x;
      const dz = target.z - g.root.position.z;
      const dist = Math.hypot(dx, dz);
      const step = Math.min(dist, g.speed * 0.92 * dt);
      if (dist > 0.01) {
        g.root.position.x += (dx / dist) * step;
        g.root.position.z += (dz / dist) * step;
        g.root.rotation.y = Math.atan2(dx, dz);
      }
      g.root.position.y = world.getWalkableFloorY(g.root.position.x, g.root.position.z, g.root.position.y);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.12;
      if (dist < 0.2) {
        g.root.position.y = world.FLOOR2_Y;
        g.state = 'toTable';
      }
    } else if (g.state === 'toTable') {
      if (!g.targetTable) {
        g.state = 'toStairsDown';
        continue;
      }
      const arrived = moveToward2F(g.root, g.targetTable.approachPoint, g.speed * 1.05, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.12;
      if (arrived) {
        g.state = 'diningWait';
        g.root.position.copy(g.targetTable.seatPoint);
        g.root.rotation.y = Math.atan2(g.targetTable.x - g.root.position.x, g.targetTable.z - g.root.position.z);
        g.body.position.set(0, 0, 0);
        g.body.rotation.z = 0;
      }
    } else if (g.state === 'diningWait') {
      const waiterCalm = state.workerLevels.waiter >= 2 ? 0.7 : 1.0;
      const diningDrainRate = (0.95 + Math.max(0, diff.patienceDrainMult - 1) * 0.65) * waiterCalm;
      g.diningWaitTimer -= dt * diningDrainRate;
      const pct = Math.max(0, g.diningWaitTimer / Math.max(1, g.diningMaxWait));
      const dishDef = SUPPLY_CATALOG[g.wantedDish] || SUPPLY_CATALOG.ramen;
      g.body.position.y = Math.sin(elapsed * 2.8 + g.walkPhase) * 0.03;
      updateBubbleSprite(g.bubble, {
        icon: dishDef.icon || '🍜',
        label: `要${dishDef.name}`,
        progress: pct,
        border: pct < 0.28 ? '#ff5e4d' : '#ffba52',
        barColor: pct < 0.28 ? '#ff5e4d' : '#ffba52',
      });
      if (g.diningWaitTimer <= 0) {
        bumpCombo(0);
        sound.teaMiss();
        if (g.targetTable) {
          g.root.position.copy(g.targetTable.approachPoint);
          g.targetTable.occupant = null;
          g.targetTable = null;
        }
        g.state = 'toStairsDown';
        updateBubbleSprite(g.bubble, { icon: '💢', label: '饿跑啦!', progress: 1, border: '#ff594d', barColor: '#ff594d' });
        showBanner(`💢 二楼「${g.def.name}」等菜太久饿走啦！（可雇河童大厨帮掌勺）`, 2.8);
      }
    } else if (g.state === 'eating') {
      g.eatTimer -= dt;
      g.body.position.y = Math.abs(Math.sin(elapsed * 7.5 + g.walkPhase)) * 0.07;
      updateBubbleSprite(g.bubble, {
        icon: '😋',
        label: '大快朵颐!',
        progress: Math.max(0, 1 - g.eatTimer / 7.0),
        border: '#63e688',
        barColor: '#63e688',
      });
      if (g.eatTimer <= 0) {
        const tbl = g.targetTable;
        const dishDef = SUPPLY_CATALOG[g.wantedDish] || SUPPLY_CATALOG.ramen;
        let mealPay = dishDef.price || 24;
        if (g.servedDishQuality === 'perfect') mealPay = Math.round(mealPay * 1.5);
        if (tbl?.isVip) mealPay = Math.round(mealPay * 1.35);
        if (state.workerLevels.chef >= 2) mealPay = Math.round(mealPay * 1.15);

        const isFoxGod = g.def.vip && !g.def.boss;
        const earned = addCoins(mealPay, isFoxGod ? null : g.root.position);
        if (isFoxGod) {
          world.spawnGodGoldRain(g.root, { totalCoins: 46, duration: 1.5, spread: 3.0 });
          queueGoldRainChimes(5, 1.5);
          showBanner(`🦊 稻荷狐神吃得龙颜大悦！二楼豪撒金币雨 +${earned} 妖币！！`, 4.4);
        } else {
          showBanner(`🍜 二楼「${g.def.name}」酒足饭饱结清餐费 +${earned} 妖币！`, 2.4);
        }
        if (tbl) {
          tbl.occupant = null;
          tbl.dirty = true;
          world.setTableDishVisual(tbl, 'dirty');
          g.root.position.copy(tbl.approachPoint);
          g.targetTable = null;
        }
        g.body.position.y = 0;
        g.state = 'toStairsDown';
        updateBubbleSprite(g.bubble, { icon: '😊', label: '真香下楼啦', progress: 1, border: '#63e688', barColor: '#63e688' });
      }
    } else if (g.state === 'toStairsDown') {
      const arrived = moveToward2F(g.root, world.stairTopPoint, g.speed * 1.1, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.12;
      if (arrived) g.state = 'climbingDown';
    } else if (g.state === 'climbingDown') {
      const target = world.stairBottomPoint;
      const dx = target.x - g.root.position.x;
      const dz = target.z - g.root.position.z;
      const dist = Math.hypot(dx, dz);
      const step = Math.min(dist, g.speed * 1.05 * dt);
      if (dist > 0.01) {
        g.root.position.x += (dx / dist) * step;
        g.root.position.z += (dz / dist) * step;
        g.root.rotation.y = Math.atan2(dx, dz);
      }
      g.root.position.y = world.getWalkableFloorY(g.root.position.x, g.root.position.z, g.root.position.y);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.12;
      if (dist < 0.2) {
        g.root.position.y = 0;
        g.state = 'exiting';
      }
    } else if (g.state === 'exiting') {
      const wp = g.root.position.z > -10.8 ? new THREE.Vector3(0, 0, -11.4) : new THREE.Vector3(0, 0, -24.4);
      const arrived = moveToward(g.root, wp, g.speed * 1.15, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      if (arrived && g.root.position.z < -23.5) removeGuest(g);
    }
  }
}

// --- Multi-Level Workers ---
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
  if (role === 'frog') visual.root.position.set(-2.6, 0, 0.6);
  else if (role === 'foxClerk') {
    visual.root.position.copy(world.foxClerkPos);
    visual.root.rotation.y = 0;
  } else if (role === 'chef') {
    visual.root.position.copy(world.kitchenChefPos);
    visual.root.rotation.y = Math.PI / 2;
  } else if (role === 'waiter') {
    visual.root.position.copy(world.waiterIdlePos);
    visual.root.rotation.y = -Math.PI / 2;
  }
  scene.add(visual.root);
  world.spawnScrubBubbles(visual.root.position.x, visual.root.position.y + 0.8, visual.root.position.z, 0xffe485, 14);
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
      const dirtyTub = world.tubs.find((t) => t.dirty && !t.occupant);
      const puddle = world.puddles.find((p) => !p.cleaned);
      const scrubRate = 0.55 + (lv - 1) * 0.28;

      if (bossGuest && bossGuest.targetTub) {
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
            if (lv >= 3) addCoins(5, dirtyTub.soakPoint);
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
        completeGuestCheckout(waitingGuest, 'worker');
      }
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
    } else if (w.role === 'chef') {
      const lv = state.workerLevels.chef || 1;
      const hungry = guests.find((g) => g.state === 'diningWait' && g.targetTable);
      const dirtyTbl = lv >= 3 ? world.diningTables.find((t) => t.unlocked && t.dirty && !t.occupant) : null;
      if (hungry && w.workCooldown <= 0) {
        // Cook smoothly at 2F open kitchen then serve directly to hungry upstairs guest!
        const atKitchen = moveToward2F(w.root, world.kitchenChefPos, 2.6 + lv * 0.35, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.4)) * 0.14;
        if (atKitchen) {
          w.root.rotation.y = Math.PI / 2;
          if (w.extras.rightArm) w.extras.rightArm.rotation.x = Math.sin(elapsed * 18) * 0.5;
          w.cookProgress = (w.cookProgress || 0) + dt * (0.18 + lv * 0.08);
          if (Math.random() < dt * 5) world.spawnScrubBubbles(7.2, world.FLOOR2_Y + 1.25, -0.1, 0xffe49c, 1);
          if (w.cookProgress >= 1) {
            w.cookProgress = 0;
            const quality = lv >= 3 && Math.random() < 0.5 ? 'perfect' : 'normal';
            serveDishToGuest(hungry, hungry.wantedDish, quality, true);
            w.workCooldown = Math.max(2.0, 5.2 - lv * 1.1);
          }
        }
      } else if (dirtyTbl) {
        const arrived = moveToward2F(w.root, dirtyTbl.approachPoint, 2.7, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.4)) * 0.14;
        if (arrived) {
          dirtyTbl.dirty = false;
          world.setTableDishVisual(dirtyTbl, null);
          world.spawnScrubBubbles(dirtyTbl.x, world.FLOOR2_Y + 0.95, dirtyTbl.z, 0x9ef7ff, 10);
          sound.cleanSparkle();
        }
      } else {
        moveToward2F(w.root, world.kitchenChefPos, 1.8, dt);
        w.body.position.y = Math.sin(elapsed * 2.4) * 0.04;
        if (w.extras.rightArm) w.extras.rightArm.rotation.x = 0;
      }
    } else if (w.role === 'waiter') {
      const lv = state.workerLevels.waiter || 1;
      const dirtyTbl = world.diningTables.find((t) => t.unlocked && t.dirty && !t.occupant);
      if (dirtyTbl) {
        const arrived = moveToward2F(w.root, dirtyTbl.approachPoint, 2.7 + lv * 0.45, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.8)) * 0.16;
        if (arrived) {
          dirtyTbl.dirty = false;
          world.setTableDishVisual(dirtyTbl, null);
          world.spawnScrubBubbles(dirtyTbl.x, world.FLOOR2_Y + 0.95, dirtyTbl.z, 0x9ef7ff, 12);
          sound.cleanSparkle();
          if (lv >= 2) addCoins(6, dirtyTbl.approachPoint);
          w.workCooldown = 1.0;
        }
      } else {
        moveToward2F(w.root, world.waiterIdlePos, 1.9, dt);
        w.body.position.y = Math.sin(elapsed * 3.0) * 0.05;
      }
    }
  }
}

// --- 2F Live Charcoal Grill Simulation (Sizzle -> Flip & Brush Glaze -> Golden Perfect -> Burnt!) ---
function updateGrills(dt) {
  let anyNeedFlip = false;
  let anyPerfect = false;
  let anyBurnt = false;
  const hasChefGuard = (state.workerLevels.chef || 0) >= 1;

  for (const dishId of ['eel', 'fish']) {
    const gr = state.grills[dishId];
    if (!gr || !gr.active) continue;
    // Kappa Master Chef watches the grill: auto-flips halfway & holds golden perfect without burning!
    const maxProg = hasChefGuard ? 0.85 : 1.18;
    gr.progress = Math.min(maxProg, gr.progress + dt * 0.11);

    if (hasChefGuard && !gr.flipped && gr.progress >= 0.44) {
      gr.flipped = true;
      gr.phase = 'flipped';
      world.setGrillVisual(dishId, 'flipped');
    }

    let nextPhase = gr.flipped ? 'flipped' : 'cooking';
    if (gr.progress >= 0.98) nextPhase = 'burnt';
    else if (gr.flipped && gr.progress >= 0.68) nextPhase = 'perfect';
    else if (!gr.flipped && gr.progress >= 0.34) nextPhase = 'needFlip';

    if (nextPhase !== gr.phase) {
      gr.phase = nextPhase;
      world.setGrillVisual(dishId, nextPhase);
      const dishName = SUPPLY_CATALOG[dishId].name;
      if (nextPhase === 'needFlip') {
        sound.sizzle();
        showBanner(`🥢 二楼「${dishName}」一面烤香啦！快回去翻面刷秘制酱汁！`, 3.0);
      } else if (nextPhase === 'perfect') {
        sound.teaPerfect(1);
        showBanner(`🔥 二楼炭火烤炉「${dishName}」两面金黄焦香！快起锅出极品！`, 3.2);
      } else if (nextPhase === 'burnt') {
        sound.teaMiss();
        showBanner(`💨 哎呀！二楼烤炉上的「${dishName}」烤焦冒黑烟啦，快回去铲掉！`, 3.0);
      }
    }
    if (gr.phase === 'needFlip') anyNeedFlip = true;
    if (gr.phase === 'perfect') anyPerfect = true;
    if (gr.phase === 'burnt') anyBurnt = true;

    // Live floating 3D badge right over the charcoal grate!
    if (gr.phase === 'burnt') {
      world.setCookBadge(dishId, { visible: true, text: '💨 烤焦啦·点我铲掉', progress: 1, border: '#ff594d', barColor: '#ff594d', pulse: true });
    } else if (gr.phase === 'perfect') {
      world.setCookBadge(dishId, { visible: true, text: '✨ 金黄极品·快起锅！', progress: Math.max(0.12, 1 - (gr.progress - 0.68) / 0.3), border: '#ffe066', barColor: '#ffe066', pulse: true });
    } else if (gr.phase === 'needFlip') {
      world.setCookBadge(dishId, { visible: true, text: '🥢 点我翻面刷酱！', progress: Math.min(1, gr.progress / 0.68), border: '#ff9c33', barColor: '#ff9c33', pulse: true });
    } else if (gr.flipped) {
      world.setCookBadge(dishId, { visible: true, text: '🔥 刷酱烤背面…', progress: Math.max(0.1, (gr.progress - 0.34) / 0.34), border: '#ffbe4d', barColor: '#ffbe4d' });
    } else {
      world.setCookBadge(dishId, { visible: true, text: '🔥 烤第一面…', progress: Math.max(0.08, gr.progress / 0.34), border: '#ff8a42', barColor: '#ff8a42' });
    }
  }

  if (anyBurnt) {
    elGrillPill.textContent = '💨 二楼烤炉烤焦啦！快清理';
    elGrillPill.classList.remove('hidden');
  } else if (anyPerfect) {
    elGrillPill.textContent = '🔥 二楼烤炉金黄焦香可起锅！';
    elGrillPill.classList.remove('hidden');
  } else if (anyNeedFlip) {
    elGrillPill.textContent = '🥢 二楼烤炉待翻面刷酱！';
    elGrillPill.classList.remove('hidden');
  } else {
    elGrillPill.classList.add('hidden');
  }
}

// --- 2F Boiling / Stir-Fry Pot Interactive Wok-Toss Helper ---
function performPotStir(dishId, worldPos) {
  const pot = state.pots[dishId];
  if (!pot || !pot.active) return false;
  const def = SUPPLY_CATALOG[dishId];
  pot.stirs++;
  world.setPotVisual(dishId, true, pot.stirs, true);
  fpHand.triggerSwing('ladle');
  if (worldPos) {
    world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.24, worldPos.z, pot.stirs % 2 ? 0xffcf54 : 0xfff0c2, 9);
  }
  sound.wok();

  if (pot.stirs >= 4) {
    const fastWok = performance.now() - pot.startTime <= 5500;
    pot.active = false;
    pot.stirs = 0;
    world.setPotVisual(dishId, false, 0, false);
    if (state.heldItem && SUPPLY_CATALOG[state.heldItem]) {
      const oldId = state.heldItem;
      state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
      syncStationStock(oldId);
    }
    setHeldItem(dishId, fastWok ? 'perfect' : 'normal');
    saveProgress();
    if (fastWok) {
      bumpCombo(1);
      sound.teaPerfect(state.combo);
      showBanner(`🔥 猛火颠勺出锅气！盛出「极品·${def.name}」（餐费暴击 +50%）！`, 2.6);
    } else {
      sound.pickup();
      showBanner(`🍜 盛出热腾腾「${def.name}」（手快连晃翻炒可出极品锅气哦）`, 2.1);
    }
  }
  return true;
}

// --- Raycast Targeting, Brewing & Wiggle-Scrub ---
function getAimedCheckoutGuest(hit) {
  if (!hit || (hit.type !== 'guest' && hit.type !== 'tub')) return null;
  const guest = hit.type === 'guest' ? hit.data : hit.data?.occupant;
  return guest && guest.state === 'checkout' ? guest : null;
}

function hideInspectCard() {
  elInspectCard.classList.add('hidden');
  elTouchExposeBtn.classList.add('hidden');
  lastInspectedGuestId = null;
}

function describeTarget(hit) {
  if (!hit) return null;
  if (hit.type === 'stairGate') {
    return '🚧 二楼「百鬼食堂」待解锁 · 左键/E 打开店铺扩建（需 880 妖币 + 25 雅致度）';
  }
  if (hit.type === 'cook') {
    const { dishId, kind, label } = hit.data;
    const def = SUPPLY_CATALOG[dishId];
    const stock = state.stock[dishId] ?? 0;

    if (kind === 'grill') {
      const gr = state.grills[dishId];
      if (gr?.active) {
        if (gr.phase === 'burnt') return `💨 「${def.name}」烤焦了！左键/E 铲掉黑炭清理烤网`;
        if (gr.phase === 'perfect') return `✨ 「${def.name}」两面金黄焦香！左键/E 立刻起锅得「极品」！`;
        if (!gr.flipped && gr.progress >= 0.25) {
          return `🥢 一面已烤香！左键/E 给「${def.name}」翻面并刷秘制酱汁！`;
        }
        if (gr.flipped) {
          const pct = Math.min(99, Math.round(((gr.progress - 0.34) / 0.34) * 100));
          return gr.progress >= 0.54
            ? `🔥 背面滋滋入味(${pct}%) · 可提前起锅或再烤1秒变金黄极品`
            : `🔥 已翻面刷酱，滋滋烤背面(${Math.max(10, pct)}%)…`;
        }
        const pct = Math.min(99, Math.round((gr.progress / 0.34) * 100));
        return `🔥 炭火滋滋烤第一面「${def.name}」(${pct}%) · 待会记得翻面刷酱`;
      }
      if (stock <= 0) return `📦 「${def.name}」食材缺货！左键/E 花 ${def.restockCost} 妖币补满（${def.max}份）`;
      return `🔥 左键/E 放上炭火烤「${def.name}」（需翻面刷酱 · 余 ${stock}/${def.max}）`;
    }

    if (kind === 'pot') {
      const pot = state.pots[dishId];
      if (pot?.active) {
        return `🍳 锅气正旺！左右晃动鼠标（或左键/E）翻炒颠勺「${def.name}」(${pot.stirs}/4 下！)`;
      }
      if (state.heldItem === dishId) return `↩️ 左键/E 把「${def.name}」放回台面（不浪费库存）`;
      if (stock <= 0) return `📦 「${def.name}」食材缺货！左键/E 花 ${def.restockCost} 妖币补满（${def.max}份）`;
      return `🍲 左键/E 食材下锅煮「${def.name}」（下锅后翻炒 4 下出锅气 · 余 ${stock}/${def.max}）`;
    }

    if (state.heldItem === dishId) return `↩️ 左键/E 把「${def.name}」放回台面（不浪费库存）`;
    if (stock <= 0) return `📦 「${def.name}」食材缺货！左键/E 花 ${def.restockCost} 妖币补满（${def.max}份）`;
    if (kind === 'board') {
      const hits = state.chopping.hits;
      if (hits >= 3) return `🍣 食材切齐啦！左键/E 第 4 下铺海苔紧卷出餐「${def.name}」！`;
      return hits > 0
        ? `🔪 哒哒切配黄瓜 (${hits}/3 刀 · 切完再卷海苔！)`
        : `🔪 ${label}（余 ${stock}/${def.max} · 快切3刀再卷！）`;
    }
    return `🍶 ${label}（松手金色区出极品 · 余 ${stock}/${def.max}）`;
  }
  if (hit.type === 'table') {
    const tbl = hit.data;
    if (tbl.dirty) return `🧽 左键/E（或晃动鼠标）收拾擦净「${tbl.name}」脏碗筷`;
    if (tbl.occupant && tbl.occupant.state === 'diningWait') {
      const g = tbl.occupant;
      const dishDef = SUPPLY_CATALOG[g.wantedDish];
      if (state.heldItem === g.wantedDish) {
        return `🍽️ 给「${g.def.name}」端上「${state.heldQuality === 'perfect' ? '极品·' : ''}${dishDef.name}」！`;
      }
      return `${dishDef.icon} ${g.def.name} 正在「${tbl.name}」等「${dishDef.name}」`;
    }
    if (tbl.occupant && tbl.occupant.state === 'eating') return `😋 ${tbl.occupant.def.name} 正在「${tbl.name}」大快朵颐`;
    return `🏮 ${tbl.name}${tbl.isVip ? '（豪华包厢 菜费+35%）' : '（二楼空座）'}`;
  }
  if (hit.type === 'pickup' || hit.type === 'brew') {
    const itemId = hit.data.itemId;
    const def = SUPPLY_CATALOG[itemId];
    const stock = state.stock[itemId] ?? 0;
    if (def && state.heldItem === itemId) {
      return `↩️ 左键/E 把「${def.name}」放回货架（不浪费库存）`;
    }
    if (def && stock <= 0) {
      return def.restockCost === 0
        ? `🧺 「${def.name}」用完啦！左键/E 免费重新叠满（${def.max} 条）`
        : `📦 「${def.name}」缺货！左键/E 花 ${def.restockCost} 妖币进货补满（${def.max} 份）`;
    }
    const stockTag = def ? ` · 余 ${stock}/${def.max}` : '';
    if (hit.type === 'brew') return `🎯 ${hit.label}（松手金色区出极品${stockTag}）`;
    return `✋ ${hit.label}${stockTag ? `（${stockTag.slice(3)}）` : ''}`;
  }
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
      if (!guest.bossPurified) return `🧽 左右晃动鼠标狂刷淤泥河神！（已洗净 ${Math.round(guest.bossScrubProgress * 100)}%）`;
      return `✨ 金光河神正在豪撒金币雨`;
    }
    if (guest && guest.state === 'checkout') {
      return `🪙 「${guest.def.name}」等待收银结账`;
    }
    if (guest && guest.state === 'toCheckout') return `🪙 ${guest.def.name} 泡完正走向收银台`;
    if (tub && tub.dirty) return `🧽 左右晃动鼠标（或点击）刷净「${tub.name}」(${Math.round(tub.scrubProgress * 100)}%)`;
    if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura', 'elixir'].includes(state.heldItem)) {
      return `💦 丢入「${state.heldQuality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」→ ${tub.name}`;
    }
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      return `🎁 给 ${guest.def.name} 递上「${state.heldQuality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」`;
    }
    if (guest && guest.state === 'diningWait') {
      const dishDef = SUPPLY_CATALOG[guest.wantedDish];
      if (state.heldItem === guest.wantedDish) {
        return `🍽️ 给「${guest.def.name}」端上「${state.heldQuality === 'perfect' ? '极品·' : ''}${dishDef.name}」！`;
      }
      return `${dishDef.icon} ${guest.def.name} 正在二楼点「${dishDef.name}」`;
    }
    if (guest && guest.state === 'eating') return `😋 ${guest.def.name} 正在二楼大快朵颐`;
    if (guest && (guest.state === 'toStairsUp' || guest.state === 'climbingUp' || guest.state === 'toTable')) {
      return `🍜 ${guest.def.name} 正兴冲冲去二楼吃宵夜`;
    }
    if (tub) return `♨️ ${tub.name}（${HERB_STYLES[tub.herb].name}）`;
    if (guest) return `🏮 ${guest.def.name}`;
  }
  return null;
}

let lastActionHintText = '';
function updateRaycast() {
  raycaster.setFromCamera(centerNDC, camera);
  raycaster.far = 4.9;
  const meshes = world.interactables.map((it) => it.mesh);
  const hits = raycaster.intersectObjects(meshes, false);
  currentTarget = hits.length > 0 ? world.interactables.find((it) => it.mesh === hits[0].object) || null : null;

  // Show magnified coin-authenticity card whenever aiming at a checkout guest (NO SPOILERS!)
  const checkoutGuest = getAimedCheckoutGuest(currentTarget);
  if (checkoutGuest && !state.brewing.active) {
    elCrosshair.classList.add('active');
    if (lastActionHintText !== '__inspect__') {
      lastActionHintText = '__inspect__';
      elActionHint.classList.add('hidden');
    }
    elInspectCard.classList.remove('hidden');
    if (state.touchMode) elTouchExposeBtn.classList.remove('hidden');
    else elTouchExposeBtn.classList.add('hidden');

    if (lastInspectedGuestId !== checkoutGuest.id) {
      lastInspectedGuestId = checkoutGuest.id;
      elInspectGuestName.textContent = `${checkoutGuest.def.name} 递来妖币`;
      elInspectCoinVisual.innerHTML = buildCoinInspectSvg(checkoutGuest.fakeCoinActive, checkoutGuest.fakeCoinVariant);
    }
    return;
  }

  hideInspectCard();
  const hint = describeTarget(currentTarget) || '';
  if (hint !== lastActionHintText) {
    lastActionHintText = hint;
    if (hint) {
      elCrosshair.classList.add('active');
      elActionHint.textContent = hint;
      elActionHint.classList.remove('hidden');
    } else {
      elCrosshair.classList.remove('active');
      elActionHint.classList.add('hidden');
    }
  }
}

function beginBrewing(itemId) {
  state.brewing = { active: true, itemId, value: 0, dir: 1 };
  const titles = {
    matcha: '🍵 按住冲泡热抹茶 · 金色区松手出极品！',
    elixir: '🟣 按住调配秘制神明汤 · 金色区松手出极品！',
    ramen: '🍜 按住控火煮妖怪拉面 · 金色区松手捞出极品！',
    oden: '🍲 按住文火慢炖关东煮 · 金色区松手出极品！',
    sake: '🍶 按住微醺温樱花清酒 · 金色区松手出极品！',
  };
  elBrewTitle.textContent = titles[itemId] || `🔥 按住制作「${ITEM_LABELS[itemId] || itemId}」· 金色区松手出极品！`;
  elBrewCursor.style.left = '0%';
  elBrewMeter.classList.remove('hidden');
  sound.pickup();
}

function finishBrewing() {
  if (!state.brewing.active) return;
  const { itemId, value } = state.brewing;
  state.brewing.active = false;
  world.setSakeWarmVisual(false, 0);
  elBrewMeter.classList.add('hidden');

  const isPerfect = value >= 0.64 && value <= 0.84;
  if (SUPPLY_CATALOG[itemId]) {
    state.stock[itemId] = Math.max(0, (state.stock[itemId] ?? 1) - 1);
    syncStationStock(itemId);
    saveProgress();
  }
  setHeldItem(itemId, isPerfect ? 'perfect' : 'normal');
  fpHand.triggerSwing(false);
  if (isPerfect) {
    bumpCombo(1);
    sound.teaPerfect(state.combo);
    showBanner(`✨ 完美火候！调出「极品·${ITEM_LABELS[itemId]}」（小费暴击 +50%）`, 2.4);
  } else {
    sound.teaMiss();
    showBanner(`👌 做好了「${ITEM_LABELS[itemId]}」（停在金色区可出极品哦）`, 1.9);
  }
}

function applyScrubStroke(power = 0.24) {
  if (!currentTarget) return false;
  const amt = power * (state.souvenirs.has('rivergod') ? 1.35 : 1.0);
  if (currentTarget.type === 'cook' && currentTarget.data?.kind === 'pot' && state.pots[currentTarget.data.dishId]?.active) {
    return performPotStir(currentTarget.data.dishId, currentTarget.data.worldPos);
  }
  if (currentTarget.type === 'puddle') {
    fpHand.triggerSwing(true);
    world.spawnScrubBubbles(currentTarget.data.x, 0.2, currentTarget.data.z, 0xdbf8ff, 10);
    world.removePuddle(currentTarget.data);
    sound.cleanSparkle();
    return true;
  }
  if (currentTarget.type === 'table' && currentTarget.data?.dirty) {
    const tbl = currentTarget.data;
    tbl.dirty = false;
    world.setTableDishVisual(tbl, null);
    fpHand.triggerSwing(true);
    world.spawnScrubBubbles(tbl.x, world.FLOOR2_Y + 0.95, tbl.z, 0x9ef7ff, 12);
    sound.cleanSparkle();
    showBanner(`✨ 「${tbl.name}」收拾擦净啦，可接待下一桌食客！`, 1.8);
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
  if (state.phase === 'decorate') {
    performDecorateAction();
    return;
  }
  if (state.phase !== 'playing' || !currentTarget) return;
  sound.ensureContext();
  const t = currentTarget;

  if (t.type === 'stairGate') {
    enterDecorateMode('expand');
    showBanner('🏗️ 在这里扩建「阶段 2 · 打通二楼百鬼食堂」就能拆掉楼梯封条上二楼做饭啦！', 3.6);
    return;
  }
  if (t.type === 'cook') {
    const { dishId, kind, worldPos } = t.data;
    const def = SUPPLY_CATALOG[dishId];

    // 1) Charcoal Grill (3-Step Cook: Put on grate -> Flip & Brush Glaze halfway -> Pick up Golden Perfect!)
    if (kind === 'grill') {
      const gr = state.grills[dishId];
      if (gr.active) {
        if (gr.phase === 'burnt') {
          gr.active = false;
          gr.progress = 0;
          gr.flipped = false;
          gr.phase = 'idle';
          world.setGrillVisual(dishId, 'idle');
          fpHand.triggerSwing('tongs');
          sound.teaMiss();
          showBanner(`🧹 已清理烤焦的黑炭，烤网重新干净啦！`, 1.8);
          return;
        }
        // Step 2: Flip & Brush Glaze halfway through!
        if (!gr.flipped) {
          if (gr.progress < 0.25) {
            showBanner(`🔥 「${def.name}」刚下炭火，等一面烤出焦香再翻面刷酱！`, 1.8);
            return;
          }
          gr.flipped = true;
          gr.progress = Math.max(gr.progress, 0.46);
          gr.phase = 'flipped';
          world.setGrillVisual(dishId, 'flipped');
          fpHand.triggerSwing('tongs');
          world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.24, worldPos.z, 0xffa629, 12);
          sound.sizzle();
          showBanner(`🥢 滋啦翻面刷上秘制酱汁！再烤一会变金黄即可起锅出极品！`, 2.4);
          return;
        }
        // Step 3: Pick up after flipping!
        if (gr.progress < 0.54) {
          showBanner(`🔥 刚翻面刷好酱，背面还在滋滋入味，再等 1 秒变金黄！`, 1.8);
          return;
        }
        const isPerfect = gr.phase === 'perfect';
        gr.active = false;
        gr.progress = 0;
        gr.flipped = false;
        gr.phase = 'idle';
        world.setGrillVisual(dishId, 'idle');
        if (state.heldItem && SUPPLY_CATALOG[state.heldItem]) {
          const oldId = state.heldItem;
          state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
          syncStationStock(oldId);
        }
        setHeldItem(dishId, isPerfect ? 'perfect' : 'normal');
        fpHand.triggerSwing('tongs');
        if (isPerfect) {
          bumpCombo(1);
          sound.teaPerfect(state.combo);
          showBanner(`✨ 两面金黄焦香起锅！「极品·${def.name}」（餐费暴击 +50%）！`, 2.6);
        } else {
          sound.pickup();
          showBanner(`🍢 起锅「${def.name}」（再多烤 1 秒变金黄可出极品哦）`, 1.9);
        }
        return;
      }
      if ((state.stock[dishId] ?? 0) <= 0) {
        restockStation(dishId);
        return;
      }
      state.stock[dishId] = Math.max(0, state.stock[dishId] - 1);
      syncStationStock(dishId);
      gr.active = true;
      gr.progress = 0;
      gr.flipped = false;
      gr.phase = 'cooking';
      world.setGrillVisual(dishId, 'cooking');
      fpHand.triggerSwing('tongs');
      sound.sizzle();
      saveProgress();
      showBanner(`🔥 「${def.name}」上炭火滋滋开烤！烤熟一面记得翻面刷酱～`, 2.6);
      return;
    }

    // 2) Boiling / Stir-Fry Pots (Ramen & Oden: Drop ingredients -> Wiggle/Click 4 times to Stir-Fry Wok-Hei!)
    if (kind === 'pot') {
      const pot = state.pots[dishId];
      if (pot.active) {
        performPotStir(dishId, worldPos);
        return;
      }
      if (state.heldItem === dishId) {
        returnHeldItemToShelf(dishId);
        return;
      }
      if ((state.stock[dishId] ?? 0) <= 0) {
        restockStation(dishId);
        return;
      }
      state.stock[dishId] = Math.max(0, state.stock[dishId] - 1);
      syncStationStock(dishId);
      pot.active = true;
      pot.stirs = 0;
      pot.startTime = performance.now();
      world.setPotVisual(dishId, true, 0, true);
      fpHand.triggerSwing('ladle');
      world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.22, worldPos.z, 0xffedb5, 10);
      sound.splash();
      saveProgress();
      showBanner(`🍲 「${def.name}」下锅啦！左右晃动鼠标（或连点 4 下）翻炒颠勺出锅气！`, 2.8);
      return;
    }

    // 3) Return held item to same kitchen station or restock if empty
    if (state.heldItem === dishId) {
      returnHeldItemToShelf(dishId);
      return;
    }
    if ((state.stock[dishId] ?? 0) <= 0) {
      restockStation(dishId);
      return;
    }

    // 4) Hinoki Cutting Board (3 Crisp Chops + 4th Step Tight Roll!)
    if (kind === 'board') {
      const now = performance.now();
      if (state.chopping.hits === 0 || now - state.chopping.firstHitTime > 6500) {
        state.chopping.hits = 1;
        state.chopping.firstHitTime = now;
      } else {
        state.chopping.hits++;
      }
      const isRollStep = state.chopping.hits >= 4;
      fpHand.triggerSwing(isRollStep ? false : 'knife');
      world.setSushiChopVisual(isRollStep ? 0 : state.chopping.hits, true);
      world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.14, worldPos.z, isRollStep ? 0xfff3c4 : 0x5cd645, isRollStep ? 12 : 7);
      if (isRollStep) {
        const fastCombo = now - state.chopping.firstHitTime <= 3400;
        state.chopping.hits = 0;
        if (state.heldItem && SUPPLY_CATALOG[state.heldItem]) {
          const oldId = state.heldItem;
          state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
          syncStationStock(oldId);
        }
        state.stock[dishId] = Math.max(0, state.stock[dishId] - 1);
        syncStationStock(dishId);
        setHeldItem(dishId, fastCombo ? 'perfect' : 'normal');
        saveProgress();
        if (fastCombo) {
          bumpCombo(1);
          sound.teaPerfect(state.combo);
          showBanner(`🍣 刀工飞快一气呵成！卷出「极品·${def.name}」（餐费暴击 +50%）！`, 2.5);
        } else {
          sound.cleanSparkle();
          showBanner(`🥒 铺海苔卷好「${def.name}」（手快连切带卷可出极品哦）`, 2.0);
        }
      } else if (state.chopping.hits === 3) {
        sound.chop();
        showBanner(`🔪 黄瓜切齐啦！再点一下铺海苔紧卷出餐！`, 1.8);
      } else {
        sound.chop();
      }
      return;
    }

    // 5) Copper Sakura Sake Warmer (Hold-to-Warm precision!)
    if (state.heldItem && SUPPLY_CATALOG[state.heldItem]) {
      const oldId = state.heldItem;
      state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
      syncStationStock(oldId);
      setHeldItem(null);
    }
    beginBrewing(dishId);
    return;
  }
  if (t.type === 'table') {
    const tbl = t.data;
    if (tbl.dirty) {
      applyScrubStroke(1.0);
      return;
    }
    if (tbl.occupant && tbl.occupant.state === 'diningWait' && state.heldItem === tbl.occupant.wantedDish) {
      fpHand.triggerSwing(false);
      serveDishToGuest(tbl.occupant, state.heldItem, state.heldQuality, false);
      setHeldItem(null);
      return;
    }
    return;
  }
  if (t.type === 'brew') {
    const itemId = t.data.itemId;
    if (state.heldItem === itemId) {
      returnHeldItemToShelf(itemId);
      return;
    }
    if ((state.stock[itemId] ?? 0) <= 0) {
      restockStation(itemId);
      return;
    }
    // Auto-return any different held shelf item before brewing a new one so stock isn't wasted!
    if (state.heldItem && SUPPLY_CATALOG[state.heldItem]) {
      const oldId = state.heldItem;
      state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
      syncStationStock(oldId);
      setHeldItem(null);
    }
    beginBrewing(itemId);
    return;
  }
  if (t.type === 'pickup') {
    const itemId = t.data.itemId;
    if (state.heldItem === itemId) {
      returnHeldItemToShelf(itemId);
      return;
    }
    if ((state.stock[itemId] ?? 0) <= 0) {
      restockStation(itemId);
      return;
    }
    // Auto-return previously held shelf item when switching shelves
    if (state.heldItem && SUPPLY_CATALOG[state.heldItem]) {
      const oldId = state.heldItem;
      state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
      syncStationStock(oldId);
    }
    state.stock[itemId] = Math.max(0, (state.stock[itemId] ?? 1) - 1);
    syncStationStock(itemId);
    setHeldItem(itemId, 'normal');
    fpHand.triggerSwing(false);
    sound.pickup();
    saveProgress();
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
    state.boilerTemp = Math.min(100, state.boilerTemp + (state.owned.has('bigBoiler') ? 45 : 32));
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

    if (guest && guest.state === 'diningWait' && state.heldItem === guest.wantedDish) {
      fpHand.triggerSwing(false);
      serveDishToGuest(guest, state.heldItem, state.heldQuality, false);
      setHeldItem(null);
      return;
    }
    if (guest && guest.state === 'checkout') {
      fpHand.triggerSwing(false);
      completeGuestCheckout(guest, 'accept');
      hideInspectCard();
      return;
    }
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
    if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura', 'elixir'].includes(state.heldItem)) {
      const quality = state.heldQuality;
      tub.herb = state.heldItem;
      world.applyTubVisual(tub);
      world.spawnScrubBubbles(tub.x, 0.72, tub.z, HERB_STYLES[tub.herb].color, 12);
      fpHand.triggerSwing(false);
      sound.splash();
      if (guest && guest.state === 'soaking' && !guest.herbSatisfied && (guest.wantedHerb === state.heldItem || state.heldItem === 'elixir')) {
        guest.herbSatisfied = true;
        let tip = state.heldItem === 'elixir' ? 10 : 4;
        if (state.heldItem === 'sakura' && state.activePolicy?.id === 'sakura_chill') tip = Math.round(tip * 1.35);
        if (quality === 'perfect') tip = Math.round(tip * 1.5);
        guest.tipBonus += tip;
        bumpCombo(1);
        showBanner(`✨ ${guest.def.name} 超爱这池${quality === 'perfect' ? '极品' : ''}${HERB_STYLES[tub.herb].name}！小费 +${tip}`, 2.3);
      }
      setHeldItem(null);
      return;
    }
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      const quality = state.heldQuality;
      guest.snackSatisfied = true;
      let bonus = state.heldItem === 'matcha' ? 10 : state.heldItem === 'dango' ? 7 : state.heldItem === 'milk' ? 6 : 4;
      if (quality === 'perfect') bonus = Math.round(bonus * 1.5);
      if (state.activePolicy?.snackBonusMult) bonus = Math.round(bonus * state.activePolicy.snackBonusMult);
      guest.tipBonus += bonus;
      bumpCombo(1);
      fpHand.triggerSwing(false);
      world.spawnScrubBubbles(guest.root.position.x, 1.35, guest.root.position.z, 0xffd754, 10);
      sound.coin(quality === 'perfect');
      showBanner(`🎁 给 ${guest.def.name} 递上「${quality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」小费 +${bonus}`, 2.2);
      setHeldItem(null);
    }
  }
}

// --- Input Handling & True First-Person Pointer Lock (Hides OS Mouse Cursor!) ---
const keys = new Set();
let hoverLookReady = false;
let lastLookX = 0;
let lastLookY = 0;
let cursorOverHud = false;
let scrubWiggleAccum = 0;
let lastWiggleSign = 0;
let pointerLockUnavailable = typeof canvas.requestPointerLock !== 'function';
const touchJoy = { active: false, id: null, dx: 0, dy: 0 };
let touchLookId = null;
let touchSprinting = false;

function isPointerLocked() {
  return document.pointerLockElement === canvas;
}

function syncPointerLockUI() {
  if (state.touchMode) {
    canvas.classList.remove('cursor-hidden');
    elPointerLockHint.classList.add('hidden');
    return;
  }
  if (state.phase === 'playing') {
    if (isPointerLocked()) {
      canvas.classList.add('cursor-hidden');
      elPointerLockHint.classList.add('hidden');
      elVolumePopover.classList.add('hidden');
    } else if (pointerLockUnavailable) {
      // Fallback if embedded environment blocks Pointer Lock: still hide system arrow over 3D canvas!
      canvas.classList.add('cursor-hidden');
      elPointerLockHint.classList.add('hidden');
    } else {
      canvas.classList.remove('cursor-hidden');
      elPointerLockHint.classList.remove('hidden');
    }
  } else if (state.phase === 'decorate') {
    // Decorate mode lets you click bottom furniture cards freely while hiding cursor on the 3D floor!
    canvas.classList.add('cursor-hidden');
    elPointerLockHint.classList.add('hidden');
  } else {
    canvas.classList.remove('cursor-hidden');
    elPointerLockHint.classList.add('hidden');
  }
}

function requestGamePointerLock() {
  if (state.touchMode || state.phase !== 'playing' || isPointerLocked() || pointerLockUnavailable) {
    syncPointerLockUI();
    return;
  }
  try {
    const res = canvas.requestPointerLock();
    if (res && typeof res.catch === 'function') {
      res.catch(() => {
        syncPointerLockUI();
      });
    }
  } catch {
    pointerLockUnavailable = true;
    syncPointerLockUI();
  }
}

function exitGamePointerLock() {
  if (document.pointerLockElement && document.exitPointerLock) {
    try {
      document.exitPointerLock();
    } catch {
      // Ignore exit errors
    }
  }
  syncPointerLockUI();
}

document.addEventListener('pointerlockchange', () => {
  hoverLookReady = false;
  syncPointerLockUI();
});

document.addEventListener('pointerlockerror', () => {
  pointerLockUnavailable = true;
  syncPointerLockUI();
});

function tryExposeCheckoutGuest() {
  if (state.phase !== 'playing') return false;
  const guest = getAimedCheckoutGuest(currentTarget);
  if (!guest) return false;
  sound.ensureContext();
  fpHand.triggerSwing(false);
  completeGuestCheckout(guest, 'expose');
  hideInspectCard();
  return true;
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const code = e.code;
  keys.add(code);

  if (state.phase === 'playing') {
    if (code === 'AltLeft' || code === 'AltRight') {
      e.preventDefault();
      if (isPointerLocked()) exitGamePointerLock();
      return;
    }
    if (code === 'KeyE' || code === 'Space') performInteractStart();
    if (code === 'KeyR') tryExposeCheckoutGuest();
    if (code === 'KeyQ') setHeldItem(null);
    if (code === 'KeyF') enterDecorateMode('decor');
    if (code === 'KeyH' || code === 'Tab') { e.preventDefault(); openHireModal(); }
    if (code === 'KeyB') openCodexModal();
    if (code === 'KeyV') openSoundModal();
    if (code === 'KeyU') unstuckPlayer();
    if (code === 'KeyM') toggleMute();
  } else if (state.phase === 'decorate') {
    if (code === 'KeyE' || code === 'Space') performDecorateAction();
    if (code === 'KeyR') { state.decorRotY += Math.PI / 2; sound.pickup(); }
    if (code === 'KeyU') unstuckPlayer();
    if (code === 'KeyX') {
      state.decorPickupMode = !state.decorPickupMode;
      renderDecorDock();
      sound.pickup();
    }
    if (code === 'KeyF' || code === 'Escape') exitDecorateMode();
  } else if (state.phase === 'hire' && (code === 'Escape' || code === 'KeyH' || code === 'Tab')) {
    e.preventDefault();
    closeHireModal();
  } else if (state.phase === 'codex' && (code === 'Escape' || code === 'KeyB')) {
    closeCodexModal();
  } else if (state.phase === 'sound' && (code === 'Escape' || code === 'KeyV')) {
    closeSoundModal();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (state.brewing.active && (e.code === 'KeyE' || e.code === 'Space')) finishBrewing();
});

canvas.addEventListener('mousedown', (e) => {
  if (state.phase !== 'playing' && state.phase !== 'decorate') return;
  sound.ensureContext();
  elVolumePopover.classList.add('hidden');

  if (state.phase === 'playing' && !state.touchMode && !isPointerLocked() && !pointerLockUnavailable) {
    // Re-hide system cursor and re-engage pure crosshair control on first click back into the 3D view
    requestGamePointerLock();
    return;
  }

  if (e.button === 0) {
    performInteractStart();
  } else if (e.button === 2) {
    if (state.phase === 'decorate') {
      state.decorRotY += Math.PI / 2;
      sound.pickup();
    } else if (!tryExposeCheckoutGuest()) {
      setHeldItem(null);
    }
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0 && state.brewing.active) finishBrewing();
});

function isAimingScrubbable() {
  if (state.phase !== 'playing' || !currentTarget) return false;
  if (currentTarget.type === 'cook' && currentTarget.data?.kind === 'pot' && state.pots[currentTarget.data.dishId]?.active) return true;
  if (currentTarget.type === 'puddle') return true;
  if (currentTarget.type === 'table' && currentTarget.data?.dirty) return true;
  const tub = currentTarget.type === 'tub' ? currentTarget.data : currentTarget.data?.targetTub;
  const guest = currentTarget.type === 'guest' ? currentTarget.data : currentTarget.data?.occupant;
  if (tub && tub.dirty) return true;
  if (guest && guest.def.boss && guest.state === 'soaking' && guest.bossElixirApplied && !guest.bossPurified) return true;
  return false;
}

function applyMouseLookDelta(dx, dy, yawSens, pitchSens) {
  if (isAimingScrubbable() && Math.abs(dx) >= 5) {
    const sign = Math.sign(dx);
    scrubWiggleAccum += lastWiggleSign !== 0 && sign !== lastWiggleSign ? Math.abs(dx) * 1.4 : Math.abs(dx) * 0.55;
    lastWiggleSign = sign;
    if (scrubWiggleAccum >= 46) {
      scrubWiggleAccum = 0;
      applyScrubStroke(0.22);
    }
  }
  player.yaw -= dx * yawSens;
  player.pitch = Math.max(-0.98, Math.min(0.82, player.pitch - dy * pitchSens));
}

window.addEventListener('mousemove', (e) => {
  if ((state.phase !== 'playing' && state.phase !== 'decorate') || state.touchMode) {
    hoverLookReady = false;
    return;
  }

  // 1) Locked first-person mode: system mouse is completely hidden, unlimited 360° smooth turning!
  if (state.phase === 'playing' && isPointerLocked()) {
    const dx = e.movementX || 0;
    const dy = e.movementY || 0;
    if (Math.abs(dx) > 220 || Math.abs(dy) > 220) return;
    applyMouseLookDelta(dx, dy, 0.0030, 0.0024);
    return;
  }

  // 2) Unlocked in playing mode (when Pointer Lock IS supported): keep camera still so player can click HUD/volume cleanly!
  if (state.phase === 'playing' && !pointerLockUnavailable) {
    hoverLookReady = false;
    return;
  }

  // 3) Decorate mode (or fallback if Pointer Lock is blocked by browser): hover look over 3D canvas while keeping cursor hidden
  cursorOverHud = Boolean(e.target && e.target.closest && e.target.closest('#top-hud, #decor-dock, button, input'));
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
    applyMouseLookDelta(dx, dy, 0.0046, 0.0032);
  }
});

window.addEventListener('mouseleave', () => { hoverLookReady = false; });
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
  for (const t of e.changedTouches) if (t.identifier === touchJoy.id) updateJoystick(t);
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
  if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
  touchJoy.dx = dx / maxR;
  touchJoy.dy = dy / maxR;
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

canvas.addEventListener('touchstart', (e) => {
  if (state.phase !== 'playing' && state.phase !== 'decorate') return;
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
  if (state.phase !== 'playing' && state.phase !== 'decorate') return;
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      const dx = t.clientX - lastLookX;
      const dy = t.clientY - lastLookY;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
      if (isAimingScrubbable() && Math.abs(dx) >= 5) {
        scrubWiggleAccum += Math.abs(dx);
        if (scrubWiggleAccum >= 40) { scrubWiggleAccum = 0; applyScrubStroke(0.24); }
      }
      player.yaw -= dx * 0.0052;
      player.pitch = Math.max(-0.98, Math.min(0.82, player.pitch - dy * 0.0046));
    }
  }
});
canvas.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) if (t.identifier === touchLookId) touchLookId = null;
});

document.getElementById('touch-interact').addEventListener('pointerdown', (e) => { e.preventDefault(); performInteractStart(); });
document.getElementById('touch-interact').addEventListener('pointerup', (e) => { e.preventDefault(); if (state.brewing.active) finishBrewing(); });
elTouchExposeBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); tryExposeCheckoutGuest(); });
document.getElementById('touch-drop').addEventListener('pointerdown', (e) => { e.preventDefault(); setHeldItem(null); });
document.getElementById('touch-sprint').addEventListener('pointerdown', (e) => { e.preventDefault(); touchSprinting = true; });
window.addEventListener('pointerup', () => { touchSprinting = false; if (state.brewing.active) finishBrewing(); });

function syncTouchModeUI() {
  if (elTouchToggleBtn) {
    elTouchToggleBtn.classList.toggle('active', state.touchMode);
  }
  if (elTouchToggleLabel) {
    elTouchToggleLabel.textContent = state.touchMode ? '开' : '关';
  }
  if ((state.phase === 'playing' || state.phase === 'decorate') && state.touchMode) {
    elTouchControls.classList.remove('hidden');
    elPcTips.classList.add('hidden');
  } else {
    elTouchControls.classList.add('hidden');
    if (state.phase === 'playing') elPcTips.classList.remove('hidden');
  }
}

// --- Movement, Multi-Floor Collision & One-Click Unstuck Rescue ---
function isBlockedOnFloor(nx, nz, activeFloor, onStairs = false) {
  if (onStairs && (nz < 6.32 || nz > 7.66)) return true;
  for (const c of world.colliders) {
    if (c.floor !== 'both' && c.floor !== activeFloor) continue;
    // Ignore stair side rails while actively walking inside the stair corridor so you never snag!
    if (onStairs && (c.tag === 'stairSide1' || c.tag === 'stairRail2N' || c.tag === 'stairRail2E')) continue;
    if (nx + player.radius > c.minX && nx - player.radius < c.maxX && nz + player.radius > c.minZ && nz - player.radius < c.maxZ) {
      return true;
    }
  }
  return false;
}

function unstuckPlayer(silent = false) {
  const curGroundY = Math.max(0, player.pos.y - 1.58);
  const currentlyOn2F = state.shopStage >= 2 && curGroundY >= world.FLOOR2_Y * 0.5;
  const now = performance.now();
  // Pressing Unstuck twice quickly from 2F drops you safely back to 1F foyer!
  const forceTo1F = currentlyOn2F && now - (state._lastUnstuckAt || 0) < 3500;
  state._lastUnstuckAt = now;

  const candidates = currentlyOn2F && !forceTo1F
    ? [
        { x: -4.6, z: 6.95, y: world.FLOOR2_Y, floor: 2, label: '二楼楼梯口空旷处' },
        { x: -4.6, z: 4.3, y: world.FLOOR2_Y, floor: 2, label: '二楼走廊' },
        { x: 0.8, z: 1.4, y: 0, floor: 1, label: '一楼大厅中央' },
        { x: 0.0, z: -9.2, y: 0, floor: 1, label: '一楼玄关门口' },
      ]
    : [
        { x: 0.8, z: 1.4, y: 0, floor: 1, label: '一楼大厅中央' },
        { x: 0.0, z: -5.2, y: 0, floor: 1, label: '一楼前厅中央' },
        { x: 0.0, z: -9.2, y: 0, floor: 1, label: '一楼玄关门口' },
        { x: 2.0, z: -6.5, y: 0, floor: 1, label: '一楼收银台前' },
      ];

  let safe = candidates[candidates.length - 1];
  for (const cand of candidates) {
    if (!isBlockedOnFloor(cand.x, cand.z, cand.floor, false)) {
      safe = cand;
      break;
    }
  }

  player.pos.set(safe.x, 1.58 + safe.y, safe.z);
  player.yaw = safe.floor === 2 ? -Math.PI / 2 : 0.35;
  player.pitch = -0.05;
  if (state.shopStage >= 2) {
    elFloorPill.classList.remove('hidden');
    elFloorPill.textContent = safe.floor === 2 ? '📍 2F 百鬼食堂' : '📍 1F 汤屋大堂';
  }
  if (!silent) {
    sound.pickup();
    world.spawnScrubBubbles(safe.x, safe.y + 0.9, safe.z, 0xffe485, 10);
    showBanner(`🆘 已脱离卡死，安全传送到「${safe.label}」！`, 2.4);
  }
}

function tryMovePlayer(dx, dz) {
  const curGroundY = Math.max(0, player.pos.y - 1.58);
  const onStairs = curGroundY > 0.15 && curGroundY < world.FLOOR2_Y - 0.15;
  const activeFloor = curGroundY >= world.FLOOR2_Y * 0.5 ? 2 : 1;

  // Auto-escape assist: if player somehow starts overlapping a collider (e.g. just placed furniture on feet), allow walking out!
  const currentlyStuck = isBlockedOnFloor(player.pos.x, player.pos.z, activeFloor, onStairs);
  if (currentlyStuck) {
    player.pos.x = Math.max(-15.5, Math.min(8.4, player.pos.x + dx));
    player.pos.z = Math.max(-14.2, Math.min(7.8, player.pos.z + dz));
  } else {
    if (!isBlockedOnFloor(player.pos.x + dx, player.pos.z, activeFloor, onStairs)) player.pos.x += dx;
    if (!isBlockedOnFloor(player.pos.x, player.pos.z + dz, activeFloor, onStairs)) player.pos.z += dz;
  }

  const newGroundY = world.getWalkableFloorY(player.pos.x, player.pos.z, curGroundY);
  player.pos.y = 1.58 + newGroundY + (newGroundY < 0.05 ? getBridgeY(player.pos.z) : 0);

  if (state.shopStage >= 2) {
    elFloorPill.classList.remove('hidden');
    elFloorPill.textContent = newGroundY >= world.FLOOR2_Y * 0.5 ? '📍 2F 百鬼食堂' : '📍 1F 汤屋大堂';
  } else {
    elFloorPill.classList.add('hidden');
  }
}

function updatePlayer(dt) {
  let fwd = 0, right = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;
  if (touchJoy.active) { fwd -= touchJoy.dy; right += touchJoy.dx; }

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

// --- Policy Picker ---
function openPolicyModal() {
  state.phase = 'policy';
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');
  elStartOverlay.classList.add('hidden');
  elSummaryModal.classList.add('hidden');
  elPolicyBadge.textContent = `第 ${state.night} 晚经营策略`;

  const pool = [...NIGHT_POLICIES];
  const chosen = [];
  if (state.night >= 2) {
    const bossIdx = pool.findIndex((p) => p.id === 'boss_gods');
    if (bossIdx >= 0) chosen.push(pool.splice(bossIdx, 1)[0]);
  }
  while (chosen.length < 3 && pool.length > 0) {
    chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }

  const themeMap = {
    sakura_chill: 'theme-hinoki',
    tanuki_prank: 'theme-vermilion',
    boss_gods: 'theme-indigo',
    tea_ceremony: 'theme-tea',
    storm_rush: 'theme-indigo',
  };

  elPolicyGrid.innerHTML = '';
  for (const pol of chosen) {
    const btn = document.createElement('button');
    btn.className = `policy-option ${themeMap[pol.id] || 'theme-hinoki'}`;
    btn.innerHTML = `
      <div class="policy-plaque-outer">
        <div class="policy-plaque-inner">
          <div class="policy-icon">${POLICY_ICONS[pol.id] || UI_ICONS.lantern}</div>
          <div class="policy-name">${pol.name}</div>
          <div class="policy-desc">${pol.desc}</div>
        </div>
      </div>
      <span class="policy-tag">${pol.tag}</span>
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

// --- Staff & Utility Upgrades Modal ---
function renderHireList() {
  elHireCoins.textContent = String(state.coins);
  elHireList.innerHTML = '';

  for (const item of SHOP_CATALOG) {
    const card = document.createElement('div');
    let isMaxed = false;
    let lockedByStage = false;
    let cost = item.cost;
    const cleanTitle = item.title.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').replace(/（.*?）/, '').trim();
    let badgeHtml = '';
    let desc = item.desc;
    let btnLabel = '';
    let btnClass = 'hire-buy-btn';

    if (item.kind === 'worker') {
      const lv = state.workerLevels[item.role] || 0;
      isMaxed = lv >= 3;
      const reqStage = item.requiresSecondFloor
        ? (lv === 0 ? 2 : lv === 1 ? 2 : 3)
        : (lv === 0 ? 1 : lv === 1 ? 2 : 3);
      lockedByStage = !isMaxed && state.shopStage < reqStage;
      cost = isMaxed ? 0 : item.costs[lv];
      if (lv > 0) {
        badgeHtml = `<span class="hire-lv-tag">Lv.${lv}</span>`;
      } else if (lockedByStage) {
        badgeHtml = `<span class="hire-lv-tag muted">${item.requiresSecondFloor ? '需二楼' : `需阶段${reqStage}`}</span>`;
      } else {
        badgeHtml = `<span class="hire-lv-tag muted">未雇</span>`;
      }
      desc = isMaxed ? `已满级！${item.levelDescs[2]}` : item.levelDescs[lv];
      if (isMaxed) {
        btnLabel = '已满级';
        btnClass += ' done-badge';
      } else if (lockedByStage) {
        btnLabel = `阶段 ${reqStage} 解锁`;
      } else if (lv === 0) {
        btnLabel = `雇佣<br/>${cost} 币`;
      } else {
        btnLabel = `升级<br/>${cost} 币`;
        btnClass += ' upgrade';
      }
    } else {
      isMaxed = state.owned.has(item.id);
      if (isMaxed) {
        btnLabel = '已购入';
        btnClass += ' done-badge';
      } else {
        btnLabel = `${cost}<br/>妖币`;
      }
    }

    card.className = `hire-item ${isMaxed ? 'owned' : ''} ${lockedByStage ? 'locked' : ''}`;
    card.innerHTML = `
      <div class="hire-portrait">${STAFF_PORTRAITS[item.id] || UI_ICONS.tanukiIcon}</div>
      <div class="hire-body">
        <div class="hire-head">
          <span class="hire-title">${cleanTitle}</span>
          ${badgeHtml}
        </div>
        <div class="hire-desc">${desc}</div>
      </div>
      <button class="${btnClass}" ${isMaxed || lockedByStage || state.coins < cost ? 'disabled' : ''}>${btnLabel}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (isMaxed || lockedByStage || state.coins < cost) return;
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
        if (item.id === 'bigBoiler') {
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
  if (state.phase === 'decorate') exitDecorateMode();
  state.returnPhase = state.phase === 'summary' ? 'summary' : 'playing';
  state.phase = 'hire';
  hideInspectCard();
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');
  renderHireList();
  elHireModal.classList.remove('hidden');
}

function closeHireModal() {
  elHireModal.classList.add('hidden');
  hoverLookReady = false;
  if (state.returnPhase === 'summary' || state.timeLeft <= 0) {
    state.phase = 'summary';
    elSummaryModal.classList.remove('hidden');
    syncPointerLockUI();
  } else {
    state.phase = 'playing';
    syncTouchModeUI();
    requestGamePointerLock();
  }
}

// --- Codex Modal ---
function renderCodex() {
  elCodexCount.textContent = `${state.souvenirs.size}/${Object.keys(YOKAI_CATALOG).length}`;
  elCodexList.innerHTML = '';
  for (const def of Object.values(YOKAI_CATALOG)) {
    const count = state.servedStats[def.id] || 0;
    const target = def.souvenir.targetCount;
    const pct = Math.min(100, Math.round((count / target) * 100));
    const unlocked = state.souvenirs.has(def.id);
    const hiddenBoss = def.boss && count === 0;
    const souvenirName = def.souvenir.name.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').trim();
    const ribbon = def.boss
      ? '<span class="codex-ribbon boss">BOSS</span>'
      : def.vip
      ? '<span class="codex-ribbon vip">VIP</span>'
      : '';
    const card = document.createElement('div');
    card.className = `codex-item ${unlocked ? 'unlocked' : ''}`;
    card.title = def.bio;
    card.innerHTML = `
      ${ribbon}
      <div class="codex-top">
        <div class="codex-portrait">${getYokaiPortrait(def.id, hiddenBoss)}</div>
        <div class="codex-info">
          <div class="codex-name">${def.name}</div>
          <div class="codex-progress-text">${unlocked ? `${target}/${target} 已集齐` : hiddenBoss ? `0/${target} 未遇见` : `招待 ${count}/${target}`}</div>
          <div class="codex-prog-bar"><div class="codex-prog-fill" style="width:${pct}%"></div></div>
        </div>
      </div>
      <div class="codex-souvenir-row">
        <div class="codex-souvenir-icon">${SOUVENIR_ICONS[def.id] || UI_ICONS.trophy}</div>
        <div class="codex-souvenir-meta">
          <div class="codex-souvenir-name">${souvenirName}</div>
          <div class="codex-buff">${def.souvenir.buff}</div>
        </div>
      </div>
    `;
    elCodexList.appendChild(card);
  }
}

function openCodexModal() {
  if (state.phase === 'decorate') exitDecorateMode();
  state.returnPhase = state.phase;
  state.phase = 'codex';
  hideInspectCard();
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');
  renderCodex();
  elCodexModal.classList.remove('hidden');
}

function closeCodexModal() {
  elCodexModal.classList.add('hidden');
  hoverLookReady = false;
  state.phase = state.returnPhase === 'summary' ? 'summary' : 'playing';
  syncTouchModeUI();
  if (state.phase === 'playing') requestGamePointerLock();
  else syncPointerLockUI();
}

// --- Sound Audition, Volume Controls & 3-Variant Picker Modal ---
const volInputs = {
  master: [document.getElementById('vol-master'), document.getElementById('modal-vol-master')],
  bgm: [document.getElementById('vol-bgm'), document.getElementById('modal-vol-bgm')],
  sfx: [document.getElementById('vol-sfx'), document.getElementById('modal-vol-sfx')],
};
const volLabels = {
  master: [document.getElementById('vol-master-val'), document.getElementById('modal-vol-master-val')],
  bgm: [document.getElementById('vol-bgm-val'), document.getElementById('modal-vol-bgm-val')],
  sfx: [document.getElementById('vol-sfx-val'), document.getElementById('modal-vol-sfx-val')],
};

function syncMuteButtons() {
  const vols = sound.getVolumes();
  const masterPct = Math.round(vols.master * 100);
  const bgmPct = Math.round(vols.bgm * 100);
  const sfxPct = Math.round(vols.sfx * 100);
  const isSilent = vols.muted || masterPct === 0;

  if (elVolumeIcon) {
    elVolumeIcon.innerHTML = isSilent ? UI_ICONS.soundMuted : UI_ICONS.sound;
  }
  if (elVolumeBtn) {
    elVolumeBtn.title = isSilent ? '当前静音（点击调节音量）' : `总音量 ${masterPct}%（点击调节）`;
  }
  if (btnMute) {
    btnMute.textContent = vols.muted ? '恢复声音 (M)' : '一键静音 (M)';
  }
  if (elSoundMuteSync) {
    elSoundMuteSync.textContent = vols.muted ? '当前静音（点此开启）' : `总音量 ${masterPct}%`;
  }

  for (const el of volInputs.master) if (el) el.value = String(masterPct);
  for (const el of volInputs.bgm) if (el) el.value = String(bgmPct);
  for (const el of volInputs.sfx) if (el) el.value = String(sfxPct);
  for (const el of volLabels.master) if (el) el.textContent = `${masterPct}%`;
  for (const el of volLabels.bgm) if (el) el.textContent = `${bgmPct}%`;
  for (const el of volLabels.sfx) if (el) el.textContent = `${sfxPct}%`;
}

const SOUND_VARIANT_KEYS = ['a', 'b', 'c'];

function sanitizeUiEmoji(icon) {
  if (icon === '🩴') return '👣';
  if (icon === '🪵') return '🔨';
  if (icon === '🪙') return '💰';
  return icon;
}

function syncSoundPresetButtons() {
  const activePreset = SOUND_VARIANT_KEYS.find((v) => SOUND_CATEGORIES.every((c) => sound.getChoice(c.id) === v)) || null;
  document.querySelectorAll('.preset-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.preset === activePreset);
  });
}

function renderSoundPicker() {
  syncMuteButtons();
  syncQualityButton();
  syncTouchModeUI();
  syncSoundPresetButtons();
  elSoundList.innerHTML = '';
  for (const cat of SOUND_CATEGORIES) {
    const active = sound.getChoice(cat.id);
    const row = document.createElement('div');
    row.className = 'sound-row';

    const meta = document.createElement('div');
    meta.className = 'sound-row-meta';
    meta.innerHTML = `
      <div class="sound-row-title">${sanitizeUiEmoji(cat.icon)} ${cat.name}</div>
      <div class="sound-row-desc">${cat.desc}</div>
    `;
    row.appendChild(meta);

    const choicesWrap = document.createElement('div');
    choicesWrap.className = 'sound-choices';

    for (const v of SOUND_VARIANT_KEYS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sound-choice-btn ${active === v ? 'active' : ''}`;
      btn.title = `${v.toUpperCase()} · ${cat.variants[v]}`;
      btn.textContent = `▶ ${v.toUpperCase()} ${cat.variants[v]}`;
      btn.addEventListener('click', async () => {
        btn.classList.add('playing');
        setTimeout(() => btn.classList.remove('playing'), 220);
        await sound.audition(cat.id, v);
        syncMuteButtons();
        choicesWrap.querySelectorAll('.sound-choice-btn').forEach((b, idx) => {
          b.classList.toggle('active', SOUND_VARIANT_KEYS[idx] === v);
        });
        syncSoundPresetButtons();
      });
      choicesWrap.appendChild(btn);
    }

    row.appendChild(choicesWrap);
    elSoundList.appendChild(row);
  }
}

function openSoundModal() {
  if (state.phase === 'decorate') exitDecorateMode();
  if (state.phase !== 'sound') {
    state.returnPhase = state.phase;
  }
  state.phase = 'sound';
  hideInspectCard();
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');
  sound.preloadAllVariants();
  renderSoundPicker();
  if (elSoundPickerBtn) elSoundPickerBtn.classList.add('active');
  elSoundModal.classList.remove('hidden');
}

function closeSoundModal() {
  elSoundModal.classList.add('hidden');
  if (elSoundPickerBtn) elSoundPickerBtn.classList.remove('active');
  hoverLookReady = false;
  if (state.returnPhase === 'title') {
    state.phase = 'title';
    syncPointerLockUI();
  } else if (state.returnPhase === 'summary') {
    state.phase = 'summary';
    syncPointerLockUI();
  } else if (state.returnPhase === 'policy') {
    state.phase = 'policy';
    syncPointerLockUI();
  } else {
    state.phase = 'playing';
    syncTouchModeUI();
    requestGamePointerLock();
  }
}

// --- Fullscreen Toggle & Crisp Viewport Resize ---
function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function syncFullscreenButtons() {
  const active = isFullscreenActive();
  if (elFullscreenIcon) elFullscreenIcon.innerHTML = active ? UI_ICONS.exitFullscreen : UI_ICONS.fullscreen;
  if (elFullscreenBtn) elFullscreenBtn.title = active ? '退出全屏' : '切换全屏游玩';
  if (elStartFullscreenBtn) elStartFullscreenBtn.textContent = active ? '退出全屏' : '全屏游玩';
}

function syncQualityButton() {
  if (!elQualityBtn) return;
  elQualityBtn.textContent = qualityMode === 'bloom' ? '辉光特效' : '流畅高帧';
  elQualityBtn.classList.toggle('active', qualityMode === 'bloom');
}

function toggleQualityMode() {
  qualityMode = qualityMode === 'bloom' ? 'smooth' : 'bloom';
  try {
    localStorage.setItem(QUALITY_STORAGE_KEY, qualityMode);
  } catch {
    // Ignore storage errors
  }
  applyRenderViewport();
  syncQualityButton();
  showBanner(
    qualityMode === 'bloom'
      ? '✨ 已切到「辉光特效」模式（若全屏掉帧可切回流畅）'
      : '⚡ 已切到「流畅高帧」模式（全屏更顺滑省显卡）',
    2.4
  );
}

function resizeViewport() {
  applyRenderViewport();
}

async function toggleFullscreen() {
  try {
    if (!isFullscreenActive()) {
      const target = document.documentElement;
      if (target.requestFullscreen) {
        await target.requestFullscreen();
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    showBanner('⚠️ 当前浏览器窗口限制了全屏，可按键盘 F11 切换全屏', 2.6);
  }
  syncFullscreenButtons();
  setTimeout(resizeViewport, 60);
}

// --- Night Summary ---
function openSummaryModal() {
  state.phase = 'summary';
  hideInspectCard();
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');
  state.brewing.active = false;
  world.setSakeWarmVisual(false, 0);
  elBrewMeter.classList.add('hidden');
  elTouchControls.classList.add('hidden');

  const isVictoryNight = state.night === 10;
  document.getElementById('summary-badge').textContent = isVictoryNight ? '荣登「百鬼第一名汤」通关庆典！' : '午夜打烊结算';
  document.getElementById('summary-title').textContent = isVictoryNight
    ? '第 10 晚圆满通关！已解锁无尽自由装修模式'
    : `第 ${state.night} 晚营业结束`;
  // Deduct realistic nightly operating upkeep (lantern oil / hot-spring water + hired staff night wages!)
  const facilityUpkeep = 15 + (state.shopStage - 1) * 20;
  let totalWorkerLevels = 0;
  for (const lv of Object.values(state.workerLevels)) totalWorkerLevels += lv || 0;
  const staffWages = totalWorkerLevels * 12;
  const totalUpkeep = facilityUpkeep + staffWages;
  const paidUpkeep = Math.min(state.coins, totalUpkeep);
  state.coins -= paidUpkeep;
  elCoins.textContent = String(state.coins);
  elHireCoins.textContent = String(state.coins);
  const netProfit = state.nightEarned - paidUpkeep;

  document.getElementById('sum-guests').textContent = `${state.nightGuestsServed} 位`;
  document.getElementById('sum-earned').textContent = `+${state.nightEarned} 妖币`;
  document.getElementById('sum-combo').textContent = `x${state.maxComboThisNight}`;
  const elBill = document.getElementById('sum-bill');
  if (elBill) {
    elBill.textContent = `水电灯油 -${facilityUpkeep} · 员工夜薪 -${staffWages}　｜　今晚净赚 ${netProfit >= 0 ? '+' : ''}${netProfit} 妖币`;
  }

  const reviews = [];
  if (state.purifiedBossCount > 0) reviews.push({ who: '金光河神', stars: 5, text: '“洗净千年淤泥浑身轻了八百斤，舒坦得想飞升！满地金元宝老板收好！”' });
  if (state.elegance >= 30) reviews.push({ who: '雪女', stars: 5, text: `“老板亲手布置的汤屋雅致度高达 ${state.elegance}，灯笼屏风配樱花太绝了！”` });
  if (state.caughtTanukiCount > 0) reviews.push({ who: '贪吃狸猫', stars: 4, text: '“老板眼睛太毒了，树叶假钱一眼看穿，下次老实带真钱来吃团子！”' });
  if (state.servedInariCount > 0) reviews.push({ who: '稻荷狐神', stars: 5, text: '“极品抹茶配樱花暖汤，本神极满意，已降下招财祝福！”' });
  if (state.boilerWentCold) reviews.push({ who: '提灯小鬼', stars: 3, text: '“中间水凉得我灯笼芯都打哆嗦啦，幸好老板赶紧添了煤！”' });
  reviews.push({ who: '河童', stars: 5, text: '“晃动刷池子起泡太解压啦！快多摆点长椅和石灯笼呀～”' });

  document.getElementById('review-list').innerHTML = reviews.slice(0, 3).map((r) => `
    <div class="review-item">
      <div class="review-avatar">${getReviewPortrait(r.who)}</div>
      <div class="review-text"><strong>${r.who}：</strong>${r.text}</div>
      <div class="review-stars">${renderPixelStars(r.stars || 5)}</div>
    </div>
  `).join('');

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
  if (elPolicyTagIcon) elPolicyTagIcon.innerHTML = POLICY_ICONS[state.activePolicy.id] || UI_ICONS.leaf;
  if (elPolicyTagText) elPolicyTagText.textContent = state.activePolicy.name;
  elPolicyPill.classList.remove('hidden');

  for (let i = guests.length - 1; i >= 0; i--) {
    if (guests[i].targetTub) guests[i].targetTub.occupant = null;
    if (guests[i].targetTable) guests[i].targetTable.occupant = null;
    removeGuest(guests[i]);
  }
  for (let i = world.puddles.length - 1; i >= 0; i--) world.removePuddle(world.puddles[i]);
  for (const t of world.tubs) {
    t.occupant = null;
    t.dirty = false;
    t.muddyBoss = false;
    t.scrubProgress = 0;
    world.applyTubVisual(t);
  }
  for (const tbl of world.diningTables) {
    tbl.occupant = null;
    tbl.dirty = false;
    world.setTableDishVisual(tbl, null);
  }
  for (const dishId of ['eel', 'fish']) {
    state.grills[dishId] = { active: false, progress: 0, flipped: false, phase: 'idle', alerted: false };
    world.setGrillVisual(dishId, 'idle');
  }
  for (const dishId of ['ramen', 'oden']) {
    state.pots[dishId] = { active: false, stirs: 0, startTime: 0 };
    world.setPotVisual(dishId, false, 0, false);
  }
  state.chopping = { hits: 0, firstHitTime: 0 };
  world.setSushiChopVisual(0, false);
  world.setSakeWarmVisual(false, 0);
  elGrillPill.classList.add('hidden');
  // Place player cleanly at a guaranteed collision-free spot in the spacious 1F bath hall!
  player.pos.set(0.8, 1.58, 1.4);
  player.yaw = 0.35;
  player.pitch = -0.05;
  if (isBlockedOnFloor(player.pos.x, player.pos.z, 1, false)) {
    unstuckPlayer(true);
  }
  if (state.shopStage >= 2) {
    elFloorPill.classList.remove('hidden');
    elFloorPill.textContent = player.pos.y >= world.FLOOR2_Y * 0.5 + 1.0 ? '📍 2F 百鬼食堂' : '📍 1F 汤屋大堂';
  } else {
    elFloorPill.classList.add('hidden');
  }

  elNight.textContent = state.night <= 10 ? `第 ${state.night}/10 晚` : `无尽第 ${state.night} 晚`;
  elCoins.textContent = String(state.coins);
  elStartOverlay.classList.add('hidden');
  elSummaryModal.classList.add('hidden');
  elHireModal.classList.add('hidden');
  elCodexModal.classList.add('hidden');
  elSoundModal.classList.add('hidden');
  hideInspectCard();
  syncAllStationStockVisuals();
  state.coinChimeQueue = [];
  elTopHud.classList.remove('hidden');
  elCrosshairWrap.classList.remove('hidden');
  elBottomStatus.classList.remove('hidden');
  syncTouchModeUI();

  setHeldItem('yuzu', 'normal');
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
  spawnGuest('tanuki');
  const firstTanuki = guests[guests.length - 1];
  if (firstTanuki) firstTanuki.root.position.set(0.5, 0, -7.8);
  spawnGuest('lantern');
  const firstLantern = guests[guests.length - 1];
  if (firstLantern) firstLantern.root.position.set(-0.5, getBridgeY(-13.5), -13.5);
  state.spawnTimer = 8.5;

  sound.ensureContext();
  sound.bellStart();
  sound.startAmbientChimes();
  requestGamePointerLock();
  const diff = getNightDifficulty();
  const paceTip = state.night >= 3 ? ` · 客人耐心节奏 x${diff.patienceDrainMult.toFixed(1)}` : '';
  showBanner(`🏮 ${state.activePolicy.icon} ${state.activePolicy.name}开张${paceTip}！收银记得看清妖币真伪～`, 4.4);
}

// --- UI Button Wiring ---
document.getElementById('btn-start').addEventListener('click', () => { sound.ensureContext(); openPolicyModal(); });
elResetSaveBtn.addEventListener('click', () => { localStorage.removeItem(SAVE_KEY); window.location.reload(); });
document.getElementById('btn-hire').addEventListener('click', openHireModal);
document.getElementById('btn-close-hire').addEventListener('click', closeHireModal);
document.getElementById('btn-x-hire')?.addEventListener('click', closeHireModal);
document.getElementById('btn-goto-decor').addEventListener('click', () => {
  elHireModal.classList.add('hidden');
  enterDecorateMode('decor');
});
document.getElementById('btn-codex').addEventListener('click', openCodexModal);
document.getElementById('btn-close-codex').addEventListener('click', closeCodexModal);
document.getElementById('btn-x-codex')?.addEventListener('click', closeCodexModal);
document.getElementById('btn-sound-picker').addEventListener('click', openSoundModal);
document.getElementById('btn-start-sound').addEventListener('click', openSoundModal);
document.getElementById('btn-close-sound').addEventListener('click', closeSoundModal);
document.getElementById('btn-x-sound')?.addEventListener('click', closeSoundModal);
elSoundMuteSync.addEventListener('click', () => { toggleMute(); });
document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.preset;
    sound.applyStylePreset(preset);
    renderSoundPicker();
    const names = { a: '方案 A · 温润和风', b: '方案 B · 清脆灵动', c: '方案 C · 梦幻治愈' };
    showBanner(`🎵 已一键切换整套「${names[preset] || preset}」音效与音乐！`, 2.4);
  });
});
if (elQualityBtn) elQualityBtn.addEventListener('click', toggleQualityMode);
elFullscreenBtn.addEventListener('click', toggleFullscreen);
elStartFullscreenBtn.addEventListener('click', toggleFullscreen);
syncQualityButton();

// Cleanly silence & close audio when closing/hiding tab so embedded browser panes never hit audio teardown races!
window.addEventListener('pagehide', () => {
  saveProgress();
  sound.shutdown();
});
window.addEventListener('beforeunload', () => {
  saveProgress();
  sound.shutdown();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.suspendForBackground();
  } else {
    lastTime = performance.now();
    sound.resumeFromBackground();
  }
});
document.getElementById('btn-unstuck').addEventListener('click', () => {
  if (state.phase === 'sound') closeSoundModal();
  unstuckPlayer(false);
  if (state.phase === 'playing') requestGamePointerLock();
});
document.addEventListener('fullscreenchange', () => { syncFullscreenButtons(); setTimeout(resizeViewport, 50); });
document.addEventListener('webkitfullscreenchange', () => { syncFullscreenButtons(); setTimeout(resizeViewport, 50); });
document.getElementById('btn-summary-decor').addEventListener('click', () => enterDecorateMode('decor'));
document.getElementById('btn-summary-hire').addEventListener('click', () => {
  elSummaryModal.classList.add('hidden');
  openHireModal();
});
document.getElementById('btn-next-night').addEventListener('click', openPolicyModal);

elDecorBtn.addEventListener('click', () => {
  if (state.phase === 'decorate') exitDecorateMode();
  else if (state.phase === 'playing' || state.phase === 'summary') enterDecorateMode('decor');
});

document.querySelectorAll('.decor-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.decorTab = btn.dataset.tab;
    state.decorPickupMode = false;
    if (state.decorTab === 'decor' || state.decorTab === 'tub' || state.decorTab === 'dining') {
      const first = DECOR_CATALOG.find((d) => d.category === state.decorTab);
      if (first) {
        state.decorSelectedId = first.id;
        rebuildDecorGhost(first.id);
      }
    } else {
      rebuildDecorGhost(null);
    }
    renderDecorDock();
    sound.pickup();
  });
});

document.getElementById('btn-decor-rotate').addEventListener('click', () => {
  state.decorRotY += Math.PI / 2;
  sound.pickup();
});
elDecorPickupBtn.addEventListener('click', () => {
  state.decorPickupMode = !state.decorPickupMode;
  renderDecorDock();
  sound.pickup();
});
document.getElementById('btn-decor-exit').addEventListener('click', exitDecorateMode);

document.getElementById('btn-touch-toggle').addEventListener('click', () => {
  state.touchMode = !state.touchMode;
  if (state.touchMode) exitGamePointerLock();
  syncTouchModeUI();
  syncPointerLockUI();
  showBanner(state.touchMode ? '📱 已开启手机触屏键位预览' : '🖥️ 已切回电脑键鼠模式', 1.8);
});

const btnMute = document.getElementById('btn-mute');
function toggleMute() {
  sound.setMuted(!sound.muted);
  syncMuteButtons();
}
btnMute.addEventListener('click', toggleMute);

// Volume popover button & 3-band volume sliders (HUD + Sound Modal synced)
elVolumeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  sound.ensureContext();
  syncMuteButtons();
  elVolumePopover.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (!elVolumePopover.classList.contains('hidden') && !e.target.closest('.volume-anchor')) {
    elVolumePopover.classList.add('hidden');
  }
});

for (const el of volInputs.master) {
  if (!el) continue;
  el.addEventListener('input', () => {
    sound.ensureContext();
    sound.setMasterVolume(Number(el.value) / 100);
    syncMuteButtons();
  });
}
for (const el of volInputs.bgm) {
  if (!el) continue;
  el.addEventListener('input', () => {
    sound.ensureContext();
    sound.setBgmVolume(Number(el.value) / 100);
    syncMuteButtons();
  });
}
for (const el of volInputs.sfx) {
  if (!el) continue;
  el.addEventListener('input', () => {
    sound.ensureContext();
    sound.setSfxVolume(Number(el.value) / 100);
    syncMuteButtons();
  });
  el.addEventListener('change', () => {
    sound.pickup();
  });
}

syncMuteButtons();
syncFullscreenButtons();

window.addEventListener('resize', resizeViewport);

loadProgress();
syncAllStationStockVisuals();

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
  if (t) { t.root.position.set(1.8, 0, -0.4); t.root.rotation.y = -0.35; t.bubble.visible = false; }
  spawnGuest('lantern');
  const l = guests[guests.length - 1];
  if (l) { l.root.position.set(-1.2, 0, -6.2); l.root.rotation.y = 0.4; l.bubble.visible = false; }
})();

// --- Main Loop ---
let lastTime = performance.now();
let lastClockText = '';
let lastTempPct = -1;
let lastBoilerClogFlag = false;
let lastVignetteClass = '';
function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now / 1000;

  if (state.bannerTimer > 0) {
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) elBanner.classList.add('hidden');
  }

  // Cascading gold-rain chimes timed to the 3D physical coins raining from gods onto the floor!
  for (let i = state.coinChimeQueue.length - 1; i >= 0; i--) {
    state.coinChimeQueue[i].delay -= dt;
    if (state.coinChimeQueue[i].delay <= 0) {
      const ch = state.coinChimeQueue[i];
      state.coinChimeQueue.splice(i, 1);
      sound.coin(ch.big);
    }
  }

  if (state.phase === 'title' || state.phase === 'policy' || (state.phase === 'sound' && state.returnPhase === 'title')) {
    camera.position.set(1.4, 1.75, 4.2);
    camera.lookAt(-2.0, 1.35, -2.8);
  } else if (state.phase === 'decorate') {
    // Walk freely in first-person while peacefully placing & arranging your dream bathhouse!
    updatePlayer(dt);
    updateDecorateRaycast();
  } else if (state.phase === 'playing') {
    updatePlayer(dt);
    updateRaycast();

    if (state.brewing.active) {
      state.brewing.value += dt * 0.85 * state.brewing.dir;
      if (state.brewing.value >= 1) { state.brewing.value = 1; state.brewing.dir = -1; }
      else if (state.brewing.value <= 0) { state.brewing.value = 0; state.brewing.dir = 1; }
      elBrewCursor.style.left = `${Math.round(state.brewing.value * 97)}%`;
      if (state.brewing.itemId === 'sake') {
        world.setSakeWarmVisual(true, state.brewing.value);
      }
    }

    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const mins = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
    const clockStr = `${mins}:${secs}`;
    if (clockStr !== lastClockText) {
      lastClockText = clockStr;
      elClock.textContent = clockStr;
    }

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
    if (tempPct !== lastTempPct || state.boilerClogged !== lastBoilerClogFlag) {
      lastTempPct = tempPct;
      lastBoilerClogFlag = state.boilerClogged;
      elBoilerBar.style.width = `${tempPct}%`;
      elBoilerText.textContent = state.boilerClogged ? '卡壳!' : `${tempPct}%`;
      elBoilerPill.classList.toggle('danger', tempPct < 35 || state.boilerClogged);
    }

    if (state.blessingTimer > 0) {
      state.blessingTimer = Math.max(0, state.blessingTimer - dt);
      elBlessingPill.classList.remove('hidden');
      elBlessingSec.textContent = String(Math.ceil(state.blessingTimer));
    } else {
      elBlessingPill.classList.add('hidden');
    }

    const vigCls = state.blessingTimer > 0 ? 'blessed' : tempPct < 35 ? 'cold' : '';
    if (vigCls !== lastVignetteClass) {
      lastVignetteClass = vigCls;
      elVignette.className = vigCls;
    }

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

    updateGrills(dt);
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
  if (qualityMode === 'bloom') {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(animate);

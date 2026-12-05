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
import { sound, SOUND_CATEGORIES, SOUND_VARIANTS, SOUND_PRESETS } from './audio.js';
import {
  STAFF_DEPTS,
  STAFF_ROSTER,
  STAFF_MAP,
  STAFF_MAX_LEVEL,
  UTILITY_UPGRADES,
  getDeptSlotCap,
  getStaffUpgradeCost,
  getStaffNightWage,
  getStaffStatSummary,
} from './staffCatalog.js';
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
const SAVE_KEY = 'yokai_bathhouse_save_v4';
try {
  // Fresh reset from legacy v3 save so players experience the new Guided Trial Night from scratch!
  localStorage.removeItem('yokai_bathhouse_save_v3');
} catch {}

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

// Legacy SHOP_CATALOG replaced by dedicated ./staffCatalog.js (12 Yokai Staff Lv.1-10 + Utility Equipment)!

// --- Three.js Renderer, Shadows, EnvMap, Smart Fullscreen Scaling & First-Person Camera ---
const QUALITY_STORAGE_KEY = 'yokai_bathhouse_quality_v2';
const TOUCH_MODE_STORAGE_KEY = 'yokai_bathhouse_touch_mode_v2';
const TOUCH_SENS_STORAGE_KEY = 'yokai_bathhouse_touch_sens_v1';
const TOUCH_AUTOSPRINT_KEY = 'yokai_bathhouse_autosprint_v1';

function isTouchPrimaryDevice() {
  const coarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const fine = Boolean(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  const hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
  return coarse || (hasTouch && !fine);
}

const touchPrimaryDevice = isTouchPrimaryDevice();
let savedTouchPref = 'auto';
let savedTouchSens = 1.0;
let savedTouchAutoSprint = true;
let qualityMode = 'smooth';
try {
  // Clear legacy v1 preview/quality flags so desktop PCs default cleanly to smooth 60 FPS + keyboard/mouse!
  localStorage.removeItem('yokai_bathhouse_touch_mode_v1');
  localStorage.removeItem('yokai_bathhouse_quality_v1');
  if (localStorage.getItem(QUALITY_STORAGE_KEY) === 'bloom') qualityMode = 'bloom';
  if (touchPrimaryDevice) {
    const tp = localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
    if (tp === 'on' || tp === 'off' || tp === 'auto') savedTouchPref = tp;
  }
  const ts = parseFloat(localStorage.getItem(TOUCH_SENS_STORAGE_KEY));
  if (Number.isFinite(ts) && ts >= 0.5 && ts <= 2.0) savedTouchSens = ts;
  const tas = localStorage.getItem(TOUCH_AUTOSPRINT_KEY);
  if (tas === '0') savedTouchAutoSprint = false;
} catch {
  // Ignore storage errors
}

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = false;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
let bathhouseEnvMap = null;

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

function getViewportSize() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
  const h = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
  return { w, h };
}

function computeAdaptiveDpr(w, h) {
  const rawDpr = window.devicePixelRatio || 1;
  const isCompactPhone = Math.min(w, h) <= 520;
  // Cap framebuffer pixel budget so Phones, Tablets & 1080p/2K/4K Fullscreen lock smoothly to 60 FPS!
  const pixelBudget = isCompactPhone
    ? (qualityMode === 'bloom' ? 680_000 : 840_000)
    : (qualityMode === 'bloom' ? 860_000 : 960_000);
  const budgetDpr = Math.sqrt(pixelBudget / Math.max(1, w * h));
  const maxDpr = isCompactPhone
    ? (qualityMode === 'bloom' ? 1.2 : 1.35)
    : (qualityMode === 'bloom' ? 1.0 : 1.05);
  return Math.max(0.5, Math.min(rawDpr, maxDpr, budgetDpr));
}

function applyRenderViewport() {
  const { w, h } = getViewportSize();
  const dpr = computeAdaptiveDpr(w, h);
  const aspect = w / h;
  // Adapt camera FOV cleanly across 20:9 wide phones, 16:9 screens, and 4:3 tablets!
  camera.fov = aspect >= 1.95 ? 62 : aspect <= 1.48 ? 70 : 66;
  camera.aspect = aspect;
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

function requestShadowRefresh() {
  if (qualityMode === 'bloom' && renderer.shadowMap.enabled) {
    renderer.shadowMap.needsUpdate = true;
  }
}

function applyGraphicsQuality() {
  const isBloom = qualityMode === 'bloom';
  renderer.shadowMap.enabled = isBloom;
  renderer.shadowMap.autoUpdate = false;
  if (isBloom) {
    if (!bathhouseEnvMap) bathhouseEnvMap = createBathhouseEnvMap(renderer);
    scene.environment = bathhouseEnvMap;
    renderer.shadowMap.needsUpdate = true;
  } else {
    scene.environment = null;
  }
  world.setGraphicsMode(qualityMode);
}
applyGraphicsQuality();

window.__yokaiStats = () => ({
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  geometries: renderer.info.memory.geometries,
  programs: renderer.info.programs ? renderer.info.programs.length : 0,
  drawW: renderer.domElement.width,
  drawH: renderer.domElement.height,
  dpr: Number(renderer.getPixelRatio().toFixed(3)),
  qualityMode,
  shadowEnabled: renderer.shadowMap.enabled,
  envEnabled: Boolean(scene.environment),
});

// --- DOM References ---
const elTopHud = document.getElementById('top-hud');
const elNight = document.getElementById('hud-night');
const elClock = document.getElementById('hud-clock');
const elPolicyPill = document.getElementById('pill-policy');
const elPolicyTagIcon = document.getElementById('policy-tag-icon');
const elPolicyTagText = document.getElementById('policy-tag-text');
const elFloorPill = document.getElementById('pill-floor');
const elBowlsPill = document.getElementById('pill-bowls');
const elGrillPill = document.getElementById('pill-grill');
const elCrossAlertPill = document.getElementById('pill-cross-alert');
const elPauseBtn = document.getElementById('btn-pause');
const elPauseModal = document.getElementById('pause-modal');
const elPauseSubtitle = document.getElementById('pause-subtitle');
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
const elInspectAcceptBtn = document.getElementById('btn-inspect-accept');
const elInspectExposeBtn = document.getElementById('btn-inspect-expose');
const elTouchExposeBtn = document.getElementById('touch-expose');
const elTouchInteractBtn = document.getElementById('touch-interact');
const elTouchInteractLabel = document.getElementById('touch-interact-label');
const elTouchSprintBtn = document.getElementById('touch-sprint');
const elTouchDropBtn = document.getElementById('touch-drop');
const elTouchRotateBtn = document.getElementById('touch-rotate');
const elTouchPickupBtn = document.getElementById('touch-pickup');
const elRotateOverlay = document.getElementById('rotate-overlay');
const elLockLandscapeBtn = document.getElementById('btn-lock-landscape');
const elStartControlHint = document.getElementById('start-control-hint');
const elTouchSensSlider = document.getElementById('touch-sens-slider');
const elTouchSensVal = document.getElementById('touch-sens-val');
const elAutoSprintBtn = document.getElementById('btn-autosprint-toggle');
const elAutoSprintLabel = document.getElementById('autosprint-toggle-label');
const elBottomStatus = document.getElementById('bottom-status');
const elHeldIcon = document.getElementById('held-icon');
const elHeldName = document.getElementById('held-name');
const elStaminaFill = document.getElementById('stamina-fill');
const elPcTips = document.getElementById('pc-tips');
const elVignette = document.getElementById('temp-vignette');
const elTouchControls = document.getElementById('touch-controls');
const elStartOverlay = document.getElementById('start-overlay');
const elStartSkipTutBtn = document.getElementById('btn-start-skip-tut');
const elResetSaveBtn = document.getElementById('btn-reset-save');
const elTutHud = document.getElementById('tutorial-hud');
const elTutTagLabel = document.getElementById('tut-tag-label');
const elTutStepBadge = document.getElementById('tut-step-badge');
const elTutCompass = document.getElementById('tut-compass');
const elTutTitle = document.getElementById('tut-title');
const elTutDesc = document.getElementById('tut-desc');
const elTutPips = document.getElementById('tut-pips');
const elTutSkipBtn = document.getElementById('btn-tut-skip');
const elTutDoneModal = document.getElementById('tutorial-done-modal');
const elTutFinishStartBtn = document.getElementById('btn-tut-finish-start');
const elReplayTutBtn = document.getElementById('btn-replay-tutorial');
const elPolicyModal = document.getElementById('policy-modal');
const elPolicyGrid = document.getElementById('policy-grid');
const elPolicyBadge = document.getElementById('policy-night-badge');
const elHireModal = document.getElementById('hire-modal');
const elHireCoins = document.getElementById('hire-coins');
const elHireList = document.getElementById('hire-list');
const elStaffSlotsBar = document.getElementById('staff-slots-bar');
const elStaffDeptTabs = document.getElementById('staff-dept-tabs');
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
const elDecorElegBtn = document.getElementById('decor-eleg-progress');
const elDecorElegLabel = document.getElementById('decor-eleg-label');
const elDecorElegHint = document.getElementById('decor-eleg-hint');
const elDecorElegFill = document.getElementById('decor-eleg-fill');
const elDecorUndoBtn = document.getElementById('btn-decor-undo');
const elSummaryRestockText = document.getElementById('summary-restock-text');
const elSummaryRestockBtn = document.getElementById('btn-summary-restock');
const elSaveCodeInput = document.getElementById('save-code-input');
const elSaveCodeMsg = document.getElementById('save-code-msg');
const elExportSaveBtn = document.getElementById('btn-export-save');
const elImportSaveBtn = document.getElementById('btn-import-save');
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
  staffLevels: Object.fromEntries(STAFF_ROSTER.map((s) => [s.id, 0])),
  activeStaff: { bath: [], kitchen: [], hall: [] },
  staffDeptFilter: 'all',
  cleanBowls: 8,
  dirtySinkBowls: 0,
  sinkWashProgress: 0,
  cookGuardUntil: 0,
  lastStirAt: 0,
  lastChopAt: 0,
  lastNoBowlAlertAt: 0,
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
  lastPlacedDecorUid: null,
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
  touchMode: touchPrimaryDevice ? (savedTouchPref !== 'off') : false,
  touchSensitivity: savedTouchSens,
  touchAutoSprint: savedTouchAutoSprint,
  bannerTimer: 0,
  brewing: { active: false, itemId: null, value: 0, dir: 1 },
  tutorialCompleted: false,
  secondFloorGuided: false,
  tutorial: {
    active: false,
    isReplay: false,
    step: 0,
    kappa: null,
    tanuki: null,
    boilerDone: false,
    beaconPos: new THREE.Vector3(),
  },
  guide2F: {
    active: false,
    step: 0,
  },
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
    'icon-btn-pause': UI_ICONS.pause,
    'icon-btn-settings': UI_ICONS.gear,
    'hud-bolt-icon': UI_ICONS.bolt,
    'icon-decor-rotate': UI_ICONS.rotate,
    'icon-decor-pickup': UI_ICONS.pickup,
    'icon-decor-undo': UI_ICONS.undo,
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

  if (elDecorElegLabel && elDecorElegHint && elDecorElegFill) {
    const nextStage = SHOP_STAGES.find((st) => st.stage === state.shopStage + 1);
    if (nextStage) {
      const targetEl = Math.max(1, nextStage.minElegance);
      const pct = Math.min(100, Math.round((state.elegance / targetEl) * 100));
      const met = state.elegance >= nextStage.minElegance;
      elDecorElegLabel.textContent = `🌸 雅致 ${state.elegance}/${nextStage.minElegance}`;
      elDecorElegHint.textContent = met
        ? `已达标！点去扩建「${nextStage.name}」→`
        : `距「${nextStage.name}」还差 ${nextStage.minElegance - state.elegance}`;
      elDecorElegFill.style.width = `${pct}%`;
      elDecorElegBtn?.classList.toggle('ready', met);
    } else {
      const bonusPct = Math.min(30, Math.floor(state.elegance / 10) * 2);
      elDecorElegLabel.textContent = `🌸 雅致 ${state.elegance}（满级规模）`;
      elDecorElegHint.textContent = `全店收益加成 +${bonusPct}%`;
      elDecorElegFill.style.width = '100%';
      elDecorElegBtn?.classList.add('ready');
    }
  }
  if (elDecorUndoBtn) {
    const hasUndo = Boolean(state.lastPlacedDecorUid && world.placedDecorItems.some((it) => it.uid === state.lastPlacedDecorUid));
    elDecorUndoBtn.disabled = !hasUndo;
  }
}

// --- Persistence (localStorage Auto-Save + Portable Save Code Export/Import!) ---
let resettingSave = false;
function buildSavePayload() {
  return {
    night: state.night,
    coins: state.coins,
    owned: Array.from(state.owned),
    staffLevels: state.staffLevels,
    activeStaff: state.activeStaff,
    servedStats: state.servedStats,
    souvenirs: Array.from(state.souvenirs),
    shopStage: state.shopStage,
    floorSkin: state.floorSkin,
    wallSkin: state.wallSkin,
    ownedFloorSkins: Array.from(state.ownedFloorSkins),
    ownedWallSkins: Array.from(state.ownedWallSkins),
    decorBag: state.decorBag,
    stock: state.stock,
    tutorialCompleted: state.tutorialCompleted,
    secondFloorGuided: state.secondFloorGuided,
    placedLayout: world.placedDecorItems.map((it) => ({
      uid: it.uid,
      defId: it.defId,
      x: it.x,
      y: it.y,
      z: it.z,
      rotY: it.rotY,
    })),
  };
}

function encodeSaveCode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return 'YOKAI1:' + btoa(bin);
}

function decodeSaveCode(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return null;
  let jsonStr = txt;
  if (txt.startsWith('YOKAI1:')) {
    const bin = atob(txt.slice(7).replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    jsonStr = new TextDecoder().decode(bytes);
  }
  const data = JSON.parse(jsonStr);
  if (!data || typeof data !== 'object') return null;
  if (typeof data.night !== 'number' || !Number.isFinite(data.night) || data.night < 1 || data.night > 9999) return null;
  if (typeof data.coins !== 'number' || !Number.isFinite(data.coins) || data.coins < 0) return null;
  return data;
}

function saveProgress() {
  if (resettingSave || state.tutorial.active) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(buildSavePayload()));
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
    state.tutorialCompleted = Boolean(data.tutorialCompleted);
    state.secondFloorGuided = Boolean(data.secondFloorGuided);
    state.coins = Math.max(0, data.coins ?? 60);
    state.owned = new Set(data.owned || []);
    const freshLevels = Object.fromEntries(STAFF_ROSTER.map((s) => [s.id, 0]));
    const freshActive = { bath: [], kitchen: [], hall: [] };
    if (data.staffLevels && typeof data.staffLevels === 'object') {
      for (const s of STAFF_ROSTER) {
        freshLevels[s.id] = Math.max(0, Math.min(STAFF_MAX_LEVEL, Number(data.staffLevels[s.id]) || 0));
      }
      if (data.activeStaff && typeof data.activeStaff === 'object') {
        for (const d of STAFF_DEPTS) {
          const cap = getDeptSlotCap(d.id, Math.max(1, Math.min(4, data.shopStage || 1)));
          const arr = Array.isArray(data.activeStaff[d.id]) ? data.activeStaff[d.id] : [];
          freshActive[d.id] = arr.filter((id) => STAFF_MAP[id]?.dept === d.id && freshLevels[id] > 0).slice(0, cap);
        }
      }
    } else if (data.workerLevels && typeof data.workerLevels === 'object') {
      // Generously migrate legacy Lv.1-3 staff saves into new Lv.1-10 system (1->1, 2->5, 3->10!)
      const stageForCap = Math.max(1, Math.min(4, data.shopStage || 1));
      for (const [role, oldLv] of Object.entries(data.workerLevels)) {
        if (!STAFF_MAP[role] || !oldLv) continue;
        const newLv = oldLv >= 3 ? 10 : oldLv === 2 ? 5 : 1;
        freshLevels[role] = newLv;
        const deptId = STAFF_MAP[role].dept;
        if (freshActive[deptId].length < getDeptSlotCap(deptId, stageForCap)) {
          freshActive[deptId].push(role);
        }
      }
    }
    state.staffLevels = freshLevels;
    state.activeStaff = freshActive;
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
    requestShadowRefresh();
    syncAllWorkers();
    state.cleanBowls = getMaxBowls();
    state.dirtySinkBowls = 0;
    syncDishSinkUI(false);
    for (const sid of state.souvenirs) {
      world.unlockSouvenirVisual(sid, false);
    }

    recalcElegance();
    elCoins.textContent = String(state.coins);
    const startLabel = document.getElementById('btn-start')?.querySelector('span:last-child');
    if (startLabel) {
      startLabel.textContent = state.tutorialCompleted
        ? `继续第 ${state.night} 晚经营`
        : '开始试营业新手教学（约 1 分钟）';
    }
    if (elStartSkipTutBtn) {
      elStartSkipTutBtn.textContent = state.tutorialCompleted ? '🎓 重玩试营业教学' : '跳过教学直接开张';
    }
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
  const checkoutWaitSec = Math.max(15, (24 - (n - 1) * 1.0) / chillMult);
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
  if (hasMastery('foxClerk')) bonus += 0.22;
  const darumaLv = getDeployedLevel('darumaBouncer');
  if (darumaLv > 0) bonus += 0.04 + darumaLv * 0.02; // Lv.1 +6% -> Lv.10 +24%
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
    elHeldName.textContent = state.touchMode
      ? '空手（对准脏池滑屏或长按互动刷洗）'
      : '空手（对准脏池/洗碗池晃动即可刷）';
  } else {
    const qPrefix = quality === 'perfect' ? '极品 · ' : '';
    const isCookedDish = DISH_IDS.includes(itemId);
    elHeldName.textContent = isCookedDish
      ? state.touchMode
        ? `✅ ${qPrefix}${ITEM_LABELS[itemId]}（端给二楼客人）`
        : `✅ ${qPrefix}${ITEM_LABELS[itemId]}（端给二楼客人 · Q放下）`
      : `${qPrefix}${ITEM_LABELS[itemId]}`;
  }
  if (elTouchDropBtn) {
    elTouchDropBtn.classList.toggle('empty', !itemId);
  }
}

function dropHeldItemSafely() {
  if (!state.heldItem) return;
  const oldId = state.heldItem;
  if (DISH_IDS.includes(oldId)) {
    state.cleanBowls = Math.min(getMaxBowls(), state.cleanBowls + 1);
    if (SUPPLY_CATALOG[oldId]) {
      state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
      syncStationStock(oldId);
    }
    syncDishSinkUI(false);
    showBanner(`↩️ 已放下「${ITEM_LABELS[oldId]}」，干净碗盘和食材已自动归位！`, 1.8);
  } else if (SUPPLY_CATALOG[oldId]) {
    state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
    syncStationStock(oldId);
  }
  setHeldItem(null);
  sound.pickup();
}

// --- Dave-the-Diver Staff Helpers & 2F Dish Bowl Inventory Helpers ---
function isStaffDeployed(staffId) {
  const emp = STAFF_MAP[staffId];
  if (!emp) return false;
  return (state.activeStaff[emp.dept] || []).includes(staffId);
}

function getDeployedLevel(staffId) {
  if (!isStaffDeployed(staffId)) return 0;
  return state.staffLevels[staffId] || 0;
}

function hasMastery(staffId) {
  return getDeployedLevel(staffId) >= STAFF_MAX_LEVEL;
}

function getMaxBowls() {
  return 8 + (state.owned.has('dishRack') ? 4 : 0) + (hasMastery('blackCatWasher') ? 6 : 0);
}

function syncDishSinkUI(isWashing = false) {
  const maxB = getMaxBowls();
  state.cleanBowls = Math.max(0, Math.min(maxB, state.cleanBowls));
  state.dirtySinkBowls = Math.max(0, state.dirtySinkBowls);
  world.setDishSinkVisual(state.cleanBowls, maxB, state.dirtySinkBowls, state.sinkWashProgress, isWashing);
  if (!elBowlsPill) return;
  const on2F = player.pos.y >= world.FLOOR2_Y * 0.5 + 1.0;
  const shouldShow = state.shopStage >= 2 && (on2F || state.cleanBowls <= 2 || state.dirtySinkBowls > 0);
  elBowlsPill.classList.toggle('hidden', !shouldShow);
  elBowlsPill.classList.remove('warn', 'empty');
  if (state.cleanBowls <= 0) {
    elBowlsPill.classList.add('empty');
    elBowlsPill.textContent = state.dirtySinkBowls > 0 ? `⚠️ 没碗了！待洗 ${state.dirtySinkBowls}` : '⚠️ 没净碗！去收桌洗碗';
  } else if (state.cleanBowls <= 2 || state.dirtySinkBowls >= 3) {
    elBowlsPill.classList.add('warn');
    elBowlsPill.textContent = `🍽️ 净碗 ${state.cleanBowls}/${maxB}${state.dirtySinkBowls > 0 ? ` · 待洗 ${state.dirtySinkBowls}` : ''}`;
  } else {
    elBowlsPill.textContent = `🍽️ 净碗 ${state.cleanBowls}/${maxB}${state.dirtySinkBowls > 0 ? ` · 待洗 ${state.dirtySinkBowls}` : ''}`;
  }
}

function tryConsumeCleanBowl(silent = false) {
  // Owl Master Lv.10 Mastery: 50% chance to plate in bespoke lacquer box without using a clean bowl!
  if (hasMastery('owlSushi') && Math.random() < 0.5) {
    if (!silent) showBanner('🦉 枭老师傅「漆盒免碗」触发！本道菜不消耗干净碗盘！', 2.0);
    return true;
  }
  if (state.cleanBowls <= 0) return false;
  state.cleanBowls = Math.max(0, state.cleanBowls - 1);
  syncDishSinkUI(false);
  return true;
}

function addDirtyBowlToSink(count = 1) {
  state.dirtySinkBowls += count;
  syncDishSinkUI(false);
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
  } else if (state.decorTab === 'equip') {
    for (const eq of UTILITY_UPGRADES) {
      const owned = state.owned.has(eq.id);
      const locked = Boolean(eq.requiresSecondFloor && state.shopStage < 2);
      const canBuy = !owned && !locked && state.coins >= eq.cost;
      const card = document.createElement('button');
      card.className = `decor-card wide ${owned ? 'unlocked' : canBuy ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="decor-card-mid" style="margin-bottom:4px;">
          <div class="decor-thumb">${STAFF_PORTRAITS[eq.id] || UI_ICONS.coin}</div>
          <div style="flex:1;min-width:0;">
            <div class="decor-card-title" style="text-align:left;">${eq.title}</div>
            <div class="decor-card-meta">${eq.desc}</div>
          </div>
        </div>
        <div class="decor-card-price ${owned ? 'free' : ''}">
          ${owned ? '已装备生效' : locked ? '需先开启二楼' : `<span class="btn-ic">${UI_ICONS.coin}</span><span>${eq.cost} 妖币</span>`}
        </div>
      `;
      card.addEventListener('click', () => {
        if (owned) return;
        if (locked) {
          showBanner('🏗️ 先在「店铺扩建」开启二楼百鬼食堂，才能装双层碗盘架哦！', 2.8);
          return;
        }
        if (state.coins < eq.cost) {
          sound.teaMiss();
          showBanner(`🪙 妖币不够！还差 ${eq.cost - state.coins} 妖币`, 2.2);
          return;
        }
        state.coins -= eq.cost;
        state.owned.add(eq.id);
        elCoins.textContent = String(state.coins);
        elHireCoins.textContent = String(state.coins);
        sound.bellStart();
        if (eq.id === 'bigBoiler') {
          state.boilerTemp = 100;
          showBanner('🔥 紫铜保温大锅炉升级完成，水温更稳更暖啦！', 3.0);
        } else if (eq.id === 'dishRack') {
          state.cleanBowls = Math.min(getMaxBowls(), state.cleanBowls + 4);
          syncDishSinkUI(false);
          showBanner('🍽️ 双层桧木碗盘架装好啦！二楼干净碗盘上限 +4 只！', 3.0);
        } else {
          showBanner('👟 换上轻便草鞋，跑腿速度飞起！', 2.6);
        }
        saveProgress();
        renderDecorDock();
      });
      elDecorRow.appendChild(card);
    }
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
        requestShadowRefresh();
        syncAllWorkers();
        syncDishSinkUI(false);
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
  document.body.classList.add('decorating');
  syncTouchModeUI();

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
  showBanner(
    state.touchMode
      ? '🪑 已进入装修模式（营业计时暂停）：左手走动、右手滑屏瞄准，点「摆放 / 旋转 / 收回」即可布置！'
      : '🪑 已进入自由装修模式（营业计时已暂停）：对准地面摆家具，按 R 旋转，按 X 收回重摆！',
    3.6
  );
}

function exitDecorateMode() {
  if (decorGhost) {
    scene.remove(decorGhost);
    decorGhost = null;
  }
  decorGhostDefId = null;
  decorAimedPlacedUid = null;
  elDecorDock.classList.add('hidden');
  document.body.classList.remove('decorating');
  elDecorBtn.classList.remove('active');
  if (elDecorBtnLabel) elDecorBtnLabel.textContent = '装修扩建';
  hoverLookReady = false;

  if (state.returnPhase === 'summary' || state.timeLeft <= 0) {
    state.phase = 'summary';
    renderSummaryRestockBar();
    elSummaryModal.classList.remove('hidden');
    elTouchControls.classList.add('hidden');
    syncPointerLockUI();
  } else if (state.returnPhase === 'paused') {
    openPauseModal(true);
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
        elActionHint.textContent = state.touchMode
          ? `📦 点「收回」把「${def?.name || '家具'}」收进背包（免费重摆）`
          : `📦 左键/E 收回「${def?.name || '家具'}」到背包（免费重摆）`;
        elActionHint.classList.remove('hidden');
        updateTouchActionButtons();
        return;
      }
    }
    decorAimedPlacedUid = null;
    elCrosshair.classList.remove('active');
    elActionHint.textContent = '📦 对准你摆过的任意家具或新增汤池即可收回重摆';
    elActionHint.classList.remove('hidden');
    updateTouchActionButtons();
    return;
  }

  // Placement ghost mode (when on decor, tub, or dining tab)
  if (state.decorTab !== 'decor' && state.decorTab !== 'tub' && state.decorTab !== 'dining') {
    if (decorGhost) decorGhost.visible = false;
    elCrosshair.classList.remove('active');
    elActionHint.classList.add('hidden');
    updateTouchActionButtons();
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
      ? state.touchMode
        ? `✅ 点「摆放」放下「${def.name}」${inBag > 0 ? '（用背包免费）' : `（🪙${def.cost}妖币）`}`
        : `✅ 左键/E 摆放「${def.name}」${inBag > 0 ? '（用背包免费）' : `（🪙${def.cost}妖币）`} · R 旋转`
      : invalidMsg;
    elActionHint.classList.remove('hidden');
  } else {
    decorGhostValid = false;
    if (decorGhost) decorGhost.visible = false;
    elCrosshair.classList.remove('active');
    elActionHint.textContent = '🪑 把准星对准一楼或二楼木地板摆放家具/餐桌';
    elActionHint.classList.remove('hidden');
  }
  updateTouchActionButtons();
}

function undoLastPlacedDecor() {
  if (!state.lastPlacedDecorUid) return;
  const res = world.removeDecorItem(state.lastPlacedDecorUid);
  if (res?.blocked) {
    showBanner(`⏳ ${res.reason}`, 2.4);
    sound.teaMiss();
    return;
  }
  if (res?.removed) {
    requestShadowRefresh();
    state.decorBag[res.defId] = (state.decorBag[res.defId] || 0) + 1;
    state.lastPlacedDecorUid = null;
    recalcElegance();
    saveProgress();
    renderDecorDock();
    sound.pickup();
    showBanner(`↩️ 已撤销刚摆的「${getDecorDef(res.defId)?.name}」并放回背包（免费重摆）！`, 2.2);
  } else {
    state.lastPlacedDecorUid = null;
    updateDecorQuotaText();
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
      requestShadowRefresh();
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
  state.lastPlacedDecorUid = uid;
  requestShadowRefresh();
  world.spawnScrubBubbles(decorGhostPos.x, decorGhostPos.y + 0.7, decorGhostPos.z, 0xffe066, 12);
  sound.cleanSparkle();
  recalcElegance();
  saveProgress();
  renderDecorDock();
  showBanner(`✨ 摆好了「${def.name}」！雅致度 +${def.elegance}（当前 ${state.elegance}）`, 2.2);
  if (state.tutorial.active && state.tutorial.step === 7) {
    finishTutorial(true);
  }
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
    diningMaxWait: 48,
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
  guest.diningMaxWait = Math.max(38, 52 - (state.night - 1) * 1.1);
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
  const chefTitle = typeof byChef === 'string' ? byChef : '二楼大厨';
  showBanner(
    byChef
      ? `👨‍🍳 ${chefTitle}给二楼「${guest.def.name}」端上了「${quality === 'perfect' ? '极品·' : ''}${dishDef.name}」！`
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
  // Dispose per-guest CanvasTexture & SpriteMaterial to prevent GPU memory growth over endless nights!
  if (guest.bubble) {
    if (guest.bubble.userData?.tex) guest.bubble.userData.tex.dispose();
    if (guest.bubble.material) guest.bubble.material.dispose();
  }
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
      if (state.tutorial.active && state.tutorial.step === 5) advanceTutorialStep(6);
      return;
    }
    // During tutorial fake-coin lesson, give a friendly retry instead of ending the step!
    if (state.tutorial.active && state.tutorial.step === 5) {
      sound.teaMiss();
      world.spawnLeafBurst(guest.root.position.x, guest.root.position.y, guest.root.position.z, 8);
      showBanner(
        state.touchMode
          ? '🍃 差点被骗啦！看清上面长着绿叶脉和叶柄，再来一次点「拆穿假钱」抓它现行！'
          : '🍃 差点被骗啦！看清上面长着绿叶脉和叶柄，再来一次按 右键 / R（或点拆穿）抓它现行！',
        3.8
      );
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
    if (state.tutorial.active && state.tutorial.step === 4) {
      sound.teaMiss();
      showBanner(
        state.touchMode
          ? '😅 河童递的是闪亮真金「汤」币哦！再来一次点「收钱」结账吧～'
          : '😅 河童递的是闪亮真金「汤」币哦！再来一次按 左键 / E 收钱结账吧～',
        3.4
      );
      return;
    }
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
  let earned = addCoins(pay, isFoxGod ? null : guest.root.position);
  if (hasMastery('darumaBouncer') && Math.random() < 0.45) {
    earned += addCoins(28, guest.root.position);
    showBanner(`🎎 达摩大管家「黄金雨招福」触发！额外爆出 +28 金元宝！`, 2.2);
  }
  if (state.tutorial.active && state.tutorial.step === 4 && guest === state.tutorial.kappa) {
    advanceTutorialStep(5);
  }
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
        const foodieRate = getDeployedLevel('manekiHost') > 0 ? 0.46 : 0.24;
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
          if (hasMastery('tanukiPorter')) drain *= 0.80;
          if (hasMastery('yukiAttendant')) drain *= 0.65;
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
        g.patience = Math.max(0, g.patience - dt * (g.def.coldSensitive ? 0.125 : 0.065) * diff.patienceDrainMult);
        updateBubbleSprite(g.bubble, { icon: '🥶', label: '水凉啦!', progress: g.patience, border: '#66c2ff', barColor: '#66c2ff' });
      } else {
        g.body.position.x = 0;
        g.body.position.y = Math.sin(elapsed * 2.4 + g.walkPhase) * 0.04;
        if (!state.tutorial.active) {
          const waitingForService = !g.herbSatisfied || (g.snackRequested && !g.snackSatisfied);
          g.soakTimer += dt * (waitingForService ? 0.96 * Math.min(1.55, 0.92 + diff.patienceDrainMult * 0.22) : 1.32);
        }

        if (!g.herbSatisfied) {
          const herbIcon = g.wantedHerb === 'yuzu' ? '🍋' : g.wantedHerb === 'mugwort' ? '🌿' : g.wantedHerb === 'elixir' ? '🟣' : '🌸';
          const herbRem = state.tutorial.active ? 1 : Math.max(0, 1 - g.soakTimer / Math.max(1, g.soakDuration));
          const herbCol = herbRem < 0.25 ? '#ff5e4d' : '#ffd052';
          updateBubbleSprite(g.bubble, { icon: herbIcon, label: `要${HERB_STYLES[g.wantedHerb].name}`, progress: herbRem, border: herbCol, barColor: herbCol });
        } else if (g.wantedSnack && !g.snackSatisfied && (g.snackRequested || g.soakTimer > g.soakDuration * 0.34)) {
          g.snackRequested = true;
          const snackIcon = g.wantedSnack === 'milk' ? '🥛' : g.wantedSnack === 'dango' ? '🍡' : g.wantedSnack === 'matcha' ? '🍵' : '🧺';
          const snackRem = state.tutorial.active ? 1 : Math.max(0, 1 - (g.soakTimer - g.soakDuration * 0.34) / Math.max(1, g.soakDuration * 0.66));
          const snackCol = snackRem < 0.25 ? '#ff5e4d' : '#ff96c5';
          updateBubbleSprite(g.bubble, { icon: snackIcon, label: `要${ITEM_LABELS[g.wantedSnack]}`, progress: snackRem, border: snackCol, barColor: snackCol });
        } else {
          updateBubbleSprite(g.bubble, { icon: '♨️', label: '泡澡中', progress: Math.min(1, g.soakTimer / Math.max(1, g.soakDuration)), border: '#63e688', barColor: '#63e688' });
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
        g.checkoutMaxWait = state.tutorial.active ? 999 : diff.checkoutWaitSec;
        g.checkoutTimer = g.checkoutMaxWait;
        if (!state.tutorial.active) {
          // NO SPOILERS! Tanuki may slip a fake leaf coin — player must inspect the coin visually!
          const fakeRate = state.activePolicy?.id === 'tanuki_prank' ? Math.max(g.def.fakeCoinChance, 0.72) : Math.max(g.def.fakeCoinChance, g.kind === 'tanuki' ? 0.55 : 0);
          if (fakeRate > 0 && Math.random() < fakeRate) {
            g.fakeCoinActive = true;
            g.fakeCoinVariant = Math.floor(Math.random() * 3);
            g.fakeLeafTellCd = 1.0;
          }
        }
      }
    } else if (g.state === 'checkout') {
      if (!state.tutorial.active) g.checkoutTimer -= dt;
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
      const waiterCalm = getDeployedLevel('manekiHost') > 0 ? 0.68 : 1.0;
      // Generous 2F dining patience curve so juggling 1F + stairs + dishwashing + grilling feels fun, never impossible!
      const diningDrainRate = (0.78 + Math.max(0, diff.patienceDrainMult - 1) * 0.18) * waiterCalm;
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
        if (hasMastery('chef')) mealPay = Math.round(mealPay * 1.20);
        if (hasMastery('manekiHost')) mealPay = Math.round(mealPay * 1.28);
        if (hasMastery('shibaGrill')) mealPay += 18;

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

// --- Dave-the-Diver Dynamic Multi-Slot Yokai Staff Spawner & 12-Character AI ---
function clearAllWorkers() {
  for (const w of workers) {
    if (w.root) scene.remove(w.root);
  }
  workers.length = 0;
}

function syncAllWorkers() {
  clearAllWorkers();
  const deployed = [
    ...(state.activeStaff.bath || []),
    ...(state.activeStaff.kitchen || []),
    ...(state.activeStaff.hall || []),
  ];
  let kitchenIdx = 0;
  let hallIdx = 0;
  for (const staffId of deployed) {
    const emp = STAFF_MAP[staffId];
    if (!emp || (state.staffLevels[staffId] || 0) <= 0) continue;
    if (emp.requiresSecondFloor && state.shopStage < 2) continue;

    if (staffId === 'soot') {
      for (let k = 0; k < 2; k++) {
        const visual = buildWorkerMesh('soot');
        visual.root.position.set(5.4 + k * 0.65, 0, -1.8 - k * 0.6);
        scene.add(visual.root);
        workers.push({
          role: 'soot',
          staffId: 'soot',
          ...visual,
          phase: k * 2.1,
          workCooldown: k * 0.9,
          homeOffset: k * 0.7,
        });
      }
      continue;
    }

    const visual = buildWorkerMesh(emp.visual || staffId);
    let slotIdx = 0;
    if (staffId === 'frog') visual.root.position.set(-2.6, 0, 0.6);
    else if (staffId === 'foxClerk') {
      visual.root.position.copy(world.foxClerkPos);
      visual.root.rotation.y = 0;
    } else if (staffId === 'tanukiPorter') {
      visual.root.position.set(1.6, 0, -4.8);
    } else if (staffId === 'yukiAttendant') {
      visual.root.position.set(-2.4, 0, -3.6);
    } else if (staffId === 'darumaBouncer') {
      visual.root.position.set(-1.9, 0, -7.8);
      visual.root.rotation.y = Math.PI;
    } else if (emp.dept === 'kitchen') {
      slotIdx = kitchenIdx++;
      const pos = slotIdx === 0 ? world.kitchenChefPos : world.kitchenChefPos2;
      visual.root.position.copy(pos);
      visual.root.rotation.y = Math.PI / 2;
    } else if (emp.dept === 'hall') {
      slotIdx = hallIdx++;
      const pos = staffId === 'blackCatWasher'
        ? world.dishSinkPos.clone().add(new THREE.Vector3(-0.35, 0, 0.25))
        : slotIdx === 0
        ? world.waiterIdlePos
        : world.waiterIdlePos2;
      visual.root.position.copy(pos);
      visual.root.rotation.y = -Math.PI / 2;
    }
    scene.add(visual.root);
    workers.push({
      role: staffId,
      staffId,
      dept: emp.dept,
      slotIdx,
      ...visual,
      phase: Math.random() * 6.28,
      workCooldown: 0,
      homeOffset: 0,
      autoServeCd: 3.5,
      cookProgress: 0,
      carryingDirty: 0,
      washProg: 0,
      assignedGuestId: null,
      assignedTableId: null,
    });
  }
}

function updateWorkers(dt, elapsed) {
  const claimedGuestIds = new Set();
  const claimedTableIds = new Set();
  for (const w of workers) {
    if (w.assignedGuestId) claimedGuestIds.add(w.assignedGuestId);
    if (w.assignedTableId) claimedTableIds.add(w.assignedTableId);
  }

  for (const w of workers) {
    const lv = getDeployedLevel(w.staffId || w.role);
    if (lv <= 0) continue;
    const isMax = lv >= STAFF_MAX_LEVEL;
    const spdScale = 1 + (lv - 1) * 0.085; // Lv.1 = 1.0x -> Lv.10 = 1.765x!
    w.phase += dt * (6.5 + lv * 0.25);
    if (w.workCooldown > 0) w.workCooldown -= dt;

    // 1. Soot Sprite Duo (1F Boiler Tending + Lv.10 Auto-Unclog)
    if (w.role === 'soot') {
      const off = w.homeOffset || 0;
      const coalBasket = new THREE.Vector3(5.55 + off * 0.45, 0, -2.1 - off * 0.5);
      const furnaceMouth = new THREE.Vector3(6.1, 0, -3.0 - off * 0.45);
      const speed = 2.1 * spdScale;
      if (state.boilerClogged && isMax) {
        const atFurnace = moveToward(w.root, furnaceMouth, speed + 0.6, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 2.2)) * 0.25;
        if (atFurnace && w.workCooldown <= 0) {
          state.boilerClogged = false;
          state.boilerClogHits = 0;
          world.setBoilerClogged(false);
          state.boilerTemp = Math.min(100, state.boilerTemp + 35);
          sound.coalFire();
          showBanner('⚫ 满级小煤球触发「烟道神修」，瞬间疏通锅炉并大回温！', 2.6);
          w.workCooldown = 2.0;
        }
      } else if (state.boilerTemp < 86 && !state.boilerClogged) {
        const atFurnace = moveToward(w.root, furnaceMouth, speed, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.7)) * 0.22;
        if (atFurnace && w.workCooldown <= 0) {
          state.boilerTemp = Math.min(100, state.boilerTemp + 16 + lv * 2.6);
          world.spawnScrubBubbles(6.6, 0.8, -3.2, 0xff7b24, 6);
          sound.coalFire();
          w.workCooldown = Math.max(0.95, 2.6 - lv * 0.16);
        }
      } else {
        moveToward(w.root, coalBasket, 1.6, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 0.7)) * 0.08;
      }

    // 2. Frog Cleaner (1F Scrub Tubs & Puddles + Lv.10 Boss Help & Bonus Coins)
    } else if (w.role === 'frog') {
      const bossGuest = isMax ? guests.find((g) => g.def.boss && g.state === 'soaking' && g.bossElixirApplied && !g.bossPurified) : null;
      const dirtyTub = world.tubs.find((t) => t.dirty && !t.occupant);
      const puddle = world.puddles.find((p) => !p.cleaned);
      const scrubRate = 0.48 + (lv - 1) * 0.11;

      if (bossGuest && bossGuest.targetTub) {
        const arrived = moveToward(w.root, bossGuest.targetTub.entryPoint, 2.7 * spdScale, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.9)) * 0.22;
        if (arrived) {
          if (w.extras.rightArm) w.extras.rightArm.rotation.x = Math.sin(elapsed * 26) * 0.65;
          bossGuest.bossScrubProgress = Math.min(1, bossGuest.bossScrubProgress + dt * 0.34);
          if (Math.random() < dt * 7) world.spawnScrubBubbles(bossGuest.targetTub.x, 1.0, bossGuest.targetTub.z, 0xffffff, 2);
          if (bossGuest.bossScrubProgress >= 1) triggerBossPurification(bossGuest, bossGuest.targetTub);
        }
      } else if (dirtyTub) {
        const arrived = moveToward(w.root, dirtyTub.entryPoint, 2.3 * spdScale, dt);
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
            if (isMax) addCoins(15, dirtyTub.soakPoint);
          }
        }
      } else if (puddle) {
        const arrived = moveToward(w.root, new THREE.Vector3(puddle.x, 0, puddle.z), 2.5 * spdScale, dt);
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

    // 3. Fox Cashier (1F Auto-Checkout & Anti-Fake + Lv.10 +22% Pay & Auto-Serve Drinks)
    } else if (w.role === 'foxClerk') {
      w.body.position.y = Math.sin(elapsed * 2.5) * 0.04;
      const waitingGuest = guests.find((g) => g.state === 'checkout');
      if (waitingGuest && w.workCooldown <= 0) {
        w.workCooldown = Math.max(0.55, 1.85 - lv * 0.12);
        completeGuestCheckout(waitingGuest, 'worker');
      }
      if (isMax) {
        w.autoServeCd = (w.autoServeCd || 0) - dt;
        if (w.autoServeCd <= 0) {
          const needy = guests.find(
            (g) => g.state === 'soaking' && g.snackRequested && !g.snackSatisfied && (g.wantedSnack === 'milk' || g.wantedSnack === 'towel')
          );
          if (needy) {
            needy.snackSatisfied = true;
            needy.tipBonus += 10;
            world.spawnScrubBubbles(needy.root.position.x, 1.35, needy.root.position.z, 0xffd754, 8);
            sound.coin(false);
            showBanner(`🦊 满级玉藻狐掌柜顺手给 ${needy.def.name} 送去「${ITEM_LABELS[needy.wantedSnack]}」！`, 2.0);
            w.autoServeCd = 6.2;
          } else {
            w.autoServeCd = 1.5;
          }
        }
      }

    // 4. Tanuki Porter (1F Auto-Deliver Tea/Milk/Dango/Towel + Lv.10 65% Perfect Tip)
    } else if (w.role === 'tanukiPorter') {
      const needy = guests.find((g) => g.state === 'soaking' && g.snackRequested && !g.snackSatisfied && g.targetTub);
      if (needy && w.workCooldown <= 0) {
        const arrived = moveToward(w.root, needy.targetTub.entryPoint, 2.4 * spdScale, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.6)) * 0.16;
        if (arrived) {
          needy.snackSatisfied = true;
          const isPerf = isMax && Math.random() < 0.65;
          needy.tipBonus += isPerf ? 18 : 10;
          world.spawnScrubBubbles(needy.root.position.x, 1.35, needy.root.position.z, isPerf ? 0xffe066 : 0xaef7c4, 10);
          sound.coin(isPerf);
          showBanner(`🦝 豆柴狸给 ${needy.def.name} 端上「${isPerf ? '极品·' : ''}${ITEM_LABELS[needy.wantedSnack]}」！`, 2.0);
          w.workCooldown = Math.max(1.8, 5.4 - lv * 0.34);
        }
      } else {
        moveToward(w.root, new THREE.Vector3(1.6, 0, -4.8), 1.6, dt);
        w.body.position.y = Math.sin(elapsed * 2.6) * 0.04;
      }

    // 5. Yuki Attendant (1F Auto-Drop Bath Herbs + Lv.10 Calm Patience & VIP Luck)
    } else if (w.role === 'yukiAttendant') {
      const needy = guests.find((g) => g.state === 'soaking' && !g.def.boss && !g.herbSatisfied && g.targetTub && !g.targetTub.isCold);
      if (needy && w.workCooldown <= 0) {
        const arrived = moveToward(w.root, needy.targetTub.entryPoint, 2.3 * spdScale, dt);
        w.body.position.y = 0.06 + Math.sin(elapsed * 4.0) * 0.08;
        if (arrived) {
          needy.targetTub.herb = needy.wantedHerb;
          world.applyTubVisual(needy.targetTub);
          needy.herbSatisfied = true;
          needy.tipBonus += 9 + Math.floor(lv * 0.8);
          world.spawnScrubBubbles(needy.targetTub.x, 1.0, needy.targetTub.z, 0x9ef4ff, 12);
          sound.splash();
          showBanner(`❄️ 小雪童为 ${needy.def.name} 投入「${HERB_STYLES[needy.wantedHerb]?.name || '药浴'}」！`, 2.0);
          w.workCooldown = Math.max(2.0, 6.2 - lv * 0.4);
        }
      } else {
        moveToward(w.root, new THREE.Vector3(-2.4, 0, -3.6), 1.5, dt);
        w.body.position.y = 0.06 + Math.sin(elapsed * 3.0) * 0.07;
      }

    // 6. Daruma Bouncer (1F Entrance Guardian: Wipes Entry Puddles + Global Tip + Lv.10 Gold Nuggets)
    } else if (w.role === 'darumaBouncer') {
      const entryPuddle = world.puddles.find((p) => !p.cleaned && p.z < -2.0);
      if (entryPuddle) {
        const arrived = moveToward(w.root, new THREE.Vector3(entryPuddle.x, 0, entryPuddle.z), 2.2 * spdScale, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.8)) * 0.18;
        if (arrived) {
          world.spawnScrubBubbles(entryPuddle.x, 0.25, entryPuddle.z, 0xffe278, 10);
          world.removePuddle(entryPuddle);
          sound.cleanSparkle();
        }
      } else {
        moveToward(w.root, new THREE.Vector3(-1.9, 0, -7.8), 1.5, dt);
        w.root.rotation.y = Math.PI;
        w.body.position.y = Math.abs(Math.sin(elapsed * 2.4)) * 0.06;
      }

    // 7-9. 2F Kitchen Chefs (chef / shibaGrill / owlSushi) — Multi-Chef Support + Clean Bowl Check!
    } else if (w.dept === 'kitchen') {
      const homePos = w.slotIdx === 0 ? world.kitchenChefPos : world.kitchenChefPos2;
      let targetGuest = w.assignedGuestId
        ? guests.find((g) => g.id === w.assignedGuestId && g.state === 'diningWait' && g.targetTable)
        : null;
      if (!targetGuest) {
        targetGuest = guests.find((g) => g.state === 'diningWait' && g.targetTable && !claimedGuestIds.has(g.id));
        w.assignedGuestId = targetGuest ? targetGuest.id : null;
        if (targetGuest) claimedGuestIds.add(targetGuest.id);
      }

      if (targetGuest && w.workCooldown <= 0) {
        const atKitchen = moveToward2F(w.root, homePos, 2.5 * spdScale, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.4)) * 0.14;
        if (atKitchen) {
          w.root.rotation.y = Math.PI / 2;
          if (w.extras.rightArm) w.extras.rightArm.rotation.x = Math.sin(elapsed * 18) * 0.5;
          const speedMult = w.role === 'shibaGrill' ? 1.35 : w.role === 'owlSushi' ? 1.05 : 1.0;
          w.cookProgress = (w.cookProgress || 0) + dt * (0.20 + (lv - 1) * 0.032) * speedMult;
          if (Math.random() < dt * 5) world.spawnScrubBubbles(7.2, world.FLOOR2_Y + 1.25, homePos.z, 0xffe49c, 1);
          if (w.cookProgress >= 1) {
            if (!tryConsumeCleanBowl(true)) {
              // Out of clean bowls! Chef holds the dish ready until a bowl is washed!
              w.cookProgress = 0.98;
              const now = performance.now();
              if (now - state.lastNoBowlAlertAt > 6500) {
                state.lastNoBowlAlertAt = now;
                sound.teaMiss();
                showBanner('⚠️ 二楼没干净碗盘啦！快去洗碗池刷碗（或派猫猫上二楼洗碗岗）！', 3.4);
              }
            } else {
              w.cookProgress = 0;
              w.assignedGuestId = null;
              let perfChance = 0.08 + (lv - 1) * 0.03;
              if (w.role === 'owlSushi') perfChance += 0.25;
              if (w.role === 'chef' && isMax) perfChance = Math.max(perfChance, 0.60);
              const quality = Math.random() < perfChance ? 'perfect' : 'normal';
              serveDishToGuest(targetGuest, targetGuest.wantedDish, quality, STAFF_MAP[w.role]?.name || '二楼大厨');
              w.workCooldown = Math.max(1.2, 4.4 - lv * 0.28);
            }
          }
        }
      } else {
        w.cookProgress = 0;
        moveToward2F(w.root, homePos, 1.8, dt);
        w.body.position.y = Math.sin(elapsed * 2.4) * 0.04;
        if (w.extras.rightArm) w.extras.rightArm.rotation.x = 0;
      }

    // 10-12. 2F Hall & Dishwashing Cats (waiter / blackCatWasher / manekiHost)
    // REAL LOOP: Collect dirty bowls from tables -> Carry visible stack on tray to 2F Sink -> Wash bowls!
    } else if (w.dept === 'hall') {
      const catSpeed = (2.4 + (lv - 1) * 0.22) * (w.role === 'waiter' && isMax ? 1.25 : 1.0);
      const washRate =
        (0.46 + (lv - 1) * 0.085) *
        (w.role === 'blackCatWasher' ? (isMax ? 3.2 : 1.9) : 1.0);
      const idleHome = w.role === 'blackCatWasher'
        ? world.dishSinkPos.clone().add(new THREE.Vector3(-0.35, 0, 0.25))
        : w.slotIdx === 0
        ? world.waiterIdlePos
        : world.waiterIdlePos2;

      if (w.extras.dirtyBowlsOnTray) {
        w.extras.dirtyBowlsOnTray.visible = w.carryingDirty > 0;
      }

      // Priority A: Carrying dirty bowls -> Walk to 2F Dishwashing Sink & drop them in!
      if (w.carryingDirty > 0) {
        const atSink = moveToward2F(w.root, world.dishSinkPos, catSpeed, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.9)) * 0.16;
        if (atSink) {
          addDirtyBowlToSink(w.carryingDirty);
          w.carryingDirty = 0;
          if (w.extras.dirtyBowlsOnTray) w.extras.dirtyBowlsOnTray.visible = false;
          sound.splash();
          world.spawnScrubBubbles(world.dishSinkWorldPos.x, world.dishSinkWorldPos.y + 0.15, world.dishSinkWorldPos.z, 0x9ef7ff, 7);
        }
        continue;
      }

      // Decide whether to wash at sink first or bus a dirty table first!
      const mustWashFirst =
        state.dirtySinkBowls > 0 &&
        (w.role === 'blackCatWasher' || state.cleanBowls <= 2 || state.dirtySinkBowls >= 3);

      let targetTbl = null;
      if (!mustWashFirst) {
        targetTbl = w.assignedTableId
          ? world.diningTables.find((t) => t.id === w.assignedTableId && t.unlocked && t.dirty && !t.occupant)
          : null;
        if (!targetTbl) {
          targetTbl = world.diningTables.find((t) => t.unlocked && t.dirty && !t.occupant && !claimedTableIds.has(t.id));
          w.assignedTableId = targetTbl ? targetTbl.id : null;
          if (targetTbl) claimedTableIds.add(targetTbl.id);
        }
      } else {
        w.assignedTableId = null;
      }

      // Priority B: Collect dirty dishes from a dirty table onto cat's tray!
      if (targetTbl) {
        const arrived = moveToward2F(w.root, targetTbl.approachPoint, catSpeed, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.8)) * 0.16;
        if (arrived) {
          targetTbl.dirty = false;
          w.assignedTableId = null;
          world.setTableDishVisual(targetTbl, null);
          w.carryingDirty += 1;
          if (w.extras.dirtyBowlsOnTray) w.extras.dirtyBowlsOnTray.visible = true;
          world.spawnScrubBubbles(targetTbl.x, world.FLOOR2_Y + 0.95, targetTbl.z, 0x9ef7ff, 10);
          sound.pickup();
          if (w.role === 'waiter' && isMax) addCoins(14, targetTbl.approachPoint);
          w.workCooldown = 0.45;
        }
      // Priority C: Wash dirty bowls at the 2F Dishwashing Sink!
      } else if (state.dirtySinkBowls > 0) {
        const atSink = moveToward2F(w.root, world.dishSinkPos, catSpeed, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.7)) * 0.14;
        if (atSink) {
          w.root.rotation.y = Math.PI / 2;
          w.washProg = (w.washProg || 0) + dt * washRate;
          state.sinkWashProgress = Math.max(state.sinkWashProgress, Math.min(1, w.washProg));
          syncDishSinkUI(true);
          if (Math.random() < dt * 7) {
            world.spawnScrubBubbles(world.dishSinkWorldPos.x, world.dishSinkWorldPos.y + 0.14, world.dishSinkWorldPos.z, 0xcffaff, 2);
          }
          if (w.washProg >= 1) {
            w.washProg = 0;
            state.sinkWashProgress = 0;
            const batch = w.role === 'waiter' && isMax ? Math.min(2, state.dirtySinkBowls) : 1;
            state.dirtySinkBowls = Math.max(0, state.dirtySinkBowls - batch);
            state.cleanBowls = Math.min(getMaxBowls(), state.cleanBowls + batch);
            world.spawnScrubBubbles(world.dishSinkWorldPos.x, world.dishSinkWorldPos.y + 0.25, world.dishSinkWorldPos.z, 0x9ef7ff, 12);
            sound.cleanSparkle();
            syncDishSinkUI(false);
          }
        }
      } else {
        w.washProg = 0;
        moveToward2F(w.root, idleHome, 1.9, dt);
        w.body.position.y = Math.sin(elapsed * 3.0) * 0.05;
      }
    }
  }
}

// --- 2F Live Charcoal Grill Simulation (Calm pace, crystal-clear ✅ Ready window, ZERO accidental redo!) ---
function updateGrills(dt) {
  let anyNeedFlip = false;
  let anyPerfect = false;
  let anyBurnt = false;
  const hasChefGuard = (state.activeStaff.kitchen || []).length > 0;
  const grillSpeed = hasMastery('shibaGrill') ? 0.074 : 0.088;

  for (const dishId of ['eel', 'fish']) {
    const gr = state.grills[dishId];
    if (!gr || !gr.active) continue;
    // Any deployed 2F Kitchen Chef guards grills: auto-flips halfway & holds ✅ Golden Perfect without burning!
    const maxProg = hasChefGuard ? 0.80 : 1.12;
    gr.progress = Math.min(maxProg, gr.progress + dt * grillSpeed);

    if (hasChefGuard && !gr.flipped && gr.progress >= 0.40) {
      gr.flipped = true;
      gr.phase = 'flipped';
      world.setGrillVisual(dishId, 'flipped');
    }

    let nextPhase = gr.flipped ? 'flipped' : 'cooking';
    if (gr.progress >= 0.96) nextPhase = 'burnt';
    else if (gr.flipped && gr.progress >= 0.62) nextPhase = 'perfect';
    else if (!gr.flipped && gr.progress >= 0.34) nextPhase = 'needFlip';

    if (nextPhase !== gr.phase) {
      gr.phase = nextPhase;
      world.setGrillVisual(dishId, nextPhase);
      const dishName = SUPPLY_CATALOG[dishId].name;
      if (nextPhase === 'needFlip') {
        sound.sizzle();
        showBanner(`🥢 二楼「${dishName}」一面烤香啦！点 1 下翻面刷酱！`, 2.8);
      } else if (nextPhase === 'perfect') {
        sound.teaPerfect(1);
        showBanner(`✅ 二楼「${dishName}」已经烤好啦（金黄极品）！点 1 下直接端走！`, 3.2);
      } else if (nextPhase === 'burnt') {
        sound.teaMiss();
        showBanner(`💨 哎呀！二楼烤炉上的「${dishName}」烤焦了，点一下铲掉重新烤！`, 3.0);
      }
    }
    if (gr.phase === 'needFlip') anyNeedFlip = true;
    if (gr.phase === 'perfect') anyPerfect = true;
    if (gr.phase === 'burnt') anyBurnt = true;

    // Live floating 3D badge right over the charcoal grate!
    if (gr.phase === 'burnt') {
      world.setCookBadge(dishId, { visible: true, text: '💨 烤焦啦·点我铲掉', progress: 1, border: '#ff594d', barColor: '#ff594d', pulse: true });
    } else if (gr.phase === 'perfect') {
      world.setCookBadge(dishId, {
        visible: true,
        text: '✅ 烤好啦！点我端走（极品）',
        progress: hasChefGuard ? 1 : Math.max(0.15, 1 - (gr.progress - 0.62) / 0.34),
        border: '#63e688',
        barColor: '#ffe066',
        pulse: true,
      });
    } else if (gr.phase === 'needFlip') {
      world.setCookBadge(dishId, { visible: true, text: '🥢 点 1 下翻面刷酱！', progress: Math.min(1, gr.progress / 0.62), border: '#ff9c33', barColor: '#ff9c33', pulse: true });
    } else if (gr.flipped) {
      world.setCookBadge(dishId, { visible: true, text: '🔥 背面入味中·马上熟', progress: Math.max(0.15, (gr.progress - 0.38) / 0.24), border: '#ffbe4d', barColor: '#ffbe4d' });
    } else {
      world.setCookBadge(dishId, { visible: true, text: '🔥 烤第一面中…', progress: Math.max(0.08, gr.progress / 0.34), border: '#ff8a42', barColor: '#ff8a42' });
    }
  }

  if (anyBurnt) {
    elGrillPill.textContent = '💨 二楼烤炉烤焦啦！快清理';
    elGrillPill.classList.remove('hidden');
  } else if (anyPerfect) {
    elGrillPill.textContent = '✅ 二楼烤炉烤好啦！快端走！';
    elGrillPill.classList.remove('hidden');
  } else if (anyNeedFlip) {
    elGrillPill.textContent = '🥢 二楼烤炉待翻面刷酱！';
    elGrillPill.classList.remove('hidden');
  } else {
    elGrillPill.classList.add('hidden');
  }
}

// --- 2F Boiling / Stir-Fry Pot Interactive Wok-Toss Helper (Debounced + Post-Cook Guard!) ---
function performPotStir(dishId, worldPos) {
  const pot = state.pots[dishId];
  if (!pot || !pot.active) return false;
  const now = performance.now();
  if (now - state.lastStirAt < 175) return false;
  state.lastStirAt = now;

  const def = SUPPLY_CATALOG[dishId];
  pot.stirs++;
  world.setPotVisual(dishId, true, pot.stirs, true);
  fpHand.triggerSwing('ladle');
  if (worldPos) {
    world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.24, worldPos.z, pot.stirs % 2 ? 0xffcf54 : 0xfff0c2, 9);
  }
  sound.wok();

  if (pot.stirs >= 4) {
    if (!tryConsumeCleanBowl(false)) {
      pot.stirs = 3;
      sound.teaMiss();
      showBanner('⚠️ 二楼没干净碗盘盛菜啦！先去旁边洗碗池刷碗！', 3.0);
      return true;
    }
    const fastWok = now - pot.startTime <= 6500;
    pot.active = false;
    pot.stirs = 0;
    world.setPotVisual(dishId, false, 0, false);
    if (state.heldItem && !DISH_IDS.includes(state.heldItem) && SUPPLY_CATALOG[state.heldItem]) {
      const oldId = state.heldItem;
      state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
      syncStationStock(oldId);
    }
    setHeldItem(dishId, fastWok ? 'perfect' : 'normal');
    state.cookGuardUntil = now + 950;
    saveProgress();
    if (fastWok) {
      bumpCombo(1);
      sound.teaPerfect(state.combo);
      showBanner(`✅ 猛火颠勺出锅！「极品·${def.name}」已端在手里，直接端给客人！`, 2.8);
    } else {
      sound.cleanSparkle();
      showBanner(`✅ 出锅啦！「${def.name}」已端在手里，直接送给二楼客人！`, 2.4);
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
  const tapAct = state.touchMode ? '点「互动」' : '左键/E';
  const scrubAct = state.touchMode ? '长按「互动」或左右滑屏' : '左右晃动鼠标（或点击）';
  const dropAct = state.touchMode ? '点「放下」' : '按 Q 放下';

  if (hit.type === 'stairGate') {
    return `🚧 二楼「百鬼食堂」待解锁 · ${tapAct}打开店铺扩建（需 880 妖币 + 25 雅致度）`;
  }
  if (hit.type === 'dishSink') {
    const maxB = getMaxBowls();
    if (state.dirtySinkBowls > 0) {
      const pct = Math.round(state.sinkWashProgress * 100);
      return `🧼 ${scrubAct}刷洗脏碗！（待洗 ${state.dirtySinkBowls} 只 · 净碗 ${state.cleanBowls}/${maxB}${pct > 0 ? ` · ${pct}%` : ''}）`;
    }
    return `✨ 二楼洗碗池 · 当前净碗 ${state.cleanBowls}/${maxB}（暂无脏碗）`;
  }
  if (hit.type === 'cook') {
    const { dishId, kind, label } = hit.data;
    const def = SUPPLY_CATALOG[dishId];
    const stock = state.stock[dishId] ?? 0;

    if (kind === 'grill') {
      const gr = state.grills[dishId];
      if (gr?.active) {
        if (gr.phase === 'burnt') return `💨 「${def.name}」烤焦了！${tapAct}铲掉黑炭清理烤网`;
        if (gr.phase === 'perfect') {
          return DISH_IDS.includes(state.heldItem)
            ? `✅ 「${def.name}」已烤好！先把手里「${ITEM_LABELS[state.heldItem]}」端给客人（或${dropAct}）`
            : `✅ 「${def.name}」烤好啦！${tapAct}端走「极品」！（绝不会误触重烤）`;
        }
        if (!gr.flipped && gr.progress >= 0.30) {
          return `🥢 一面已烤香！${tapAct}给「${def.name}」翻面刷酱！`;
        }
        if (gr.flipped) {
          const pct = Math.min(99, Math.round(((gr.progress - 0.38) / 0.24) * 100));
          return `🔥 背面刷酱入味中(${Math.max(10, pct)}%)… 等亮绿灯「✅ 烤好啦」再端走`;
        }
        const pct = Math.min(99, Math.round((gr.progress / 0.34) * 100));
        return `🔥 炭火滋滋烤第一面「${def.name}」(${pct}%) · 熟一面后提示翻面`;
      }
      if (DISH_IDS.includes(state.heldItem)) {
        return `🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，直接端给二楼客人（或${dropAct}）`;
      }
      if (state.cleanBowls <= 0 && !hasMastery('owlSushi')) {
        return `⚠️ 没有干净碗盘了！先去右边「洗碗池」刷碗再出菜！`;
      }
      if (stock <= 0) return `📦 「${def.name}」食材缺货！${tapAct}花 ${def.restockCost} 妖币补满（${def.max}份）`;
      return `🔥 ${tapAct}放上炭火烤「${def.name}」（余 ${stock}/${def.max} · 净碗 ${state.cleanBowls}/${getMaxBowls()}）`;
    }

    if (kind === 'pot') {
      const pot = state.pots[dishId];
      if (pot?.active) {
        return `🍳 锅气正旺！${scrubAct}翻炒「${def.name}」(${pot.stirs}/4 下出锅！)`;
      }
      if (DISH_IDS.includes(state.heldItem)) {
        return `🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，直接端给二楼客人（${dropAct}）`;
      }
      if (state.cleanBowls <= 0 && !hasMastery('owlSushi')) {
        return `⚠️ 没有干净碗盘了！先去右边「洗碗池」刷碗再煮面！`;
      }
      if (stock <= 0) return `📦 「${def.name}」食材缺货！${tapAct}花 ${def.restockCost} 妖币补满（${def.max}份）`;
      return `🍲 ${tapAct}食材下锅煮「${def.name}」（翻炒 4 下出锅 · 余 ${stock}/${def.max} · 净碗 ${state.cleanBowls}/${getMaxBowls()}）`;
    }

    if (DISH_IDS.includes(state.heldItem)) {
      return `🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，直接端给二楼客人（${dropAct}）`;
    }
    if (state.cleanBowls <= 0 && !hasMastery('owlSushi')) {
      return `⚠️ 没有干净碗盘了！先去右边「洗碗池」刷碗再出餐！`;
    }
    if (stock <= 0) return `📦 「${def.name}」食材缺货！${tapAct}花 ${def.restockCost} 妖币补满（${def.max}份）`;
    if (kind === 'board') {
      const hits = state.chopping.hits;
      if (hits >= 3) return `🍣 黄瓜切齐啦！${tapAct}第 4 下卷好端走「${def.name}」！`;
      return hits > 0
        ? `🔪 切黄瓜中 (${hits}/3 刀 · 切完第 4 下直接卷好端走！)`
        : `🔪 ${label}（余 ${stock}/${def.max} · 净碗 ${state.cleanBowls}/${getMaxBowls()}）`;
    }
    return `🍶 ${label}（按住互动 · 金色区松手出极品 · 余 ${stock}/${def.max}）`;
  }
  if (hit.type === 'table') {
    const tbl = hit.data;
    if (tbl.dirty) return `🧽 ${scrubAct}收拾擦净「${tbl.name}」脏碗筷`;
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
      return `↩️ ${tapAct}把「${def.name}」放回货架（不浪费库存）`;
    }
    if (def && stock <= 0) {
      return def.restockCost === 0
        ? `🧺 「${def.name}」用完啦！${tapAct}免费重新叠满（${def.max} 条）`
        : `📦 「${def.name}」缺货！${tapAct}花 ${def.restockCost} 妖币进货补满（${def.max} 份）`;
    }
    const stockTag = def ? ` · 余 ${stock}/${def.max}` : '';
    if (hit.type === 'brew') return `🎯 ${hit.label}（${state.touchMode ? '按住「互动」' : '按住'}金色区松手出极品${stockTag}）`;
    return `✋ ${hit.label}${stockTag ? `（${stockTag.slice(3)}）` : ''}`;
  }
  if (hit.type === 'boiler') {
    if (state.boilerClogged) return `🔧 ${tapAct}敲击疏通卡壳锅炉！（剩 ${2 - state.boilerClogHits} 下）`;
    return `🔥 ${tapAct}铲煤升温（当前水温 ${Math.round(state.boilerTemp)}%）`;
  }
  if (hit.type === 'puddle') return `🧽 ${scrubAct}擦干水渍`;
  if (hit.type === 'tub' || hit.type === 'guest') {
    const tub = hit.type === 'tub' ? hit.data : hit.data.targetTub;
    const guest = hit.type === 'guest' ? hit.data : hit.data.occupant;
    if (guest && guest.def.boss && guest.state === 'soaking') {
      if (!guest.bossElixirApplied) {
        if (state.heldItem === 'elixir') return `✨ ${tapAct}倒入「${state.heldQuality === 'perfect' ? '极品' : ''}秘制神明汤」软化淤泥！`;
        return `🟣 先去右边紫金药槽按住调配「秘制神明汤」`;
      }
      if (!guest.bossPurified) return `🧽 ${scrubAct}狂刷淤泥河神！（已洗净 ${Math.round(guest.bossScrubProgress * 100)}%）`;
      return `✨ 金光河神正在豪撒金币雨`;
    }
    if (guest && guest.state === 'checkout') {
      return `🪙 「${guest.def.name}」等待收银结账`;
    }
    if (guest && guest.state === 'toCheckout') return `🪙 ${guest.def.name} 泡完正走向收银台`;
    if (tub && tub.dirty) return `🧽 ${scrubAct}刷净「${tub.name}」(${Math.round(tub.scrubProgress * 100)}%)`;
    if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura', 'elixir'].includes(state.heldItem)) {
      return `💦 ${tapAct}丢入「${state.heldQuality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」→ ${tub.name}`;
    }
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      return `🎁 ${tapAct}给 ${guest.def.name} 递上「${state.heldQuality === 'perfect' ? '极品·' : ''}${ITEM_LABELS[state.heldItem]}」`;
    }
    if (guest && guest.state === 'diningWait') {
      const dishDef = SUPPLY_CATALOG[guest.wantedDish];
      if (state.heldItem === guest.wantedDish) {
        return `🍽️ ${tapAct}给「${guest.def.name}」端上「${state.heldQuality === 'perfect' ? '极品·' : ''}${dishDef.name}」！`;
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

let lastTouchBtnStateKey = '';
function updateTouchActionButtons() {
  if (!state.touchMode || !elTouchInteractBtn || !elTouchInteractLabel) return;
  let label = '互动';
  let ctxClass = '';

  if (state.phase === 'decorate') {
    elTouchRotateBtn?.classList.remove('hidden');
    elTouchPickupBtn?.classList.remove('hidden');
    elTouchPickupBtn?.classList.toggle('active', state.decorPickupMode);
    if (state.decorPickupMode) {
      label = decorAimedPlacedUid ? '收回' : '对准家具';
      ctxClass = decorAimedPlacedUid ? 'ctx-warn' : '';
    } else if (state.decorTab === 'decor' || state.decorTab === 'tub' || state.decorTab === 'dining') {
      label = decorGhostValid ? '摆放' : '对准地面';
      ctxClass = decorGhostValid ? 'ctx-ready' : '';
    } else {
      label = '选择';
    }
  } else {
    elTouchRotateBtn?.classList.add('hidden');
    elTouchPickupBtn?.classList.add('hidden');
    const t = currentTarget;
    const checkoutGuest = getAimedCheckoutGuest(t);
    if (state.brewing.active) {
      label = '松手起锅';
      ctxClass = 'ctx-brew';
    } else if (checkoutGuest) {
      label = '收钱';
      ctxClass = 'ctx-ready';
    } else if (t) {
      if (t.type === 'brew' || (t.type === 'cook' && t.data?.kind === 'brew')) {
        label = '按住制作';
        ctxClass = 'ctx-brew';
      } else if (t.type === 'cook') {
        const { dishId, kind } = t.data;
        if (kind === 'grill') {
          const gr = state.grills[dishId];
          if (gr?.active && gr.phase === 'perfect') { label = '端走'; ctxClass = 'ctx-ready'; }
          else if (gr?.active && !gr.flipped && gr.progress >= 0.30) { label = '翻面'; ctxClass = 'ctx-warn'; }
          else if (gr?.active && gr.phase === 'burnt') { label = '清理'; ctxClass = 'ctx-warn'; }
          else if (!gr?.active) { label = '上炉烤'; ctxClass = 'ctx-ready'; }
          else { label = '火候中'; }
        } else if (kind === 'pot') {
          const pot = state.pots[dishId];
          if (pot?.active) { label = '长按翻炒'; ctxClass = 'ctx-warn'; }
          else { label = '下锅煮'; ctxClass = 'ctx-ready'; }
        } else if (kind === 'board') {
          label = state.chopping.hits >= 3 ? '卷好端走' : '切寿司';
          ctxClass = state.chopping.hits >= 3 ? 'ctx-ready' : 'ctx-warn';
        }
      } else if (t.type === 'dishSink' && state.dirtySinkBowls > 0) {
        label = '长按洗碗';
        ctxClass = 'ctx-warn';
      } else if (t.type === 'boiler') {
        label = state.boilerClogged ? '敲击疏通' : '铲煤';
        ctxClass = 'ctx-warn';
      } else if (t.type === 'puddle') {
        label = '擦水渍';
        ctxClass = 'ctx-warn';
      } else if (t.type === 'table') {
        if (t.data?.dirty) { label = '收碗擦桌'; ctxClass = 'ctx-warn'; }
        else if (t.data?.occupant?.state === 'diningWait' && state.heldItem === t.data.occupant.wantedDish) {
          label = '上菜';
          ctxClass = 'ctx-ready';
        }
      } else if (t.type === 'pickup') {
        const stock = state.stock[t.data.itemId] ?? 0;
        label = state.heldItem === t.data.itemId ? '放回' : stock <= 0 ? '补货' : '拿取';
        ctxClass = stock <= 0 ? 'ctx-warn' : 'ctx-ready';
      } else if (t.type === 'tub' || t.type === 'guest') {
        const tub = t.type === 'tub' ? t.data : t.data.targetTub;
        const guest = t.type === 'guest' ? t.data : t.data.occupant;
        if (guest?.def.boss && guest.state === 'soaking') {
          if (!guest.bossElixirApplied && state.heldItem === 'elixir') { label = '倒神汤'; ctxClass = 'ctx-brew'; }
          else if (guest.bossElixirApplied && !guest.bossPurified) { label = '长按狂刷'; ctxClass = 'ctx-warn'; }
        } else if (tub?.dirty) {
          label = '长按刷池';
          ctxClass = 'ctx-warn';
        } else if (guest?.state === 'diningWait' && state.heldItem === guest.wantedDish) {
          label = '上菜';
          ctxClass = 'ctx-ready';
        } else if (guest?.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
          label = '递小食';
          ctxClass = 'ctx-ready';
        } else if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura', 'elixir'].includes(state.heldItem)) {
          label = '投药浴';
          ctxClass = 'ctx-ready';
        }
      } else if (t.type === 'stairGate') {
        label = '看扩建';
        ctxClass = 'ctx-warn';
      }
    }
  }

  const key = `${label}|${ctxClass}`;
  if (key !== lastTouchBtnStateKey) {
    lastTouchBtnStateKey = key;
    elTouchInteractLabel.textContent = label;
    elTouchInteractBtn.classList.remove('ctx-ready', 'ctx-warn', 'ctx-brew');
    if (ctxClass) elTouchInteractBtn.classList.add(ctxClass);
  }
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
    updateTouchActionButtons();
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
  updateTouchActionButtons();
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

  const isDish = DISH_IDS.includes(itemId);
  if (isDish && !tryConsumeCleanBowl(false)) {
    sound.teaMiss();
    showBanner('⚠️ 二楼没有干净碗杯了！先去洗碗池刷碗再热清酒！', 2.8);
    return;
  }

  const goldLow = hasMastery('shibaGrill') ? 0.54 : 0.58;
  const goldHigh = hasMastery('shibaGrill') ? 0.88 : 0.86;
  const isPerfect = value >= goldLow && value <= goldHigh;
  if (SUPPLY_CATALOG[itemId]) {
    state.stock[itemId] = Math.max(0, (state.stock[itemId] ?? 1) - 1);
    syncStationStock(itemId);
    saveProgress();
  }
  setHeldItem(itemId, isPerfect ? 'perfect' : 'normal');
  state.cookGuardUntil = performance.now() + 950;
  fpHand.triggerSwing(false);
  if (isPerfect) {
    bumpCombo(1);
    sound.teaPerfect(state.combo);
    showBanner(`✅ 完美火候！「极品·${ITEM_LABELS[itemId]}」已端在手里，快送给客人！`, 2.4);
  } else {
    sound.cleanSparkle();
    showBanner(`✅ 做好了「${ITEM_LABELS[itemId]}」（停在金色区可出极品哦）`, 1.9);
  }
}

function applyDishSinkWashStroke(power = 0.52) {
  if (state.dirtySinkBowls <= 0) return false;
  fpHand.triggerSwing(true);
  sound.scrub();
  state.sinkWashProgress += power;
  world.spawnScrubBubbles(world.dishSinkWorldPos.x, world.dishSinkWorldPos.y + 0.16, world.dishSinkWorldPos.z, 0xb8fbff, 8);
  syncDishSinkUI(true);
  if (state.sinkWashProgress >= 1) {
    state.sinkWashProgress = 0;
    state.dirtySinkBowls = Math.max(0, state.dirtySinkBowls - 1);
    state.cleanBowls = Math.min(getMaxBowls(), state.cleanBowls + 1);
    world.spawnScrubBubbles(world.dishSinkWorldPos.x, world.dishSinkWorldPos.y + 0.25, world.dishSinkWorldPos.z, 0x7ef5ff, 14);
    sound.splash();
    sound.cleanSparkle();
    syncDishSinkUI(false);
    showBanner(`✨ 洗净 1 只碗！当前净碗 ${state.cleanBowls}/${getMaxBowls()}${state.dirtySinkBowls > 0 ? `（还剩 ${state.dirtySinkBowls} 只脏碗）` : '（全洗完啦！）'}`, 1.8);
  }
  return true;
}

function applyScrubStroke(power = 0.24) {
  if (!currentTarget) return false;
  const amt = power * (state.souvenirs.has('rivergod') ? 1.35 : 1.0);
  if (currentTarget.type === 'dishSink' && state.dirtySinkBowls > 0) {
    return applyDishSinkWashStroke(Math.max(0.52, power * 1.6));
  }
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
    addDirtyBowlToSink(1);
    fpHand.triggerSwing(true);
    world.spawnScrubBubbles(tbl.x, world.FLOOR2_Y + 0.95, tbl.z, 0x9ef7ff, 12);
    sound.cleanSparkle();
    showBanner(`🍽️ 已把「${tbl.name}」的脏碗收进二楼洗碗池（待洗 ${state.dirtySinkBowls} 只），记得去刷碗哦！`, 2.2);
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
  if (t.type === 'dishSink') {
    if (state.dirtySinkBowls <= 0) {
      showBanner(`✨ 洗碗池干干净净！当前净碗 ${state.cleanBowls}/${getMaxBowls()} 只`, 1.6);
      return;
    }
    applyDishSinkWashStroke(0.55);
    return;
  }
  if (t.type === 'cook') {
    const now = performance.now();
    // Anti-over-click guard: ignore stray extra clicks right after a dish finishes cooking!
    if (now < state.cookGuardUntil) return;

    const { dishId, kind, worldPos } = t.data;
    const def = SUPPLY_CATALOG[dishId];

    // 1) Charcoal Grill (Calm 3-step cook: Put on grate -> Flip halfway -> Click when ✅ Ready!)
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
          if (gr.progress < 0.30) {
            showBanner(`🔥 「${def.name}」正在烤第一面，等冒提示再翻面刷酱（不用狂点哦）`, 1.6);
            return;
          }
          gr.flipped = true;
          gr.progress = Math.max(gr.progress, 0.42);
          gr.phase = 'flipped';
          world.setGrillVisual(dishId, 'flipped');
          fpHand.triggerSwing('tongs');
          world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.24, worldPos.z, 0xffa629, 12);
          sound.sizzle();
          showBanner(`🥢 滋啦翻面刷好秘制酱汁！亮起「✅ 烤好啦」就能端走极品！`, 2.4);
          return;
        }
        // Step 3: Pick up ONLY once fully cooked (✅ perfect), NEVER yank raw or overwrite held cooked dish!
        if (gr.phase !== 'perfect') {
          showBanner(`🔥 背面还在滋滋入味，再等 1 秒亮「✅ 烤好啦」再端走！`, 1.6);
          return;
        }
        if (DISH_IDS.includes(state.heldItem)) {
          showBanner(`🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，先送给客人（或按 Q 放下）再来端烤好的菜！`, 2.4);
          return;
        }
        if (!tryConsumeCleanBowl(false)) {
          sound.teaMiss();
          showBanner(`⚠️ 没有干净碗盘盛菜啦！先去右边洗碗池刷碗！`, 2.8);
          return;
        }
        gr.active = false;
        gr.progress = 0;
        gr.flipped = false;
        gr.phase = 'idle';
        world.setGrillVisual(dishId, 'idle');
        if (state.heldItem && !DISH_IDS.includes(state.heldItem) && SUPPLY_CATALOG[state.heldItem]) {
          const oldId = state.heldItem;
          state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
          syncStationStock(oldId);
        }
        setHeldItem(dishId, 'perfect');
        state.cookGuardUntil = now + 950;
        fpHand.triggerSwing('tongs');
        bumpCombo(1);
        sound.teaPerfect(state.combo);
        showBanner(`✅ 烤好起锅！「极品·${def.name}」已端在手里，快送给二楼客人！`, 2.6);
        return;
      }
      // Grill is idle: NEVER discard an already-cooked dish in player's hand!
      if (DISH_IDS.includes(state.heldItem)) {
        showBanner(`🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，直接送给二楼客人（不想端按 Q 放下）`, 2.2);
        return;
      }
      if (state.cleanBowls <= 0 && !hasMastery('owlSushi')) {
        sound.teaMiss();
        showBanner(`⚠️ 二楼没有干净碗盘了！先去右边「洗碗池」刷碗再开烤！`, 2.8);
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
      showBanner(`🔥 「${def.name}」上炭火滋滋开烤！烤熟一面点 1 下翻面，亮绿灯端走～`, 2.6);
      return;
    }

    // 2) Boiling / Stir-Fry Pots (Drop ingredients -> Wiggle/Click 4 times -> Safely in hand!)
    if (kind === 'pot') {
      const pot = state.pots[dishId];
      if (pot.active) {
        performPotStir(dishId, worldPos);
        return;
      }
      if (DISH_IDS.includes(state.heldItem)) {
        showBanner(`🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，直接送给二楼客人（不想端按 Q 放下）`, 2.2);
        return;
      }
      if (state.cleanBowls <= 0 && !hasMastery('owlSushi')) {
        sound.teaMiss();
        showBanner(`⚠️ 二楼没有干净碗盘了！先去右边「洗碗池」刷碗再煮面！`, 2.8);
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
      pot.startTime = now;
      world.setPotVisual(dishId, true, 0, true);
      fpHand.triggerSwing('ladle');
      world.spawnScrubBubbles(worldPos.x, worldPos.y + 0.22, worldPos.z, 0xffedb5, 10);
      sound.splash();
      saveProgress();
      showBanner(`🍲 「${def.name}」下锅啦！左右晃动鼠标（或点 4 下）翻炒出锅！`, 2.6);
      return;
    }

    // 3) For Board & Sake: NEVER destroy a freshly cooked dish in player's hand!
    if (DISH_IDS.includes(state.heldItem)) {
      showBanner(`🍽️ 手里已端着「${ITEM_LABELS[state.heldItem]}」，直接送给二楼客人（不想端按 Q 放下）`, 2.2);
      return;
    }
    if (state.cleanBowls <= 0 && !hasMastery('owlSushi')) {
      sound.teaMiss();
      showBanner(`⚠️ 二楼没有干净碗盘了！先去右边「洗碗池」刷碗再出餐！`, 2.8);
      return;
    }
    if ((state.stock[dishId] ?? 0) <= 0) {
      restockStation(dishId);
      return;
    }

    // 4) Hinoki Cutting Board (3 Crisp Chops + 4th Step Roll -> Safely in hand with 950ms guard!)
    if (kind === 'board') {
      if (now - state.lastChopAt < 155) return;
      state.lastChopAt = now;
      if (state.chopping.hits === 0 || now - state.chopping.firstHitTime > 8500) {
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
        if (!tryConsumeCleanBowl(false)) {
          state.chopping.hits = 3;
          sound.teaMiss();
          showBanner(`⚠️ 二楼没有干净碗盘了！先去洗碗池刷碗再装盘！`, 2.8);
          return;
        }
        const fastCombo = now - state.chopping.firstHitTime <= 4200;
        state.chopping.hits = 0;
        if (state.heldItem && !DISH_IDS.includes(state.heldItem) && SUPPLY_CATALOG[state.heldItem]) {
          const oldId = state.heldItem;
          state.stock[oldId] = Math.min(SUPPLY_CATALOG[oldId].max, (state.stock[oldId] ?? 0) + 1);
          syncStationStock(oldId);
        }
        state.stock[dishId] = Math.max(0, state.stock[dishId] - 1);
        syncStationStock(dishId);
        setHeldItem(dishId, fastCombo ? 'perfect' : 'normal');
        state.cookGuardUntil = now + 950;
        saveProgress();
        if (fastCombo) {
          bumpCombo(1);
          sound.teaPerfect(state.combo);
          showBanner(`✅ 刀工利落！「极品·${def.name}」已卷好端在手里，快送给客人！`, 2.6);
        } else {
          sound.cleanSparkle();
          showBanner(`✅ 卷好啦！「${def.name}」已端在手里，直接端给二楼客人！`, 2.2);
        }
      } else if (state.chopping.hits === 3) {
        sound.chop();
        showBanner(`🔪 黄瓜切齐啦！再点 1 下卷好直接端走！`, 1.8);
      } else {
        sound.chop();
      }
      return;
    }

    // 5) Copper Sakura Sake Warmer (Hold-to-Warm precision!)
    if (state.heldItem && !DISH_IDS.includes(state.heldItem) && SUPPLY_CATALOG[state.heldItem]) {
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
    if (state.tutorial.active && state.tutorial.step === 3) {
      state.tutorial.boilerDone = true;
    }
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
const touchJoy = { active: false, id: null, dx: 0, dy: 0, originX: 0, originY: 0 };
let touchLookId = null;
let touchLookStartX = 0;
let touchLookStartY = 0;
let touchLookStartTime = 0;
let touchLookMoved = false;
let touchSprintLocked = false;
let touchAutoSprinting = false;
let interactPointerId = null;
let touchHoldScrubActive = false;
let touchHoldScrubTimer = 0;
let lastTouchAt = 0;

function hapticTap(ms = 12) {
  if (!state.touchMode || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(ms);
  } catch {
    // Ignore browsers without vibration permission
  }
}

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
  const activeTag = document.activeElement?.tagName;
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
  const code = e.code;
  keys.add(code);

  if (state.phase === 'playing') {
    if (code === 'AltLeft' || code === 'AltRight') {
      e.preventDefault();
      if (isPointerLocked()) exitGamePointerLock();
      return;
    }
    if (code === 'KeyP') { openPauseModal(); return; }
    if (code === 'KeyE' || code === 'Space') performInteractStart();
    if (code === 'KeyR') tryExposeCheckoutGuest();
    if (code === 'KeyQ') dropHeldItemSafely();
    if (code === 'KeyF') enterDecorateMode('decor');
    if (code === 'KeyH' || code === 'Tab') { e.preventDefault(); openHireModal(); }
    if (code === 'KeyB') openCodexModal();
    if (code === 'KeyV') openSoundModal();
    if (code === 'KeyU') unstuckPlayer();
    if (code === 'KeyM') toggleMute();
  } else if (state.phase === 'paused') {
    if (code === 'Escape' || code === 'KeyP') closePauseModal();
  } else if (state.phase === 'decorate') {
    if (code === 'KeyE' || code === 'Space') performDecorateAction();
    if (code === 'KeyR') { state.decorRotY += Math.PI / 2; sound.pickup(); }
    if (code === 'KeyU') unstuckPlayer();
    if (code === 'KeyX') {
      state.decorPickupMode = !state.decorPickupMode;
      renderDecorDock();
      sound.pickup();
    }
    if (code === 'KeyZ') undoLastPlacedDecor();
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
  // Ignore synthetic mouse events fired right after touch input on mobile/tablet!
  if (state.touchMode || performance.now() - lastTouchAt < 650) return;
  sound.ensureContext();
  elVolumePopover.classList.add('hidden');

  if (state.phase === 'playing' && !isPointerLocked() && !pointerLockUnavailable) {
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
  if (currentTarget.type === 'dishSink' && state.dirtySinkBowls > 0) return true;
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

// --- Floating Dynamic Virtual Joystick & Multi-Touch Camera Look (Phones & Tablets) ---
const joyPad = document.getElementById('joy-pad');
const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');

function updateJoystickFromTouch(touch) {
  const maxR = Math.max(36, joyZone.offsetWidth * 0.38);
  let dx = touch.clientX - touchJoy.originX;
  let dy = touch.clientY - touchJoy.originY;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  const norm = dist / maxR;
  if (norm < 0.12) {
    touchJoy.dx = 0;
    touchJoy.dy = 0;
  } else {
    touchJoy.dx = dx / maxR;
    touchJoy.dy = dy / maxR;
  }
  touchAutoSprinting = Boolean(state.touchAutoSprint && norm >= 0.88);
  joyPad.classList.toggle('auto-sprint', touchAutoSprinting);
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}

function resetJoystickVisual() {
  touchJoy.active = false;
  touchJoy.id = null;
  touchJoy.dx = 0;
  touchJoy.dy = 0;
  touchAutoSprinting = false;
  joyPad.classList.remove('active', 'auto-sprint');
  joyZone.style.left = '';
  joyZone.style.bottom = '';
  joyKnob.style.transform = 'translate(0, 0)';
}

joyPad.addEventListener('touchstart', (e) => {
  e.preventDefault();
  lastTouchAt = performance.now();
  sound.ensureContext();
  if (touchJoy.active) return;
  const t = e.changedTouches[0];
  const padRect = joyPad.getBoundingClientRect();
  const half = (joyZone.offsetWidth || 104) * 0.5;
  const clampedX = Math.max(half + 6, Math.min(padRect.width - half - 6, t.clientX - padRect.left));
  const clampedBottom = Math.max(half + 6, Math.min(padRect.height - half - 6, padRect.bottom - t.clientY));
  joyZone.style.left = `${clampedX - half}px`;
  joyZone.style.bottom = `${clampedBottom - half}px`;

  touchJoy.active = true;
  touchJoy.id = t.identifier;
  touchJoy.originX = padRect.left + clampedX;
  touchJoy.originY = padRect.bottom - clampedBottom;
  joyPad.classList.add('active');
  updateJoystickFromTouch(t);
}, { passive: false });

joyPad.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === touchJoy.id) updateJoystickFromTouch(t);
  }
}, { passive: false });

const handleJoyEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchJoy.id) resetJoystickVisual();
  }
};
joyPad.addEventListener('touchend', handleJoyEnd, { passive: true });
joyPad.addEventListener('touchcancel', handleJoyEnd, { passive: true });

// Smooth Right-Half Touch Swipe Look + Clean Short-Tap Interact + Wiggle Scrub
canvas.addEventListener('touchstart', (e) => {
  lastTouchAt = performance.now();
  sound.ensureContext();
  if (state.phase !== 'playing' && state.phase !== 'decorate') return;
  e.preventDefault();
  elVolumePopover.classList.add('hidden');
  for (const t of e.changedTouches) {
    if (touchLookId === null && t.identifier !== touchJoy.id) {
      touchLookId = t.identifier;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
      touchLookStartX = t.clientX;
      touchLookStartY = t.clientY;
      touchLookStartTime = performance.now();
      touchLookMoved = false;
    }
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (state.phase !== 'playing' && state.phase !== 'decorate') return;
  e.preventDefault();
  const sens = state.touchSensitivity || 1.0;
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      const dx = t.clientX - lastLookX;
      const dy = t.clientY - lastLookY;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
      if (Math.hypot(t.clientX - touchLookStartX, t.clientY - touchLookStartY) > 10) {
        touchLookMoved = true;
      }
      if (isAimingScrubbable() && Math.abs(dx) >= 4) {
        scrubWiggleAccum += Math.abs(dx);
        if (scrubWiggleAccum >= 36) {
          scrubWiggleAccum = 0;
          applyScrubStroke(0.26);
          hapticTap(8);
        }
      }
      player.yaw -= dx * 0.0048 * sens;
      player.pitch = Math.max(-0.98, Math.min(0.82, player.pitch - dy * 0.0042 * sens));
    }
  }
}, { passive: false });

const handleCanvasTouchEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      const quickTap = !touchLookMoved && (performance.now() - touchLookStartTime < 220);
      touchLookId = null;
      if (quickTap && state.touchMode) {
        if (state.phase === 'decorate') {
          performDecorateAction();
          hapticTap(10);
        } else if (state.phase === 'playing' && currentTarget && currentTarget.type !== 'brew' && !(currentTarget.type === 'cook' && currentTarget.data?.kind === 'brew')) {
          performInteractStart();
          hapticTap(10);
        }
      }
    }
  }
};
canvas.addEventListener('touchend', handleCanvasTouchEnd, { passive: true });
canvas.addEventListener('touchcancel', () => { touchLookId = null; }, { passive: true });

// Multi-Touch Isolated Right-Thumb Action Buttons (Lifting Left Joystick NEVER breaks Hold-to-Brew!)
elTouchInteractBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  sound.ensureContext();
  interactPointerId = e.pointerId;
  elTouchInteractBtn.classList.add('pressed');
  try { elTouchInteractBtn.setPointerCapture(e.pointerId); } catch {}
  hapticTap(12);
  performInteractStart();
  if (state.phase === 'playing' && isAimingScrubbable()) {
    touchHoldScrubActive = true;
    touchHoldScrubTimer = 0.24;
  }
});

const releaseTouchInteract = (e) => {
  if (interactPointerId !== null && e.pointerId !== interactPointerId) return;
  interactPointerId = null;
  touchHoldScrubActive = false;
  elTouchInteractBtn.classList.remove('pressed');
  if (state.brewing.active) {
    finishBrewing();
    hapticTap(14);
  }
};
elTouchInteractBtn.addEventListener('pointerup', releaseTouchInteract);
elTouchInteractBtn.addEventListener('pointercancel', releaseTouchInteract);

elTouchExposeBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  hapticTap(18);
  tryExposeCheckoutGuest();
});

elTouchDropBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  hapticTap(10);
  dropHeldItemSafely();
});

elTouchSprintBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  touchSprintLocked = !touchSprintLocked;
  elTouchSprintBtn.classList.toggle('active', touchSprintLocked);
  elTouchSprintBtn.textContent = touchSprintLocked ? '冲刺中' : '冲刺';
  hapticTap(10);
});

elTouchRotateBtn?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  state.decorRotY += Math.PI / 2;
  sound.pickup();
  hapticTap(10);
});

elTouchPickupBtn?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  state.decorPickupMode = !state.decorPickupMode;
  renderDecorDock();
  updateTouchActionButtons();
  sound.pickup();
  hapticTap(10);
});

// Direct tap on Coin Inspection Card Buttons (super comfortable on Phones & Tablets!)
elInspectAcceptBtn?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  const guest = getAimedCheckoutGuest(currentTarget);
  if (!guest) return;
  sound.ensureContext();
  fpHand.triggerSwing(false);
  completeGuestCheckout(guest, 'accept');
  hideInspectCard();
  hapticTap(12);
});

elInspectExposeBtn?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  hapticTap(20);
  tryExposeCheckoutGuest();
});

// Auto-unlock audio & auto-enable touch controls on first real screen touch (unless manually turned off)
document.addEventListener('touchstart', () => {
  lastTouchAt = performance.now();
  sound.ensureContext();
  if (!state.touchMode && savedTouchPref !== 'off') {
    state.touchMode = true;
    exitGamePointerLock();
    syncTouchModeUI();
    syncPointerLockUI();
  }
}, { capture: true, passive: true });

function syncOrientationGuard() {
  if (!elRotateOverlay) return;
  const { w, h } = getViewportSize();
  const isPortrait = h > w + 24;
  const shouldGuard = isPortrait && (isTouchPrimaryDevice() || state.touchMode || w <= 640);
  elRotateOverlay.classList.toggle('hidden', !shouldGuard);
}

function syncTouchModeUI() {
  document.body.classList.toggle('touch-mode', state.touchMode);
  document.body.classList.toggle('decorating', state.phase === 'decorate');
  if (elTouchToggleBtn) {
    elTouchToggleBtn.classList.toggle('active', state.touchMode);
  }
  if (elTouchToggleLabel) {
    elTouchToggleLabel.textContent = state.touchMode ? '开' : '关';
  }
  if (elAutoSprintBtn) {
    elAutoSprintBtn.classList.toggle('active', state.touchAutoSprint);
  }
  if (elAutoSprintLabel) {
    elAutoSprintLabel.textContent = state.touchAutoSprint ? '开' : '关';
  }
  if (elTouchSensSlider) {
    elTouchSensSlider.value = String(Math.round((state.touchSensitivity || 1.0) * 100));
  }
  if (elTouchSensVal) {
    elTouchSensVal.textContent = `${(state.touchSensitivity || 1.0).toFixed(1)}x`;
  }
  if (elInspectAcceptBtn && elInspectExposeBtn) {
    elInspectAcceptBtn.textContent = state.touchMode ? '✅ 收钱结账' : '左键 / E 收钱结账';
    elInspectExposeBtn.textContent = state.touchMode ? '🚨 拍案拆穿假钱' : '右键 / R 拍案拆穿假钱';
  }
  if (elStartControlHint) {
    elStartControlHint.textContent = state.touchMode
      ? '左手摇杆走动 · 右手滑屏转视角 · 右下角大按钮互动（横屏体验最佳）'
      : '电脑挪动鼠标即可转视角，手机 / 平板横屏自动开启触屏操控';
  }
  if (elTouchDropBtn) {
    elTouchDropBtn.classList.toggle('empty', !state.heldItem);
  }
  if ((state.phase === 'playing' || state.phase === 'decorate') && state.touchMode) {
    elTouchControls.classList.remove('hidden');
    elPcTips.classList.add('hidden');
    updateTouchActionButtons();
  } else {
    elTouchControls.classList.add('hidden');
    resetJoystickVisual();
    touchHoldScrubActive = false;
    if (state.phase === 'playing') elPcTips.classList.remove('hidden');
  }
  syncOrientationGuard();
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
  syncDishSinkUI(false);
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
  const wantsSprint = (keys.has('ShiftLeft') || keys.has('ShiftRight') || touchSprintLocked || touchAutoSprinting) && moving;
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
  syncTouchModeUI();
  elPolicyModal.classList.remove('hidden');
}

// --- Dedicated Dave-the-Diver Style Staff Management Modal (12 Staff, Lv.1-10, Dual Skills & Free Lineup Slots!) ---
function deployStaffMember(staffId) {
  const emp = STAFF_MAP[staffId];
  if (!emp || (state.staffLevels[staffId] || 0) <= 0) return;
  if (emp.requiresSecondFloor && state.shopStage < 2) {
    sound.teaMiss();
    showBanner('🏗️ 需先在「装修扩建」解锁二楼百鬼食堂，才能派二楼员工上岗！', 2.8);
    return;
  }
  const cap = getDeptSlotCap(emp.dept, state.shopStage);
  const list = state.activeStaff[emp.dept] || [];
  if (list.includes(staffId)) return;
  if (list.length >= cap) {
    sound.teaMiss();
    showBanner(`📋 「${STAFF_DEPTS.find((d) => d.id === emp.dept)?.name}」上岗槽位已满（${list.length}/${cap}）！先点上方头像换下 1 位再上岗，或扩建解锁更多槽位！`, 3.4);
    return;
  }
  list.push(staffId);
  state.activeStaff[emp.dept] = list;
  syncAllWorkers();
  syncDishSinkUI(false);
  saveProgress();
  sound.bellStart();
  showBanner(`✅ 「${emp.name}」已上岗就位！`, 2.2);
}

function benchStaffMember(staffId) {
  const emp = STAFF_MAP[staffId];
  if (!emp) return;
  const list = state.activeStaff[emp.dept] || [];
  const idx = list.indexOf(staffId);
  if (idx === -1) return;
  list.splice(idx, 1);
  state.activeStaff[emp.dept] = list;
  syncAllWorkers();
  syncDishSinkUI(false);
  saveProgress();
  sound.pickup();
  showBanner(`🌙 「${emp.name}」已轮休待命（休假期间不扣夜薪）`, 2.0);
}

function renderHireList() {
  elHireCoins.textContent = String(state.coins);

  // 1) Top Active Lineup Bar across all 3 Departments
  if (elStaffSlotsBar) {
    elStaffSlotsBar.innerHTML = '';
    for (const dept of STAFF_DEPTS) {
      const cap = getDeptSlotCap(dept.id, state.shopStage);
      const locked = Boolean(dept.requiresSecondFloor && state.shopStage < 2);
      const deployedIds = state.activeStaff[dept.id] || [];
      const box = document.createElement('div');
      box.className = `staff-dept-box ${locked ? 'locked' : ''}`;
      box.innerHTML = `
        <div class="staff-dept-head">
          <span>${dept.icon} ${dept.name}</span>
          <span>${locked ? '需开启二楼' : `上岗 ${deployedIds.length}/${cap}`}</span>
        </div>
        <div class="staff-dept-slots"></div>
      `;
      const slotsEl = box.querySelector('.staff-dept-slots');
      if (locked) {
        const em = document.createElement('span');
        em.className = 'staff-slot-empty';
        em.textContent = '扩建至阶段 2 解锁二楼岗位';
        slotsEl.appendChild(em);
      } else {
        for (const sid of deployedIds) {
          const emp = STAFF_MAP[sid];
          if (!emp) continue;
          const lv = state.staffLevels[sid] || 1;
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'staff-slot-chip';
          chip.title = '点击让该员工休假换人';
          chip.innerHTML = `
            <span class="slot-mini-icon">${STAFF_PORTRAITS[sid] || UI_ICONS.tanukiIcon}</span>
            <span>${emp.name}</span>
            <span class="slot-lv">Lv.${lv}${lv >= STAFF_MAX_LEVEL ? '★' : ''}</span>
            <span>×</span>
          `;
          chip.addEventListener('click', () => {
            benchStaffMember(sid);
            renderHireList();
          });
          slotsEl.appendChild(chip);
        }
        for (let k = deployedIds.length; k < cap; k++) {
          const em = document.createElement('span');
          em.className = 'staff-slot-empty';
          em.textContent = '+ 空余上岗槽位';
          slotsEl.appendChild(em);
        }
      }
      elStaffSlotsBar.appendChild(box);
    }
  }

  // 2) Sync Department Filter Tabs
  if (elStaffDeptTabs) {
    elStaffDeptTabs.querySelectorAll('.staff-tab').forEach((tb) => {
      tb.classList.toggle('active', tb.dataset.dept === state.staffDeptFilter);
    });
  }

  // 3) Render Staff Roster Cards
  elHireList.innerHTML = '';
  const filtered = state.staffDeptFilter === 'all'
    ? STAFF_ROSTER
    : STAFF_ROSTER.filter((s) => s.dept === state.staffDeptFilter);

  for (const emp of filtered) {
    const lv = state.staffLevels[emp.id] || 0;
    const hired = lv > 0;
    const isMax = lv >= STAFF_MAX_LEVEL;
    const deployed = isStaffDeployed(emp.id);
    const deptLocked = Boolean(emp.requiresSecondFloor && state.shopStage < 2);
    const cap = getDeptSlotCap(emp.dept, state.shopStage);
    const deptFull = (state.activeStaff[emp.dept] || []).length >= cap;
    const cost = !hired ? emp.hireCost : isMax ? 0 : getStaffUpgradeCost(emp, lv);
    const wage = getStaffNightWage(emp, Math.max(1, lv));
    const deptMeta = STAFF_DEPTS.find((d) => d.id === emp.dept);

    const pipsHtml = Array.from({ length: STAFF_MAX_LEVEL }, (_, idx) => {
      const filled = idx < lv;
      const cls = isMax ? 'staff-lv-pip master' : filled ? 'staff-lv-pip filled' : 'staff-lv-pip';
      return `<span class="${cls}"></span>`;
    }).join('');

    const statusHtml = deployed
      ? '<span class="staff-status-tag on">已上岗</span>'
      : hired
      ? '<span class="staff-status-tag bench">待命中</span>'
      : '<span class="staff-status-tag unhired">未招募</span>';

    const card = document.createElement('div');
    card.className = `staff-card ${deployed ? 'deployed' : ''} ${deptLocked ? 'locked' : ''}`;
    card.innerHTML = `
      <div class="staff-card-top">
        <div class="hire-portrait">${STAFF_PORTRAITS[emp.id] || UI_ICONS.tanukiIcon}</div>
        <div class="staff-card-info">
          <div class="staff-card-head">
            <span class="hire-title">${emp.name}</span>
            <span class="staff-dept-tag">${deptMeta?.icon || ''} ${emp.title}</span>
            ${statusHtml}
            <span class="hire-lv-tag ${!hired ? 'muted' : ''}">${hired ? `Lv.${lv}/${STAFF_MAX_LEVEL}` : 'Lv.0'}</span>
          </div>
          <div class="staff-lv-bar" title="${getStaffStatSummary(emp, lv)}">${pipsHtml}</div>
        </div>
      </div>
      <div class="staff-skills">
        <div class="staff-skill-row ${hired ? 'active-skill' : ''}">
          <span class="staff-skill-badge">初始技 · ${emp.skill1.name}</span>${emp.skill1.desc}
        </div>
        <div class="staff-skill-row master-skill ${isMax ? 'unlocked' : 'locked-skill'}">
          <span class="staff-skill-badge">${isMax ? '✨ 已觉醒' : '🔒 Lv.10解锁'} · ${emp.skill10.name}</span>${emp.skill10.desc}
        </div>
      </div>
      <div class="staff-actions">
        <span class="staff-wage">${deployed ? `上岗夜薪 ${wage} 币/晚` : hired ? '休假待命 0 夜薪' : `预计夜薪 ${wage} 币/晚`}</span>
        <div class="staff-btn-group">
          ${
            hired
              ? `<button type="button" class="staff-action-btn ${deployed ? 'bench' : 'assign'}" data-act="toggle" ${!deployed && (deptLocked || deptFull) ? 'disabled' : ''}>${deployed ? '换下休假' : deptFull ? '槽位已满' : '派去上岗'}</button>`
              : ''
          }
          <button type="button" class="staff-action-btn ${isMax ? 'maxed' : hired ? 'upgrade' : ''}" data-act="buy" ${isMax || deptLocked || state.coins < cost ? 'disabled' : ''}>
            ${deptLocked ? '需开启二楼' : isMax ? '✨ 已满 10 级' : !hired ? `招募 ${cost} 币` : `升至 Lv.${lv + 1} (${cost}币)`}
          </button>
        </div>
      </div>
    `;

    const toggleBtn = card.querySelector('[data-act="toggle"]');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (deployed) benchStaffMember(emp.id);
        else deployStaffMember(emp.id);
        renderHireList();
      });
    }

    const buyBtn = card.querySelector('[data-act="buy"]');
    buyBtn.addEventListener('click', () => {
      if (isMax || deptLocked || state.coins < cost) return;
      state.coins -= cost;
      elCoins.textContent = String(state.coins);
      const nextLv = lv + 1;
      state.staffLevels[emp.id] = nextLv;
      if (nextLv === 1) {
        sound.bellStart();
        const curList = state.activeStaff[emp.dept] || [];
        if (curList.length < cap) {
          curList.push(emp.id);
          state.activeStaff[emp.dept] = curList;
          syncAllWorkers();
          showBanner(`🎉 招募「${emp.name}」成功并自动上岗！（满 10 级解锁「${emp.skill10.name}」）`, 3.4);
        } else {
          showBanner(`🎉 招募「${emp.name}」进入待命库！腾出上岗槽位即可派 TA 上岗！`, 3.2);
        }
      } else if (nextLv === STAFF_MAX_LEVEL) {
        sound.bossPurify();
        if (emp.id === 'blackCatWasher' && isStaffDeployed('blackCatWasher')) {
          state.cleanBowls = Math.min(getMaxBowls(), state.cleanBowls + 6);
        }
        syncDishSinkUI(false);
        showBanner(`🌟 「${emp.name}」满 10 级觉醒终极技能「${emp.skill10.name}」！${emp.skill10.desc}`, 4.6);
      } else {
        sound.cleanSparkle();
        showBanner(`⬆️ 「${emp.name}」升至 Lv.${nextLv}/${STAFF_MAX_LEVEL}！工作效率大幅提升！`, 2.4);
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
  syncTouchModeUI();
  renderHireList();
  elHireModal.classList.remove('hidden');
}

function closeHireModal() {
  elHireModal.classList.add('hidden');
  hoverLookReady = false;
  if (state.returnPhase === 'summary' || state.timeLeft <= 0) {
    state.phase = 'summary';
    renderSummaryRestockBar();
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
  syncTouchModeUI();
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

function syncSoundPresetButtons() {
  const activePreset = SOUND_VARIANTS.find((v) => SOUND_CATEGORIES.every((c) => sound.getChoice(c.id) === v)) || null;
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
      <div class="sound-row-title">${cat.icon || ''} ${cat.name}</div>
      <div class="sound-row-desc">${cat.desc}</div>
    `;
    row.appendChild(meta);

    const choicesWrap = document.createElement('div');
    choicesWrap.className = 'sound-choices';

    for (const v of SOUND_VARIANTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sound-choice-btn ${active === v ? 'active' : ''}`;
      btn.title = `${v.toUpperCase()} · ${cat.variants[v]}`;
      btn.textContent = `▶ ${v.toUpperCase()} ${cat.variants[v]}`;
      btn.addEventListener('pointerenter', () => {
        sound.loadClip(cat.id, v);
      }, { once: true });
      btn.addEventListener('click', async () => {
        btn.classList.add('playing');
        setTimeout(() => btn.classList.remove('playing'), 220);
        await sound.audition(cat.id, v);
        syncMuteButtons();
        choicesWrap.querySelectorAll('.sound-choice-btn').forEach((b, idx) => {
          b.classList.toggle('active', SOUND_VARIANTS[idx] === v);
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
  } else if (state.returnPhase === 'paused') {
    openPauseModal(true);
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
  applyGraphicsQuality();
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
  syncOrientationGuard();
}

async function lockLandscapeOrientation() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === 'function') {
      await screen.orientation.lock('landscape');
    }
  } catch {
    // Some browsers require fullscreen first or ignore JS lock (native WebView/APK honors manifest/AndroidManifest)
  }
}

async function openPauseModal(silent = false) {
  if (state.phase !== 'playing' && state.phase !== 'paused' && state.phase !== 'decorate' && state.phase !== 'sound') return;
  if (state.phase === 'decorate') {
    if (decorGhost) { scene.remove(decorGhost); decorGhost = null; }
    elDecorDock.classList.add('hidden');
    document.body.classList.remove('decorating');
    elDecorBtn.classList.remove('active');
    if (elDecorBtnLabel) elDecorBtnLabel.textContent = '装修扩建';
  }
  state.phase = 'paused';
  keys.clear();
  hideInspectCard();
  exitGamePointerLock();
  elVolumePopover.classList.add('hidden');
  if (elPauseSubtitle) {
    if (state.tutorial.active) {
      elPauseSubtitle.textContent = '试营业新手教学已暂停，随时可以回来继续体验！';
    } else {
      const mins = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
      const secs = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
      const nightLabel = state.night <= 10 ? `第 ${state.night}/10 晚` : `无尽第 ${state.night} 晚`;
      elPauseSubtitle.textContent = `当前 ${nightLabel} · 剩余 ${mins}:${secs} · 客人耐心与锅炉水温都已定格！`;
    }
  }
  elPauseModal?.classList.remove('hidden');
  elPauseBtn?.classList.add('active');
  syncTouchModeUI();
  if (!silent) sound.pickup();
}

function closePauseModal() {
  if (state.phase !== 'paused') return;
  elPauseModal?.classList.add('hidden');
  elPauseBtn?.classList.remove('active');
  state.phase = 'playing';
  lastTime = performance.now();
  hoverLookReady = false;
  elBottomStatus.classList.remove('hidden');
  syncTouchModeUI();
  requestGamePointerLock();
  sound.pickup();
}

function returnToTitleFromPause() {
  elPauseModal?.classList.add('hidden');
  elPauseBtn?.classList.remove('active');
  if (!state.tutorial.active) saveProgress();
  state.tutorial.active = false;
  state.guide2F.active = false;
  document.body.classList.remove('in-tutorial');
  elTutHud?.classList.add('hidden');
  world.setTutorialBeacon(null);
  state.phase = 'title';
  elTopHud.classList.add('hidden');
  elCrosshairWrap.classList.add('hidden');
  elBottomStatus.classList.add('hidden');
  elTouchControls.classList.add('hidden');
  elCrossAlertPill?.classList.add('hidden');
  elStartOverlay.classList.remove('hidden');
  const startLabel = document.getElementById('btn-start')?.querySelector('span:last-child');
  if (startLabel && state.tutorialCompleted) {
    startLabel.textContent = `继续第 ${state.night} 晚经营`;
  }
  elResetSaveBtn?.classList.remove('hidden');
  syncPointerLockUI();
  sound.pickup();
}

let crossAlertAccum = 0;
let lastCrossAlertSig = '';
function updateCrossFloorAlert(dt) {
  if (!elCrossAlertPill) return;
  if (state.shopStage < 2 || state.tutorial.active) {
    if (lastCrossAlertSig !== '') {
      lastCrossAlertSig = '';
      elCrossAlertPill.classList.add('hidden');
    }
    return;
  }
  crossAlertAccum += dt;
  if (crossAlertAccum < 0.25) return;
  crossAlertAccum = 0;

  const on2F = player.pos.y >= world.FLOOR2_Y * 0.5;
  let text = '';
  let urgent = false;

  if (on2F) {
    // Player is upstairs -> watch 1F emergencies!
    let checkoutCnt = 0;
    let checkoutUrgent = false;
    let waitTubCnt = 0;
    for (const g of guests) {
      if (g.state === 'checkout') {
        checkoutCnt++;
        if (g.checkoutTimer < g.checkoutMaxWait * 0.45) checkoutUrgent = true;
      } else if (g.state === 'entering' && g.patience < 0.85) {
        waitTubCnt++;
      }
    }
    const dirtyTubs = world.tubs.filter((t) => t.dirty && !t.occupant).length;
    if (checkoutCnt > 0) {
      text = `🚨 楼下 ${checkoutCnt} 人等结账！`;
      urgent = checkoutUrgent || checkoutCnt >= 2;
    } else if (state.boilerClogged || state.boilerTemp < 35) {
      text = state.boilerClogged ? '🔥 楼下锅炉卡壳啦！' : '🥶 楼下水温告急！';
      urgent = true;
    } else if (waitTubCnt > 0) {
      text = `♨️ 楼下 ${waitTubCnt} 人等空汤池`;
      urgent = waitTubCnt >= 2;
    } else if (dirtyTubs >= 2) {
      text = `🧼 楼下 ${dirtyTubs} 口脏池待刷`;
    }
  } else {
    // Player is downstairs -> watch 2F dining emergencies!
    let waitDiners = 0;
    let minPct = 1;
    for (const g of guests) {
      if (g.state === 'diningWait') {
        waitDiners++;
        const p = g.diningWaitTimer / Math.max(1, g.diningMaxWait);
        if (p < minPct) minPct = p;
      }
    }
    const dirtyTables = world.diningTables.filter((t) => t.unlocked && t.dirty).length;
    if (waitDiners > 0) {
      text = minPct < 0.48 ? `🚨 楼上 ${waitDiners} 桌催上菜！` : `🍜 楼上 ${waitDiners} 桌等上菜`;
      urgent = minPct < 0.48;
    } else if (dirtyTables >= 2) {
      text = `🧹 楼上 ${dirtyTables} 桌待收碗`;
    }
  }

  const sig = `${text}|${urgent ? 1 : 0}`;
  if (sig === lastCrossAlertSig) return;
  lastCrossAlertSig = sig;
  if (!text) {
    elCrossAlertPill.classList.add('hidden');
  } else {
    elCrossAlertPill.textContent = text;
    elCrossAlertPill.classList.toggle('urgent', urgent);
    elCrossAlertPill.classList.remove('hidden');
  }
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
      await lockLandscapeOrientation();
    } else if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    showBanner(
      state.touchMode
        ? '📱 当前浏览器限制自动全屏，直接横向旋转手机即可满屏游玩！'
        : '⚠️ 当前浏览器窗口限制了全屏，可按键盘 F11 切换全屏',
      2.6
    );
  }
  syncFullscreenButtons();
  setTimeout(resizeViewport, 80);
}

// --- Night Summary & 1-Click Full Shelf Restock ---
function calcRestockAllSummary() {
  let missingItems = 0;
  let totalCost = 0;
  for (const [k, def] of Object.entries(SUPPLY_CATALOG)) {
    if (def.isDish && state.shopStage < 2) continue;
    const cur = state.stock[k] ?? 0;
    if (cur < def.max) {
      missingItems++;
      if (def.restockCost > 0) {
        totalCost += Math.max(1, Math.ceil(def.restockCost * ((def.max - cur) / def.max)));
      }
    }
  }
  return { missingItems, totalCost };
}

function renderSummaryRestockBar() {
  if (!elSummaryRestockText || !elSummaryRestockBtn) return;
  const { missingItems, totalCost } = calcRestockAllSummary();
  if (missingItems === 0) {
    elSummaryRestockText.textContent = '✅ 全部药牌、小食与食材库存满满，明晚直接开工！';
    elSummaryRestockBtn.textContent = '库存已满';
    elSummaryRestockBtn.disabled = true;
    elSummaryRestockBtn.classList.remove('can-afford', 'cant-afford');
    return;
  }
  const canAfford = state.coins >= totalCost;
  elSummaryRestockText.textContent = `📦 有 ${missingItems} 类消耗品未满格，可在这里一键补齐`;
  elSummaryRestockBtn.textContent = totalCost === 0
    ? '🧺 一键免费叠满'
    : `📦 一键补满 (${totalCost} 妖币)`;
  elSummaryRestockBtn.disabled = !canAfford;
  elSummaryRestockBtn.classList.toggle('can-afford', canAfford);
  elSummaryRestockBtn.classList.toggle('cant-afford', !canAfford);
}

function performSummaryRestockAll() {
  const { missingItems, totalCost } = calcRestockAllSummary();
  if (missingItems === 0) return;
  if (state.coins < totalCost) {
    showBanner(`🪙 妖币还差 ${totalCost - state.coins}，先少买点或明天再补吧！`, 2.4);
    sound.teaMiss();
    return;
  }
  state.coins -= totalCost;
  elCoins.textContent = String(state.coins);
  elHireCoins.textContent = String(state.coins);
  for (const [k, def] of Object.entries(SUPPLY_CATALOG)) {
    if (def.isDish && state.shopStage < 2) continue;
    state.stock[k] = def.max;
  }
  syncAllStationStockVisuals();
  saveProgress();
  renderSummaryRestockBar();
  sound.cleanSparkle();
  showBanner(`📦 已一键补满全部 ${missingItems} 类货架库存${totalCost > 0 ? `（花费 ${totalCost} 妖币）` : ''}！`, 2.6);
}

function openSummaryModal() {
  state.phase = 'summary';
  if (state.guide2F.active) {
    state.guide2F.active = false;
    document.body.classList.remove('in-tutorial');
    elTutHud?.classList.add('hidden');
    world.setTutorialBeacon(null);
  }
  elCrossAlertPill?.classList.add('hidden');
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
  // Deduct realistic nightly operating upkeep (lantern oil / hot-spring water + ONLY deployed staff night wages!)
  const facilityUpkeep = 15 + (state.shopStage - 1) * 20;
  let staffWages = 0;
  for (const dept of STAFF_DEPTS) {
    for (const sid of state.activeStaff[dept.id] || []) {
      const emp = STAFF_MAP[sid];
      const lv = state.staffLevels[sid] || 0;
      if (emp && lv > 0) staffWages += getStaffNightWage(emp, lv);
    }
  }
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
  renderSummaryRestockBar();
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
  state.cleanBowls = getMaxBowls();
  state.dirtySinkBowls = 0;
  state.sinkWashProgress = 0;
  state.cookGuardUntil = 0;
  for (const w of workers) {
    w.carryingDirty = 0;
    w.washProg = 0;
    w.cookProgress = 0;
    w.assignedGuestId = null;
    w.assignedTableId = null;
    if (w.extras?.dirtyBowlsOnTray) w.extras.dirtyBowlsOnTray.visible = false;
  }
  syncDishSinkUI(false);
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

// --- Interactive 8-Step Guided 3D Trial Night Tutorial (试营业新手教学关卡) ---
const TUTORIAL_STEP_COUNT = 8;
const _tutStationPos = new THREE.Vector3();

function getInteractableWorldPos(id, fallback) {
  const item = world.interactables.find((it) => it.id === id);
  if (item && item.mesh) {
    item.mesh.getWorldPosition(_tutStationPos);
    return _tutStationPos.clone();
  }
  return fallback.clone();
}

function renderTutorialHudText() {
  if (!state.tutorial.active || !elTutHud) return;
  const step = state.tutorial.step;
  const touch = state.touchMode;
  const tap = touch ? '点右下角大按钮' : '按 左键 / E';
  const hold = touch ? '按住右下角「按住制作」' : '按住 左键 / E';

  const specs = [
    {
      title: '拿取「柚子药牌」',
      desc: touch
        ? '用左手摇杆走到右侧柜台，滑屏对准发光的「柚子药牌」点「拿取」'
        : '用 WASD 走到右侧柜台，准星对准发光的「柚子药牌」按 左键 / E 拿起来',
    },
    {
      title: '把药牌投进 1 号木汤池',
      desc: state.heldItem === 'yuzu'
        ? `转身走到左侧「1 号木汤池」旁，对准河童泡的池子${tap}丢进柚子药牌！`
        : `先把右侧柜台的「柚子药牌」拿在手里，再投进左侧河童的 1 号木汤池！`,
    },
    {
      title: state.heldItem === 'matcha' ? '把「热抹茶」递给河童' : '控温现沏「热抹茶」',
      desc: state.heldItem === 'matcha'
        ? `热抹茶沏好啦！端回 1 号木汤池，对准河童${tap}递给他赚小费！`
        : `河童想喝热抹茶！走到柜台南端抹茶台，${hold}不放，白条到金色完美区松手！`,
    },
    {
      title: '给红砖锅炉添煤升温',
      desc: `水温降到 54% 啦！快走到东墙边「红砖大锅炉」前，${tap}铲一铲煤烧暖汤池！`,
    },
    {
      title: '收银台收下河童的真妖币',
      desc: touch
        ? '河童泡完来收银台啦！瞄一眼确认是真金「汤」字妖币，点「收钱」结账！'
        : '河童泡完来收银台啦！瞄一眼确认是真金「汤」字妖币，按 左键 / E 收钱结账！',
    },
    {
      title: '火眼金睛！拆穿狸猫树叶假钱',
      desc: touch
        ? '抓现行！狸猫递的假币长着绿叶脉，看清后点红色「拆穿假钱」赢双倍赔付！'
        : '抓现行！狸猫递的假币长着绿叶脉，看清后按 右键 / R（或点拆穿）赢双倍赔付！',
    },
    {
      title: '刷干净河童泡过的脏汤池',
      desc: touch
        ? '1 号池变脏啦！回到 1 号木汤池，对准脏水长按「长按刷池」或左右滑屏刷净！'
        : '1 号池变脏啦！回到 1 号木汤池，对准脏水左右晃动鼠标（或点击）刷干净！',
    },
    {
      title: state.phase === 'decorate' ? '对准空地摆下「迎宾红毯」' : '打开「装修扩建」体验 DIY',
      desc: state.phase === 'decorate'
        ? (touch
            ? '滑屏把准星对准空地板亮出绿光，点右下角「摆放」免费放下送你的迎宾红毯！'
            : '把准星对准大厅空地板亮出绿光，按 左键 / E 免费摆下送你的迎宾红毯（R 旋转）！')
        : (touch
            ? '最后一步！点右上角「装修扩建」木牌，把送你的免费迎宾红毯摆在店里！'
            : '最后一步！按 F（或点右上角「装修扩建」木牌），免费摆下送你的迎宾红毯！'),
    },
  ];

  const cur = specs[Math.min(specs.length - 1, Math.max(0, step))];
  if (elTutStepBadge) elTutStepBadge.textContent = `${step + 1}/${TUTORIAL_STEP_COUNT}`;
  if (elTutTitle) elTutTitle.textContent = cur.title;
  if (elTutDesc) elTutDesc.textContent = cur.desc;
  if (elTutPips) {
    elTutPips.innerHTML = Array.from({ length: TUTORIAL_STEP_COUNT }, (_, idx) => {
      const cls = idx < step ? 'done' : idx === step ? 'active' : '';
      return `<span class="tut-pip ${cls}"></span>`;
    }).join('');
  }
}

function advanceTutorialStep(nextStep) {
  if (!state.tutorial.active) return;
  state.tutorial.step = nextStep;
  sound.cleanSparkle();

  const tub1 = world.tubs[0];
  const kappa = state.tutorial.kappa;

  if (nextStep === 2 && kappa) {
    // Kappa immediately asks for hot Matcha!
    kappa.wantedSnack = 'matcha';
    kappa.snackRequested = true;
    kappa.snackSatisfied = false;
    showBanner('✨ 药浴投得真准！河童泡美了，现在想来一杯现沏热抹茶～', 3.0);
  } else if (nextStep === 3) {
    state.tutorial.boilerDone = false;
    state.boilerTemp = 54;
    showBanner('🍵 抹茶香气四溢！顺便去东边红砖大锅炉添一铲煤保温吧！', 3.0);
  } else if (nextStep === 4 && kappa && tub1) {
    // Kappa finishes bathing, dirties tub1 for later scrubbing, and heads to reception with a REAL gold coin!
    if (kappa.extras?.headTowel) kappa.extras.headTowel.visible = false;
    kappa.root.position.copy(tub1.entryPoint);
    kappa.body.position.set(0, 0, 0);
    tub1.occupant = null;
    tub1.dirty = true;
    tub1.scrubProgress = 0;
    world.applyTubVisual(tub1);
    kappa.targetTub = null;
    kappa.snackRequested = false;
    kappa.fakeCoinActive = false;
    kappa.speed = Math.max(kappa.speed, 3.4);
    kappa.state = 'toCheckout';
    updateBubbleSprite(kappa.bubble, { icon: '💰', label: '去结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
    showBanner('🔥 炉火旺起来了！河童泡完正走向北边收银台结账，快过去收钱吧！', 3.4);
  } else if (nextStep === 5) {
    // Spawn cheeky Tanuki right at reception counter holding an unmistakable green-veined fake leaf coin!
    spawnGuest('tanuki');
    const tanuki = guests[guests.length - 1];
    if (tanuki) {
      state.tutorial.tanuki = tanuki;
      tanuki.root.position.copy(world.receptionPoint).add(new THREE.Vector3(-0.2, 0, 0.55));
      tanuki.root.rotation.y = Math.PI;
      tanuki.state = 'checkout';
      tanuki.checkoutMaxWait = 999;
      tanuki.checkoutTimer = 999;
      tanuki.fakeCoinActive = true;
      tanuki.fakeCoinVariant = 0; // Unmistakable green leaf veins & stem!
      tanuki.fakeLeafTellCd = 0.6;
      updateBubbleSprite(tanuki.bubble, { icon: '🪙', label: '等结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
    }
    showBanner('🚨 等等！有只贪吃狸猫凑到收银台想拿树叶冒充妖币！看清绿叶纹当场拆穿它！', 3.8);
  } else if (nextStep === 6 && tub1) {
    tub1.dirty = true;
    tub1.scrubProgress = 0;
    world.applyTubVisual(tub1);
    showBanner('💥 干得漂亮！现在去把河童泡脏的 1 号木汤池刷得亮晶晶吧！', 3.2);
  } else if (nextStep === 7) {
    if (!state.tutorial.isReplay || (state.decorBag.carpet || 0) <= 0) {
      state.decorBag.carpet = (state.decorBag.carpet || 0) + 1;
    }
    state.decorTab = 'decor';
    state.decorSelectedId = 'carpet';
    showBanner('✨ 汤池亮晶晶！送你 1 块免费「迎宾红毯」，打开装修摆在店里就能毕业啦！', 3.6);
  }

  renderTutorialHudText();
}

function updateTutorialCompass(targetPos) {
  if (!elTutCompass || !targetPos) return;
  const dx = targetPos.x - player.pos.x;
  const dz = targetPos.z - player.pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.35) {
    elTutCompass.textContent = '✨ 就在手边';
    elTutCompass.classList.remove('turn');
    return;
  }
  const nx = dx / dist;
  const nz = dz / dist;
  const fwdX = -Math.sin(player.yaw);
  const fwdZ = -Math.cos(player.yaw);
  const rightX = Math.cos(player.yaw);
  const rightZ = -Math.sin(player.yaw);
  const fwdDot = nx * fwdX + nz * fwdZ;
  const rightDot = nx * rightX + nz * rightZ;

  if (fwdDot > 0.68) {
    elTutCompass.textContent = `⬆️ 就在前方 · ${dist.toFixed(1)}m`;
    elTutCompass.classList.remove('turn');
  } else if (fwdDot < -0.45) {
    elTutCompass.textContent = `🔄 转身看身后 · ${dist.toFixed(1)}m`;
    elTutCompass.classList.add('turn');
  } else if (rightDot > 0) {
    elTutCompass.textContent = `➡️ 往右转看 · ${dist.toFixed(1)}m`;
    elTutCompass.classList.add('turn');
  } else {
    elTutCompass.textContent = `⬅️ 往左转看 · ${dist.toFixed(1)}m`;
    elTutCompass.classList.add('turn');
  }
}

let lastTutRenderSig = '';
function updateTutorialLogic() {
  if (!state.tutorial.active) {
    world.setTutorialBeacon(null);
    return;
  }
  const step = state.tutorial.step;
  const tub1 = world.tubs[0];
  const kappa = state.tutorial.kappa;
  const tanuki = state.tutorial.tanuki;

  // Automatic step completion detectors!
  if (step === 0 && state.heldItem === 'yuzu') {
    advanceTutorialStep(1);
    return;
  }
  if (step === 1 && kappa && kappa.herbSatisfied) {
    advanceTutorialStep(2);
    return;
  }
  if (step === 2 && kappa && kappa.snackSatisfied) {
    advanceTutorialStep(3);
    return;
  }
  if (step === 3 && state.tutorial.boilerDone) {
    advanceTutorialStep(4);
    return;
  }
  if (step === 6 && tub1 && !tub1.dirty) {
    advanceTutorialStep(7);
    return;
  }

  // Auto-select gifted Welcome Carpet once player opens Decorate Mode on Step 7!
  if (step === 7 && state.phase === 'decorate' && state.decorSelectedId !== 'carpet' && (state.decorBag.carpet || 0) > 0) {
    state.decorTab = 'decor';
    state.decorSelectedId = 'carpet';
    state.decorPickupMode = false;
    rebuildDecorGhost('carpet');
    renderDecorDock();
  }

  // Re-render instruction text only when dynamic sub-state changes
  const sig = `${step}|${state.heldItem || ''}|${state.phase}|${state.touchMode}`;
  if (sig !== lastTutRenderSig) {
    lastTutRenderSig = sig;
    renderTutorialHudText();
  }

  // Resolve exact live 3D Golden Waypoint Beacon target!
  let targetPos = null;
  let beaconLabel = '';
  if (step === 0) {
    targetPos = getInteractableWorldPos('yuzu', new THREE.Vector3(7.4, 0.9, -0.8));
    targetPos.y = 0.72;
    beaconLabel = '★ 拿柚子药牌';
  } else if (step === 1) {
    if (state.heldItem === 'yuzu' && tub1) {
      targetPos = new THREE.Vector3(tub1.x, 0.65, tub1.z);
      beaconLabel = '★ 投进 1 号汤池';
    } else {
      targetPos = getInteractableWorldPos('yuzu', new THREE.Vector3(7.4, 0.9, -0.8));
      targetPos.y = 0.72;
      beaconLabel = '★ 拿柚子药牌';
    }
  } else if (step === 2) {
    if (state.heldItem === 'matcha' && kappa) {
      targetPos = kappa.root.position.clone().setY(0.75);
      beaconLabel = '★ 递给河童';
    } else {
      targetPos = getInteractableWorldPos('matcha', new THREE.Vector3(7.4, 0.9, 4.1));
      targetPos.y = 0.72;
      beaconLabel = '★ 按住沏抹茶';
    }
  } else if (step === 3) {
    targetPos = new THREE.Vector3(7.1, 0.35, -3.2);
    beaconLabel = '★ 红砖锅炉添煤';
  } else if (step === 4 && kappa) {
    targetPos = kappa.root.position.clone().setY(0.1);
    beaconLabel = '★ 真币收钱';
  } else if (step === 5 && tanuki) {
    targetPos = tanuki.root.position.clone().setY(0.1);
    beaconLabel = '★ 拆穿树叶假钱!';
  } else if (step === 6 && tub1) {
    targetPos = new THREE.Vector3(tub1.x, 0.65, tub1.z);
    beaconLabel = '★ 晃动刷净脏池';
  } else if (step === 7) {
    targetPos = new THREE.Vector3(0.0, 0.04, -2.0);
    beaconLabel = state.phase === 'decorate' ? '★ 对准地板摆放' : '★ 打开装修摆红毯';
  }

  if (targetPos) {
    state.tutorial.beaconPos.copy(targetPos);
    world.setTutorialBeacon(targetPos, beaconLabel);
    updateTutorialCompass(targetPos);
  }
}

function startTutorial(isReplay = false) {
  state.guide2F.active = false;
  if (elTutTagLabel) elTutTagLabel.textContent = '🎓 试营业教学';
  if (elTutSkipBtn) elTutSkipBtn.textContent = '跳过教学';
  state.tutorial.active = true;
  state.tutorial.isReplay = Boolean(isReplay);
  state.tutorial.step = 0;
  state.tutorial.boilerDone = false;
  state.tutorial.kappa = null;
  state.tutorial.tanuki = null;
  lastTutRenderSig = '';

  state.phase = 'playing';
  state.timeLeft = NIGHT_DURATION;
  state.boilerTemp = 92;
  state.boilerClogged = false;
  state.boilerClogHits = 0;
  state.combo = 1;
  hoverLookReady = false;

  world.setWeather('clear');
  world.setBoilerClogged(false);
  elComboPill.classList.add('hidden');
  elPolicyPill.classList.add('hidden');
  elFloorPill.classList.add('hidden');
  elGrillPill.classList.add('hidden');
  elBowlsPill.classList.add('hidden');
  elBlessingPill.classList.add('hidden');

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
    t.herb = t.isCold ? 'cold' : 'clear';
    world.applyTubVisual(t);
  }

  state.stock = createFullStock();
  syncAllStationStockVisuals();
  setHeldItem(null);

  // Position player nicely in 1F foyer facing the right-hand supply counter!
  player.pos.set(0.6, 1.58, 1.8);
  player.yaw = -1.15;
  player.pitch = -0.06;

  // Spawn friendly Tutorial Kappa sitting happily in Tub 1 waiting for Yuzu bath!
  spawnGuest('kappa');
  const kappa = guests[guests.length - 1];
  const tub1 = world.tubs[0];
  if (kappa && tub1) {
    state.tutorial.kappa = kappa;
    tub1.occupant = kappa;
    kappa.targetTub = tub1;
    kappa.state = 'soaking';
    kappa.wantedHerb = 'yuzu';
    kappa.herbSatisfied = false;
    kappa.wantedSnack = 'matcha';
    kappa.snackRequested = false;
    kappa.snackSatisfied = false;
    kappa.soakTimer = 0;
    kappa.soakDuration = 999;
    kappa.root.position.copy(tub1.soakPoint);
    kappa.root.rotation.y = 0.72;
    if (kappa.extras?.headTowel) kappa.extras.headTowel.visible = true;
  }

  elNight.textContent = '试营业教学';
  elClock.textContent = '不限时';
  lastClockText = '不限时';
  elCoins.textContent = String(state.coins);

  elStartOverlay.classList.add('hidden');
  elPolicyModal.classList.add('hidden');
  elSummaryModal.classList.add('hidden');
  elHireModal.classList.add('hidden');
  elCodexModal.classList.add('hidden');
  elSoundModal.classList.add('hidden');
  elTutDoneModal?.classList.add('hidden');
  hideInspectCard();

  elTopHud.classList.remove('hidden');
  elCrosshairWrap.classList.remove('hidden');
  elBottomStatus.classList.remove('hidden');
  elTutHud?.classList.remove('hidden');
  document.body.classList.add('in-tutorial');
  syncTouchModeUI();
  renderTutorialHudText();
  updateTutorialLogic();

  sound.ensureContext();
  sound.bellStart();
  sound.startAmbientChimes();
  requestGamePointerLock();
  showBanner('🎓 欢迎来到「妖怪汤屋」试营业！跟着金色发光箭头，1 分钟轻松上手全部核心玩法！', 4.0);
}

function finishTutorial(graduated = true) {
  if (!state.tutorial.active) return;
  const wasReplay = state.tutorial.isReplay || state.tutorialCompleted;
  state.tutorial.active = false;
  state.tutorial.kappa = null;
  state.tutorial.tanuki = null;
  world.setTutorialBeacon(null);
  elTutHud?.classList.add('hidden');
  document.body.classList.remove('in-tutorial');
  hideInspectCard();

  if (state.phase === 'decorate') {
    if (decorGhost) {
      scene.remove(decorGhost);
      decorGhost = null;
    }
    decorGhostDefId = null;
    decorAimedPlacedUid = null;
    elDecorDock.classList.add('hidden');
    document.body.classList.remove('decorating');
    elDecorBtn.classList.remove('active');
    if (elDecorBtnLabel) elDecorBtnLabel.textContent = '装修扩建';
  }

  for (let i = guests.length - 1; i >= 0; i--) {
    if (guests[i].targetTub) guests[i].targetTub.occupant = null;
    removeGuest(guests[i]);
  }
  for (const t of world.tubs) {
    t.occupant = null;
    t.dirty = false;
    t.scrubProgress = 0;
    world.applyTubVisual(t);
  }

  state.tutorialCompleted = true;
  if (graduated && !wasReplay) {
    state.coins += 65;
    elCoins.textContent = String(state.coins);
    elHireCoins.textContent = String(state.coins);
  }
  saveProgress();

  if (graduated) {
    state.phase = 'policy';
    exitGamePointerLock();
    syncTouchModeUI();
    const rewardBox = elTutDoneModal?.querySelector('.tut-reward-box strong');
    if (rewardBox) {
      rewardBox.textContent = wasReplay
        ? '温习试营业教学完成！现在就可以继续你的汤屋经营啦！'
        : '启动资金 +65 妖币 · 刚摆好的「迎宾红毯」已永久留店！';
    }
    const finishBtnSpan = elTutFinishStartBtn?.querySelector('span:last-child');
    if (finishBtnSpan) {
      finishBtnSpan.textContent = `挑选第 ${state.night} 晚营业木牌，正式开张！`;
    }
    elTutDoneModal?.classList.remove('hidden');
    sound.bossPurify();
  } else {
    openPolicyModal();
  }
}

// --- 2F Izakaya First-Visit 30s Guided Tour (3 Crisp Steps!) ---
const GUIDE_2F_STEP_COUNT = 3;
let last2FGuideSig = '';

function render2FGuideHud() {
  if (!state.guide2F.active || !elTutHud) return;
  const s = state.guide2F.step;
  const steps = [
    {
      title: '认识二楼「料理台」',
      desc: '右侧一排料理台可烤鳗鱼（翻面刷酱）、煮拉面、切寿司和温清酒；先走近料理台看看吧！',
    },
    {
      title: '认识「二楼客桌」与上菜',
      desc: '干饭妖怪上楼后会坐在这里点宵夜！做好菜靠近桌边即可上菜，记得留意跨层急事提醒哦。',
    },
    {
      title: '认识「洗碗池」与净碗循环',
      desc: '客人吃完桌上会留脏碗，收桌放到洗碗池晃动刷净才有碗用（也可在员工台雇三花猫娘代劳）！',
    },
  ];
  const cur = steps[Math.min(s, steps.length - 1)];
  if (elTutTagLabel) elTutTagLabel.textContent = '🍜 二楼食堂引导';
  if (elTutSkipBtn) elTutSkipBtn.textContent = '跳过引导';
  if (elTutStepBadge) elTutStepBadge.textContent = `${s + 1}/${GUIDE_2F_STEP_COUNT}`;
  if (elTutTitle) elTutTitle.textContent = cur.title;
  if (elTutDesc) elTutDesc.textContent = cur.desc;
  if (elTutPips) {
    elTutPips.innerHTML = Array.from({ length: GUIDE_2F_STEP_COUNT }, (_, idx) => {
      const cls = idx < s ? 'done' : idx === s ? 'active' : '';
      return `<span class="tut-pip ${cls}"></span>`;
    }).join('');
  }
}

function startSecondFloorGuide() {
  if (state.secondFloorGuided || state.guide2F.active || state.tutorial.active) return;
  state.guide2F.active = true;
  state.guide2F.step = 0;
  last2FGuideSig = '';
  document.body.classList.add('in-tutorial');
  elTutHud?.classList.remove('hidden');
  render2FGuideHud();
  sound.bellStart();
  showBanner('🍜 欢迎首次登上二楼「百鬼食堂」！跟着 3 步金光认识料理台、餐桌和洗碗池（完成奖 +40 妖币）！', 4.0);
}

function finishSecondFloorGuide(completed = true) {
  if (!state.guide2F.active) return;
  state.guide2F.active = false;
  state.secondFloorGuided = true;
  document.body.classList.remove('in-tutorial');
  elTutHud?.classList.add('hidden');
  world.setTutorialBeacon(null);
  if (completed) {
    state.coins += 40;
    elCoins.textContent = String(state.coins);
    elHireCoins.textContent = String(state.coins);
    sound.bossPurify();
    world.spawnScrubBubbles(player.pos.x, player.pos.y + 0.3, player.pos.z, 0xffe066, 18);
    showBanner('🎉 二楼「百鬼食堂」巡礼完成！送上二楼开张礼金 +40 妖币，大展厨艺吧！', 4.0);
  } else {
    showBanner('⏩ 已跳过二楼引导，祝百鬼食堂生意兴隆！', 2.4);
  }
  saveProgress();
}

function updateSecondFloorGuide() {
  if (state.tutorial.active) return;
  if (!state.secondFloorGuided && !state.guide2F.active && state.shopStage >= 2 && player.pos.y >= world.FLOOR2_Y - 0.55) {
    startSecondFloorGuide();
    return;
  }
  if (!state.guide2F.active) return;

  const s = state.guide2F.step;
  const on2F = player.pos.y >= world.FLOOR2_Y - 0.65;
  const tbl0 = world.diningTables.find((t) => t.unlocked) || world.diningTables[0];
  let targetPos = null;
  let beaconLabel = '';

  if (s === 0) {
    targetPos = new THREE.Vector3(7.1, world.FLOOR2_Y + 0.72, -1.6);
    beaconLabel = '★ 二楼料理台';
    const cookedAny =
      DISH_IDS.includes(state.heldItem) ||
      state.grills.eel.active ||
      state.grills.fish.active ||
      state.pots.ramen.active ||
      state.pots.oden.active;
    if (on2F && (cookedAny || (player.pos.x >= 5.0 && player.pos.z >= -4.2 && player.pos.z <= 3.6))) {
      state.guide2F.step = 1;
      sound.cleanSparkle();
      render2FGuideHud();
      showBanner('✅ 料理台认全啦！下一步去看看二楼客桌～', 2.4);
      return;
    }
  } else if (s === 1) {
    targetPos = tbl0
      ? new THREE.Vector3(tbl0.x, world.FLOOR2_Y + 0.72, tbl0.z)
      : new THREE.Vector3(-4.2, world.FLOOR2_Y + 0.72, -1.2);
    beaconLabel = '★ 二楼客桌';
    const dist = Math.hypot(player.pos.x - targetPos.x, player.pos.z - targetPos.z);
    if (on2F && dist < 2.55) {
      state.guide2F.step = 2;
      sound.cleanSparkle();
      render2FGuideHud();
      showBanner('✅ 最后一步！去东南角认识「洗碗池」就领 40 妖币开张红包！', 2.8);
      return;
    }
  } else if (s === 2) {
    targetPos = world.dishSinkWorldPos.clone();
    targetPos.y = world.FLOOR2_Y + 0.72;
    beaconLabel = '★ 二楼洗碗池';
    const dist = Math.hypot(player.pos.x - targetPos.x, player.pos.z - targetPos.z);
    if (on2F && dist < 2.45) {
      finishSecondFloorGuide(true);
      return;
    }
  }

  const sig = `${s}`;
  if (sig !== last2FGuideSig) {
    last2FGuideSig = sig;
    render2FGuideHud();
  }
  if (targetPos) {
    world.setTutorialBeacon(targetPos, beaconLabel);
    updateTutorialCompass(targetPos);
  }
}

function skipTutorial() {
  if (state.guide2F.active) {
    finishSecondFloorGuide(false);
    return;
  }
  if (state.tutorial.active) {
    showBanner('⏩ 已跳过试营业教学，直接挑选木牌正式开张！', 2.4);
    finishTutorial(false);
  } else {
    state.tutorialCompleted = true;
    saveProgress();
    openPolicyModal();
  }
}

// --- UI Button Wiring ---
document.getElementById('btn-start').addEventListener('click', () => {
  sound.ensureContext();
  if (!state.tutorialCompleted) {
    startTutorial(false);
  } else {
    openPolicyModal();
  }
});
elStartSkipTutBtn?.addEventListener('click', () => {
  sound.ensureContext();
  if (!state.tutorialCompleted) {
    skipTutorial();
  } else {
    startTutorial(true);
  }
});
elTutSkipBtn?.addEventListener('click', skipTutorial);
elTutFinishStartBtn?.addEventListener('click', () => {
  elTutDoneModal?.classList.add('hidden');
  openPolicyModal();
});
elReplayTutBtn?.addEventListener('click', () => {
  elSoundModal.classList.add('hidden');
  if (elSoundPickerBtn) elSoundPickerBtn.classList.remove('active');
  startTutorial(state.tutorialCompleted);
});
elResetSaveBtn.addEventListener('click', () => {
  resettingSave = true;
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem('yokai_bathhouse_save_v3');
  } catch {
    // ignore storage errors
  }
  window.location.reload();
});
document.getElementById('btn-hire').addEventListener('click', openHireModal);
document.getElementById('btn-close-hire').addEventListener('click', closeHireModal);
document.getElementById('btn-x-hire')?.addEventListener('click', closeHireModal);
document.getElementById('btn-goto-decor').addEventListener('click', () => {
  elHireModal.classList.add('hidden');
  enterDecorateMode('equip');
});
if (elStaffDeptTabs) {
  elStaffDeptTabs.querySelectorAll('.staff-tab').forEach((tb) => {
    tb.addEventListener('click', () => {
      state.staffDeptFilter = tb.dataset.dept || 'all';
      renderHireList();
    });
  });
}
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
    showBanner(`🎵 已一键切换整套「${SOUND_PRESETS[preset]}」音效与音乐！`, 2.4);
  });
});
if (elQualityBtn) elQualityBtn.addEventListener('click', toggleQualityMode);
elPauseBtn?.addEventListener('click', () => {
  if (state.phase === 'paused') closePauseModal();
  else if (state.phase === 'playing' || state.phase === 'decorate') openPauseModal();
});
document.getElementById('btn-pause-resume')?.addEventListener('click', closePauseModal);
document.getElementById('btn-pause-decor')?.addEventListener('click', () => {
  elPauseModal?.classList.add('hidden');
  elPauseBtn?.classList.remove('active');
  state.phase = 'paused';
  enterDecorateMode('decor');
  state.returnPhase = 'paused';
});
document.getElementById('btn-pause-settings')?.addEventListener('click', () => {
  elPauseModal?.classList.add('hidden');
  elPauseBtn?.classList.remove('active');
  state.phase = 'paused';
  openSoundModal();
});
document.getElementById('btn-pause-title')?.addEventListener('click', returnToTitleFromPause);
elFullscreenBtn.addEventListener('click', toggleFullscreen);
elStartFullscreenBtn.addEventListener('click', toggleFullscreen);
syncQualityButton();

// Cleanly silence & close audio when closing/hiding tab + AUTO-PAUSE active gameplay so guests never run away!
window.addEventListener('pagehide', () => {
  if (state.phase !== 'title') saveProgress();
  sound.shutdown();
});
window.addEventListener('beforeunload', () => {
  if (state.phase !== 'title') saveProgress();
  sound.shutdown();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state.phase === 'playing' && !state.tutorial.active) {
      openPauseModal(true);
    }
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
elDecorUndoBtn?.addEventListener('click', undoLastPlacedDecor);
elDecorElegBtn?.addEventListener('click', () => {
  state.decorTab = 'expand';
  state.decorPickupMode = false;
  rebuildDecorGhost(null);
  renderDecorDock();
  sound.pickup();
});
elSummaryRestockBtn?.addEventListener('click', performSummaryRestockAll);
elExportSaveBtn?.addEventListener('click', async () => {
  try {
    const payload = buildSavePayload();
    const code = encodeSaveCode(payload);
    if (elSaveCodeInput) {
      elSaveCodeInput.value = code;
      elSaveCodeInput.focus();
      elSaveCodeInput.select();
    }
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(code);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (elSaveCodeMsg) {
      elSaveCodeMsg.className = 'save-code-msg ok';
      elSaveCodeMsg.textContent = copied
        ? `✅ 存档码已生成并复制到剪贴板！（第 ${payload.night} 晚 · ${payload.coins} 妖币）`
        : `✅ 存档码已生成在下方输入框中，请全选复制妥善保管！（第 ${payload.night} 晚 · ${payload.coins} 妖币）`;
    }
    sound.cleanSparkle();
  } catch {
    if (elSaveCodeMsg) {
      elSaveCodeMsg.className = 'save-code-msg err';
      elSaveCodeMsg.textContent = '⚠️ 生成存档码失败，请重试。';
    }
    sound.teaMiss();
  }
});
elImportSaveBtn?.addEventListener('click', () => {
  try {
    const data = decodeSaveCode(elSaveCodeInput?.value || '');
    if (!data) {
      if (elSaveCodeMsg) {
        elSaveCodeMsg.className = 'save-code-msg err';
        elSaveCodeMsg.textContent = '⚠️ 存档码格式不对或未粘贴完整，请检查后重试！';
      }
      sound.teaMiss();
      return;
    }
    resettingSave = true;
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (elSaveCodeMsg) {
      elSaveCodeMsg.className = 'save-code-msg ok';
      elSaveCodeMsg.textContent = `🎉 存档导入成功（第 ${data.night} 晚 · ${data.coins} 妖币）！正在自动载入…`;
    }
    sound.bossPurify();
    setTimeout(() => window.location.reload(), 650);
  } catch {
    if (elSaveCodeMsg) {
      elSaveCodeMsg.className = 'save-code-msg err';
      elSaveCodeMsg.textContent = '⚠️ 存档码解析失败，请确认复制完整！';
    }
    sound.teaMiss();
  }
});
document.getElementById('btn-decor-exit').addEventListener('click', exitDecorateMode);

document.getElementById('btn-touch-toggle').addEventListener('click', () => {
  state.touchMode = !state.touchMode;
  savedTouchPref = state.touchMode ? 'on' : 'off';
  // On desktop PCs, touch toggle acts as temporary preview only (refresh cleanly restores PC controls)
  if (touchPrimaryDevice) {
    try { localStorage.setItem(TOUCH_MODE_STORAGE_KEY, savedTouchPref); } catch {}
  }
  if (state.touchMode) exitGamePointerLock();
  setHeldItem(state.heldItem, state.heldQuality);
  syncTouchModeUI();
  syncPointerLockUI();
  showBanner(state.touchMode ? '📱 已临时开启触屏键位预览（电脑刷新自动恢复键鼠）' : '🖥️ 已切回电脑键鼠模式', 2.0);
});

elAutoSprintBtn?.addEventListener('click', () => {
  state.touchAutoSprint = !state.touchAutoSprint;
  try { localStorage.setItem(TOUCH_AUTOSPRINT_KEY, state.touchAutoSprint ? '1' : '0'); } catch {}
  syncTouchModeUI();
  showBanner(state.touchAutoSprint ? '🏃 已开启摇杆外推自动冲刺' : '🚶 已关闭摇杆外推冲刺（仅点冲刺键触发）', 2.0);
});

elTouchSensSlider?.addEventListener('input', () => {
  state.touchSensitivity = Math.max(0.5, Math.min(2.0, Number(elTouchSensSlider.value) / 100));
  if (elTouchSensVal) elTouchSensVal.textContent = `${state.touchSensitivity.toFixed(1)}x`;
  try { localStorage.setItem(TOUCH_SENS_STORAGE_KEY, String(state.touchSensitivity)); } catch {}
});

elLockLandscapeBtn?.addEventListener('click', async () => {
  sound.ensureContext();
  await toggleFullscreen();
  await lockLandscapeOrientation();
  setTimeout(resizeViewport, 120);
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
syncTouchModeUI();

window.addEventListener('resize', resizeViewport);
window.addEventListener('orientationchange', () => setTimeout(resizeViewport, 120));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', resizeViewport);
}
window.addEventListener('pageshow', () => {
  lastTime = performance.now();
  sound.resumeFromBackground();
  resizeViewport();
});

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
    if (state.tutorial.active) updateTutorialLogic();
  } else if (state.phase === 'playing') {
    updatePlayer(dt);
    updateRaycast();
    if (state.tutorial.active) updateTutorialLogic();
    else updateSecondFloorGuide();

    if (touchHoldScrubActive) {
      if (isAimingScrubbable()) {
        touchHoldScrubTimer -= dt;
        if (touchHoldScrubTimer <= 0) {
          touchHoldScrubTimer = 0.24;
          applyScrubStroke(0.28);
          hapticTap(8);
        }
      } else {
        touchHoldScrubActive = false;
      }
    }

    if (state.brewing.active) {
      state.brewing.value += dt * 0.85 * state.brewing.dir;
      if (state.brewing.value >= 1) { state.brewing.value = 1; state.brewing.dir = -1; }
      else if (state.brewing.value <= 0) { state.brewing.value = 0; state.brewing.dir = 1; }
      elBrewCursor.style.left = `${Math.round(state.brewing.value * 97)}%`;
      if (state.brewing.itemId === 'sake') {
        world.setSakeWarmVisual(true, state.brewing.value);
      }
    }

    if (!state.tutorial.active) {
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
    }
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

    if (!state.tutorial.active) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.timeLeft > 20) {
        const wantsBoss = (state.activePolicy?.bossGuarantee || state.night >= 3) && !state.bossSpawnedThisNight && state.spawnedThisNight >= 4;
        const wantsInari = !state.vipSpawnedThisNight && state.spawnedThisNight >= 3;
        const bonusInari = hasMastery('yukiAttendant') && Math.random() < 0.24;
        if (wantsBoss) {
          state.bossSpawnedThisNight = true;
          spawnGuest('rivergod');
        } else if (wantsInari || bonusInari) {
          state.vipSpawnedThisNight = true;
          spawnGuest('inari');
        } else {
          spawnGuest();
        }
        const rateMult = state.activePolicy?.spawnRateMult || 1.0;
        state.spawnTimer = Math.max(5.5, (10.5 - state.night * 0.45) / rateMult);
      }
    }

    updateGrills(dt);
    updateGuests(dt, elapsed);
    if (!state.tutorial.active) updateWorkers(dt, elapsed);
    updateCrossFloorAlert(dt);

    if (!state.tutorial.active) {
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
  }

  world.updateAtmosphere(dt, elapsed, state.boilerTemp, player.pos, state.blessingTimer > 0);
  if (qualityMode === 'bloom') {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(animate);

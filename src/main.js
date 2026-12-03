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

const NIGHT_DURATION = 150; // 2.5 minutes per night

const HIRE_ITEMS = [
  {
    id: 'shoes',
    title: '👟 轻便木屐草鞋',
    desc: '跑腿速度提升 28%，冲刺体力恢复快一倍！',
    cost: 80,
    isUpgrade: true,
  },
  {
    id: 'soot',
    title: '⚫ 小煤球（烧水帮手）',
    desc: '两只毛茸茸小煤球自动往砖炉添发光煤块，守住全屋水温！',
    cost: 120,
    role: 'soot',
  },
  {
    id: 'bigBoiler',
    title: '🔥 紫铜保温大锅炉',
    desc: '全店水温散失速度减半，单次添煤保温更持久！',
    cost: 160,
    isUpgrade: true,
  },
  {
    id: 'frog',
    title: '🐸 青蛙伙计（刷池保洁）',
    desc: '系着围裙扛大木刷，自动刷净浑浊汤池、擦干河童水渍！',
    cost: 220,
    role: 'frog',
  },
  {
    id: 'luxuryTub',
    title: '🏗️ 扩建：4号豪华金边大池',
    desc: '把大堂榻榻米空位扩建为金边大池！该池汤费 +50%，同时接待客流上限增至 6 位！',
    cost: 300,
    isExpansion: true,
  },
  {
    id: 'foxClerk',
    title: '🦊 狐狸账房（迎客收银）',
    desc: '守在玄关收银台自动结账、识破狸猫树叶假钱，且全店小费 +15%！',
    cost: 360,
    role: 'foxClerk',
  },
  {
    id: 'deluxe',
    title: '🏮 汤屋豪华扩装（樱花灯笼）',
    desc: '玄关添置盛开樱花盆景、大堂加挂喜庆灯笼，全店所有收入再 +25%！',
    cost: 480,
    isExpansion: true,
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

const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 90);
camera.rotation.order = 'YXZ';
scene.add(camera);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.44, // soft dreamy warm lantern radiance
  0.78, // wide velvety diffused light falloff
  0.86  // gentle glow around warm lanterns, fire & steaming baths
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const world = buildBathhouseScene(scene);
const fpHand = createFirstPersonHand(camera);

// --- DOM References ---
const elTopHud = document.getElementById('top-hud');
const elNight = document.getElementById('hud-night');
const elClock = document.getElementById('hud-clock');
const elCoins = document.getElementById('hud-coins');
const elBoilerPill = document.getElementById('pill-boiler');
const elBoilerBar = document.getElementById('boiler-bar');
const elBoilerText = document.getElementById('hud-boiler-text');
const elBlessingPill = document.getElementById('pill-blessing');
const elBlessingSec = document.getElementById('blessing-sec');
const elBanner = document.getElementById('event-banner');
const elCrosshairWrap = document.getElementById('crosshair-wrap');
const elCrosshair = document.getElementById('crosshair');
const elActionHint = document.getElementById('action-hint');
const elBottomStatus = document.getElementById('bottom-status');
const elHeldName = document.getElementById('held-name');
const elStaminaFill = document.getElementById('stamina-fill');
const elPcTips = document.getElementById('pc-tips');
const elVignette = document.getElementById('temp-vignette');
const elTouchControls = document.getElementById('touch-controls');
const elStartOverlay = document.getElementById('start-overlay');
const elHireModal = document.getElementById('hire-modal');
const elHireCoins = document.getElementById('hire-coins');
const elHireList = document.getElementById('hire-list');
const elSummaryModal = document.getElementById('summary-modal');

// --- Game State ---
const state = {
  phase: 'title', // 'title' | 'playing' | 'hire' | 'summary'
  night: 1,
  timeLeft: NIGHT_DURATION,
  coins: 20,
  nightEarned: 0,
  nightGuestsServed: 0,
  nightReviews: [],
  boilerTemp: 92,
  boilerWentCold: false,
  caughtTanukiCount: 0,
  servedInariCount: 0,
  blessingTimer: 0,
  heldItem: null,
  stamina: 100,
  owned: new Set(),
  spawnTimer: 2.0,
  spawnedThisNight: 0,
  inariSpawnedThisNight: false,
  touchMode: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
  bannerTimer: 0,
};

// Player starts in the grand open hall overlooking all tubs & spacious red-carpet entry foyer!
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

// --- Banner Helper ---
function showBanner(msg, duration = 3.2) {
  elBanner.textContent = msg;
  elBanner.classList.remove('hidden');
  state.bannerTimer = duration;
}

function addCoins(amount, burstPos = null) {
  let mult = 1.0;
  if (state.blessingTimer > 0) mult *= 1.5;
  if (state.owned.has('foxClerk')) mult *= 1.15;
  if (state.owned.has('deluxe')) mult *= 1.25;
  const total = Math.max(1, Math.round(amount * mult));
  state.coins += total;
  state.nightEarned += total;
  elCoins.textContent = String(state.coins);
  elHireCoins.textContent = String(state.coins);
  if (burstPos) {
    world.spawnCoinBurst(burstPos.x, burstPos.y, burstPos.z, Math.min(10, Math.max(3, Math.floor(total / 8))));
  }
  sound.coin(total >= 36);
  return total;
}

function setHeldItem(itemId) {
  state.heldItem = itemId;
  fpHand.setItem(itemId);
  elHeldName.textContent = itemId ? ITEM_LABELS[itemId] : '空手（对准脏池可直接刷）';
}

// --- Spawn & AI for Yokai Guests ---
function getBridgeY(z) {
  const bz = world.bridgeStartZ ?? -10.8;
  if (z >= bz) return 0;
  const t = Math.max(0, Math.min(1, (bz - z) / 13.5));
  return Math.sin(t * Math.PI) * 0.68;
}

function spawnGuest(forcedKind = null) {
  const maxGuests = state.owned.has('luxuryTub') ? 6 : 4;
  if (guests.length >= maxGuests) return;
  let kind = forcedKind;
  if (!kind) {
    const pool =
      state.night === 1 && state.spawnedThisNight < 2
        ? ['kappa', 'lantern', 'tanuki']
        : ['kappa', 'tanuki', 'lantern', 'yukionna', 'kappa', 'tanuki'];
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
  const wantedSnack = def.snacks[Math.floor(Math.random() * def.snacks.length)];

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
    soakDuration: def.vip ? 28 : 24,
    patience: 1,
    tipBonus: 0,
    chilled: false,
    usedLuxuryTub: false,
    fakeCoinActive: false,
    fakeCoinCaught: false,
    fakeCoinTimer: 0,
    walkPhase: Math.random() * 6.28,
    slipTimer: 0,
    speed: def.vip ? 2.25 : 2.0 + Math.random() * 0.3,
  };

  world.interactables.push({
    mesh: visual.hitProxy,
    type: 'guest',
    id: guest.id,
    data: guest,
  });
  guests.push(guest);
  state.spawnedThisNight++;

  if (def.vip) {
    sound.gong();
    showBanner('✨ 稀有贵客「稻荷狐神」踏过红桥来泡汤啦！', 4.5);
  }
}

function findAvailableTub(guest) {
  const freeTubs = world.tubs.filter((t) => t.unlocked && !t.occupant && !t.dirty);
  if (freeTubs.length === 0) return null;
  if (guest.def.strictCold) {
    return freeTubs.find((t) => t.isCold) || null;
  }
  if (guest.def.vip) {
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

function completeGuestCheckout(guest, byWorker = false) {
  if (guest.state !== 'checkout') return;
  let base = guest.def.basePay;
  if (guest.usedLuxuryTub) base = Math.round(base * 1.5);
  if (guest.chilled) base = Math.round(base * 0.7);
  let pay = base + guest.tipBonus;
  if (guest.fakeCoinActive) {
    // Caught Tanuki's fake leaf money! Balanced +18 bonus penalty
    guest.fakeCoinCaught = true;
    guest.fakeCoinActive = false;
    pay += 18;
    state.caughtTanukiCount++;
    sound.catchFake();
    const earned = addCoins(pay, guest.root.position);
    showBanner(`🍃 拆穿了贪吃狸猫的树叶假钱！它害羞地多赔共 ${earned} 妖币！`, 3.2);
  } else {
    const earned = addCoins(pay, guest.root.position);
    if (guest.def.vip) {
      state.servedInariCount++;
      state.blessingTimer = 20;
      sound.bellStart();
      showBanner(`🦊 稻荷狐神心满意足！赏赐 ${earned} 妖币 + 20秒妖币+50%祝福！`, 4.2);
    } else if (!byWorker) {
      showBanner(`🪙 招待了「${guest.def.name}」，进账 +${earned} 妖币`, 2.0);
    }
  }
  state.nightGuestsServed++;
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

    // Special idle animations (Yuki-onna sparkles / Inari tails)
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
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, { icon: '♨️', label: g.def.name, progress: g.patience, border: '#ffbe55' });
      if (arrived) {
        const tub = findAvailableTub(g);
        if (tub) {
          tub.occupant = g;
          g.targetTub = tub;
          g.state = 'toTub';
        } else {
          g.patience = Math.max(0.15, g.patience - dt * 0.025);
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
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, { icon: '♨️', label: '去泡汤', progress: 1, border: '#ffbe55', barColor: '#ffbe55' });

      if (!g.def.leavesPuddle) {
        for (const p of world.puddles) {
          if (!p.cleaned && Math.hypot(g.root.position.x - p.x, g.root.position.z - p.z) < 0.65) {
            g.slipTimer = 1.6;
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
        if (g.targetTub.isCold || g.targetTub.herb === g.wantedHerb) {
          g.herbSatisfied = true;
          g.tipBonus += 3;
        }
        sound.splash();
      }
    } else if (g.state === 'soaking') {
      const coldRoom = !g.targetTub.isCold && state.boilerTemp < 35;
      if (coldRoom) {
        g.chilled = true;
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
          const herbIcon = g.wantedHerb === 'yuzu' ? '🍋' : g.wantedHerb === 'mugwort' ? '🌿' : '🌸';
          updateBubbleSprite(g.bubble, {
            icon: herbIcon,
            label: `要${HERB_STYLES[g.wantedHerb].name}`,
            progress: Math.max(0.2, 1 - g.soakTimer / g.soakDuration),
            border: '#ffd052',
            barColor: '#ffd052',
          });
        } else if (!g.snackSatisfied && g.soakTimer > g.soakDuration * 0.35) {
          g.snackRequested = true;
          const snackIcon = g.wantedSnack === 'milk' ? '🥛' : g.wantedSnack === 'dango' ? '🍡' : '🧺';
          updateBubbleSprite(g.bubble, {
            icon: snackIcon,
            label: `想喝/${ITEM_LABELS[g.wantedSnack]}`.replace('想喝/', '要'),
            progress: Math.max(0.15, 1 - (g.soakTimer - g.soakDuration * 0.35) / (g.soakDuration * 0.65)),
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
        // Done soaking! Leave tub dirty & walk to checkout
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
        // Kappa leaves a wet floor puddle right in the aisle!
        if (g.def.leavesPuddle && world.puddles.length < 4) {
          world.spawnPuddle(tub.entryPoint.x + 0.5, tub.entryPoint.z + 0.4);
          showBanner('💧 河童走过留下了一滩水渍，小心别滑倒！', 2.4);
        }
        g.targetTub = null;
        g.snackRequested = false;
        g.state = 'toCheckout';
        updateBubbleSprite(g.bubble, {
          icon: '🪙',
          label: '去结账',
          progress: 1,
          border: '#ffd64d',
          barColor: '#ffd64d',
        });
      }
    } else if (g.state === 'toCheckout') {
      const checkoutPos = world.receptionPoint.clone().add(new THREE.Vector3((i % 2) * 0.55 - 0.25, 0, 0.5));
      const arrived = moveToward(g.root, checkoutPos, g.speed, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.14;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.1;
      updateBubbleSprite(g.bubble, {
        icon: '🪙',
        label: '去结账',
        progress: 1,
        border: '#ffd64d',
        barColor: '#ffd64d',
      });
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
          // Slipped away with a leaf!
          g.fakeCoinActive = false;
          showBanner('😅 狸猫用树叶糊弄过去了，下次盯紧点！', 2.5);
          state.nightGuestsServed++;
          g.state = 'exiting';
          updateBubbleSprite(g.bubble, {
            icon: '🍃',
            label: '嘿嘿溜啦',
            progress: 1,
            border: '#9be06c',
            barColor: '#9be06c',
          });
        }
      } else {
        updateBubbleSprite(g.bubble, {
          icon: '🪙',
          label: '等结账',
          progress: 1,
          border: '#ffd64d',
          barColor: '#ffd64d',
        });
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

// --- Spawn & AI for Hired Yokai Workers ---
function spawnWorker(role) {
  if (role === 'soot') {
    for (let k = 0; k < 2; k++) {
      const visual = buildWorkerMesh('soot');
      visual.root.position.set(5.4 + k * 0.65, 0, -1.8 - k * 0.6);
      scene.add(visual.root);
      world.spawnScrubBubbles(visual.root.position.x, 0.8, visual.root.position.z, 0xffe485, 10);
      workers.push({
        role: 'soot',
        ...visual,
        phase: k * 2.1,
        workCooldown: k * 0.9,
        homeOffset: k * 0.7,
        target: null,
      });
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
  workers.push({
    role,
    ...visual,
    phase: Math.random() * 6.28,
    workCooldown: 0,
    homeOffset: 0,
    target: null,
  });
}

function updateWorkers(dt, elapsed) {
  for (const w of workers) {
    w.phase += dt * 7;
    if (w.workCooldown > 0) w.workCooldown -= dt;

    if (w.role === 'soot') {
      const off = w.homeOffset || 0;
      const coalBasket = new THREE.Vector3(5.55 + off * 0.45, 0, -2.1 - off * 0.5);
      const furnaceMouth = new THREE.Vector3(6.1, 0, -3.0 - off * 0.45);
      if (state.boilerTemp < 84) {
        const atFurnace = moveToward(w.root, furnaceMouth, 2.3, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.7)) * 0.22;
        if (w.extras.coal) w.extras.coal.visible = true;
        if (atFurnace && w.workCooldown <= 0) {
          state.boilerTemp = Math.min(100, state.boilerTemp + 22);
          world.spawnScrubBubbles(6.6, 0.8, -3.2, 0xff7b24, 6);
          sound.coalFire();
          w.workCooldown = 2.4;
        }
      } else {
        moveToward(w.root, coalBasket, 1.6, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 0.7)) * 0.08;
      }
    } else if (w.role === 'frog') {
      const dirtyTub = world.tubs.find((t) => t.unlocked && t.dirty && !t.occupant);
      const puddle = world.puddles.find((p) => !p.cleaned);
      if (dirtyTub) {
        const arrived = moveToward(w.root, dirtyTub.entryPoint, 2.6, dt);
        w.body.position.y = Math.abs(Math.sin(w.phase * 1.5)) * 0.2;
        if (arrived) {
          if (w.extras.rightArm) w.extras.rightArm.rotation.x = Math.sin(elapsed * 22) * 0.6;
          dirtyTub.scrubProgress += dt * 0.55;
          if (Math.random() < dt * 7) {
            world.spawnScrubBubbles(dirtyTub.x, 0.72, dirtyTub.z, 0xffffff, 2);
          }
          if (dirtyTub.scrubProgress >= 1) {
            dirtyTub.dirty = false;
            dirtyTub.scrubProgress = 0;
            world.applyTubVisual(dirtyTub);
            world.spawnScrubBubbles(dirtyTub.x, 0.8, dirtyTub.z, 0x9ef7ff, 10);
            sound.cleanSparkle();
          }
        }
      } else if (puddle) {
        const arrived = moveToward(w.root, new THREE.Vector3(puddle.x, 0, puddle.z), 2.6, dt);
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
      w.body.position.y = Math.sin(elapsed * 2.5) * 0.04;
      const waitingGuest = guests.find((g) => g.state === 'checkout');
      if (waitingGuest && w.workCooldown <= 0) {
        w.workCooldown = 1.6;
        completeGuestCheckout(waitingGuest, true);
      }
    }
  }
}

// --- Raycast Contextual Targeting & Player Interaction ---
function describeTarget(hit) {
  if (!hit) return null;
  if (hit.type === 'pickup') {
    return `✋ ${hit.label}`;
  }
  if (hit.type === 'boiler') {
    return `🔥 铲煤升温（当前水温 ${Math.round(state.boilerTemp)}%）`;
  }
  if (hit.type === 'puddle') {
    return `🧽 擦干河童水渍`;
  }
  if (hit.type === 'tub') {
    const tub = hit.data;
    if (tub.dirty) {
      const pct = Math.round(tub.scrubProgress * 100);
      return `🧽 刷洗「${tub.name}」脏水 (${pct}%)`;
    }
    if (state.heldItem && ['yuzu', 'mugwort', 'sakura'].includes(state.heldItem)) {
      if (tub.isCold) return `❄️ 冷泉池不用加药牌（直接给河童/雪女泡）`;
      return `💦 丢入「${ITEM_LABELS[state.heldItem]}」→ ${tub.name}`;
    }
    if (tub.occupant && state.heldItem && tub.occupant.snackRequested && !tub.occupant.snackSatisfied && state.heldItem === tub.occupant.wantedSnack) {
      return `🎁 给 ${tub.occupant.def.name} 递上「${ITEM_LABELS[state.heldItem]}」`;
    }
    return `♨️ ${tub.name}（${HERB_STYLES[tub.herb].name}）`;
  }
  if (hit.type === 'guest') {
    const g = hit.data;
    if (g.state === 'checkout') {
      return g.fakeCoinActive
        ? `🍃 拆穿「${g.def.name}」的树叶假钱！（多赔 +18 妖币）`
        : `🪙 帮「${g.def.name}」收银结账`;
    }
    if (g.state === 'toCheckout') {
      return `🪙 ${g.def.name} 泡完正走向收银台`;
    }
    if (g.state === 'soaking') {
      if (!g.herbSatisfied && state.heldItem === g.wantedHerb) {
        return `💦 丢入「${ITEM_LABELS[state.heldItem]}」满足 ${g.def.name}`;
      }
      if (g.snackRequested && !g.snackSatisfied && state.heldItem === g.wantedSnack) {
        return `🎁 给 ${g.def.name} 递上「${ITEM_LABELS[state.heldItem]}」`;
      }
      return `♨️ ${g.def.name} 正在享受泡汤`;
    }
    return `🏮 ${g.def.name}`;
  }
  return null;
}

function updateRaycast() {
  raycaster.setFromCamera(centerNDC, camera);
  raycaster.far = 4.6;
  const meshes = world.interactables.map((it) => it.mesh);
  const hits = raycaster.intersectObjects(meshes, false);
  if (hits.length > 0) {
    const found = world.interactables.find((it) => it.mesh === hits[0].object);
    currentTarget = found || null;
  } else {
    currentTarget = null;
  }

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

function performInteract() {
  if (state.phase !== 'playing' || !currentTarget) return;
  sound.ensureContext();

  const t = currentTarget;
  if (t.type === 'pickup') {
    setHeldItem(t.data.itemId);
    fpHand.triggerSwing(false);
    sound.pickup();
    return;
  }

  if (t.type === 'boiler') {
    const add = state.owned.has('bigBoiler') ? 45 : 32;
    state.boilerTemp = Math.min(100, state.boilerTemp + add);
    fpHand.triggerSwing(false);
    world.spawnScrubBubbles(6.6, 0.85, -3.2, 0xff8022, 8);
    sound.coalFire();
    return;
  }

  if (t.type === 'puddle') {
    fpHand.triggerSwing(true);
    world.spawnScrubBubbles(t.data.x, 0.2, t.data.z, 0xdbf8ff, 10);
    world.removePuddle(t.data);
    sound.cleanSparkle();
    return;
  }

  if (t.type === 'tub' || t.type === 'guest') {
    const tub = t.type === 'tub' ? t.data : t.data.targetTub;
    const guest = t.type === 'guest' ? t.data : t.data.occupant;

    // 1. Checkout guest at counter
    if (guest && guest.state === 'checkout') {
      fpHand.triggerSwing(false);
      completeGuestCheckout(guest, false);
      return;
    }

    // 2. Scrub dirty tub
    if (tub && tub.dirty) {
      fpHand.triggerSwing(true);
      sound.scrub();
      tub.scrubProgress += 0.36;
      world.spawnScrubBubbles(tub.x, 0.72, tub.z, 0xffffff, 7);
      if (tub.scrubProgress >= 1) {
        tub.dirty = false;
        tub.scrubProgress = 0;
        world.applyTubVisual(tub);
        world.spawnScrubBubbles(tub.x, 0.85, tub.z, 0x9ef7ff, 14);
        sound.cleanSparkle();
      }
      return;
    }

    // 3. Toss herbal token into hot tub!
    if (tub && !tub.isCold && state.heldItem && ['yuzu', 'mugwort', 'sakura'].includes(state.heldItem)) {
      tub.herb = state.heldItem;
      world.applyTubVisual(tub);
      world.spawnScrubBubbles(tub.x, 0.72, tub.z, HERB_STYLES[tub.herb].color, 12);
      fpHand.triggerSwing(false);
      sound.splash();
      if (guest && guest.state === 'soaking' && !guest.herbSatisfied && guest.wantedHerb === state.heldItem) {
        guest.herbSatisfied = true;
        guest.tipBonus += 6;
        showBanner(`✨ ${guest.def.name} 超喜欢这池${HERB_STYLES[tub.herb].name}！小费 +6`, 2.2);
      }
      setHeldItem(null);
      return;
    }

    // 4. Serve snack/towel to soaking guest!
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      guest.snackSatisfied = true;
      const bonus = state.heldItem === 'dango' ? 10 : state.heldItem === 'milk' ? 8 : 6;
      guest.tipBonus += bonus;
      fpHand.triggerSwing(false);
      world.spawnScrubBubbles(guest.root.position.x, 1.35, guest.root.position.z, 0xffd754, 10);
      sound.coin(false);
      showBanner(`🎁 给 ${guest.def.name} 递上「${ITEM_LABELS[state.heldItem]}」小费 +${bonus}`, 2.0);
      setHeldItem(null);
      return;
    }
  }
}

// --- Input Handling (Effortless Hover Mouse-Look + PC Keyboard + Mobile Touch) ---
const keys = new Set();
let hoverLookReady = false;
let lastLookX = 0;
let lastLookY = 0;
let cursorNormX = 0.5;
let cursorOverHud = false;
const touchJoy = { active: false, id: null, dx: 0, dy: 0 };
let touchLookId = null;
let touchSprinting = false;

window.addEventListener('keydown', (e) => {
  const code = e.code;
  keys.add(code);
  if (state.phase === 'playing') {
    if (code === 'KeyE' || code === 'Space') performInteract();
    if (code === 'KeyQ') setHeldItem(null);
    if (code === 'KeyH' || code === 'Tab') {
      e.preventDefault();
      openHireModal();
    }
    if (code === 'KeyM') toggleMute();
  } else if (state.phase === 'hire' && (code === 'Escape' || code === 'KeyH' || code === 'Tab')) {
    e.preventDefault();
    closeHireModal();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

// Left-click interacts directly (no click-to-look friction!), right-click drops item
canvas.addEventListener('mousedown', (e) => {
  if (state.phase !== 'playing') return;
  sound.ensureContext();
  if (e.button === 0) {
    performInteract();
  } else if (e.button === 2) {
    setHeldItem(null);
  }
});

// Pure hover mouse-look: moving the mouse alone turns the camera immediately without clicking!
window.addEventListener('mousemove', (e) => {
  if (state.phase !== 'playing' || state.touchMode) {
    hoverLookReady = false;
    return;
  }
  cursorOverHud = Boolean(e.target && e.target.closest && e.target.closest('#top-hud, button'));
  cursorNormX = e.clientX / Math.max(1, window.innerWidth);

  if (document.pointerLockElement === canvas) {
    player.yaw -= e.movementX * 0.0024;
    player.pitch = Math.max(-1.05, Math.min(0.85, player.pitch - e.movementY * 0.0022));
    return;
  }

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

  // Ignore huge jump when cursor re-enters window
  if (Math.abs(dx) > 180 || Math.abs(dy) > 180) return;

  if (!cursorOverHud) {
    player.yaw -= dx * 0.0052;
    player.pitch = Math.max(-0.95, Math.min(0.82, player.pitch - dy * 0.0036));
  }
});

window.addEventListener('mouseleave', () => {
  hoverLookReady = false;
  cursorNormX = 0.5;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Touch virtual joystick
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

// Right-half screen swipe to look on touch devices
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
      player.yaw -= dx * 0.0052;
      player.pitch = Math.max(-1.05, Math.min(0.85, player.pitch - dy * 0.0046));
    }
  }
});
canvas.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) touchLookId = null;
  }
});

// Touch action buttons (also clickable with mouse when previewing mobile HUD on PC!)
document.getElementById('touch-interact').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  performInteract();
});
document.getElementById('touch-drop').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  setHeldItem(null);
});
const btnTouchSprint = document.getElementById('touch-sprint');
btnTouchSprint.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  touchSprinting = true;
});
window.addEventListener('pointerup', () => {
  touchSprinting = false;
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
  // Walk smoothly onto bridge arch if player peeks outside!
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

  if (sprinting) {
    state.stamina = Math.max(0, state.stamina - dt * 28);
  } else {
    state.stamina = Math.min(100, state.stamina + dt * (hasShoes ? 32 : 18));
  }
  elStaminaFill.style.width = `${Math.round(state.stamina)}%`;

  if (moving) {
    const nf = fwd / Math.max(1, mag);
    const nr = right / Math.max(1, mag);
    const sinY = Math.sin(player.yaw);
    const cosY = Math.cos(player.yaw);
    const moveX = (-sinY * nf + cosY * nr) * speed * dt;
    const moveZ = (-cosY * nf - sinY * nr) * speed * dt;
    tryMovePlayer(moveX, moveZ);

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

// --- Hire & Night Settlement Modals ---
function renderHireList() {
  elHireCoins.textContent = String(state.coins);
  elHireList.innerHTML = '';
  for (const item of HIRE_ITEMS) {
    const owned = state.owned.has(item.id);
    const card = document.createElement('div');
    card.className = `hire-item ${owned ? 'owned' : ''}`;
    card.innerHTML = `
      <div>
        <div class="hire-title">${item.title}</div>
        <div class="hire-desc">${item.desc}</div>
      </div>
      <button class="hire-buy-btn" ${owned || state.coins < item.cost ? 'disabled' : ''}>
        ${owned ? '✅ 已拥有生效' : `🪙 ${item.cost} 妖币解锁`}
      </button>
    `;
    const btn = card.querySelector('button');
    btn.addEventListener('click', () => {
      if (state.owned.has(item.id) || state.coins < item.cost) return;
      state.coins -= item.cost;
      state.owned.add(item.id);
      elCoins.textContent = String(state.coins);
      sound.bellStart();
      if (item.role) {
        spawnWorker(item.role);
        showBanner(`🎉 ${item.title} 上岗干活啦！`, 3.0);
      } else if (item.id === 'luxuryTub') {
        world.unlockLuxuryTub();
        showBanner(`🏗️ 4号豪华金边大池扩建落成！汤费+50%、客流增至6位！`, 3.6);
      } else if (item.id === 'deluxe') {
        world.unlockDeluxeDecor();
        showBanner(`🏮 汤屋豪华扩装完成！玄关樱花与大堂灯笼璀璨亮起！`, 3.6);
      } else if (item.id === 'bigBoiler') {
        state.boilerTemp = 100;
        showBanner(`🔥 紫铜保温大锅炉升级完成，水温更稳更暖啦！`, 3.0);
      } else {
        showBanner(`👟 换上轻便草鞋，跑腿速度飞起！`, 2.6);
      }
      renderHireList();
    });
    elHireList.appendChild(card);
  }
}

function openHireModal() {
  if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  state.phase = 'hire';
  renderHireList();
  elHireModal.classList.remove('hidden');
}

function closeHireModal() {
  elHireModal.classList.add('hidden');
  hoverLookReady = false;
  if (state.timeLeft <= 0) {
    state.phase = 'summary';
    elSummaryModal.classList.remove('hidden');
  } else {
    state.phase = 'playing';
    syncTouchModeUI();
  }
}

function openSummaryModal() {
  if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  state.phase = 'summary';
  elTouchControls.classList.add('hidden');

  document.getElementById('summary-title').textContent = `第 ${state.night} 晚营业结束`;
  document.getElementById('sum-guests').textContent = `${state.nightGuestsServed} 位`;
  document.getElementById('sum-earned').textContent = `+${state.nightEarned} 妖币`;

  const stars = state.nightGuestsServed >= 5 && !state.boilerWentCold ? '★★★★★' : state.nightGuestsServed >= 3 ? '★★★★☆' : '★★★☆☆';
  document.getElementById('sum-rating').textContent = stars;

  // Dynamic funny yokai reviews based on what actually happened tonight!
  const reviews = [];
  if (state.caughtTanukiCount > 0) {
    reviews.push({ who: '贪吃狸猫', text: '“老板眼睛太毒了，树叶假钱一眼被看穿，下次老实带真钱来泡汤！” ★★★★☆' });
  }
  if (state.servedInariCount > 0) {
    reviews.push({ who: '稻荷狐神', text: '“樱花香伴着暖黄灯笼，本神泡得极舒坦，已降下招财祝福！” ★★★★★' });
  }
  if (state.boilerWentCold) {
    reviews.push({ who: '提灯小鬼', text: '“中间有阵子水温降得我灯笼芯都发抖啦，幸好老板赶紧添了煤！” ★★★☆☆' });
  }
  reviews.push({ who: '河童', text: '“清凉冷泉太解压了！就是我走过留的水渍麻烦老板擦一擦，嘿嘿！” ★★★★★' });
  reviews.push({ who: '雪女', text: '“朱红木桥夜景绝美，泡完冷泉再喝口冰牛奶简直神仙日子～” ★★★★★' });

  const reviewList = document.getElementById('review-list');
  reviewList.innerHTML = reviews
    .slice(0, 3)
    .map((r) => `<div class="review-item"><strong>${r.who}：</strong>${r.text}</div>`)
    .join('');

  elSummaryModal.classList.remove('hidden');
  sound.bellStart();
}

function startNight(nightNum) {
  state.night = nightNum;
  state.timeLeft = NIGHT_DURATION;
  state.nightEarned = 0;
  state.nightGuestsServed = 0;
  state.boilerTemp = 92;
  state.boilerWentCold = false;
  state.caughtTanukiCount = 0;
  state.servedInariCount = 0;
  state.spawnedThisNight = 0;
  state.inariSpawnedThisNight = false;
  state.spawnTimer = 1.4;
  state.phase = 'playing';
  hoverLookReady = false;

  // Clear leftover guests & puddles smoothly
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
    t.scrubProgress = 0;
    world.applyTubVisual(t);
  }

  elNight.textContent = `第 ${state.night} 晚`;
  elCoins.textContent = String(state.coins);
  elStartOverlay.classList.add('hidden');
  elSummaryModal.classList.add('hidden');
  elHireModal.classList.add('hidden');
  elTopHud.classList.remove('hidden');
  elCrosshairWrap.classList.remove('hidden');
  elBottomStatus.classList.remove('hidden');
  syncTouchModeUI();

  // Start holding the iconic 3D Yuzu bath plaque (echoing concept_01!) and welcome opening cast immediately
  setHeldItem('yuzu');
  spawnGuest('kappa');
  const firstKappa = guests[guests.length - 1];
  if (firstKappa && world.tubs[0]) {
    const tub1 = world.tubs[0];
    tub1.occupant = firstKappa;
    firstKappa.targetTub = tub1;
    firstKappa.state = 'soaking';
    firstKappa.wantedHerb = 'yuzu';
    firstKappa.herbSatisfied = true;
    firstKappa.wantedSnack = 'milk';
    firstKappa.snackRequested = true;
    firstKappa.soakTimer = 6;
    firstKappa.root.position.copy(tub1.soakPoint);
    firstKappa.root.rotation.y = 0.72;
    if (firstKappa.extras.headTowel) firstKappa.extras.headTowel.visible = true;
  }
  // Also send Tanuki & Chochin-obake strolling through the spacious entry foyer & red bridge!
  spawnGuest('tanuki');
  const firstTanuki = guests[guests.length - 1];
  if (firstTanuki) firstTanuki.root.position.set(0.5, 0, -7.8);
  spawnGuest('lantern');
  const firstLantern = guests[guests.length - 1];
  if (firstLantern) firstLantern.root.position.set(-0.5, getBridgeY(-13.5), -13.5);
  state.spawnTimer = 9.5;

  sound.ensureContext();
  sound.bellStart();
  sound.startAmbientChimes();
  showBanner(`🏮 第 ${state.night} 晚敲钟开张！河童已入柚子池，狸猫和提灯小鬼正踏桥进来～`, 3.8);
}

// --- UI Button Wiring ---
document.getElementById('btn-start').addEventListener('click', () => startNight(1));
document.getElementById('btn-hire').addEventListener('click', openHireModal);
document.getElementById('btn-close-hire').addEventListener('click', closeHireModal);
document.getElementById('btn-summary-hire').addEventListener('click', () => {
  elSummaryModal.classList.add('hidden');
  openHireModal();
});
document.getElementById('btn-next-night').addEventListener('click', () => startNight(state.night + 1));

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

// Resize handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Preview cast on the title screen standing in the spacious open bathhouse!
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

// --- Main Animation & Simulation Loop ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = now / 1000;

  if (state.phase === 'title') {
    camera.position.set(2.4, 1.65, 5.8);
    camera.lookAt(-2.0, 1.3, -2.8);
  } else if (state.phase === 'playing') {
    updatePlayer(dt);
    updateRaycast();

    // Countdown night timer
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const mins = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
    elClock.textContent = `${mins}:${secs}`;

    // Boiler cools gradually (cut in half when upgraded to 紫铜保温大锅炉!)
    const coolRate = state.owned.has('bigBoiler') ? 0.8 : 1.55;
    state.boilerTemp = Math.max(10, state.boilerTemp - dt * coolRate);
    if (state.boilerTemp < 35) state.boilerWentCold = true;
    const tempPct = Math.round(state.boilerTemp);
    elBoilerBar.style.width = `${tempPct}%`;
    elBoilerText.textContent = `${tempPct}%`;
    elBoilerPill.classList.toggle('danger', tempPct < 35);

    // Divine blessing timer
    if (state.blessingTimer > 0) {
      state.blessingTimer = Math.max(0, state.blessingTimer - dt);
      elBlessingPill.classList.remove('hidden');
      elBlessingSec.textContent = String(Math.ceil(state.blessingTimer));
    } else {
      elBlessingPill.classList.add('hidden');
    }

    // Screen edge warmth/blessing tint
    elVignette.className = state.blessingTimer > 0 ? 'blessed' : tempPct < 35 ? 'cold' : '';

    // Banner auto-hide
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) elBanner.classList.add('hidden');
    }

    // Spawn yokai guests smoothly
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && state.timeLeft > 18) {
      if (!state.inariSpawnedThisNight && state.spawnedThisNight >= 3) {
        state.inariSpawnedThisNight = true;
        spawnGuest('inari');
      } else {
        spawnGuest();
      }
      state.spawnTimer = Math.max(6.5, 11.5 - state.night * 0.8);
    }

    updateGuests(dt, elapsed);
    updateWorkers(dt, elapsed);

    if (state.timeLeft <= 0 && guests.length === 0) {
      openSummaryModal();
    } else if (state.timeLeft <= 0) {
      // Gently let remaining guests finish or auto-close after 12s overtime
      if (!state._overtime) state._overtime = 0;
      state._overtime += dt;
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

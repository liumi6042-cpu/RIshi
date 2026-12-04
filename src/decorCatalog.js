import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';
import {
  buildAnimatedManekiNeko,
  buildBathDeckProps,
  buildEntryWelcomeCarpet,
  buildIndoorSakuraBonsai,
  createSoftGlowHalo,
} from './voxelArchitecture.js';

// --- 4-Stage Physical Bathhouse Expansion Ladder (Long-Term 30h Economy Pacing!) ---
export const SHOP_STAGES = [
  {
    stage: 1,
    name: '阶段 1 · 街角小澡堂',
    cost: 0,
    minElegance: 0,
    maxTubs: 2,
    maxTables: 0,
    maxDecor: 10,
    maxGuests: 4,
    desc: '起步温馨单间：一楼 2 口汤池 + 留白空地任你自由摆放家具，踏实攒钱打通二楼食堂！',
  },
  {
    stage: 2,
    name: '阶段 2 · 打通二楼百鬼食堂',
    cost: 880,
    minElegance: 25,
    maxTubs: 3,
    maxTables: 4,
    maxDecor: 24,
    maxGuests: 6,
    unlocksSecondFloor: true,
    desc: '拆掉封条打通红木楼梯直上二楼！开启炭火烤炉/拉面锅/寿司台/温酒炉与 2 张雅座，泡完澡的客人会上楼吃宵夜，解锁员工 Lv.2 与二楼厨师猫娘！',
  },
  {
    stage: 3,
    name: '阶段 3 · 百鬼豪华名汤盛阁',
    cost: 2200,
    minElegance: 75,
    maxTubs: 5,
    maxTables: 6,
    maxDecor: 40,
    maxGuests: 7,
    unlocksSecondFloor: true,
    desc: '全屋华灯齐亮！一楼最多摆 5 口汤池、二楼最多摆 6 张餐桌，解锁员工满级 Lv.3！',
  },
  {
    stage: 4,
    name: '阶段 4 · 露天樱花星空庭院',
    cost: 4800,
    minElegance: 140,
    maxTubs: 6,
    maxTables: 8,
    maxDecor: 60,
    maxGuests: 8,
    unlocksSecondFloor: true,
    desc: '打通西侧雕花木门直通室外樱花星空露台！一楼二楼加露天庭院全面开花！',
  },
];

// --- Floor & Shoji Wall Skins ---
export const FLOOR_SKINS = [
  { id: 'hinoki', name: '原木桧木地板', cost: 0, desc: '起步自带的温润原木拼板。' },
  { id: 'redwood', name: '深红漆木地板', cost: 650, desc: '高贵典雅的朱红深木地板，暖光质感再上一层！' },
  { id: 'stone', name: '温泉青石拼木', cost: 1150, desc: '正统日式温泉石板地面，配汤池和庭院绝配！' },
];

export const WALL_SKINS = [
  { id: 'classic', name: '暖纸素格障子', cost: 0, desc: '经典暖黄和纸木格窗。' },
  { id: 'sakura', name: '粉樱暗纹障子', cost: 750, desc: '透出淡粉樱花暖晕的浪漫纸窗！' },
  { id: 'gold', name: '金箔雕花障子', cost: 1450, desc: '流光琥珀金箔障子窗，尽显百鬼名汤排面！' },
];

// --- Custom Sculptors for New DIY Voxel Furniture & Decor ---

function buildBenchOnly() {
  const g = new VoxelGrid();
  const vs = 0.042;
  const dark = 0x472311;
  const cedar = 0x7d4320;
  const redCushion = 0xb82e22;
  const redBright = 0xd43b2c;
  const goldTrim = 0xde9e32;
  g.box(-24, 0, -7, -20, 10, 7, dark);
  g.box(20, 0, -7, 24, 10, 7, dark);
  g.box(-20, 3, -2, 20, 5, 2, dark); // stretcher beam
  g.roundBox(-26, 10, -8, 26, 12, 8, cedar);
  g.roundBox(-22, 13, -7, 22, 15, 7, redCushion);
  g.box(-20, 15, -5, 20, 15, 5, redBright);
  g.box(-23, 13, -7, -23, 14, 7, goldTrim);
  g.box(23, 13, -7, 23, 14, 7, goldTrim);
  return g.compile({ voxelSize: vs, roughness: 0.72, jitter: 0.025 });
}

function buildFloorPalaceLamp() {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.042;
  const dark = 0x452210;
  const cedar = 0x7d4320;
  const paper = 0xffe49e;
  const paperCore = 0xfff3cc;

  g.roundBox(-6, 0, -6, 6, 2, 6, dark);
  g.box(-3, 3, -3, 3, 22, 3, cedar);
  g.box(-4, 11, -4, 4, 13, 4, dark);
  g.roundBox(-6, 23, -6, 6, 25, 6, dark);
  g.box(-5, 26, -5, 5, 39, 5, paper, true);
  g.box(-3, 28, -3, 3, 37, 3, paperCore, true);
  for (const cx of [-6, 6]) {
    for (const cz of [-6, 6]) g.box(cx, 26, cz, cx, 39, cz, dark);
  }
  for (const y of [30, 35]) {
    g.box(-6, y, -6, 6, y, -6, dark);
    g.box(-6, y, 6, 6, y, 6, dark);
    g.box(-6, y, -6, -6, y, 6, dark);
    g.box(6, y, -6, 6, y, 6, dark);
  }
  g.roundBox(-8, 40, -8, 8, 41, 8, dark);
  g.roundBox(-5, 42, -5, 5, 43, 5, dark);
  g.box(-2, 44, -2, 2, 45, 2, 0xe8b548, true);
  group.add(g.compile({ voxelSize: vs, roughness: 0.7, emissiveBoost: 1.4 }));
  const halo = createSoftGlowHalo(2.1, 0.38, 0xffaa44);
  halo.position.set(0, 1.45, 0);
  group.add(halo);
  return group;
}

function buildFoldingScreen() {
  const g = new VoxelGrid();
  const vs = 0.044;
  const dark = 0x452210;
  const cedar = 0x6e3a1c;
  const paper = 0xfce6bd;
  const gold = 0xe8b548;
  const pine = 0x4b7a3d;
  const pineDark = 0x35592b;

  const panels = [
    { x0: -29, x1: -11, z: -2 },
    { x0: -10, x1: 10, z: 2 },
    { x0: 11, x1: 29, z: -2 },
  ];
  for (const p of panels) {
    g.box(p.x0, 0, p.z, p.x1, 39, p.z, paper, true);
    g.box(p.x0, 0, p.z, p.x1, 2, p.z, dark);
    g.box(p.x0, 37, p.z, p.x1, 39, p.z, dark);
    g.box(p.x0, 0, p.z, p.x0 + 1, 39, p.z, dark);
    g.box(p.x1 - 1, 0, p.z, p.x1, 39, p.z, dark);
    g.box(p.x0, 11, p.z, p.x1, 12, p.z, cedar);
    const mid = Math.round((p.x0 + p.x1) / 2);
    g.box(mid - 6, 25, p.z, mid + 6, 28, p.z, gold, true);
    g.box(mid - 4, 29, p.z, mid + 3, 30, p.z, gold, true);
    g.box(mid - 4, 15, p.z, mid + 4, 20, p.z, pine);
    g.box(mid - 2, 13, p.z, mid + 2, 15, p.z, pineDark);
  }
  return g.compile({ voxelSize: vs, roughness: 0.78, emissiveBoost: 1.05 });
}

function buildBambooWaterBasin() {
  const g = new VoxelGrid();
  const vs = 0.040;
  const stone = 0x736c66;
  const stoneLight = 0x8f8880;
  const moss = 0x4d8032;
  const bamboo = 0x5d8f38;
  const bambooNode = 0x3e6622;
  const water = 0x52e0d4;

  g.roundBox(-12, 0, -12, 12, 2, 12, stone);
  g.cylinder(0, 3, 12, 0, 8.5, 8.5, stoneLight);
  g.clearBox(-5, 8, -5, 5, 13, 5);
  g.cylinder(0, 8, 10, 0, 5.5, 5.5, water, true);
  g.ellipsoid(-8, 3, 7, 3.2, 1.8, 2.8, moss);
  g.ellipsoid(8, 3, -7, 3.0, 1.6, 2.5, moss);
  g.cylinder(0, 3, 27, -9, 2.0, 2.0, bamboo);
  for (const y of [10, 18, 25]) g.cylinder(0, y, y, -9, 2.3, 2.3, bambooNode);
  g.box(-1, 20, -8, 1, 22, 2, bamboo);
  g.box(-1, 20, -3, 1, 22, -3, bambooNode);
  g.box(0, 11, 2, 0, 20, 2, water, true);
  return g.compile({ voxelSize: vs, roughness: 0.78, emissiveBoost: 1.2, jitter: 0.025 });
}

function buildStoneGardenLantern() {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.042;
  const s1 = 0x8a827a;
  const s2 = 0x736b64;
  const moss = 0x558237;
  const fire = 0xffcf59;

  g.roundBox(-7, 0, -7, 7, 3, 7, s2);
  g.cylinder(0, 4, 21, 0, 3.6, 3.6, s1);
  g.roundBox(-7, 22, -7, 7, 24, 7, s2);
  g.box(-4, 25, -4, 4, 32, 4, fire, true);
  for (const cx of [-6, 6]) {
    for (const cz of [-6, 6]) g.box(cx - 1, 25, cz - 1, cx, 32, cz, s1);
  }
  g.roundBox(-9, 33, -9, 9, 35, 9, s2);
  g.roundBox(-7, 36, -7, 7, 37, 7, s1);
  g.roundBox(-4, 38, -4, 4, 39, 4, s1);
  g.cone(0, 40, 44, 0, 2.5, 0.5, s2);
  g.box(-7, 36, 5, -5, 37, 7, moss);
  g.box(5, 35, -7, 7, 36, -5, moss);
  g.box(-6, 3, 5, -4, 4, 7, moss);
  group.add(g.compile({ voxelSize: vs, roughness: 0.88, emissiveBoost: 1.5, jitter: 0.03 }));

  const halo = createSoftGlowHalo(1.9, 0.36, 0xffaa44);
  halo.position.set(0, 1.22, 0);
  group.add(halo);
  return group;
}

function buildFoxStoneStatue() {
  const g = new VoxelGrid();
  const vs = 0.038;
  const stone = 0x9c958d;
  const stoneDark = 0x7a736c;
  const red = 0xd93025;
  const gold = 0xf2bf38;

  g.roundBox(-9, 0, -9, 9, 6, 9, stoneDark);
  g.roundBox(-7, 7, -7, 7, 9, 7, stone);
  g.ellipsoid(0, 15, -1, 5.2, 6.2, 4.4, stone);
  g.box(-5, 10, 3, -2, 16, 6, stone);
  g.box(2, 10, 3, 5, 16, 6, stone);
  g.box(-5, 15, 3, 5, 20, 5, red);
  g.box(-1, 18, 5, 1, 19, 6, gold, true);
  g.ellipsoid(0, 25, 0, 5.0, 4.4, 4.8, stone);
  g.box(-2, 22, 4, 2, 25, 8, stone);
  g.cone(-4, 29, 36, -1, 2.2, 0.6, stone);
  g.cone(4, 29, 36, -1, 2.2, 0.6, stone);
  g.ellipsoid(0, 17, -7, 3.6, 6.8, 3.0, stone);
  return g.compile({ voxelSize: vs, roughness: 0.86, emissiveBoost: 1.2, jitter: 0.028 });
}

function buildTatamiTeaTable() {
  const g = new VoxelGrid();
  const vs = 0.044;
  const tatami = 0xb5a362;
  const border = 0x3b4d2e;
  const wood = 0x7a421e;
  const dark = 0x452210;
  const cushion = 0xb82e22;
  const pot = 0x3a4a32;

  g.box(-23, 0, -16, 23, 1, 16, tatami);
  for (let x = -23; x <= 23; x++) {
    g.box(x, 1, -16, x, 1, -15, border);
    g.box(x, 1, 15, x, 1, 16, border);
  }
  for (let z = -16; z <= 16; z++) {
    g.box(-23, 1, z, -22, 1, z, border);
    g.box(22, 1, z, 23, 1, z, border);
  }
  for (const [lx, lz] of [[-10, -8], [8, -8], [-10, 6], [8, 6]]) {
    g.box(lx, 2, lz, lx + 2, 8, lz + 2, dark);
  }
  g.roundBox(-12, 9, -10, 12, 11, 10, wood);
  g.ellipsoid(-2, 14, 0, 3.0, 2.6, 3.0, pot);
  g.box(1, 14, -1, 3, 15, 1, pot);
  g.cylinder(6, 12, 14, -4, 1.5, 1.5, 0xf2e8d5);
  g.cylinder(-7, 12, 14, 4, 1.5, 1.5, 0xf2e8d5);
  g.roundBox(-21, 2, -5, -13, 4, 5, cushion);
  g.roundBox(13, 2, -5, 21, 4, 5, cushion);
  return g.compile({ voxelSize: vs, roughness: 0.78, jitter: 0.02 });
}

function buildDarumaDoll() {
  const g = new VoxelGrid();
  const vs = 0.028;
  const red = 0xd62b22;
  const gold = 0xf2bf38;
  const face = 0xfff0d4;
  const ink = 0x1e1410;

  g.ellipsoid(0, 8, 0, 8.2, 8.6, 7.6, red);
  g.ellipsoid(0, 10, 5, 5.2, 3.6, 3.2, face);
  g.box(-5, 12, 7, -1, 13, 8, ink);
  g.box(1, 12, 7, 5, 13, 8, ink);
  g.box(-4, 9, 8, -2, 11, 8, ink);
  g.box(2, 9, 8, 4, 11, 8, ink);
  g.set(-3, 10, 8, 0xffffff, true);
  g.set(3, 10, 8, 0xffffff, true);
  g.box(-3, 4, 7, 3, 5, 8, gold, true);
  g.box(-1, 2, 7, 1, 3, 8, gold, true);
  return g.compile({ voxelSize: vs, roughness: 0.52, emissiveBoost: 1.15 });
}

export function buildIzakayaDiningTable(isVip = false) {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.044; // ~1.65x finer carved Izakaya table, mini lantern & stools!
  const dark = isVip ? 0x3b160c : 0x452210;
  const topWood = isVip ? 0x8f2419 : 0x9c5c2c;
  const trim = isVip ? 0xf2c244 : 0x6b3818;
  const cushion = isVip ? 0xd93829 : 0xb82e22;
  const matCol = isVip ? 0xc2b26e : 0xa39356;

  if (isVip) {
    g.box(-28, 0, -21, 28, 0, 21, matCol);
    for (let x = -28; x <= 28; x++) {
      g.set(x, 0, -21, 0x3a4d2c);
      g.set(x, 0, 21, 0x3a4d2c);
    }
  }
  for (const [lx, lz] of [[-15, -10], [15, -10], [-15, 10], [15, 10]]) {
    g.roundBox(lx - 2, 0, lz - 2, lx + 2, 15, lz + 2, dark);
  }
  g.roundBox(-18, 15, -13, 18, 17, 13, topWood);
  for (let x = -17; x <= 17; x++) {
    g.set(x, 17, -13, trim, isVip);
    g.set(x, 17, 13, trim, isVip);
  }
  for (let z = -12; z <= 12; z++) {
    g.set(-18, 17, z, trim, isVip);
    g.set(18, 17, z, trim, isVip);
  }
  // Delicate glowing tabletop paper lantern + soy sauce carafe!
  g.roundBox(-15, 18, -10, -11, 25, -6, 0xffe49e, true);
  g.box(-15, 18, -10, -11, 18, -6, dark);
  g.box(-15, 25, -10, -11, 25, -6, dark);
  g.cylinder(11, 18, 22, -8, 1.5, 1.5, 0x2a1d17);
  g.set(11, 23, -8, 0xd93025);

  for (const sx of [-23, 23]) {
    g.roundBox(sx - 3, 0, -5, sx + 3, 7, 5, dark);
    g.roundBox(sx - 3, 8, -5, sx + 3, 10, 5, cushion);
    if (isVip) {
      g.box(sx - 3, 8, -5, sx + 3, 8, -5, trim, true);
      g.box(sx - 3, 8, 5, sx + 3, 8, 5, trim, true);
    }
  }

  group.add(g.compile({ voxelSize: vs, roughness: 0.65, emissiveBoost: 1.35 }));
  const halo = createSoftGlowHalo(1.4, 0.34, 0xffaa44);
  halo.position.set(-0.58, 1.05, -0.36);
  group.add(halo);
  return group;
}

export function buildServedDishMesh(dishId) {
  const g = new VoxelGrid();
  const vs = 0.024; // Ultra-fine 2.4cm micro-voxel culinary miniatures!
  if (dishId === 'dirty') {
    g.cylinder(0, 0, 3, 0, 7.2, 7.2, 0xd6cab8);
    g.cylinder(0, 4, 7, 0, 5.4, 5.4, 0xbdb19e);
    g.roundBox(3, 0, 3, 11, 2, 8, 0x5c3824);
    g.box(-10, 0, 5, 7, 1, 5, 0xc79252);
    return g.compile({ voxelSize: vs, roughness: 0.8 });
  }
  if (dishId === 'eel') {
    g.roundBox(-9, 0, -7, 9, 4, 7, 0x26120c);
    g.box(-8, 4, -6, 8, 4, 6, 0xfff7e6);
    g.roundBox(-7, 5, -4, 7, 7, 4, 0x9c4214);
    for (const gx of [-4, 0, 4]) g.box(gx, 7, -4, gx, 7, 4, 0x451a08);
    g.box(-6, 7, -2, 6, 7, 2, 0xe07a24, true);
    g.box(-1, 8, -1, 1, 8, 1, 0x5cc43a);
    return g.compile({ voxelSize: vs, roughness: 0.35, emissiveBoost: 1.15 });
  }
  if (dishId === 'fish') {
    g.roundBox(-11, 0, -5, 11, 2, 5, 0xe8e0d0);
    g.ellipsoid(-1, 4, 0, 8.5, 2.2, 2.6, 0xc29252);
    g.box(-6, 5, -1, 4, 6, 1, 0xf2d99e);
    g.box(7, 3, -3, 10, 5, 3, 0x7a6548);
    g.ellipsoid(-7, 3, 3.5, 2.2, 1.5, 1.5, 0xffd233, true);
    return g.compile({ voxelSize: vs, roughness: 0.42, emissiveBoost: 1.1 });
  }
  if (dishId === 'ramen') {
    g.cylinder(0, 0, 7, 0, 7.6, 7.6, 0xb8271c);
    g.cylinder(0, 6, 7, 0, 7.8, 7.8, 0x26140f);
    g.clearBox(-6, 4, -6, 6, 7, 6);
    g.cylinder(0, 5, 6, 0, 6.2, 6.2, 0xf5be54, true);
    g.cylinder(-3, 7, 7, -2, 2.2, 2.2, 0xfff6e6); // narutomaki
    g.set(-3, 7, -2, 0xff6b94);
    g.ellipsoid(3, 7, -2, 2.6, 1.0, 2.2, 0xa84d22); // chashu
    g.ellipsoid(-2, 7, 3, 2.4, 1.1, 2.0, 0xfff8eb);
    g.box(-3, 8, 2, -1, 8, 4, 0xffa61a, true); // soft yolk
    g.box(4, 7, 3, 6, 12, 4, 0x1b2419); // standing nori sheet
    return g.compile({ voxelSize: vs, roughness: 0.48, emissiveBoost: 1.2 });
  }
  if (dishId === 'oden') {
    g.cylinder(0, 0, 6, 0, 7.2, 7.2, 0x5c3c28);
    g.clearBox(-5, 4, -5, 5, 6, 5);
    g.cylinder(0, 4, 5, 0, 5.8, 5.8, 0xd49b46, true);
    g.cylinder(-3, 6, 7, -2, 2.4, 2.4, 0xfff3d9); // daikon
    g.roundBox(1, 6, -2, 4, 8, 2, 0xd9a05b); // chikuwa
    g.roundBox(-4, 6, 2, 0, 8, 5, 0x6e6a64); // konnyaku
    return g.compile({ voxelSize: vs, roughness: 0.52, emissiveBoost: 1.15 });
  }
  if (dishId === 'sushi') {
    g.roundBox(-9, 0, -5, 9, 2, 5, 0xd19c5a);
    for (const sx of [-6, -2, 2, 6]) {
      g.cylinder(sx, 3, 6, -1, 1.8, 1.8, 0x1b2b1d);
      g.cylinder(sx, 6, 6, -1, 1.3, 1.3, 0xffffff);
      g.set(sx, 7, -1, 0x4cc940, true);
    }
    g.roundBox(-7, 3, 3, -3, 4, 4, 0xff9cb8);
    g.box(5, 3, 3, 6, 4, 4, 0x6dd645);
    return g.compile({ voxelSize: vs, roughness: 0.48, emissiveBoost: 1.15 });
  }
  g.roundBox(-7, 0, -5, 7, 1, 5, 0x991e1a);
  g.cylinder(-2, 2, 7, 0, 2.6, 2.6, 0xf7efe0);
  g.cylinder(-2, 8, 11, 0, 1.4, 1.4, 0xf7efe0);
  g.box(-3, 5, 2, -1, 6, 2, 0xff85b3, true);
  g.cylinder(4, 2, 4, 0, 1.6, 1.6, 0xfff5e6);
  g.set(4, 4, 0, 0xffd1e0, true);
  return g.compile({ voxelSize: vs, roughness: 0.38, emissiveBoost: 1.25 });
}

export const DECOR_CATALOG = [
  {
    id: 'carpet',
    name: '红金迎宾长毯',
    icon: '🟥',
    category: 'decor',
    cost: 110,
    elegance: 6,
    footprint: { w: 2.4, d: 5.2 },
    walkable: true,
    allowTabletop: false,
    desc: '铺在门口或大堂过道不挡路，瞬间拉满《千与千寻》迎宾仪式感！',
    buildMesh: () => buildEntryWelcomeCarpet(5.0),
  },
  {
    id: 'stoolSet',
    name: '木凳木桶组',
    icon: '🪵',
    category: 'decor',
    cost: 90,
    elegance: 5,
    footprint: { w: 1.2, d: 0.8 },
    walkable: false,
    allowTabletop: false,
    desc: '摆在汤池旁超有温泉生活气息的小木凳与桧木桶。',
    buildMesh: () => buildBathDeckProps(),
  },
  {
    id: 'daruma',
    name: '祈福达摩',
    icon: '🔴',
    category: 'decor',
    cost: 130,
    elegance: 7,
    footprint: { w: 0.6, d: 0.6 },
    walkable: false,
    allowTabletop: true,
    desc: '圆滚滚的红金达摩不倒翁，可直接摆在地板或收银台桌面上！',
    buildMesh: () => buildDarumaDoll(),
  },
  {
    id: 'bench',
    name: '红垫候客长椅',
    icon: '🪑',
    category: 'decor',
    cost: 160,
    elegance: 8,
    footprint: { w: 2.2, d: 0.9 },
    walkable: false,
    allowTabletop: false,
    desc: '摆在玄关或大堂，排队妖怪耐心掉得更慢！',
    buildMesh: () => buildBenchOnly(),
  },
  {
    id: 'floorLamp',
    name: '落地木宫灯',
    icon: '🏮',
    category: 'decor',
    cost: 190,
    elegance: 9,
    footprint: { w: 0.8, d: 0.8 },
    walkable: false,
    allowTabletop: false,
    desc: '自带柔和暖橘光晕的雕花落地木宫灯，照亮每个角落。',
    buildMesh: () => buildFloorPalaceLamp(),
  },
  {
    id: 'stoneLantern',
    name: '庭院石灯笼',
    icon: '🪨',
    category: 'decor',
    cost: 220,
    elegance: 10,
    footprint: { w: 0.9, d: 0.9 },
    walkable: false,
    allowTabletop: false,
    desc: '带苔藓点缀的日式石灯笼，室内角落和露天樱花露台都绝配！',
    buildMesh: () => buildStoneGardenLantern(),
  },
  {
    id: 'screen',
    name: '和风折叠屏风',
    icon: '⛩️',
    category: 'decor',
    cost: 260,
    elegance: 11,
    footprint: { w: 2.6, d: 0.5 },
    walkable: false,
    allowTabletop: false,
    desc: '把汤池围出私密泡汤雅间！每面屏风提升全店小费 +3%（最高+12%）！',
    buildMesh: () => buildFoldingScreen(),
  },
  {
    id: 'tatamiTable',
    name: '榻榻米矮茶几',
    icon: '🍵',
    category: 'decor',
    cost: 240,
    elegance: 11,
    footprint: { w: 2.1, d: 1.5 },
    walkable: false,
    allowTabletop: false,
    desc: '铺着红坐垫的温馨泡后歇脚茶室角。',
    buildMesh: () => buildTatamiTeaTable(),
  },
  {
    id: 'foxStatue',
    name: '稻荷狐狸石像',
    icon: '🦊',
    category: 'decor',
    cost: 290,
    elegance: 12,
    footprint: { w: 0.9, d: 0.9 },
    walkable: false,
    allowTabletop: false,
    desc: '系着红围兜的可爱神社狐狸石像，大幅提升稻荷狐神来访心情！',
    buildMesh: () => buildFoxStoneStatue(),
  },
  {
    id: 'bambooBasin',
    name: '青竹石钵流水',
    icon: '🎋',
    category: 'decor',
    cost: 320,
    elegance: 13,
    footprint: { w: 1.1, d: 1.1 },
    walkable: false,
    allowTabletop: false,
    desc: '叮咚淌水的日式青竹石钵造景，超有静谧汤屋高级感！',
    buildMesh: () => buildBambooWaterBasin(),
  },
  {
    id: 'bonsai',
    name: '盛开樱花盆景',
    icon: '🌸',
    category: 'decor',
    cost: 360,
    elegance: 14,
    footprint: { w: 1.0, d: 1.0 },
    walkable: false,
    allowTabletop: false,
    desc: '把一树粉嫩樱花搬进汤屋里，显著提升雅致度！',
    buildMesh: () => buildIndoorSakuraBonsai(),
  },
  {
    id: 'miniNeko',
    name: '晃手招财猫',
    icon: '🐱',
    category: 'decor',
    cost: 420,
    elegance: 14,
    footprint: { w: 0.7, d: 0.7 },
    walkable: false,
    allowTabletop: true,
    animatedPaw: true,
    desc: '会不断招手的立体三花招财猫，可摆桌面或地面，结账时自带招财好运！',
    buildMesh: () => {
      const rig = buildAnimatedManekiNeko();
      rig.group.userData.pawPivot = rig.pawPivot;
      return rig.group;
    },
  },
  {
    id: 'herbTub',
    name: '药草热汤池',
    icon: '♨️',
    category: 'tub',
    cost: 680,
    elegance: 18,
    isTub: true,
    tubKind: 'herb',
    footprint: { w: 3.3, d: 2.7 },
    walkable: false,
    allowTabletop: false,
    desc: '真正可泡澡的新增药草池！可自由摆在屋里或露天露台，该池小费 +20%！',
  },
  {
    id: 'luxuryTub',
    name: '豪华金边大池',
    icon: '👑',
    category: 'tub',
    cost: 1280,
    elegance: 26,
    isTub: true,
    tubKind: 'luxury',
    footprint: { w: 3.4, d: 2.7 },
    walkable: false,
    allowTabletop: false,
    desc: '真正可泡澡的红木金边大池！该池基础汤费 +40%，河神与狐神最爱！',
  },
  {
    id: 'diningTable',
    name: '居酒屋雅座餐桌',
    icon: '🍜',
    category: 'dining',
    cost: 480,
    elegance: 14,
    isTable: true,
    tableKind: 'normal',
    secondFloorOnly: true,
    footprint: { w: 2.5, d: 1.6 },
    walkable: false,
    allowTabletop: false,
    desc: '摆在二楼食堂的实木桌椅，配暖光小台灯，可同时接待更多上楼吃宵夜的妖怪！',
    buildMesh: () => buildIzakayaDiningTable(false),
  },
  {
    id: 'vipTable',
    name: '金边榻榻米包厢桌',
    icon: '👑',
    category: 'dining',
    cost: 960,
    elegance: 24,
    isTable: true,
    tableKind: 'vip',
    secondFloorOnly: true,
    footprint: { w: 2.8, d: 2.0 },
    walkable: false,
    allowTabletop: false,
    desc: '摆在二楼食堂的高级榻榻米金边雅座！坐此桌的妖怪所有餐费 +35%！',
    buildMesh: () => buildIzakayaDiningTable(true),
  },
];

export function getDecorDef(id) {
  return DECOR_CATALOG.find((d) => d.id === id);
}

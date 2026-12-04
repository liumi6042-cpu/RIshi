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
  const vs = 0.072;
  const dark = 0x472311;
  const cedar = 0x7d4320;
  const redCushion = 0xb82e22;
  const goldTrim = 0xde9e32;
  g.box(-14, 0, -4, -12, 6, 4, dark);
  g.box(12, 0, -4, 14, 6, 4, dark);
  g.box(-15, 6, -5, 15, 7, 5, cedar);
  g.box(-13, 8, -4, 13, 9, 4, redCushion);
  g.box(-14, 8, -4, -14, 8, 4, goldTrim);
  g.box(14, 8, -4, 14, 8, 4, goldTrim);
  return g.compile({ voxelSize: vs, roughness: 0.72 });
}

function buildFloorPalaceLamp() {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.072;
  const dark = 0x452210;
  const cedar = 0x7d4320;
  const paper = 0xffe49e;

  g.box(-3, 0, -3, 3, 1, 3, dark);
  g.box(-2, 2, -2, 2, 13, 2, cedar);
  g.box(-3, 14, -3, 3, 15, 3, dark);
  g.box(-3, 16, -3, 3, 23, 3, paper, true);
  for (const cx of [-3, 3]) {
    for (const cz of [-3, 3]) {
      g.box(cx, 16, cz, cx, 23, cz, dark);
    }
  }
  g.box(-4, 24, -4, 4, 24, 4, dark);
  g.box(-2, 25, -2, 2, 25, 2, dark);
  group.add(g.compile({ voxelSize: vs, roughness: 0.72, emissiveBoost: 1.4 }));
  const halo = createSoftGlowHalo(2.1, 0.38, 0xffaa44);
  halo.position.set(0, 1.45, 0);
  group.add(halo);
  return group;
}

function buildFoldingScreen() {
  const g = new VoxelGrid();
  const vs = 0.072;
  const dark = 0x452210;
  const cedar = 0x6e3a1c;
  const paper = 0xfce6bd;
  const gold = 0xe8b548;
  const pine = 0x4b7a3d;

  // 3 gently zig-zagged standing folding panels (和风三折屏风!)
  const panels = [
    { x0: -18, x1: -7, z: -1 },
    { x0: -6, x1: 6, z: 1 },
    { x0: 7, x1: 18, z: -1 },
  ];
  for (const p of panels) {
    g.box(p.x0, 0, p.z, p.x1, 24, p.z, paper, true);
    // Dark wood border frame
    g.box(p.x0, 0, p.z, p.x1, 1, p.z, dark);
    g.box(p.x0, 23, p.z, p.x1, 24, p.z, dark);
    g.box(p.x0, 0, p.z, p.x0, 24, p.z, dark);
    g.box(p.x1, 0, p.z, p.x1, 24, p.z, dark);
    // Mid muntins
    g.box(p.x0, 7, p.z, p.x1, 7, p.z, cedar);
    // Golden cloud & pine silhouette painted on panel!
    const mid = Math.round((p.x0 + p.x1) / 2);
    g.box(mid - 3, 15, p.z, mid + 3, 17, p.z, gold, true);
    g.box(mid - 2, 9, p.z, mid + 2, 12, p.z, pine);
  }
  return g.compile({ voxelSize: vs, roughness: 0.78, emissiveBoost: 1.05 });
}

function buildBambooWaterBasin() {
  const g = new VoxelGrid();
  const vs = 0.068;
  const stone = 0x736c66;
  const stoneLight = 0x8f8880;
  const moss = 0x4d8032;
  const bamboo = 0x5d8f38;
  const bambooNode = 0x3e6622;
  const water = 0x52e0d4;

  // River pebble bed & carved stone tsukubai basin (青竹石钵流水景)
  g.box(-7, 0, -7, 7, 1, 7, stone);
  g.box(-5, 2, -5, 5, 7, 5, stoneLight);
  g.clearBox(-3, 5, -3, 3, 7, 3);
  g.box(-3, 5, -3, 3, 6, 3, water, true); // glowing clear basin water
  g.box(-6, 1, 4, -3, 2, 6, moss);
  g.box(4, 1, -6, 6, 2, -4, moss);
  // Tall upright bamboo feeder & tilting shishi-odoshi bamboo spout!
  g.box(-1, 2, -6, 1, 16, -4, bamboo);
  g.box(-1, 7, -6, 1, 7, -4, bambooNode);
  g.box(-1, 12, -6, 1, 12, -4, bambooNode);
  g.box(0, 12, -4, 0, 13, 1, bamboo);
  g.box(0, 7, 1, 0, 12, 1, water, true); // crystal water trickle!
  return g.compile({ voxelSize: vs, roughness: 0.78, emissiveBoost: 1.2 });
}

function buildStoneGardenLantern() {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.072;
  const s1 = 0x8a827a;
  const s2 = 0x736b64;
  const moss = 0x558237;
  const fire = 0xffcf59;

  // Classic carved Japanese Tōrō stone lantern (庭院石灯笼)
  g.box(-4, 0, -4, 4, 2, 4, s2);
  g.box(-2, 3, -2, 2, 12, 2, s1);
  g.box(-4, 13, -4, 4, 14, 4, s2);
  // Firebox chamber glowing warm amber!
  g.box(-2, 15, -2, 2, 19, 2, fire, true);
  for (const cx of [-3, 3]) {
    for (const cz of [-3, 3]) {
      g.box(cx, 15, cz, cx, 19, cz, s1);
    }
  }
  // Wide pyramidal stone pagoda roof cap + lotus finial + moss flecks
  g.box(-5, 20, -5, 5, 21, 5, s2);
  g.box(-4, 22, -4, 4, 22, 4, s1);
  g.box(-2, 23, -2, 2, 23, 2, s1);
  g.box(-1, 24, -1, 1, 25, 1, s2);
  g.set(-4, 22, 3, moss); g.set(3, 21, -4, moss); g.set(-3, 2, 4, moss);
  group.add(g.compile({ voxelSize: vs, roughness: 0.88, emissiveBoost: 1.5 }));

  const halo = createSoftGlowHalo(1.9, 0.36, 0xffaa44);
  halo.position.set(0, 1.22, 0);
  group.add(halo);
  return group;
}

function buildFoxStoneStatue() {
  const g = new VoxelGrid();
  const vs = 0.064;
  const stone = 0x9c958d;
  const stoneDark = 0x7a736c;
  const red = 0xd93025;
  const gold = 0xf2bf38;

  // Carved shrine plinth
  g.box(-5, 0, -5, 5, 4, 5, stoneDark);
  g.box(-4, 5, -4, 4, 5, 4, stone);
  // Seated sacred Inari Kitsune stone statue + vibrant crimson cloth bib (红围兜)!
  g.box(-3, 6, -3, 3, 12, 2, stone);
  g.box(-3, 6, 2, -1, 9, 4, stone);
  g.box(1, 6, 2, 3, 9, 4, stone);
  g.box(-3, 9, 2, 3, 12, 3, red); // crimson bib
  g.set(0, 11, 3, gold, true);
  // Alert sculpted fox head + tall pointy ears + curling stone tail
  g.box(-3, 13, -2, 3, 17, 3, stone);
  g.box(-1, 13, 3, 1, 15, 5, stone);
  g.box(-3, 18, -1, -1, 21, 1, stone);
  g.box(1, 18, -1, 3, 21, 1, stone);
  g.box(-2, 7, -6, 2, 14, -3, stone);
  return g.compile({ voxelSize: vs, roughness: 0.86, emissiveBoost: 1.2 });
}

function buildTatamiTeaTable() {
  const g = new VoxelGrid();
  const vs = 0.072;
  const tatami = 0xb5a362;
  const border = 0x3b4d2e;
  const wood = 0x7a421e;
  const dark = 0x452210;
  const cushion = 0xb82e22;
  const pot = 0x3a4a32;

  // Woven tatami mat base
  g.box(-14, 0, -10, 14, 1, 10, tatami);
  for (let x = -14; x <= 14; x++) {
    g.set(x, 1, -10, border);
    g.set(x, 1, 10, border);
  }
  for (let z = -10; z <= 10; z++) {
    g.set(-14, 1, z, border);
    g.set(14, 1, z, border);
  }
  // Low Japanese chabudai tea table in center
  g.box(-6, 2, -5, -5, 5, -4, dark);
  g.box(5, 2, -5, 6, 5, -4, dark);
  g.box(-6, 2, 4, -5, 5, 5, dark);
  g.box(5, 2, 4, 6, 5, 5, dark);
  g.box(-7, 6, -6, 7, 7, 6, wood);
  // Teapot & two cute tea cups on table!
  g.box(-2, 8, -1, 1, 10, 2, pot);
  g.set(2, 9, 0, pot);
  g.box(3, 8, -3, 4, 9, -2, 0xf2e8d5);
  g.box(-4, 8, 2, -3, 9, 3, 0xf2e8d5);
  // Two red zabuton floor cushions flanking table
  g.box(-13, 2, -3, -8, 3, 3, cushion);
  g.box(8, 2, -3, 13, 3, 3, cushion);
  return g.compile({ voxelSize: vs, roughness: 0.78 });
}

function buildDarumaDoll() {
  const g = new VoxelGrid();
  const vs = 0.045;
  const red = 0xd62b22;
  const gold = 0xf2bf38;
  const face = 0xfff0d4;
  const ink = 0x1e1410;

  g.ellipsoid(0, 5, 0, 5.2, 5.4, 4.8, red);
  g.box(-3, 5, 3, 3, 8, 5, face);
  // Iconic bold daruma eyebrows, big round eyes & golden belly markings
  g.box(-3, 8, 5, -1, 8, 5, ink);
  g.box(1, 8, 5, 3, 8, 5, ink);
  g.set(-2, 6, 5, ink);
  g.set(2, 6, 5, ink);
  g.box(-2, 2, 5, 2, 3, 5, gold, true);
  g.set(0, 1, 5, gold, true);
  return g.compile({ voxelSize: vs, roughness: 0.55, emissiveBoost: 1.15 });
}

export function buildIzakayaDiningTable(isVip = false) {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.072;
  const dark = isVip ? 0x3b160c : 0x452210;
  const topWood = isVip ? 0x8f2419 : 0x995a2b;
  const trim = isVip ? 0xf0be42 : 0x6b3818;
  const cushion = isVip ? 0xd93829 : 0xb82e22;
  const matCol = isVip ? 0xc2b26e : 0xa39356;

  // Woven tatami rug under VIP booth table
  if (isVip) {
    g.box(-17, 0, -13, 17, 0, 13, matCol);
    for (let x = -17; x <= 17; x++) {
      g.set(x, 0, -13, 0x3a4d2c);
      g.set(x, 0, 13, 0x3a4d2c);
    }
  }
  // Sturdy carved Izakaya table legs & tabletop (height ~0.78m)
  for (const [lx, lz] of [[-9, -6], [9, -6], [-9, 6], [9, 6]]) {
    g.box(lx - 1, 0, lz - 1, lx + 1, 9, lz + 1, dark);
  }
  g.box(-11, 9, -8, 11, 10, 8, topWood);
  for (let x = -11; x <= 11; x++) {
    g.set(x, 10, -8, trim, isVip);
    g.set(x, 10, 8, trim, isVip);
  }
  for (let z = -8; z <= 8; z++) {
    g.set(-11, 10, z, trim, isVip);
    g.set(11, 10, z, trim, isVip);
  }
  // Tiny tabletop paper lantern on corner + chopsticks & soy sauce bottle
  g.box(-9, 11, -6, -7, 15, -4, 0xffe49e, true);
  g.box(-9, 11, -6, -7, 11, -4, dark);
  g.box(-9, 15, -6, -7, 15, -4, dark);
  g.box(6, 11, -5, 7, 13, -4, 0x2a1d17);
  g.set(6, 14, -5, 0xd93025);

  // Two cozy red-cushioned wooden Izakaya stools on opposite sides!
  for (const sx of [-14, 14]) {
    g.box(sx - 2, 0, -3, sx + 2, 4, 3, dark);
    g.box(sx - 2, 5, -3, sx + 2, 6, 3, cushion);
    if (isVip) {
      g.set(sx - 2, 5, -3, trim, true);
      g.set(sx + 2, 5, 3, trim, true);
    }
  }

  group.add(g.compile({ voxelSize: vs, roughness: 0.68, emissiveBoost: 1.35 }));
  const halo = createSoftGlowHalo(1.4, 0.34, 0xffaa44);
  halo.position.set(-0.58, 1.05, -0.36);
  group.add(halo);
  return group;
}

export function buildServedDishMesh(dishId) {
  const g = new VoxelGrid();
  const vs = 0.042;
  if (dishId === 'dirty') {
    // Stacked used bowls & scattered chopsticks
    g.box(-4, 0, -4, 4, 2, 4, 0xd6cab8);
    g.box(-3, 3, -3, 3, 5, 3, 0xbdb19e);
    g.box(2, 0, 2, 7, 1, 5, 0x5c3824);
    g.box(-6, 0, 3, 4, 0, 3, 0xc79252);
    return g.compile({ voxelSize: vs, roughness: 0.8 });
  }
  if (dishId === 'eel') {
    // Lacquer jubako box with glossy glazed charcoal grilled eel!
    g.box(-5, 0, -4, 5, 2, 4, 0x26120c);
    g.box(-4, 2, -3, 4, 2, 3, 0xfff6e0); // rice
    g.box(-4, 3, -2, 4, 4, 2, 0x994214); // caramelized eel fillets
    g.box(-3, 4, -1, 3, 4, 1, 0xd97324, true); // golden glaze sheen
    g.set(0, 5, 0, 0x62b83b); // sansho leaf garnish
    return g.compile({ voxelSize: vs, roughness: 0.38, emissiveBoost: 1.15 });
  }
  if (dishId === 'fish') {
    // Rectangular ceramic plate + crispy salt-grilled Pacific saury + lemon wedge
    g.box(-6, 0, -3, 6, 1, 3, 0xe8e0d0);
    g.box(-5, 2, -1, 5, 3, 1, 0xc29252);
    g.box(-3, 3, -1, 3, 3, 1, 0xedd398);
    g.box(5, 2, -2, 6, 3, 2, 0x7a6548); // tail fin
    g.box(-4, 2, 2, -2, 3, 2, 0xffd233, true); // yuzu wedge
    return g.compile({ voxelSize: vs, roughness: 0.45, emissiveBoost: 1.1 });
  }
  if (dishId === 'ramen') {
    // Steaming red-gold ramen bowl with chashu, ajitama egg, nori & narutomaki!
    g.box(-4, 0, -4, 4, 4, 4, 0xb8271c);
    g.box(-4, 4, -4, 4, 4, 4, 0x26140f);
    g.clearBox(-3, 2, -3, 3, 4, 3);
    g.box(-3, 3, -3, 3, 3, 3, 0xf2ba52, true); // rich golden broth
    g.box(-2, 4, -2, 0, 4, 0, 0xfff5e0); // narutomaki
    g.set(-1, 4, -1, 0xff6b94);
    g.box(1, 4, -2, 2, 4, 0, 0x9e4b20); // chashu
    g.box(-2, 4, 1, 0, 4, 2, 0xffa61a, true); // soft yolk egg
    g.box(2, 4, 2, 3, 7, 2, 0x1b2419); // standing nori seaweed
    return g.compile({ voxelSize: vs, roughness: 0.5, emissiveBoost: 1.2 });
  }
  if (dishId === 'oden') {
    // Warm earthenware bowl with daikon radish, egg, konnyaku & chikuwa
    g.box(-4, 0, -4, 4, 3, 4, 0x5c3c28);
    g.clearBox(-3, 2, -3, 3, 3, 3);
    g.box(-3, 2, -3, 3, 2, 3, 0xd49b46, true);
    g.box(-2, 3, -2, 0, 4, 0, 0xfff2d6); // tender daikon
    g.box(1, 3, -1, 2, 4, 1, 0xd9a05b); // chikuwa
    g.box(-2, 3, 1, 0, 4, 2, 0x6e6a64); // konnyaku triangle
    return g.compile({ voxelSize: vs, roughness: 0.55, emissiveBoost: 1.15 });
  }
  if (dishId === 'sushi') {
    // Wooden sushi geta board with 4 crisp Kappa cucumber sushi rolls!
    g.box(-5, 0, -3, 5, 1, 3, 0xc79252);
    for (const sx of [-3, -1, 1, 3]) {
      g.box(sx, 2, -2, sx + 1, 3, 0, 0x1b2b1d); // nori wrap
      g.set(sx, 3, -1, 0xffffff); // sushi rice
      g.set(sx, 4, -1, 0x4cc940, true); // fresh emerald cucumber core!
    }
    g.box(-4, 2, 2, -2, 2, 2, 0xff9cb8); // pickled ginger
    g.set(3, 2, 2, 0x6dd645); // wasabi dab
    return g.compile({ voxelSize: vs, roughness: 0.5, emissiveBoost: 1.15 });
  }
  // Warm Sakura Sake carafe (tokkuri) + glowing ochoko cup on red tray!
  g.box(-4, 0, -3, 4, 0, 3, 0x991e1a);
  g.box(-2, 1, -1, 0, 4, 1, 0xf7efe0);
  g.box(-1, 5, 0, -1, 6, 0, 0xf7efe0);
  g.set(-1, 3, 1, 0xff85b3, true); // sakura emblem
  g.box(2, 1, -1, 3, 2, 1, 0xfff5e6);
  g.set(2, 2, 0, 0xffd1e0, true); // warm fragrant sake
  return g.compile({ voxelSize: vs, roughness: 0.4, emissiveBoost: 1.25 });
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

import * as THREE from 'three';
import { sound } from './audio.js';
import { createCartoonTextures, createGlowHalo } from './cartoon/cartoonTextures.js';
import {
  applyCartoonTubVisual,
  buildCartoonBoiler,
  buildCartoonBridgeAndSakura,
  buildCartoonDango,
  buildCartoonLantern,
  buildCartoonManekiNeko,
  buildCartoonMatchaBowl,
  buildCartoonMilkBottle,
  buildCartoonPlaque,
  buildCartoonTowelStack,
  buildCartoonTub,
  buildCartoonYokai,
  CARTOON_HERB_STYLES,
  createCartoonHand,
  updateCartoonBubble,
} from './cartoon/cartoonModels.js';

// --- Renderer with Adaptive Fullscreen Resolution Budget (Silky 60 FPS!) ---
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x161733);
scene.fog = new THREE.FogExp2(0x28160d, 0.014);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 95);
camera.rotation.order = 'YXZ';
scene.add(camera);

function resizeViewport() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const rawDpr = window.devicePixelRatio || 1;
  const budgetDpr = Math.sqrt(1_450_000 / Math.max(1, w * h));
  const dpr = Math.max(0.78, Math.min(rawDpr, 1.35, budgetDpr));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
}
resizeViewport();
window.addEventListener('resize', resizeViewport);

// --- Cozy Warm Stylized Lighting Rig (Only 5 Smart Lights for High FPS!) ---
scene.add(new THREE.AmbientLight(0xffb878, 0.68));
scene.add(new THREE.HemisphereLight(0xffcf88, 0x6b3216, 1.05));

const sunLight = new THREE.DirectionalLight(0xffab52, 1.2);
sunLight.position.set(5, 11, 5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 32;
sunLight.shadow.camera.left = -12;
sunLight.shadow.camera.right = 12;
sunLight.shadow.camera.top = 12;
sunLight.shadow.camera.bottom = -12;
sunLight.shadow.bias = -0.0012;
scene.add(sunLight);

const hallLightFront = new THREE.PointLight(0xff9b3d, 9.2, 22, 1.15);
hallLightFront.position.set(0, 3.6, -5.2);
scene.add(hallLightFront);

const hallLightCenter = new THREE.PointLight(0xffa44a, 9.8, 24, 1.15);
hallLightCenter.position.set(-0.2, 3.6, 1.4);
scene.add(hallLightCenter);

const boilerLight = new THREE.PointLight(0xff6b1c, 8.6, 13, 1.25);
boilerLight.position.set(3.8, 1.1, -2.0);
scene.add(boilerLight);

const bridgeLight = new THREE.PointLight(0xff9436, 7.6, 18, 1.2);
bridgeLight.position.set(0, 2.5, -13.5);
scene.add(bridgeLight);

// --- Build Stylized 3D Cartoon 1st-Floor Bathhouse World ---
const textures = createCartoonTextures();
const colliders = [];
const interactables = [];
const animated = { lanterns: [], petals: [], bubbles: [], coins: [], leaves: [], goldEmitters: [] };

const addCollider = (minX, maxX, minZ, maxZ) => {
  colliders.push({ minX, maxX, minZ, maxZ });
};

// Warm polished wide wooden floorboards
const floorMat = new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.56, metalness: 0.04 });
const floor = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.36, 17.6), floorMat);
floor.position.set(0, -0.18, -1.2);
floor.receiveShadow = true;
scene.add(floor);

// Perimeter boundaries
addCollider(-8.8, -7.75, -10.2, 8.0);
addCollider(7.75, 8.8, -10.2, 8.0);
addCollider(-8.4, 8.4, 7.2, 8.2);
addCollider(-8.4, -2.35, -10.3, -9.4);
addCollider(2.35, 8.4, -10.3, -9.4);
addCollider(-2.6, 2.6, -15.5, -14.5);

// Warm timber walls, glowing shoji screens, smooth glossy crimson pillars & ceiling rafters
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x592b14, roughness: 0.68 });
const warmWoodMat = new THREE.MeshStandardMaterial({ color: 0x8f4c24, roughness: 0.62 });
const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb8241a, roughness: 0.32, metalness: 0.08 });
const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6ac3c, roughness: 0.32, metalness: 0.45 });
const shojiMat = new THREE.MeshStandardMaterial({
  map: textures.shojiScreen,
  emissive: 0xffc66e,
  emissiveMap: textures.shojiScreen,
  emissiveIntensity: 0.85,
  roughness: 0.8,
});

// Smooth Glossy Vermilion Pillars with dark bases & brass collars
const pillarCoords = [
  [-7.8, -9.6], [-2.3, -9.6], [2.3, -9.6], [7.8, -9.6],
  [-7.8, -3.5], [7.8, -3.5], [-7.8, 2.5], [7.8, 2.5],
  [-7.8, 7.3], [-2.6, 7.3], [2.6, 7.3], [7.8, 7.3],
  // Interior crimson framing pillars spaced wide so reception desk & guests are NEVER blocked!
  [-2.6, -5.5], [4.9, -5.5],
];
for (const [px, pz] of pillarCoords) {
  const pg = new THREE.Group();
  pg.position.set(px, 0, pz);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 4.6, 20), crimsonMat);
  col.position.y = 2.3;
  col.castShadow = true;
  pg.add(col);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.34, 20), darkWoodMat);
  base.position.y = 0.17;
  pg.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 8, 20), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.36;
  pg.add(ring);
  scene.add(pg);
}
addCollider(-2.95, -2.25, -5.85, -5.15);
addCollider(4.55, 5.25, -5.85, -5.15);

// Backlit Shoji Perimeter Walls (Wainscoting + Warm Glowing Shoji Windows!)
const addShojiWallSegment = (w, x, z, rotY = 0) => {
  const wg = new THREE.Group();
  wg.position.set(x, 0, z);
  wg.rotation.y = rotY;
  // Smooth wood wainscoting bottom
  const lower = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, 0.22), warmWoodMat);
  lower.position.y = 0.675;
  wg.add(lower);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, 0.28), darkWoodMat);
  rail.position.y = 1.38;
  wg.add(rail);
  // Warm glowing Shoji paper screen above
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 2.95, 0.14), shojiMat);
  panel.position.y = 2.9;
  wg.add(panel);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.24, 0.32), darkWoodMat);
  topBeam.position.y = 4.46;
  wg.add(topBeam);
  scene.add(wg);
};
addShojiWallSegment(5.3, -5.05, -9.65, 0);
addShojiWallSegment(5.3, 5.05, -9.65, 0);
addShojiWallSegment(5.6, -7.85, -6.5, Math.PI / 2);
addShojiWallSegment(5.8, -7.85, -0.5, Math.PI / 2);
addShojiWallSegment(5.0, -7.85, 4.9, Math.PI / 2);
addShojiWallSegment(5.6, 7.85, -6.5, -Math.PI / 2);
addShojiWallSegment(5.8, 7.85, -0.5, -Math.PI / 2);
addShojiWallSegment(5.0, 7.85, 4.9, -Math.PI / 2);
addShojiWallSegment(15.6, 0, 7.35, Math.PI);

// Curved Entry Archway Beam over North doorway
const archBeam = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.55, 0.42), darkWoodMat);
archBeam.position.set(0, 4.18, -9.6);
scene.add(archBeam);

// Cozy Indigo Hot-Spring Noren Curtains flanking sides (matching preview!)
const norenMat = new THREE.MeshStandardMaterial({ map: textures.norenCloth, roughness: 0.85, side: THREE.DoubleSide });
for (const [nx, nz, ry] of [[-5.2, -5.6, 0], [5.2, -5.6, 0]]) {
  const noren = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.35), norenMat);
  noren.position.set(nx, 3.25, nz);
  noren.rotation.y = ry;
  scene.add(noren);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.9, 10), darkWoodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(nx, 3.94, nz);
  scene.add(rod);
}

// Timber Ceiling & Warm Cross Rafters
const ceiling = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.3, 18.0), darkWoodMat);
ceiling.position.set(0, 4.65, -1.2);
scene.add(ceiling);
for (let rz = -8.8; rz <= 6.8; rz += 2.2) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.24, 0.22), darkWoodMat);
  beam.position.set(0, 4.42, rz);
  scene.add(beam);
}

// Hanging Smooth Ribbed Paper Lanterns
const lanternSpots = [
  [-5.6, 3.25, 2.2, 1.08],
  [5.6, 3.25, 2.2, 1.08],
  [-1.9, 3.35, -5.6, 0.95],
  [0.0, 3.40, -5.6, 1.02],
  [1.9, 3.35, -5.6, 0.95],
  [-1.6, 3.30, -9.1, 0.92],
  [1.6, 3.30, -9.1, 0.92],
  [0.0, 3.35, 0.2, 1.12],
];
for (const [lx, ly, lz, sc] of lanternSpots) {
  const lan = buildCartoonLantern(textures, sc, 0.72);
  lan.group.position.set(lx, ly, lz);
  scene.add(lan.group);
  animated.lanterns.push({ group: lan.group, halo: lan.halo, phase: Math.random() * 6.28 });
}

// Starry Night Sky + Outside Arched Crimson Bridge & Fluffy Pink Sakura Trees!
const outsideWorld = buildCartoonBridgeAndSakura(textures);
scene.add(outsideWorld);

const starMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
for (let i = 0; i < 90; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.42 + 0.08;
  const s = 0.12 + Math.random() * 0.14;
  const st = new THREE.Mesh(new THREE.SphereGeometry(s, 6, 6), starMat);
  st.position.set(Math.cos(theta) * Math.cos(phi) * 44, Math.sin(phi) * 44 + 2, Math.sin(theta) * Math.cos(phi) * 44);
  scene.add(st);
}

// Gently drifting pink cherry blossom petals outside the open arch!
const driftPetalMat = new THREE.MeshBasicMaterial({ color: 0xffbad6, side: THREE.DoubleSide });
for (let i = 0; i < 28; i++) {
  const p = new THREE.Mesh(new THREE.CircleGeometry(0.08, 6), driftPetalMat);
  p.position.set((Math.random() - 0.5) * 14, 1.2 + Math.random() * 4.5, -10.5 - Math.random() * 11);
  scene.add(p);
  animated.petals.push({ mesh: p, speedY: 0.22 + Math.random() * 0.18, driftX: 0.25 + Math.random() * 0.2, phase: Math.random() * 6.28 });
}

// --- 3 Smooth Round Cedar Hinoki Bath Barrel Tubs (Left Wing!) ---
const tubs = [
  buildCartoonTub({ id: 'tub1', name: '1号圆木柚子大池', x: -4.2, z: 1.0, radius: 1.68, isCold: false, initialHerb: 'yuzu', textures }),
  buildCartoonTub({ id: 'tub2', name: '2号碧蓝冷泉池', x: -4.2, z: -3.2, radius: 1.52, isCold: true, initialHerb: 'cold', textures }),
  buildCartoonTub({ id: 'tub3', name: '3号樱花暖汤池', x: -4.2, z: 4.8, radius: 1.46, isCold: false, initialHerb: 'sakura', textures }),
];
for (const tub of tubs) {
  scene.add(tub.group);
  addCollider(tub.x - tub.radius - 0.12, tub.x + tub.radius + 0.12, tub.z - tub.radius - 0.12, tub.z + tub.radius + 0.12);
  interactables.push({ mesh: tub.hitProxy, type: 'tub', id: tub.id, data: tub });
}

// --- Smooth Carved Wooden Reception Counter + Waving Maneki-Neko (North Foyer!) ---
const reception = new THREE.Group();
reception.position.set(2.9, 0, -7.6);
scene.add(reception);
const counterBody = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.92, 1.05), warmWoodMat);
counterBody.position.y = 0.46;
counterBody.castShadow = true;
counterBody.receiveShadow = true;
reception.add(counterBody);
const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.10, 1.20), new THREE.MeshStandardMaterial({ color: 0xc98344, roughness: 0.45 }));
counterTop.position.y = 0.96;
reception.add(counterTop);
// Cozy woven floor mat in front of counter
const matMesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.025, 0.95), new THREE.MeshStandardMaterial({ color: 0xd9a760, roughness: 0.9 }));
matMesh.position.set(0, 0.015, 0.95);
reception.add(matMesh);
// Sculpted Waving Maneki-Neko Lucky Cat!
const neko = buildCartoonManekiNeko();
neko.group.position.set(-0.78, 1.01, 0.05);
neko.group.rotation.y = 0.25;
reception.add(neko.group);
// Glowing wooden table lamp & open ledger book!
const deskLamp = buildCartoonLantern(textures, 0.52, 0);
deskLamp.group.position.set(0.88, 1.04, -0.15);
reception.add(deskLamp.group);
const book = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.38), new THREE.MeshStandardMaterial({ color: 0xfff3d9, roughness: 0.8 }));
book.position.set(0.08, 1.03, 0.12);
reception.add(book);
addCollider(1.45, 4.35, -8.25, -6.95);

// --- Domed Stone-Brick Boiler Furnace (Angled nicely toward the center hall so the glowing hearth shines!) ---
const boiler = buildCartoonBoiler(textures);
boiler.group.position.set(5.55, 0, -2.2);
boiler.group.rotation.y = 0.58;
scene.add(boiler.group);
addCollider(4.0, 7.2, -3.75, -0.65);
interactables.push({ mesh: boiler.hitProxy, type: 'boiler', id: 'boiler', label: '往圆顶砖炉添煤升温', data: boiler });

// --- Smooth Wooden Service Counter (Plaques, Towels, Milk, Dango, Matcha!) ---
const serviceGroup = new THREE.Group();
serviceGroup.position.set(6.4, 0, 2.4);
scene.add(serviceGroup);
const svcBody = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.88, 6.2), warmWoodMat);
svcBody.position.y = 0.44;
svcBody.castShadow = true;
svcBody.receiveShadow = true;
serviceGroup.add(svcBody);
const svcTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.10, 6.38), new THREE.MeshStandardMaterial({ color: 0xc98344, roughness: 0.45 }));
svcTop.position.y = 0.92;
serviceGroup.add(svcTop);
addCollider(5.55, 7.35, -0.85, 5.65);

const ITEM_LABELS = {
  yuzu: '柚子药牌',
  mugwort: '艾草药牌',
  sakura: '樱花药牌',
  towel: '热毛巾',
  milk: '冰牛奶',
  dango: '三色团子',
  matcha: '现沏热抹茶',
};

const addPickup = (zLocal, itemId, label, buildFn, isBrew = false) => {
  const sg = new THREE.Group();
  sg.position.set(-0.22, 0.98, zLocal);
  // Smooth round wooden serving tray
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.05, 18), darkWoodMat);
  tray.position.y = 0.025;
  sg.add(tray);
  buildFn(sg);
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
  proxy.position.set(0, 0.28, 0);
  sg.add(proxy);
  serviceGroup.add(sg);
  interactables.push({ mesh: proxy, type: isBrew ? 'brew' : 'pickup', id: itemId, label, data: { itemId } });
};

addPickup(-2.55, 'yuzu', '拿取「柚子药牌」', (sg) => {
  for (let i = 0; i < 3; i++) {
    const p = buildCartoonPlaque(textures, 'yuzu', 0.85);
    p.position.set((i - 1) * 0.06, 0.18, (i - 1) * 0.07);
    p.rotation.set(-0.22, -Math.PI / 2 + (i - 1) * 0.18, 0);
    sg.add(p);
  }
});
addPickup(-1.7, 'mugwort', '拿取「艾草药牌」', (sg) => {
  for (let i = 0; i < 2; i++) {
    const p = buildCartoonPlaque(textures, 'mugwort', 0.85);
    p.position.set(i * 0.05, 0.18, (i - 0.5) * 0.1);
    p.rotation.set(-0.22, -Math.PI / 2, 0);
    sg.add(p);
  }
});
addPickup(-0.85, 'sakura', '拿取「樱花药牌」', (sg) => {
  for (let i = 0; i < 2; i++) {
    const p = buildCartoonPlaque(textures, 'sakura', 0.85);
    p.position.set(i * 0.05, 0.18, (i - 0.5) * 0.1);
    p.rotation.set(-0.22, -Math.PI / 2, 0);
    sg.add(p);
  }
});
addPickup(0.0, 'towel', '拿取「热毛巾」', (sg) => {
  const tw = buildCartoonTowelStack(1.1);
  tw.position.y = 0.05;
  sg.add(tw);
});
addPickup(0.85, 'milk', '拿取「冰牛奶」', (sg) => {
  for (const [mx, mz] of [[-0.1, -0.1], [0.1, -0.08], [0.0, 0.11]]) {
    const mb = buildCartoonMilkBottle(1.02);
    mb.position.set(mx, 0.05, mz);
    sg.add(mb);
  }
});
addPickup(1.7, 'dango', '拿取「三色团子」', (sg) => {
  for (const dz of [-0.08, 0.08]) {
    const dg = buildCartoonDango(1.0);
    dg.rotation.z = Math.PI / 2 - 0.15;
    dg.position.set(0.18, 0.14, dz);
    sg.add(dg);
  }
});
addPickup(2.55, 'matcha', '按住现沏「热抹茶」', (sg) => {
  const mb = buildCartoonMatchaBowl(1.12);
  mb.position.y = 0.05;
  sg.add(mb);
}, true);

// --- Reusable Zero-Leak Particle Pools (Bubbles, Leaves, Bouncing Cartoon Gold Coins!) ---
const bubbleGeo = new THREE.SphereGeometry(1, 10, 8);
const bubbleMatMap = new Map();
const getBubbleMat = (hex) => {
  if (!bubbleMatMap.has(hex)) {
    bubbleMatMap.set(hex, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.86 }));
  }
  return bubbleMatMap.get(hex);
};
function spawnBubbles(x, y, z, color = 0xffffff, count = 8) {
  const mat = getBubbleMat(color);
  const n = Math.min(count, Math.max(0, 60 - animated.bubbles.length));
  for (let i = 0; i < n; i++) {
    const s = 0.07 + Math.random() * 0.09;
    const m = new THREE.Mesh(bubbleGeo, mat);
    m.scale.setScalar(s);
    m.position.set(x + (Math.random() - 0.5) * 1.1, y + Math.random() * 0.25, z + (Math.random() - 0.5) * 1.1);
    scene.add(m);
    animated.bubbles.push({ mesh: m, vx: (Math.random() - 0.5) * 0.8, vy: 0.9 + Math.random() * 1.1, vz: (Math.random() - 0.5) * 0.8, life: 0.55 + Math.random() * 0.35 });
  }
}

const coinGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.045, 16);
const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd94d, emissive: 0xffa61a, emissiveIntensity: 0.75, metalness: 0.65, roughness: 0.22 });
const leafGeo = new THREE.SphereGeometry(0.11, 8, 6);
const leafPartMat = new THREE.MeshStandardMaterial({ color: 0x56c242, roughness: 0.6 });

function spawnGoldCoins(originX, originY, originZ, count = 8, spread = 2.6) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(coinGeo, coinMat);
    m.position.set(originX + (Math.random() - 0.5) * 0.5, originY + 0.9 + Math.random() * 0.6, originZ + (Math.random() - 0.5) * 0.5);
    m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = (0.75 + Math.random() * 1.1) * (spread / 2.2);
    animated.coins.push({
      mesh: m,
      vx: Math.cos(a) * sp,
      vy: 2.5 + Math.random() * 2.8,
      vz: Math.sin(a) * sp,
      age: 0,
      collectAt: count > 15 ? 2.1 + Math.random() * 1.1 : 0.65 + Math.random() * 0.3,
    });
  }
}

function spawnLeaves(x, y, z, count = 7) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(leafGeo, leafPartMat);
    m.scale.set(1.4, 0.22, 0.85);
    m.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.9 + Math.random() * 0.35, z + (Math.random() - 0.5) * 0.4);
    scene.add(m);
    animated.leaves.push({ mesh: m, vx: (Math.random() - 0.5) * 1.1, vy: 0.7 + Math.random() * 0.8, vz: (Math.random() - 0.5) * 1.1, life: 1.4 });
  }
}

// --- Playable 1F Cartoon Game State & First-Person Hand ---
const fpHand = createCartoonHand(camera, textures);

const YOKAI_DEFS = {
  kappa: { name: '爱泡汤河童', pay: 22, herbs: ['yuzu', 'mugwort'], snacks: ['milk', 'towel'], fakeChance: 0 },
  tanuki: { name: '贪吃狸猫', pay: 24, herbs: ['yuzu', 'sakura'], snacks: ['dango', 'matcha'], fakeChance: 0.6 },
  lantern: { name: '提灯小鬼', pay: 20, herbs: ['mugwort', 'sakura'], snacks: ['towel', 'dango'], fakeChance: 0 },
  inari: { name: '九尾稻荷狐神', pay: 68, herbs: ['sakura', 'yuzu'], snacks: ['matcha'], fakeChance: 0, vip: true },
};

const state = {
  phase: 'title',
  coins: 60,
  served: 0,
  combo: 1,
  boilerTemp: 92,
  heldItem: 'yuzu',
  heldQuality: 'normal',
  stamina: 100,
  spawnTimer: 5.0,
  spawnCount: 0,
  bannerTimer: 0,
  brewing: { active: false, itemId: null, value: 0, dir: 1 },
};

const player = {
  pos: new THREE.Vector3(0.85, 1.58, 4.55),
  yaw: 0.32,
  pitch: -0.09,
  radius: 0.40,
  stepAccum: 0,
};

const guests = [];
const raycaster = new THREE.Raycaster();
const centerNDC = new THREE.Vector2(0, 0);
let currentTarget = null;
let lastHintText = '';
let lastInspectedId = null;

// --- DOM Refs ---
const elTopHud = document.getElementById('top-hud');
const elCoins = document.getElementById('hud-coins');
const elServed = document.getElementById('hud-served');
const elBoilerPill = document.getElementById('pill-boiler');
const elBoilerBar = document.getElementById('boiler-bar');
const elBoilerText = document.getElementById('hud-boiler-text');
const elCombo = document.getElementById('pill-combo');
const elBanner = document.getElementById('event-banner');
const elCrosshairWrap = document.getElementById('crosshair-wrap');
const elCrosshair = document.getElementById('crosshair');
const elActionHint = document.getElementById('action-hint');
const elBrewMeter = document.getElementById('brew-meter');
const elBrewCursor = document.getElementById('brew-cursor');
const elInspectCard = document.getElementById('inspect-coin-card');
const elInspectGuestName = document.getElementById('inspect-guest-name');
const elInspectCoinVisual = document.getElementById('inspect-coin-visual');
const elBottomStatus = document.getElementById('bottom-status');
const elHeldName = document.getElementById('held-name');
const elStaminaFill = document.getElementById('stamina-fill');
const elPcTips = document.getElementById('pc-tips');
const elPointerHint = document.getElementById('pointer-lock-hint');
const elStartOverlay = document.getElementById('start-overlay');
const elVignette = document.getElementById('temp-vignette');
const elVolBtn = document.getElementById('btn-volume');
const elVolPop = document.getElementById('volume-popover');

function showBanner(msg, sec = 2.6) {
  elBanner.textContent = msg;
  elBanner.classList.remove('hidden');
  state.bannerTimer = sec;
}

function setHeldItem(id, quality = 'normal') {
  state.heldItem = id;
  state.heldQuality = quality;
  fpHand.setItem(id);
  if (!id) elHeldName.textContent = '空手（对准脏池左右晃动即可刷）';
  else elHeldName.textContent = quality === 'perfect' ? `✨ 极品·${ITEM_LABELS[id]}` : ITEM_LABELS[id];
}

function buildCoinInspectSvg(isFake) {
  if (!isFake) {
    return `<svg viewBox="0 0 110 110"><defs><radialGradient id="cg" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff4b0"/><stop offset="55%" stop-color="#f5b832"/><stop offset="100%" stop-color="#b86b0d"/></radialGradient></defs><circle cx="55" cy="55" r="44" fill="url(#cg)" stroke="#ffe88c" stroke-width="4.5"/><rect x="42" y="42" width="26" height="26" rx="3" fill="rgba(128,62,8,0.22)" stroke="#8c4806" stroke-width="2.2"/><text x="55" y="63" text-anchor="middle" font-size="25" font-weight="900" fill="#6b3000" font-family="serif">汤</text></svg>`;
  }
  return `<svg viewBox="0 0 110 110"><defs><radialGradient id="cf" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#e3ee86"/><stop offset="56%" stop-color="#a5c445"/><stop offset="100%" stop-color="#5d8222"/></radialGradient></defs><path d="M84 26 Q96 14 102 10" stroke="#477a1c" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="55" cy="55" r="44" fill="url(#cf)" stroke="#c7df6c" stroke-width="4"/><path d="M23 80 Q55 56 85 26" stroke="#4d781d" stroke-width="2.4" fill="none" opacity="0.8"/><path d="M36 69 L30 48 M49 59 L44 34 M63 48 L60 24 M53 57 L76 62" stroke="#4d781d" stroke-width="1.8" fill="none" opacity="0.72"/><text x="55" y="63" text-anchor="middle" font-size="24" font-weight="900" fill="#3b5c10" font-family="serif">叶</text></svg>`;
}

// --- Yokai Guest Spawning & Smooth AI ---
function getBridgeY(z) {
  if (z >= -9.6) return 0;
  const t = Math.max(0, Math.min(1, (-9.6 - z) / 11.4));
  return Math.sin(t * Math.PI) * 0.78;
}

function spawnGuest(forcedKind = null) {
  if (guests.length >= 4) return null;
  const pool = ['kappa', 'tanuki', 'lantern'];
  const kind = forcedKind || (state.spawnCount > 0 && state.spawnCount % 4 === 3 ? 'inari' : pool[Math.floor(Math.random() * pool.length)]);
  const def = YOKAI_DEFS[kind];
  const vis = buildCartoonYokai(kind, textures);
  vis.root.position.set((Math.random() - 0.5) * 1.2, getBridgeY(-20.2), -20.2);
  scene.add(vis.root);

  const g = {
    id: `cg_${Date.now()}_${Math.random()}`,
    kind,
    def,
    ...vis,
    state: 'entering',
    targetTub: null,
    wantedHerb: def.herbs[Math.floor(Math.random() * def.herbs.length)],
    wantedSnack: def.snacks[Math.floor(Math.random() * def.snacks.length)],
    herbSatisfied: false,
    snackRequested: false,
    snackSatisfied: false,
    soakTimer: 0,
    soakDuration: def.vip ? 24 : 20,
    tipBonus: 0,
    patience: 1,
    fakeCoinActive: false,
    checkoutTimer: 22,
    walkPhase: Math.random() * 6.28,
    speed: def.vip ? 2.2 : 1.95,
  };
  interactables.push({ mesh: vis.hitProxy, type: 'guest', id: g.id, data: g });
  guests.push(g);
  state.spawnCount++;
  if (def.vip && state.phase === 'playing') {
    sound.gong();
    showBanner('✨ 九尾稻荷狐神踏过樱花红桥来泡汤啦！', 3.6);
  }
  return g;
}

function moveObj(obj, target, speed, dt) {
  const dx = target.x - obj.position.x;
  const dz = target.z - obj.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.16) return true;
  const step = Math.min(dist, speed * dt);
  obj.position.x += (dx / dist) * step;
  obj.position.z += (dz / dist) * step;
  obj.position.y = getBridgeY(obj.position.z);
  const yaw = Math.atan2(dx, dz);
  let d = yaw - obj.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  obj.rotation.y += d * Math.min(1, dt * 8);
  return false;
}

function removeGuest(g) {
  scene.remove(g.root);
  const i = guests.indexOf(g);
  if (i >= 0) guests.splice(i, 1);
  const ii = interactables.findIndex((it) => it.data === g);
  if (ii >= 0) interactables.splice(ii, 1);
}

function completeCheckout(g, mode = 'accept') {
  if (g.state !== 'checkout') return;
  const isExpose = mode === 'expose';
  let pay = g.def.pay + g.tipBonus;
  if (g.fakeCoinActive) {
    g.fakeCoinActive = false;
    if (isExpose) {
      pay += 18;
      state.coins += pay;
      state.combo++;
      sound.catchFake();
      spawnLeaves(g.root.position.x, g.root.position.y, g.root.position.z, 10);
      spawnGoldCoins(g.root.position.x, g.root.position.y, g.root.position.z, 10);
      showBanner(`💥 一眼识破狸猫的树叶假钱！乖乖赔了 +${pay} 妖币！`, 3.0);
    } else {
      state.combo = 1;
      sound.teaMiss();
      spawnLeaves(g.root.position.x, g.root.position.y, g.root.position.z, 12);
      showBanner('🍃 哎呀看走眼了！狸猫给的是树叶假钱，变回叶子飞走啦！', 3.0);
    }
  } else if (isExpose) {
    state.combo = 1;
    sound.teaMiss();
    const half = Math.round(pay * 0.5);
    state.coins += half;
    showBanner(`💢 冤枉好客人啦！「${g.def.name}」付的是真妖币，气呼呼只给了 +${half}！`, 2.8);
  } else {
    state.coins += pay;
    state.combo++;
    if (g.def.vip) {
      sound.bossPurify();
      spawnGoldCoins(g.root.position.x, g.root.position.y, g.root.position.z, 42, 3.6);
      showBanner(`🦊 九尾稻荷狐神心满意足，撒下满地金币雨 +${pay} 妖币！`, 4.0);
    } else {
      sound.coin(false);
      spawnGoldCoins(g.root.position.x, g.root.position.y, g.root.position.z, 7);
      showBanner(`🪙 招待「${g.def.name}」收款 +${pay} 妖币！`, 2.0);
    }
  }
  state.served++;
  elCoins.textContent = String(state.coins);
  elServed.textContent = String(state.served);
  elCombo.classList.toggle('hidden', state.combo < 2);
  elCombo.textContent = `🔥 连击 x${state.combo}`;
  g.state = 'exiting';
  g.setHappyEyes(true);
  updateCartoonBubble(g.bubble, { icon: '😊', label: '好舒坦！', progress: 1, border: '#63e688', barColor: '#63e688' });
}

// Spawn iconic opening cast right away so the start backdrop matches the preview art!
(function setupInitialCast() {
  const kappa = spawnGuest('kappa');
  if (kappa) {
    tubs[0].occupant = kappa;
    kappa.targetTub = tubs[0];
    kappa.state = 'soaking';
    kappa.wantedHerb = 'yuzu';
    kappa.herbSatisfied = true;
    kappa.wantedSnack = 'milk';
    kappa.snackRequested = true;
    kappa.soakTimer = 6;
    kappa.root.position.copy(tubs[0].soakPoint);
    kappa.root.rotation.y = 0.72;
    kappa.setHappyEyes(true);
    if (kappa.extras.headTowel) kappa.extras.headTowel.visible = true;
    kappa.bubble.visible = false;
  }
  const tanuki = spawnGuest('tanuki');
  if (tanuki) {
    tanuki.root.position.set(0.6, 0, -8.2);
    tanuki.bubble.visible = false;
  }
  const lantern = spawnGuest('lantern');
  if (lantern) {
    lantern.root.position.set(-0.9, getBridgeY(-12.8), -12.8);
    lantern.bubble.visible = false;
  }
  setHeldItem('yuzu', 'normal');
})();

function updateGuests(dt, elapsed) {
  let enterSlot = 0;
  let checkoutSlot = 0;
  for (let i = guests.length - 1; i >= 0; i--) {
    const g = guests[i];
    if (g.extras.tails) g.extras.tails.rotation.y = Math.sin(elapsed * 3.4 + g.walkPhase) * 0.24;

    if (g.state === 'entering') {
      const waitX = (enterSlot % 3 - 1) * 1.15;
      const waitZ = -4.7 + Math.floor(enterSlot / 3) * 0.9;
      enterSlot++;
      const arrived = moveObj(g.root, new THREE.Vector3(waitX, 0, waitZ), g.speed, dt);
      g.walkPhase += dt * 8.5;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.13;
      g.body.rotation.z = Math.sin(g.walkPhase) * 0.09;
      updateCartoonBubble(g.bubble, { icon: '♨️', label: g.def.name, progress: g.patience, border: '#ffbe4d', barColor: '#ffbe4d' });
      if (arrived) {
        const free = tubs.find((t) => !t.occupant && !t.dirty);
        if (free) {
          free.occupant = g;
          g.targetTub = free;
          g.state = 'toTub';
        } else {
          g.patience = Math.max(0, g.patience - dt * 0.045);
          updateCartoonBubble(g.bubble, { icon: '⏳', label: '等空木桶', progress: g.patience, border: '#ff8a42', barColor: '#ff8a42' });
          if (g.patience <= 0) g.state = 'exiting';
        }
      }
    } else if (g.state === 'toTub') {
      const arrived = moveObj(g.root, g.targetTub.entryPoint, g.speed, dt);
      g.walkPhase += dt * 8.5;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.13;
      if (arrived) {
        g.state = 'soaking';
        g.root.position.copy(g.targetTub.soakPoint);
        g.root.rotation.y = Math.atan2(player.pos.x - g.root.position.x, player.pos.z - g.root.position.z);
        g.body.position.set(0, 0, 0);
        g.body.rotation.z = 0;
        if (g.extras.headTowel) g.extras.headTowel.visible = true;
        if (g.targetTub.isCold || g.targetTub.herb === g.wantedHerb) {
          g.herbSatisfied = true;
          g.setHappyEyes(true);
          g.tipBonus += 4;
        }
        sound.splash();
        spawnBubbles(g.targetTub.x, 0.9, g.targetTub.z, 0xffffff, 10);
      }
    } else if (g.state === 'soaking') {
      g.body.position.y = Math.sin(elapsed * 2.5 + g.walkPhase) * 0.035;
      const coldRoom = !g.targetTub.isCold && state.boilerTemp < 35;
      if (coldRoom) {
        g.setHappyEyes(false);
        g.body.position.x = Math.sin(elapsed * 38) * 0.035;
        updateCartoonBubble(g.bubble, { icon: '🥶', label: '水凉快添煤!', progress: 0.3, border: '#66c2ff', barColor: '#66c2ff' });
      } else {
        g.body.position.x = 0;
        g.soakTimer += dt * (g.herbSatisfied ? 1.15 : 0.85);
        if (!g.herbSatisfied) {
          const icon = g.wantedHerb === 'yuzu' ? '🍋' : g.wantedHerb === 'mugwort' ? '🌿' : '🌸';
          updateCartoonBubble(g.bubble, { icon, label: `要${CARTOON_HERB_STYLES[g.wantedHerb].name}`, progress: 1 - g.soakTimer / g.soakDuration, border: '#ffd052', barColor: '#ffd052' });
        } else if (g.wantedSnack && !g.snackSatisfied && g.soakTimer > g.soakDuration * 0.3) {
          g.snackRequested = true;
          const ic = g.wantedSnack === 'milk' ? '🥛' : g.wantedSnack === 'dango' ? '🍡' : g.wantedSnack === 'matcha' ? '🍵' : '🧺';
          updateCartoonBubble(g.bubble, { icon: ic, label: `要${ITEM_LABELS[g.wantedSnack]}`, progress: 1 - (g.soakTimer - g.soakDuration * 0.3) / (g.soakDuration * 0.7), border: '#ff96c5', barColor: '#ff96c5' });
        } else {
          g.setHappyEyes(true);
          updateCartoonBubble(g.bubble, { icon: '♨️', label: '泡得好舒坦', progress: g.soakTimer / g.soakDuration, border: '#63e688', barColor: '#63e688' });
        }
      }
      if (g.soakTimer >= g.soakDuration) {
        const tub = g.targetTub;
        g.root.position.copy(tub.entryPoint);
        g.body.position.set(0, 0, 0);
        g.setHappyEyes(false);
        if (g.extras.headTowel) g.extras.headTowel.visible = false;
        tub.occupant = null;
        if (!tub.isCold || Math.random() < 0.65) {
          tub.dirty = true;
          tub.scrubProgress = 0;
          applyCartoonTubVisual(tub);
        }
        g.targetTub = null;
        g.state = 'toCheckout';
      }
    } else if (g.state === 'toCheckout') {
      const cx = 2.15 + (checkoutSlot % 3) * 0.95;
      checkoutSlot++;
      const arrived = moveObj(g.root, new THREE.Vector3(cx, 0, -6.25), g.speed, dt);
      g.walkPhase += dt * 8.5;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.13;
      updateCartoonBubble(g.bubble, { icon: '🪙', label: '去结账', progress: 1, border: '#ffd64d', barColor: '#ffd64d' });
      if (arrived) {
        g.state = 'checkout';
        g.body.position.y = 0;
        g.checkoutTimer = 22;
        if (g.def.fakeChance > 0 && Math.random() < g.def.fakeChance) g.fakeCoinActive = true;
      }
    } else if (g.state === 'checkout') {
      g.checkoutTimer -= dt;
      if (g.fakeCoinActive) g.body.rotation.y = Math.sin(elapsed * 8 + g.walkPhase) * 0.14;
      updateCartoonBubble(g.bubble, { icon: '🪙', label: '等结账', progress: Math.max(0, g.checkoutTimer / 22), border: '#ffd64d', barColor: '#ffd64d' });
      if (g.checkoutTimer <= 0) {
        g.state = 'exiting';
        sound.teaMiss();
        showBanner(`💢 「${g.def.name}」在收银台等急走啦！`, 2.2);
      }
    } else if (g.state === 'exiting') {
      const wp = g.root.position.z > -9.6 ? new THREE.Vector3(0, 0, -10.5) : new THREE.Vector3(0, 0, -21.5);
      const arrived = moveObj(g.root, wp, g.speed * 1.15, dt);
      g.walkPhase += dt * 9;
      g.body.position.y = Math.abs(Math.sin(g.walkPhase)) * 0.13;
      if (arrived && g.root.position.z < -20.5) removeGuest(g);
    }
  }
}

// --- Raycast, Interactions, Scrubbing & Pointer Lock ---
function hideInspect() {
  elInspectCard.classList.add('hidden');
  lastInspectedId = null;
}

function getCheckoutGuest(hit) {
  if (!hit || hit.type !== 'guest') return null;
  return hit.data?.state === 'checkout' ? hit.data : null;
}

function describeHit(hit) {
  if (!hit) return '';
  if (hit.type === 'pickup') return `✋ 左键/E ${hit.label}`;
  if (hit.type === 'brew') return `🍵 按住左键/E ${hit.label}（金色区松手出极品）`;
  if (hit.type === 'boiler') return `🔥 左键/E 往圆顶砖炉添煤升温（当前 ${Math.round(state.boilerTemp)}%）`;
  if (hit.type === 'tub' || hit.type === 'guest') {
    const tub = hit.type === 'tub' ? hit.data : hit.data.targetTub;
    const guest = hit.type === 'guest' ? hit.data : hit.data.occupant;
    if (tub && tub.dirty) return `🧽 左右晃动鼠标（或点击）刷净「${tub.name}」(${Math.round(tub.scrubProgress * 100)}%)`;
    if (tub && !tub.isCold && ['yuzu', 'mugwort', 'sakura'].includes(state.heldItem)) {
      return `💦 丢入「${ITEM_LABELS[state.heldItem]}」→ ${tub.name}`;
    }
    if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
      return `🎁 给「${guest.def.name}」递上「${ITEM_LABELS[state.heldItem]}」`;
    }
    if (tub) return `♨️ ${tub.name}（${CARTOON_HERB_STYLES[tub.herb].name}）`;
    if (guest) return `🏮 ${guest.def.name}`;
  }
  return '';
}

function updateRaycast() {
  raycaster.setFromCamera(centerNDC, camera);
  raycaster.far = 4.9;
  const hits = raycaster.intersectObjects(interactables.map((it) => it.mesh), false);
  currentTarget = hits.length > 0 ? interactables.find((it) => it.mesh === hits[0].object) || null : null;

  const cg = getCheckoutGuest(currentTarget);
  if (cg && !state.brewing.active) {
    elCrosshair.classList.add('active');
    if (lastHintText !== '__inspect__') {
      lastHintText = '__inspect__';
      elActionHint.classList.add('hidden');
    }
    elInspectCard.classList.remove('hidden');
    if (lastInspectedId !== cg.id) {
      lastInspectedId = cg.id;
      elInspectGuestName.textContent = `${cg.def.name} 递来妖币`;
      elInspectCoinVisual.innerHTML = buildCoinInspectSvg(cg.fakeCoinActive);
    }
    return;
  }

  hideInspect();
  const txt = describeHit(currentTarget);
  if (txt !== lastHintText) {
    lastHintText = txt;
    if (txt) {
      elCrosshair.classList.add('active');
      elActionHint.textContent = txt;
      elActionHint.classList.remove('hidden');
    } else {
      elCrosshair.classList.remove('active');
      elActionHint.classList.add('hidden');
    }
  }
}

function applyScrub(power = 0.28) {
  const tub = currentTarget?.type === 'tub' ? currentTarget.data : currentTarget?.data?.targetTub;
  if (!tub || !tub.dirty) return false;
  fpHand.triggerSwing(true);
  sound.scrub();
  tub.scrubProgress += power;
  spawnBubbles(tub.x, 0.92, tub.z, 0xffffff, 6);
  if (tub.scrubProgress >= 1) {
    tub.dirty = false;
    tub.scrubProgress = 0;
    applyCartoonTubVisual(tub);
    spawnBubbles(tub.x, 0.98, tub.z, 0x9ef7ff, 14);
    sound.cleanSparkle();
    showBanner(`✨ 「${tub.name}」刷得锃亮清澈啦！`, 1.8);
  }
  return true;
}

function interactStart() {
  if (state.phase !== 'playing' || !currentTarget) return;
  sound.ensureContext();
  const t = currentTarget;
  if (t.type === 'pickup') {
    setHeldItem(t.data.itemId, 'normal');
    fpHand.triggerSwing(false);
    sound.pickup();
    return;
  }
  if (t.type === 'brew') {
    state.brewing = { active: true, itemId: t.data.itemId, value: 0, dir: 1 };
    elBrewCursor.style.left = '0%';
    elBrewMeter.classList.remove('hidden');
    sound.pickup();
    return;
  }
  if (t.type === 'boiler') {
    state.boilerTemp = Math.min(100, state.boilerTemp + 34);
    fpHand.triggerSwing(false);
    spawnBubbles(4.4, 0.9, -2.2, 0xff8c24, 10);
    sound.coalFire();
    return;
  }
  const tub = t.type === 'tub' ? t.data : t.data?.targetTub;
  const guest = t.type === 'guest' ? t.data : t.data?.occupant;
  if (guest && guest.state === 'checkout') {
    fpHand.triggerSwing(false);
    completeCheckout(guest, 'accept');
    hideInspect();
    return;
  }
  if (tub && tub.dirty) {
    applyScrub(0.35);
    return;
  }
  if (tub && !tub.isCold && ['yuzu', 'mugwort', 'sakura'].includes(state.heldItem)) {
    tub.herb = state.heldItem;
    applyCartoonTubVisual(tub);
    spawnBubbles(tub.x, 0.95, tub.z, CARTOON_HERB_STYLES[tub.herb].color, 12);
    fpHand.triggerSwing(false);
    sound.splash();
    if (guest && guest.state === 'soaking' && !guest.herbSatisfied && guest.wantedHerb === state.heldItem) {
      guest.herbSatisfied = true;
      guest.setHappyEyes(true);
      guest.tipBonus += 8;
      showBanner(`✨ 「${guest.def.name}」眯着眼睛超享受这池${CARTOON_HERB_STYLES[tub.herb].name}！小费 +8`, 2.4);
    }
    setHeldItem(null);
    return;
  }
  if (guest && guest.state === 'soaking' && guest.snackRequested && !guest.snackSatisfied && state.heldItem === guest.wantedSnack) {
    guest.snackSatisfied = true;
    const bonus = state.heldQuality === 'perfect' ? 14 : 8;
    guest.tipBonus += bonus;
    fpHand.triggerSwing(false);
    spawnBubbles(guest.root.position.x, 1.35, guest.root.position.z, 0xffe066, 10);
    sound.coin(state.heldQuality === 'perfect');
    showBanner(`🎁 给「${guest.def.name}」递上「${ITEM_LABELS[state.heldItem]}」小费 +${bonus}！`, 2.2);
    setHeldItem(null);
  }
}

function finishBrew() {
  if (!state.brewing.active) return;
  const { itemId, value } = state.brewing;
  state.brewing.active = false;
  elBrewMeter.classList.add('hidden');
  const perfect = value >= 0.64 && value <= 0.84;
  setHeldItem(itemId, perfect ? 'perfect' : 'normal');
  fpHand.triggerSwing(false);
  if (perfect) {
    sound.teaPerfect(state.combo);
    showBanner('✨ 完美火候！现沏出「极品·热抹茶」！', 2.2);
  } else {
    sound.pickup();
    showBanner('🍵 沏好了「热抹茶」（停在金色区出极品哦）', 1.8);
  }
}

// --- Input & Pointer Lock ---
const keys = new Set();
let pointerLockUnavailable = typeof canvas.requestPointerLock !== 'function';
let scrubWiggle = 0;
let lastSign = 0;

function isLocked() {
  return document.pointerLockElement === canvas;
}
function syncLockUI() {
  if (state.phase === 'playing') {
    if (isLocked() || pointerLockUnavailable) {
      canvas.classList.add('cursor-hidden');
      elPointerHint.classList.add('hidden');
      elVolPop.classList.add('hidden');
    } else {
      canvas.classList.remove('cursor-hidden');
      elPointerHint.classList.remove('hidden');
    }
  } else {
    canvas.classList.remove('cursor-hidden');
    elPointerHint.classList.add('hidden');
  }
}
function reqLock() {
  if (state.phase !== 'playing' || isLocked() || pointerLockUnavailable) { syncLockUI(); return; }
  try {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => syncLockUI());
  } catch {
    pointerLockUnavailable = true;
    syncLockUI();
  }
}
document.addEventListener('pointerlockchange', syncLockUI);
document.addEventListener('pointerlockerror', () => { pointerLockUnavailable = true; syncLockUI(); });

function unstuck() {
  player.pos.set(0.85, 1.58, 4.55);
  player.yaw = 0.32;
  player.pitch = -0.09;
  sound.pickup();
  showBanner('🆘 已回到汤屋大厅中央！', 1.8);
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (state.phase !== 'playing') return;
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    e.preventDefault();
    if (document.pointerLockElement) document.exitPointerLock();
    return;
  }
  if (e.code === 'KeyE' || e.code === 'Space') interactStart();
  if (e.code === 'KeyR') {
    const cg = getCheckoutGuest(currentTarget);
    if (cg) { fpHand.triggerSwing(false); completeCheckout(cg, 'expose'); hideInspect(); }
  }
  if (e.code === 'KeyQ') setHeldItem(null);
  if (e.code === 'KeyU') unstuck();
  if (e.code === 'KeyM') { sound.setMuted(!sound.muted); syncVolUI(); }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (state.brewing.active && (e.code === 'KeyE' || e.code === 'Space')) finishBrew();
});
canvas.addEventListener('mousedown', (e) => {
  if (state.phase !== 'playing') return;
  sound.ensureContext();
  elVolPop.classList.add('hidden');
  if (!isLocked() && !pointerLockUnavailable) { reqLock(); return; }
  if (e.button === 0) interactStart();
  else if (e.button === 2) {
    const cg = getCheckoutGuest(currentTarget);
    if (cg) { fpHand.triggerSwing(false); completeCheckout(cg, 'expose'); hideInspect(); }
    else setHeldItem(null);
  }
});
window.addEventListener('mouseup', (e) => { if (e.button === 0 && state.brewing.active) finishBrew(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mousemove', (e) => {
  if (state.phase !== 'playing' || !isLocked()) return;
  const dx = e.movementX || 0;
  const dy = e.movementY || 0;
  if (Math.abs(dx) > 220 || Math.abs(dy) > 220) return;
  const tub = currentTarget?.type === 'tub' ? currentTarget.data : currentTarget?.data?.targetTub;
  if (tub && tub.dirty && Math.abs(dx) >= 5) {
    const s = Math.sign(dx);
    scrubWiggle += lastSign !== 0 && s !== lastSign ? Math.abs(dx) * 1.4 : Math.abs(dx) * 0.55;
    lastSign = s;
    if (scrubWiggle >= 44) { scrubWiggle = 0; applyScrub(0.24); }
  }
  player.yaw -= dx * 0.003;
  player.pitch = Math.max(-0.98, Math.min(0.82, player.pitch - dy * 0.0024));
});

function isBlocked(nx, nz) {
  for (const c of colliders) {
    if (nx + player.radius > c.minX && nx - player.radius < c.maxX && nz + player.radius > c.minZ && nz - player.radius < c.maxZ) return true;
  }
  return false;
}

function updatePlayer(dt) {
  let fwd = 0, right = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;
  const mag = Math.hypot(fwd, right);
  const moving = mag > 0.05;
  const sprinting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && moving && state.stamina > 6;
  const spd = sprinting ? 5.6 : 3.8;
  state.stamina = sprinting ? Math.max(0, state.stamina - dt * 26) : Math.min(100, state.stamina + dt * 22);
  elStaminaFill.style.width = `${Math.round(state.stamina)}%`;

  if (moving) {
    const nf = fwd / mag, nr = right / mag;
    const sY = Math.sin(player.yaw), cY = Math.cos(player.yaw);
    const dx = (-sY * nf + cY * nr) * spd * dt;
    const dz = (-cY * nf - sY * nr) * spd * dt;
    if (!isBlocked(player.pos.x + dx, player.pos.z)) player.pos.x += dx;
    if (!isBlocked(player.pos.x, player.pos.z + dz)) player.pos.z += dz;
    player.pos.y = 1.58 + getBridgeY(player.pos.z);
    player.stepAccum += spd * dt;
    if (player.stepAccum > 1.45) { player.stepAccum = 0; sound.footstep(sprinting); }
  }
  camera.position.copy(player.pos);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  fpHand.update(dt, moving ? 1 : 0, sprinting);
}

// --- Volume, Fullscreen & Audio Cleanup ---
const volMaster = document.getElementById('vol-master');
const volBgm = document.getElementById('vol-bgm');
const volSfx = document.getElementById('vol-sfx');
function syncVolUI() {
  const v = sound.getVolumes();
  const m = Math.round(v.master * 100), b = Math.round(v.bgm * 100), s = Math.round(v.sfx * 100);
  volMaster.value = m; document.getElementById('vol-master-val').textContent = `${m}%`;
  volBgm.value = b; document.getElementById('vol-bgm-val').textContent = `${b}%`;
  volSfx.value = s; document.getElementById('vol-sfx-val').textContent = `${s}%`;
  elVolBtn.textContent = v.muted || m === 0 ? '🔇 静音' : `🔊 ${m}%`;
}
syncVolUI();
elVolBtn.addEventListener('click', (e) => { e.stopPropagation(); sound.ensureContext(); syncVolUI(); elVolPop.classList.toggle('hidden'); });
document.addEventListener('click', (e) => { if (!elVolPop.classList.contains('hidden') && !e.target.closest('.volume-anchor')) elVolPop.classList.add('hidden'); });
volMaster.addEventListener('input', () => { sound.ensureContext(); sound.setMasterVolume(Number(volMaster.value) / 100); syncVolUI(); });
volBgm.addEventListener('input', () => { sound.ensureContext(); sound.setBgmVolume(Number(volBgm.value) / 100); syncVolUI(); });
volSfx.addEventListener('input', () => { sound.ensureContext(); sound.setSfxVolume(Number(volSfx.value) / 100); syncVolUI(); });
document.getElementById('btn-mute').addEventListener('click', () => { sound.setMuted(!sound.muted); syncVolUI(); });

async function toggleFull() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    else await document.exitFullscreen();
  } catch { /* ignore */ }
  setTimeout(resizeViewport, 60);
}
document.getElementById('btn-fullscreen').addEventListener('click', toggleFull);
document.getElementById('btn-start-fullscreen').addEventListener('click', toggleFull);
document.getElementById('btn-unstuck').addEventListener('click', () => { unstuck(); reqLock(); });

document.getElementById('btn-start').addEventListener('click', () => {
  state.phase = 'playing';
  elStartOverlay.classList.add('hidden');
  elTopHud.classList.remove('hidden');
  elCrosshairWrap.classList.remove('hidden');
  elBottomStatus.classList.remove('hidden');
  elPcTips.classList.remove('hidden');
  for (const g of guests) g.bubble.visible = true;
  sound.ensureContext();
  sound.bellStart();
  sound.startAmbientChimes();
  reqLock();
  showBanner('🎨 欢迎来到 3D 卡通建模版一楼！逛逛圆木浴桶、圆顶砖炉与樱花红桥吧～', 4.0);
});

window.addEventListener('pagehide', () => sound.shutdown());
window.addEventListener('beforeunload', () => sound.shutdown());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound.suspendForBackground();
  else { lastTime = performance.now(); sound.resumeFromBackground(); }
});

// --- Main Loop ---
let lastTime = performance.now();
let lastTempPct = -1;
const _purseTmp = new THREE.Vector3();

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

  // Smooth atmosphere animations
  neko.pawPivot.rotation.x = 0.25 + Math.sin(elapsed * 4.5) * 0.45;
  boilerLight.intensity = 7.8 + Math.sin(elapsed * 10) * 0.8;
  for (const f of boiler.flames) {
    f.mesh.scale.y = 0.8 + Math.sin(elapsed * 11 + f.phase) * 0.25;
    f.mesh.position.y = f.baseY + Math.sin(elapsed * 9 + f.phase) * 0.04;
  }
  for (const l of animated.lanterns) {
    l.group.rotation.z = Math.sin(elapsed * 1.2 + l.phase) * 0.025;
  }
  for (const t of tubs) {
    t.waterMesh.position.y = 0.74 + Math.sin(elapsed * 2.3 + t.z) * 0.014;
    t.candleFlame.scale.y = 0.85 + Math.sin(elapsed * 14 + t.z) * 0.22;
    t.stream.scale.x = 0.92 + Math.sin(elapsed * 16 + t.z) * 0.1;
    for (const fg of t.floaters) {
      if (!fg.visible) continue;
      fg.position.y = 0.77 + Math.sin(elapsed * 2.5 + fg.userData.phase) * 0.022;
      fg.rotation.y += dt * 0.35;
    }
    for (const s of t.steamPuffs) {
      s.mesh.position.y += dt * s.speed;
      if (s.mesh.position.y > s.maxY) s.mesh.position.y = s.baseY;
      const norm = (s.mesh.position.y - s.baseY) / (s.maxY - s.baseY);
      s.mesh.scale.setScalar(Math.max(0.15, 1.0 - norm * 0.55));
    }
  }
  for (const p of animated.petals) {
    p.mesh.position.y -= dt * p.speedY;
    p.mesh.position.x += Math.sin(elapsed * 1.4 + p.phase) * dt * p.driftX;
    p.mesh.rotation.z += dt * 1.5;
    if (p.mesh.position.y < -0.4) p.mesh.position.y = 5.4;
  }
  for (let i = animated.bubbles.length - 1; i >= 0; i--) {
    const b = animated.bubbles[i];
    b.life -= dt;
    b.mesh.position.x += b.vx * dt;
    b.mesh.position.y += b.vy * dt;
    b.mesh.position.z += b.vz * dt;
    b.mesh.scale.multiplyScalar(0.97);
    if (b.life <= 0) { scene.remove(b.mesh); animated.bubbles.splice(i, 1); }
  }
  for (let i = animated.leaves.length - 1; i >= 0; i--) {
    const lp = animated.leaves[i];
    lp.life -= dt;
    lp.vy -= 1.6 * dt;
    lp.mesh.position.x += lp.vx * dt;
    lp.mesh.position.y = Math.max(0.05, lp.mesh.position.y + lp.vy * dt);
    lp.mesh.position.z += lp.vz * dt;
    lp.mesh.rotation.x += dt * 3.5;
    if (lp.life <= 0) { scene.remove(lp.mesh); animated.leaves.splice(i, 1); }
  }
  for (let i = animated.coins.length - 1; i >= 0; i--) {
    const gc = animated.coins[i];
    gc.age += dt;
    if (gc.age < gc.collectAt) {
      gc.vy -= 12.5 * dt;
      gc.mesh.position.x += gc.vx * dt;
      gc.mesh.position.y += gc.vy * dt;
      gc.mesh.position.z += gc.vz * dt;
      if (gc.mesh.position.y <= 0.05) {
        gc.mesh.position.y = 0.05;
        gc.vy = Math.abs(gc.vy) > 0.7 ? -gc.vy * 0.45 : 0;
        gc.vx *= 0.76;
        gc.vz *= 0.76;
      } else {
        gc.mesh.rotation.x += dt * 9;
        gc.mesh.rotation.y += dt * 7;
      }
    } else {
      _purseTmp.set(player.pos.x, player.pos.y - 0.35, player.pos.z);
      gc.mesh.position.lerp(_purseTmp, Math.min(1, dt * 8));
      if (gc.mesh.position.distanceTo(_purseTmp) < 0.6 || gc.age > gc.collectAt + 1.5) {
        scene.remove(gc.mesh);
        animated.coins.splice(i, 1);
      }
    }
  }

  if (state.phase === 'title') {
    camera.position.set(0.6, 1.65, 4.35);
    camera.lookAt(-0.45, 1.15, -2.0);
    fpHand.update(dt, 0, false);
  } else {
    updatePlayer(dt);
    updateRaycast();
    if (state.brewing.active) {
      state.brewing.value += dt * 0.85 * state.brewing.dir;
      if (state.brewing.value >= 1) { state.brewing.value = 1; state.brewing.dir = -1; }
      else if (state.brewing.value <= 0) { state.brewing.value = 0; state.brewing.dir = 1; }
      elBrewCursor.style.left = `${Math.round(state.brewing.value * 97)}%`;
    }
    state.boilerTemp = Math.max(15, state.boilerTemp - dt * 1.15);
    const tp = Math.round(state.boilerTemp);
    if (tp !== lastTempPct) {
      lastTempPct = tp;
      elBoilerBar.style.width = `${tp}%`;
      elBoilerText.textContent = `${tp}%`;
      elBoilerPill.classList.toggle('danger', tp < 35);
      elVignette.className = tp < 35 ? 'cold' : '';
    }
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnGuest();
      state.spawnTimer = 8.5;
    }
    updateGuests(dt, elapsed);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

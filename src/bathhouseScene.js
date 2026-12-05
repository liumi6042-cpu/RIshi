import * as THREE from 'three';
import { buildSharedTextures, createBox, createContactShadow, createPixelTexture, getVoxelMaterial } from './voxelBuilder.js';
import { VoxelGrid } from './voxelEngine.js';
import {
  buildAnimatedManekiNeko,
  buildBambooCluster,
  buildDetailedApothecaryCabinet,
  buildDetailedBalcony,
  buildDetailedBridge,
  buildDetailedCounter,
  buildDetailedHinokiTub,
  buildDetailedMatchaAndLantern,
  buildDetailedOpenColonnade,
  buildDetailedShojiWall,
  buildDetailedVermilionPillar,
  buildEntranceArchBeam,
  buildFineSakuraTree,
  buildGhostFireTemplates,
  buildMossyBoulder,
  buildNightPineTree,
  buildReceptionDeskProps,
  buildRiversideReeds,
  buildSecondFloorScenicWindow,
  buildSouvenirDisplayShelf,
  buildStoneGardenLantern,
  createColoredGlowHalo,
  createSoftGlowHalo,
} from './voxelArchitecture.js';
import {
  buildIzakayaDiningTable,
  buildServedDishMesh,
  getDecorDef,
} from './decorCatalog.js';

export const HERB_STYLES = {
  clear: { name: '清水', color: 0x5cc4c9, emissive: 0x2c8a96, emissiveIntensity: 0.72, floatKind: null },
  yuzu: { name: '柚子汤', color: 0xffc024, emissive: 0xff8d00, emissiveIntensity: 1.15, floatKind: 'yuzu' },
  mugwort: { name: '艾草汤', color: 0x56bd59, emissive: 0x2b8f3a, emissiveIntensity: 0.9, floatKind: 'mugwort' },
  sakura: { name: '樱花汤', color: 0xff9ec2, emissive: 0xe0588d, emissiveIntensity: 1.0, floatKind: 'sakura' },
  elixir: { name: '秘制神明汤', color: 0xc278ff, emissive: 0x9b4dff, emissiveIntensity: 1.25, floatKind: 'elixir' },
  cold: { name: '清凉冷泉', color: 0x54d9c8, emissive: 0x289e9c, emissiveIntensity: 0.88, floatKind: 'ice' },
  dirty: { name: '浑浊脏水', color: 0x4a3f28, emissive: 0x1b150c, emissiveIntensity: 0.18, floatKind: 'mud' },
  muddyBoss: { name: '河神黑泥池', color: 0x262014, emissive: 0x141008, emissiveIntensity: 0.12, floatKind: 'mud' },
};

function buildVoxelLantern(scale = 1.0, cordTop = 26) {
  const g = new VoxelGrid();
  const darkWood = 0x3b1e0e;
  const trim = 0x6e391b;
  const gold = 0xde9e32;
  const paper = 0xffdd8f;
  const paperHot = 0xfff3c4;
  const rib = 0xdba04c;
  const motif = 0xcc3c1c;

  // Rounded ribbed micro-voxel chochin lantern (2x finer!)
  g.cylinder(0, 0, 1, 0, 5.2, 5.2, darkWood);
  g.cylinder(0, 2, 3, 0, 6.4, 6.4, trim);
  g.cylinder(0, 19, 20, 0, 6.4, 6.4, trim);
  g.cylinder(0, 21, 22, 0, 5.2, 5.2, darkWood);
  g.cylinder(0, 20, 20, 0, 6.8, 6.8, gold);
  g.ellipsoid(0, 11, 0, 8.2, 8.8, 8.2, paper, true);
  g.ellipsoid(0, 11, 0, 6.4, 6.8, 6.4, paperHot, true);
  // Subtle horizontal bamboo paper ribs & crisp red diamond crest on 4 sides!
  for (const ry of [6, 11, 16]) {
    for (let x = -8; x <= 8; x++) {
      for (let z = -8; z <= 8; z++) {
        if (g.has(x, ry, z) && x * x + z * z >= 46) g.set(x, ry, z, rib, false);
      }
    }
  }
  const crest = [
    [0, 7], [-1, 8], [1, 8], [-2, 9], [2, 9], [-3, 10], [3, 10],
    [-3, 11], [3, 11], [-2, 12], [2, 12], [-1, 13], [1, 13], [0, 14],
    [0, 10], [0, 11],
  ];
  for (const [u, y] of crest) {
    g.set(u, y, 8, motif, false);
    g.set(u, y, -8, motif, false);
    g.set(8, y, u, motif, false);
    g.set(-8, y, u, motif, false);
  }
  if (cordTop >= 12) g.box(0, 23, 0, 1, cordTop * 2 + 3, 1, darkWood);
  return g.compile({ voxelSize: 0.036 * scale, emissiveBoost: 1.42, castShadow: false, receiveShadow: false });
}

function buildVoxelBoilerFurnace() {
  const g = new VoxelGrid();
  const s1 = 0xa89688, s2 = 0x8f7e71, s3 = 0xbaaa9c, s4 = 0x9c8b7e, darkBrick = 0x4f4139;
  const mortar = 0x695a50;
  const iron = 0x3b3430, brass = 0xd99e32;
  const woodLog = 0x542612;
  const fireBright = 0xffdf52, fireOrange = 0xff6e1a, fireRed = 0xd9320a;

  // Authentic coursed stone-brick texture picker (2.7x finer micro-voxels!)
  const pickBrick = (x, y, z) => {
    if (y % 4 === 0) return mortar;
    const row = Math.floor(y / 4);
    const seamShift = (row % 2) * 3;
    if ((Math.abs(x + z) + seamShift) % 6 === 0) return mortar;
    const h = Math.abs(x * 7 + row * 19 + z * 11) % 4;
    return h === 0 ? s3 : h === 1 ? s1 : h === 2 ? s2 : s4;
  };

  // Stepped rounded stone hearth apron base (y = 0..4)
  g.roundBox(-18, 0, -20, 18, 2, 20, s2);
  g.roundBox(-16, 3, -18, 16, 4, 18, s3);

  // Main domed stone-brick furnace body with arched keystone fire mouth (y = 5..38)!
  for (let y = 5; y <= 38; y++) {
    const t = Math.max(0, (y - 22) / 16);
    const rx = Math.round(15 - t * 4.5);
    const rz = Math.round(16 - t * 4.5);
    for (let x = -rx; x <= 16; x++) {
      for (let z = -rz; z <= rz; z++) {
        // Taper rounded back/front edges gently
        if (x < -rx + 2 && Math.abs(z) > rz - 2) continue;
        // Arched hearth fire chamber opening facing -X!
        const archR = 9.5;
        const dy = Math.max(0, y - 14);
        const inArchZ = z * z + dy * dy <= archR * archR;
        const inArchX = x <= 2;
        if (inArchX && y >= 5 && y <= 24 && inArchZ) {
          if (x === 2) g.set(x, y, z, darkBrick);
          continue;
        }
        // Subtle protruding dark stone keystone arch ring around mouth!
        const ringDist = Math.hypot(z, dy);
        if (x <= -rx + 2 && y >= 5 && y <= 26 && ringDist > archR && ringDist <= archR + 2.1) {
          g.set(x, y, z, darkBrick);
          continue;
        }
        g.set(x, y, z, pickBrick(x, y, z));
      }
    }
  }

  // Carved stone cornice rim + wooden boiler lid + banded dark iron flue cleanly reaching 2F underside (y = 60 -> 3.48m)!
  g.roundBox(-12, 39, -13, 15, 41, 13, darkBrick);
  g.cylinder(2, 42, 44, 0, 10.5, 10.5, 0x8f5228);
  g.cylinder(4, 45, 60, 0, 5.2, 5.2, iron);
  g.cylinder(4, 48, 49, 0, 5.7, 5.7, brass);
  g.cylinder(4, 56, 57, 0, 5.7, 5.7, brass);

  // Stacked glowing firewood logs & multi-layered voxel flames inside arched hearth!
  g.box(-10, 5, -6, -4, 7, 6, woodLog);
  g.box(-9, 6, -5, -2, 8, 5, woodLog);
  for (let x = -9; x <= 0; x++) {
    for (let z = -6; z <= 6; z++) {
      if (x * x * 0.25 + z * z <= 32) {
        g.set(x, 6, z, fireRed, true);
        if (Math.abs(z) <= 4) g.set(x, 8, z, fireOrange, true);
      }
    }
  }
  g.cone(-4, 8, 17, 0, 4.5, 1.0, fireOrange, true);
  g.cone(-5, 9, 15, -3, 2.8, 0.8, fireRed, true);
  g.cone(-5, 9, 15, 3, 2.8, 0.8, fireRed, true);
  g.cone(-4, 9, 19, 0, 2.6, 0.5, fireBright, true);

  return g.compile({ voxelSize: 0.058, roughness: 0.84, jitter: 0.032, emissiveBoost: 1.85 });
}

function buildVoxelPagoda() {
  const g = new VoxelGrid();
  const roof = 0x2b263d, roofEdge = 0x453b59, wood = 0x7a2b1c, glow = 0xffcf6e;
  for (let tier = 0; tier < 3; tier++) {
    const baseY = tier * 17;
    const halfW = 13 - tier * 2;
    g.box(-halfW + 3, baseY + 1, -halfW + 3, halfW - 3, baseY + 11, halfW - 3, glow, true);
    for (const sx of [-halfW + 3, halfW - 3]) {
      for (const sz of [-halfW + 3, halfW - 3]) g.box(sx, baseY + 1, sz, sx, baseY + 11, sz, wood);
    }
    const rw = halfW + 4;
    g.box(-rw, baseY + 12, -rw, rw, baseY + 13, rw, roof);
    g.box(-rw + 2, baseY + 14, -rw + 2, rw - 2, baseY + 15, rw - 2, roofEdge);
    g.box(-rw + 4, baseY + 16, -rw + 4, rw - 4, baseY + 16, rw - 4, roof);
    for (const cx of [-rw - 2, rw + 2]) {
      for (const cz of [-rw - 2, rw + 2]) {
        g.box(cx - 1, baseY + 14, cz - 1, cx + 1, baseY + 15, cz + 1, roofEdge);
        g.set(cx, baseY + 16, cz, 0xffcc52, true);
      }
    }
  }
  g.cylinder(0, 51, 66, 0, 1.2, 1.2, 0xffcc52, true);
  return g.compile({ voxelSize: 0.18, emissiveBoost: 1.4, castShadow: false, receiveShadow: false });
}

function buildSpiritTownhouse(floors = 2, halfW = 8, roofHex = 0x26243d) {
  const g = new VoxelGrid();
  const wallDark = 0x3b2214;
  const wallWarm = 0x5c331c;
  const verm = 0xb82c1c;
  const roofEdge = 0x453d61;
  const glowA = 0xffcf6b;
  const glowB = 0xffe49e;
  const gold = 0xf2bf38;
  const halfD = 6;

  // Stone foundation plinth
  g.box(-halfW - 1, 0, -halfD - 1, halfW + 1, 3, halfD + 1, 0x3a3742);
  for (let f = 0; f < floors; f++) {
    const y0 = 4 + f * 12;
    const w = Math.max(5, halfW - f);
    const d = Math.max(4, halfD - Math.floor(f * 0.5));
    g.box(-w, y0, -d, w, y0 + 9, d, f % 2 === 0 ? wallWarm : wallDark);
    // Corner pillars + red balcony trim on upper floors
    for (const sx of [-w, w]) {
      for (const sz of [-d, d]) g.box(sx, y0, sz, sx, y0 + 9, sz, verm);
    }
    if (f > 0) g.box(-w - 1, y0, -d - 1, w + 1, y0 + 1, d + 1, verm);
    // Warm illuminated shoji windows on all 4 facades!
    for (let wx = -w + 2; wx <= w - 2; wx += 4) {
      g.box(wx, y0 + 2, d, wx + 2, y0 + 7, d, (wx + f) % 2 === 0 ? glowA : glowB, true);
      g.box(wx, y0 + 2, -d, wx + 2, y0 + 7, -d, (wx + f) % 2 === 0 ? glowB : glowA, true);
    }
    for (let wz = -d + 2; wz <= d - 2; wz += 4) {
      g.box(w, y0 + 2, wz, w, y0 + 7, wz + 2, glowA, true);
      g.box(-w, y0 + 2, wz, -w, y0 + 7, wz + 2, glowB, true);
    }
    // Upturned tiled eaves roof
    const rw = w + 3;
    const rd = d + 3;
    g.box(-rw, y0 + 10, -rd, rw, y0 + 10, rd, roofHex);
    g.box(-rw + 1, y0 + 11, -rd + 1, rw - 1, y0 + 11, rd - 1, roofEdge);
    if (f === floors - 1) {
      g.box(-rw + 3, y0 + 12, -rd + 2, rw - 3, y0 + 13, rd - 2, roofHex);
      g.box(-rw + 4, y0 + 14, -1, rw - 4, y0 + 14, 1, gold, true);
    }
  }
  return g.compile({ voxelSize: 0.16, emissiveBoost: 1.55, castShadow: false, receiveShadow: false });
}

function buildSacredTorii() {
  const g = new VoxelGrid();
  const red = 0xd12e1d;
  const dark = 0x261a18;
  const gold = 0xf2c144;
  // Twin pillars + stone shoes
  g.box(-9, 0, -1, -7, 3, 1, dark);
  g.box(7, 0, -1, 9, 3, 1, dark);
  g.box(-9, 4, -1, -7, 22, 1, red);
  g.box(7, 4, -1, 9, 22, 1, red);
  // Lower tie beam (Nuki) & upper curved lintel (Kasagi)
  g.box(-12, 17, -1, 12, 18, 1, red);
  g.box(-14, 21, -2, 14, 22, 2, red);
  g.box(-15, 23, -2, 15, 23, 2, dark);
  g.box(-16, 24, -2, -13, 24, 2, dark);
  g.box(13, 24, -2, 16, 24, 2, dark);
  // Central gold shrine plaque + twin mystical cyan ghost-fires hovering beneath beam!
  g.box(-2, 18, -1, 2, 21, 1, dark);
  g.box(-1, 19, -1, 1, 20, 1, gold, true);
  g.box(-6, 13, -1, -5, 15, 1, 0x3cecff, true);
  g.set(-5, 14, 0, 0xebffff, true);
  g.set(-6, 16, 0, 0x1e78ff, true);
  g.box(5, 13, -1, 6, 15, 1, 0x45ffaa, true);
  g.set(5, 14, 0, 0xeffff6, true);
  g.set(6, 16, 0, 0x16a86a, true);
  return g.compile({ voxelSize: 0.14, emissiveBoost: 1.75, castShadow: false, receiveShadow: false });
}

function buildVoxelYuzuFloater() {
  const g = new VoxelGrid();
  g.ellipsoid(0, 4, 0, 4.4, 3.6, 4.4, 0xffbe0b, true);
  g.ellipsoid(0, 6, 0, 2.6, 1.5, 2.6, 0xffe066, true);
  g.box(1, 8, -1, 4, 8, 1, 0x45a832);
  g.box(3, 9, 0, 5, 9, 1, 0x5cd442);
  g.set(0, 8, 0, 0x3b6e22);
  return g.compile({ voxelSize: 0.036, emissiveBoost: 1.18, castShadow: false });
}

const _steamPuffGeo = new THREE.BoxGeometry(0.32, 0.30, 0.32);
const _steamPuffMat = new THREE.MeshBasicMaterial({
  color: 0xffebd0,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
});

function buildVoxelSteamPuff() {
  return new THREE.Mesh(_steamPuffGeo, _steamPuffMat);
}

function buildVoxelTokenOnTray(iconColor, accentColor) {
  const g = new VoxelGrid();
  g.roundBox(-8, 0, -8, 8, 1, 8, 0x6e3b1b);
  g.roundBox(-6, 2, -6, 6, 3, 6, 0xc78342);
  g.ellipsoid(0, 4, 0, 3.6, 1.2, 3.6, iconColor, true);
  g.box(1, 5, 2, 3, 5, 4, accentColor);
  return g.compile({ voxelSize: 0.034, emissiveBoost: 1.25 });
}

export function buildBathhouseScene(scene) {
  const tex = buildSharedTextures();
  tex.woodFloorMap.repeat.set(8, 9);
  tex.woodFloorRoughness.repeat.set(8, 9);

  // Additional Floor Skin Textures (192x192 fine-grain Redwood & Japanese Hot-Spring Stone!)
  const redwoodFloorMap = createPixelTexture('redwoodFloorMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#5e1f14';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#6b2416', '#591c11', '#75291a', '#4f180f', '#642114', '#541a10'];
    const rowH = 32;
    for (let row = 0; row < 6; row++) {
      const y = row * rowH;
      ctx.fillStyle = cols[row % cols.length];
      ctx.fillRect(0, y, w, rowH - 2);
      ctx.fillStyle = 'rgba(255,180,140,0.06)';
      ctx.fillRect(0, y + 6, w, 3);
      ctx.fillRect(0, y + 18, w, 2);
      ctx.fillStyle = '#2b0b06';
      ctx.fillRect(0, y + rowH - 2, w, 2);
      ctx.fillRect((row * 53 + 29) % w, y, 2, rowH - 2);
    }
  }, 8, 9, true);

  const stoneFloorMap = createPixelTexture('stoneFloorMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#47433e';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#6e6961', '#635e57', '#787269', '#5a554f'];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = cols[(r * 3 + c) % cols.length];
        ctx.fillRect(c * 32 + 2, r * 32 + 2, 28, 28);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(c * 32 + 3, r * 32 + 3, 26, 3);
      }
    }
  }, 8, 9, true);

  const colliders = [];
  const interactables = [];
  const placedDecorItems = []; // { uid, defId, group, collider, proxy, tub?, table?, pawPivot?, floor }
  const FLOOR2_Y = 3.90;
  const STAIR_X_BOT = 2.6;
  const STAIR_X_TOP = -3.6;
  const STAIR_Z_MIN = 5.95;
  const STAIR_Z_MAX = 7.95;
  const animated = {
    lanternLights: [],
    lanternMeshes: [],
    glowHalos: [],
    steamCubes: [],
    petals: [],
    rainDrops: [],
    clogSmoke: [],
    warmMotes: [],
    fireCubes: [],
    floatingCoins: [],
    goldEmitters: [],
    goldRainCoins: [],
    leafParticles: [],
    emptyBadges: [],
    grillSlots: new Map(),
    potSlots: new Map(),
    cookBadges: new Map(),
    sushiBoard: null,
    sakeSlot: null,
    bubbles: [],
    puddles: [],
    riverStrips: [],
    ghostFires: [],
    fireflies: [],
    extraPaws: [],
  };
  const stationVisuals = new Map();
  const diningTables = [];
  let weatherMode = 'clear';
  let boilerCloggedVisual = false;
  let currentShopStage = 1;

  const addCollider = (minX, maxX, minZ, maxZ, tag = 'static', floor = 1) => {
    const c = { minX, maxX, minZ, maxZ, tag, floor };
    colliders.push(c);
    return c;
  };

  // Floor elevation solver for 1F (y=0), Staircase (0 -> 3.90), and 2F Izakaya (y=3.90)
  const getWalkableFloorY = (x, z, curY = 0) => {
    if (
      currentShopStage >= 2 &&
      x >= STAIR_X_TOP - 0.12 &&
      x <= STAIR_X_BOT + 0.12 &&
      z >= STAIR_Z_MIN &&
      z <= STAIR_Z_MAX
    ) {
      const t = Math.max(0, Math.min(1, (STAIR_X_BOT - x) / (STAIR_X_BOT - STAIR_X_TOP)));
      return t * FLOOR2_Y;
    }
    return curY >= FLOOR2_Y * 0.5 ? FLOOR2_Y : 0;
  };

  const woodFloorBump = createPixelTexture('woodFloorBump', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    const rowH = 32;
    for (let row = 0; row < 6; row++) {
      const y = row * rowH;
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(0, y + 2, w, rowH - 4);
      ctx.fillStyle = '#181818';
      ctx.fillRect(0, y + rowH - 2, w, 2);
      ctx.fillRect((row * 53 + 29) % w, y, 2, rowH - 2);
    }
  }, 8, 9, false);

  // --- 100% ALL-WARM SOFT ATMOSPHERIC LIGHTING RIG ---
  scene.background = new THREE.Color(0x111536);
  scene.fog = new THREE.FogExp2(0x1c142b, 0.0082);
  const _instDummy = new THREE.Object3D();

  const ambientLight = new THREE.AmbientLight(0xff9234, 0.68);
  scene.add(ambientLight);
  const hemiLight = new THREE.HemisphereLight(0xffb554, 0x732d0d, 1.24);
  scene.add(hemiLight);

  const warmRimDir = new THREE.DirectionalLight(0xff963d, 0.54);
  warmRimDir.position.set(-12, 16, -24);
  scene.add(warmRimDir);

  const warmShadowLight = new THREE.DirectionalLight(0xff8e2b, 1.25);
  warmShadowLight.position.set(5.5, 13.5, 4.5);
  warmShadowLight.castShadow = false;
  warmShadowLight.shadow.mapSize.set(1024, 1024);
  warmShadowLight.shadow.camera.near = 1;
  warmShadowLight.shadow.camera.far = 40;
  warmShadowLight.shadow.camera.left = -18;
  warmShadowLight.shadow.camera.right = 14;
  warmShadowLight.shadow.camera.top = 14;
  warmShadowLight.shadow.camera.bottom = -14;
  warmShadowLight.shadow.bias = -0.0012;
  scene.add(warmShadowLight);

  const setGraphicsMode = (mode) => {
    const isSmooth = mode !== 'bloom';
    warmShadowLight.castShadow = !isSmooth;
    ambientLight.intensity = isSmooth ? 0.68 : 0.50;
    hemiLight.intensity = isSmooth ? 1.24 : 1.05;
    warmRimDir.intensity = isSmooth ? 0.54 : 0.45;
  };

  // Twinkling twilight stars (batched into 1 single InstancedMesh -> saves 119 draw calls!)
  const starGeo = new THREE.BoxGeometry(1, 1, 1);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const starInst = new THREE.InstancedMesh(starGeo, starMat, 120);
  const starColWarm = new THREE.Color(1.8, 1.45, 0.85);
  const starColSoft = new THREE.Color(1.4, 1.25, 1.05);
  for (let i = 0; i < 120; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44 + 0.07;
    const r = 48;
    const s = 0.14 + Math.random() * 0.18;
    _instDummy.position.set(Math.cos(theta) * Math.cos(phi) * r, Math.sin(phi) * r + 2, Math.sin(theta) * Math.cos(phi) * r);
    _instDummy.rotation.set(0, 0, 0);
    _instDummy.scale.setScalar(s);
    _instDummy.updateMatrix();
    starInst.setMatrixAt(i, _instDummy.matrix);
    starInst.setColorAt(i, i % 2 === 0 ? starColWarm : starColSoft);
  }
  starInst.instanceMatrix.needsUpdate = true;
  if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
  starInst.frustumCulled = false;
  scene.add(starInst);

  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.woodFloorMap,
    bumpMap: woodFloorBump,
    bumpScale: 0.026,
    roughnessMap: tex.woodFloorRoughness,
    roughness: 0.64,
    metalness: 0.03,
    envMapIntensity: 0.25,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    map: tex.darkTimberMap,
    roughness: 0.78,
    metalness: 0.02,
  });

  // --- MAIN BATHHOUSE FLOOR (Raycastable for DIY Placement!) ---
  const floor = createBox(19.0, 0.4, 19.8, floorMat, 0, -0.2, -1.0, { receiveShadow: true });
  floor.userData.surfaceType = 'floor';
  scene.add(floor);

  const westWallCollider = addCollider(-10.0, -9.0, -11.4, 9.2, 'westWall', 1);
  addCollider(-10.0, -9.0, -11.4, 9.2, 'westWall2', 2);
  addCollider(9.0, 10.0, -11.4, 9.2, 'static', 'both');
  addCollider(-9.5, 9.5, 8.2, 9.2, 'static', 'both');
  addCollider(-9.5, -2.7, -11.3, -10.4, 'static', 1);
  addCollider(2.7, 9.5, -11.3, -10.4, 'static', 1);
  addCollider(-9.5, 9.5, -11.3, -10.4, 'northWall2', 2);
  addCollider(-2.8, 2.8, -15.6, -14.8, 'static', 1);

  // --- PERIMETER VOXEL ARCHITECTURE (Raised to 7.85m for Full Walkable 2nd Floor Izakaya!) ---
  const hallGroup = new THREE.Group();
  scene.add(hallGroup);

  const thickPillarTemplate = buildDetailedVermilionPillar(7.85, true);
  const slimPillarTemplate = buildDetailedVermilionPillar(7.85, false);
  const perimeterPillars = [
    [-9.1, -10.6, true], [-2.75, -10.6, true], [2.75, -10.6, true], [9.1, -10.6, true],
    [-9.1, -4.4, false], [9.1, -4.4, false],
    [-9.1, 2.2, false],  [9.1, 2.2, false],
    [-9.1, 8.5, true],   [-2.8, 8.5, false], [2.8, 8.5, false], [9.1, 8.5, true],
  ];
  for (const [px, pz, isThick] of perimeterPillars) {
    const p = (isThick ? thickPillarTemplate : slimPillarTemplate).clone();
    p.position.set(px, 0, pz);
    hallGroup.add(p);
  }

  // Shoji perimeter walls (height 3.62m so ZERO 1F framing ever pokes into the 2F floor at y=3.90!)
  const shojiWallGroups = [];
  const shoji60 = buildDetailedShojiWall(6.2, 3.62);
  const shoji64 = buildDetailedShojiWall(6.4, 3.62);
  const placeWall = (tpl, x, z, rotY = 0) => {
    const w = tpl.clone();
    w.position.set(x, 0, z);
    w.rotation.y = rotY;
    hallGroup.add(w);
    shojiWallGroups.push(w);
  };
  placeWall(shoji60, -5.9, -10.75, 0);
  placeWall(shoji60, 5.9, -10.75, 0);
  const entryArch = buildEntranceArchBeam();
  entryArch.scale.set(1, 0.86, 1);
  entryArch.position.set(0, 2.66, -10.62); // Top = 3.51m — cleanly flush UNDER 2F floor slab!
  hallGroup.add(entryArch);

  placeWall(shoji64, 9.22, -7.5, -Math.PI / 2);
  placeWall(shoji64, 9.22, -1.1, -Math.PI / 2);
  placeWall(shoji64, 9.22, 5.3, -Math.PI / 2);

  placeWall(shoji60, -6.0, 8.6, Math.PI);
  placeWall(shoji60, 0, 8.6, Math.PI);
  placeWall(shoji60, 6.0, 8.6, Math.PI);

  // West Open Scenic Colonnade (opens wide into the Stage 4 Outdoor Cherry Blossom Terrace!)
  const westColonnade = buildDetailedOpenColonnade(19.0);
  westColonnade.position.set(-9.18, 0, -1.0);
  hallGroup.add(westColonnade);

  // Upper 2nd-Floor Architecture (y = 3.90 -> 7.60):
  // Open breezy Panoramic Japanese Balcony Windows on North, West & South-West + warm Shoji behind East Kitchen!
  const upperSolidWall = buildDetailedShojiWall(6.4, 3.66);
  const upperScenicWindow = buildSecondFloorScenicWindow(6.4, 3.66);
  const upperLayout = [
    // North panoramic view (Red Bridge, Moonlit River, Harvest Moon, Spirit Town & Sky Lanterns!)
    [-6.0, -10.85, 0, true], [0, -10.85, 0, true], [6.0, -10.85, 0, true],
    // West panoramic view (Starry Sakura Terrace, Koi River, Torii Gates & Pagodas!)
    [-9.3, -7.4, Math.PI / 2, true], [-9.3, -1.0, Math.PI / 2, true], [-9.3, 5.4, Math.PI / 2, true],
    // South: 2 wide scenic windows overlooking the South lantern hillside + warm shoji behind dish sink corner
    [-6.0, 8.7, Math.PI, true], [0, 8.7, Math.PI, true], [6.0, 8.7, Math.PI, false],
    // East: Warm glowing shoji backing the 2F Open Izakaya Kitchen & Dishwashing Sink
    [9.3, -7.4, -Math.PI / 2, false], [9.3, -1.0, -Math.PI / 2, false], [9.3, 5.4, -Math.PI / 2, false],
  ];
  for (const [ux, uz, rot, isOpenWindow] of upperLayout) {
    const uw = (isOpenWindow ? upperScenicWindow : upperSolidWall).clone();
    uw.position.set(ux, FLOOR2_Y + 0.01, uz);
    uw.rotation.y = rot;
    hallGroup.add(uw);
    shojiWallGroups.push(uw);
  }

  // Grand Timber Ceiling & Roof Rafters above 2nd Floor (y = 7.85)
  hallGroup.add(createBox(19.8, 0.34, 20.6, darkTimberMat, 0, 7.85, -1.0));
  for (let rz = -9.6; rz <= 7.8; rz += 1.9) {
    hallGroup.add(createBox(18.6, 0.3, 0.24, darkTimberMat, 0, 7.52, rz));
  }
  for (let rx = -7.6; rx <= 7.6; rx += 2.5) {
    hallGroup.add(createBox(0.26, 0.24, 19.2, darkTimberMat, rx, 7.66, -1.0));
  }

  // --- WIDE-OPEN UNOBSTRUCTED 2ND FLOOR BANQUET HALL (y = 3.90) & RED-LACQUER STAIRCASE! ---
  const floor2Surfaces = [];
  const addFloor2Slab = (w, d, cx, cz) => {
    const slab = createBox(w, 0.28, d, floorMat, cx, FLOOR2_Y - 0.14, cz, { receiveShadow: true });
    slab.userData.surfaceType = 'floor2';
    hallGroup.add(slab);
    floor2Surfaces.push(slab);
    // Warm underside ceiling trim beam visible from 1F
    hallGroup.add(createBox(w + 0.08, 0.12, d + 0.08, darkTimberMat, cx, FLOOR2_Y - 0.32, cz));
    return slab;
  };
  // Giant completely open 2F banquet hall floor + flanking landings beside the South staircase!
  addFloor2Slab(18.2, 16.5, 0.0, -2.35);  // Main Wide-Open Hall: x in [-9.1, 9.1], z in [-10.6, 5.9]
  addFloor2Slab(5.6, 2.6, -6.3, 7.2);     // South-West Stair Top Landing: x in [-9.1, -3.5], z in [5.9, 8.5]
  addFloor2Slab(5.7, 2.6, 6.25, 7.2);     // South-East Kitchen Tail: x in [3.4, 9.1], z in [5.9, 8.5]

  // Carved Vermilion Guardrails ONLY along the South Stairwell Opening (center hall is 100% open!)
  const vermMat = getVoxelMaterial(0xa8281c, { roughness: 0.62 });
  const goldRailMat = getVoxelMaterial(0xe0a532, { roughness: 0.42, metalness: 0.2 });
  const addRailingSegment = (x0, z0, x1, z1, yBase = FLOOR2_Y) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ang = Math.atan2(x1 - x0, z1 - z0);
    const rg = new THREE.Group();
    rg.position.set((x0 + x1) / 2, yBase, (z0 + z1) / 2);
    rg.rotation.y = ang;
    rg.add(createBox(0.14, 0.12, len, vermMat, 0, 0.88, 0)); // top handrail
    rg.add(createBox(0.12, 0.08, len, darkTimberMat, 0, 0.46, 0)); // mid rail
    rg.add(createBox(0.16, 0.12, len, darkTimberMat, 0, 0.06, 0)); // kickboard
    const posts = Math.max(2, Math.round(len / 1.15));
    for (let i = 0; i <= posts; i++) {
      const pz = -len / 2 + (i / posts) * len;
      rg.add(createBox(0.14, 0.94, 0.14, i === 0 || i === posts ? vermMat : darkTimberMat, 0, 0.47, pz));
      if (i === 0 || i === posts) rg.add(createBox(0.18, 0.08, 0.18, goldRailMat, 0, 0.96, pz));
    }
    hallGroup.add(rg);
  };
  // Stairwell opening guardrails ONLY (North & East edges — West edge wide open for top step!)
  addRailingSegment(-3.5, 5.85, 3.4, 5.85);
  addRailingSegment(3.4, 5.85, 3.4, 8.35);

  // 2F Colliders ONLY along the Stairwell drop-offs (zero blocking middle barriers!)
  addCollider(-3.5, 3.4, 5.70, 5.94, 'stairRail2N', 2);
  addCollider(3.22, 3.58, 5.82, 8.4, 'stairRail2E', 2);

  // 16-Step Carved Red-Lacquer Staircase (South Wall: x = 2.6 -> -3.6, z in [5.95, 7.95], y = 0 -> 3.90)
  const stairGroup = new THREE.Group();
  hallGroup.add(stairGroup);
  const STEPS = 16;
  const stepW = (STAIR_X_BOT - STAIR_X_TOP) / STEPS;
  const stepH = FLOOR2_Y / STEPS;
  const stepWoodMat = getVoxelMaterial(0x8a4e26, { roughness: 0.7 });
  for (let i = 0; i < STEPS; i++) {
    const sx = STAIR_X_BOT - (i + 0.5) * stepW;
    const sy = (i + 1) * stepH;
    // Solid tread & solid dark timber support skirt underneath
    stairGroup.add(createBox(stepW + 0.04, 0.14, 2.02, stepWoodMat, sx, sy - 0.07, 6.95, { receiveShadow: true }));
    stairGroup.add(createBox(stepW + 0.02, sy - 0.14, 1.94, darkTimberMat, sx, (sy - 0.14) / 2, 6.95));
    // Red runner stripe down center of stairs
    stairGroup.add(createBox(stepW + 0.05, 0.025, 1.12, vermMat, sx, sy + 0.012, 6.95));
    // Glowing step-side warm wood lantern every 5 steps
    if (i % 5 === 2) {
      const sl = createBox(0.14, 0.22, 0.14, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.3, 0.45), toneMapped: false }), sx, sy + 0.32, 6.0);
      stairGroup.add(sl);
    }
  }
  // Slanted vermilion staircase handrails along North edge (z = 5.96) & South edge (z = 7.96)
  const stairLen = Math.hypot(STAIR_X_BOT - STAIR_X_TOP, FLOOR2_Y);
  const stairPitch = Math.atan2(FLOOR2_Y, STAIR_X_BOT - STAIR_X_TOP);
  for (const rz of [5.96, 7.96]) {
    const rail = createBox(stairLen, 0.13, 0.13, vermMat, (STAIR_X_BOT + STAIR_X_TOP) / 2, FLOOR2_Y / 2 + 0.92, rz);
    rail.rotation.z = -stairPitch;
    stairGroup.add(rail);
    for (let k = 0; k <= 4; k++) {
      const f = k / 4;
      const px = STAIR_X_BOT - f * (STAIR_X_BOT - STAIR_X_TOP);
      const py = f * FLOOR2_Y;
      stairGroup.add(createBox(0.14, 0.96, 0.14, vermMat, px, py + 0.48, rz));
      stairGroup.add(createBox(0.18, 0.08, 0.18, goldRailMat, px, py + 0.98, rz));
    }
  }
  // 1F collider under/along North side of stairs (kept cleanly north of z=5.94 so climbing stairs never snags!)
  addCollider(-3.8, 2.6, 5.68, 5.94, 'stairSide1', 1);
  // Locked Stage 1 Staircase Renovation Barrier & Clickable Wooden Sign!
  const stairGateGroup = new THREE.Group();
  stairGateGroup.position.set(2.68, 0, 6.95);
  scene.add(stairGateGroup);
  stairGateGroup.add(createBox(0.16, 1.35, 0.16, darkTimberMat, 0, 0.67, -0.82));
  stairGateGroup.add(createBox(0.16, 1.35, 0.16, darkTimberMat, 0, 0.67, 0.82));
  const plank1 = createBox(0.1, 0.22, 1.95, 0xc77b38, 0, 0.82, 0); plank1.rotation.x = 0.26; stairGateGroup.add(plank1);
  const plank2 = createBox(0.1, 0.22, 1.95, 0xb53c28, 0, 0.56, 0); plank2.rotation.x = -0.26; stairGateGroup.add(plank2);
  // Floating glowing sign telling player exact unlock goal!
  const gateCanvas = document.createElement('canvas');
  gateCanvas.width = 460;
  gateCanvas.height = 140;
  const gctx = gateCanvas.getContext('2d');
  gctx.fillStyle = 'rgba(40, 18, 12, 0.94)';
  gctx.strokeStyle = '#ffbe4d';
  gctx.lineWidth = 6;
  gctx.beginPath();
  gctx.roundRect(8, 8, 444, 124, 18);
  gctx.fill();
  gctx.stroke();
  gctx.fillStyle = '#ffe596';
  gctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
  gctx.textAlign = 'center';
  gctx.fillText('🚧 二楼百鬼食堂 · 施工中', 230, 56);
  gctx.fillStyle = '#ffc773';
  gctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  gctx.fillText('攒够 880 妖币 + 25 雅致即可打通上楼！', 230, 102);
  const gateTex = new THREE.CanvasTexture(gateCanvas);
  gateTex.colorSpace = THREE.SRGBColorSpace;
  const gateSign = new THREE.Sprite(new THREE.SpriteMaterial({ map: gateTex, transparent: true }));
  gateSign.scale.set(2.35, 0.72, 1);
  gateSign.position.set(0.2, 1.78, 0);
  stairGateGroup.add(gateSign);
  const gateProxy = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 2.1), new THREE.MeshBasicMaterial({ visible: false }));
  gateProxy.position.set(0.1, 1.1, 0);
  stairGateGroup.add(gateProxy);
  const stairGateInteractable = { mesh: gateProxy, type: 'stairGate', id: 'stairGate', label: '查看扩建解锁「二楼百鬼食堂」', data: {} };
  interactables.push(stairGateInteractable);
  const stairGateCollider = addCollider(2.25, 2.95, 5.9, 8.15, 'stairGate', 1);

  // --- STAGE 4 PHYSICAL EXPANSION: OUTDOOR STARRY CHERRY-BLOSSOM GARDEN TERRACE! ---
  const terraceGroup = new THREE.Group();
  terraceGroup.visible = false;
  scene.add(terraceGroup);

  const terraceFloor = createBox(6.8, 0.36, 15.6, floorMat, -12.8, -0.2, -0.6, { receiveShadow: true });
  terraceFloor.userData.surfaceType = 'terrace';
  terraceGroup.add(terraceFloor);
  // Low carved outdoor veranda railings around outer 3 edges of the terrace
  const railMat = darkTimberMat;
  terraceGroup.add(createBox(0.24, 0.78, 15.6, railMat, -16.1, 0.39, -0.6));
  terraceGroup.add(createBox(6.8, 0.78, 0.24, railMat, -12.8, 0.39, -8.3));
  terraceGroup.add(createBox(6.8, 0.78, 0.24, railMat, -12.8, 0.39, 7.1));
  // Carved stone garden lanterns glowing with ghost-fire perched on outdoor terrace corners + sturdy support stilts!
  const terraceStoneLantern = buildStoneGardenLantern(0);
  for (const [lx, lz] of [[-15.8, -8.0], [-15.8, 6.8], [-15.8, -0.6]]) {
    const lpost = terraceStoneLantern.clone();
    lpost.scale.setScalar(0.58);
    lpost.position.set(lx, 0.72, lz);
    terraceGroup.add(lpost);
  }
  for (const sx of [-15.8, -12.8]) {
    for (const sz of [-7.8, -2.6, 2.6, 6.6]) {
      terraceGroup.add(createBox(0.32, 1.35, 0.32, darkTimberMat, sx, -1.04, sz));
    }
  }
  const terraceColliders = [];

  // --- Hanging Lanterns & Stage 3 Festoon Upgrade ---
  const secondFloorGroup = new THREE.Group();
  secondFloorGroup.visible = false;
  scene.add(secondFloorGroup);

  const addHangingLantern = (x, y, z, scale = 1.0, addLight = false, lightIntensity = 5.6, parent = scene, cordTop = 18, lightDist = 22) => {
    const g = buildVoxelLantern(scale, cordTop);
    g.position.set(x, y, z);
    parent.add(g);
    animated.lanternMeshes.push({ group: g, phase: Math.random() * Math.PI * 2 });

    // Single soft combined halo per lantern (halves fullscreen additive sprite overdraw!)
    const halo = createSoftGlowHalo(3.3 * scale, 0.50, 0xffa638);
    halo.position.set(x, y + 0.35 * scale, z);
    parent.add(halo);
    const phase = Math.random() * 10;
    animated.glowHalos.push({ sprite: halo, baseOpacity: 0.50, phase });

    if (addLight) {
      const pl = new THREE.PointLight(0xff8a24, lightIntensity, lightDist, 1.05);
      pl.position.set(x, y + 0.12, z);
      pl.visible = parent !== secondFloorGroup;
      parent.add(pl);
      animated.lanternLights.push({
        light: pl,
        base: lightIntensity,
        phase,
        floor: parent === secondFloorGroup ? 2 : 1,
      });
    }
  };

  // 1F Warm Lanterns (1 wide central PointLight + boilerLight = strictly 2 active PointLights on 1F!)
  addHangingLantern(-1.75, 2.7, -10.2, 0.95, false, 0, scene, 13);
  addHangingLantern(1.75, 2.7, -10.2, 0.95, false, 0, scene, 13);
  addHangingLantern(0, 2.72, -7.2, 1.08, false, 0, scene, 12);
  addHangingLantern(-5.6, 2.72, 2.4, 1.02, false, 0, scene, 12);
  addHangingLantern(-0.2, 2.72, -1.8, 1.12, true, 12.2, scene, 12, 28);
  addHangingLantern(5.4, 2.72, 2.2, 1.02, false, 0, scene, 12);
  addHangingLantern(1.4, 2.72, 4.6, 0.98, false, 0, scene, 12);

  // 2F Izakaya Warm Hanging Lanterns (1 master broad PointLight + kitchenOverheadLight = strictly 2 active PointLights on 2F!)
  addHangingLantern(-6.2, 6.65, 2.2, 1.15, false, 0, secondFloorGroup, 18);
  addHangingLantern(-6.2, 6.65, -2.6, 1.15, false, 0, secondFloorGroup, 18);
  addHangingLantern(-6.2, 6.65, -7.2, 1.05, false, 0, secondFloorGroup, 18);
  addHangingLantern(-0.5, 6.65, -1.6, 1.22, true, 11.2, secondFloorGroup, 18, 28);
  addHangingLantern(5.8, 6.65, -2.2, 1.15, false, 0, secondFloorGroup, 18);
  addHangingLantern(5.8, 6.65, 2.6, 1.15, false, 0, secondFloorGroup, 18);
  addHangingLantern(0.0, 6.65, 4.3, 1.1, false, 0, secondFloorGroup, 18);
  addHangingLantern(0.0, 6.65, -8.5, 1.1, false, 0, secondFloorGroup, 18);

  // Stage 3 Extra Festive Lanterns Group (cleanly under 1F ceiling or high under 2F rafters!)
  const stage3DecorGroup = new THREE.Group();
  stage3DecorGroup.visible = false;
  scene.add(stage3DecorGroup);
  addHangingLantern(-5.6, 2.72, -6.4, 1.0, false, 0, stage3DecorGroup, 12);
  addHangingLantern(5.2, 2.72, -6.4, 1.0, false, 0, stage3DecorGroup, 12);
  addHangingLantern(-0.4, 6.65, 1.4, 1.18, false, 0, stage3DecorGroup, 18);
  addHangingLantern(-5.6, 6.65, 6.2, 1.05, false, 0, stage3DecorGroup, 18);

  const setShopStage = (stage) => {
    currentShopStage = stage;
    const openSecondFloor = stage >= 2;
    secondFloorGroup.visible = openSecondFloor;
    stairGateGroup.visible = !openSecondFloor;
    stairGateCollider.minX = openSecondFloor ? 999 : 2.25;
    stairGateCollider.maxX = openSecondFloor ? 999.5 : 2.95;
    gateProxy.position.y = openSecondFloor ? -50 : 1.1;
    // Enable/disable starter 2F dining tables cleanly
    for (const tb of diningTables) {
      if (!tb.isCustom) tb.unlocked = openSecondFloor;
    }

    stage3DecorGroup.visible = stage >= 3;
    const openTerrace = stage >= 4;
    terraceGroup.visible = openTerrace;
    westColonnade.visible = !openTerrace;

    // Remove previous terrace colliders
    while (terraceColliders.length > 0) {
      const tc = terraceColliders.pop();
      const idx = colliders.indexOf(tc);
      if (idx >= 0) colliders.splice(idx, 1);
    }

    if (openTerrace) {
      // Shift West boundary outward to the Outdoor Cherry Blossom Terrace rails!
      westWallCollider.minX = -16.6;
      westWallCollider.maxX = -15.8;
      terraceColliders.push(addCollider(-16.4, -9.2, -9.0, -8.1, 'terrace', 1));
      terraceColliders.push(addCollider(-16.4, -9.2, 6.9, 7.8, 'terrace', 1));
    } else {
      westWallCollider.minX = -10.0;
      westWallCollider.maxX = -9.0;
    }
  };

  // Floor & Wall Live Skin Switching!
  const applyFloorSkin = (skinId) => {
    if (skinId === 'redwood') {
      floorMat.map = redwoodFloorMap;
      floorMat.roughness = 0.54;
    } else if (skinId === 'stone') {
      floorMat.map = stoneFloorMap;
      floorMat.roughness = 0.72;
    } else {
      floorMat.map = tex.woodFloorMap;
      floorMat.roughness = 0.65;
    }
    floorMat.needsUpdate = true;
  };

  const applyWallSkin = (skinId) => {
    const tintHex = skinId === 'sakura' ? 0xffb8d4 : skinId === 'gold' ? 0xffd268 : 0xffffff;
    for (const grp of shojiWallGroups) {
      grp.traverse((child) => {
        if (child.isMesh && child.material && child.material.isMeshBasicMaterial) {
          child.material.color.setHex(tintHex);
        }
      });
    }
  };

  // Sparse subtle warm dust motes high near ceiling (batched into 1 InstancedMesh!)
  const moteGeo = new THREE.BoxGeometry(1, 1, 1);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xffd088, transparent: true, opacity: 0.34, depthWrite: false });
  const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, 14);
  moteInst.frustumCulled = false;
  for (let i = 0; i < 14; i++) {
    const s = 0.026 + Math.random() * 0.022;
    const baseX = (Math.random() - 0.5) * 15.0;
    const y = 2.6 + Math.random() * 2.6;
    const baseZ = -8.5 + Math.random() * 15.0;
    _instDummy.position.set(baseX, y, baseZ);
    _instDummy.rotation.set(0, 0, 0);
    _instDummy.scale.setScalar(s);
    _instDummy.updateMatrix();
    moteInst.setMatrixAt(i, _instDummy.matrix);
    animated.warmMotes.push({ baseX, y, baseZ, s, speedY: 0.08 + Math.random() * 0.1, phase: Math.random() * 6.28 });
  }
  moteInst.instanceMatrix.needsUpdate = true;
  scene.add(moteInst);

  // --- 360° Spirited-Away Twilight Spirit-Town Nightscape, Grounded Moss Courtyard & Yokai Ghost-Fires! ---
  const outsideGroup = new THREE.Group();
  scene.add(outsideGroup);

  // Procedural Pixel-Art Outdoor Ground Textures matching our Micro-Voxel Bathhouse!
  const mossEarthMap = createPixelTexture('mossEarthMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1b2824';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#20302a', '#182422', '#263a31', '#1f2630', '#2b4236', '#162022'];
    const tile = 16;
    for (let r = 0; r < h / tile; r++) {
      for (let c = 0; c < w / tile; c++) {
        const hsh = (r * 17 + c * 31 + r * c * 7) % tones.length;
        ctx.fillStyle = tones[hsh];
        ctx.fillRect(c * tile, r * tile, tile, tile);
        if ((r * 13 + c * 29) % 5 === 0) {
          ctx.fillStyle = '#334f40';
          ctx.fillRect(c * tile + 3, r * tile + 4, 6, 4);
        } else if ((r * 19 + c * 11) % 7 === 0) {
          ctx.fillStyle = '#363b47';
          ctx.fillRect(c * tile + 6, r * tile + 6, 5, 5);
        }
      }
    }
  }, 16, 16, true);

  const cobbleStreetMap = createPixelTexture('cobbleStreetMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1c2426';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#4a4e5c', '#3e4250', '#545968', '#383c48', '#464b57'];
    const rowH = 32;
    for (let r = 0; r < 6; r++) {
      const offset = (r % 2) * 24;
      for (let c = -1; c < 5; c++) {
        const x = c * 48 + offset;
        const y = r * rowH;
        ctx.fillStyle = cols[Math.abs(r * 5 + c * 3) % cols.length];
        ctx.fillRect(x + 2, y + 2, 44, rowH - 4);
        ctx.fillStyle = 'rgba(180,210,245,0.06)';
        ctx.fillRect(x + 3, y + 3, 42, 4);
        if ((r + c) % 4 === 0) {
          ctx.fillStyle = 'rgba(46,84,64,0.45)';
          ctx.fillRect(x + 2, y + rowH - 5, 16, 3);
        }
      }
    }
  }, 10, 10, true);

  const stoneMasonryMap = createPixelTexture('stoneMasonryMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1b1f29';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#4b4f5c', '#3f4350', '#585c6b', '#363a46'];
    const rowH = 24;
    for (let r = 0; r < 8; r++) {
      const shift = (r % 2) * 18;
      for (let c = -1; c < 6; c++) {
        const x = c * 36 + shift;
        const y = r * rowH;
        ctx.fillStyle = cols[Math.abs(r * 7 + c * 11) % cols.length];
        ctx.fillRect(x + 2, y + 2, 32, rowH - 3);
        if (r >= 5 && (r + c) % 2 === 0) {
          ctx.fillStyle = 'rgba(42,82,60,0.48)';
          ctx.fillRect(x + 2, y + rowH - 6, 20, 4);
        }
      }
    }
  }, 8, 2, true);

  const moonRiverMap = createPixelTexture('moonRiverMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#132042';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? '#17284f' : '#101b38';
      ctx.fillRect(0, y, w, 6);
      const sx = (y * 23) % (w - 32);
      ctx.fillStyle = 'rgba(92, 185, 224, 0.14)';
      ctx.fillRect(sx, y + 2, 26, 2);
    }
  }, 14, 14, true);

  const zenGravelMap = createPixelTexture('zenGravelMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#6c707d';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      ctx.fillStyle = '#7e8391';
      ctx.fillRect(0, y, w, 5);
      ctx.fillStyle = '#545866';
      ctx.fillRect(0, y + 6, w, 4);
    }
  }, 4, 3, true);

  const mossEarthMat = new THREE.MeshStandardMaterial({ map: mossEarthMap, roughness: 0.94, metalness: 0.02 });
  const cobbleStreetMat = new THREE.MeshStandardMaterial({ map: cobbleStreetMap, roughness: 0.84, metalness: 0.04 });
  const stoneMasonryMat = new THREE.MeshStandardMaterial({ map: stoneMasonryMap, roughness: 0.88, metalness: 0.03 });
  const zenGravelMat = new THREE.MeshStandardMaterial({ map: zenGravelMap, roughness: 0.92, metalness: 0.02 });
  const riverMat = new THREE.MeshStandardMaterial({
    map: moonRiverMap,
    color: 0x1b2d59,
    emissive: 0x112442,
    emissiveIntensity: 0.62,
    roughness: 0.22,
    metalness: 0.26,
  });
  const hillMat1 = getVoxelMaterial(0x1b262a, { roughness: 0.94 });
  const hillMat2 = getVoxelMaterial(0x212338, { roughness: 0.92 });
  const lilyMat = getVoxelMaterial(0x27573d, { roughness: 0.78 });
  const lilyBloomMat = new THREE.MeshBasicMaterial({ color: 0xffc4dc });

  // 1. Seamless Master Twilight Earth Floor (eliminates ALL void gaps in 360°!)
  outsideGroup.add(createBox(150, 0.3, 150, mossEarthMat, -4, -1.70, -4));

  // 2. Bathhouse Stone Masonry Foundation (石垣地基) & Perimeter Flagstone Apron (犬走り石阶)!
  outsideGroup.add(createBox(20.1, 1.50, 20.7, stoneMasonryMat, 0, -0.80, -1.0));
  // South & East outer flagstone eaves apron cleanly visible looking straight down from 2F windows
  outsideGroup.add(createBox(22.6, 0.22, 1.85, cobbleStreetMat, 0.2, -0.32, 10.1));
  outsideGroup.add(createBox(1.85, 0.22, 22.0, cobbleStreetMat, 10.7, -0.32, -0.2));
  // North flanking stone quay ledges beside the Red Bridge entrance
  outsideGroup.add(createBox(8.6, 1.24, 1.6, stoneMasonryMat, -6.9, -0.94, -11.75));
  outsideGroup.add(createBox(8.8, 0.14, 1.8, cobbleStreetMat, -6.9, -0.28, -11.75));
  outsideGroup.add(createBox(12.4, 1.24, 1.6, stoneMasonryMat, 8.8, -0.94, -11.75));
  outsideGroup.add(createBox(12.6, 0.14, 1.8, cobbleStreetMat, 8.8, -0.28, -11.75));

  // 3. Expansive Moonlit River Channel wrapping North (Bridge) AND West (Sakura Terrace)!
  outsideGroup.add(createBox(96, 0.3, 20, riverMat, -4, -1.31, -18.0));
  outsideGroup.add(createBox(26, 0.3, 56, riverMat, -18.5, -1.31, 0.0));

  // 4. North Far Shore: Carved Stone Embankment + Cobblestone Spirit-Town Promenade (百鬼石板大街)!
  outsideGroup.add(createBox(72, 1.52, 1.3, stoneMasonryMat, -2, -0.82, -24.4));
  outsideGroup.add(createBox(72, 0.16, 1.6, cobbleStreetMat, -2, -0.06, -24.45));
  outsideGroup.add(createBox(72, 1.48, 8.6, stoneMasonryMat, -2, -0.86, -29.2));
  outsideGroup.add(createBox(72, 0.16, 8.8, cobbleStreetMat, -2, -0.06, -29.2));
  // Stepped terraced North twilight hills framing the skyline
  outsideGroup.add(createBox(78, 3.0, 14, mossEarthMat, -4, 0.3, -38.5));
  outsideGroup.add(createBox(64, 5.8, 14, hillMat1, -8, 1.9, -46.0));
  outsideGroup.add(createBox(46, 8.8, 14, hillMat2, -16, 3.6, -52.5));
  outsideGroup.add(createBox(38, 6.4, 12, hillMat2, 16, 2.4, -48.5));

  // 5. West Far Shore: Stone Riverbank Wall + Riverfront Stone Promenade & Layered West Hills!
  outsideGroup.add(createBox(1.3, 1.62, 54, stoneMasonryMat, -24.5, -0.78, -1.0));
  outsideGroup.add(createBox(3.8, 0.16, 54, cobbleStreetMat, -26.2, 0.06, -1.0));
  outsideGroup.add(createBox(12, 1.62, 54, mossEarthMat, -32.2, -0.76, -1.0));
  outsideGroup.add(createBox(14, 5.2, 58, hillMat1, -40.5, 1.6, -2.0));
  outsideGroup.add(createBox(12, 8.4, 46, hillMat2, -47.5, 3.4, -5.0));

  // 6. South & East Grounded Japanese Moss Courtyard + Zen Gravel Garden + Flagstone Paths!
  // Main South mossy courtyard lawn (zero gap right under 2F South panoramic windows!)
  outsideGroup.add(createBox(36, 1.24, 11.4, mossEarthMat, 6.2, -0.97, 14.9));
  outsideGroup.add(createBox(1.2, 1.28, 11.6, stoneMasonryMat, -11.6, -0.96, 14.9));
  outsideGroup.add(createBox(1.4, 0.14, 11.6, cobbleStreetMat, -11.6, -0.32, 14.9));
  // East mossy lawn & terraced bamboo ridge
  outsideGroup.add(createBox(22, 1.24, 34, mossEarthMat, 21.0, -0.97, 5.5));
  outsideGroup.add(createBox(14, 3.2, 42, hillMat1, 31.0, 0.6, 4.0));
  // South Spirit-Town elevated stone plaza + layered South hills
  outsideGroup.add(createBox(64, 1.85, 10.5, mossEarthMat, -2, -0.58, 24.4));
  outsideGroup.add(createBox(46, 0.16, 6.4, cobbleStreetMat, -1, 0.34, 21.8));
  outsideGroup.add(createBox(64, 4.8, 16, hillMat1, -2, 1.4, 34.0));
  outsideGroup.add(createBox(44, 7.6, 14, hillMat2, 8, 2.8, 41.0));

  // Winding South Courtyard Flagstone Path & Stepping Stones (飞石) leading to the South Torii Gate!
  outsideGroup.add(createBox(15.5, 0.12, 2.2, cobbleStreetMat, -3.5, -0.32, 11.8));
  outsideGroup.add(createBox(2.4, 0.12, 7.2, cobbleStreetMat, -4.8, -0.32, 15.6));
  // 3 stone garden steps climbing up to the South Torii terrace
  outsideGroup.add(createBox(3.4, 0.24, 1.1, cobbleStreetMat, -4.8, -0.20, 17.6));
  outsideGroup.add(createBox(3.4, 0.44, 1.1, cobbleStreetMat, -4.8, -0.04, 18.5));
  outsideGroup.add(createBox(3.4, 0.64, 1.1, cobbleStreetMat, -4.8, 0.10, 19.4));
  // Individual Japanese stepping stones (飞石) curving across East & South-West moss garden!
  for (const [sx, sz, sw, sd] of [
    [5.2, 11.6, 1.1, 0.85], [7.0, 12.1, 1.0, 0.9], [8.8, 11.8, 1.1, 0.85], [10.6, 11.2, 1.0, 0.9],
    [12.2, 9.6, 0.95, 1.05], [12.6, 7.6, 0.95, 1.05], [12.8, 5.4, 0.95, 1.05],
    [-8.8, 13.6, 1.1, 0.9], [-10.4, 14.5, 1.0, 0.9], [-12.6, 13.8, 1.15, 0.95], [-14.2, 13.0, 1.15, 1.0],
  ]) {
    outsideGroup.add(createBox(sw, 0.16, sd, cobbleStreetMat, sx, -0.30, sz));
  }
  // South-West mossy rock islet in the river bend + Twin North river sakura islets (clear of 2F walls!)
  outsideGroup.add(createBox(5.2, 1.28, 4.8, stoneMasonryMat, -15.8, -0.98, 13.4));
  outsideGroup.add(createBox(4.8, 0.18, 4.4, mossEarthMat, -15.8, -0.32, 13.4));
  outsideGroup.add(createBox(4.2, 1.26, 3.8, stoneMasonryMat, -9.0, -0.99, -15.6));
  outsideGroup.add(createBox(3.8, 0.16, 3.4, mossEarthMat, -9.0, -0.34, -15.6));
  outsideGroup.add(createBox(4.2, 1.26, 3.8, stoneMasonryMat, 9.2, -0.99, -15.8));
  outsideGroup.add(createBox(3.8, 0.16, 3.4, mossEarthMat, 9.2, -0.34, -15.8));

  // Framed Raked White-Sand Zen Garden Bed (枯山水白砂庭) right beneath the 2F South windows!
  outsideGroup.add(createBox(8.2, 0.18, 5.2, darkTimberMat, 3.6, -0.32, 14.6));
  outsideGroup.add(createBox(7.7, 0.20, 4.7, zenGravelMat, 3.6, -0.30, 14.6));

  // Floating Voxel Lily Pads (睡莲) clustered along the calm riverbanks!
  for (const [lx, lz, sc, hasBloom] of [
    [-8.5, -13.6, 0.65, true], [-9.4, -14.2, 0.52, false], [-7.8, -14.5, 0.48, false],
    [7.2, -13.8, 0.62, false], [8.1, -14.6, 0.55, true], [9.0, -13.9, 0.45, false],
    [-13.5, -18.5, 0.68, true], [-14.6, -19.2, 0.52, false], [-12.8, -19.8, 0.50, false],
    [-19.5, -6.5, 0.64, true], [-20.4, -5.8, 0.52, false], [-19.8, -7.6, 0.48, false],
    [-18.8, 3.4, 0.66, false], [-19.6, 4.3, 0.54, true], [-18.2, 4.6, 0.46, false],
    [-13.8, 9.6, 0.62, true], [-14.8, 8.9, 0.50, false], [-12.9, 10.4, 0.46, false],
  ]) {
    outsideGroup.add(createBox(sc, 0.05, sc, lilyMat, lx, -1.14, lz));
    if (hasBloom) outsideGroup.add(createBox(0.16, 0.12, 0.16, lilyBloomMat, lx, -1.07, lz));
  }

  // Sculpted Mossy Boulders (青苔庭石 / 溪石) grounding shorelines, courtyard & Zen garden!
  const boulderA = buildMossyBoulder(0);
  const boulderB = buildMossyBoulder(1);
  for (const [bx, by, bz, sc, rotY, type] of [
    [1.8, -0.26, 13.8, 0.85, 0.4, 0],
    [5.2, -0.26, 15.2, 0.95, 1.9, 1],
    [3.8, -0.26, 15.8, 0.62, 2.7, 0],
    [-10.4, -0.45, 11.2, 1.05, 0.8, 1],
    [-16.6, -0.35, 12.6, 0.92, 2.2, 0],
    [-10.6, -1.15, -13.2, 1.15, 0.5, 0],
    [9.8, -1.15, -13.0, 1.10, -0.9, 1],
    [-22.8, -1.15, -12.5, 1.25, 1.4, 0],
    [-22.6, -1.15, 5.8, 1.18, 2.6, 1],
    [11.8, -0.42, 13.6, 1.0, 0.3, 0],
  ]) {
    const rock = (type === 0 ? boulderA : boulderB).clone();
    rock.position.set(bx, by, bz);
    rock.scale.setScalar(sc);
    rock.rotation.y = rotY;
    outsideGroup.add(rock);
  }

  // Shoreline Marsh Reeds & Cattails (河畔芦苇丛)
  const reedTpl = buildRiversideReeds();
  for (const [rx, rz, sc, rotY] of [
    [-10.2, -13.6, 1.05, 0.2], [-6.8, -12.8, 0.95, 1.1], [6.2, -12.8, 1.0, -0.6], [11.2, -13.2, 1.1, 0.8],
    [-15.2, -23.5, 1.15, 0.5], [10.4, -23.4, 1.08, 2.0], [-23.4, -14.8, 1.1, 1.5], [-23.4, -7.2, 1.0, 0.4],
    [-23.4, 2.2, 1.12, 2.4], [-23.4, 9.8, 1.05, -0.8], [-12.4, 10.6, 0.96, 1.3], [-13.2, 15.8, 1.08, 0.2],
  ]) {
    const rd = reedTpl.clone();
    rd.position.set(rx, -1.18, rz);
    rd.scale.setScalar(sc);
    rd.rotation.y = rotY;
    outsideGroup.add(rd);
  }

  // Night Bamboo Clusters (夜竹林) framing the South & East moss courtyards!
  const bambooTpl = buildBambooCluster();
  for (const [bx, by, bz, sc, rotY] of [
    [-9.4, -0.35, 16.4, 1.08, 0.3],
    [9.4, -0.35, 14.8, 1.12, 1.4],
    [12.4, -0.35, 11.4, 1.05, 2.1],
    [13.4, -0.35, 2.2, 1.18, 0.7],
    [13.0, -0.35, -5.8, 1.10, -0.9],
    [-16.6, -0.32, 14.5, 0.95, 1.8],
    [0.2, -0.35, 17.6, 1.02, 2.6],
  ]) {
    const bm = bambooTpl.clone();
    bm.position.set(bx, by, bz);
    bm.scale.setScalar(sc);
    bm.rotation.y = rotY;
    outsideGroup.add(bm);
  }

  // Gnarled Night Pine Trees (夜松) anchoring the mountains, courtyards & riverbanks!
  const pineTpl = buildNightPineTree();
  for (const [px, py, pz, sc, rotY] of [
    [-14.2, -0.1, -29.2, 1.15, 0.4],
    [13.8, -0.1, -29.5, 1.22, 1.8],
    [-2.5, 1.6, -36.5, 1.35, 0.9],
    [22.0, 0.8, -32.0, 1.28, 2.3],
    [-28.8, 0.1, -17.5, 1.20, 1.1],
    [-29.2, 0.1, 3.2, 1.18, -0.5],
    [-12.8, 0.3, 21.8, 1.16, 0.6],
    [13.8, 0.3, 20.5, 1.20, 2.0],
    [16.5, -0.3, 8.2, 1.12, 1.3],
    [17.2, -0.3, -9.2, 1.18, -0.8],
  ]) {
    const pn = pineTpl.clone();
    pn.position.set(px, py, pz);
    pn.scale.setScalar(sc);
    pn.rotation.y = rotY;
    outsideGroup.add(pn);
  }

  // Carved Mossy Stone Garden Lanterns (苔石鬼火灯笼) grounding walkways, embankments & courtyard!
  const stoneLanternCyan = buildStoneGardenLantern(0);
  const stoneLanternJade = buildStoneGardenLantern(1);
  const stoneLanternViolet = buildStoneGardenLantern(2);
  for (const [lx, ly, lz, sc, v] of [
    // North Bridge Landing & Spirit-Town Cobblestone Promenade
    [-3.6, -0.05, -24.7, 0.95, 0],
    [3.6, -0.05, -24.7, 0.95, 1],
    [-11.8, -0.05, -24.9, 0.92, 2],
    [12.2, -0.05, -24.9, 0.92, 0],
    // West Riverfront Stone Promenade
    [-24.9, 0.06, -13.5, 0.92, 0],
    [-24.9, 0.06, -4.2, 0.95, 1],
    [-24.9, 0.06, 5.2, 0.92, 2],
    // South Moss & Zen Courtyard (right below 2F South windows!)
    [-7.8, -0.34, 12.2, 0.88, 0],
    [-1.4, -0.34, 12.6, 0.88, 1],
    [7.8, -0.34, 12.8, 0.88, 2],
    [-14.6, -0.26, 13.0, 0.86, 0],
  ]) {
    const sl = (v === 1 ? stoneLanternJade : v === 2 ? stoneLanternViolet : stoneLanternCyan).clone();
    sl.position.set(lx, ly, lz);
    sl.scale.setScalar(sc);
    outsideGroup.add(sl);
  }

  // 7. Luminous Full Harvest Moon + double golden halo in the North-West twilight sky!
  const moonG = new VoxelGrid();
  moonG.ellipsoid(0, 0, 0, 6.4, 6.4, 2.5, 0xfff3c4, true);
  moonG.ellipsoid(2, 1, 1, 3.4, 3.4, 2.0, 0xffe08a, true);
  moonG.ellipsoid(-2, -1, 1, 2.4, 2.2, 2.0, 0xf2cb6d, true);
  const moonMesh = moonG.compile({ voxelSize: 0.42, emissiveBoost: 1.85, castShadow: false, receiveShadow: false });
  moonMesh.position.set(-22, 15.8, -36);
  outsideGroup.add(moonMesh);
  const moonHalo = createSoftGlowHalo(16.5, 0.50, 0xffd888);
  moonHalo.position.set(-22, 15.8, -35.2);
  outsideGroup.add(moonHalo);

  // 8. Shimmering Ghost-Fire Cyan/Jade & Warm Inn River Reflections (batched into 1 InstancedMesh!)
  const reflGeo = new THREE.BoxGeometry(1, 0.04, 0.24);
  const reflMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.48, toneMapped: false, depthWrite: false });
  const reflInst = new THREE.InstancedMesh(reflGeo, reflMat, 46);
  reflInst.frustumCulled = false;
  const reflColCyan = new THREE.Color(0.35, 1.55, 1.85);
  const reflColJade = new THREE.Color(0.35, 1.75, 1.12);
  const reflColWarm = new THREE.Color(1.65, 0.96, 0.36);
  for (let i = 0; i < 46; i++) {
    const isWest = i >= 28;
    const rx = isWest ? -14.2 - Math.random() * 9.2 : (Math.random() - 0.5) * 34;
    const rz = isWest ? -12 + Math.random() * 24 : -13.0 - Math.random() * 10.2;
    const sx = 0.85 + Math.random() * 1.8;
    _instDummy.position.set(rx, -1.12, rz);
    _instDummy.rotation.set(0, 0, 0);
    _instDummy.scale.set(sx, 1, 1);
    _instDummy.updateMatrix();
    reflInst.setMatrixAt(i, _instDummy.matrix);
    reflInst.setColorAt(i, i % 3 === 0 ? reflColWarm : i % 3 === 1 ? reflColCyan : reflColJade);
    animated.riverStrips.push({ baseX: rx, y: -1.12, z: rz, sx, phase: Math.random() * 6.28 });
  }
  reflInst.instanceMatrix.needsUpdate = true;
  if (reflInst.instanceColor) reflInst.instanceColor.needsUpdate = true;
  outsideGroup.add(reflInst);

  outsideGroup.add(buildDetailedBridge(-10.8));

  // 9. Illuminated Multi-Story Spirit Townhouses & Ryokan Inns grounded on Stone Plazas!
  const innTall = buildSpiritTownhouse(3, 8, 0x24203b);
  const innWide = buildSpiritTownhouse(2, 10, 0x2c2238);
  const innCozy = buildSpiritTownhouse(2, 7, 0x222940);
  const townPlacements = [
    // North Riverfront Cobblestone Promenade (direct view out 2F North panoramic windows!)
    [innTall, -8.5, -0.05, -28.6, 0.08, 1.12],
    [innWide, 0.2, -0.05, -30.4, -0.04, 1.16],
    [innTall, 9.6, -0.05, -28.2, -0.14, 1.08],
    [innCozy, 18.2, 0.4, -29.6, -0.32, 1.05],
    [innWide, -19.8, 1.4, -34.5, 0.28, 1.15],
    // West Riverfront Stone Terrace (direct view out 2F West panoramic windows!)
    [innTall, -28.6, 0.05, -10.5, Math.PI / 2 - 0.12, 1.10],
    [innWide, -29.0, 0.05, -1.2, Math.PI / 2 + 0.06, 1.14],
    [innCozy, -28.2, 0.05, 7.6, Math.PI / 2 + 0.16, 1.08],
    // South Elevated Plaza (direct view out 2F South panoramic windows!)
    [innWide, -9.2, 0.34, 22.8, Math.PI - 0.10, 1.08],
    [innTall, 1.2, 0.34, 23.6, Math.PI + 0.05, 1.14],
    [innCozy, 10.6, 0.34, 22.4, Math.PI + 0.18, 1.05],
  ];
  for (const [tpl, bx, by, bz, rotY, sc] of townPlacements) {
    const b = tpl.clone();
    b.position.set(bx, by, bz);
    b.rotation.y = rotY;
    b.scale.setScalar(sc);
    outsideGroup.add(b);
    const townHalo = createSoftGlowHalo(7.6 * sc, 0.28, 0xffaa42);
    townHalo.position.set(bx, by + 3.4 * sc, bz);
    outsideGroup.add(townHalo);
    animated.glowHalos.push({ sprite: townHalo, baseOpacity: 0.28, phase: Math.random() * 6.28 });
  }

  // 10. Three Grand Illuminated Multi-Tier Spirit Pagodas framing the skyline!
  const pagodaTemplate = buildVoxelPagoda();
  for (const [px, py, pz, sc, rotY] of [
    [-16.8, -0.05, -27.2, 1.05, 0.2],
    [16.2, -0.05, -27.4, 0.96, -0.25],
    [-28.8, 0.05, 15.2, 1.0, 0.45],
  ]) {
    const pg = pagodaTemplate.clone();
    pg.position.set(px, py, pz);
    pg.scale.setScalar(sc);
    pg.rotation.y = rotY;
    outsideGroup.add(pg);
    const pHalo = createSoftGlowHalo(9.2 * sc, 0.32, 0xffb347);
    pHalo.position.set(px, py + 5.4 * sc, pz);
    outsideGroup.add(pHalo);
    animated.glowHalos.push({ sprite: pHalo, baseOpacity: 0.32, phase: Math.random() * 6.28 });
  }

  // 11. Sacred Vermilion Torii Gates grounded cleanly at the Bridge Head, West River & South Courtyard!
  const toriiTemplate = buildSacredTorii();
  for (const [tx, ty, tz, rotY, sc] of [
    [0.0, -0.05, -24.5, 0, 1.18],
    [-20.8, -1.16, -4.2, Math.PI / 2, 1.05],
    [-4.8, 0.12, 19.3, Math.PI, 0.96],
  ]) {
    const tr = toriiTemplate.clone();
    tr.position.set(tx, ty, tz);
    tr.rotation.y = rotY;
    tr.scale.setScalar(sc);
    outsideGroup.add(tr);
    const tHalo = createColoredGlowHalo(4.6 * sc, 0.36, 0x3cecff);
    tHalo.position.set(tx, ty + 2.3 * sc, tz);
    outsideGroup.add(tHalo);
    animated.glowHalos.push({ sprite: tHalo, baseOpacity: 0.36, phase: Math.random() * 6.28, isGhostFire: true });
  }

  // 12. Fine-Voxel Cherry Blossom Trees grounded along River Islets, Embankments & Courtyards (all >= 4.5m clear of walls!)
  const fineSakuraTemplate = buildFineSakuraTree();
  const treePositions = [
    [-9.0, -0.32, -15.6, 1.08, 0.2],
    [9.2, -0.32, -15.8, 1.06, -0.7],
    [-25.4, 0.05, -7.8, 1.28, 1.1],
    [-25.6, 0.05, 3.6, 1.24, 2.3],
    [-15.8, -0.30, 13.4, 1.12, 0.5],
    [-6.6, -0.05, -25.4, 1.24, -1.4],
    [7.6, -0.05, -25.2, 1.20, 0.8],
    [-8.6, -0.34, 14.4, 1.18, 1.7],
    [8.2, -0.34, 16.4, 1.16, -0.9],
  ];
  for (const [tx, ty, tz, sc, rotY] of treePositions) {
    const tree = fineSakuraTemplate.clone();
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(sc);
    tree.rotation.y = rotY;
    outsideGroup.add(tree);
  }

  // 13. 34 Vivid Sculpted Yokai Ghost-Fires (百鬼鬼火 / 狐火) with single soft halo for silky fullscreen FPS!
  // 3 palettes: 0 = Ghost Cyan (幽蓝), 1 = Jade Fox-Fire (灵翠), 2 = Mystic Violet (妖紫)
  const ghostFireTpls = buildGhostFireTemplates();
  const spawnGhostFire = ({ x, y, z, scale = 1.0, variant = 0, mode = 'hover', driftR = 1.1, bobH = 0.42, riseSpeed = 0 }) => {
    const tpl = ghostFireTpls[variant % ghostFireTpls.length];
    const root = new THREE.Group();
    root.position.set(x, y, z);

    const flame = tpl.flameMesh.clone();
    flame.scale.setScalar(scale);
    root.add(flame);

    const tail = tpl.tailMesh.clone();
    tail.scale.setScalar(scale);
    root.add(tail);

    const halo = createColoredGlowHalo(2.65 * scale, 0.58, tpl.haloColor);
    halo.position.set(0, 0.32 * scale, 0);
    root.add(halo);

    const phase = Math.random() * Math.PI * 2;
    animated.glowHalos.push({ sprite: halo, baseOpacity: 0.58, phase, isGhostFire: true });

    outsideGroup.add(root);
    animated.ghostFires.push({
      group: root,
      flame,
      tail,
      baseX: x,
      baseY: y,
      baseZ: z,
      baseScale: scale,
      mode,
      driftR,
      bobH,
      riseSpeed,
      minY: y - 1.5,
      maxY: 16.8,
      speed: 0.45 + Math.random() * 0.45,
      phase,
    });
  };

  // Tier A (14 wisps): Scenic Window-Level Drifting Ghost-Fires framing North, West & South 2F panoramic windows!
  const windowGhostSpots = [
    // North Bridge, Sakura & River Vista
    [-10.8, 5.0, -15.6, 1.08, 0], [-5.4, 5.7, -17.0, 0.96, 1], [-1.2, 5.3, -18.2, 1.04, 2],
    [3.8, 4.9, -15.8, 1.00, 0], [9.8, 5.2, -16.6, 0.98, 1],
    // West Moonlit River & Sakura Terrace Vista
    [-14.2, 4.9, -8.8, 1.02, 0], [-17.8, 5.7, -4.4, 1.06, 1], [-14.0, 4.5, 0.2, 0.94, 2],
    [-18.6, 5.3, 4.8, 1.02, 0], [-19.8, 4.1, -6.2, 0.96, 2],
    // South Moss Courtyard & Zen Garden Vista
    [-7.8, 4.8, 13.6, 1.00, 0], [-2.8, 5.5, 15.6, 1.05, 1],
    [2.8, 5.1, 14.6, 1.00, 2], [8.0, 5.0, 15.2, 0.96, 0],
  ];
  for (const [gx, gy, gz, sc, v] of windowGhostSpots) {
    spawnGhostFire({ x: gx, y: gy, z: gz, scale: sc, variant: v, mode: 'hover', driftR: 0.95 + Math.random() * 0.65, bobH: 0.42 + Math.random() * 0.3 });
  }

  // Tier B (10 wisps): High Wandering Sky Ghost-Fires spiraling gently across the moonlit twilight sky!
  for (let i = 0; i < 10; i++) {
    const sector = i % 3;
    let sx, sz;
    if (sector === 0) {
      sx = (Math.random() - 0.5) * 34;
      sz = -16.0 - Math.random() * 18;
    } else if (sector === 1) {
      sx = -15.0 - Math.random() * 17;
      sz = -11 + Math.random() * 23;
    } else {
      sx = -12 + Math.random() * 24;
      sz = 13.0 + Math.random() * 12;
    }
    const sy = 5.0 + Math.random() * 9.8;
    const variant = i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
    spawnGhostFire({
      x: sx,
      y: sy,
      z: sz,
      scale: 0.80 + Math.random() * 0.45,
      variant,
      mode: 'rise',
      driftR: 1.15 + Math.random() * 0.85,
      riseSpeed: 0.16 + Math.random() * 0.22,
    });
  }

  // Tier C (10 wisps): Low River-Skimming & Courtyard Ghost-Fires dancing right above the water & moss!
  const lowGhostSpots = [
    [-8.5, 0.20, -16.2, 0.88, 0], [-3.8, 0.35, -19.0, 0.84, 1], [5.4, 0.22, -16.8, 0.88, 0],
    [10.2, 0.30, -18.8, 0.84, 2], [-18.4, 0.18, -9.2, 0.88, 0], [-19.8, 0.28, -1.6, 0.86, 1],
    [-18.2, 0.20, 5.4, 0.86, 2], [-8.2, 0.85, 13.2, 0.84, 1], [0.8, 0.90, 14.4, 0.86, 0],
    [7.4, 0.88, 14.8, 0.82, 2],
  ];
  for (const [gx, gy, gz, sc, v] of lowGhostSpots) {
    spawnGhostFire({ x: gx, y: gy, z: gz, scale: sc, variant: v, mode: 'hover', driftR: 0.75 + Math.random() * 0.55, bobH: 0.28 + Math.random() * 0.22 });
  }

  // 14. Twinkling Spirit-Wisp Fireflies & High Sakura Petals (batched into InstancedMeshes -> 2 draw calls total!)
  const fireflyGeo = new THREE.BoxGeometry(0.075, 0.075, 0.075);
  const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const fireflyInst = new THREE.InstancedMesh(fireflyGeo, fireflyMat, 30);
  fireflyInst.frustumCulled = false;
  const ffColA = new THREE.Color(0.55, 1.85, 2.0);
  const ffColB = new THREE.Color(0.65, 2.0, 1.35);
  for (let i = 0; i < 30; i++) {
    const isWest = i % 3 === 1;
    const isSouth = i % 3 === 2;
    const fx = isWest ? -10.6 - Math.random() * 7.8 : (Math.random() - 0.5) * 19;
    const fz = isWest ? -9 + Math.random() * 18 : isSouth ? 9.8 + Math.random() * 6.8 : -11.8 - Math.random() * 7.8;
    const fy = 4.0 + Math.random() * 3.2;
    _instDummy.position.set(fx, fy, fz);
    _instDummy.rotation.set(0, 0, 0);
    _instDummy.scale.setScalar(1);
    _instDummy.updateMatrix();
    fireflyInst.setMatrixAt(i, _instDummy.matrix);
    fireflyInst.setColorAt(i, i % 2 === 0 ? ffColA : ffColB);
    animated.fireflies.push({ baseX: fx, baseY: fy, baseZ: fz, phase: Math.random() * 6.28 });
  }
  fireflyInst.instanceMatrix.needsUpdate = true;
  if (fireflyInst.instanceColor) fireflyInst.instanceColor.needsUpdate = true;
  outsideGroup.add(fireflyInst);

  const petalGeo = new THREE.BoxGeometry(0.09, 0.035, 0.09);
  const petalMat = new THREE.MeshBasicMaterial({ color: 0xffb3d1, transparent: true, opacity: 0.85, depthWrite: false });
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, 42);
  petalInst.frustumCulled = false;
  for (let i = 0; i < 42; i++) {
    const isWest = i >= 26;
    const px = isWest ? -10.5 - Math.random() * 10 : -4 + (Math.random() - 0.5) * 24;
    const py = 1.5 + Math.random() * 6.4;
    const pz = isWest ? -9 + Math.random() * 18 : -12.2 - Math.random() * 13;
    _instDummy.position.set(px, py, pz);
    _instDummy.rotation.set(0, 0, 0);
    _instDummy.scale.setScalar(1);
    _instDummy.updateMatrix();
    petalInst.setMatrixAt(i, _instDummy.matrix);
    animated.petals.push({ x: px, y: py, z: pz, rx: Math.random() * 6, ry: Math.random() * 6, speedY: 0.24 + Math.random() * 0.2, driftX: 0.22 + Math.random() * 0.25, phase: Math.random() * 6.28 });
  }
  petalInst.instanceMatrix.needsUpdate = true;
  scene.add(petalInst);

  const rainGeo = new THREE.BoxGeometry(0.04, 0.55, 0.04);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0x99d6ff, transparent: true, opacity: 0.55, depthWrite: false });
  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, 85);
  rainInst.frustumCulled = false;
  rainInst.visible = false;
  for (let i = 0; i < 85; i++) {
    const rx = (Math.random() - 0.5) * 28;
    const ry = Math.random() * 9.0;
    const rz = -11.5 - Math.random() * 14;
    _instDummy.position.set(rx, ry, rz);
    _instDummy.rotation.set(0, 0, 0);
    _instDummy.scale.setScalar(1);
    _instDummy.updateMatrix();
    rainInst.setMatrixAt(i, _instDummy.matrix);
    animated.rainDrops.push({ x: rx, y: ry, z: rz, speed: 9.5 + Math.random() * 3.5 });
  }
  rainInst.instanceMatrix.needsUpdate = true;
  outsideGroup.add(rainInst);
  const setWeather = (mode) => {
    weatherMode = mode;
    rainInst.visible = mode === 'rain';
  };

  // --- BATH TUB FACTORY (Used for 2 Starter Tubs AND Player-Placed Custom DIY Tubs!) ---
  const tubs = [];
  const createBathTub = ({ id, name, x, z, rotY = 0, w = 3.3, d = 2.7, isCold = false, isHerb = false, isLuxury = false, initialHerb = 'yuzu', isCustom = false }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);

    g.add(buildDetailedHinokiTub(w, d, isCold, isLuxury));
    g.add(createContactShadow(w + 0.75, d + 0.75, 0.48));

    const style = HERB_STYLES[isCold ? 'cold' : initialHerb];
    const waterMat = new THREE.MeshStandardMaterial({
      color: style.color,
      emissive: style.emissive,
      emissiveIntensity: style.emissiveIntensity,
      roughness: 0.18,
      metalness: 0.08,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });
    const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.58, 0.16, d - 0.58), waterMat);
    waterMesh.position.set(0, 0.55, 0);
    g.add(waterMesh);

    // Lightweight warm water glow sprite (replaces heavy per-tub PointLight so even 8 tubs stay 60 FPS!)
    const waterHalo = createSoftGlowHalo(Math.max(w, d) * 0.82, isCold ? 0.18 : 0.28, isCold ? 0x66dec8 : style.color);
    waterHalo.position.set(0, 0.95, 0);
    g.add(waterHalo);

    const floaters = [];
    for (let i = 0; i < 6; i++) {
      const f = buildVoxelYuzuFloater();
      f.position.set((Math.random() - 0.5) * (w - 1.15), 0.56, (Math.random() - 0.5) * (d - 1.05));
      f.userData = { phase: Math.random() * 6.28, baseScale: 0.85 + Math.random() * 0.3 };
      g.add(f);
      floaters.push(f);
    }

    const tubSteam = [];
    for (let i = 0; i < 4; i++) {
      const puff = buildVoxelSteamPuff();
      puff.position.set((Math.random() - 0.5) * (w - 0.9), 0.78 + Math.random() * 1.9, (Math.random() - 0.5) * (d - 0.9));
      g.add(puff);
      const entry = { mesh: puff, baseY: 0.72, maxY: 2.8, speed: 0.34 + Math.random() * 0.24, phase: Math.random() * 6.28, isCold };
      tubSteam.push(entry);
      animated.steamCubes.push(entry);
    }

    const hitProxy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 1.25, d + 0.16), new THREE.MeshBasicMaterial({ visible: false }));
    hitProxy.position.set(0, 0.62, 0);
    g.add(hitProxy);

    const rot90 = Math.abs(Math.round(rotY / (Math.PI / 2))) % 2 === 1;
    const effW = rot90 ? d : w;
    const effD = rot90 ? w : d;
    const collider = addCollider(x - effW / 2 - 0.1, x + effW / 2 + 0.1, z - effD / 2 - 0.1, z + effD / 2 + 0.1, isCustom ? 'custom' : 'tub');

    // Compute accessible entryPoint facing toward the central aisle (x=0)
    const entryDirX = x <= 0 ? 1 : -1;
    const entryPoint = new THREE.Vector3(x + entryDirX * (effW / 2 + 0.72), 0, z);

    const tub = {
      id,
      name,
      group: g,
      x,
      z,
      w: effW,
      d: effD,
      isCold,
      isHerb,
      isLuxury,
      isCustom,
      unlocked: true,
      herb: isCold ? 'cold' : initialHerb,
      dirty: false,
      muddyBoss: false,
      scrubProgress: 0,
      occupant: null,
      waterMesh,
      waterMat,
      waterHalo,
      floaters,
      tubSteam,
      entryPoint,
      soakPoint: new THREE.Vector3(x, 0.14, z),
      hitProxy,
      collider,
    };

    const inter = { mesh: hitProxy, type: 'tub', id, data: tub };
    interactables.push(inter);
    tub._interactable = inter;
    tubs.push(tub);
    applyTubVisual(tub);
    return tub;
  };

  const applyTubVisual = (tub) => {
    const key = tub.muddyBoss ? 'muddyBoss' : tub.dirty ? 'dirty' : tub.isCold ? 'cold' : tub.herb;
    const st = HERB_STYLES[key] || HERB_STYLES.clear;
    tub.waterMat.color.setHex(st.color);
    tub.waterMat.emissive.setHex(st.emissive);
    tub.waterMat.emissiveIntensity = st.emissiveIntensity;
    if (tub.waterHalo) {
      tub.waterHalo.material.color.setHex(tub.isCold ? 0x66dec8 : st.color);
      tub.waterHalo.material.opacity = tub.muddyBoss || tub.dirty ? 0.04 : tub.isCold ? 0.18 : 0.28;
    }

    tub.floaters.forEach((f) => {
      f.visible = key === 'yuzu' || key === 'sakura' || key === 'mugwort' || key === 'elixir' || key === 'dirty' || key === 'muddyBoss';
      f.scale.setScalar(key === 'yuzu' ? f.userData.baseScale : 0.65);
    });
  };

  // Barebones Starter: ONLY 2 Core Starter Tubs (rest of hall & foyer wide open for player DIY!)
  createBathTub({ id: 'tub1', name: '1号木汤池', x: -5.6, z: 2.8, w: 3.4, d: 2.7, isCold: false, initialHerb: 'yuzu' });
  createBathTub({ id: 'tub2', name: '2号清凉冷泉池', x: -5.6, z: -1.6, w: 3.2, d: 2.6, isCold: true, initialHerb: 'cold' });

  // --- EXQUISITE RECEPTION COUNTER (With Waving Maneki-Neko + Tabletop Placement Surface!) ---
  const receptionGroup = new THREE.Group();
  receptionGroup.position.set(4.8, 0, -8.2);
  scene.add(receptionGroup);
  receptionGroup.add(buildDetailedCounter(2.55, 1.12, 0.96));
  receptionGroup.add(createContactShadow(3.15, 1.72, 0.45));

  // Invisible tabletop raycast surface so Daruma/Maneki-Neko can be placed right on the desk!
  const receptionTop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.04, 1.12), new THREE.MeshBasicMaterial({ visible: false }));
  receptionTop.position.set(0, 1.0, 0);
  receptionTop.userData.surfaceType = 'table';
  receptionGroup.add(receptionTop);

  const coinGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.35, 0.35), toneMapped: false });

  const deskProps = buildReceptionDeskProps();
  deskProps.position.set(0, 0.99, 0);
  receptionGroup.add(deskProps);

  const recLampHalo = createSoftGlowHalo(1.3, 0.35, 0xffaa44);
  recLampHalo.position.set(-1.05, 1.18, -0.28);
  receptionGroup.add(recLampHalo);
  animated.glowHalos.push({ sprite: recLampHalo, baseOpacity: 0.35, phase: 2.3 });

  const nekoRig = buildAnimatedManekiNeko();
  nekoRig.group.position.set(0.66, 0.99, 0.06);
  nekoRig.group.rotation.y = -0.32;
  receptionGroup.add(nekoRig.group);
  addCollider(3.4, 6.2, -8.9, -7.5);

  // 3D Souvenir Trophy Display Shelf behind Reception Counter
  const souvenirShelf = buildSouvenirDisplayShelf();
  souvenirShelf.group.position.set(8.45, 0, -8.2);
  souvenirShelf.group.rotation.y = -Math.PI / 2;
  scene.add(souvenirShelf.group);
  const unlockSouvenirVisual = (yokaiId, withBurst = true) => {
    const mesh = souvenirShelf.trophies[yokaiId];
    if (!mesh || mesh.visible) return;
    mesh.visible = true;
    if (withBurst) spawnScrubBubbles(8.1, 1.4, -8.2, 0xffe066, 14);
  };

  // --- SERVICE COUNTER (4 Herbal Slots, Towels, Milk, Dango, Matcha) ---
  const serviceGroup = new THREE.Group();
  serviceGroup.position.set(7.75, 0, 2.8);
  scene.add(serviceGroup);
  const serviceCounter = buildDetailedCounter(5.85, 1.48, 0.96);
  serviceCounter.rotation.y = Math.PI / 2;
  serviceGroup.add(serviceCounter);
  serviceGroup.add(createContactShadow(2.1, 6.4, 0.45));
  addCollider(6.9, 9.0, -0.25, 5.85);

  const cabinet = buildDetailedApothecaryCabinet();
  cabinet.position.set(0.95, 0, 0.2);
  serviceGroup.add(cabinet);

  const deskLantern = buildVoxelLantern(0.58, 11);
  deskLantern.position.set(-0.38, 1.0, -2.65);
  serviceGroup.add(deskLantern);
  const deskHalo = createSoftGlowHalo(1.6, 0.45, 0xffa63d);
  deskHalo.position.set(-0.38, 1.25, -2.65);
  serviceGroup.add(deskHalo);
  animated.glowHalos.push({ sprite: deskHalo, baseOpacity: 0.45, phase: 1.7 });

  const createOutOfStockSprite = (label) => {
    const c = document.createElement('canvas');
    c.width = 220;
    c.height = 72;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(42, 16, 12, 0.92)';
    ctx.strokeStyle = '#ff914d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 8, 208, 56, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe59e';
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 110, 37);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(0.86, 0.28, 1);
    sp.position.set(0, 0.72, 0);
    sp.visible = false;
    return sp;
  };

  const addPickupStation = (zLocal, itemId, label, buildVisualFn, skillBrew = false) => {
    const sg = new THREE.Group();
    sg.position.set(-0.2, 0.99, zLocal);
    // Keep base tray always visible; itemVisual holds the consumable stack that disappears when empty!
    const baseTray = createBox(0.64, 0.04, 0.62, 0x5c3318, 0, 0.02, 0);
    sg.add(baseTray);
    const itemVisual = new THREE.Group();
    buildVisualFn(itemVisual);
    sg.add(itemVisual);

    const emptySprite = createOutOfStockSprite(itemId === 'towel' ? '🧺 需重叠毛巾' : '📦 缺货 · 点补货');
    sg.add(emptySprite);
    animated.emptyBadges.push({ sprite: emptySprite, baseY: 0.72, phase: zLocal * 1.3 });

    const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.76, 0.72), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.set(0, 0.26, 0);
    sg.add(proxy);
    serviceGroup.add(sg);
    stationVisuals.set(itemId, { group: sg, itemVisual, emptySprite });
    interactables.push({ mesh: proxy, type: skillBrew ? 'brew' : 'pickup', id: itemId, label, data: { itemId, label, skillBrew } });
  };

  const setStationStockVisual = (itemId, stock, max) => {
    const rec = stationVisuals.get(itemId);
    if (!rec) return;
    const hasStock = stock > 0;
    rec.itemVisual.visible = hasStock;
    // Slight subtle vertical scale cue as stack gets low (stays clearly visible down to 1 item!)
    if (hasStock) {
      const ratio = Math.max(0.62, 0.55 + 0.45 * (stock / Math.max(1, max)));
      rec.itemVisual.scale.set(1, ratio, 1);
    }
    rec.emptySprite.visible = !hasStock;
  };

  addPickupStation(-2.22, 'yuzu', '拿取「柚子药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0xffbe0b, 0x48b538); m.rotation.y = -Math.PI / 2; sg.add(m);
  });
  addPickupStation(-1.54, 'mugwort', '拿取「艾草药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0x45b846, 0x28782d); m.rotation.y = -Math.PI / 2; sg.add(m);
  });
  addPickupStation(-0.86, 'sakura', '拿取「樱花药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0xff87b8, 0xffe066); m.rotation.y = -Math.PI / 2; sg.add(m);
  });
  addPickupStation(-0.14, 'elixir', '按住精准调配「秘制神明汤」', (sg) => {
    const m = buildVoxelTokenOnTray(0xa95eff, 0xffe066); m.rotation.y = -Math.PI / 2; sg.add(m);
  }, true);
  addPickupStation(0.62, 'towel', '拿取「热毛巾」', (sg) => {
    const tg = new VoxelGrid();
    for (let layer = 0; layer < 4; layer++) {
      tg.roundBox(-8, layer * 3, -6, 8, layer * 3 + 2, 6, layer % 2 ? 0xf5efe6 : 0xffffff);
    }
    sg.add(tg.compile({ voxelSize: 0.034, roughness: 0.9 }));
  });
  addPickupStation(1.34, 'milk', '拿取「冰牛奶」', (sg) => {
    const mg = new VoxelGrid();
    mg.roundBox(-9, 0, -9, 9, 1, 9, 0x78441f);
    for (const [mx, mz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      mg.cylinder(mx, 2, 11, mz, 2.4, 2.4, 0xf5f9ff);
      mg.cylinder(mx, 12, 14, mz, 1.5, 1.5, 0xd8e8ff);
      mg.cylinder(mx, 15, 16, mz, 1.8, 1.8, 0xe6353b);
    }
    sg.add(mg.compile({ voxelSize: 0.032, roughness: 0.35 }));
  });
  addPickupStation(2.04, 'dango', '拿取「三色团子」', (sg) => {
    const dg = new VoxelGrid();
    dg.roundBox(-9, 0, -9, 9, 1, 9, 0x78441f);
    for (const sz of [-4, 4]) {
      dg.box(-8, 4, sz, 8, 4, sz, 0xc79252);
      dg.ellipsoid(-5, 4, sz, 2.4, 2.3, 2.4, 0xff85b3);
      dg.ellipsoid(0, 4, sz, 2.4, 2.3, 2.4, 0xfff8e7);
      dg.ellipsoid(5, 4, sz, 2.4, 2.3, 2.4, 0x78c94b);
    }
    sg.add(dg.compile({ voxelSize: 0.032, roughness: 0.55 }));
  });
  addPickupStation(2.68, 'matcha', '按住精准现沏「热抹茶」', (sg) => {
    const matchaSet = buildDetailedMatchaAndLantern(); matchaSet.rotation.y = Math.PI / 2; sg.add(matchaSet);
  }, true);

  // --- STONE BRICK BOILER FURNACE ---
  const boilerGroup = new THREE.Group();
  boilerGroup.position.set(7.7, 0, -3.2);
  scene.add(boilerGroup);
  boilerGroup.add(buildVoxelBoilerFurnace());
  boilerGroup.add(createContactShadow(2.9, 3.1, 0.50));

  for (let i = 0; i < 7; i++) {
    const fc = createBox(
      0.18,
      0.26,
      0.18,
      new THREE.MeshBasicMaterial({ color: i % 2 ? new THREE.Color(2.2, 1.35, 0.28) : new THREE.Color(2.2, 0.58, 0.14), toneMapped: false }),
      -0.78,
      0.56 + Math.random() * 0.35,
      (Math.random() - 0.5) * 0.72
    );
    boilerGroup.add(fc);
    animated.fireCubes.push({ mesh: fc, baseY: fc.position.y, phase: Math.random() * 6.28 });
  }
  const fireHalo = createSoftGlowHalo(3.4, 0.48, 0xff6e1a);
  fireHalo.position.set(-1.15, 0.9, 0);
  boilerGroup.add(fireHalo);
  animated.glowHalos.push({ sprite: fireHalo, baseOpacity: 0.48, phase: 3.1 });

  const clogSmokeGroup = new THREE.Group();
  clogSmokeGroup.visible = false;
  boilerGroup.add(clogSmokeGroup);
  const smokeMat = getVoxelMaterial(0x2e2a28, { transparent: true, opacity: 0.72, roughness: 1 });
  for (let i = 0; i < 6; i++) {
    const sm = createBox(0.32, 0.32, 0.32, smokeMat, -1.05, 0.8 + i * 0.42, (Math.random() - 0.5) * 0.45);
    clogSmokeGroup.add(sm);
    animated.clogSmoke.push({ mesh: sm, phase: i * 1.1 });
  }
  const setBoilerClogged = (clogged) => {
    boilerCloggedVisual = clogged;
    clogSmokeGroup.visible = clogged;
  };

  const boilerLight = new THREE.PointLight(0xff6214, 8.2, 13.5, 1.35);
  boilerLight.position.set(-1.35, 1.1, 0);
  boilerGroup.add(boilerLight);

  boilerGroup.add(createBox(0.74, 0.48, 0.74, 0x4a2a14, -1.25, 0.24, 1.12));
  for (let i = 0; i < 6; i++) {
    boilerGroup.add(
      createBox(
        0.18,
        0.16,
        0.18,
        i < 2
          ? new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.72, 0.18), toneMapped: false })
          : getVoxelMaterial(0x262129, { roughness: 0.9 }),
        -1.25 + (Math.random() - 0.5) * 0.38,
        0.54 + (i % 2) * 0.08,
        1.12 + (Math.random() - 0.5) * 0.38
      )
    );
  }
  addCollider(6.6, 9.0, -4.55, -1.9);

  const boilerProxy = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.9), new THREE.MeshBasicMaterial({ visible: false }));
  boilerProxy.position.set(-0.35, 1.1, 0.15);
  boilerGroup.add(boilerProxy);
  interactables.push({ mesh: boilerProxy, type: 'boiler', id: 'boiler', label: '往锅炉添煤升温', data: { group: boilerGroup, light: boilerLight } });

  // =========================================================================
  // 2ND FLOOR「百鬼食堂」LOW-COUNTER OPEN IZAKAYA KITCHEN (y = FLOOR2_Y)
  // Low 0.66m Teppanyaki-height counter so player comfortably looks DOWN into every stove!
  // =========================================================================
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(7.75, FLOOR2_Y, -0.1);
  secondFloorGroup.add(kitchenGroup);

  // Low, inviting timber open-kitchen counter (0.66m tall — clear ~42° downward chef view!)
  const kitchenCounter = buildDetailedCounter(8.4, 1.44, 0.66);
  kitchenCounter.rotation.y = Math.PI / 2;
  kitchenGroup.add(kitchenCounter);
  addCollider(6.95, 9.0, -4.45, 4.25, 'kitchen2', 2);

  // Single broad warm overhead kitchen stove light covering all 6 low stations cleanly!
  const kitchenOverheadLight = new THREE.PointLight(0xffcb80, 7.2, 13.5, 1.25);
  kitchenOverheadLight.position.set(-0.75, 2.35, 0);
  kitchenOverheadLight.visible = false;
  kitchenGroup.add(kitchenOverheadLight);

  // High Overhead wooden Izakaya canopy beam + glowing red Noren curtains (NO front pillars!)
  kitchenGroup.add(createBox(0.28, 0.22, 8.6, darkTimberMat, -0.68, 2.98, 0));
  const norenMat = getVoxelMaterial(0xb8291e, { roughness: 0.85 });
  const norenTrim = getVoxelMaterial(0xffe194, { roughness: 0.6 });
  for (let nz = -3.5; nz <= 3.5; nz += 1.4) {
    kitchenGroup.add(createBox(0.06, 0.56, 1.15, norenMat, -0.68, 2.62, nz));
    kitchenGroup.add(createBox(0.08, 0.07, 1.15, norenTrim, -0.68, 2.34, nz));
  }
  // Wooden menu signboard hanging high above kitchen
  const menuCanvas = document.createElement('canvas');
  menuCanvas.width = 512;
  menuCanvas.height = 128;
  const mctx = menuCanvas.getContext('2d');
  mctx.fillStyle = '#3b1c10';
  mctx.strokeStyle = '#ebb14d';
  mctx.lineWidth = 8;
  mctx.fillRect(4, 4, 504, 120);
  mctx.strokeRect(4, 4, 504, 120);
  mctx.fillStyle = '#ffe599';
  mctx.font = 'bold 46px "Microsoft YaHei", serif';
  mctx.textAlign = 'center';
  mctx.fillText('🏮 百 鬼 食 堂 · 现 烤 现 炒 🏮', 256, 80);
  const menuTex = new THREE.CanvasTexture(menuCanvas);
  menuTex.colorSpace = THREE.SRGBColorSpace;
  const menuBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.88),
    new THREE.MeshBasicMaterial({ map: menuTex })
  );
  menuBoard.position.set(-0.75, 3.36, 0);
  menuBoard.rotation.y = -Math.PI / 2;
  kitchenGroup.add(menuBoard);

  // Floating 3D live cooking progress badge right above each stove (clear, zero eye strain!)
  const createCookStatusBadge = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(1.18, 0.35, 1);
    sprite.position.set(0, 0.72, 0);
    sprite.visible = false;
    return { canvas, ctx, tex, sprite, lastKey: '', baseY: 0.72, pulse: false };
  };

  const setCookBadge = (dishId, opts) => {
    const b = animated.cookBadges.get(dishId);
    if (!b) return;
    if (!opts || !opts.visible) {
      b.sprite.visible = false;
      b.pulse = false;
      b.lastKey = '';
      return;
    }
    b.sprite.visible = true;
    b.pulse = Boolean(opts.pulse);
    const pct = Math.max(0, Math.min(1, opts.progress ?? 0));
    const qPct = Math.round(pct * 25);
    const border = opts.border || '#ffbe4d';
    const barColor = opts.barColor || border;
    const key = `${opts.text}|${qPct}|${border}|${barColor}`;
    if (key === b.lastKey) return;
    b.lastKey = key;

    const { ctx, canvas } = b;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(32, 16, 10, 0.92)';
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.text || '', canvas.width / 2, 37);

    // Crisp progress bar underneath text
    const bx = 26, by = 64, bw = canvas.width - 52, bh = 14;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 7);
    ctx.fill();
    if (pct > 0.01) {
      ctx.fillStyle = barColor;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(12, bw * pct), bh, 7);
      ctx.fill();
    }
    b.tex.needsUpdate = true;
  };

  // Helper to add a 2F Kitchen Cooking Station (front-aligned on the low 0.66m counter!)
  const addKitchenStation = (zLocal, dishId, kind, label, buildStationFn) => {
    const sg = new THREE.Group();
    sg.position.set(-0.34, 0.67, zLocal); // Pulled close to front edge & low for clear top-down view!
    const itemVisual = new THREE.Group();
    buildStationFn(sg, itemVisual);
    sg.add(itemVisual);

    const emptySprite = createOutOfStockSprite('📦 食材缺货 · 点进货');
    emptySprite.position.set(0, 0.62, 0);
    sg.add(emptySprite);
    animated.emptyBadges.push({ sprite: emptySprite, baseY: 0.62, phase: zLocal * 1.7 + 2.0 });

    const cookBadge = createCookStatusBadge();
    sg.add(cookBadge.sprite);
    animated.cookBadges.set(dishId, cookBadge);

    const proxy = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.85, 1.08), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.set(0.08, 0.30, 0);
    sg.add(proxy);
    kitchenGroup.add(sg);
    stationVisuals.set(dishId, { group: sg, itemVisual, emptySprite });
    interactables.push({
      mesh: proxy,
      type: 'cook',
      id: dishId,
      label,
      data: { dishId, kind, label, worldPos: new THREE.Vector3(7.41, FLOOR2_Y + 0.86, -0.1 + zLocal) },
    });
  };

  // Build detailed 3D live voxel fish / eel fillet for charcoal grilling (clearly flips 180° & glazes!)
  const buildLiveGrillDishGroup = (dishId) => {
    const liveGroup = new THREE.Group();
    const rawMat = new THREE.MeshStandardMaterial({
      color: dishId === 'eel' ? 0xeaa282 : 0xa9becf,
      emissive: 0x3b1506,
      emissiveIntensity: 0.32,
      roughness: 0.45,
    });
    const glazeMat = new THREE.MeshStandardMaterial({
      color: dishId === 'eel' ? 0xb04312 : 0xc47b2b,
      emissive: 0x521d06,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.12,
    });
    const searMat = new THREE.MeshStandardMaterial({ color: 0x451b09, roughness: 0.65 });

    if (dishId === 'eel') {
      // Split butterflied kabayaki eel fillet + 2 bamboo skewers poking out!
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.34), rawMat);
      liveGroup.add(body);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.22), rawMat);
      tail.position.set(0.26, 0, 0);
      liveGroup.add(tail);
      // Bamboo skewers
      for (const sz of [-0.09, 0.09]) {
        liveGroup.add(createBox(0.68, 0.025, 0.025, 0xd9b37c, 0.04, 0, sz));
      }
      // Glossy caramel-glazed underside (flips up to top when flipped!)
      const glazeTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.31), glazeMat);
      glazeTop.position.set(0, -0.045, 0);
      liveGroup.add(glazeTop);
      for (const gx of [-0.14, 0, 0.14]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.33), searMat);
        bar.position.set(gx, -0.056, 0);
        liveGroup.add(bar);
      }
    } else {
      // Slender whole Japanese saury fish (body + forked tail + dorsal fin + grill marks!)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.085, 0.19), rawMat);
      liveGroup.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.15), rawMat);
      head.position.set(-0.30, 0, 0);
      liveGroup.add(head);
      const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.07), rawMat);
      tail1.position.set(0.32, 0, 0.06);
      tail1.rotation.y = 0.4;
      liveGroup.add(tail1);
      const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.07), rawMat);
      tail2.position.set(0.32, 0, -0.06);
      tail2.rotation.y = -0.4;
      liveGroup.add(tail2);
      // Crispy golden seared side (flips up on top!)
      const glazeSide = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.03, 0.17), glazeMat);
      glazeSide.position.set(0, -0.046, 0);
      liveGroup.add(glazeSide);
      for (const gx of [-0.16, -0.04, 0.08, 0.18]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.19), searMat);
        bar.position.set(gx, -0.056, 0);
        liveGroup.add(bar);
      }
    }
    return { liveGroup, liveMat: rawMat, glazeMat };
  };

  // Build Low-Profile Open Charcoal Hibachi Grill (clear top-down view of embers & sizzling fish!)
  const buildCharcoalGrillStation = (dishId, sg, itemVisual) => {
    // Sleek low stone-iron hibachi frame (only 0.16m high!)
    sg.add(createBox(0.76, 0.15, 0.84, 0x2c2524, 0, 0.075, 0));
    sg.add(createBox(0.64, 0.06, 0.72, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.65, 0.14), toneMapped: false }), 0, 0.145, 0));
    // Flickering mini charcoal flames right under grate
    const flames = [];
    for (let i = 0; i < 3; i++) {
      const fl = createBox(
        0.10,
        0.09,
        0.10,
        new THREE.MeshBasicMaterial({ color: i === 1 ? new THREE.Color(2.3, 1.4, 0.28) : new THREE.Color(2.2, 0.58, 0.12), toneMapped: false }),
        (i - 1) * 0.16,
        0.17,
        (i === 1 ? 0.06 : -0.06)
      );
      sg.add(fl);
      flames.push(fl);
    }
    // Iron grill grate bars at y = 0.185m
    for (let gx = -0.27; gx <= 0.28; gx += 0.135) {
      sg.add(createBox(0.028, 0.024, 0.74, 0x525259, gx, 0.185, 0));
    }
    // Soft glowing ember halo right over the charcoal grate (zero PointLight shader cost!)
    const grillHalo = createSoftGlowHalo(1.15, 0.32, 0xff7a24);
    grillHalo.position.set(0, 0.32, 0);
    sg.add(grillHalo);

    // Raw supply plate neatly tucked on the BACK prep ledge (x = +0.55) so it NEVER blocks the grill!
    sg.add(createBox(0.38, 0.04, 0.56, 0x5c341a, 0.55, 0.02, 0));
    const trayDish = buildServedDishMesh(dishId);
    trayDish.scale.setScalar(0.62);
    trayDish.position.set(0.55, 0.06, 0);
    itemVisual.add(trayDish);

    // Live sizzling voxel fish/eel sitting cleanly right on top of the charcoal grate!
    const { liveGroup, liveMat, glazeMat } = buildLiveGrillDishGroup(dishId);
    liveGroup.position.set(0, 0.24, 0);
    liveGroup.visible = false;
    sg.add(liveGroup);
    animated.grillSlots.set(dishId, {
      liveMesh: liveGroup,
      liveMat,
      glazeMat,
      flames,
      state: 'idle',
      targetRotX: 0,
      flipHop: 0,
      baseY: 0.24,
      worldPos: sg.position.clone(),
    });
  };

  addKitchenStation(-3.35, 'eel', 'grill', '炭火烤制「蒲烧鳗鱼」（需翻面刷酱）', (sg, iv) => buildCharcoalGrillStation('eel', sg, iv));
  addKitchenStation(-2.05, 'fish', 'grill', '炭火烤制「盐烤秋刀鱼」（需翻面刷酱）', (sg, iv) => buildCharcoalGrillStation('fish', sg, iv));

  // Station 3: Low Open Cast-Iron Ramen Wok (clear downward view straight into bubbling golden broth!)
  addKitchenStation(-0.72, 'ramen', 'pot', '下锅翻炒颠勺煮「妖怪豚骨拉面」', (sg, iv) => {
    // Low cast-iron rimmed open pot (only 0.20m tall so player looks right inside!)
    sg.add(createBox(0.78, 0.16, 0.78, 0x3b2c26, 0, 0.08, 0));
    sg.add(createBox(0.78, 0.07, 0.07, 0x52392c, 0, 0.19, -0.355));
    sg.add(createBox(0.78, 0.07, 0.07, 0x52392c, 0, 0.19, 0.355));
    sg.add(createBox(0.07, 0.07, 0.68, 0x52392c, -0.355, 0.19, 0));
    sg.add(createBox(0.07, 0.07, 0.68, 0x52392c, 0.355, 0.19, 0));
    // Glowing rich tonkotsu golden broth surface at y = 0.18m
    const broth = createBox(0.64, 0.05, 0.64, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.15, 0.45), toneMapped: false }), 0, 0.18, 0);
    sg.add(broth);
    // Live burner glow rim underneath pot when cooking!
    const flameRing = createBox(0.82, 0.05, 0.82, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.62, 0.12), toneMapped: false }), 0, 0.025, 0);
    flameRing.visible = false;
    sg.add(flameRing);
    // Ingredient stock bowl tucked cleanly on the back prep ledge (never covers the pot!)
    sg.add(createBox(0.38, 0.04, 0.56, 0x5c341a, 0.55, 0.02, 0));
    const bowl = buildServedDishMesh('ramen');
    bowl.scale.setScalar(0.65);
    bowl.position.set(0.55, 0.05, 0);
    iv.add(bowl);
    // Live swirling chunky ramen ingredients + wooden stirring ladle!
    const stirGroup = new THREE.Group();
    stirGroup.position.set(0, 0.22, 0);
    stirGroup.visible = false;
    stirGroup.add(createBox(0.30, 0.08, 0.26, 0xffe07d, -0.05, 0.03, 0.04)); // wavy golden noodles
    stirGroup.add(createBox(0.16, 0.06, 0.16, 0xd15d43, 0.14, 0.05, -0.09)); // glazed chashu pork
    stirGroup.add(createBox(0.13, 0.06, 0.13, 0xfff7e0, -0.14, 0.05, -0.12)); // egg white
    stirGroup.add(createBox(0.07, 0.07, 0.07, 0xff9f1a, -0.14, 0.06, -0.12)); // soft yolk
    stirGroup.add(createBox(0.11, 0.05, 0.11, 0xffa6c9, 0.10, 0.05, 0.14)); // pink narutomaki
    const ladle = new THREE.Group();
    ladle.add(createBox(0.055, 0.42, 0.055, 0x9c5a2b, 0.18, 0.22, 0.15));
    ladle.add(createBox(0.16, 0.045, 0.16, 0x733e1b, 0.12, 0.03, 0.10));
    ladle.rotation.z = -0.38;
    stirGroup.add(ladle);
    sg.add(stirGroup);
    animated.potSlots.set('ramen', { stirGroup, broth, flameRing, active: false, stirs: 0, tossAnim: 0, worldPos: sg.position.clone() });
    for (let i = 0; i < 3; i++) {
      const puff = buildVoxelSteamPuff();
      puff.position.set((i - 1) * 0.14, 0.28 + i * 0.26, 0);
      sg.add(puff);
      animated.steamCubes.push({ mesh: puff, baseY: 0.28, maxY: 1.45, speed: 0.38, phase: i * 2.1, isCold: false });
    }
  });

  // Station 4: Low Brass Partitioned Oden Pot (look straight down into all 4 simmering sections!)
  addKitchenStation(0.62, 'oden', 'pot', '下锅搅炖翻煮「暖胃关东煮」', (sg, iv) => {
    sg.add(createBox(0.76, 0.15, 0.76, 0x8a5228, 0, 0.075, 0));
    const broth = createBox(0.64, 0.05, 0.64, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.98, 0.34), toneMapped: false }), 0, 0.16, 0);
    sg.add(broth);
    sg.add(createBox(0.64, 0.07, 0.035, 0x593216, 0, 0.18, 0));
    sg.add(createBox(0.035, 0.07, 0.64, 0x593216, 0, 0.18, 0));
    const flameRing = createBox(0.80, 0.045, 0.80, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.62, 0.14), toneMapped: false }), 0, 0.022, 0);
    flameRing.visible = false;
    sg.add(flameRing);
    // Stock tray on back prep ledge
    sg.add(createBox(0.38, 0.04, 0.56, 0x5c341a, 0.55, 0.02, 0));
    const odenMesh = buildServedDishMesh('oden');
    odenMesh.scale.setScalar(0.65);
    odenMesh.position.set(0.55, 0.05, 0);
    iv.add(odenMesh);
    // Live chunky oden pieces + bamboo skewers & ladle!
    const stirGroup = new THREE.Group();
    stirGroup.position.set(0, 0.20, 0);
    stirGroup.visible = false;
    stirGroup.add(createBox(0.17, 0.09, 0.17, 0xf2e4c4, -0.15, 0.04, -0.14)); // daikon radish
    stirGroup.add(createBox(0.14, 0.09, 0.14, 0xe8b074, 0.15, 0.04, 0.14)); // chikuwa roll
    stirGroup.add(createBox(0.15, 0.08, 0.15, 0x6e6761, -0.14, 0.04, 0.15)); // konjac triangle
    stirGroup.add(createBox(0.13, 0.09, 0.13, 0xf0d29c, 0.15, 0.04, -0.14)); // braised egg
    const ladle = new THREE.Group();
    ladle.add(createBox(0.05, 0.38, 0.05, 0x9c5a2b, 0.16, 0.20, -0.14));
    ladle.rotation.z = -0.34;
    stirGroup.add(ladle);
    sg.add(stirGroup);
    animated.potSlots.set('oden', { stirGroup, broth, flameRing, active: false, stirs: 0, tossAnim: 0, worldPos: sg.position.clone() });
  });

  // Station 5: Wide Bright Hinoki Sushi Cutting Board + Live Slicing Cucumber & Animated Chef Knife!
  addKitchenStation(1.94, 'sushi', 'board', '快切 3 刀再卷制「河童黄瓜寿司」', (sg, iv) => {
    sg.add(createBox(0.68, 0.08, 0.86, 0xdca563, 0, 0.04, 0)); // bright thick hinoki cutting board
    // Back prep plate with stock preview
    sg.add(createBox(0.38, 0.04, 0.56, 0x5c341a, 0.55, 0.02, 0));
    const su = buildServedDishMesh('sushi');
    su.scale.setScalar(0.68);
    su.position.set(0.55, 0.05, 0);
    iv.add(su);

    // Live nori sheet + white rice strip + 4-piece sliceable cucumber right in center of board!
    const prepGroup = new THREE.Group();
    prepGroup.position.set(0.04, 0.085, 0);
    prepGroup.add(createBox(0.38, 0.015, 0.62, 0x1d331d, 0, 0.008, 0)); // dark green nori sheet
    prepGroup.add(createBox(0.28, 0.032, 0.54, 0xfaf5e8, 0, 0.025, 0)); // fluffy white sushi rice
    const chunks = [];
    for (let k = 0; k < 4; k++) {
      const ch = new THREE.Group();
      ch.add(createBox(0.11, 0.085, 0.115, 0x3ba832, 0, 0.05, 0)); // dark green skin
      ch.add(createBox(0.08, 0.088, 0.085, 0xa8e878, 0, 0.052, 0)); // bright crispy core
      ch.position.set(0, 0.02, (k - 1.5) * 0.12);
      prepGroup.add(ch);
      chunks.push(ch);
    }
    sg.add(prepGroup);

    // Gleaming Japanese steel sushi knife hovering ready to chop down!
    const knifeGroup = new THREE.Group();
    knifeGroup.position.set(-0.18, 0.12, 0.0);
    knifeGroup.add(createBox(0.14, 0.028, 0.44, 0xe4eef7, 0, 0, 0.10)); // bright steel blade
    knifeGroup.add(createBox(0.075, 0.055, 0.18, 0x452210, 0, 0, -0.18)); // wooden handle
    sg.add(knifeGroup);
    animated.sushiBoard = { knifeGroup, chunks, chopAnim: 0, hits: 0 };
  });

  // Station 6: Low Copper Sakura Sake Water-Bath Warmer (watch porcelain flask steam!)
  addKitchenStation(3.24, 'sake', 'sake', '按住控温热「樱花清酒」', (sg, iv) => {
    sg.add(createBox(0.68, 0.17, 0.68, 0x9e532b, 0, 0.085, 0));
    sg.add(createBox(0.56, 0.05, 0.56, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 0.85, 0.96), toneMapped: false }), 0, 0.17, 0));
    // Live warming tokkuri flask right inside the pink sakura water bath!
    const flask = buildServedDishMesh('sake');
    flask.scale.setScalar(0.95);
    flask.position.set(0, 0.18, 0);
    sg.add(flask);
    animated.sakeSlot = { flask, baseY: 0.18, warming: false, worldPos: sg.position.clone() };
    // Stock preview on back prep ledge
    sg.add(createBox(0.38, 0.04, 0.56, 0x5c341a, 0.55, 0.02, 0));
    const sk = buildServedDishMesh('sake');
    sk.scale.setScalar(0.62);
    sk.position.set(0.55, 0.05, 0);
    iv.add(sk);
  });

  // =========================================================================
  // 2F DISHWASHING SINK STATION (二楼洗碗池 · 脏碗堆 + 净碗架 + 铜龙头 + 漂浮状态牌!)
  // Seamlessly extends the East kitchen line at (x=7.65, z=5.45), wide clear floor in front!
  // =========================================================================
  const sinkGroup = new THREE.Group();
  sinkGroup.position.set(7.65, FLOOR2_Y, 5.45);
  secondFloorGroup.add(sinkGroup);
  addCollider(6.88, 8.6, 4.55, 6.35, 'dishSink2', 2);

  // Sculpted timber & granite dishwashing basin + curved brass faucet
  const sinkGrid = new VoxelGrid();
  const sDark = 0x452210, sWood = 0x7d4522, sStone = 0x807a74, sStoneIn = 0x5c5854;
  const sBrass = 0xd9a134, sWater = 0x5ce6e6, sFoam = 0xe8fdff;
  // Cabinet base (1.40m x 1.72m x 0.68m -> vs = 0.045)
  sinkGrid.box(-15, 0, -19, 15, 13, 19, sWood);
  sinkGrid.box(-16, 0, -20, 16, 2, 20, sDark);
  sinkGrid.box(-16, 13, -20, 16, 15, 20, sDark);
  for (let z = -17; z <= 17; z += 4) sinkGrid.box(-16, 3, z, -16, 12, z, sDark);
  // Granite sink basin recessed in center-left (z = -15..4)
  sinkGrid.box(-13, 14, -15, 11, 17, 4, sStone);
  sinkGrid.clearBox(-10, 12, -12, 8, 18, 1);
  sinkGrid.box(-10, 11, -12, 8, 12, 1, sStoneIn);
  sinkGrid.box(-10, 13, -12, 8, 14, 1, sWater, true); // shimmering soapy water!
  // Soapy foam bubbles floating on basin water
  sinkGrid.box(-8, 15, -10, -5, 15, -7, sFoam, true);
  sinkGrid.box(2, 15, -5, 5, 15, -2, sFoam, true);
  sinkGrid.box(-4, 15, -3, -2, 15, -1, sFoam, true);
  // Curved brass gooseneck faucet rising from the back of the basin!
  sinkGrid.box(8, 17, -7, 10, 26, -5, sBrass);
  sinkGrid.box(1, 25, -7, 10, 27, -5, sBrass);
  sinkGrid.box(1, 22, -7, 3, 25, -5, sBrass);
  // Wooden drying rack shelf on the right side (z = 6..18) for clean bowls!
  sinkGrid.box(-12, 15, 6, 12, 16, 18, 0xa86a34);
  sinkGrid.box(10, 16, 6, 12, 27, 8, sDark);
  sinkGrid.box(10, 16, 16, 12, 27, 18, sDark);
  sinkGrid.box(4, 24, 6, 12, 25, 18, 0xb8783e); // upper drying tier!
  sinkGroup.add(sinkGrid.compile({ voxelSize: 0.045, roughness: 0.72, emissiveBoost: 1.25 }));

  // Animated water trickle under brass faucet
  const sinkWaterStream = createBox(
    0.055,
    0.42,
    0.055,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1.45, 1.55), transparent: true, opacity: 0.78, toneMapped: false }),
    0.08,
    0.84,
    -0.27
  );
  sinkWaterStream.visible = false;
  sinkGroup.add(sinkWaterStream);

  // Live Dirty Bowl Stack (grows visibly in the sink as dirty bowls accumulate!)
  const dirtyBowlMeshes = [];
  for (let i = 0; i < 8; i++) {
    const bg = new VoxelGrid();
    bg.roundBox(-3, 0, -3, 3, 2, 3, 0xd6cdb8);
    bg.box(-2, 2, -2, 2, 2, 2, 0x877259);
    const bm = bg.compile({ voxelSize: 0.036, roughness: 0.78 });
    bm.position.set(-0.22 + (i % 2) * 0.28, 0.68 + Math.floor(i / 2) * 0.095, -0.34 + (i % 2) * 0.16);
    bm.visible = false;
    sinkGroup.add(bm);
    dirtyBowlMeshes.push(bm);
  }

  // Live Clean Ceramic Bowl Stack on the wooden drying rack!
  const cleanBowlMeshes = [];
  for (let i = 0; i < 14; i++) {
    const cg = new VoxelGrid();
    cg.roundBox(-3, 0, -3, 3, 2, 3, 0xf7faff);
    cg.box(-3, 1, -3, 3, 1, 3, 0x4ea8de);
    const cm = cg.compile({ voxelSize: 0.036, roughness: 0.42 });
    const tier = i >= 8 ? 1 : 0;
    const idxInTier = tier ? i - 8 : i;
    const col = idxInTier % 2;
    const stackH = Math.floor(idxInTier / 2);
    cm.position.set(
      tier ? 0.34 : -0.14 + col * 0.30,
      (tier ? 1.14 : 0.73) + stackH * 0.088,
      0.44 + (tier ? col * 0.28 : 0.14)
    );
    sinkGroup.add(cm);
    cleanBowlMeshes.push(cm);
  }

  // Floating 3D status badge right above the 2F Dishwashing Sink!
  const dishSinkBadge = createCookStatusBadge();
  dishSinkBadge.baseY = 1.62;
  dishSinkBadge.sprite.position.set(-0.25, 1.62, 0.0);
  dishSinkBadge.sprite.scale.set(1.36, 0.40, 1);
  sinkGroup.add(dishSinkBadge.sprite);
  animated.cookBadges.set('dishSink', dishSinkBadge);

  const dishSinkWorldPos = new THREE.Vector3(7.45, FLOOR2_Y + 0.78, 5.45);
  const sinkProxy = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.6, 1.95), new THREE.MeshBasicMaterial({ visible: false }));
  sinkProxy.position.set(-0.1, 0.85, 0);
  sinkGroup.add(sinkProxy);
  interactables.push({
    mesh: sinkProxy,
    type: 'dishSink',
    id: 'dishSink',
    label: '在二楼洗碗池刷洗脏碗',
    data: { worldPos: dishSinkWorldPos },
  });

  const setDishSinkVisual = (cleanBowls, maxBowls, dirtyBowls, washProgress = 0, isWashing = false) => {
    for (let i = 0; i < cleanBowlMeshes.length; i++) {
      cleanBowlMeshes[i].visible = i < cleanBowls;
    }
    for (let i = 0; i < dirtyBowlMeshes.length; i++) {
      dirtyBowlMeshes[i].visible = i < dirtyBowls;
    }
    sinkWaterStream.visible = isWashing || dirtyBowls > 0;
    if (cleanBowls <= 0) {
      setCookBadge('dishSink', {
        visible: true,
        text: dirtyBowls > 0 ? `⚠️ 没碗啦！点我刷碗 (${dirtyBowls}脏)` : '⚠️ 没净碗！等收桌洗碗',
        progress: Math.max(0.12, washProgress),
        border: '#ff5247',
        barColor: '#ff5247',
        pulse: true,
      });
    } else if (dirtyBowls > 0) {
      setCookBadge('dishSink', {
        visible: true,
        text: `🧼 洗碗池 · 净${cleanBowls}/${maxBowls} · 脏${dirtyBowls}`,
        progress: washProgress > 0.02 ? washProgress : cleanBowls / Math.max(1, maxBowls),
        border: '#5ce6e6',
        barColor: '#5ce6e6',
        pulse: cleanBowls <= 2 || isWashing,
      });
    } else {
      setCookBadge('dishSink', {
        visible: true,
        text: `✨ 洗碗池 · 净碗 ${cleanBowls}/${maxBowls}`,
        progress: cleanBowls / Math.max(1, maxBowls),
        border: '#72e690',
        barColor: '#72e690',
        pulse: false,
      });
    }
  };

  const setGrillVisual = (dishId, phase) => {
    const slot = animated.grillSlots.get(dishId);
    if (!slot) return;
    const prev = slot.state;
    slot.state = phase;
    slot.liveMesh.visible = phase !== 'idle';
    if (phase === 'idle') {
      slot.targetRotX = 0;
      slot.liveMesh.rotation.x = 0;
      slot.flipHop = 0;
      setCookBadge(dishId, { visible: false });
    } else if (phase === 'cooking') {
      slot.targetRotX = 0;
      slot.liveMesh.rotation.x = 0;
      slot.liveMat.color.setHex(dishId === 'eel' ? 0xeaa282 : 0xa9becf);
      slot.liveMat.emissive.setHex(0x5c2208);
      slot.liveMat.emissiveIntensity = 0.45;
    } else if (phase === 'needFlip') {
      slot.targetRotX = 0;
      slot.liveMat.color.setHex(0xffab3d);
      slot.liveMat.emissive.setHex(0xd95d0a);
      slot.liveMat.emissiveIntensity = 0.95;
    } else if (phase === 'flipped') {
      slot.targetRotX = Math.PI;
      if (prev !== 'flipped') slot.flipHop = 1.0;
      slot.liveMat.color.setHex(0xd97324);
      slot.liveMat.emissive.setHex(0x8c3508);
      slot.liveMat.emissiveIntensity = 0.72;
      slot.glazeMat.color.setHex(0xc44b12);
    } else if (phase === 'perfect') {
      slot.liveMat.color.setHex(0xffcf3d);
      slot.liveMat.emissive.setHex(0xff9414);
      slot.liveMat.emissiveIntensity = 1.4;
      slot.glazeMat.color.setHex(0xffc230);
    } else if (phase === 'burnt') {
      slot.liveMat.color.setHex(0x211d1c);
      slot.liveMat.emissive.setHex(0x1a0804);
      slot.liveMat.emissiveIntensity = 0.2;
      slot.glazeMat.color.setHex(0x141110);
    }
  };

  const setPotVisual = (dishId, active, stirs = 0, triggerToss = false) => {
    const slot = animated.potSlots.get(dishId);
    if (!slot) return;
    slot.active = active;
    slot.stirs = stirs;
    slot.stirGroup.visible = active;
    if (slot.flameRing) slot.flameRing.visible = active;
    if (triggerToss) slot.tossAnim = 1.0;
    if (!active) {
      setCookBadge(dishId, { visible: false });
    } else {
      setCookBadge(dishId, {
        visible: true,
        text: `🍳 晃动/点击翻炒 ${stirs}/4`,
        progress: Math.max(0.08, stirs / 4),
        border: '#ffbe4d',
        barColor: '#ffe066',
        pulse: stirs === 0,
      });
    }
  };

  const setSushiChopVisual = (hits = 0, triggerKnife = false) => {
    const sb = animated.sushiBoard;
    if (!sb) return;
    sb.hits = hits;
    if (triggerKnife) sb.chopAnim = 1.0;
    // Physically separate cucumber slices wider & wider with every chop!
    const spread = hits === 0 ? 0.12 : hits === 1 ? 0.145 : hits === 2 ? 0.17 : 0.195;
    sb.chunks.forEach((ch, idx) => {
      ch.position.z = (idx - 1.5) * spread;
      ch.rotation.y = hits >= 3 ? (idx % 2 ? 0.22 : -0.22) : 0;
    });
    if (hits <= 0) {
      setCookBadge('sushi', { visible: false });
    } else if (hits < 3) {
      setCookBadge('sushi', {
        visible: true,
        text: `🔪 快切黄瓜 ${hits}/3 刀`,
        progress: hits / 4,
        border: '#72db5c',
        barColor: '#8ef078',
      });
    } else {
      setCookBadge('sushi', {
        visible: true,
        text: '🍣 再点一下卷海苔出餐！',
        progress: 0.85,
        border: '#ffe066',
        barColor: '#ffe066',
        pulse: true,
      });
    }
  };

  const setSakeWarmVisual = (warming, value = 0) => {
    if (!animated.sakeSlot) return;
    animated.sakeSlot.warming = warming;
    if (!warming) {
      setCookBadge('sake', { visible: false });
    } else {
      const inGold = value >= 0.64 && value <= 0.84;
      setCookBadge('sake', {
        visible: true,
        text: inGold ? '✨ 微醺极品！快松手！' : '🍶 控温热清酒中…',
        progress: value,
        border: inGold ? '#ffe066' : '#ff99c2',
        barColor: inGold ? '#ffe066' : '#ff99c2',
        pulse: inGold,
      });
    }
  };

  // --- 2F IZAKAYA DINING TABLE FACTORY (Used for 2 Starter 2F Tables + Player DIY Tables!) ---
  const setTableDishVisual = (table, dishId) => {
    while (table.dishHolder.children.length > 0) {
      table.dishHolder.remove(table.dishHolder.children[0]);
    }
    if (!dishId) return;
    const mesh = buildServedDishMesh(dishId);
    table.dishHolder.add(mesh);
  };

  const createDiningTable = ({ id, name, x, z, rotY = 0, isVip = false, isCustom = false }) => {
    const g = new THREE.Group();
    g.position.set(x, FLOOR2_Y, z);
    g.rotation.y = rotY;
    (isCustom ? scene : secondFloorGroup).add(g);

    g.add(buildIzakayaDiningTable(isVip));
    g.add(createContactShadow(isVip ? 3.2 : 2.8, isVip ? 2.3 : 2.0, 0.44));

    const dishHolder = new THREE.Group();
    dishHolder.position.set(0.05, 0.78, 0.05);
    g.add(dishHolder);

    const hitProxy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.85), new THREE.MeshBasicMaterial({ visible: false }));
    hitProxy.position.set(0, 0.68, 0);
    g.add(hitProxy);

    const w = isVip ? 2.7 : 2.4;
    const d = isVip ? 1.9 : 1.55;
    const rot90 = Math.abs(Math.round(rotY / (Math.PI / 2))) % 2 === 1;
    const effW = rot90 ? d : w;
    const effD = rot90 ? w : d;
    const collider = addCollider(x - effW / 2, x + effW / 2, z - effD / 2, z + effD / 2, isCustom ? 'custom' : 'table2', 2);

    // Seat point on the aisle-facing stool & clean approach waypoint!
    const towardCenterX = x <= 0 ? 1 : -1;
    const seatPoint = new THREE.Vector3(x + towardCenterX * 0.92, FLOOR2_Y, z);
    const approachPoint = new THREE.Vector3(x + towardCenterX * (effW / 2 + 0.65), FLOOR2_Y, z);

    const table = {
      id,
      name,
      group: g,
      x,
      y: FLOOR2_Y,
      z,
      w: effW,
      d: effD,
      isVip,
      isCustom,
      unlocked: isCustom || currentShopStage >= 2,
      occupant: null,
      dirty: false,
      dishHolder,
      seatPoint,
      approachPoint,
      hitProxy,
      collider,
    };

    const inter = { mesh: hitProxy, type: 'table', id, data: table };
    interactables.push(inter);
    table._interactable = inter;
    diningTables.push(table);
    return table;
  };

  // Two starter 2nd-floor Izakaya dining tables ready the moment Stage 2 unlocks!
  createDiningTable({ id: 'table1', name: '2F 1号雅座', x: -6.4, z: 2.0, isVip: false, isCustom: false });
  createDiningTable({ id: 'table2', name: '2F 2号雅座', x: -6.4, z: -2.6, isVip: false, isCustom: false });

  // --- DYNAMIC DIY DECORATION PLACEMENT & REMOVAL ENGINE (Supports BOTH 1F & 2F!) ---
  const placementSurfaces = [floor, terraceFloor, receptionTop, ...floor2Surfaces];

  const canPlaceAt = (def, x, y, z, rotY) => {
    const rot90 = Math.abs(Math.round(rotY / (Math.PI / 2))) % 2 === 1;
    const hw = (rot90 ? def.footprint.d : def.footprint.w) / 2;
    const hd = (rot90 ? def.footprint.w : def.footprint.d) / 2;

    const isSecondFloor = y >= FLOOR2_Y - 0.4;

    // Tabletop items placed on 1F reception counter skip floor collider checks!
    if (!isSecondFloor && y > 0.5) {
      return def.allowTabletop;
    }

    // Floor-specific item restrictions
    if (def.secondFloorOnly && !isSecondFloor) return false;
    if (def.isTub && isSecondFloor) return false; // Heavy hot-spring tubs stay on 1F / Outdoor Terrace!

    if (isSecondFloor) {
      if (currentShopStage < 2) return false;
      // Wide-open 2F banquet hall (entire main floor + flanking south landings, keeping stairwell opening clear!)
      const in2FMain = x - hw >= -8.8 && x + hw <= 6.55 && z - hd >= -10.1 && z + hd <= 5.65;
      const in2FWestTail = x - hw >= -8.8 && x + hw <= -3.7 && z - hd >= 5.5 && z + hd <= 8.0;
      if (!in2FMain && !in2FWestTail) return false;
      // Keep stair top landing clear so guests never get blocked climbing up!
      if (!def.walkable && x > -5.5 - hw && z + hd > 5.5) return false;

      if (!def.walkable) {
        for (const c of colliders) {
          if (c.floor !== 2 && c.floor !== 'both') continue;
          if (x + hw > c.minX + 0.08 && x - hw < c.maxX - 0.08 && z + hd > c.minZ + 0.08 && z - hd < c.maxZ - 0.08) {
            return false;
          }
        }
      }
      return true;
    }

    // 1F placement checks (inside hall OR inside Stage 4 Outdoor Terrace)
    const inHall = x - hw >= -8.8 && x + hw <= 8.8 && z - hd >= -10.2 && z + hd <= 7.9;
    const inTerrace = currentShopStage >= 4 && x - hw >= -15.6 && x + hw <= -9.1 && z - hd >= -7.8 && z + hd <= 6.6;
    if (!inHall && !inTerrace) return false;

    // Pathway safety guards: never block front bridge portal OR bottom of the staircase!
    if (!def.walkable && Math.abs(x) < 2.2 + hw && z - hd < -8.8) return false;
    if (!def.walkable && x > -3.9 - hw && x < 3.8 + hw && z + hd > 5.65) return false;

    // Check overlap with 1F colliders (skip for walkable carpets!)
    if (!def.walkable) {
      for (const c of colliders) {
        if (c.floor !== 1 && c.floor !== 'both') continue;
        if (x + hw > c.minX + 0.08 && x - hw < c.maxX - 0.08 && z + hd > c.minZ + 0.08 && z - hd < c.maxZ - 0.08) {
          return false;
        }
      }
    }
    return true;
  };

  const placeDecorItem = ({ uid, defId, x, y = 0, z, rotY = 0 }) => {
    const def = getDecorDef(defId);
    if (!def) return null;

    if (def.isTub) {
      const tubNum = tubs.length + 1;
      const isLuxury = def.tubKind === 'luxury';
      const tub = createBathTub({
        id: uid,
        name: isLuxury ? `${tubNum}号豪华金边大池` : `${tubNum}号药草热池`,
        x,
        z,
        rotY,
        w: def.footprint.w,
        d: def.footprint.d,
        isCold: false,
        isHerb: !isLuxury,
        isLuxury,
        initialHerb: isLuxury ? 'sakura' : 'mugwort',
        isCustom: true,
      });
      const rec = { uid, defId, x, y: 0, z, rotY, floor: 1, group: tub.group, collider: tub.collider, proxy: tub.hitProxy, tub, table: null };
      placedDecorItems.push(rec);
      return rec;
    }

    if (def.isTable) {
      const tblNum = diningTables.length + 1;
      const isVip = def.tableKind === 'vip';
      const table = createDiningTable({
        id: uid,
        name: isVip ? `2F ${tblNum}号豪华包厢` : `2F ${tblNum}号雅座`,
        x,
        z,
        rotY,
        isVip,
        isCustom: true,
      });
      const rec = { uid, defId, x, y: FLOOR2_Y, z, rotY, floor: 2, group: table.group, collider: table.collider, proxy: table.hitProxy, tub: null, table };
      table.hitProxy.userData.placedDecorUid = uid;
      placedDecorItems.push(rec);
      return rec;
    }

    const isSecondFloor = y >= FLOOR2_Y - 0.4;
    const itemFloor = isSecondFloor ? 2 : 1;
    const mesh = def.buildMesh();
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);

    const rot90 = Math.abs(Math.round(rotY / (Math.PI / 2))) % 2 === 1;
    const effW = rot90 ? def.footprint.d : def.footprint.w;
    const effD = rot90 ? def.footprint.w : def.footprint.d;
    const isTabletop1F = !isSecondFloor && y > 0.5;
    const collider = !def.walkable && !isTabletop1F
      ? addCollider(x - effW / 2, x + effW / 2, z - effD / 2, z + effD / 2, 'custom', itemFloor)
      : null;

    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.7, effW), Math.max(0.65, isTabletop1F ? 0.65 : 1.3), Math.max(0.7, effD)),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(0, isTabletop1F ? 0.32 : 0.65, 0);
    mesh.add(proxy);

    const pawPivot = mesh.userData?.pawPivot || null;
    if (pawPivot) animated.extraPaws.push({ pivot: pawPivot, group: mesh, phase: Math.random() * 6 });

    const rec = { uid, defId, x, y, z, rotY, floor: itemFloor, group: mesh, collider, proxy, tub: null, table: null, pawPivot };
    proxy.userData.placedDecorUid = uid;
    placedDecorItems.push(rec);
    return rec;
  };

  const removeDecorItem = (uid) => {
    const idx = placedDecorItems.findIndex((it) => it.uid === uid);
    if (idx < 0) return null;
    const rec = placedDecorItems[idx];
    if (rec.tub) {
      if (rec.tub.occupant) return { blocked: true, reason: '还有妖怪正在这个池子里泡澡，等它出来再挪哦！' };
      const tIdx = tubs.indexOf(rec.tub);
      if (tIdx >= 0) tubs.splice(tIdx, 1);
      const iIdx = interactables.indexOf(rec.tub._interactable);
      if (iIdx >= 0) interactables.splice(iIdx, 1);
      for (const s of rec.tub.tubSteam) {
        const sIdx = animated.steamCubes.indexOf(s);
        if (sIdx >= 0) animated.steamCubes.splice(sIdx, 1);
      }
    }
    if (rec.table) {
      if (rec.table.occupant) return { blocked: true, reason: '还有妖怪正在这张桌子上吃饭，等它吃完再挪哦！' };
      const tbIdx = diningTables.indexOf(rec.table);
      if (tbIdx >= 0) diningTables.splice(tbIdx, 1);
      const iIdx = interactables.indexOf(rec.table._interactable);
      if (iIdx >= 0) interactables.splice(iIdx, 1);
    }
    if (rec.collider) {
      const cIdx = colliders.indexOf(rec.collider);
      if (cIdx >= 0) colliders.splice(cIdx, 1);
    }
    if (rec.pawPivot) {
      const pIdx = animated.extraPaws.findIndex((p) => p.pivot === rec.pawPivot);
      if (pIdx >= 0) animated.extraPaws.splice(pIdx, 1);
    }
    scene.remove(rec.group);
    placedDecorItems.splice(idx, 1);
    return { removed: true, defId: rec.defId };
  };

  // --- Dynamic Helpers: Puddles, Scrub Bubbles, Coin Bursts (Shared Geometries/Materials — ZERO GPU Leaks!) ---
  const sharedPuddleMat = new THREE.MeshLambertMaterial({ color: 0x62d6e8, emissive: 0x1a7fa6, emissiveIntensity: 0.35, transparent: true, opacity: 0.74 });
  const sharedPuddleGeoA = new THREE.BoxGeometry(0.92, 0.03, 0.68);
  const sharedPuddleGeoB = new THREE.BoxGeometry(0.45, 0.03, 0.85);
  const sharedPuddleHitGeo = new THREE.BoxGeometry(1.15, 0.45, 1.05);
  const sharedHiddenHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const sharedBubbleGeo = new THREE.BoxGeometry(1, 1, 1);
  const bubbleMatCache = new Map();
  const sharedSmallCoinGeo = new THREE.BoxGeometry(0.18, 0.18, 0.06);
  const getBubbleMat = (hex) => {
    let mat = bubbleMatCache.get(hex);
    if (!mat) {
      const c = new THREE.Color(hex);
      mat = new THREE.MeshBasicMaterial({ color: c.multiplyScalar(1.3), transparent: true, opacity: 0.88, toneMapped: false });
      bubbleMatCache.set(hex, mat);
    }
    return mat;
  };

  const spawnPuddle = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0.015, z);
    const p1 = new THREE.Mesh(sharedPuddleGeoA, sharedPuddleMat);
    const p2 = new THREE.Mesh(sharedPuddleGeoB, sharedPuddleMat);
    p2.position.set(0.12, 0.002, 0.05);
    g.add(p1, p2);
    const hit = new THREE.Mesh(sharedPuddleHitGeo, sharedHiddenHitMat);
    hit.position.set(0, 0.2, 0);
    g.add(hit);
    scene.add(g);
    const puddle = { group: g, hit, x, z, cleaned: false };
    animated.puddles.push(puddle);
    interactables.push({ mesh: hit, type: 'puddle', id: `puddle_${Date.now()}_${Math.random()}`, data: puddle });
    return puddle;
  };

  const removePuddle = (puddle) => {
    if (puddle.cleaned) return;
    puddle.cleaned = true;
    scene.remove(puddle.group);
    const idx = animated.puddles.indexOf(puddle);
    if (idx >= 0) animated.puddles.splice(idx, 1);
    const iIdx = interactables.findIndex((it) => it.data === puddle);
    if (iIdx >= 0) interactables.splice(iIdx, 1);
  };

  const spawnScrubBubbles = (x, y, z, color = 0xffffff, count = 8) => {
    const mat = getBubbleMat(color);
    const maxAllowed = Math.max(0, 64 - animated.bubbles.length);
    const n = Math.min(count, maxAllowed);
    for (let i = 0; i < n; i++) {
      const s = 0.11 + Math.random() * 0.12;
      const b = new THREE.Mesh(sharedBubbleGeo, mat);
      b.scale.setScalar(s);
      b.position.set(x + (Math.random() - 0.5) * 1.15, y + Math.random() * 0.25, z + (Math.random() - 0.5) * 1.15);
      scene.add(b);
      animated.bubbles.push({ mesh: b, vy: 0.95 + Math.random() * 1.1, vx: (Math.random() - 0.5) * 0.85, vz: (Math.random() - 0.5) * 0.85, life: 0.55 + Math.random() * 0.35 });
    }
  };

  const spawnCoinBurst = (x, y, z, count = 5) => {
    for (let i = 0; i < count; i++) {
      const c = new THREE.Mesh(sharedSmallCoinGeo, coinGlowMat);
      c.position.set(x, y + 0.6, z);
      scene.add(c);
      animated.floatingCoins.push({ mesh: c, vx: (Math.random() - 0.5) * 2.4, vy: 2.3 + Math.random() * 1.8, vz: (Math.random() - 0.5) * 2.4, age: 0 });
    }
  };

  // Shared 3D Voxel Gold Coin & Yuanbao Ingot assets for dramatic God Gold Rain!
  const goldCoinGeo = new THREE.BoxGeometry(0.24, 0.24, 0.068);
  const goldIngotGeo = new THREE.BoxGeometry(0.32, 0.15, 0.19);
  const goldCoinMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xff9e1a,
    emissiveIntensity: 1.05,
    metalness: 0.72,
    roughness: 0.22,
  });
  const goldBrightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.45, 0.36), toneMapped: false });
  const leafGeo = new THREE.BoxGeometry(0.16, 0.03, 0.22);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x58b842, roughness: 0.85, metalness: 0.0 });

  const spawnSingleRainCoin = (originX, originY, originZ, spread = 3.4) => {
    const isIngot = Math.random() < 0.22;
    const mat = Math.random() < 0.35 ? goldBrightMat : goldCoinMat;
    const mesh = new THREE.Mesh(isIngot ? goldIngotGeo : goldCoinGeo, mat);
    mesh.position.set(
      originX + (Math.random() - 0.5) * 0.75,
      originY + 0.95 + Math.random() * 0.85,
      originZ + (Math.random() - 0.5) * 0.75
    );
    mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
    scene.add(mesh);

    const ang = Math.random() * Math.PI * 2;
    const horizSpd = (0.9 + Math.random() * 1.25) * (spread / 2.2);
    const baseFloorY = originY >= FLOOR2_Y - 0.5 ? FLOOR2_Y : 0;
    animated.goldRainCoins.push({
      mesh,
      vx: Math.cos(ang) * horizSpd,
      vy: 2.6 + Math.random() * 3.4,
      vz: Math.sin(ang) * horizSpd,
      rx: (Math.random() - 0.5) * 14,
      ry: (Math.random() - 0.5) * 14,
      rz: (Math.random() - 0.5) * 14,
      floorY: baseFloorY + (isIngot ? 0.08 : 0.05),
      bounces: 0,
      age: 0,
      collectAt: 2.4 + Math.random() * 1.35, // Stay glittering on the wooden floor so player sees the pile!
    });
  };

  // Continuous multi-wave fountain of physical bouncing 3D gold coins pouring directly out of the god's body!
  const spawnGodGoldRain = (sourceObjOrPos, { totalCoins = 72, duration = 2.0, spread = 3.8 } = {}) => {
    const isObject = Boolean(sourceObjOrPos && sourceObjOrPos.position);
    const basePos = isObject ? sourceObjOrPos.position.clone() : sourceObjOrPos.clone();
    // Immediate opening explosion right out of the god's body!
    const initialBurst = Math.min(totalCoins, 18);
    for (let i = 0; i < initialBurst; i++) {
      spawnSingleRainCoin(basePos.x, basePos.y, basePos.z, spread);
    }
    const remaining = Math.max(0, totalCoins - initialBurst);
    if (remaining > 0) {
      animated.goldEmitters.push({
        sourceObj: isObject ? sourceObjOrPos : null,
        fallbackPos: basePos,
        remaining,
        rate: remaining / Math.max(0.2, duration),
        accum: 0,
        spread,
      });
    }
  };

  const spawnLeafBurst = (x, y, z, count = 5) => {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(leafGeo, leafMat);
      m.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.8 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.45);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      scene.add(m);
      animated.leafParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 1.1,
        vy: 0.75 + Math.random() * 0.7,
        vz: (Math.random() - 0.5) * 1.1,
        phase: Math.random() * 6.28,
        life: 1.4 + Math.random() * 0.6,
      });
    }
  };

  // --- 3D Glowing Golden Tutorial Waypoint Beacon (Visible only during Guided Trial Night!) ---
  const tutBeaconGroup = new THREE.Group();
  tutBeaconGroup.visible = false;
  scene.add(tutBeaconGroup);

  const tutRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.0, 1.65, 0.55),
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const tutRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.62, 32), tutRingMat);
  tutRing.rotation.x = -Math.PI / 2;
  tutRing.position.y = 0.05;
  tutBeaconGroup.add(tutRing);

  const tutBeamMat = new THREE.MeshBasicMaterial({
    color: 0xffd24d,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tutBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.36, 2.35, 16, 1, true), tutBeamMat);
  tutBeam.position.y = 1.22;
  tutBeaconGroup.add(tutBeam);

  const tutArrowG = new VoxelGrid();
  const goldHi = 0xfff099;
  const goldMid = 0xffbd2e;
  const goldEdge = 0xd96e14;
  // Sculpted downward pointing 3D golden voxel arrow (▼)
  tutArrowG.box(-1, 6, -1, 1, 11, 1, goldMid, true);
  tutArrowG.box(0, 7, 0, 0, 10, 0, goldHi, true);
  tutArrowG.box(-4, 5, -1, 4, 6, 1, goldEdge, true);
  tutArrowG.box(-3, 4, -1, 3, 5, 1, goldMid, true);
  tutArrowG.box(-2, 3, -1, 2, 3, 1, goldHi, true);
  tutArrowG.box(-1, 2, -1, 1, 2, 1, goldMid, true);
  tutArrowG.set(0, 1, 0, goldHi, true);
  const tutArrow = tutArrowG.compile({ voxelSize: 0.056, emissiveBoost: 1.9, castShadow: false, receiveShadow: false });
  tutArrow.position.y = 1.55;
  tutBeaconGroup.add(tutArrow);

  const tutCanvas = document.createElement('canvas');
  tutCanvas.width = 320;
  tutCanvas.height = 84;
  const tutCtx = tutCanvas.getContext('2d');
  const tutTex = new THREE.CanvasTexture(tutCanvas);
  tutTex.colorSpace = THREE.SRGBColorSpace;
  const tutSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tutTex, transparent: true, depthTest: false }));
  tutSprite.scale.set(1.55, 0.42, 1);
  tutSprite.position.y = 2.38;
  tutSprite.renderOrder = 999;
  tutBeaconGroup.add(tutSprite);

  let lastTutLabel = '';
  const setTutorialBeacon = (posOrNull, labelText = '') => {
    if (!posOrNull) {
      tutBeaconGroup.visible = false;
      return;
    }
    tutBeaconGroup.visible = true;
    tutBeaconGroup.position.set(posOrNull.x, posOrNull.y || 0, posOrNull.z);
    if (labelText && labelText !== lastTutLabel) {
      lastTutLabel = labelText;
      tutCtx.clearRect(0, 0, 320, 84);
      tutCtx.fillStyle = 'rgba(42, 16, 10, 0.94)';
      tutCtx.strokeStyle = '#ffe066';
      tutCtx.lineWidth = 5;
      tutCtx.beginPath();
      tutCtx.roundRect(6, 8, 308, 68, 16);
      tutCtx.fill();
      tutCtx.stroke();
      tutCtx.fillStyle = '#fff5c2';
      tutCtx.font = 'bold 28px "Microsoft YaHei", sans-serif';
      tutCtx.textAlign = 'center';
      tutCtx.textBaseline = 'middle';
      tutCtx.fillText(labelText, 160, 43);
      tutTex.needsUpdate = true;
    }
    tutSprite.visible = Boolean(labelText);
  };

  // Hoisted reusable temp objects so updateAtmosphere allocates ZERO GC garbage per frame!
  const _warmColor = new THREE.Color();
  const _dimWarmColor = new THREE.Color(0xc46b3b);
  const _curLanternColor = new THREE.Color();
  const _tmpPurseTarget = new THREE.Vector3();

  const updateAtmosphere = (dt, elapsed, boilerTemp, playerPos, blessingActive = false) => {
    const warmth = Math.max(0, Math.min(1, boilerTemp / 100));
    _warmColor.setHex(blessingActive ? 0xffd258 : 0xff8822);
    _curLanternColor.copy(_dimWarmColor).lerp(_warmColor, 0.35 + warmth * 0.65);

    warmShadowLight.color.copy(_curLanternColor);
    warmShadowLight.intensity = (0.95 + warmth * 0.38) * (blessingActive ? 1.15 : 1);

    const on2F = Boolean(currentShopStage >= 2 && playerPos && playerPos.y >= FLOOR2_Y * 0.5);
    boilerLight.visible = !on2F;
    kitchenOverheadLight.visible = on2F;

    for (const l of animated.lanternLights) {
      l.light.visible = l.floor === 2 ? on2F : !on2F;
      if (!l.light.visible) continue;
      const flicker = 1 + Math.sin(elapsed * 3.8 + l.phase) * 0.05;
      l.light.intensity = l.base * (0.8 + warmth * 0.26) * flicker * (blessingActive ? 1.15 : 1);
      l.light.color.copy(_curLanternColor);
    }
    for (const h of animated.glowHalos) {
      if (h.isGhostFire) {
        const ghostPulse = 0.84 + Math.sin(elapsed * 3.3 + h.phase) * 0.22;
        h.sprite.material.opacity = h.baseOpacity * ghostPulse;
      } else {
        const breathe = 1 + Math.sin(elapsed * 2.6 + h.phase) * 0.09;
        h.sprite.material.opacity = h.baseOpacity * (0.72 + warmth * 0.32) * breathe;
      }
    }
    for (const lm of animated.lanternMeshes) {
      lm.group.rotation.z = Math.sin(elapsed * 1.15 + lm.phase) * 0.022;
    }
    if (nekoRig && nekoRig.pawPivot) {
      nekoRig.pawPivot.rotation.x = 0.25 + Math.sin(elapsed * 4.4) * 0.42;
      nekoRig.group.rotation.z = Math.sin(elapsed * 2.2) * 0.025;
    }
    for (const ep of animated.extraPaws) {
      ep.pivot.rotation.x = 0.25 + Math.sin(elapsed * 4.4 + ep.phase) * 0.42;
    }

    boilerLight.intensity = (boilerCloggedVisual ? 1.2 : 2.6 + warmth * 6.5) + Math.sin(elapsed * 10) * 0.65;
    for (const fc of animated.fireCubes) {
      fc.mesh.position.y = fc.baseY + Math.sin(elapsed * 9 + fc.phase) * 0.1 * warmth;
      fc.mesh.scale.setScalar(boilerCloggedVisual ? 0.25 : 0.45 + warmth * 0.65);
    }
    if (boilerCloggedVisual) {
      for (const sm of animated.clogSmoke) {
        sm.mesh.position.y += dt * 1.15;
        sm.mesh.position.x = -1.05 - Math.sin(elapsed * 3 + sm.phase) * 0.25;
        if (sm.mesh.position.y > 3.6) sm.mesh.position.y = 0.85;
      }
    }
    if (weatherMode === 'rain') {
      for (let i = 0; i < animated.rainDrops.length; i++) {
        const rd = animated.rainDrops[i];
        rd.y -= dt * rd.speed;
        if (rd.y < -1.0) rd.y = 8.8;
        _instDummy.position.set(rd.x, rd.y, rd.z);
        _instDummy.rotation.set(0, 0, 0);
        _instDummy.scale.setScalar(1);
        _instDummy.updateMatrix();
        rainInst.setMatrixAt(i, _instDummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < animated.warmMotes.length; i++) {
      const m = animated.warmMotes[i];
      m.y += dt * m.speedY;
      if (m.y > 5.4) m.y = 2.6;
      _instDummy.position.set(
        m.baseX + Math.sin(elapsed * 0.9 + m.phase) * 0.35,
        m.y,
        m.baseZ + Math.cos(elapsed * 0.8 + m.phase) * 0.35
      );
      _instDummy.rotation.set(0, 0, 0);
      _instDummy.scale.setScalar(m.s);
      _instDummy.updateMatrix();
      moteInst.setMatrixAt(i, _instDummy.matrix);
    }
    moteInst.instanceMatrix.needsUpdate = true;
    for (const tub of tubs) {
      tub.waterMesh.position.y = 0.55 + Math.sin(elapsed * 2.2 + tub.x) * 0.015;
      for (const f of tub.floaters) {
        if (!f.visible) continue;
        f.position.y = 0.56 + Math.sin(elapsed * 2.5 + f.userData.phase) * 0.028;
        f.rotation.y += dt * 0.35;
      }
    }
    for (const s of animated.steamCubes) {
      const steamRate = s.isCold ? 0.5 : 0.35 + warmth * 0.88;
      s.mesh.position.y += dt * s.speed * steamRate;
      s.mesh.position.x += Math.sin(elapsed * 1.4 + s.phase) * dt * 0.08;
      if (s.mesh.position.y > s.maxY) s.mesh.position.y = s.baseY;
      const norm = (s.mesh.position.y - s.baseY) / (s.maxY - s.baseY);
      s.mesh.scale.setScalar(Math.max(0.12, (1 - norm * 0.52) * (s.isCold ? 0.72 : 0.45 + warmth * 0.72)));
    }
    for (let i = 0; i < animated.petals.length; i++) {
      const p = animated.petals[i];
      p.y -= dt * p.speedY;
      p.x += Math.sin(elapsed * 1.4 + p.phase) * dt * p.driftX;
      p.rx += dt * 1.4;
      p.ry += dt * 1.1;
      if (p.y < -0.5) p.y = 7.6;
      _instDummy.position.set(p.x, p.y, p.z);
      _instDummy.rotation.set(p.rx, p.ry, 0);
      _instDummy.scale.setScalar(1);
      _instDummy.updateMatrix();
      petalInst.setMatrixAt(i, _instDummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;
    for (const gf of animated.ghostFires) {
      const t = elapsed * gf.speed + gf.phase;
      gf.group.position.x = gf.baseX + Math.sin(t) * gf.driftR;
      gf.group.position.z = gf.baseZ + Math.sin(t * 0.72 + 1.1) * gf.driftR * 0.82;
      if (gf.mode === 'rise') {
        gf.group.position.y += dt * gf.riseSpeed;
        if (gf.group.position.y > gf.maxY) gf.group.position.y = 3.2;
      } else {
        gf.group.position.y = gf.baseY + Math.sin(t * 1.45) * gf.bobH;
      }
      // Living flame tongue stretch + swirling detached spirit embers!
      const flickerY = 0.90 + Math.sin(elapsed * 7.2 + gf.phase * 2.3) * 0.14;
      const flickerXZ = 0.96 + Math.cos(elapsed * 5.8 + gf.phase) * 0.06;
      gf.flame.scale.set(gf.baseScale * flickerXZ, gf.baseScale * flickerY, gf.baseScale * flickerXZ);
      gf.flame.rotation.y = Math.sin(t * 0.9) * 0.5;
      gf.tail.rotation.y += dt * 1.55;
      gf.tail.position.y = Math.sin(elapsed * 4.8 + gf.phase) * 0.09 * gf.baseScale;
    }
    for (let i = 0; i < animated.fireflies.length; i++) {
      const ff = animated.fireflies[i];
      const pulse = 0.55 + Math.max(0, Math.sin(elapsed * 3.6 + ff.phase * 2.0)) * 0.9;
      _instDummy.position.set(
        ff.baseX + Math.sin(elapsed * 1.1 + ff.phase) * 0.55,
        ff.baseY + Math.sin(elapsed * 1.8 + ff.phase * 1.3) * 0.35,
        ff.baseZ + Math.cos(elapsed * 0.9 + ff.phase) * 0.55
      );
      _instDummy.rotation.set(0, 0, 0);
      _instDummy.scale.setScalar(pulse);
      _instDummy.updateMatrix();
      fireflyInst.setMatrixAt(i, _instDummy.matrix);
    }
    fireflyInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < animated.riverStrips.length; i++) {
      const rs = animated.riverStrips[i];
      _instDummy.position.set(rs.baseX + Math.sin(elapsed * 1.6 + rs.phase) * 0.28, rs.y, rs.z);
      _instDummy.rotation.set(0, 0, 0);
      _instDummy.scale.set(rs.sx, 1, 1);
      _instDummy.updateMatrix();
      reflInst.setMatrixAt(i, _instDummy.matrix);
    }
    reflInst.instanceMatrix.needsUpdate = true;
    for (let i = animated.bubbles.length - 1; i >= 0; i--) {
      const b = animated.bubbles[i];
      b.life -= dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
      b.mesh.scale.multiplyScalar(0.97);
      if (b.life <= 0) {
        scene.remove(b.mesh);
        animated.bubbles.splice(i, 1);
      }
    }
    for (let i = animated.floatingCoins.length - 1; i >= 0; i--) {
      const c = animated.floatingCoins[i];
      c.age += dt;
      c.mesh.rotation.y += dt * 6;
      if (c.age < 0.35) {
        c.vy -= 9.5 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y = Math.max(0.18, c.mesh.position.y + c.vy * dt);
        c.mesh.position.z += c.vz * dt;
      } else {
        c.mesh.position.lerp(playerPos, Math.min(1, dt * 8.5));
        if (c.mesh.position.distanceTo(playerPos) < 0.55 || c.age > 1.8) {
          scene.remove(c.mesh);
          animated.floatingCoins.splice(i, 1);
        }
      }
    }
    // God Gold Rain emitters — pours waves of physical bouncing 3D coins directly out of the god!
    for (let i = animated.goldEmitters.length - 1; i >= 0; i--) {
      const em = animated.goldEmitters[i];
      if (em.sourceObj && em.sourceObj.parent) {
        em.fallbackPos.copy(em.sourceObj.position);
      }
      em.accum += dt * em.rate;
      while (em.accum >= 1 && em.remaining > 0) {
        em.accum -= 1;
        em.remaining--;
        spawnSingleRainCoin(em.fallbackPos.x, em.fallbackPos.y, em.fallbackPos.z, em.spread);
      }
      if (em.remaining <= 0) animated.goldEmitters.splice(i, 1);
    }
    // Physical bouncing 3D Gold Rain coins on floor -> then magnetic sweep to player!
    for (let i = animated.goldRainCoins.length - 1; i >= 0; i--) {
      const gc = animated.goldRainCoins[i];
      gc.age += dt;
      if (gc.age < gc.collectAt) {
        gc.vy -= 12.8 * dt;
        gc.mesh.position.x += gc.vx * dt;
        gc.mesh.position.y += gc.vy * dt;
        gc.mesh.position.z += gc.vz * dt;

        // Keep coins neatly inside the bath hall walls
        if (gc.mesh.position.x < -7.5 || gc.mesh.position.x > 6.4) gc.vx *= -0.5;
        if (gc.mesh.position.z < -9.2 || gc.mesh.position.z > 8.2) gc.vz *= -0.5;

        if (gc.mesh.position.y <= gc.floorY) {
          gc.mesh.position.y = gc.floorY;
          if (Math.abs(gc.vy) > 0.75) {
            gc.vy = -gc.vy * 0.46;
            gc.vx *= 0.74;
            gc.vz *= 0.74;
            gc.bounces++;
          } else {
            gc.vy = 0;
            gc.vx *= 0.82;
            gc.vz *= 0.82;
            // Rest flat & shimmer on wooden floor
            gc.mesh.rotation.x += (Math.PI / 2 - gc.mesh.rotation.x) * Math.min(1, dt * 8);
            gc.mesh.rotation.z += dt * 1.4;
          }
        } else {
          gc.mesh.rotation.x += gc.rx * dt;
          gc.mesh.rotation.y += gc.ry * dt;
          gc.mesh.rotation.z += gc.rz * dt;
        }
      } else {
        // Swoop magnetically into the player's purse!
        gc.mesh.rotation.y += dt * 12;
        _tmpPurseTarget.set(playerPos.x, playerPos.y - 0.35, playerPos.z);
        gc.mesh.position.lerp(_tmpPurseTarget, Math.min(1, dt * 7.2));
        if (gc.mesh.position.distanceTo(_tmpPurseTarget) < 0.65 || gc.age > gc.collectAt + 1.5) {
          scene.remove(gc.mesh);
          animated.goldRainCoins.splice(i, 1);
        }
      }
    }
    // Floating green leaves (Tanuki tells & fake-coin reveal poof)
    for (let i = animated.leafParticles.length - 1; i >= 0; i--) {
      const lp = animated.leafParticles[i];
      lp.life -= dt;
      lp.vy -= 1.8 * dt;
      lp.mesh.position.x += (lp.vx + Math.sin(elapsed * 5 + lp.phase) * 0.45) * dt;
      lp.mesh.position.y = Math.max(0.05, lp.mesh.position.y + lp.vy * dt);
      lp.mesh.position.z += (lp.vz + Math.cos(elapsed * 4.5 + lp.phase) * 0.45) * dt;
      lp.mesh.rotation.x += dt * 3.5;
      lp.mesh.rotation.z += dt * 4.0;
      if (lp.life <= 0) {
        scene.remove(lp.mesh);
        animated.leafParticles.splice(i, 1);
      }
    }
    // Gentle bobbing on empty-shelf warning badges
    for (const eb of animated.emptyBadges) {
      if (eb.sprite.visible) {
        eb.sprite.position.y = eb.baseY + Math.sin(elapsed * 4.2 + eb.phase) * 0.055;
      }
    }
    // Live sizzling charcoal grill flames + flip-hop + smoke puffs!
    for (const [, slot] of animated.grillSlots.entries()) {
      if (slot.flames) {
        slot.flames.forEach((fl, idx) => {
          const boost = slot.state !== 'idle' ? 1.35 : 0.75;
          fl.scale.y = (0.7 + Math.sin(elapsed * 14 + idx * 2.1) * 0.35) * boost;
        });
      }
      if (slot.state === 'idle') continue;
      slot.liveMesh.rotation.x += (slot.targetRotX - slot.liveMesh.rotation.x) * Math.min(1, dt * 11);
      if (slot.flipHop > 0) slot.flipHop = Math.max(0, slot.flipHop - dt * 3.4);
      const hopY = Math.sin(slot.flipHop * Math.PI) * 0.34;
      const needPulse = slot.state === 'needFlip' ? Math.abs(Math.sin(elapsed * 9)) * 0.045 : 0;
      slot.liveMesh.position.y = slot.baseY + Math.sin(elapsed * 16) * 0.012 + hopY + needPulse;
      const smokeRate = slot.state === 'burnt' ? 12 : slot.state === 'needFlip' ? 9 : 6;
      if (Math.random() < dt * smokeRate) {
        const col = slot.state === 'burnt' ? 0x262120 : slot.state === 'perfect' ? 0xffd252 : slot.state === 'needFlip' ? 0xff9130 : 0xffe4c4;
        const wx = 7.41;
        const wy = FLOOR2_Y + 0.96;
        const wz = -0.1 + slot.worldPos.z;
        spawnScrubBubbles(wx, wy, wz, col, 1);
      }
    }
    // Live stirring / wok-toss animation on 2F boiling pots!
    for (const [, pslot] of animated.potSlots.entries()) {
      if (!pslot.active) continue;
      if (pslot.tossAnim > 0) pslot.tossAnim = Math.max(0, pslot.tossAnim - dt * 3.8);
      const tossArc = Math.sin(pslot.tossAnim * Math.PI);
      pslot.stirGroup.rotation.y += dt * (2.8 + pslot.tossAnim * 13.5);
      pslot.stirGroup.position.y = (pslot.broth.position.y + 0.04) + tossArc * 0.28 + Math.sin(elapsed * 12) * 0.012;
      if (Math.random() < dt * 6) {
        spawnScrubBubbles(7.41, FLOOR2_Y + 0.96, -0.1 + pslot.worldPos.z, 0xffedb5, 1);
      }
    }
    // Animated chopping chef knife on Hinoki Sushi Board
    if (animated.sushiBoard && animated.sushiBoard.chopAnim > 0) {
      animated.sushiBoard.chopAnim = Math.max(0, animated.sushiBoard.chopAnim - dt * 6.5);
      const cArc = Math.sin(animated.sushiBoard.chopAnim * Math.PI);
      animated.sushiBoard.knifeGroup.position.y = 0.12 + cArc * 0.22;
      animated.sushiBoard.knifeGroup.position.x = -0.18 + cArc * 0.16;
      animated.sushiBoard.knifeGroup.rotation.z = -cArc * 0.45;
    }
    // Gentle bobbing & rosy steam on Copper Sake Warmer while warming!
    if (animated.sakeSlot) {
      if (animated.sakeSlot.warming) {
        animated.sakeSlot.flask.position.y = animated.sakeSlot.baseY + Math.sin(elapsed * 10) * 0.025 + 0.02;
        if (Math.random() < dt * 7) {
          spawnScrubBubbles(7.41, FLOOR2_Y + 0.94, -0.1 + animated.sakeSlot.worldPos.z, 0xffb8d4, 1);
        }
      } else {
        animated.sakeSlot.flask.position.y = animated.sakeSlot.baseY;
      }
    }
    // Subtle pulse bob on floating 3D cooking progress badges
    for (const [, cb] of animated.cookBadges.entries()) {
      if (!cb.sprite.visible) continue;
      cb.sprite.position.y = cb.baseY + (cb.pulse ? Math.sin(elapsed * 7.5) * 0.045 : Math.sin(elapsed * 3.0) * 0.018);
    }
    if (tutBeaconGroup.visible) {
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.14;
      tutRing.scale.setScalar(pulse);
      tutRing.rotation.z = elapsed * 0.9;
      tutBeamMat.opacity = 0.16 + Math.sin(elapsed * 3.8) * 0.07;
      tutArrow.position.y = 1.48 + Math.sin(elapsed * 5.2) * 0.16;
      tutArrow.rotation.y = elapsed * 2.1;
      tutSprite.position.y = 2.34 + Math.sin(elapsed * 4.0) * 0.06;
    }
  };

  return {
    tex,
    FLOOR2_Y,
    colliders,
    interactables,
    tubs,
    diningTables,
    placedDecorItems,
    placementSurfaces,
    puddles: animated.puddles,
    bridgeStartZ: -10.8,
    foyerEntryPoint: new THREE.Vector3(0, 0, -6.2),
    receptionPoint: new THREE.Vector3(3.4, 0, -7.2),
    foxClerkPos: new THREE.Vector3(4.8, 0, -9.15),
    boilerPoint: new THREE.Vector3(6.1, 0, -3.2),
    stairBottomPoint: new THREE.Vector3(3.4, 0, 6.95),
    stairTopPoint: new THREE.Vector3(-4.6, FLOOR2_Y, 6.95),
    kitchenChefPos: new THREE.Vector3(5.65, FLOOR2_Y, -1.2),
    kitchenChefPos2: new THREE.Vector3(5.65, FLOOR2_Y, 1.85),
    waiterIdlePos: new THREE.Vector3(-4.2, FLOOR2_Y, 3.8),
    waiterIdlePos2: new THREE.Vector3(5.2, FLOOR2_Y, 4.95),
    dishSinkPos: new THREE.Vector3(6.1, FLOOR2_Y, 5.45),
    dishSinkWorldPos,
    setDishSinkVisual,
    getWalkableFloorY,
    applyTubVisual,
    setShopStage,
    applyFloorSkin,
    applyWallSkin,
    canPlaceAt,
    placeDecorItem,
    removeDecorItem,
    unlockSouvenirVisual,
    setWeather,
    setBoilerClogged,
    spawnPuddle,
    removePuddle,
    spawnScrubBubbles,
    spawnCoinBurst,
    spawnGodGoldRain,
    spawnLeafBurst,
    setStationStockVisual,
    setGrillVisual,
    setPotVisual,
    setSushiChopVisual,
    setSakeWarmVisual,
    setCookBadge,
    setTableDishVisual,
    setTutorialBeacon,
    setGraphicsMode,
    updateAtmosphere,
  };
}

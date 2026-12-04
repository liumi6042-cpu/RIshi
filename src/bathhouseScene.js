import * as THREE from 'three';
import { buildSharedTextures, createBox, createPixelTexture, getVoxelMaterial } from './voxelBuilder.js';
import { VoxelGrid } from './voxelEngine.js';
import {
  buildAnimatedManekiNeko,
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
  buildReceptionDeskProps,
  buildSouvenirDisplayShelf,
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
  const paper = 0xffdd8f;
  const paperHot = 0xfff0b8;
  const motif = 0xd4671c;

  g.box(-3, 0, -3, 3, 0, 3, darkWood);
  g.box(-4, 1, -4, 4, 1, 4, trim);
  g.box(-4, 10, -4, 4, 10, 4, trim);
  g.box(-3, 11, -3, 3, 11, 3, darkWood);
  g.box(-4, 2, -4, 4, 9, 4, paper, true);
  g.box(-3, 3, -3, 3, 8, 3, paperHot, true);
  for (const cx of [-4, 4]) {
    for (const cz of [-4, 4]) g.box(cx, 2, cz, cx, 9, cz, trim);
  }
  const pattern = [
    [0, 3], [-1, 4], [1, 4], [-2, 5], [2, 5], [-2, 6], [2, 6],
    [-1, 7], [1, 7], [0, 8], [0, 5], [0, 6],
  ];
  for (const [u, y] of pattern) {
    g.set(u, y, 4, motif, false);
    g.set(u, y, -4, motif, false);
    g.set(4, y, u, motif, false);
    g.set(-4, y, u, motif, false);
  }
  if (cordTop >= 12) g.box(0, 12, 0, 0, cordTop, 0, darkWood);
  return g.compile({ voxelSize: 0.072 * scale, emissiveBoost: 1.45, castShadow: false, receiveShadow: false });
}

function buildVoxelBoilerFurnace() {
  const g = new VoxelGrid();
  const s1 = 0xa89b90, s2 = 0x918378, s3 = 0xb8aa9e, darkBrick = 0x5c4d44;
  const fireBright = 0xffcf40, fireOrange = 0xff6212, fireRed = 0xd9320a;
  const pickStone = (x, y, z) => {
    const h = Math.abs(x * 7 + y * 13 + z * 5) % 4;
    return h === 0 ? s3 : h === 1 ? s1 : h === 2 ? s2 : 0x9c8e82;
  };
  for (let x = -7; x <= 7; x++) {
    for (let z = -8; z <= 8; z++) {
      g.set(x, 0, z, pickStone(x, 0, z));
      if (x >= -6 && z >= -7 && z <= 7) g.set(x, 1, z, pickStone(x, 1, z));
    }
  }
  for (let y = 2; y <= 14; y++) {
    for (let x = -5; x <= 6; x++) {
      for (let z = -6; z <= 6; z++) {
        const inArchX = x <= 1;
        const inArchZ = Math.abs(z) <= 3;
        const inArchY = y <= 8 || (y === 9 && Math.abs(z) <= 2) || (y === 10 && Math.abs(z) <= 1);
        if (inArchX && inArchZ && inArchY) {
          if (x === 1) g.set(x, y, z, darkBrick);
          continue;
        }
        g.set(x, y, z, pickStone(x, y, z));
      }
    }
  }
  for (let x = -6; x <= 6; x++) {
    for (let z = -7; z <= 7; z++) g.set(x, 15, z, pickStone(x, 15, z));
  }
  for (let y = 16; y <= 23; y++) {
    const shrink = y < 19 ? 1 : y < 22 ? 2 : 3;
    for (let x = -5 + shrink; x <= 6; x++) {
      for (let z = -6 + shrink; z <= 6 - shrink; z++) g.set(x, y, z, pickStone(x, y, z));
    }
  }
  for (let x = -3; x <= 0; x++) {
    for (let z = -2; z <= 2; z++) {
      g.set(x, 2, z, fireRed, true);
      if (Math.abs(z) <= 1 || x >= -1) g.set(x, 3, z, fireOrange, true);
    }
  }
  g.box(-2, 4, -1, 0, 5, 1, fireOrange, true);
  g.box(-1, 4, -1, 0, 6, 1, fireBright, true);
  g.set(-1, 7, 0, fireBright, true);
  return g.compile({ voxelSize: 0.155, roughness: 0.88, jitter: 0.055, emissiveBoost: 1.9 });
}

function buildVoxelPagoda() {
  const g = new VoxelGrid();
  const roof = 0x2b263d, roofEdge = 0x453b59, wood = 0x7a2b1c, glow = 0xffc864;
  for (let tier = 0; tier < 3; tier++) {
    const baseY = tier * 9;
    const halfW = 7 - tier;
    g.box(-halfW + 2, baseY + 1, -halfW + 2, halfW - 2, baseY + 6, halfW - 2, glow, true);
    for (const sx of [-halfW + 2, halfW - 2]) {
      for (const sz of [-halfW + 2, halfW - 2]) g.box(sx, baseY + 1, sz, sx, baseY + 6, sz, wood);
    }
    const rw = halfW + 2;
    g.box(-rw, baseY + 7, -rw, rw, baseY + 7, rw, roof);
    g.box(-rw + 1, baseY + 8, -rw + 1, rw - 1, baseY + 8, rw - 1, roofEdge);
    for (const cx of [-rw - 1, rw + 1]) {
      for (const cz of [-rw - 1, rw + 1]) {
        g.set(cx, baseY + 8, cz, roofEdge);
        g.set(cx, baseY + 9, cz, roofEdge);
      }
    }
  }
  g.box(0, 27, 0, 0, 34, 0, 0xffcc52, true);
  return g.compile({ voxelSize: 0.34, emissiveBoost: 1.4, castShadow: false, receiveShadow: false });
}

function buildVoxelYuzuFloater() {
  const g = new VoxelGrid();
  g.ellipsoid(0, 2, 0, 2.3, 1.9, 2.3, 0xffbe0b, true);
  g.box(-1, 3, -1, 1, 3, 1, 0xffdf59, true);
  g.set(1, 4, 0, 0x45a832);
  g.set(2, 4, 0, 0x52c43a);
  return g.compile({ voxelSize: 0.075, emissiveBoost: 1.2, castShadow: false });
}

function buildVoxelSteamPuff() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfff2dc,
    emissive: 0xffc882,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.32,
    roughness: 1.0,
    depthWrite: false,
  });
  for (const [x, y, z, s] of [[0, 0, 0, 0.36], [0.2, 0.16, 0.08, 0.28], [-0.18, 0.18, -0.06, 0.26], [0.04, 0.34, 0.02, 0.22]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat);
    m.position.set(x, y, z);
    group.add(m);
  }
  return group;
}

function buildVoxelTokenOnTray(iconColor, accentColor) {
  const g = new VoxelGrid();
  g.box(-4, 0, -4, 4, 1, 4, 0x6e3b1b);
  g.box(-3, 2, -3, 3, 2, 3, 0xc27f40);
  g.box(-2, 3, -1, 2, 3, 1, iconColor, true);
  g.box(-1, 3, -2, 1, 3, 2, iconColor, true);
  g.set(0, 3, 2, accentColor);
  return g.compile({ voxelSize: 0.068, emissiveBoost: 1.25 });
}

export function buildBathhouseScene(scene) {
  const tex = buildSharedTextures();
  tex.woodFloorMap.repeat.set(11, 12);
  tex.woodFloorRoughness.repeat.set(11, 12);

  // Additional Floor Skin Textures (Redwood & Japanese Hot-Spring Stone!)
  const redwoodFloorMap = createPixelTexture('redwoodFloorMap', 64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#5e1f14';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#6b2416', '#591c11', '#75291a', '#4f180f'];
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      ctx.fillStyle = cols[row % cols.length];
      ctx.fillRect(0, y, w, 15);
      ctx.fillStyle = '#2b0b06';
      ctx.fillRect(0, y + 15, w, 1);
      ctx.fillRect((row * 19 + 11) % w, y, 1, 15);
    }
  }, 11, 12, true);

  const stoneFloorMap = createPixelTexture('stoneFloorMap', 64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#5c5852';
    ctx.fillRect(0, 0, w, h);
    const cols = ['#6e6961', '#635e57', '#787269', '#5a554f'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = cols[(r * 3 + c) % cols.length];
        ctx.fillRect(c * 16 + 1, r * 16 + 1, 14, 14);
      }
    }
  }, 11, 12, true);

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
    sushiKnife: null,
    bubbles: [],
    puddles: [],
    riverStrips: [],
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

  const woodFloorBump = createPixelTexture('woodFloorBump', 64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(0, y + 1, w, 13);
      ctx.fillStyle = '#181818';
      ctx.fillRect(0, y + 15, w, 1);
      ctx.fillRect((row * 19 + 11) % w, y, 1, 15);
    }
  }, 11, 12, false);

  // --- 100% ALL-WARM SOFT ATMOSPHERIC LIGHTING RIG ---
  scene.background = new THREE.Color(0x16142e);
  scene.fog = new THREE.FogExp2(0x28130a, 0.013);

  scene.add(new THREE.AmbientLight(0xff9234, 0.5));
  scene.add(new THREE.HemisphereLight(0xffb554, 0x732d0d, 1.05));

  const warmRimDir = new THREE.DirectionalLight(0xff963d, 0.45);
  warmRimDir.position.set(-12, 16, -24);
  scene.add(warmRimDir);

  const warmShadowLight = new THREE.DirectionalLight(0xff8e2b, 1.22);
  warmShadowLight.position.set(5.5, 13.5, 4.5);
  warmShadowLight.castShadow = true;
  warmShadowLight.shadow.mapSize.set(2048, 2048);
  warmShadowLight.shadow.camera.near = 1;
  warmShadowLight.shadow.camera.far = 40;
  warmShadowLight.shadow.camera.left = -18;
  warmShadowLight.shadow.camera.right = 14;
  warmShadowLight.shadow.camera.top = 14;
  warmShadowLight.shadow.camera.bottom = -14;
  warmShadowLight.shadow.bias = -0.0008;
  scene.add(warmShadowLight);

  // Twinkling twilight stars
  const starGroup = new THREE.Group();
  const starWarmMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.45, 0.85), toneMapped: false });
  const starSoftMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.25, 1.05), toneMapped: false });
  for (let i = 0; i < 120; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44 + 0.07;
    const r = 48;
    const s = 0.14 + Math.random() * 0.18;
    const star = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), i % 2 === 0 ? starWarmMat : starSoftMat);
    star.position.set(Math.cos(theta) * Math.cos(phi) * r, Math.sin(phi) * r + 2, Math.sin(theta) * Math.cos(phi) * r);
    starGroup.add(star);
  }
  scene.add(starGroup);

  const floorMat = new THREE.MeshPhysicalMaterial({
    map: tex.woodFloorMap,
    bumpMap: woodFloorBump,
    bumpScale: 0.028,
    roughnessMap: tex.woodFloorRoughness,
    roughness: 0.65,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.58,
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

  // Shoji perimeter walls (tracked so Wall Skins can tint their glowing paper live!)
  const shojiWallGroups = [];
  const shoji60 = buildDetailedShojiWall(6.2, 3.85);
  const shoji64 = buildDetailedShojiWall(6.4, 3.85);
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
  entryArch.position.set(0, 3.25, -10.62);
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

  // Upper 2nd-Floor Shoji Windows (y = 3.90 -> 7.65)
  const upperWall = buildDetailedShojiWall(6.4, 3.70);
  for (const [ux, uz, rot] of [
    [-6.0, -10.85, 0], [0, -10.85, 0], [6.0, -10.85, 0],
    [-6.0, 8.7, Math.PI], [0, 8.7, Math.PI], [6.0, 8.7, Math.PI],
    [9.3, -7.4, -Math.PI / 2], [9.3, -1.0, -Math.PI / 2], [9.3, 5.4, -Math.PI / 2],
    [-9.3, -7.4, Math.PI / 2], [-9.3, -1.0, Math.PI / 2], [-9.3, 5.4, Math.PI / 2],
  ]) {
    const uw = upperWall.clone();
    uw.position.set(ux, FLOOR2_Y + 0.02, uz);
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
  // Glowing veranda deck lanterns on corners (standing, no tall cord)
  for (const [lx, lz] of [[-15.8, -8.0], [-15.8, 6.8], [-15.8, -0.6]]) {
    const lpost = buildVoxelLantern(0.62, 11);
    lpost.position.set(lx, 0.75, lz);
    terraceGroup.add(lpost);
    const halo = createSoftGlowHalo(2.2, 0.4, 0xffaa44);
    halo.position.set(lx, 1.05, lz);
    terraceGroup.add(halo);
    animated.glowHalos.push({ sprite: halo, baseOpacity: 0.4, phase: Math.random() * 6 });
  }
  const terraceLight = new THREE.PointLight(0xff9436, 5.8, 15, 1.3);
  terraceLight.position.set(-12.8, 3.0, -0.6);
  terraceGroup.add(terraceLight);

  const terraceColliders = [];

  // --- Hanging Lanterns & Stage 3 Festoon Upgrade ---
  const addHangingLantern = (x, y, z, scale = 1.0, addLight = false, lightIntensity = 5.6, parent = scene, cordTop = 18) => {
    const g = buildVoxelLantern(scale, cordTop);
    g.position.set(x, y, z);
    parent.add(g);
    animated.lanternMeshes.push({ group: g, phase: Math.random() * Math.PI * 2 });

    const innerHalo = createSoftGlowHalo(2.4 * scale, 0.44, 0xffb347);
    innerHalo.position.set(x, y + 0.35 * scale, z);
    parent.add(innerHalo);
    const outerHalo = createSoftGlowHalo(4.6 * scale, 0.17, 0xff7b1f);
    outerHalo.position.set(x, y + 0.35 * scale, z);
    parent.add(outerHalo);
    const phase = Math.random() * 10;
    animated.glowHalos.push({ sprite: innerHalo, baseOpacity: 0.44, phase });
    animated.glowHalos.push({ sprite: outerHalo, baseOpacity: 0.17, phase });

    if (addLight) {
      const pl = new THREE.PointLight(0xff8a24, lightIntensity, 16, 1.25);
      pl.position.set(x, y + 0.12, z);
      parent.add(pl);
      animated.lanternLights.push({ light: pl, base: lightIntensity, phase });
    }
  };

  // 1F Warm Lanterns (short ceiling cords so ZERO sticks ever poke through the 2F floor!)
  addHangingLantern(-1.75, 2.7, -10.2, 0.95, true, 5.2, scene, 13);
  addHangingLantern(1.75, 2.7, -10.2, 0.95, false, 0, scene, 13);
  addHangingLantern(0, 2.72, -7.2, 1.08, true, 6.0, scene, 12);
  addHangingLantern(-5.6, 2.72, 2.4, 1.02, true, 5.8, scene, 12);
  addHangingLantern(-0.2, 2.72, -2.0, 1.12, true, 6.6, scene, 12);
  addHangingLantern(5.4, 2.72, 2.2, 1.02, true, 5.6, scene, 12);
  addHangingLantern(1.4, 2.72, 4.6, 0.98, true, 5.2, scene, 12);

  // 2F Izakaya Warm Hanging Lanterns (all mounted cleanly high at y = 6.65 under the rafters!)
  const secondFloorGroup = new THREE.Group();
  secondFloorGroup.visible = false;
  scene.add(secondFloorGroup);
  addHangingLantern(-6.2, 6.65, 2.2, 1.15, true, 6.4, secondFloorGroup, 18);
  addHangingLantern(-6.2, 6.65, -2.6, 1.15, true, 6.2, secondFloorGroup, 18);
  addHangingLantern(-6.2, 6.65, -7.2, 1.05, false, 0, secondFloorGroup, 18);
  addHangingLantern(0.0, 6.65, -2.0, 1.22, true, 6.8, secondFloorGroup, 18);
  addHangingLantern(5.8, 6.65, -2.2, 1.15, true, 6.4, secondFloorGroup, 18);
  addHangingLantern(5.8, 6.65, 2.6, 1.15, true, 6.2, secondFloorGroup, 18);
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

  // Sparse subtle warm dust motes high near ceiling
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xffd088, transparent: true, opacity: 0.34 });
  for (let i = 0; i < 14; i++) {
    const s = 0.026 + Math.random() * 0.022;
    const mote = createBox(s, s, s, moteMat, (Math.random() - 0.5) * 15.0, 2.6 + Math.random() * 2.6, -8.5 + Math.random() * 15.0);
    scene.add(mote);
    animated.warmMotes.push({ mesh: mote, baseX: mote.position.x, baseZ: mote.position.z, speedY: 0.08 + Math.random() * 0.1, phase: Math.random() * 6.28 });
  }

  // --- Outside World: River, Vermilion Arched Bridge, Fine Sakura Trees, Pagoda & Rain ---
  const outsideGroup = new THREE.Group();
  scene.add(outsideGroup);

  const riverMat = new THREE.MeshPhysicalMaterial({ color: 0x1b2447, emissive: 0x1a152e, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.2, clearcoat: 0.8 });
  outsideGroup.add(createBox(68, 0.3, 36, riverMat, -2, -1.25, -24));

  for (let i = 0; i < 20; i++) {
    const strip = createBox(
      0.9 + Math.random() * 1.6,
      0.04,
      0.24,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.0, 0.32), transparent: true, opacity: 0.52, toneMapped: false }),
      (Math.random() - 0.5) * 20,
      -1.08,
      -12.5 - Math.random() * 16
    );
    outsideGroup.add(strip);
    animated.riverStrips.push({ mesh: strip, baseX: strip.position.x, phase: Math.random() * 6.28 });
  }

  outsideGroup.add(buildDetailedBridge(-10.8));

  const bridgeLight = new THREE.PointLight(0xff8e2b, 8.0, 20, 1.3);
  bridgeLight.position.set(0, 2.5, -14.8);
  scene.add(bridgeLight);

  // Fine-Voxel Cherry Blossom Trees positioned neatly framing bridge & the Stage 4 Outdoor Terrace!
  const fineSakuraTemplate = buildFineSakuraTree();
  const treePositions = [
    [-6.6, -0.7, -14.8, 1.08, 0.2],
    [6.6, -0.7, -15.2, 1.02, -0.7],
    [-18.8, -0.5, -4.5, 1.25, 1.1],
    [-18.5, -0.5, 4.4, 1.18, 2.3],
    [-12.6, -0.5, -11.4, 1.1, 0.5],
    [-6.4, -0.7, -23.8, 1.28, -1.4],
    [7.4, -0.7, -23.2, 1.18, 0.8],
  ];
  for (const [tx, ty, tz, sc, rotY] of treePositions) {
    const tree = fineSakuraTemplate.clone();
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(sc);
    tree.rotation.y = rotY;
    outsideGroup.add(tree);
  }

  const petalMat = new THREE.MeshBasicMaterial({ color: 0xffb3d1, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 32; i++) {
    const petal = createBox(0.09, 0.035, 0.09, petalMat, -4 + (Math.random() - 0.5) * 24, 1 + Math.random() * 5.8, -12.5 - Math.random() * 13);
    scene.add(petal);
    animated.petals.push({ mesh: petal, speedY: 0.24 + Math.random() * 0.2, driftX: 0.22 + Math.random() * 0.25, phase: Math.random() * 6.28 });
  }

  const pagoda = buildVoxelPagoda();
  pagoda.position.set(-14.5, -0.8, -26.0);
  outsideGroup.add(pagoda);

  const rainGroup = new THREE.Group();
  rainGroup.visible = false;
  outsideGroup.add(rainGroup);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0x99d6ff, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 85; i++) {
    const drop = createBox(0.04, 0.55, 0.04, rainMat, (Math.random() - 0.5) * 28, Math.random() * 9.0, -11.5 - Math.random() * 14);
    rainGroup.add(drop);
    animated.rainDrops.push({ mesh: drop, speed: 9.5 + Math.random() * 3.5 });
  }
  const setWeather = (mode) => {
    weatherMode = mode;
    rainGroup.visible = mode === 'rain';
  };

  // --- BATH TUB FACTORY (Used for 2 Starter Tubs AND Player-Placed Custom DIY Tubs!) ---
  const tubs = [];
  const createBathTub = ({ id, name, x, z, rotY = 0, w = 3.3, d = 2.7, isCold = false, isHerb = false, isLuxury = false, initialHerb = 'yuzu', isCustom = false }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);

    g.add(buildDetailedHinokiTub(w, d, isCold, isLuxury));

    const style = HERB_STYLES[isCold ? 'cold' : initialHerb];
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: style.color,
      emissive: style.emissive,
      emissiveIntensity: style.emissiveIntensity,
      roughness: 0.16,
      metalness: 0.05,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });
    const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.58, 0.16, d - 0.58), waterMat);
    waterMesh.position.set(0, 0.55, 0);
    g.add(waterMesh);

    const waterLight = new THREE.PointLight(isCold ? 0x66dec8 : style.color, isCold ? 1.1 : 3.2, isCold ? 3.2 : 5.8, 1.6);
    waterLight.position.set(0, 1.0, 0);
    g.add(waterLight);

    const floaters = [];
    for (let i = 0; i < 6; i++) {
      const f = buildVoxelYuzuFloater();
      f.position.set((Math.random() - 0.5) * (w - 1.15), 0.56, (Math.random() - 0.5) * (d - 1.05));
      f.userData = { phase: Math.random() * 6.28, baseScale: 0.85 + Math.random() * 0.3 };
      g.add(f);
      floaters.push(f);
    }

    const tubSteam = [];
    for (let i = 0; i < 6; i++) {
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
      waterLight,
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
    tub.waterLight.color.setHex(tub.isCold ? 0x66dec8 : st.color);
    tub.waterLight.intensity = tub.muddyBoss || tub.dirty ? 0.3 : tub.isCold ? 1.1 : 3.2;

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
    for (let layer = 0; layer < 4; layer++) tg.box(-4, layer * 2, -3, 4, layer * 2 + 1, 3, layer % 2 ? 0xf5efe6 : 0xffffff);
    sg.add(tg.compile({ voxelSize: 0.068, roughness: 0.9 }));
  });
  addPickupStation(1.34, 'milk', '拿取「冰牛奶」', (sg) => {
    sg.add(createBox(0.62, 0.06, 0.62, 0x78441f, 0, 0.03, 0));
    for (const [mx, mz] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) {
      sg.add(createBox(0.17, 0.34, 0.17, 0xf2f7ff, mx, 0.22, mz));
      sg.add(createBox(0.11, 0.1, 0.11, 0xd8e8ff, mx, 0.42, mz));
      sg.add(createBox(0.13, 0.07, 0.13, 0xe6353b, mx, 0.5, mz));
    }
  });
  addPickupStation(2.04, 'dango', '拿取「三色团子」', (sg) => {
    sg.add(createBox(0.64, 0.06, 0.64, 0x78441f, 0, 0.03, 0));
    for (const sz of [-0.15, 0.15]) {
      sg.add(createBox(0.54, 0.04, 0.04, 0xc79252, 0, 0.13, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0xff85b3, -0.15, 0.14, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0xfff8e7, 0, 0.14, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0x78c94b, 0.15, 0.14, sz));
    }
  });
  addPickupStation(2.68, 'matcha', '按住精准现沏「热抹茶」', (sg) => {
    const matchaSet = buildDetailedMatchaAndLantern(); matchaSet.rotation.y = Math.PI / 2; sg.add(matchaSet);
  }, true);

  // --- STONE BRICK BOILER FURNACE ---
  const boilerGroup = new THREE.Group();
  boilerGroup.position.set(7.7, 0, -3.2);
  scene.add(boilerGroup);
  boilerGroup.add(buildVoxelBoilerFurnace());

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
  // 2ND FLOOR「百鬼食堂」OPEN IZAKAYA KITCHEN & DINING TABLES (y = FLOOR2_Y)
  // =========================================================================
  const kitchenGroup = new THREE.Group();
  kitchenGroup.position.set(7.75, FLOOR2_Y, -0.1);
  secondFloorGroup.add(kitchenGroup);

  // Long warm timber open-kitchen counter (8.4m long along East wing!)
  const kitchenCounter = buildDetailedCounter(8.4, 1.52, 0.96);
  kitchenCounter.rotation.y = Math.PI / 2;
  kitchenGroup.add(kitchenCounter);
  addCollider(6.75, 9.0, -4.45, 4.25, 'kitchen2', 2);

  // High Overhead wooden Izakaya canopy beam + glowing red Noren curtains (NO front pillars blocking walkways!)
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

  // Helper to add a 2F Kitchen Cooking Station (with stock badge + grill live visuals!)
  const addKitchenStation = (zLocal, dishId, kind, label, buildStationFn) => {
    const sg = new THREE.Group();
    sg.position.set(-0.22, 0.99, zLocal);
    const itemVisual = new THREE.Group();
    buildStationFn(sg, itemVisual);
    sg.add(itemVisual);

    const emptySprite = createOutOfStockSprite('📦 食材缺货 · 点进货');
    sg.add(emptySprite);
    animated.emptyBadges.push({ sprite: emptySprite, baseY: 0.78, phase: zLocal * 1.7 + 2.0 });

    const proxy = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 1.05), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.set(0, 0.34, 0);
    sg.add(proxy);
    kitchenGroup.add(sg);
    stationVisuals.set(dishId, { group: sg, itemVisual, emptySprite });
    interactables.push({
      mesh: proxy,
      type: 'cook',
      id: dishId,
      label,
      data: { dishId, kind, label, worldPos: new THREE.Vector3(7.53, FLOOR2_Y + 1.15, -0.1 + zLocal) },
    });
  };

  // Build Charcoal Grill Brazier with live glowing embers & color-shifting sizzling dish mesh!
  const buildCharcoalGrillStation = (dishId, sg, itemVisual) => {
    // Dark stone & iron hibachi charcoal brazier
    sg.add(createBox(0.76, 0.24, 0.84, 0x2c2524, 0, 0.12, 0));
    sg.add(createBox(0.62, 0.08, 0.68, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.62, 0.14), toneMapped: false }), 0, 0.23, 0));
    // Iron grill grate bars
    for (let gx = -0.26; gx <= 0.27; gx += 0.13) {
      sg.add(createBox(0.03, 0.03, 0.72, 0x45454a, gx, 0.28, 0));
    }
    const grillLight = new THREE.PointLight(0xff6b1c, 2.4, 4.2, 1.6);
    grillLight.position.set(0, 0.52, 0);
    sg.add(grillLight);

    // Raw ingredient tray beside grate (hides when out of stock)
    const trayDish = buildServedDishMesh(dishId);
    trayDish.scale.setScalar(0.75);
    trayDish.position.set(0.0, 0.32, 0.0);
    itemVisual.add(trayDish);

    // Live sizzling item sitting right on the charcoal grate (flips 180° & brushes glossy glaze halfway!)
    const liveGroup = new THREE.Group();
    liveGroup.position.set(0, 0.35, 0);
    liveGroup.visible = false;
    const liveMat = new THREE.MeshStandardMaterial({ color: 0xe68b67, emissive: 0x331405, emissiveIntensity: 0.4, roughness: 0.45 });
    const liveBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.34), liveMat);
    liveGroup.add(liveBody);
    // Seared grill marks + glossy glaze stripes visible on the flipped side!
    const glazeMat = new THREE.MeshStandardMaterial({ color: 0x9e3b10, emissive: 0x451404, emissiveIntensity: 0.35, roughness: 0.2 });
    const glazeBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.05), glazeMat);
    glazeBar1.position.set(0, -0.055, -0.08);
    liveGroup.add(glazeBar1);
    const glazeBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.05), glazeMat);
    glazeBar2.position.set(0, -0.055, 0.08);
    liveGroup.add(glazeBar2);
    sg.add(liveGroup);
    animated.grillSlots.set(dishId, {
      liveMesh: liveGroup,
      liveMat,
      glazeMat,
      state: 'idle',
      targetRotX: 0,
      flipHop: 0,
      worldPos: sg.position.clone(),
    });
  };

  addKitchenStation(-3.35, 'eel', 'grill', '炭火烤制「蒲烧鳗鱼」（需翻面刷酱）', (sg, iv) => buildCharcoalGrillStation('eel', sg, iv));
  addKitchenStation(-2.05, 'fish', 'grill', '炭火烤制「盐烤秋刀鱼」（需翻面刷酱）', (sg, iv) => buildCharcoalGrillStation('fish', sg, iv));

  // Station 3: Steaming Ramen Wok / Boiler Pot (Interactive Wiggle/Click Stir-Fry!)
  addKitchenStation(-0.72, 'ramen', 'pot', '下锅翻炒颠勺煮「妖怪豚骨拉面」', (sg, iv) => {
    sg.add(createBox(0.78, 0.44, 0.78, 0x5c3620, 0, 0.22, 0));
    const broth = createBox(0.62, 0.08, 0.62, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.42), toneMapped: false }), 0, 0.44, 0);
    sg.add(broth);
    const bowl = buildServedDishMesh('ramen');
    bowl.position.set(0, 0.48, 0);
    iv.add(bowl);
    // Live stirring ingredients + wooden ladle that swirl & toss in the air when cooking!
    const stirGroup = new THREE.Group();
    stirGroup.position.set(0, 0.49, 0);
    stirGroup.visible = false;
    stirGroup.add(createBox(0.28, 0.08, 0.24, 0xffe28a, -0.06, 0.04, 0.04)); // noodles clump
    stirGroup.add(createBox(0.14, 0.06, 0.14, 0xd46a4c, 0.12, 0.06, -0.08)); // chashu slice
    stirGroup.add(createBox(0.11, 0.06, 0.11, 0xffb824, -0.14, 0.06, -0.1)); // soft egg
    const ladle = new THREE.Group();
    ladle.add(createBox(0.06, 0.38, 0.06, 0x8f5228, 0.16, 0.22, 0.14));
    ladle.add(createBox(0.14, 0.05, 0.14, 0x6e3a19, 0.12, 0.04, 0.1));
    ladle.rotation.z = -0.35;
    stirGroup.add(ladle);
    sg.add(stirGroup);
    animated.potSlots.set('ramen', { stirGroup, broth, active: false, stirs: 0, tossAnim: 0, worldPos: sg.position.clone() });
    for (let i = 0; i < 3; i++) {
      const puff = buildVoxelSteamPuff();
      puff.position.set((i - 1) * 0.15, 0.55 + i * 0.3, 0);
      sg.add(puff);
      animated.steamCubes.push({ mesh: puff, baseY: 0.55, maxY: 1.85, speed: 0.42, phase: i * 2.1, isCold: false });
    }
  });

  // Station 4: Warm Partitioned Oden Pot (Interactive Stir & Skewer!)
  addKitchenStation(0.62, 'oden', 'pot', '下锅搅炖翻煮「暖胃关东煮」', (sg, iv) => {
    sg.add(createBox(0.76, 0.32, 0.76, 0x8a5228, 0, 0.16, 0));
    const broth = createBox(0.64, 0.06, 0.64, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.98, 0.34), toneMapped: false }), 0, 0.31, 0);
    sg.add(broth);
    sg.add(createBox(0.64, 0.09, 0.04, 0x593216, 0, 0.34, 0));
    sg.add(createBox(0.04, 0.09, 0.64, 0x593216, 0, 0.34, 0));
    const odenMesh = buildServedDishMesh('oden');
    odenMesh.position.set(0, 0.36, 0);
    iv.add(odenMesh);
    const stirGroup = new THREE.Group();
    stirGroup.position.set(0, 0.37, 0);
    stirGroup.visible = false;
    stirGroup.add(createBox(0.16, 0.09, 0.16, 0xf2e4c4, -0.14, 0.05, -0.12)); // daikon
    stirGroup.add(createBox(0.12, 0.09, 0.12, 0xe8b57d, 0.14, 0.05, 0.12)); // chikuwa
    stirGroup.add(createBox(0.13, 0.08, 0.13, 0x736b64, -0.12, 0.05, 0.14)); // konjac
    const ladle = new THREE.Group();
    ladle.add(createBox(0.05, 0.36, 0.05, 0x8f5228, 0.16, 0.2, -0.14));
    ladle.rotation.z = -0.3;
    stirGroup.add(ladle);
    sg.add(stirGroup);
    animated.potSlots.set('oden', { stirGroup, broth, active: false, stirs: 0, tossAnim: 0, worldPos: sg.position.clone() });
  });

  // Station 5: Hinoki Sushi Cutting Board + Animated Gleaming Chef Knife (3 Chops + 1 Roll!)
  addKitchenStation(1.94, 'sushi', 'board', '快切 3 刀再卷制「河童黄瓜寿司」', (sg, iv) => {
    sg.add(createBox(0.64, 0.1, 0.84, 0xd49d5d, 0, 0.05, 0)); // thick hinoki cutting board
    const knifeGroup = new THREE.Group();
    knifeGroup.position.set(-0.14, 0.13, 0.0);
    knifeGroup.add(createBox(0.14, 0.03, 0.42, 0xdce6f0, 0, 0, 0.12)); // steel sushi knife blade
    knifeGroup.add(createBox(0.08, 0.06, 0.18, 0x452210, 0, 0, -0.16)); // knife handle
    sg.add(knifeGroup);
    animated.sushiKnife = { group: knifeGroup, chopAnim: 0 };
    const su = buildServedDishMesh('sushi');
    su.position.set(0.1, 0.11, 0);
    iv.add(su);
  });

  // Station 6: Copper Sakura Sake Warmer
  addKitchenStation(3.24, 'sake', 'sake', '按住控温热「樱花清酒」', (sg, iv) => {
    sg.add(createBox(0.68, 0.28, 0.68, 0x9e532b, 0, 0.14, 0)); // warm copper warmer box
    sg.add(createBox(0.54, 0.06, 0.54, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.85, 0.95), toneMapped: false }), 0, 0.27, 0));
    const sk = buildServedDishMesh('sake');
    sk.position.set(0, 0.31, 0);
    iv.add(sk);
  });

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
    } else if (phase === 'cooking') {
      slot.targetRotX = 0;
      slot.liveMesh.rotation.x = 0;
      slot.liveMat.color.setHex(0xe8946e);
      slot.liveMat.emissive.setHex(0x5c2208);
      slot.liveMat.emissiveIntensity = 0.45;
    } else if (phase === 'needFlip') {
      slot.targetRotX = 0;
      slot.liveMat.color.setHex(0xffa938);
      slot.liveMat.emissive.setHex(0xd4580a);
      slot.liveMat.emissiveIntensity = 0.95;
    } else if (phase === 'flipped') {
      slot.targetRotX = Math.PI;
      if (prev !== 'flipped') slot.flipHop = 1.0;
      slot.liveMat.color.setHex(0xd97324);
      slot.liveMat.emissive.setHex(0x8c3508);
      slot.liveMat.emissiveIntensity = 0.72;
      slot.glazeMat.color.setHex(0xb84610);
    } else if (phase === 'perfect') {
      slot.liveMat.color.setHex(0xffcf3d);
      slot.liveMat.emissive.setHex(0xff9414);
      slot.liveMat.emissiveIntensity = 1.4;
      slot.glazeMat.color.setHex(0xffb424);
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
    if (triggerToss) slot.tossAnim = 1.0;
  };

  const triggerKnifeChop = () => {
    if (animated.sushiKnife) animated.sushiKnife.chopAnim = 1.0;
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

  // --- Dynamic Helpers: Puddles, Scrub Bubbles, Coin Bursts ---
  const spawnPuddle = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0.015, z);
    const pMat = new THREE.MeshPhysicalMaterial({ color: 0x62d6e8, emissive: 0x1a7fa6, emissiveIntensity: 0.35, transparent: true, opacity: 0.72, roughness: 0.12, clearcoat: 0.8 });
    g.add(createBox(0.92, 0.03, 0.68, pMat, 0, 0, 0));
    g.add(createBox(0.45, 0.03, 0.85, pMat, 0.12, 0.002, 0.05));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.05), new THREE.MeshBasicMaterial({ visible: false }));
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
    const c = new THREE.Color(color);
    const mat = new THREE.MeshBasicMaterial({ color: c.multiplyScalar(1.3), transparent: true, opacity: 0.88, toneMapped: false });
    for (let i = 0; i < count; i++) {
      const s = 0.11 + Math.random() * 0.12;
      const b = createBox(s, s, s, mat, x + (Math.random() - 0.5) * 1.15, y + Math.random() * 0.25, z + (Math.random() - 0.5) * 1.15);
      scene.add(b);
      animated.bubbles.push({ mesh: b, vy: 0.95 + Math.random() * 1.1, vx: (Math.random() - 0.5) * 0.85, vz: (Math.random() - 0.5) * 0.85, life: 0.55 + Math.random() * 0.35 });
    }
  };

  const spawnCoinBurst = (x, y, z, count = 5) => {
    for (let i = 0; i < count; i++) {
      const c = createBox(0.18, 0.18, 0.06, coinGlowMat, x, y + 0.6, z);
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

  const updateAtmosphere = (dt, elapsed, boilerTemp, playerPos, blessingActive = false) => {
    const warmth = Math.max(0, Math.min(1, boilerTemp / 100));
    const warmColor = new THREE.Color(blessingActive ? 0xffd258 : 0xff8822);
    const dimWarmColor = new THREE.Color(0xc46b3b);
    const curLanternColor = dimWarmColor.clone().lerp(warmColor, 0.35 + warmth * 0.65);

    warmShadowLight.color.copy(curLanternColor);
    warmShadowLight.intensity = (0.95 + warmth * 0.38) * (blessingActive ? 1.15 : 1);

    for (const l of animated.lanternLights) {
      const flicker = 1 + Math.sin(elapsed * 3.8 + l.phase) * 0.05;
      l.light.intensity = l.base * (0.8 + warmth * 0.26) * flicker * (blessingActive ? 1.15 : 1);
      l.light.color.copy(curLanternColor);
    }
    for (const h of animated.glowHalos) {
      const breathe = 1 + Math.sin(elapsed * 2.6 + h.phase) * 0.09;
      h.sprite.material.opacity = h.baseOpacity * (0.72 + warmth * 0.32) * breathe;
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
      for (const rd of animated.rainDrops) {
        rd.mesh.position.y -= dt * rd.speed;
        if (rd.mesh.position.y < -1.0) rd.mesh.position.y = 8.8;
      }
    }
    for (const m of animated.warmMotes) {
      m.mesh.position.y += dt * m.speedY;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.9 + m.phase) * 0.35;
      m.mesh.position.z = m.baseZ + Math.cos(elapsed * 0.8 + m.phase) * 0.35;
      if (m.mesh.position.y > 5.4) m.mesh.position.y = 2.6;
    }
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
    for (const p of animated.petals) {
      p.mesh.position.y -= dt * p.speedY;
      p.mesh.position.x += Math.sin(elapsed * 1.4 + p.phase) * dt * p.driftX;
      p.mesh.rotation.x += dt * 1.4;
      p.mesh.rotation.y += dt * 1.1;
      if (p.mesh.position.y < -0.5) p.mesh.position.y = 5.8;
    }
    for (const rs of animated.riverStrips) {
      rs.mesh.position.x = rs.baseX + Math.sin(elapsed * 1.6 + rs.phase) * 0.28;
    }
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
        const target = new THREE.Vector3(playerPos.x, playerPos.y - 0.35, playerPos.z);
        gc.mesh.position.lerp(target, Math.min(1, dt * 7.2));
        if (gc.mesh.position.distanceTo(target) < 0.65 || gc.age > gc.collectAt + 1.5) {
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
    // Live sizzling charcoal grill flip-hop + pulse + smoke puffs!
    for (const [, slot] of animated.grillSlots.entries()) {
      if (slot.state === 'idle') continue;
      slot.liveMesh.rotation.x += (slot.targetRotX - slot.liveMesh.rotation.x) * Math.min(1, dt * 11);
      if (slot.flipHop > 0) slot.flipHop = Math.max(0, slot.flipHop - dt * 3.8);
      const hopY = Math.sin(slot.flipHop * Math.PI) * 0.28;
      const needPulse = slot.state === 'needFlip' ? Math.abs(Math.sin(elapsed * 9)) * 0.045 : 0;
      slot.liveMesh.position.y = 0.35 + Math.sin(elapsed * 16) * 0.012 + hopY + needPulse;
      const smokeRate = slot.state === 'burnt' ? 12 : slot.state === 'needFlip' ? 9 : 6;
      if (Math.random() < dt * smokeRate) {
        const col = slot.state === 'burnt' ? 0x262120 : slot.state === 'perfect' ? 0xffd252 : slot.state === 'needFlip' ? 0xff9130 : 0xffe4c4;
        const wx = 7.53;
        const wy = FLOOR2_Y + 1.38;
        const wz = -0.1 + slot.worldPos.z;
        spawnScrubBubbles(wx, wy, wz, col, 1);
      }
    }
    // Live stirring / wok-toss animation on 2F boiling pots!
    for (const [, pslot] of animated.potSlots.entries()) {
      if (!pslot.active) continue;
      if (pslot.tossAnim > 0) pslot.tossAnim = Math.max(0, pslot.tossAnim - dt * 4.2);
      const tossArc = Math.sin(pslot.tossAnim * Math.PI);
      pslot.stirGroup.rotation.y += dt * (2.6 + pslot.tossAnim * 12.0);
      pslot.stirGroup.position.y = (pslot.broth.position.y + 0.05) + tossArc * 0.24 + Math.sin(elapsed * 12) * 0.012;
      if (Math.random() < dt * 5) {
        spawnScrubBubbles(7.53, FLOOR2_Y + 1.5, -0.1 + pslot.worldPos.z, 0xffedb5, 1);
      }
    }
    // Animated chopping chef knife on Hinoki Sushi Board
    if (animated.sushiKnife && animated.sushiKnife.chopAnim > 0) {
      animated.sushiKnife.chopAnim = Math.max(0, animated.sushiKnife.chopAnim - dt * 6.5);
      const cArc = Math.sin(animated.sushiKnife.chopAnim * Math.PI);
      animated.sushiKnife.group.position.y = 0.13 + cArc * 0.18;
      animated.sushiKnife.group.rotation.x = -cArc * 0.42;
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
    kitchenChefPos: new THREE.Vector3(5.65, FLOOR2_Y, -0.1),
    waiterIdlePos: new THREE.Vector3(-4.5, FLOOR2_Y, 3.8),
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
    triggerKnifeChop,
    setTableDishVisual,
    updateAtmosphere,
  };
}

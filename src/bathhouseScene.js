import * as THREE from 'three';
import { buildSharedTextures, createBox, createPixelTexture, getVoxelMaterial } from './voxelBuilder.js';
import { VoxelGrid } from './voxelEngine.js';
import {
  buildBathDeckProps,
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
  buildForegroundRailing,
  createSoftGlowHalo,
} from './voxelArchitecture.js';

export const HERB_STYLES = {
  clear: {
    name: '清水',
    color: 0x5cc4c9,
    emissive: 0x2c8a96,
    emissiveIntensity: 0.72,
    floatKind: null,
  },
  yuzu: {
    name: '柚子汤',
    color: 0xffc024,
    emissive: 0xff8d00,
    emissiveIntensity: 1.15,
    floatKind: 'yuzu',
  },
  mugwort: {
    name: '艾草汤',
    color: 0x56bd59,
    emissive: 0x2b8f3a,
    emissiveIntensity: 0.9,
    floatKind: 'mugwort',
  },
  sakura: {
    name: '樱花汤',
    color: 0xff9ec2,
    emissive: 0xe0588d,
    emissiveIntensity: 1.0,
    floatKind: 'sakura',
  },
  cold: {
    name: '清凉冷泉',
    color: 0x54d9c8,
    emissive: 0x289e9c,
    emissiveIntensity: 0.88,
    floatKind: 'ice',
  },
  dirty: {
    name: '浑浊脏水',
    color: 0x4a3f28,
    emissive: 0x1b150c,
    emissiveIntensity: 0.18,
    floatKind: 'mud',
  },
};

function buildVoxelLantern(scale = 1.0) {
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
    for (const cz of [-4, 4]) {
      g.box(cx, 2, cz, cx, 9, cz, trim);
    }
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

  g.box(0, 12, 0, 0, 26, 0, darkWood);

  return g.compile({
    voxelSize: 0.072 * scale,
    emissiveBoost: 1.45,
    castShadow: false,
    receiveShadow: false,
  });
}

function buildVoxelBoilerFurnace() {
  const g = new VoxelGrid();
  const s1 = 0xa89b90;
  const s2 = 0x918378;
  const s3 = 0xb8aa9e;
  const darkBrick = 0x5c4d44;
  const fireBright = 0xffcf40;
  const fireOrange = 0xff6212;
  const fireRed = 0xd9320a;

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
    for (let z = -7; z <= 7; z++) {
      g.set(x, 15, z, pickStone(x, 15, z));
    }
  }

  for (let y = 16; y <= 40; y++) {
    const shrink = y < 22 ? 1 : y < 28 ? 2 : 3;
    for (let x = -5 + shrink; x <= 6; x++) {
      for (let z = -6 + shrink; z <= 6 - shrink; z++) {
        g.set(x, y, z, pickStone(x, y, z));
      }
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

  return g.compile({
    voxelSize: 0.155,
    roughness: 0.88,
    jitter: 0.055,
    emissiveBoost: 1.9,
  });
}

function buildVoxelSakuraTree() {
  const g = new VoxelGrid();
  const bark = 0x522c1a;
  const barkDark = 0x3d1f12;
  const pinks = [0xff8db8, 0xffaccb, 0xf26c9e, 0xffcbe0];

  g.box(-2, 0, -2, 2, 12, 2, bark);
  g.box(-1, 0, -3, 1, 5, 3, barkDark);
  g.box(-6, 10, -1, -1, 13, 1, bark);
  g.box(1, 11, -1, 6, 14, 2, bark);
  g.box(-1, 12, -5, 1, 15, 0, bark);

  const clusters = [
    [0, 18, 0, 8.2, 4.6, 8.2, 0],
    [-6, 15, 2, 6.2, 3.8, 5.8, 1],
    [6, 16, -2, 6.5, 4.0, 6.2, 2],
    [1, 21, 1, 5.6, 3.2, 5.4, 3],
    [-3, 14, -5, 5.5, 3.4, 5.0, 2],
    [4, 14, 5, 5.0, 3.2, 5.0, 1],
  ];
  for (const [cx, cy, cz, rx, ry, rz, ci] of clusters) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
          if (d <= 0.92 + ((Math.abs(x * 3 + y * 5 + z * 7) % 10) / 30)) {
            const c = pinks[(ci + Math.abs(x + y + z)) % pinks.length];
            const isGlowHighlight = y >= cy + 1 && (Math.abs(x + z) % 7 === 0);
            g.set(x, y, z, c, isGlowHighlight);
          }
        }
      }
    }
  }

  return g.compile({
    voxelSize: 0.22,
    roughness: 0.84,
    emissiveBoost: 1.08,
    castShadow: false,
    receiveShadow: false,
  });
}

function buildVoxelPagoda() {
  const g = new VoxelGrid();
  const roof = 0x2b263d;
  const roofEdge = 0x453b59;
  const wood = 0x7a2b1c;
  const glow = 0xffc864;

  for (let tier = 0; tier < 3; tier++) {
    const baseY = tier * 9;
    const halfW = 7 - tier;
    g.box(-halfW + 2, baseY + 1, -halfW + 2, halfW - 2, baseY + 6, halfW - 2, glow, true);
    for (const sx of [-halfW + 2, halfW - 2]) {
      for (const sz of [-halfW + 2, halfW - 2]) {
        g.box(sx, baseY + 1, sz, sx, baseY + 6, sz, wood);
      }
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

function buildVoxelManekiNeko() {
  const g = new VoxelGrid();
  const white = 0xfff8f0;
  const red = 0xd93026;
  const gold = 0xffd23f;
  const eye = 0x221612;
  const pink = 0xffa6be;

  g.box(-3, 0, -2, 3, 5, 2, white);
  g.box(-4, 0, -1, 4, 4, 2, white);
  g.box(-3, 5, -2, 3, 5, 3, red);
  g.box(-1, 4, 3, 1, 5, 3, gold, true);
  g.box(-3, 6, -2, 3, 10, 2, white);
  g.box(-4, 7, -1, 4, 9, 2, white);
  g.box(-3, 11, -1, -2, 12, 1, white);
  g.set(-2, 11, 1, red);
  g.box(2, 11, -1, 3, 12, 1, white);
  g.set(2, 11, 1, red);
  g.set(-2, 8, 3, eye); g.set(2, 8, 3, eye);
  g.set(0, 7, 3, pink);
  g.box(4, 5, 1, 5, 9, 2, white);
  return g.compile({ voxelSize: 0.048, emissiveBoost: 1.35 });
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
  const cubes = [
    [0, 0, 0, 0.36],
    [0.2, 0.16, 0.08, 0.28],
    [-0.18, 0.18, -0.06, 0.26],
    [0.04, 0.34, 0.02, 0.22],
  ];
  for (const [x, y, z, s] of cubes) {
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
  const colliders = [];
  const interactables = [];
  const animated = {
    lanternLights: [],
    lanternMeshes: [],
    glowHalos: [],
    steamCubes: [],
    petals: [],
    warmMotes: [],
    fireCubes: [],
    floatingCoins: [],
    bubbles: [],
    puddles: [],
    riverStrips: [],
  };

  const addCollider = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });

  const woodFloorBump = createPixelTexture('woodFloorBump', 64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      ctx.fillStyle = '#e0e0e0';
      ctx.fillRect(0, y + 1, w, 13);
      for (let gx = 0; gx < w; gx += 4) {
        ctx.fillStyle = (gx + row * 5) % 8 === 0 ? '#f0f0f0' : '#cccccc';
        ctx.fillRect(gx, y + 3 + ((gx + row * 3) % 8), 4, 2);
      }
      ctx.fillStyle = '#181818';
      ctx.fillRect(0, y + 15, w, 1);
      ctx.fillRect((row * 19 + 11) % w, y, 1, 15);
    }
  }, 9, 9, false);

  // --- 100% ALL-WARM SOFT ATMOSPHERIC LIGHTING RIG (ZERO COLD LIGHT INDOORS!) ---
  scene.background = new THREE.Color(0x16142e);
  // Warm mahogany-amber steamy bathhouse mist (gives dreamy depth without any blue chill!)
  scene.fog = new THREE.FogExp2(0x28130a, 0.0155);

  // Soft warm ambient glow filling every carved wood crevice with honey-amber warmth
  const ambientWarm = new THREE.AmbientLight(0xff9234, 0.48);
  scene.add(ambientWarm);

  // Warm honey-gold overhead bounce + roasted-cedar floor bounce
  const hemiLight = new THREE.HemisphereLight(0xffb554, 0x732d0d, 1.02);
  scene.add(hemiLight);

  // Soft warm golden twilight rim light from doorway side (NO blue light!)
  const warmRimDir = new THREE.DirectionalLight(0xff963d, 0.45);
  warmRimDir.position.set(-10, 14, -18);
  scene.add(warmRimDir);

  // Main warm candle-amber shadow-casting bathhouse key light
  const warmShadowLight = new THREE.DirectionalLight(0xff8e2b, 1.25);
  warmShadowLight.position.set(4.5, 11.5, 3.5);
  warmShadowLight.castShadow = true;
  warmShadowLight.shadow.mapSize.set(2048, 2048);
  warmShadowLight.shadow.camera.near = 1;
  warmShadowLight.shadow.camera.far = 28;
  warmShadowLight.shadow.camera.left = -10;
  warmShadowLight.shadow.camera.right = 10;
  warmShadowLight.shadow.camera.top = 10;
  warmShadowLight.shadow.camera.bottom = -10;
  warmShadowLight.shadow.bias = -0.0008;
  scene.add(warmShadowLight);

  // Warm twilight twinkling voxel stars outside
  const starGroup = new THREE.Group();
  const starWarmMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.45, 0.85), toneMapped: false });
  const starSoftMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.25, 1.05), toneMapped: false });
  for (let i = 0; i < 110; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44 + 0.07;
    const r = 42;
    const s = 0.14 + Math.random() * 0.18;
    const star = new THREE.Mesh(
      new THREE.BoxGeometry(s, s, s),
      i % 2 === 0 ? starWarmMat : starSoftMat
    );
    star.position.set(
      Math.cos(theta) * Math.cos(phi) * r,
      Math.sin(phi) * r + 2,
      Math.sin(theta) * Math.cos(phi) * r
    );
    starGroup.add(star);
  }
  scene.add(starGroup);

  // Rich Warm Satin Hinoki Floor (soft muted wood sheen — zero harsh glare!)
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

  // --- Wet Warm Wooden Bathhouse Floor ---
  const floor = createBox(15.4, 0.4, 13.4, floorMat, 0, -0.2, 0, { receiveShadow: true });
  scene.add(floor);

  addCollider(-8.0, -7.1, -7.0, 7.0);
  addCollider(7.1, 8.0, -7.0, 7.0);
  addCollider(-7.5, 7.5, 6.2, 7.0);
  addCollider(-7.5, -2.5, -6.9, -6.1);
  addCollider(2.5, 7.5, -6.9, -6.1);
  addCollider(-2.8, 2.8, -11.2, -10.4);

  // --- EXQUISITE 1:1 HANDCRAFTED VOXEL ARCHITECTURE ---
  const hallGroup = new THREE.Group();
  scene.add(hallGroup);

  // 1. Detailed Vermilion Pillars with Carved Stone Bases & Stepped DouGong Corbels (斗拱)!
  const thickPillarTemplate = buildDetailedVermilionPillar(6.2, true);
  const slimPillarTemplate = buildDetailedVermilionPillar(6.2, false);
  const pillarCoords = [
    [-7.1, -6.2, true], [-2.6, -6.2, true], [2.6, -6.2, true], [7.1, -6.2, true],
    [-7.1, -1.2, false], [7.1, -1.2, false],
    [-7.1, 3.2, false], [7.1, 3.2, false],
    [-7.1, 6.3, true], [-2.6, 6.3, false], [2.6, 6.3, false], [7.1, 6.3, true],
    // Grand interior red pillars framing the hall (1:1 concept_01!)
    [-1.7, 1.4, false], [2.45, 0.85, false],
  ];
  for (const [px, pz, isThick] of pillarCoords) {
    const p = (isThick ? thickPillarTemplate : slimPillarTemplate).clone();
    p.position.set(px, 0, pz);
    hallGroup.add(p);
    if (Math.abs(px) < 4 && Math.abs(pz) < 4) {
      addCollider(px - 0.36, px + 0.36, pz - 0.36, pz + 0.36);
    }
  }

  // 2. Sculpted Foreground Low Wooden Railing (1:1 bottom-left of concept_01!)
  const fgRail = buildForegroundRailing();
  fgRail.position.set(-3.1, 0, 3.65);
  hallGroup.add(fgRail);

  // 3. True 3D Recessed Wooden Lattice Shoji Walls (立体木格障子窗墙)!
  const shoji44 = buildDetailedShojiWall(4.4, 3.85);
  const shoji50 = buildDetailedShojiWall(5.0, 3.85);

  const placeWall = (tpl, x, z, rotY = 0) => {
    const w = tpl.clone();
    w.position.set(x, 0, z);
    w.rotation.y = rotY;
    hallGroup.add(w);
  };
  // North flank walls (leaving central vermilion bridge portal wide open!)
  placeWall(shoji44, -4.85, -6.35, 0);
  placeWall(shoji44, 4.85, -6.35, 0);
  // Grand sculpted vermilion doorway lintel + rafter eaves + golden plaque!
  const entryArch = buildEntranceArchBeam();
  entryArch.position.set(0, 3.2, -6.22);
  hallGroup.add(entryArch);

  // East walls (behind boiler & tea counter)
  placeWall(shoji44, 7.22, -3.7, -Math.PI / 2);
  placeWall(shoji44, 7.22, 1.1, -Math.PI / 2);
  placeWall(shoji44, 7.22, 4.5, -Math.PI / 2);

  // South walls (behind player spawn)
  placeWall(shoji44, -4.85, 6.4, Math.PI);
  placeWall(shoji50, 0, 6.4, Math.PI);
  placeWall(shoji44, 4.85, 6.4, Math.PI);

  // 4. Scenic West Open Colonnade (framing cherry blossoms & pagoda!)
  const westColonnade = buildDetailedOpenColonnade(12.6);
  westColonnade.position.set(-7.15, 0, 0);
  hallGroup.add(westColonnade);

  // 5. Intricate Second-Floor Mezzanine Balcony & Exposed Coffered Timber Rafters!
  const balLong = buildDetailedBalcony(13.6);
  const balSide = buildDetailedBalcony(11.4);

  const bNorth = balLong.clone();
  bNorth.position.set(0, 3.65, -5.55);
  hallGroup.add(bNorth);

  const bSouth = balLong.clone();
  bSouth.position.set(0, 3.65, 5.55);
  bSouth.rotation.y = Math.PI;
  hallGroup.add(bSouth);

  const bWest = balSide.clone();
  bWest.position.set(-6.35, 3.65, 0);
  bWest.rotation.y = Math.PI / 2;
  hallGroup.add(bWest);

  const bEast = balSide.clone();
  bEast.position.set(6.35, 3.65, 0);
  bEast.rotation.y = -Math.PI / 2;
  hallGroup.add(bEast);

  // Warm glowing upper-gallery 3D shoji corridor walls
  const upperWallShort = buildDetailedShojiWall(6.8, 2.25);
  for (const [ux, uz, rot] of [
    [-3.5, -6.5, 0], [3.5, -6.5, 0],
    [-3.5, 6.5, Math.PI], [3.5, 6.5, Math.PI],
    [7.28, -3.2, -Math.PI / 2], [7.28, 3.2, -Math.PI / 2],
    [-7.28, -3.2, Math.PI / 2], [-7.28, 3.2, Math.PI / 2],
  ]) {
    const uw = upperWallShort.clone();
    uw.position.set(ux, 3.9, uz);
    uw.rotation.y = rot;
    hallGroup.add(uw);
  }

  // Dense coffered dark timber ceiling rafters & crossbeams overhead!
  hallGroup.add(createBox(16.2, 0.3, 14.4, darkTimberMat, 0, 6.28, 0));
  for (let rz = -5.6; rz <= 5.6; rz += 1.4) {
    hallGroup.add(createBox(15.0, 0.28, 0.22, darkTimberMat, 0, 5.95, rz));
  }
  for (let rx = -6.0; rx <= 6.0; rx += 2.0) {
    hallGroup.add(createBox(0.24, 0.22, 13.0, darkTimberMat, rx, 6.08, 0));
  }

  // --- True 3D Sculpted Hanging Voxel Lanterns + Silky Soft Radiating Glow Halos! ---
  const addHangingLantern = (x, y, z, scale = 1.0, addLight = false, lightIntensity = 5.4) => {
    const g = buildVoxelLantern(scale);
    g.position.set(x, y, z);
    scene.add(g);
    animated.lanternMeshes.push({ group: g, phase: Math.random() * Math.PI * 2 });

    // Dual-layer silky volumetric glow halo sprites around EVERY lantern (柔和暖光散发!)
    const innerHalo = createSoftGlowHalo(2.3 * scale, 0.44, 0xffb347);
    innerHalo.position.set(x, y + 0.35 * scale, z);
    scene.add(innerHalo);
    const outerHalo = createSoftGlowHalo(4.4 * scale, 0.17, 0xff7b1f);
    outerHalo.position.set(x, y + 0.35 * scale, z);
    scene.add(outerHalo);
    const phase = Math.random() * 10;
    animated.glowHalos.push({ sprite: innerHalo, baseOpacity: 0.44, phase });
    animated.glowHalos.push({ sprite: outerHalo, baseOpacity: 0.17, phase });

    if (addLight) {
      // Soft wide warm tangerine-gold candle illumination
      const pl = new THREE.PointLight(0xff8a24, lightIntensity, 14, 1.25);
      pl.position.set(x, y + 0.12, z);
      scene.add(pl);
      animated.lanternLights.push({ light: pl, base: lightIntensity, phase });
    }
  };

  addHangingLantern(-3.5, 3.55, 1.4, 1.15, true, 5.8);
  addHangingLantern(-0.2, 3.8, -1.2, 1.32, true, 6.2);
  addHangingLantern(4.0, 3.55, 1.8, 1.15, true, 5.6);
  addHangingLantern(-1.65, 2.55, -5.85, 0.95, true, 4.8);
  addHangingLantern(1.65, 2.55, -5.85, 0.95, false);
  addHangingLantern(-4.2, 3.3, -3.2, 0.92, false);
  addHangingLantern(4.5, 3.3, -3.8, 0.92, false);
  addHangingLantern(0.6, 3.75, 3.6, 1.05, true, 5.2);

  // --- Floating Warm Golden Light Motes / Dust Drifting in the Steamy Hall Air! ---
  const moteMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.7, 1.15, 0.48),
    transparent: true,
    opacity: 0.72,
    toneMapped: false,
  });
  for (let i = 0; i < 65; i++) {
    const s = 0.045 + Math.random() * 0.045;
    const mote = createBox(
      s,
      s,
      s,
      moteMat,
      (Math.random() - 0.5) * 13.5,
      0.5 + Math.random() * 4.6,
      (Math.random() - 0.5) * 11.5
    );
    scene.add(mote);
    animated.warmMotes.push({
      mesh: mote,
      baseX: mote.position.x,
      baseZ: mote.position.z,
      speedY: 0.12 + Math.random() * 0.16,
      phase: Math.random() * 6.28,
    });
  }

  // --- Outside World: Warm Lantern-Lit River, Sculpted Voxel Vermilion Bridge, Sakura & Pagoda ---
  const outsideGroup = new THREE.Group();
  scene.add(outsideGroup);

  const riverMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b2447,
    emissive: 0x1a152e,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.2,
    clearcoat: 0.8,
  });
  outsideGroup.add(createBox(54, 0.3, 30, riverMat, 0, -1.25, -18));

  for (let i = 0; i < 18; i++) {
    const strip = createBox(
      0.9 + Math.random() * 1.6,
      0.04,
      0.24,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.0, 0.32), transparent: true, opacity: 0.52, toneMapped: false }),
      (Math.random() - 0.5) * 16,
      -1.08,
      -8.0 - Math.random() * 14
    );
    outsideGroup.add(strip);
    animated.riverStrips.push({ mesh: strip, baseX: strip.position.x, phase: Math.random() * 6.28 });
  }

  // Sculpted 1:1 Vermilion Arched Bridge with Giboshi Finials & Glowing Lanterns!
  outsideGroup.add(buildDetailedBridge());

  const bridgeLight = new THREE.PointLight(0xff8e2b, 7.5, 18, 1.3);
  bridgeLight.position.set(0, 2.5, -10.5);
  scene.add(bridgeLight);

  const treePositions = [
    [-5.9, -0.7, -10.2, 1.05],
    [5.9, -0.7, -10.5, 1.0],
    [-9.8, -0.5, -1.8, 1.2],
    [-9.6, -0.5, 3.6, 1.05],
    [-5.4, -0.7, -18.5, 1.25],
    [6.8, -0.7, -18.0, 1.15],
  ];
  for (const [tx, ty, tz, sc] of treePositions) {
    const tree = buildVoxelSakuraTree();
    tree.position.set(tx, ty, tz);
    tree.scale.setScalar(sc);
    outsideGroup.add(tree);
  }

  const petalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.82, 1.0), toneMapped: false });
  for (let i = 0; i < 48; i++) {
    const petal = createBox(
      0.11,
      0.04,
      0.11,
      petalMat,
      (Math.random() - 0.5) * 20,
      1 + Math.random() * 5.8,
      -4.5 - Math.random() * 14
    );
    scene.add(petal);
    animated.petals.push({
      mesh: petal,
      speedY: 0.26 + Math.random() * 0.24,
      driftX: 0.25 + Math.random() * 0.3,
      phase: Math.random() * 6.28,
    });
  }

  const pagoda = buildVoxelPagoda();
  pagoda.position.set(-10.2, -0.8, -20.5);
  outsideGroup.add(pagoda);

  // --- THREE EXQUISITE INDIVIDUAL-STAVE VOXEL HINOKI BATH TUBS ---
  const tubs = [];
  const createBathTub = ({ id, name, x, z, w, d, isCold = false, initialHerb = 'yuzu' }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);

    // Sculpted individual-stave hinoki wooden tub + river-stone bamboo spout!
    g.add(buildDetailedHinokiTub(w, d, isCold));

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

    // Gentle contained water radiance (warm golden for hot tubs, very soft contained glow for cold pool)
    const waterLight = new THREE.PointLight(
      isCold ? 0x66dec8 : style.color,
      isCold ? 1.1 : 3.2,
      isCold ? 3.2 : 5.8,
      1.6
    );
    waterLight.position.set(0, 1.0, 0);
    g.add(waterLight);

    const floaters = [];
    for (let i = 0; i < 6; i++) {
      const f = buildVoxelYuzuFloater();
      f.position.set(
        (Math.random() - 0.5) * (w - 1.15),
        0.56,
        (Math.random() - 0.5) * (d - 1.05)
      );
      f.userData = { phase: Math.random() * 6.28, baseScale: 0.85 + Math.random() * 0.3 };
      g.add(f);
      floaters.push(f);
    }

    const tubSteam = [];
    for (let i = 0; i < 7; i++) {
      const puff = buildVoxelSteamPuff();
      puff.position.set(
        (Math.random() - 0.5) * (w - 0.9),
        0.78 + Math.random() * 1.9,
        (Math.random() - 0.5) * (d - 0.9)
      );
      g.add(puff);
      const entry = {
        mesh: puff,
        baseY: 0.72,
        maxY: 2.8,
        speed: 0.34 + Math.random() * 0.24,
        phase: Math.random() * 6.28,
        isCold,
      };
      tubSteam.push(entry);
      animated.steamCubes.push(entry);
    }

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, 1.25, d + 0.16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, 0.62, 0);
    g.add(hitProxy);

    addCollider(x - w / 2 - 0.12, x + w / 2 + 0.12, z - d / 2 - 0.12, z + d / 2 + 0.12);

    const tub = {
      id,
      name,
      group: g,
      x,
      z,
      w,
      d,
      isCold,
      herb: isCold ? 'cold' : initialHerb,
      dirty: false,
      scrubProgress: 0,
      occupant: null,
      waterMesh,
      waterMat,
      waterLight,
      floaters,
      tubSteam,
      entryPoint: new THREE.Vector3(x + (x < 0 ? w / 2 + 0.74 : 0), 0, z + (x < 0 ? 0 : d / 2 + 0.78)),
      soakPoint: new THREE.Vector3(x, 0.14, z),
      hitProxy,
    };

    interactables.push({ mesh: hitProxy, type: 'tub', id, data: tub });
    tubs.push(tub);
    return tub;
  };

  createBathTub({ id: 'tub1', name: '1号木汤池', x: -4.2, z: 1.5, w: 3.3, d: 2.7, isCold: false, initialHerb: 'yuzu' });
  createBathTub({ id: 'tub2', name: '2号药草池', x: -4.2, z: -2.6, w: 3.3, d: 2.7, isCold: false, initialHerb: 'mugwort' });
  createBathTub({ id: 'tub3', name: '3号清凉冷泉池', x: -0.2, z: -2.8, w: 3.1, d: 2.5, isCold: true, initialHerb: 'cold' });

  // Cute wooden bath stools & buckets beside the tubs (1:1 concept_01 detail!)
  const props1 = buildBathDeckProps();
  props1.position.set(-2.25, 0, 2.7);
  props1.rotation.y = 0.5;
  scene.add(props1);
  const props2 = buildBathDeckProps();
  props2.position.set(-2.35, 0, -1.35);
  props2.rotation.y = -0.7;
  scene.add(props2);

  const applyTubVisual = (tub) => {
    const key = tub.dirty ? 'dirty' : tub.isCold ? 'cold' : tub.herb;
    const st = HERB_STYLES[key] || HERB_STYLES.clear;
    tub.waterMat.color.setHex(st.color);
    tub.waterMat.emissive.setHex(st.emissive);
    tub.waterMat.emissiveIntensity = st.emissiveIntensity;
    tub.waterLight.color.setHex(tub.isCold ? 0x66dec8 : st.color);
    tub.waterLight.intensity = tub.dirty ? 0.3 : tub.isCold ? 1.1 : 3.2;

    tub.floaters.forEach((f) => {
      f.visible = key === 'yuzu' || key === 'sakura' || key === 'mugwort' || key === 'dirty';
      f.scale.setScalar(key === 'yuzu' ? f.userData.baseScale : 0.65);
    });
  };
  tubs.forEach(applyTubVisual);

  // --- EXQUISITE PANEL-MOLDED RECEPTION COUNTER + COIN TRAY + MANEKI-NEKO (1:1 concept_02!) ---
  const receptionGroup = new THREE.Group();
  receptionGroup.position.set(3.9, 0, -5.0);
  scene.add(receptionGroup);
  receptionGroup.add(buildDetailedCounter(2.45, 1.05, 0.96));

  receptionGroup.add(createBox(0.72, 0.1, 0.56, 0x6e3d1d, -0.55, 1.04, 0.06));
  const coinGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.35, 0.35), toneMapped: false });
  for (let i = 0; i < 8; i++) {
    receptionGroup.add(
      createBox(
        0.16,
        0.05,
        0.16,
        coinGlowMat,
        -0.72 + (i % 4) * 0.12,
        1.1 + Math.floor(i / 4) * 0.045,
        -0.02 + Math.floor(i / 4) * 0.15
      )
    );
  }
  const neko = buildVoxelManekiNeko();
  neko.position.set(0.65, 1.01, 0.04);
  neko.rotation.y = -0.35;
  receptionGroup.add(neko);
  addCollider(2.55, 5.25, -5.65, -4.35);

  // --- EXQUISITE SERVICE COUNTER: HERBAL TOKENS, TOWELS, MATCHA, DANGO & APOTHECARY CABINET (1:1 concept_03!) ---
  const serviceGroup = new THREE.Group();
  serviceGroup.position.set(5.95, 0, 2.0);
  scene.add(serviceGroup);
  const serviceCounter = buildDetailedCounter(5.85, 1.48, 0.96);
  serviceCounter.rotation.y = Math.PI / 2;
  serviceGroup.add(serviceCounter);
  addCollider(5.1, 7.1, -1.05, 5.05);

  // Deep carved apothecary herb jar cabinet along back wall!
  const cabinet = buildDetailedApothecaryCabinet();
  cabinet.position.set(0.86, 0, 0.2);
  serviceGroup.add(cabinet);

  // Tabletop glowing wooden lantern + silky warm glow halo (concept_03!)
  const deskLantern = buildVoxelLantern(0.58);
  deskLantern.position.set(-0.38, 1.0, -2.65);
  serviceGroup.add(deskLantern);
  const deskHalo = createSoftGlowHalo(1.6, 0.45, 0xffa63d);
  deskHalo.position.set(-0.38, 1.25, -2.65);
  serviceGroup.add(deskHalo);
  animated.glowHalos.push({ sprite: deskHalo, baseOpacity: 0.45, phase: 1.7 });

  const addPickupStation = (zLocal, itemId, label, buildVisualFn) => {
    const sg = new THREE.Group();
    sg.position.set(-0.2, 0.99, zLocal);
    buildVisualFn(sg);
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.76, 0.78),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(0, 0.26, 0);
    sg.add(proxy);
    serviceGroup.add(sg);
    interactables.push({
      mesh: proxy,
      type: 'pickup',
      id: itemId,
      label,
      data: { itemId, label },
    });
  };

  addPickupStation(-2.0, 'yuzu', '拿取「柚子药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0xffbe0b, 0x48b538);
    m.rotation.y = -Math.PI / 2;
    sg.add(m);
  });
  addPickupStation(-1.22, 'mugwort', '拿取「艾草药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0x45b846, 0x28782d);
    m.rotation.y = -Math.PI / 2;
    sg.add(m);
  });
  addPickupStation(-0.44, 'sakura', '拿取「樱花药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0xff87b8, 0xffe066);
    m.rotation.y = -Math.PI / 2;
    sg.add(m);
  });

  addPickupStation(0.48, 'towel', '拿取「热毛巾」', (sg) => {
    const tg = new VoxelGrid();
    for (let layer = 0; layer < 4; layer++) {
      tg.box(-4, layer * 2, -3, 4, layer * 2 + 1, 3, layer % 2 ? 0xf5efe6 : 0xffffff);
    }
    sg.add(tg.compile({ voxelSize: 0.068, roughness: 0.9 }));
  });

  addPickupStation(1.42, 'milk', '拿取「冰牛奶」', (sg) => {
    sg.add(createBox(0.62, 0.06, 0.62, 0x78441f, 0, 0.03, 0));
    for (const [mx, mz] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) {
      sg.add(createBox(0.17, 0.34, 0.17, 0xf2f7ff, mx, 0.22, mz));
      sg.add(createBox(0.11, 0.1, 0.11, 0xd8e8ff, mx, 0.42, mz));
      sg.add(createBox(0.13, 0.07, 0.13, 0xe6353b, mx, 0.5, mz));
    }
  });

  addPickupStation(2.38, 'dango', '拿取「三色团子」', (sg) => {
    sg.add(createBox(0.64, 0.06, 0.64, 0x78441f, 0, 0.03, 0));
    for (const sz of [-0.15, 0.15]) {
      sg.add(createBox(0.54, 0.04, 0.04, 0xc79252, 0, 0.13, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0xff85b3, -0.15, 0.14, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0xfff8e7, 0, 0.14, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0x78c94b, 0.15, 0.14, sz));
    }
  });

  // Sculpted Matcha Ceremony Set on counter (1:1 concept_03!)
  const matchaSet = buildDetailedMatchaAndLantern();
  matchaSet.position.set(0.28, 0.99, 0.98);
  matchaSet.rotation.y = Math.PI / 2;
  serviceGroup.add(matchaSet);

  // --- 1:1 SCULPTED VOXEL STONE BRICK BOILER FURNACE + SOFT RADIATING HEARTH AURA ---
  const boilerGroup = new THREE.Group();
  boilerGroup.position.set(5.85, 0, -2.55);
  scene.add(boilerGroup);

  const furnaceMesh = buildVoxelBoilerFurnace();
  boilerGroup.add(furnaceMesh);

  for (let i = 0; i < 7; i++) {
    const fc = createBox(
      0.18,
      0.26,
      0.18,
      new THREE.MeshBasicMaterial({
        color: i % 2 ? new THREE.Color(2.2, 1.35, 0.28) : new THREE.Color(2.2, 0.58, 0.14),
        toneMapped: false,
      }),
      -0.78,
      0.56 + Math.random() * 0.35,
      (Math.random() - 0.5) * 0.72
    );
    boilerGroup.add(fc);
    animated.fireCubes.push({ mesh: fc, baseY: fc.position.y, phase: Math.random() * 6.28 });
  }

  // Soft warm glowing volumetric hearth aura diffusing from furnace mouth!
  const fireHalo = createSoftGlowHalo(3.4, 0.48, 0xff6e1a);
  fireHalo.position.set(-1.15, 0.9, 0);
  boilerGroup.add(fireHalo);
  animated.glowHalos.push({ sprite: fireHalo, baseOpacity: 0.48, phase: 3.1 });

  const boilerLight = new THREE.PointLight(0xff6214, 8.2, 12.5, 1.35);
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
  addCollider(4.75, 7.1, -3.9, -1.25);

  const boilerProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 2.4, 2.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  boilerProxy.position.set(-0.35, 1.1, 0.15);
  boilerGroup.add(boilerProxy);
  interactables.push({
    mesh: boilerProxy,
    type: 'boiler',
    id: 'boiler',
    label: '往锅炉添煤升温',
    data: { group: boilerGroup, light: boilerLight },
  });

  // --- Dynamic Helpers ---
  const spawnPuddle = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0.015, z);
    const pMat = new THREE.MeshPhysicalMaterial({
      color: 0x62d6e8,
      emissive: 0x1a7fa6,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      clearcoat: 0.8,
    });
    g.add(createBox(0.92, 0.03, 0.68, pMat, 0, 0, 0));
    g.add(createBox(0.45, 0.03, 0.85, pMat, 0.12, 0.002, 0.05));
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.45, 1.05),
      new THREE.MeshBasicMaterial({ visible: false })
    );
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
    const mat = new THREE.MeshBasicMaterial({
      color: c.multiplyScalar(1.3),
      transparent: true,
      opacity: 0.88,
      toneMapped: false,
    });
    for (let i = 0; i < count; i++) {
      const s = 0.11 + Math.random() * 0.12;
      const b = createBox(
        s,
        s,
        s,
        mat,
        x + (Math.random() - 0.5) * 1.15,
        y + Math.random() * 0.25,
        z + (Math.random() - 0.5) * 1.15
      );
      scene.add(b);
      animated.bubbles.push({
        mesh: b,
        vy: 0.95 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.85,
        vz: (Math.random() - 0.5) * 0.85,
        life: 0.55 + Math.random() * 0.35,
      });
    }
  };

  const spawnCoinBurst = (x, y, z, count = 5) => {
    for (let i = 0; i < count; i++) {
      const c = createBox(0.18, 0.18, 0.06, coinGlowMat, x, y + 0.6, z);
      scene.add(c);
      animated.floatingCoins.push({
        mesh: c,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 2.3 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 2.4,
        age: 0,
      });
    }
  };

  const updateAtmosphere = (dt, elapsed, boilerTemp, playerPos, blessingActive = false) => {
    const warmth = Math.max(0, Math.min(1, boilerTemp / 100));
    // Pure rich warm amber palette at all normal temps; only gently dims toward amber-bronze if boiler runs out!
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

    boilerLight.intensity = 2.6 + warmth * 6.5 + Math.sin(elapsed * 10) * 0.65;
    for (const fc of animated.fireCubes) {
      fc.mesh.position.y = fc.baseY + Math.sin(elapsed * 9 + fc.phase) * 0.1 * warmth;
      fc.mesh.scale.setScalar(0.45 + warmth * 0.65);
    }

    for (const m of animated.warmMotes) {
      m.mesh.position.y += dt * m.speedY;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.9 + m.phase) * 0.35;
      m.mesh.position.z = m.baseZ + Math.cos(elapsed * 0.8 + m.phase) * 0.35;
      if (m.mesh.position.y > 5.2) m.mesh.position.y = 0.4;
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
  };

  return {
    tex,
    colliders,
    interactables,
    tubs,
    puddles: animated.puddles,
    receptionPoint: new THREE.Vector3(2.35, 0, -4.45),
    boilerPoint: new THREE.Vector3(4.35, 0, -2.55),
    applyTubVisual,
    spawnPuddle,
    removePuddle,
    spawnScrubBubbles,
    spawnCoinBurst,
    updateAtmosphere,
  };
}

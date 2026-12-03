import * as THREE from 'three';
import { buildSharedTextures, createBox, createPixelTexture, getVoxelMaterial } from './voxelBuilder.js';
import { VoxelGrid } from './voxelEngine.js';

export const HERB_STYLES = {
  clear: {
    name: '清水',
    color: 0x3ecbe8,
    emissive: 0x1e9ec4,
    emissiveIntensity: 0.95,
    floatKind: null,
  },
  yuzu: {
    name: '柚子汤',
    color: 0xffc824,
    emissive: 0xff9d00,
    emissiveIntensity: 1.25,
    floatKind: 'yuzu',
  },
  mugwort: {
    name: '艾草汤',
    color: 0x45c466,
    emissive: 0x1fa34b,
    emissiveIntensity: 1.05,
    floatKind: 'mugwort',
  },
  sakura: {
    name: '樱花汤',
    color: 0xff9ec2,
    emissive: 0xeb5b96,
    emissiveIntensity: 1.15,
    floatKind: 'sakura',
  },
  cold: {
    name: '清凉冷泉',
    color: 0x32f5ed,
    emissive: 0x16d2de,
    emissiveIntensity: 1.32,
    floatKind: 'ice',
  },
  dirty: {
    name: '浑浊脏水',
    color: 0x4a3f28,
    emissive: 0x1b150c,
    emissiveIntensity: 0.2,
    floatKind: 'mud',
  },
};

// --- 1:1 VoxelGrid Architectural Sculptors matching concept_01 / 02 / 03 ---

function buildVoxelLantern(scale = 1.0) {
  const g = new VoxelGrid();
  const darkWood = 0x3b1f10;
  const trim = 0x6e3a1c;
  const paper = 0xffe8a3;
  const paperHot = 0xfff5cc;
  const motif = 0xd46a1e;

  // Bottom and top carved wooden lantern caps
  g.box(-3, 0, -3, 3, 0, 3, darkWood);
  g.box(-4, 1, -4, 4, 1, 4, trim);
  g.box(-4, 10, -4, 4, 10, 4, trim);
  g.box(-3, 11, -3, 3, 11, 3, darkWood);

  // Glowing paper cube core
  g.box(-4, 2, -4, 4, 9, 4, paper, true);
  g.box(-3, 3, -3, 3, 8, 3, paperHot, true);

  // Corner wooden vertical struts
  for (const cx of [-4, 4]) {
    for (const cz of [-4, 4]) {
      g.box(cx, 2, cz, cx, 9, cz, trim);
    }
  }

  // Iconic orange geometric diamond-cross motif on all 4 sides (1:1 concept_01!)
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

  // Hanging iron chain rod going up to ceiling
  g.box(0, 12, 0, 0, 26, 0, darkWood);

  return g.compile({
    voxelSize: 0.072 * scale,
    emissiveBoost: 1.65,
    castShadow: false,
    receiveShadow: false,
  });
}

function buildVoxelBoilerFurnace() {
  const g = new VoxelGrid();
  const s1 = 0xa69d95;
  const s2 = 0x8f867e;
  const s3 = 0xb5aba1;
  const darkBrick = 0x5c534c;
  const fireBright = 0xffcf40;
  const fireOrange = 0xff6212;
  const fireRed = 0xd9320a;

  const pickStone = (x, y, z) => {
    const h = Math.abs(x * 7 + y * 13 + z * 5) % 4;
    return h === 0 ? s3 : h === 1 ? s1 : h === 2 ? s2 : 0x999088;
  };

  // Stepped stone hearth base platform (1:1 concept_01 & 03!)
  for (let x = -7; x <= 7; x++) {
    for (let z = -8; z <= 8; z++) {
      g.set(x, 0, z, pickStone(x, 0, z));
      if (x >= -6 && z >= -7 && z <= 7) g.set(x, 1, z, pickStone(x, 1, z));
    }
  }

  // Main stone fireplace body (y = 2..14)
  for (let y = 2; y <= 14; y++) {
    for (let x = -5; x <= 6; x++) {
      for (let z = -6; z <= 6; z++) {
        // Vaulted arched furnace opening facing -X (hall side)
        const inArchX = x <= 1;
        const inArchZ = Math.abs(z) <= 3;
        const inArchY = y <= 8 || (y === 9 && Math.abs(z) <= 2) || (y === 10 && Math.abs(z) <= 1);
        if (inArchX && inArchZ && inArchY) {
          // Hollow hearth interior
          if (x === 1) g.set(x, y, z, darkBrick);
          continue;
        }
        g.set(x, y, z, pickStone(x, y, z));
      }
    }
  }

  // Ledge mantle cornice at y=15
  for (let x = -6; x <= 6; x++) {
    for (let z = -7; z <= 7; z++) {
      g.set(x, 15, z, pickStone(x, 15, z));
    }
  }

  // Tapering stepped voxel chimney rising into ceiling rafters (y = 16..40)
  for (let y = 16; y <= 40; y++) {
    const shrink = y < 22 ? 1 : y < 28 ? 2 : 3;
    for (let x = -5 + shrink; x <= 6; x++) {
      for (let z = -6 + shrink; z <= 6 - shrink; z++) {
        g.set(x, y, z, pickStone(x, y, z));
      }
    }
  }

  // Blazing glowing voxel embers & layered fire inside furnace mouth!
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
    emissiveBoost: 2.25,
  });
}

function buildVoxelSakuraTree() {
  const g = new VoxelGrid();
  const bark = 0x4d2a1b;
  const barkDark = 0x3b1f13;
  const pinks = [0xff87b8, 0xffa8cc, 0xf2649d, 0xffc7df];

  // Gnarled voxel trunk & spreading branches
  g.box(-2, 0, -2, 2, 12, 2, bark);
  g.box(-1, 0, -3, 1, 5, 3, barkDark);
  g.box(-6, 10, -1, -1, 13, 1, bark);
  g.box(1, 11, -1, 6, 14, 2, bark);
  g.box(-1, 12, -5, 1, 15, 0, bark);

  // Clustered multi-tone pink voxel cherry blossom canopy!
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
    emissiveBoost: 1.12,
    castShadow: false,
    receiveShadow: false,
  });
}

function buildVoxelPagoda() {
  const g = new VoxelGrid();
  const roof = 0x242947;
  const roofEdge = 0x3b4470;
  const wood = 0x6b281c;
  const glow = 0xffcf70;

  for (let tier = 0; tier < 3; tier++) {
    const baseY = tier * 9;
    const halfW = 7 - tier * 1;
    // Glowing golden paper core + wooden corner pillars
    g.box(-halfW + 2, baseY + 1, -halfW + 2, halfW - 2, baseY + 6, halfW - 2, glow, true);
    for (const sx of [-halfW + 2, halfW - 2]) {
      for (const sz of [-halfW + 2, halfW - 2]) {
        g.box(sx, baseY + 1, sz, sx, baseY + 6, sz, wood);
      }
    }
    // Sweeping upturned voxel eaves!
    const rw = halfW + 2;
    g.box(-rw, baseY + 7, -rw, rw, baseY + 7, rw, roof);
    g.box(-rw + 1, baseY + 8, -rw + 1, rw - 1, baseY + 8, rw - 1, roofEdge);
    // Upturned corner tips (翘角飞檐)
    for (const cx of [-rw - 1, rw + 1]) {
      for (const cz of [-rw - 1, rw + 1]) {
        g.set(cx, baseY + 8, cz, roofEdge);
        g.set(cx, baseY + 9, cz, roofEdge);
      }
    }
  }
  // Golden temple spire on top
  g.box(0, 27, 0, 0, 34, 0, 0xffd15c, true);
  return g.compile({ voxelSize: 0.34, emissiveBoost: 1.45, castShadow: false, receiveShadow: false });
}

function buildVoxelManekiNeko() {
  const g = new VoxelGrid();
  const white = 0xfff8f0;
  const red = 0xd93026;
  const gold = 0xffd23f;
  const eye = 0x221612;
  const pink = 0xffa6be;

  // Sitting plump body
  g.box(-3, 0, -2, 3, 5, 2, white);
  g.box(-4, 0, -1, 4, 4, 2, white);
  // Red collar + glowing gold bell
  g.box(-3, 5, -2, 3, 5, 3, red);
  g.box(-1, 4, 3, 1, 5, 3, gold, true);
  // Head + pointy ears
  g.box(-3, 6, -2, 3, 10, 2, white);
  g.box(-4, 7, -1, 4, 9, 2, white);
  g.box(-3, 11, -1, -2, 12, 1, white);
  g.set(-2, 11, 1, red);
  g.box(2, 11, -1, 3, 12, 1, white);
  g.set(2, 11, 1, red);
  // Happy curved eyes + whiskers + pink cheeks
  g.set(-2, 8, 3, eye); g.set(2, 8, 3, eye);
  g.set(0, 7, 3, pink);
  // Raised beckoning paw!
  g.box(4, 5, 1, 5, 9, 2, white);
  return g.compile({ voxelSize: 0.048, emissiveBoost: 1.4 });
}

function buildVoxelYuzuFloater() {
  const g = new VoxelGrid();
  g.ellipsoid(0, 2, 0, 2.3, 1.9, 2.3, 0xffbe0b, true);
  g.box(-1, 3, -1, 1, 3, 1, 0xffdf59, true);
  g.set(1, 4, 0, 0x45a832);
  g.set(2, 4, 0, 0x52c43a);
  return g.compile({ voxelSize: 0.075, emissiveBoost: 1.25, castShadow: false });
}

function buildVoxelSteamPuff() {
  // Sculpted fluffy multi-cube translucent white steam cloud (1:1 concept_01!)
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffe8cc,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.36,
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
  g.box(-4, 0, -4, 4, 1, 4, 0x78441f); // wooden tray slot
  g.box(-3, 2, -3, 3, 2, 3, 0xbe7b3e); // wooden plaque base
  g.box(-2, 3, -1, 2, 3, 1, iconColor, true);
  g.box(-1, 3, -2, 1, 3, 2, iconColor, true);
  g.set(0, 3, 2, accentColor);
  return g.compile({ voxelSize: 0.068, emissiveBoost: 1.3 });
}

export function buildBathhouseScene(scene) {
  const tex = buildSharedTextures();
  const colliders = [];
  const interactables = [];
  const animated = {
    lanternLights: [],
    lanternMeshes: [],
    steamCubes: [],
    petals: [],
    fireCubes: [],
    floatingCoins: [],
    bubbles: [],
    puddles: [],
    riverStrips: [],
  };

  const addCollider = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });

  // Extra crisp plank bump map so wet wood catches realistic horizontal specular streaks!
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

  // --- Rich Warm Interior vs Deep Starry Night Sky ---
  scene.background = new THREE.Color(0x0b153c);
  // Subtle distant warm-twilight fog so interior wood stays deep golden-warm with zero cold blue haze!
  scene.fog = new THREE.FogExp2(0x1c1222, 0.011);

  // Warm honey-amber ambient fill + rich warm cedar floor bounce
  const hemiLight = new THREE.HemisphereLight(0xffb454, 0x4f200c, 0.82);
  scene.add(hemiLight);

  // Very gentle distant moonlight accent (kept soft so interior stays cozy golden-amber!)
  const moonDir = new THREE.DirectionalLight(0x7ca2ff, 0.16);
  moonDir.position.set(-11, 16, -20);
  scene.add(moonDir);

  // Main warm golden-orange shadow-casting interior bathhouse key light!
  const warmShadowLight = new THREE.DirectionalLight(0xff8e2b, 1.45);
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

  // Starry midnight voxel stars
  const starGroup = new THREE.Group();
  const starMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.5, 2.0), toneMapped: false });
  const starGoldMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.65, 0.9), toneMapped: false });
  for (let i = 0; i < 120; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44 + 0.07;
    const r = 42;
    const s = 0.14 + Math.random() * 0.2;
    const star = new THREE.Mesh(
      new THREE.BoxGeometry(s, s, s),
      i % 4 === 0 ? starGoldMat : starMat
    );
    star.position.set(
      Math.cos(theta) * Math.cos(phi) * r,
      Math.sin(phi) * r + 2,
      Math.sin(theta) * Math.cos(phi) * r
    );
    starGroup.add(star);
  }
  scene.add(starGroup);

  // Warm Satin Damp Hinoki Plank Floor (tight soft amber highlights directly under lights, no wide glare!)
  const floorMat = new THREE.MeshPhysicalMaterial({
    map: tex.woodFloorMap,
    bumpMap: woodFloorBump,
    bumpScale: 0.032,
    roughnessMap: tex.woodFloorRoughness,
    roughness: 0.56,
    metalness: 0.03,
    clearcoat: 0.28,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.35,
  });

  const vermilionMat = new THREE.MeshStandardMaterial({
    map: tex.vermilionMap,
    roughness: 0.52,
    metalness: 0.04,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    map: tex.darkTimberMap,
    roughness: 0.76,
    metalness: 0.03,
  });
  const shojiMat = new THREE.MeshStandardMaterial({
    map: tex.shojiMap,
    emissive: 0xff8c24,
    emissiveMap: tex.shojiMap,
    emissiveIntensity: 0.95,
    roughness: 0.85,
  });
  const tubWoodMat = new THREE.MeshStandardMaterial({
    map: tex.tubWoodMap,
    roughness: 0.52,
    metalness: 0.05,
  });

  // --- Wet Glossy Wooden Floor ---
  const floor = createBox(15.4, 0.4, 13.4, floorMat, 0, -0.2, 0, { receiveShadow: true });
  scene.add(floor);

  // Outer perimeter colliders
  addCollider(-8.0, -7.1, -7.0, 7.0);
  addCollider(7.1, 8.0, -7.0, 7.0);
  addCollider(-7.5, 7.5, 6.2, 7.0);
  addCollider(-7.5, -2.5, -6.9, -6.1);
  addCollider(2.5, 7.5, -6.9, -6.1);
  addCollider(-2.8, 2.8, -11.2, -10.4);

  // --- Architectural Structure: Vermilion Pillars with Carved Brackets, Lattice Walls, 2nd-Floor Gallery ---
  const hallGroup = new THREE.Group();
  scene.add(hallGroup);

  const pillarCoords = [
    [-7.1, -6.2], [-2.6, -6.2], [2.6, -6.2], [7.1, -6.2],
    [-7.1, -1.2], [7.1, -1.2],
    [-7.1, 3.2], [7.1, 3.2],
    [-7.1, 6.3], [-2.6, 6.3], [2.6, 6.3], [7.1, 6.3],
    // Grand interior red pillars matching concept_01!
    [-1.7, 1.4], [2.45, 0.85],
  ];
  for (const [px, pz] of pillarCoords) {
    const isInner = Math.abs(px) < 4 && Math.abs(pz) < 4;
    const size = isInner ? 0.52 : 0.58;
    hallGroup.add(createBox(size, 6.2, size, vermilionMat, px, 3.1, pz, { castShadow: true }));
    // Dark stepped stone/timber base & top corbel brackets (斗拱)
    hallGroup.add(createBox(size + 0.16, 0.24, size + 0.16, darkTimberMat, px, 0.12, pz));
    hallGroup.add(createBox(size + 0.28, 0.22, size + 0.28, darkTimberMat, px, 3.65, pz));
    hallGroup.add(createBox(size + 0.44, 0.18, size + 0.44, darkTimberMat, px, 3.84, pz));
    if (isInner) {
      addCollider(px - 0.36, px + 0.36, pz - 0.36, pz + 0.36);
    }
  }

  // Foreground cute low wooden railing post (matching bottom-left of concept_01!)
  const fgRail = new THREE.Group();
  fgRail.position.set(-2.35, 0, 3.65);
  fgRail.add(createBox(0.28, 1.02, 0.28, darkTimberMat, 0, 0.51, 0, { castShadow: true }));
  fgRail.add(createBox(0.34, 0.1, 0.34, tubWoodMat, 0, 1.04, 0));
  fgRail.add(createBox(1.8, 0.12, 0.12, darkTimberMat, -0.9, 0.78, 0, { castShadow: true }));
  fgRail.add(createBox(1.8, 0.12, 0.12, darkTimberMat, -0.9, 0.42, 0));
  hallGroup.add(fgRail);

  const addWallPanel = (x, z, w, d, hasShoji = true) => {
    hallGroup.add(createBox(w, 1.15, d, darkTimberMat, x, 0.575, z));
    if (hasShoji) {
      hallGroup.add(createBox(w * 0.96, 2.55, d * 0.65, shojiMat, x, 2.42, z));
    }
    hallGroup.add(createBox(w, 0.36, d, darkTimberMat, x, 3.85, z));
  };

  addWallPanel(-4.85, -6.35, 4.4, 0.28, true);
  addWallPanel(4.85, -6.35, 4.4, 0.28, true);
  hallGroup.add(createBox(5.8, 0.52, 0.55, vermilionMat, 0, 3.72, -6.2, { castShadow: true }));
  for (let bx = -2.2; bx <= 2.2; bx += 0.55) {
    hallGroup.add(createBox(0.18, 0.28, 0.95, darkTimberMat, bx, 3.44, -6.25));
  }

  addWallPanel(7.2, -3.7, 0.28, 4.8, true);
  addWallPanel(7.2, 1.2, 0.28, 4.8, true);
  addWallPanel(7.2, 4.9, 0.28, 2.8, true);

  addWallPanel(-4.85, 6.4, 4.5, 0.28, true);
  addWallPanel(0, 6.4, 5.2, 0.28, true);
  addWallPanel(4.85, 6.4, 4.5, 0.28, true);

  // Scenic open West colonnade looking out onto sakura trees & glowing pagoda (1:1 concept_01!)
  hallGroup.add(createBox(0.28, 0.85, 12.6, darkTimberMat, -7.2, 0.425, 0));
  hallGroup.add(createBox(0.28, 0.36, 12.6, darkTimberMat, -7.2, 3.85, 0));
  for (let wz = -5.6; wz <= 5.6; wz += 1.4) {
    hallGroup.add(createBox(0.14, 2.8, 0.14, darkTimberMat, -7.2, 2.32, wz));
  }

  // Ornate Second-Floor Mezzanine Balcony Gallery & Timber Ceiling Rafters
  const buildBalconyRail = (x, z, w, d) => {
    hallGroup.add(createBox(w, 0.26, d, darkTimberMat, x, 3.92, z));
    hallGroup.add(createBox(w, 0.16, d, vermilionMat, x, 4.88, z));
    const isWide = w > d;
    const span = isWide ? w : d;
    const count = Math.max(2, Math.floor(span / 0.55));
    for (let i = 0; i <= count; i++) {
      const offset = -span / 2 + (span * i) / count;
      hallGroup.add(
        createBox(
          0.09,
          0.88,
          0.09,
          darkTimberMat,
          isWide ? x + offset : x,
          4.44,
          isWide ? z : z + offset
        )
      );
    }
  };
  buildBalconyRail(0, -5.6, 13.8, 0.24);
  buildBalconyRail(0, 5.6, 13.8, 0.24);
  buildBalconyRail(-6.4, 0, 0.24, 11.4);
  buildBalconyRail(6.4, 0, 0.24, 11.4);

  hallGroup.add(createBox(14.8, 2.0, 0.24, shojiMat, 0, 5.1, -6.55));
  hallGroup.add(createBox(14.8, 2.0, 0.24, shojiMat, 0, 5.1, 6.55));
  hallGroup.add(createBox(0.24, 2.0, 13.2, shojiMat, 7.3, 5.1, 0));
  hallGroup.add(createBox(0.24, 2.0, 13.2, shojiMat, -7.3, 5.1, 0));
  hallGroup.add(createBox(16.0, 0.35, 14.2, darkTimberMat, 0, 6.25, 0));
  for (let rz = -5.5; rz <= 5.5; rz += 1.8) {
    hallGroup.add(createBox(15.0, 0.28, 0.24, darkTimberMat, 0, 5.95, rz));
  }

  // --- True 3D Sculpted Voxel Hanging Paper Lanterns ---
  const addHangingLantern = (x, y, z, scale = 1.0, addLight = false, lightIntensity = 7.0) => {
    const g = buildVoxelLantern(scale);
    g.position.set(x, y, z);
    scene.add(g);
    animated.lanternMeshes.push({ group: g, phase: Math.random() * Math.PI * 2 });
    if (addLight) {
      // Rich deep amber-tangerine candle glow with focused falloff pools
      const pl = new THREE.PointLight(0xff841f, lightIntensity, 10.5, 1.65);
      pl.position.set(x, y + 0.05, z);
      scene.add(pl);
      animated.lanternLights.push({ light: pl, base: lightIntensity, phase: Math.random() * 10 });
    }
  };

  addHangingLantern(-3.5, 3.6, 1.4, 1.15, true, 8.2);
  addHangingLantern(-0.2, 3.85, -1.2, 1.35, true, 8.5);
  addHangingLantern(4.0, 3.6, 1.8, 1.15, true, 8.0);
  addHangingLantern(-1.65, 2.55, -5.85, 0.95, true, 6.4);
  addHangingLantern(1.65, 2.55, -5.85, 0.95, false);
  addHangingLantern(-4.2, 3.3, -3.2, 0.9, false);
  addHangingLantern(4.5, 3.3, -3.8, 0.9, false);
  addHangingLantern(0.6, 3.8, 3.6, 1.05, true, 6.8);

  // --- Outside World: Shimmering River, Vermilion Arched Bridge, Sculpted Voxel Sakura Trees & Pagoda ---
  const outsideGroup = new THREE.Group();
  scene.add(outsideGroup);

  const riverMat = new THREE.MeshPhysicalMaterial({
    color: 0x142659,
    emissive: 0x0a1638,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  outsideGroup.add(createBox(54, 0.3, 30, riverMat, 0, -1.25, -18));

  for (let i = 0; i < 16; i++) {
    const strip = createBox(
      0.85 + Math.random() * 1.5,
      0.04,
      0.22,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.15, 0.35), transparent: true, opacity: 0.55, toneMapped: false }),
      (Math.random() - 0.5) * 16,
      -1.08,
      -8.0 - Math.random() * 14
    );
    outsideGroup.add(strip);
    animated.riverStrips.push({ mesh: strip, baseX: strip.position.x, phase: Math.random() * 6.28 });
  }

  // Iconic Vermilion Arched Wooden Bridge with Voxel Post Lanterns on stone bases (1:1 concept_02!)
  const bridgeSegments = 14;
  for (let i = 0; i < bridgeSegments; i++) {
    const t = i / (bridgeSegments - 1);
    const bz = -6.9 - i * 0.96;
    const archY = Math.sin(t * Math.PI) * 0.68;
    outsideGroup.add(createBox(4.3, 0.26, 0.92, floorMat, 0, archY - 0.13, bz));
    outsideGroup.add(createBox(0.22, 0.16, 0.96, vermilionMat, -2.08, archY + 0.86, bz));
    outsideGroup.add(createBox(0.22, 0.16, 0.96, vermilionMat, 2.08, archY + 0.86, bz));
    outsideGroup.add(createBox(0.18, 0.12, 0.96, vermilionMat, -2.08, archY + 0.45, bz));
    outsideGroup.add(createBox(0.18, 0.12, 0.96, vermilionMat, 2.08, archY + 0.45, bz));
    if (i % 2 === 0) {
      outsideGroup.add(createBox(0.24, 1.05, 0.24, vermilionMat, -2.08, archY + 0.48, bz));
      outsideGroup.add(createBox(0.24, 1.05, 0.24, vermilionMat, 2.08, archY + 0.48, bz));
      if (i % 4 === 0 || i === bridgeSegments - 2) {
        for (const side of [-2.08, 2.08]) {
          outsideGroup.add(createBox(0.42, 0.34, 0.42, 0x877e76, side, archY + 0.18, bz));
          outsideGroup.add(
            createBox(
              0.34,
              0.42,
              0.34,
              new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.55), toneMapped: false }),
              side,
              archY + 1.18,
              bz
            )
          );
          outsideGroup.add(createBox(0.44, 0.1, 0.44, 0x3a1c0d, side, archY + 1.44, bz));
        }
      }
    }
  }
  const bridgeLight = new THREE.PointLight(0xff922b, 9.5, 18, 1.35);
  bridgeLight.position.set(0, 2.5, -10.5);
  scene.add(bridgeLight);

  // Sculpted Voxel Cherry Blossom Trees flanking river & scenic west window!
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

  // Drifting glowing pink voxel sakura petals
  const petalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.78, 1.05), toneMapped: false });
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

  // Sculpted Distant 3-Tier Illuminated Japanese Pagoda (1:1 concept_01 & 02!)
  const pagoda = buildVoxelPagoda();
  pagoda.position.set(-10.2, -0.8, -20.5);
  outsideGroup.add(pagoda);

  // --- THREE 1:1 VOXEL HOT-SPRING BATH TUBS ---
  const tubs = [];
  const createBathTub = ({ id, name, x, z, w, d, isCold = false, initialHerb = 'yuzu' }) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    scene.add(g);

    const wallThick = 0.3;
    const rimH = 0.68;
    // Stepped wooden hinoki tub rim with thick plank edging
    g.add(createBox(w, rimH, wallThick, tubWoodMat, 0, rimH / 2, d / 2 - wallThick / 2, { castShadow: true }));
    g.add(createBox(w, rimH, wallThick, tubWoodMat, 0, rimH / 2, -d / 2 + wallThick / 2, { castShadow: true }));
    g.add(createBox(wallThick, rimH, d - wallThick * 2, tubWoodMat, -w / 2 + wallThick / 2, rimH / 2, 0, { castShadow: true }));
    g.add(createBox(wallThick, rimH, d - wallThick * 2, tubWoodMat, w / 2 - wallThick / 2, rimH / 2, 0, { castShadow: true }));
    // Subtle dark timber bevel cap strip around rim
    g.add(createBox(w + 0.08, 0.08, wallThick + 0.06, darkTimberMat, 0, rimH + 0.02, d / 2 - wallThick / 2));
    g.add(createBox(w + 0.08, 0.08, wallThick + 0.06, darkTimberMat, 0, rimH + 0.02, -d / 2 + wallThick / 2));
    g.add(createBox(wallThick + 0.06, 0.08, d, darkTimberMat, -w / 2 + wallThick / 2, rimH + 0.02, 0));
    g.add(createBox(wallThick + 0.06, 0.08, d, darkTimberMat, w / 2 - wallThick / 2, rimH + 0.02, 0));

    // Inner bottom & bamboo spout
    g.add(createBox(w - 0.25, 0.14, d - 0.25, isCold ? 0x1d6875 : 0x6b4120, 0, 0.08, 0));
    g.add(createBox(0.24, 0.94, 0.24, darkTimberMat, 0, 0.62, -d / 2 + 0.12));
    g.add(createBox(0.18, 0.16, 0.56, darkTimberMat, 0, 0.98, -d / 2 + 0.36));

    const style = HERB_STYLES[isCold ? 'cold' : initialHerb];
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: style.color,
      emissive: style.emissive,
      emissiveIntensity: style.emissiveIntensity,
      roughness: 0.1,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
    });
    const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(w - wallThick * 2, 0.18, d - wallThick * 2), waterMat);
    waterMesh.position.set(0, 0.55, 0);
    g.add(waterMesh);

    const waterLight = new THREE.PointLight(style.color, isCold ? 2.4 : 3.6, isCold ? 4.6 : 6.2, 1.7);
    waterLight.position.set(0, 1.05, 0);
    g.add(waterLight);

    // Sculpted 3D Voxel floating yuzus / herbs / ice / mud
    const floaters = [];
    for (let i = 0; i < 6; i++) {
      const f = buildVoxelYuzuFloater();
      f.position.set(
        (Math.random() - 0.5) * (w - 1.1),
        0.56,
        (Math.random() - 0.5) * (d - 1.0)
      );
      f.userData = { phase: Math.random() * 6.28, baseScale: 0.85 + Math.random() * 0.3 };
      g.add(f);
      floaters.push(f);
    }

    // Sculpted multi-cube 3D voxel steam cloud puffs rising gracefully (1:1 concept_01!)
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

    addCollider(x - w / 2 - 0.1, x + w / 2 + 0.1, z - d / 2 - 0.1, z + d / 2 + 0.1);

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
      entryPoint: new THREE.Vector3(x + (x < 0 ? w / 2 + 0.72 : 0), 0, z + (x < 0 ? 0 : d / 2 + 0.75)),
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

  const applyTubVisual = (tub) => {
    const key = tub.dirty ? 'dirty' : tub.isCold ? 'cold' : tub.herb;
    const st = HERB_STYLES[key] || HERB_STYLES.clear;
    tub.waterMat.color.setHex(st.color);
    tub.waterMat.emissive.setHex(st.emissive);
    tub.waterMat.emissiveIntensity = st.emissiveIntensity;
    tub.waterLight.color.setHex(st.color);
    tub.waterLight.intensity = tub.dirty ? 0.35 : tub.isCold ? 2.4 : 3.6;

    tub.floaters.forEach((f) => {
      // Show sculpted voxel yuzus prominently on golden yuzu bath; scale/tint for others
      f.visible = key === 'yuzu' || key === 'sakura' || key === 'mugwort' || key === 'dirty';
      f.scale.setScalar(key === 'yuzu' ? f.userData.baseScale : 0.65);
    });
  };
  tubs.forEach(applyTubVisual);

  // --- RECEPTION COUNTER WITH VOXEL COIN TRAY & MANEKI-NEKO (1:1 concept_02!) ---
  const receptionGroup = new THREE.Group();
  receptionGroup.position.set(3.9, 0, -5.0);
  scene.add(receptionGroup);
  receptionGroup.add(createBox(2.4, 0.96, 1.0, darkTimberMat, 0, 0.48, 0, { castShadow: true }));
  receptionGroup.add(createBox(2.54, 0.1, 1.14, tubWoodMat, 0, 0.98, 0, { castShadow: true }));

  // Wooden coin tray overflowing with HDR glowing gold voxel coins
  receptionGroup.add(createBox(0.72, 0.1, 0.56, 0x6e3d1d, -0.55, 1.06, 0.06));
  const coinGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.45, 0.35), toneMapped: false });
  for (let i = 0; i < 8; i++) {
    receptionGroup.add(
      createBox(
        0.16,
        0.05,
        0.16,
        coinGlowMat,
        -0.72 + (i % 4) * 0.12,
        1.12 + Math.floor(i / 4) * 0.045,
        -0.02 + Math.floor(i / 4) * 0.15
      )
    );
  }
  const neko = buildVoxelManekiNeko();
  neko.position.set(0.65, 1.03, 0.04);
  neko.rotation.y = -0.35;
  receptionGroup.add(neko);
  addCollider(2.55, 5.25, -5.65, -4.35);

  // --- SERVICE COUNTER: 4-SLOT HERBAL TOKENS, TOWELS, MATCHA, DANGO & MILK (1:1 concept_03!) ---
  const serviceGroup = new THREE.Group();
  serviceGroup.position.set(5.95, 0, 2.0);
  scene.add(serviceGroup);
  serviceGroup.add(createBox(1.48, 0.94, 5.9, darkTimberMat, 0, 0.47, 0, { castShadow: true }));
  serviceGroup.add(createBox(1.62, 0.1, 6.04, tubWoodMat, -0.04, 0.96, 0, { castShadow: true }));
  addCollider(5.1, 7.1, -1.05, 5.05);

  // Warm apothecary shelf behind counter stocked with colorful voxel herb jars (concept_03!)
  const shelf = new THREE.Group();
  shelf.position.set(0.78, 0, 0.2);
  for (const sy of [1.45, 2.15, 2.85]) {
    shelf.add(createBox(0.36, 0.08, 4.6, darkTimberMat, 0, sy, 0));
    for (let j = -1.9; j <= 1.9; j += 0.55) {
      const jarColor = (Math.round(j * 10 + sy) % 3 === 0) ? 0xd8c3a5 : (Math.round(j * 10) % 2 === 0 ? 0x6ea858 : 0xc97b4b);
      shelf.add(createBox(0.22, 0.28, 0.22, jarColor, 0, sy + 0.18, j));
      shelf.add(createBox(0.16, 0.07, 0.16, 0x4a2915, 0, sy + 0.34, j));
    }
  }
  serviceGroup.add(shelf);

  // Glowing table lantern at corner of counter
  const deskLantern = createBox(
    0.34,
    0.42,
    0.34,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.32, 0.52), toneMapped: false }),
    -0.38,
    1.22,
    -2.68
  );
  serviceGroup.add(deskLantern);
  serviceGroup.add(createBox(0.4, 0.08, 0.4, 0x3b1e0e, -0.38, 1.45, -2.68));

  const addPickupStation = (zLocal, itemId, label, buildVisualFn) => {
    const sg = new THREE.Group();
    sg.position.set(-0.2, 1.01, zLocal);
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

  addPickupStation(-2.05, 'yuzu', '拿取「柚子药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0xffbe0b, 0x48b538);
    m.rotation.y = -Math.PI / 2;
    sg.add(m);
  });
  addPickupStation(-1.25, 'mugwort', '拿取「艾草药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0x45b846, 0x28782d);
    m.rotation.y = -Math.PI / 2;
    sg.add(m);
  });
  addPickupStation(-0.45, 'sakura', '拿取「樱花药牌」', (sg) => {
    const m = buildVoxelTokenOnTray(0xff87b8, 0xffe066);
    m.rotation.y = -Math.PI / 2;
    sg.add(m);
  });

  // Chunky folded voxel white bath towels stack
  addPickupStation(0.48, 'towel', '拿取「热毛巾」', (sg) => {
    const tg = new VoxelGrid();
    for (let layer = 0; layer < 4; layer++) {
      tg.box(-4, layer * 2, -3, 4, layer * 2 + 1, 3, layer % 2 ? 0xf5efe6 : 0xffffff);
    }
    sg.add(tg.compile({ voxelSize: 0.068, roughness: 0.9 }));
  });

  // Frosty red-cap milk bottles tray
  addPickupStation(1.42, 'milk', '拿取「冰牛奶」', (sg) => {
    sg.add(createBox(0.62, 0.06, 0.62, 0x78441f, 0, 0.03, 0));
    for (const [mx, mz] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) {
      sg.add(createBox(0.17, 0.34, 0.17, 0xf2f7ff, mx, 0.22, mz));
      sg.add(createBox(0.11, 0.1, 0.11, 0xd8e8ff, mx, 0.42, mz));
      sg.add(createBox(0.13, 0.07, 0.13, 0xe6353b, mx, 0.5, mz));
    }
  });

  // Three-color voxel dango skewers on wooden trays (concept_03!)
  addPickupStation(2.38, 'dango', '拿取「三色团子」', (sg) => {
    sg.add(createBox(0.64, 0.06, 0.64, 0x78441f, 0, 0.03, 0));
    for (const sz of [-0.15, 0.15]) {
      sg.add(createBox(0.54, 0.04, 0.04, 0xc79252, 0, 0.13, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0xff85b3, -0.15, 0.14, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0xfff8e7, 0, 0.14, sz));
      sg.add(createBox(0.15, 0.15, 0.15, 0x78c94b, 0.15, 0.14, sz));
    }
  });

  // Sculpted Matcha bowl + bamboo whisk right on counter (concept_03!)
  serviceGroup.add(createBox(0.36, 0.22, 0.36, 0x3b472a, 0.28, 1.12, 0.92));
  serviceGroup.add(createBox(0.26, 0.06, 0.26, 0x73b334, 0.28, 1.24, 0.92));
  serviceGroup.add(createBox(0.12, 0.3, 0.12, 0xd49c50, 0.28, 1.16, 1.28));

  // --- 1:1 SCULPTED VOXEL STONE BRICK BOILER FURNACE (Back-right, matching concept_01 & 03!) ---
  const boilerGroup = new THREE.Group();
  boilerGroup.position.set(5.85, 0, -2.55);
  scene.add(boilerGroup);

  const furnaceMesh = buildVoxelBoilerFurnace();
  boilerGroup.add(furnaceMesh);

  // Animated dancing HDR flame cubes inside hearth mouth
  for (let i = 0; i < 7; i++) {
    const fc = createBox(
      0.18,
      0.26,
      0.18,
      new THREE.MeshBasicMaterial({
        color: i % 2 ? new THREE.Color(2.4, 1.5, 0.3) : new THREE.Color(2.4, 0.65, 0.15),
        toneMapped: false,
      }),
      -0.78,
      0.56 + Math.random() * 0.35,
      (Math.random() - 0.5) * 0.72
    );
    boilerGroup.add(fc);
    animated.fireCubes.push({ mesh: fc, baseY: fc.position.y, phase: Math.random() * 6.28 });
  }

  const boilerLight = new THREE.PointLight(0xff6414, 10.5, 13, 1.4);
  boilerLight.position.set(-1.35, 1.1, 0);
  boilerGroup.add(boilerLight);

  // Coal basket beside furnace
  boilerGroup.add(createBox(0.74, 0.48, 0.74, 0x4a2a14, -1.25, 0.24, 1.12));
  for (let i = 0; i < 6; i++) {
    boilerGroup.add(
      createBox(
        0.18,
        0.16,
        0.18,
        i < 2
          ? new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.75, 0.18), toneMapped: false })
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

  // --- Dynamic Helpers: Kappa Puddles, Scrub Bubbles, Coin Bursts ---
  const spawnPuddle = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0.015, z);
    const pMat = new THREE.MeshPhysicalMaterial({
      color: 0x4ae0ff,
      emissive: 0x1a9fd9,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.76,
      roughness: 0.08,
      clearcoat: 1.0,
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
      color: c.multiplyScalar(1.35),
      transparent: true,
      opacity: 0.9,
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
    const warmColor = new THREE.Color(blessingActive ? 0xffd35c : 0xff8624);
    const coldColor = new THREE.Color(0x9cb4e8);
    // Keep interior deeply warm amber whenever boiler is healthy; only cool down noticeably when boiler gets cold!
    const blend = warmth > 0.4 ? 0.85 + warmth * 0.15 : warmth * 2.1;
    const curLanternColor = coldColor.clone().lerp(warmColor, Math.min(1, blend));

    warmShadowLight.color.copy(curLanternColor);
    warmShadowLight.intensity = (0.95 + warmth * 0.55) * (blessingActive ? 1.15 : 1);

    for (const l of animated.lanternLights) {
      const flicker = 1 + Math.sin(elapsed * 4.5 + l.phase) * 0.06;
      l.light.intensity = l.base * (0.76 + warmth * 0.32) * flicker * (blessingActive ? 1.15 : 1);
      l.light.color.copy(curLanternColor);
    }

    for (const lm of animated.lanternMeshes) {
      lm.group.rotation.z = Math.sin(elapsed * 1.2 + lm.phase) * 0.025;
    }

    boilerLight.intensity = 2.8 + warmth * 8.2 + Math.sin(elapsed * 12) * 0.85;
    for (const fc of animated.fireCubes) {
      fc.mesh.position.y = fc.baseY + Math.sin(elapsed * 10 + fc.phase) * 0.11 * warmth;
      fc.mesh.scale.setScalar(0.45 + warmth * 0.68);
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
      if (s.mesh.position.y > s.maxY) {
        s.mesh.position.y = s.baseY;
      }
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

import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';

let softGlowTexCache = null;

/**
 * Generates a silky smooth radial-gradient glow texture for soft radiating lantern/fire auras
 * (zero harsh edges, pure warm atmospheric diffusion!).
 */
export function getSoftGlowTexture() {
  if (softGlowTexCache) return softGlowTexCache;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
  grad.addColorStop(0.0, 'rgba(255, 224, 150, 0.95)');
  grad.addColorStop(0.22, 'rgba(255, 168, 72, 0.58)');
  grad.addColorStop(0.52, 'rgba(255, 118, 34, 0.22)');
  grad.addColorStop(0.82, 'rgba(230, 82, 18, 0.05)');
  grad.addColorStop(1.0, 'rgba(200, 60, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  softGlowTexCache = tex;
  return tex;
}

export function createSoftGlowHalo(scale = 2.6, opacity = 0.55, tint = 0xffa644) {
  const mat = new THREE.SpriteMaterial({
    map: getSoftGlowTexture(),
    color: tint,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

/**
 * Intricate Traditional Japanese Vermilion Pillar with carved stone plinth (柱础),
 * wood trim collars, golden corner accents, and stepped DouGong bracket corbels (斗拱).
 */
export function buildDetailedVermilionPillar(heightMeters = 6.2, isThick = true) {
  const g = new VoxelGrid();
  const vs = 0.095;
  const totalV = Math.round(heightMeters / vs);
  const r = isThick ? 3 : 2;
  const red = 0xc22f1a;
  const redDark = 0x9c2212;
  const darkWood = 0x452210;
  const cedar = 0x6b381b;
  const stone = 0x736962;
  const stoneLight = 0x8c8179;
  const gold = 0xd99b2e;

  // Carved stepped stone plinth base (柱础)
  g.box(-r - 1, 0, -r - 1, r + 1, 1, r + 1, stone);
  g.box(-r, 2, -r, r, 2, r, stoneLight);
  // Decorative dark wood & brass collar band near bottom
  g.box(-r, 3, -r, r, 4, r, darkWood);
  for (const sx of [-r, r]) {
    for (const sz of [-r, r]) {
      g.set(sx, 3, sz, gold);
    }
  }

  // Main lacquered vermilion shaft with slightly chamfered vertical corners!
  for (let y = 5; y <= totalV; y++) {
    g.box(-r, y, -r, r, y, r, red);
    // Chamfered subtle corner groove for octagonal/crafted timber silhouette
    for (const sx of [-r, r]) {
      for (const sz of [-r, r]) {
        g.set(sx, y, sz, y % 9 === 0 ? redDark : null);
      }
    }
  }

  // Mid-height dark cedar belt & stepped DouGong corbel brackets (斗拱) supporting mezzanine gallery!
  const galleryY = Math.round(3.75 / vs);
  g.box(-r - 1, galleryY - 3, -r - 1, r + 1, galleryY - 2, r + 1, darkWood);
  // Stepped bracket arms flaring outward in X and Z
  g.box(-r - 2, galleryY - 1, -1, r + 2, galleryY, 1, cedar);
  g.box(-1, galleryY - 1, -r - 2, 1, galleryY, r + 2, cedar);
  g.box(-r - 3, galleryY + 1, -2, r + 3, galleryY + 2, 2, darkWood);
  g.box(-2, galleryY + 1, -r - 3, 2, galleryY + 2, r + 3, darkWood);
  // Subtle gold trim studs on corbel tips
  g.set(-r - 3, galleryY + 1, 0, gold);
  g.set(r + 3, galleryY + 1, 0, gold);
  g.set(0, galleryY + 1, -r - 3, gold);
  g.set(0, galleryY + 1, r + 3, gold);

  // Upper ceiling bracket crown
  g.box(-r - 2, totalV - 2, -r - 2, r + 2, totalV, r + 2, darkWood);

  return g.compile({
    voxelSize: vs,
    roughness: 0.62,
    jitter: 0.035,
  });
}

/**
 * Genuine 3D Recessed Shoji Lattice Wall Panel (立体木格障子墙 + 下层竖条护墙板)
 * — real protruding cedar mullions over warm glowing rice paper, zero flat painted box look!
 */
export function buildDetailedShojiWall(widthMeters = 4.4, heightMeters = 3.85) {
  const g = new VoxelGrid();
  const vs = 0.095;
  const wV = Math.max(12, Math.round(widthMeters / vs));
  const hV = Math.round(heightMeters / vs);
  const halfW = Math.floor(wV / 2);

  const darkWood = 0x4a2512;
  const cedar = 0x6e3a1c;
  const warmTimber = 0x854822;
  const paperWarm = 0xffcf7a;
  const paperCore = 0xffe2a3;
  const wainscotH = 12;

  // Lower wainscoted wooden wall with vertical carved plank grooves!
  for (let x = -halfW; x <= halfW; x++) {
    const isGroove = Math.abs(x) % 3 === 0;
    for (let y = 0; y <= wainscotH; y++) {
      g.set(x, y, 0, isGroove ? darkWood : cedar);
      g.set(x, y, 1, isGroove ? darkWood : warmTimber);
      g.set(x, y, -1, cedar);
    }
  }
  // Baseboard plinth & waist sill rail protruding in 3D
  g.box(-halfW, 0, -1, halfW, 1, 2, darkWood);
  g.box(-halfW, wainscotH, -1, halfW, wainscotH + 1, 2, darkWood);

  // Upper 3D Shoji Lattice Window (y = wainscotH+2 .. hV-3)
  const winTop = hV - 3;
  for (let x = -halfW; x <= halfW; x++) {
    for (let y = wainscotH + 2; y <= winTop; y++) {
      // Recessed warm glowing paper pane at z = 0
      const distCenter = Math.abs(y - (wainscotH + winTop) * 0.5) / ((winTop - wainscotH) * 0.5);
      g.set(x, y, 0, distCenter < 0.55 ? paperCore : paperWarm, true);
    }
  }

  // Real 3D protruding horizontal & vertical wooden kumiko lattice bars!
  for (let x = -halfW; x <= halfW; x++) {
    const isMainPost = x === -halfW || x === halfW || Math.abs(x) % 12 === 0;
    const isSubBar = Math.abs(x) % 4 === 0;
    if (isMainPost || isSubBar) {
      const col = isMainPost ? darkWood : cedar;
      for (let y = wainscotH + 2; y <= winTop; y++) {
        g.set(x, y, 1, col);
        g.set(x, y, -1, col);
        if (isMainPost) g.set(x, y, 2, darkWood);
      }
    }
  }
  for (let y = wainscotH + 2; y <= winTop; y++) {
    const isMajor = y === wainscotH + 2 || y === winTop || (y - wainscotH) % 9 === 0;
    const isMinor = (y - wainscotH) % 3 === 0;
    if (isMajor || isMinor) {
      const col = isMajor ? darkWood : cedar;
      for (let x = -halfW; x <= halfW; x++) {
        g.set(x, y, 1, col);
        g.set(x, y, -1, col);
      }
    }
  }

  // Heavy top transom beam (过梁) with decorative ranma vents!
  g.box(-halfW, winTop + 1, -1, halfW, hV, 2, darkWood);

  return g.compile({
    voxelSize: vs,
    roughness: 0.74,
    emissiveBoost: 1.22,
    jitter: 0.03,
  });
}

/**
 * Scenic Open Colonnade Wall (West side) — carved low timber wall + wooden lattice window mullions
 * looking cleanly out onto cherry blossom trees & illuminated pagoda!
 */
export function buildDetailedOpenColonnade(lengthMeters = 12.6) {
  const g = new VoxelGrid();
  const vs = 0.1;
  const halfL = Math.floor(lengthMeters / vs / 2);
  const darkWood = 0x4a2411;
  const cedar = 0x703b1d;
  const warmWood = 0x8a4b25;

  // Low wainscoted wall + sill ledge
  for (let z = -halfL; z <= halfL; z++) {
    const groove = Math.abs(z) % 3 === 0;
    for (let y = 0; y <= 8; y++) {
      g.set(0, y, z, groove ? darkWood : cedar);
      g.set(1, y, z, groove ? darkWood : warmWood);
    }
  }
  g.box(-1, 8, -halfL, 2, 9, halfL, darkWood);
  // Top lintel & carved transom slats (栏间格栅)
  g.box(-1, 35, -halfL, 2, 38, halfL, darkWood);
  for (let z = -halfL; z <= halfL; z += 2) {
    g.box(0, 32, z, 1, 35, z, cedar);
  }
  g.box(0, 31, -halfL, 1, 32, halfL, darkWood);

  // Rhythmic sculpted window mullions leaving clear scenic openings!
  for (let z = -halfL; z <= halfL; z += 14) {
    g.box(-1, 9, z, 2, 35, z + 1, darkWood);
    // Decorative top & bottom lattice framing near each post
    g.box(0, 10, z - 2, 1, 12, z + 3, cedar);
    g.box(0, 29, z - 2, 1, 31, z + 3, cedar);
  }

  return g.compile({ voxelSize: vs, roughness: 0.74, jitter: 0.035 });
}

/**
 * Ornate Second-Floor Mezzanine Gallery Segment (二楼精细木廊: 挑梁托架 + 雕花栏杆 + 朱红扶手).
 */
export function buildDetailedBalcony(lengthMeters = 13.6) {
  const g = new VoxelGrid();
  const vs = 0.1;
  const halfL = Math.floor(lengthMeters / vs / 2);
  const darkWood = 0x452210;
  const cedar = 0x6e3a1c;
  const warmWood = 0x8c4d27;
  const vermilion = 0xc22f1a;
  const gold = 0xde9e2f;

  // Cantilever floor beams sticking out underneath every 6 voxels
  for (let x = -halfL; x <= halfL; x += 6) {
    g.box(x, 0, -2, x + 1, 2, 4, darkWood);
    g.set(x, 1, 4, gold);
  }
  // Walkway floor fascia board
  g.box(-halfL, 2, -1, halfL, 4, 2, cedar);
  g.box(-halfL, 4, -2, halfL, 4, 3, darkWood);

  // Lower & mid horizontal railing bars + vermilion top handrail
  g.box(-halfL, 6, 1, halfL, 6, 2, warmWood);
  g.box(-halfL, 10, 1, halfL, 10, 2, cedar);
  g.box(-halfL, 12, 1, halfL, 13, 2, vermilion);

  // Fine vertical balusters + major decorative newel posts (望柱)
  for (let x = -halfL; x <= halfL; x += 3) {
    const isMajor = Math.abs(x) % 15 === 0;
    if (isMajor) {
      g.box(x, 4, 0, x + 1, 14, 2, darkWood);
      g.box(x, 15, 0, x + 1, 15, 2, gold);
    } else {
      g.box(x, 5, 1, x, 12, 1, warmWood);
    }
  }

  return g.compile({ voxelSize: vs, roughness: 0.72, jitter: 0.03 });
}

/**
 * Exquisite 1:1 Hinoki Wooden Bath Tub built from individual vertical timber staves,
 * corner posts, bamboo spring spout on river stones! Supports standard, cold, and gold-trimmed luxury tiers.
 */
export function buildDetailedHinokiTub(wMeters = 3.3, dMeters = 2.7, isCold = false, isLuxury = false) {
  const g = new VoxelGrid();
  const vs = 0.085;
  const hw = Math.round(wMeters / vs / 2);
  const hd = Math.round(dMeters / vs / 2);
  const rimH = 8; // ~0.68m

  const stave1 = isLuxury ? 0xa3321f : isCold ? 0x996942 : 0xbd793d;
  const stave2 = isLuxury ? 0x8a2616 : isCold ? 0x875a36 : 0xa86832;
  const stave3 = isLuxury ? 0xb83c25 : isCold ? 0xa6744b : 0xc98547;
  const seam = isLuxury ? 0x4f180e : 0x5c3315;
  const cap = isLuxury ? 0xd99e26 : 0x7a421c;
  const capLight = isLuxury ? 0xf2c144 : 0xd69654;
  const stone = 0x6b6763;
  const stoneLight = 0x85807b;
  const bamboo = 0x628f3d;
  const bambooDark = 0x486e2b;
  const innerFloor = isCold ? 0x265e66 : isLuxury ? 0x592616 : 0x613a1c;

  const pickStave = (idx) => (idx % 4 === 0 ? seam : idx % 3 === 0 ? stave3 : idx % 2 === 0 ? stave1 : stave2);

  // Recessed inner tub floor
  g.box(-hw + 2, 0, -hd + 2, hw - 2, 1, hd - 2, innerFloor);

  // Front & back vertical stave walls
  for (let x = -hw; x <= hw; x++) {
    const col = pickStave(Math.abs(x));
    for (let y = 0; y < rimH; y++) {
      g.box(x, y, hd - 2, x, y, hd, col);
      g.box(x, y, -hd, x, y, -hd + 2, col);
    }
    g.box(x, rimH, hd - 3, x, rimH, hd + 1, Math.abs(x) % 6 === 0 ? cap : capLight);
    g.box(x, rimH, -hd - 1, x, rimH, -hd + 3, Math.abs(x) % 6 === 0 ? cap : capLight);
  }

  // Left & right vertical stave walls
  for (let z = -hd; z <= hd; z++) {
    const col = pickStave(Math.abs(z));
    for (let y = 0; y < rimH; y++) {
      g.box(-hw, y, z, -hw + 2, y, z, col);
      g.box(hw - 2, y, z, hw, y, z, col);
    }
    g.box(-hw - 1, rimH, z, -hw + 3, rimH, z, Math.abs(z) % 6 === 0 ? cap : capLight);
    g.box(hw - 3, rimH, z, hw + 1, rimH, z, Math.abs(z) % 6 === 0 ? cap : capLight);
  }

  // Stepped corner timber posts & binding bands
  for (const cx of [-hw, hw]) {
    for (const cz of [-hd, hd]) {
      g.box(cx - 1, 0, cz - 1, cx + 1, rimH + 1, cz + 1, cap);
      if (isLuxury) g.set(cx, rimH + 2, cz, 0xffe066, true);
    }
  }
  const hoopCol = isLuxury ? 0xe0a528 : seam;
  g.box(-hw - 1, 3, hd + 1, hw + 1, 3, hd + 1, hoopCol);
  g.box(-hw - 1, 3, -hd - 1, hw + 1, 3, -hd - 1, hoopCol);
  g.box(-hw - 1, 3, -hd - 1, -hw - 1, 3, hd + 1, hoopCol);
  g.box(hw + 1, 3, -hd - 1, hw + 1, 3, hd + 1, hoopCol);

  // Traditional Bamboo Hot-Spring Water Spout mounted on natural stacked river stones!
  g.box(-4, 0, -hd - 2, 4, 8, -hd + 1, stone);
  g.box(-3, 9, -hd - 1, 3, 11, -hd + 1, stoneLight);
  g.box(-2, 12, -hd - 1, 2, 13, -hd, stone);
  g.box(-1, 10, -hd + 1, 1, 11, -hd + 7, bamboo);
  g.box(-1, 10, -hd + 4, 1, 11, -hd + 4, bambooDark);
  const waterCol = isCold ? 0x62ede4 : 0xffdf78;
  g.box(0, 6, -hd + 7, 0, 10, -hd + 7, waterCol, true);

  return g.compile({
    voxelSize: vs,
    roughness: 0.64,
    emissiveBoost: 1.25,
    jitter: 0.035,
  });
}

/**
 * Cute wooden bathhouse stool + pouring bucket prop set placed beside tubs (1:1 concept_01!).
 */
export function buildBathDeckProps() {
  const g = new VoxelGrid();
  const wood = 0xbe7a3c;
  const dark = 0x734019;
  const hoop = 0x4f2a10;
  // Wooden bath bucket
  g.box(-2, 0, -2, 2, 4, 2, wood);
  g.clearBox(-1, 2, -1, 1, 4, 1);
  g.box(-2, 1, -2, 2, 1, 2, hoop);
  g.box(-2, 3, -2, 2, 3, 2, hoop);
  // Little wooden bath stool beside it
  g.box(5, 0, -2, 6, 3, 2, dark);
  g.box(10, 0, -2, 11, 3, 2, dark);
  g.box(4, 3, -3, 12, 4, 3, wood);
  return g.compile({ voxelSize: 0.068, roughness: 0.68 });
}

/**
 * Foreground low carved wooden railing post (1:1 bottom-left of concept_01!).
 */
export function buildForegroundRailing() {
  const g = new VoxelGrid();
  const dark = 0x5c3016;
  const cedar = 0x874c24;
  const cap = 0xa86432;
  // Thick end post with beveled cap
  g.box(-2, 0, -2, 2, 14, 2, cedar);
  g.box(-3, 0, -3, 3, 2, 3, dark);
  g.box(-3, 14, -3, 3, 15, 3, cap);
  // Horizontal rail beams extending left
  g.box(-28, 11, -1, -2, 12, 1, cedar);
  g.box(-28, 5, -1, -2, 6, 1, cedar);
  g.box(-28, 0, -2, -25, 13, 2, dark);
  // Vertical slats
  for (let x = -22; x <= -6; x += 4) {
    g.box(x, 6, 0, x, 11, 0, dark);
  }
  return g.compile({ voxelSize: 0.072, roughness: 0.72 });
}

/**
 * Exquisite Stepped-Voxel Vermilion Bridge Segment with plank seams,
 * red lattice railings, brass Giboshi finials (拟宝珠), and sculpted stone-base lanterns!
 */
export function buildDetailedBridge(startZ = -10.8) {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.125;

  const plank1 = 0x874822;
  const plank2 = 0x753c1b;
  const red = 0xc42e1a;
  const redBright = 0xd93a22;
  const darkWood = 0x42200e;
  const gold = 0xe8ad38;
  const stone = 0x857d75;
  const paper = 0xffe49e;

  const totalZ = 108; // ~13.5m long
  const halfW = 17;   // ~4.25m wide

  for (let zi = 0; zi <= totalZ; zi++) {
    const t = zi / totalZ;
    const archY = Math.round(Math.sin(t * Math.PI) * 5.5);
    const z = -zi;

    // Cambered deck planks with subtle plank-to-plank variation & side fascia beams
    const pCol = zi % 3 === 0 ? plank2 : plank1;
    g.box(-halfW + 1, archY - 1, z, halfW - 1, archY, z, pCol);
    g.box(-halfW, archY - 2, z, -halfW, archY + 1, z, red);
    g.box(halfW, archY - 2, z, halfW, archY + 1, z, red);

    // Upper & lower vermilion railings
    g.box(-halfW, archY + 7, z, -halfW, archY + 8, z, redBright);
    g.box(halfW, archY + 7, z, halfW, archY + 8, z, redBright);
    g.box(-halfW, archY + 4, z, -halfW, archY + 4, z, red);
    g.box(halfW, archY + 4, z, halfW, archY + 4, z, red);

    // Decorative lattice balusters every 4 steps
    if (zi % 4 === 0) {
      g.box(-halfW, archY + 1, z, -halfW, archY + 7, z, red);
      g.box(halfW, archY + 1, z, halfW, archY + 7, z, red);
    }

    // Major bridge posts with brass Giboshi finial caps every 12 steps
    if (zi % 12 === 0) {
      for (const sx of [-halfW, halfW]) {
        g.box(sx - 1, archY, z - 1, sx + 1, archY + 9, z + 1, red);
        g.box(sx - 1, archY + 10, z - 1, sx + 1, archY + 10, z + 1, gold);
        g.set(sx, archY + 11, z, gold);
      }
      // Sculpted glowing wooden bridge lanterns on stone bases every 24 steps (1:1 concept_02!)
      if (zi % 24 === 0 && zi > 0 && zi < totalZ) {
        for (const sx of [-halfW, halfW]) {
          g.box(sx - 1, archY + 1, z - 1, sx + 1, archY + 4, z + 1, stone);
          g.box(sx - 1, archY + 10, z - 1, sx + 1, archY + 13, z + 1, paper, true);
          g.box(sx - 2, archY + 14, z - 2, sx + 2, archY + 14, z + 2, darkWood);
          g.box(sx - 1, archY + 15, z - 1, sx + 1, archY + 15, z + 1, darkWood);
        }
      }
    }
  }

  const mesh = g.compile({
    voxelSize: vs,
    centerX: true,
    centerZ: false,
    minYToZero: false,
    roughness: 0.66,
    emissiveBoost: 1.55,
    jitter: 0.03,
  });
  mesh.position.set(0, -0.05, startZ);
  group.add(mesh);

  // Add soft warm radiating glow halos on the bridge lanterns!
  for (const zi of [24, 48, 72, 96]) {
    const t = zi / totalZ;
    const ay = Math.sin(t * Math.PI) * 5.5 * vs + 11.5 * vs;
    const az = startZ - zi * vs;
    for (const sx of [-halfW * vs, halfW * vs]) {
      const halo = createSoftGlowHalo(1.9, 0.42, 0xff9b38);
      halo.position.set(sx, ay, az);
      group.add(halo);
    }
  }

  return group;
}

/**
 * Exquisite Panel-Molded Wooden Counter (药牌茶点吧台 / 收银迎客台)
 * with recessed slatted cabinet doors, beveled hinoki slab countertop & carved corner posts!
 */
export function buildDetailedCounter(widthMeters = 2.4, depthMeters = 1.0, heightMeters = 0.96) {
  const g = new VoxelGrid();
  const vs = 0.075;
  const hw = Math.round(widthMeters / vs / 2);
  const hd = Math.round(depthMeters / vs / 2);
  const hV = Math.round(heightMeters / vs);

  const dark = 0x452210;
  const cedar = 0x6e3a1c;
  const warmWood = 0x8f4f26;
  const topWood = 0xb87239;
  const topLight = 0xc98245;

  // Recessed dark plinth kickplate
  g.box(-hw + 1, 0, -hd + 1, hw - 1, 1, hd - 1, dark);
  // Core cabinet body
  g.box(-hw + 1, 2, -hd + 1, hw - 1, hV - 2, hd - 1, cedar);
  // Slatted vertical Japanese kumiko ribs along front & back panels!
  for (let x = -hw + 1; x <= hw - 1; x++) {
    const isRib = Math.abs(x) % 3 === 0;
    for (let y = 2; y <= hV - 2; y++) {
      g.set(x, y, hd, isRib ? dark : warmWood);
      g.set(x, y, -hd, isRib ? dark : warmWood);
    }
  }
  for (let z = -hd + 1; z <= hd - 1; z++) {
    const isRib = Math.abs(z) % 3 === 0;
    for (let y = 2; y <= hV - 2; y++) {
      g.set(-hw, y, z, isRib ? dark : warmWood);
      g.set(hw, y, z, isRib ? dark : warmWood);
    }
  }
  // Framing horizontal rails & corner posts
  g.box(-hw, 2, -hd, hw, 2, hd, dark);
  g.box(-hw, hV - 2, -hd, hw, hV - 2, hd, dark);
  for (const cx of [-hw, hw]) {
    for (const cz of [-hd, hd]) {
      g.box(cx, 0, cz, cx, hV - 1, cz, dark);
    }
  }
  // Thick overhanging hinoki slab countertop with subtle plank lines
  for (let x = -hw - 1; x <= hw + 1; x++) {
    g.box(x, hV - 1, -hd - 1, x, hV, hd + 1, Math.abs(x) % 5 === 0 ? topWood : topLight);
  }

  return g.compile({ voxelSize: vs, roughness: 0.64, jitter: 0.03 });
}

/**
 * Detailed Back-Wall Apothecary Herb Cabinet with carved cubbies, ceramic jars & tea tins (1:1 concept_03!).
 */
export function buildDetailedApothecaryCabinet() {
  const g = new VoxelGrid();
  const vs = 0.078;
  const dark = 0x452210;
  const cedar = 0x6e3a1c;
  const jarColors = [0xd6c3a5, 0x73a85b, 0xc77442, 0x9c826b, 0x5c7d48];

  // Outer carved frame & shelves (facing -X into the hall)
  g.box(0, 0, -28, 4, 42, 28, dark);
  // Carve 3 deep display shelves
  for (const [y0, y1] of [[15, 22], [24, 31], [33, 40]]) {
    g.clearBox(0, y0, -26, 3, y1, 26);
    // Vertical dividers creating cozy cubbies
    for (let z = -18; z <= 18; z += 12) {
      g.box(0, y0, z, 3, y1, z, cedar);
    }
    // Stock cute voxel herbal ceramic jars & wooden lids inside every cubby!
    for (let z = -23; z <= 23; z += 5) {
      if (Math.abs(z) % 12 <= 1) continue;
      const col = jarColors[Math.abs(z + y0) % jarColors.length];
      g.box(1, y0, z - 1, 3, y0 + 3, z + 1, col);
      g.box(1, y0 + 4, z - 1, 3, y0 + 4, z + 1, 0x4a2813);
    }
  }

  return g.compile({ voxelSize: vs, roughness: 0.74, jitter: 0.035 });
}

/**
 * Detailed 1:1 Sculpted Voxel Tea & Matcha Ceremony Set + Tabletop Lantern (concept_03!).
 */
export function buildDetailedMatchaAndLantern() {
  const g = new VoxelGrid();
  const vs = 0.048;
  // Wooden serving tray
  g.box(-7, 0, -5, 7, 1, 5, 0x6e3b1b);
  // Dark ceramic chawan matcha bowl + vibrant green matcha foam inside
  g.box(-5, 2, -3, 1, 5, 3, 0x3b472a);
  g.clearBox(-4, 4, -2, 0, 5, 2);
  g.box(-4, 4, -2, 0, 4, 2, 0x74b835, true);
  // Bamboo chasen whisk standing next to bowl
  g.box(3, 2, -1, 5, 7, 1, 0xd49d4e);
  g.box(4, 2, 0, 4, 3, 0, 0x9c6a2b);
  return g.compile({ voxelSize: vs, roughness: 0.66, emissiveBoost: 1.1 });
}

/**
 * Sculpted Voxel Grand Entrance Overhead Timber Beam & Carved Eaves Frame (门口雕花红木牌坊门梁).
 */
export function buildEntranceArchBeam() {
  const g = new VoxelGrid();
  const vs = 0.1;
  const red = 0xc22f1a;
  const dark = 0x42200e;
  const cedar = 0x6e3a1c;
  const gold = 0xe6a832;

  // Massive vermilion lintel beam spanning doorway
  g.box(-28, 3, -3, 28, 8, 3, red);
  g.box(-29, 2, -2, 29, 2, 2, dark);
  g.box(-29, 9, -4, 29, 10, 4, dark);
  // Ornamental overhanging rafter tails (椽子头) across front & back eaves
  for (let x = -24; x <= 24; x += 4) {
    g.box(x, 0, -6, x + 1, 2, 6, cedar);
    g.set(x, 1, -6, gold);
    g.set(x, 1, 6, gold);
  }
  // Centered ornate plaque frame above doorway
  g.box(-7, 1, 3, 7, 9, 4, dark);
  g.box(-6, 2, 4, 6, 8, 4, 0x2b150b);
  g.box(-5, 3, 4, 5, 7, 4, gold, true);
  g.box(-4, 4, 4, 4, 6, 4, 0x3a1c0d);
  // Stylized golden emblem in center of plaque (zero garbled text)
  g.box(-1, 4, 4, 1, 6, 4, gold, true);

  return g.compile({ voxelSize: vs, roughness: 0.65, emissiveBoost: 1.25 });
}

/**
 * High-Detail Sculpted Maneki-Neko (高精细招财猫) on a red-gold silk zabuton cushion,
 * with a SEPARATE articulated waving right paw so it genuinely beckons customers!
 */
export function buildAnimatedManekiNeko() {
  const root = new THREE.Group();
  const vs = 0.032; // Ultra-fine 3.2cm voxel resolution!

  const bodyGrid = new VoxelGrid();
  const white = 0xfff8f0;
  const cream = 0xf2e8dc;
  const red = 0xd62b22;
  const redDark = 0x9e1b14;
  const gold = 0xf2bf38;
  const pink = 0xff9eb8;
  const eye = 0x241510;
  const calicoOrange = 0xe87b27;

  // Red & gold embroidered zabuton silk cushion underneath cat
  bodyGrid.box(-7, 0, -6, 7, 1, 6, redDark);
  bodyGrid.box(-6, 2, -5, 6, 2, 5, red);
  for (const [tx, tz] of [[-7, -6], [7, -6], [-7, 6], [7, 6]]) {
    bodyGrid.set(tx, 1, tz, gold); // golden cushion corner tassels!
  }

  // Plump rounded cat body & tucked paws sitting on cushion
  bodyGrid.ellipsoid(0, 6, 0, 5.2, 4.6, 4.4, white);
  bodyGrid.box(-4, 3, 2, -2, 4, 5, cream); // left tucked front foot
  bodyGrid.box(2, 3, 2, 4, 4, 5, cream);   // right tucked front foot
  // Cute calico spots on back & side
  bodyGrid.box(-5, 5, -3, -3, 8, -1, calicoOrange);
  bodyGrid.box(2, 4, -4, 4, 7, -2, 0x3b2c26);
  // Left paw holding a tiny golden Koban fortune coin against tummy!
  bodyGrid.box(-5, 6, 2, -3, 9, 4, white);
  bodyGrid.box(-2, 5, 4, 2, 8, 5, gold);
  bodyGrid.box(-1, 6, 5, 1, 7, 5, 0xffe066, true);

  // Red knotted ribbon collar + shiny gold bell
  bodyGrid.box(-5, 10, -4, 5, 11, 4, red);
  bodyGrid.box(-1, 9, 5, 1, 11, 5, gold, true);

  // Cute round sculpted cat head + plump cheeks + tall pointy ears with pink insides
  bodyGrid.ellipsoid(0, 15, 0, 5.6, 4.4, 4.8, white);
  bodyGrid.box(-6, 13, -2, 6, 15, 3, white); // chubby cheeks
  // Calico ear & forehead patch
  bodyGrid.box(-5, 18, -2, -2, 20, 2, calicoOrange);
  bodyGrid.box(-5, 19, -1, -3, 22, 1, calicoOrange);
  bodyGrid.set(-4, 23, 0, calicoOrange);
  bodyGrid.box(-4, 20, 2, -3, 21, 2, pink); // pink left inner ear
  bodyGrid.box(2, 19, -1, 5, 22, 1, white);
  bodyGrid.set(4, 23, 0, white);
  bodyGrid.box(3, 20, 2, 4, 21, 2, pink);   // pink right inner ear

  // Smiling crescent eyes (^^), pink nose, tiny cat mouth & whiskers!
  bodyGrid.set(-3, 16, 5, eye); bodyGrid.set(-2, 17, 5, eye); bodyGrid.set(-1, 16, 5, eye);
  bodyGrid.set(1, 16, 5, eye);  bodyGrid.set(2, 17, 5, eye);  bodyGrid.set(3, 16, 5, eye);
  bodyGrid.set(0, 15, 5, pink);
  bodyGrid.set(-1, 14, 5, eye); bodyGrid.set(1, 14, 5, eye);
  bodyGrid.set(-4, 14, 5, pink); bodyGrid.set(4, 14, 5, pink); // rosy cheeks
  // Whisker marks
  bodyGrid.set(-6, 15, 3, 0x5c463c); bodyGrid.set(-6, 13, 3, 0x5c463c);
  bodyGrid.set(6, 15, 3, 0x5c463c);  bodyGrid.set(6, 13, 3, 0x5c463c);

  // Cute curved tail curling behind
  bodyGrid.box(-1, 3, -6, 1, 8, -5, calicoOrange);
  bodyGrid.box(-1, 8, -7, 1, 9, -6, white);

  root.add(bodyGrid.compile({ voxelSize: vs, roughness: 0.52, emissiveBoost: 1.2 }));

  // Articulated Right Beckoning Paw pivoted right at the shoulder!
  const pawPivot = new THREE.Group();
  pawPivot.position.set(5.2 * vs, 10.2 * vs, 1.5 * vs);
  const pg = new VoxelGrid();
  pg.box(-1, 0, -1, 2, 6, 2, white);
  pg.box(-1, 5, 2, 2, 7, 3, white); // curled forward paw pad
  pg.box(0, 5, 3, 1, 6, 3, pink);   // cute pink paw bean!
  pawPivot.add(pg.compile({ voxelSize: vs, centerX: false, centerZ: false, minYToZero: false, roughness: 0.52 }));
  root.add(pawPivot);

  return { group: root, pawPivot };
}

/**
 * Exquisite Front Desk Reception Props (精细收银台全套细节):
 * - Carved wooden coin tray with crisp non-glaring stacked gold Koban coins
 * - Traditional wooden Abacus (立体算盘珠)
 * - Open calligraphy ledger book + inkstone & brush stand (账本与毛笔)
 * - Brass reception service bell (铜摇铃)
 * - Mini bamboo vase with pink sakura twig + wooden bath-tag rack!
 */
export function buildReceptionDeskProps() {
  const group = new THREE.Group();
  const vs = 0.032;

  // 1. Carved dark-wood coin box with crisp distinct stacked gold coins (NO flat white bloom!)
  const coinG = new VoxelGrid();
  const trayDark = 0x452210;
  const trayWood = 0x6e3a1c;
  const gold1 = 0xe8b428;
  const gold2 = 0xffcf40;
  const goldShade = 0xc48f18;
  coinG.box(-9, 0, -7, 9, 1, 7, trayDark);
  for (let x = -9; x <= 9; x++) {
    coinG.box(x, 2, -7, x, 3, -7, trayWood);
    coinG.box(x, 2, 7, x, 3, 7, trayWood);
  }
  for (let z = -7; z <= 7; z++) {
    coinG.box(-9, 2, z, -9, 3, z, trayWood);
    coinG.box(9, 2, z, 9, 3, z, trayWood);
  }
  // Distinct stacked gold Koban & circular coins with subtle glints
  const coinStacks = [
    [-5, -3, 3], [-1, -2, 4], [4, -3, 2], [-4, 2, 4], [1, 3, 3], [5, 2, 3],
  ];
  for (const [cx, cz, h] of coinStacks) {
    for (let y = 2; y < 2 + h; y++) {
      const col = y === 1 + h ? gold2 : y % 2 === 0 ? gold1 : goldShade;
      coinG.box(cx - 1, y, cz - 1, cx + 1, y, cz + 1, col, y === 1 + h && cx === -1);
    }
  }
  const coinBox = coinG.compile({ voxelSize: vs, roughness: 0.35, metalness: 0.45, emissiveBoost: 1.15 });
  coinBox.position.set(-0.78, 0, 0.08);
  group.add(coinBox);

  // 2. Traditional Japanese Wooden Soroban Abacus (立体木算盘!)
  const abG = new VoxelGrid();
  abG.box(-8, 0, -5, 8, 1, -5, 0x3b1d0d);
  abG.box(-8, 0, 5, 8, 1, 5, 0x3b1d0d);
  abG.box(-8, 0, -5, -8, 1, 5, 0x3b1d0d);
  abG.box(8, 0, -5, 8, 1, 5, 0x3b1d0d);
  abG.box(-8, 0, -1, 8, 1, -1, 0x5c3016); // horizontal divider bar
  for (let x = -6; x <= 6; x += 2) {
    abG.box(x, 0, -4, x, 0, 4, 0xc9a36b); // bamboo rods
    abG.set(x, 1, x % 4 === 0 ? -3 : -2, 0x8f471e); // upper heaven bead
    abG.set(x, 1, 1, 0xa85826); // lower earth beads
    abG.set(x, 1, 3, 0xa85826);
  }
  const abacus = abG.compile({ voxelSize: vs, roughness: 0.65 });
  abacus.position.set(-0.18, 0, 0.16);
  abacus.rotation.y = 0.16;
  group.add(abacus);

  // 3. Open Ink Ledger Book + Inkstone & Brush (摊开的账本与笔墨!)
  const bkG = new VoxelGrid();
  bkG.box(-7, 0, -5, 7, 0, 5, 0x2f3b5c); // indigo cloth binding
  bkG.box(-6, 1, -4, -1, 1, 4, 0xf7ecd5); // left cream page
  bkG.box(1, 1, -4, 6, 1, 4, 0xf7ecd5);   // right cream page
  bkG.box(0, 0, -4, 0, 1, 4, 0x8a7558);   // spine crease
  // Tiny dark calligraphy ink columns on ledger pages
  for (const px of [-5, -3, 2, 4]) {
    bkG.box(px, 1, -3, px, 1, 2, 0x3b2c24);
  }
  // Inkstone & brush resting beside book
  bkG.box(9, 0, -3, 12, 1, 2, 0x2b292e);
  bkG.box(10, 1, -2, 11, 1, 1, 0x141216);
  bkG.box(9, 1, 3, 15, 1, 3, 0x8f5626); // brush bamboo handle
  bkG.set(8, 1, 3, 0x241d1c);           // inked bristle tip
  const ledger = bkG.compile({ voxelSize: vs, roughness: 0.78 });
  ledger.position.set(-0.15, 0, -0.22);
  ledger.rotation.y = -0.08;
  group.add(ledger);

  // 4. Shiny Brass Reception Call Bell (黄铜前台摇铃!)
  const bellG = new VoxelGrid();
  bellG.box(-2, 0, -2, 2, 0, 2, 0x3b1f0e);
  bellG.box(-2, 1, -2, 2, 2, 2, 0xe8b428);
  bellG.box(-1, 3, -1, 1, 3, 1, 0xffd95c, true);
  bellG.set(0, 4, 0, 0xffffff, true);
  const bell = bellG.compile({ voxelSize: vs, roughness: 0.25, metalness: 0.65, emissiveBoost: 1.1 });
  bell.position.set(0.32, 0, 0.28);
  group.add(bell);

  // 5. Mini Wooden Bath-Key Tag Rack + Bamboo Sakura Vase on right edge (浴牌小挂架 + 樱花竹瓶!)
  const vaseG = new VoxelGrid();
  vaseG.box(-2, 0, -2, 2, 7, 2, 0x528034); // bamboo tube vase
  vaseG.box(-2, 3, -2, 2, 3, 2, 0x3c6124); // bamboo node
  vaseG.box(0, 7, 0, 0, 14, 0, 0x4d2a1b);  // sakura twig
  vaseG.box(-2, 11, -1, 1, 14, 1, 0xff9ec2);
  vaseG.box(0, 13, -1, 3, 16, 1, 0xffc4dc, true);
  const vase = vaseG.compile({ voxelSize: vs, roughness: 0.68, emissiveBoost: 1.1 });
  vase.position.set(1.06, 0, -0.26);
  group.add(vase);

  // 6. Small Carved Wooden Reception Lantern on left back corner of desk!
  const lampG = new VoxelGrid();
  lampG.box(-3, 0, -3, 3, 1, 3, 0x452210);
  lampG.box(-2, 2, -2, 2, 8, 2, 0xffe49e, true);
  for (const cx of [-3, 3]) {
    for (const cz of [-3, 3]) {
      lampG.box(cx, 2, cz, cx, 8, cz, 0x5c2e14);
    }
  }
  lampG.box(-3, 9, -3, 3, 10, 3, 0x452210);
  const lamp = lampG.compile({ voxelSize: vs, roughness: 0.62, emissiveBoost: 1.35 });
  lamp.position.set(-1.05, 0, -0.28);
  group.add(lamp);

  return group;
}


/**
 * Fine-Voxel Sculpted Japanese Cherry Blossom Tree (2x finer voxel density, graceful twisting limbs,
 * airy lacy multi-tone sakura blossom sprays & warm lantern-kissed petal clusters!).
 */
export function buildFineSakuraTree() {
  const g = new VoxelGrid();
  const vs = 0.115; // 2x finer than before!
  const bark = 0x4d2a1b;
  const barkDark = 0x381d11;
  const barkLight = 0x633723;
  const pinks = [0xf06b9e, 0xff8ab8, 0xffa8cc, 0xffc6df, 0xffe0ee];

  // Flared gnarled root base + gracefully curving multi-stepped trunk
  g.box(-4, 0, -4, 4, 2, 4, barkDark);
  g.box(-5, 0, -2, 5, 1, 2, bark);
  g.box(-2, 0, -5, 2, 1, 5, bark);
  for (let y = 2; y <= 24; y++) {
    const leanX = Math.round(Math.sin(y * 0.14) * 2.2);
    const leanZ = Math.round(Math.cos(y * 0.11) * 1.4);
    const r = y < 8 ? 3 : y < 18 ? 2 : 1;
    g.box(leanX - r, y, leanZ - r, leanX + r, y, leanZ + r, y % 4 === 0 ? barkLight : bark);
  }

  // Sweeping graceful primary & secondary branches arching outward
  const drawBranch = (x0, y0, z0, x1, y1, z1, thick = 1) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    for (let i = 0; i <= steps; i++) {
      const t = i / Math.max(1, steps);
      const bx = Math.round(x0 + (x1 - x0) * t);
      const by = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 2.2);
      const bz = Math.round(z0 + (z1 - z0) * t);
      const r = t < 0.5 ? thick : Math.max(0, thick - 1);
      g.box(bx - r, by - r, bz - r, bx + r, by + r, bz + r, bark);
    }
  };
  drawBranch(1, 18, 0, -14, 27, 5, 1);
  drawBranch(1, 20, 0, 14, 29, -4, 1);
  drawBranch(0, 21, 0, -6, 31, -13, 1);
  drawBranch(0, 19, 1, 9, 26, 12, 1);
  drawBranch(0, 23, 0, 1, 35, 1, 1);

  // Delicate airy multi-layered sakura blossom clouds with drooping weeping petal fringes!
  const sprays = [
    [-14, 29, 5, 9.5, 4.5, 8.5],
    [-8, 32, 9, 7.5, 4.0, 7.5],
    [14, 31, -4, 10.0, 4.8, 8.8],
    [9, 28, 11, 8.5, 4.2, 8.0],
    [-6, 33, -12, 9.0, 4.4, 8.5],
    [1, 37, 1, 10.5, 5.2, 10.5],
    [7, 35, 4, 7.5, 3.8, 7.5],
    [-8, 35, -3, 8.0, 4.0, 7.5],
    [15, 27, 5, 6.8, 3.6, 6.5],
    [-15, 25, -4, 7.0, 3.6, 6.8],
  ];

  for (const [cx, cy, cz, rx, ry, rz] of sprays) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
          const h = Math.abs((x * 37 + y * 17 + z * 53) % 100) / 100;
          // Lacy organic silhouette with crisp air pockets at outer edges!
          if (d < 0.58 || (d < 0.96 && h > 0.34)) {
            // Gradient: deeper rose underneath, pale blush & glowing petal tips on top!
            const heightRatio = (y - (cy - ry)) / Math.max(1, ry * 2);
            const shadeIdx = Math.min(4, Math.max(0, Math.floor(heightRatio * 4.2 + (h - 0.5) * 1.4)));
            const isSunlitTip = shadeIdx === 4 && h > 0.78;
            g.set(x, y, z, pinks[shadeIdx], isSunlitTip);
          }
        }
      }
    }
    // Delicate drooping cherry blossom tendrils hanging under the edges
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25 + cx * 0.3;
      const tx = Math.round(cx + Math.cos(a) * (rx * 0.72));
      const tz = Math.round(cz + Math.sin(a) * (rz * 0.72));
      const dropLen = 2 + (k % 3);
      for (let dy = 0; dy < dropLen; dy++) {
        g.set(tx, Math.round(cy - ry + 1 - dy), tz, pinks[2 + (dy % 2)]);
      }
    }
  }

  return g.compile({
    voxelSize: vs,
    roughness: 0.82,
    emissiveBoost: 1.08,
    jitter: 0.025,
    castShadow: false,
    receiveShadow: false,
  });
}

/**
 * Entry Foyer Waiting Bench + Cushion + Floor Palace Lantern (玄关候客长椅与落地宫灯).
 */
export function buildFoyerWaitingSet() {
  const group = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.072;
  const dark = 0x472311;
  const cedar = 0x7d4320;
  const redCushion = 0xb82e22;
  const goldTrim = 0xde9e32;
  const paper = 0xffe49e;

  // Traditional Japanese wooden bench with red seat cushion
  g.box(-14, 0, -4, -12, 6, 4, dark);
  g.box(12, 0, -4, 14, 6, 4, dark);
  g.box(-15, 6, -5, 15, 7, 5, cedar);
  g.box(-13, 8, -4, 13, 9, 4, redCushion);
  g.box(-14, 8, -4, -14, 8, 4, goldTrim);
  g.box(14, 8, -4, 14, 8, 4, goldTrim);

  // Standing Wooden Floor Palace Lantern (落地木宫灯) beside bench
  const lx = 21;
  g.box(lx - 3, 0, -3, lx + 3, 1, 3, dark);
  g.box(lx - 2, 2, -2, lx + 2, 13, 2, cedar);
  g.box(lx - 3, 14, -3, lx + 3, 15, 3, dark);
  g.box(lx - 3, 16, -3, lx + 3, 23, 3, paper, true);
  for (const cx of [lx - 3, lx + 3]) {
    for (const cz of [-3, 3]) {
      g.box(cx, 16, cz, cx, 23, cz, dark);
    }
  }
  g.box(lx - 4, 24, -4, lx + 4, 24, 4, dark);
  g.box(lx - 2, 25, -2, lx + 2, 25, 2, dark);

  group.add(g.compile({ voxelSize: vs, roughness: 0.72, emissiveBoost: 1.4 }));
  const halo = createSoftGlowHalo(2.0, 0.36, 0xffaa44);
  halo.position.set(1.5, 1.45, 0);
  group.add(halo);
  return group;
}

/**
 * Cozy Entry Red-Gold Tatami Welcome Runner Carpet (玄关红毡迎宾踏道).
 */
export function buildEntryWelcomeCarpet(lengthMeters = 6.2) {
  const g = new VoxelGrid();
  const vs = 0.085;
  const halfL = Math.round(lengthMeters / vs / 2);
  const red = 0x9c241b;
  const redLight = 0xb52d22;
  const gold = 0xd99b2e;
  const border = 0x4f1810;

  for (let z = -halfL; z <= halfL; z++) {
    for (let x = -14; x <= 14; x++) {
      let col = (Math.abs(x) + Math.abs(z)) % 6 === 0 ? redLight : red;
      if (Math.abs(x) === 14 || Math.abs(z) === halfL) col = border;
      else if (Math.abs(x) === 12 || Math.abs(z) === halfL - 2) col = gold;
      g.set(x, 0, z, col);
    }
  }
  return g.compile({ voxelSize: vs, roughness: 0.88, castShadow: false, receiveShadow: true, jitter: 0.015 });
}

/**
 * Tidy Roped-Off Tatami Lounge Placeholder before Player Buys the 4th Luxury Bath Expansion!
 */
export function buildExpansionSitePlaceholder() {
  const g = new VoxelGrid();
  const vs = 0.085;
  const tatami = 0xb8a363;
  const border = 0x4f3a1e;
  const post = 0x6b3a1b;
  const gold = 0xe6ab38;
  // Low tatami mat deck with 4 corner wooden posts ready to become the 4th luxury tub!
  g.box(-17, 0, -13, 17, 1, 13, tatami);
  for (let x = -17; x <= 17; x++) {
    g.set(x, 1, -13, border);
    g.set(x, 1, 13, border);
  }
  for (let z = -13; z <= 13; z++) {
    g.set(-17, 1, z, border);
    g.set(17, 1, z, border);
  }
  for (const cx of [-16, 16]) {
    for (const cz of [-12, 12]) {
      g.box(cx, 2, cz, cx, 9, cz, post);
      g.set(cx, 10, cz, gold, true);
    }
  }
  // Low wooden tea table in center of resting area
  g.box(-5, 2, -4, 5, 4, 4, 0x5c3016);
  g.box(-6, 5, -5, 6, 5, 5, 0x99582a);
  return g.compile({ voxelSize: vs, roughness: 0.78, emissiveBoost: 1.3 });
}

/**
 * Indoor Decorative Blooming Sakura Bonsai Pot (unlocked with Deluxe Bathhouse Expansion!).
 */
export function buildIndoorSakuraBonsai() {
  const g = new VoxelGrid();
  const vs = 0.068;
  // Glazed ceramic pot
  g.box(-5, 0, -5, 5, 5, 5, 0x3a2e2b);
  g.box(-6, 5, -6, 6, 6, 6, 0x57423a);
  g.box(-4, 6, -4, 4, 6, 4, 0x3b2416);
  // Twisting bonsai trunk
  g.box(-1, 7, -1, 1, 16, 1, 0x4d2a1b);
  g.box(-5, 13, 0, 0, 16, 1, 0x4d2a1b);
  g.box(0, 15, -1, 6, 18, 1, 0x4d2a1b);
  // Pink sakura blossom tufts
  g.ellipsoid(-5, 19, 1, 4.5, 3.0, 4.0, 0xff94be);
  g.ellipsoid(6, 21, 0, 4.8, 3.2, 4.2, 0xffb3d1);
  g.ellipsoid(0, 23, -1, 5.2, 3.2, 4.5, 0xffd1e6, true);
  return g.compile({ voxelSize: vs, roughness: 0.76, emissiveBoost: 1.15 });
}

/**
 * 3D Voxel Souvenir Trophy Display Shelf (神明纪念品陈列架) behind Reception Counter!
 * Holds 6 individual 3D voxel souvenirs that pop into view as you unlock each yokai's trust!
 */
export function buildSouvenirDisplayShelf() {
  const root = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.068;
  const dark = 0x452210;
  const cedar = 0x733d1e;
  const gold = 0xde9e2f;

  // Handsome 2-tier Japanese wooden trophy display cabinet
  g.box(-14, 0, -4, 14, 2, 4, dark);
  g.box(-14, 2, -4, -12, 30, 4, dark);
  g.box(12, 2, -4, 14, 30, 4, dark);
  g.box(-12, 2, -4, 12, 30, -3, cedar);
  g.box(-12, 11, -3, 12, 12, 4, dark); // lower display tier
  g.box(-12, 21, -3, 12, 22, 4, dark); // upper display tier
  g.box(-15, 30, -5, 15, 31, 5, dark); // cornice top
  g.box(-4, 32, -2, 4, 33, 2, gold, true);
  root.add(g.compile({ voxelSize: vs, roughness: 0.72, emissiveBoost: 1.2 }));

  const trophies = {};
  const makeTrophy = (id, x, y, drawFn) => {
    const tg = new VoxelGrid();
    drawFn(tg);
    const mesh = tg.compile({ voxelSize: 0.042, roughness: 0.6, emissiveBoost: 1.45 });
    mesh.position.set(x, y, 0.04);
    mesh.visible = false;
    root.add(mesh);
    trophies[id] = mesh;
  };

  // Lower shelf (y = 13 * vs = 0.884m): Kappa cucumber, Tanuki sake jug, Lantern mini-lamp
  makeTrophy('kappa', -0.52, 0.88, (tg) => {
    tg.box(-3, 0, -3, 3, 2, 3, 0x754424);
    tg.box(-1, 3, -1, 1, 9, 1, 0x4bbf39);
    tg.set(0, 10, 0, 0xffe066, true);
  });
  makeTrophy('tanuki', 0.0, 0.88, (tg) => {
    tg.box(-2, 0, -2, 2, 5, 2, 0xc79252);
    tg.box(-1, 6, -1, 1, 8, 1, 0x99582a);
    tg.box(-2, 3, 2, 2, 4, 2, 0xd6362b);
  });
  makeTrophy('lantern', 0.52, 0.88, (tg) => {
    tg.box(-2, 0, -2, 2, 1, 2, 0x3b1e0e);
    tg.box(-2, 2, -2, 2, 7, 2, 0xff4522, true);
    tg.box(-2, 8, -2, 2, 8, 2, 0x3b1e0e);
  });

  // Upper shelf (y = 23 * vs = 1.564m): Yuki-onna ice chime, Inari red torii, River God golden jade!
  makeTrophy('yukionna', -0.52, 1.56, (tg) => {
    tg.box(-2, 6, -2, 2, 8, 2, 0x9ef4ff, true);
    tg.box(-1, 3, -1, 1, 5, 1, 0x5cc4ff, true);
    tg.box(0, 0, 0, 0, 3, 0, 0xffffff);
  });
  makeTrophy('inari', 0.0, 1.56, (tg) => {
    tg.box(-3, 0, 0, -2, 7, 1, 0xd93025);
    tg.box(2, 0, 0, 3, 7, 1, 0xd93025);
    tg.box(-5, 7, 0, 5, 8, 1, 0xd93025);
    tg.box(-4, 5, 0, 4, 5, 1, 0x2b1710);
  });
  makeTrophy('rivergod', 0.52, 1.56, (tg) => {
    tg.box(-3, 0, -2, 3, 1, 2, 0x452210);
    tg.box(-2, 2, -1, 2, 7, 1, 0xffd23f, true);
    tg.box(-1, 3, 0, 1, 6, 1, 0x3ed9c2, true);
  });

  return { group: root, trophies };
}



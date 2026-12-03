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
 * corner posts, bamboo spring spout on river stones, plus wooden bath stool & bucket!
 */
export function buildDetailedHinokiTub(wMeters = 3.3, dMeters = 2.7, isCold = false) {
  const g = new VoxelGrid();
  const vs = 0.085;
  const hw = Math.round(wMeters / vs / 2);
  const hd = Math.round(dMeters / vs / 2);
  const rimH = 8; // ~0.68m

  const stave1 = isCold ? 0x996942 : 0xbd793d;
  const stave2 = isCold ? 0x875a36 : 0xa86832;
  const stave3 = isCold ? 0xa6744b : 0xc98547;
  const seam = 0x5c3315;
  const cap = 0x7a421c;
  const capLight = 0xd69654;
  const stone = 0x6b6763;
  const stoneLight = 0x85807b;
  const bamboo = 0x628f3d;
  const bambooDark = 0x486e2b;
  const innerFloor = isCold ? 0x265e66 : 0x613a1c;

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
    // Overhanging beveled hinoki top rim!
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

  // Stepped corner timber posts & dark iron binding bands around outer tub wall
  for (const cx of [-hw, hw]) {
    for (const cz of [-hd, hd]) {
      g.box(cx - 1, 0, cz - 1, cx + 1, rimH + 1, cz + 1, cap);
    }
  }
  // Horizontal wooden hoop band wrapping outside mid-height
  g.box(-hw - 1, 3, hd + 1, hw + 1, 3, hd + 1, seam);
  g.box(-hw - 1, 3, -hd - 1, hw + 1, 3, -hd - 1, seam);
  g.box(-hw - 1, 3, -hd - 1, -hw - 1, 3, hd + 1, seam);
  g.box(hw + 1, 3, -hd - 1, hw + 1, 3, hd + 1, seam);

  // Traditional Bamboo Hot-Spring Water Spout mounted on natural stacked river stones!
  g.box(-4, 0, -hd - 2, 4, 8, -hd + 1, stone);
  g.box(-3, 9, -hd - 1, 3, 11, -hd + 1, stoneLight);
  g.box(-2, 12, -hd - 1, 2, 13, -hd, stone);
  // Bamboo pipe extending forward over the bath water
  g.box(-1, 10, -hd + 1, 1, 11, -hd + 7, bamboo);
  g.box(-1, 10, -hd + 4, 1, 11, -hd + 4, bambooDark); // bamboo node ring
  // Animated-look falling shimmering water stream into tub
  const waterCol = isCold ? 0x62ede4 : 0xffdf78;
  g.box(0, 6, -hd + 7, 0, 10, -hd + 7, waterCol, true);

  return g.compile({
    voxelSize: vs,
    roughness: 0.66,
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
export function buildDetailedBridge() {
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
  mesh.position.set(0, -0.05, -6.5);
  group.add(mesh);

  // Add soft warm radiating glow halos on the bridge lanterns!
  for (const zi of [24, 48, 72, 96]) {
    const t = zi / totalZ;
    const ay = Math.sin(t * Math.PI) * 5.5 * vs + 11.5 * vs;
    const az = -6.5 - zi * vs;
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

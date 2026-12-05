import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';

let softGlowTexCache = null;
let neutralGlowTexCache = null;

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

/**
 * Pure neutral-white radial glow texture so cool tints (ghost cyan, jade fox-fire, mystic violet)
 * stay jewel-bright instead of getting muddied by orange channel multiplication.
 */
export function getNeutralGlowTexture() {
  if (neutralGlowTexCache) return neutralGlowTexCache;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, 2, cx, cx, cx);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  grad.addColorStop(0.20, 'rgba(245, 252, 255, 0.62)');
  grad.addColorStop(0.48, 'rgba(220, 240, 255, 0.24)');
  grad.addColorStop(0.78, 'rgba(200, 230, 255, 0.05)');
  grad.addColorStop(1.0, 'rgba(180, 220, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  neutralGlowTexCache = tex;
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

export function createColoredGlowHalo(scale = 2.6, opacity = 0.55, tint = 0x3cecff) {
  const mat = new THREE.SpriteMaterial({
    map: getNeutralGlowTexture(),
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
  const vs = 0.056;
  const totalV = Math.round(heightMeters / vs);
  const r = isThick ? 5 : 4;
  const red = 0xc22f1a;
  const redDark = 0x992011;
  const darkWood = 0x452210;
  const cedar = 0x6e391b;
  const stone = 0x736962;
  const stoneLight = 0x8f847c;
  const gold = 0xe3a432;

  // Finely stepped octagonal stone plinth base (柱础)
  g.roundBox(-r - 2, 0, -r - 2, r + 2, 2, r + 2, stone);
  g.roundBox(-r - 1, 3, -r - 1, r + 1, 4, r + 1, stoneLight);
  // Decorative dark wood & gleaming brass collar band near bottom
  g.roundBox(-r - 1, 5, -r - 1, r + 1, 7, r + 1, darkWood);
  for (const sx of [-r, r]) {
    for (const sz of [-r, r]) {
      g.set(sx, 6, sz, gold);
    }
  }
  g.roundBox(-r, 8, -r, r, 8, r, gold);

  // Smooth chamfered octagonal lacquered vermilion shaft!
  for (let y = 9; y <= totalV; y++) {
    g.roundBox(-r, y, -r, r, y, r, y % 18 === 0 ? redDark : red);
  }

  // Mid-height dark cedar belt & intricate stepped DouGong corbel brackets (斗拱)!
  const galleryY = Math.round(3.75 / vs);
  g.roundBox(-r - 2, galleryY - 4, -r - 2, r + 2, galleryY - 3, r + 2, darkWood);
  g.box(-r - 4, galleryY - 2, -2, r + 4, galleryY, 2, cedar);
  g.box(-2, galleryY - 2, -r - 4, 2, galleryY, r + 4, cedar);
  g.box(-r - 6, galleryY + 1, -3, r + 6, galleryY + 3, 3, darkWood);
  g.box(-3, galleryY + 1, -r - 6, 3, galleryY + 3, r + 6, darkWood);
  // Gold trim studs on corbel tips
  for (const [gx, gz] of [[-r - 6, 0], [r + 6, 0], [0, -r - 6], [0, r + 6]]) {
    g.box(gx, galleryY + 1, gz, gx, galleryY + 2, gz, gold);
  }

  // Upper ceiling bracket crown
  g.roundBox(-r - 3, totalV - 4, -r - 3, r + 3, totalV, r + 3, darkWood);

  return g.compile({
    voxelSize: vs,
    roughness: 0.58,
    jitter: 0.028,
  });
}

/**
 * Genuine 3D Fine-Voxel Recessed Shoji Lattice Wall Panel (精致立体木格障子墙 + 细腻护墙板)
 */
export function buildDetailedShojiWall(widthMeters = 4.4, heightMeters = 3.85) {
  const g = new VoxelGrid();
  const vs = 0.062;
  const wV = Math.max(18, Math.round(widthMeters / vs));
  const hV = Math.round(heightMeters / vs);
  const halfW = Math.floor(wV / 2);

  const darkWood = 0x472310;
  const cedar = 0x6b381b;
  const warmTimber = 0x854924;
  const paperWarm = 0xffcf7a;
  const paperCore = 0xffe4a8;
  const wainscotH = 19;

  // Lower wainscoted wooden wall with crisp vertical carved plank flutes!
  for (let x = -halfW; x <= halfW; x++) {
    const isGroove = Math.abs(x) % 4 === 0;
    for (let y = 0; y <= wainscotH; y++) {
      g.set(x, y, 0, isGroove ? darkWood : cedar);
      g.set(x, y, 1, isGroove ? darkWood : warmTimber);
      g.set(x, y, -1, cedar);
    }
  }
  // Stepped baseboard plinth & beveled waist sill rail protruding in 3D
  g.box(-halfW, 0, -1, halfW, 2, 2, darkWood);
  g.box(-halfW, wainscotH - 1, -1, halfW, wainscotH + 1, 2, darkWood);

  // Upper 3D Fine Shoji Lattice Window (y = wainscotH+2 .. hV-4)
  const winTop = hV - 4;
  for (let x = -halfW; x <= halfW; x++) {
    for (let y = wainscotH + 2; y <= winTop; y++) {
      const distCenter = Math.abs(y - (wainscotH + winTop) * 0.5) / ((winTop - wainscotH) * 0.5);
      g.set(x, y, 0, distCenter < 0.58 ? paperCore : paperWarm, true);
    }
  }

  // Ultra-crisp slender 3D protruding cedar kumiko lattice bars!
  for (let x = -halfW; x <= halfW; x++) {
    const isMainPost = x === -halfW || x === halfW || Math.abs(x) % 18 === 0;
    const isSubBar = Math.abs(x) % 6 === 0;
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
    const isMajor = y === wainscotH + 2 || y === winTop || (y - wainscotH) % 12 === 0;
    const isMinor = (y - wainscotH) % 4 === 0;
    if (isMajor || isMinor) {
      const col = isMajor ? darkWood : cedar;
      for (let x = -halfW; x <= halfW; x++) {
        g.set(x, y, 1, col);
        g.set(x, y, -1, col);
      }
    }
  }

  // Heavy top transom beam (过梁)
  g.box(-halfW, winTop + 1, -1, halfW, hV, 2, darkWood);

  return g.compile({
    voxelSize: vs,
    roughness: 0.72,
    emissiveBoost: 1.15,
    jitter: 0.022,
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
  // Top lintel & carved transom slats (栏间格栅) — cleanly capped at 3.55m UNDER 2F floor!
  g.box(-1, 32, -halfL, 2, 34, halfL, darkWood);
  for (let z = -halfL; z <= halfL; z += 2) {
    g.box(0, 29, z, 1, 32, z, cedar);
  }
  g.box(0, 28, -halfL, 1, 29, halfL, darkWood);

  // Rhythmic sculpted window mullions leaving clear scenic openings!
  for (let z = -halfL; z <= halfL; z += 14) {
    g.box(-1, 9, z, 2, 32, z + 1, darkWood);
    // Decorative top & bottom lattice framing near each post
    g.box(0, 10, z - 2, 1, 12, z + 3, cedar);
    g.box(0, 26, z - 2, 1, 28, z + 3, cedar);
  }

  return g.compile({ voxelSize: vs, roughness: 0.74, jitter: 0.035 });
}

/**
 * Breezy 2nd-Floor Panoramic Japanese Izakaya Balcony Window (二楼敞轩观景大窗):
 * - Low carved timber dado & vermilion viewing rail (0 -> 0.92m)
 * - Huge wide-open scenic window bay (0.92 -> 2.95m) framing the twilight spirit town outside!
 * - Flanking half-open warm glowing shoji sliding shutters (with tag `isShojiPaper` for wall skins!)
 * - Ornate carved wooden transom lattice (栏间格栅) & outer eaves bracket along the top!
 */
export function buildSecondFloorScenicWindow(widthMeters = 6.2, heightMeters = 3.65) {
  const root = new THREE.Group();
  const vs = 0.068;
  const halfW = Math.round(widthMeters / vs / 2);
  const maxY = Math.round(heightMeters / vs);
  const railTop = Math.round(0.92 / vs);    // ~14
  const winTop = Math.round(2.96 / vs);     // ~44
  const shutterW = Math.max(8, Math.round(halfW * 0.24)); // cozy half-open side shoji shutters!

  const frameGrid = new VoxelGrid();
  const darkWood = 0x452210;
  const cedar = 0x703b1d;
  const warmWood = 0x945328;
  const vermilion = 0xc4301c;
  const gold = 0xe3a834;

  // 1. Low wainscoted dado wall & sill shelf (0 -> 0.68m)
  const dadoTop = Math.round(0.66 / vs);
  for (let x = -halfW; x <= halfW; x++) {
    const seam = Math.abs(x) % 5 === 0;
    frameGrid.box(x, 0, -1, x, dadoTop, 1, seam ? darkWood : cedar);
  }
  frameGrid.box(-halfW, 0, -2, halfW, 1, 2, darkWood);
  frameGrid.box(-halfW, dadoTop, -2, halfW, dadoTop + 1, 2, darkWood);

  // 2. Open scenic vermilion viewing balustrade above dado (0.66 -> 0.94m)
  frameGrid.box(-halfW, railTop, -1, halfW, railTop + 1, 2, vermilion);
  for (let x = -halfW + 4; x <= halfW - 4; x += 6) {
    const isPost = Math.abs(x) % 18 === 0;
    frameGrid.box(x, dadoTop + 1, 0, x + (isPost ? 1 : 0), railTop, 1, isPost ? darkWood : warmWood);
    if (isPost) frameGrid.set(x, railTop + 2, 0, gold, true);
  }

  // 3. Outer side posts & upper transom lattice (栏间格栅, 2.96 -> 3.65m)
  frameGrid.box(-halfW, 0, -2, -halfW + 2, maxY, 2, darkWood);
  frameGrid.box(halfW - 2, 0, -2, halfW, maxY, 2, darkWood);
  frameGrid.box(-halfW, winTop, -2, halfW, winTop + 2, 2, darkWood);
  frameGrid.box(-halfW, maxY - 2, -2, halfW, maxY, 2, darkWood);
  for (let x = -halfW + 3; x <= halfW - 3; x += 3) {
    frameGrid.box(x, winTop + 2, 0, x, maxY - 2, 0, cedar);
  }
  // Subtle decorative center diamond crest in the upper transom
  frameGrid.box(-4, winTop + 4, 0, 4, winTop + 5, 1, gold);
  // Slanted exterior eave awning beam projecting outward (-Z) outside window top!
  frameGrid.box(-halfW - 1, maxY - 3, -6, halfW + 1, maxY - 1, -2, darkWood);
  frameGrid.box(-halfW, maxY - 4, -8, halfW, maxY - 3, -5, cedar);

  // 4. Flanking half-open shoji sliding-door wood frames (left & right 12% edges)
  const shutterSides = [
    [-halfW + 3, -halfW + 3 + shutterW],
    [halfW - 3 - shutterW, halfW - 3],
  ];
  for (const [x0, x1] of shutterSides) {
    frameGrid.box(x0, dadoTop + 2, -1, x0, winTop, 0, darkWood);
    frameGrid.box(x1, dadoTop + 2, -1, x1, winTop, 0, darkWood);
    const midX = Math.round((x0 + x1) / 2);
    frameGrid.box(midX, dadoTop + 2, 0, midX, winTop, 0, cedar);
    for (let y = dadoTop + 7; y < winTop; y += 6) {
      frameGrid.box(x0, y, 0, x1, y, 0, cedar);
    }
  }
  root.add(frameGrid.compile({ voxelSize: vs, roughness: 0.72, jitter: 0.024, emissiveBoost: 1.25 }));

  // 5. Warm glowing washi paper panes inside the two half-open side shutters (supports Wall Skins!)
  const paperW = shutterW * vs;
  const paperH = (winTop - dadoTop - 2) * vs;
  const paperY = (dadoTop + 2) * vs + paperH / 2;
  const paperMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.08, 0.84, 0.50),
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  for (const [x0, x1] of shutterSides) {
    const cx = ((x0 + x1) / 2) * vs;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(paperW, paperH), paperMat.clone());
    pane.position.set(cx, paperY, -0.02);
    pane.userData.isShojiPaper = true;
    root.add(pane);
  }

  return root;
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
  const vs = 0.052; // ~1.7x finer delicate cedar staves & chamfered rim!
  const hw = Math.round(wMeters / vs / 2);
  const hd = Math.round(dMeters / vs / 2);
  const rimH = 13; // ~0.68m

  const stave1 = isLuxury ? 0xa3321f : isCold ? 0x996942 : 0xc47e40;
  const stave2 = isLuxury ? 0x8a2616 : isCold ? 0x875a36 : 0xb06e35;
  const stave3 = isLuxury ? 0xb83c25 : isCold ? 0xa6744b : 0xd18c4d;
  const seam = isLuxury ? 0x4f180e : 0x5c3315;
  const cap = isLuxury ? 0xd99e26 : 0x7d451e;
  const capLight = isLuxury ? 0xf5c84c : 0xdba060;
  const stone = 0x6b6763;
  const stoneLight = 0x8a847e;
  const bamboo = 0x62943d;
  const bambooDark = 0x426b26;
  const innerFloor = isCold ? 0x265e66 : isLuxury ? 0x592616 : 0x613a1c;

  const pickStave = (idx) => (idx % 5 === 0 ? seam : idx % 3 === 0 ? stave3 : idx % 2 === 0 ? stave1 : stave2);

  g.box(-hw + 3, 0, -hd + 3, hw - 3, 2, hd - 3, innerFloor);

  for (let x = -hw + 1; x <= hw - 1; x++) {
    const col = pickStave(Math.abs(x));
    for (let y = 0; y < rimH; y++) {
      g.box(x, y, hd - 3, x, y, hd, col);
      g.box(x, y, -hd, x, y, -hd + 3, col);
    }
    const rCol = Math.abs(x) % 8 === 0 ? cap : capLight;
    g.box(x, rimH, hd - 4, x, rimH + 1, hd + 1, rCol);
    g.box(x, rimH, -hd - 1, x, rimH + 1, -hd + 4, rCol);
  }

  for (let z = -hd + 1; z <= hd - 1; z++) {
    const col = pickStave(Math.abs(z));
    for (let y = 0; y < rimH; y++) {
      g.box(-hw, y, z, -hw + 3, y, z, col);
      g.box(hw - 3, y, z, hw, y, z, col);
    }
    const rCol = Math.abs(z) % 8 === 0 ? cap : capLight;
    g.box(-hw - 1, rimH, z, -hw + 4, rimH + 1, z, rCol);
    g.box(hw - 4, rimH, z, hw + 1, rimH + 1, z, rCol);
  }

  for (const cx of [-hw, hw]) {
    for (const cz of [-hd, hd]) {
      g.roundBox(cx - 2, 0, cz - 2, cx + 2, rimH + 2, cz + 2, cap);
      if (isLuxury) g.box(cx - 1, rimH + 3, cz - 1, cx + 1, rimH + 3, cz + 1, 0xffe066, true);
    }
  }
  const hoopCol = isLuxury ? 0xe6ac2e : seam;
  for (const hy of [3, 9]) {
    g.box(-hw - 1, hy, hd + 1, hw + 1, hy, hd + 1, hoopCol);
    g.box(-hw - 1, hy, -hd - 1, hw + 1, hy, -hd - 1, hoopCol);
    g.box(-hw - 1, hy, -hd - 1, -hw - 1, hy, hd + 1, hoopCol);
    g.box(hw + 1, hy, -hd - 1, hw + 1, hy, hd + 1, hoopCol);
  }

  // Detailed Natural River-Stone Stack + Multi-Jointed Bamboo Hot-Spring Spout + Warm Wax Candle!
  g.ellipsoid(0, 6, -hd - 1, 6.2, 7.2, 4.2, stone);
  g.ellipsoid(-2, 14, -hd - 1, 4.5, 4.2, 3.2, stoneLight);
  g.ellipsoid(2, 17, -hd - 1, 3.2, 3.0, 2.5, stone);
  g.box(-1, 15, -hd + 1, 1, 17, -hd + 11, bamboo);
  g.box(-1, 15, -hd + 5, 1, 17, -hd + 5, bambooDark);
  g.box(-1, 15, -hd + 9, 1, 17, -hd + 9, bambooDark);
  const waterCol = isCold ? 0x62ede4 : 0xffe382;
  g.box(0, 9, -hd + 11, 0, 15, -hd + 11, waterCol, true);
  g.set(0, 10, -hd + 12, 0xffffff, true);
  // Cute ivory wax candle perched on corner rim!
  g.box(-hw, rimH + 3, -hd + 5, -hw + 1, rimH + 6, -hd + 6, 0xfff4de);
  g.set(-hw, rimH + 7, -hd + 5, 0xffd24d, true);

  return g.compile({
    voxelSize: vs,
    roughness: 0.62,
    emissiveBoost: 1.25,
    jitter: 0.028,
  });
}

export function buildBathDeckProps() {
  const g = new VoxelGrid();
  const wood = 0xc47e3c;
  const dark = 0x734019;
  const hoop = 0x4f2a10;
  g.cylinder(-3, 0, 7, 0, 3.6, 3.6, wood);
  g.clearBox(-5, 3, -2, -1, 7, 2);
  g.cylinder(-3, 2, 2, 0, 3.8, 3.8, hoop);
  g.cylinder(-3, 5, 5, 0, 3.8, 3.8, hoop);
  g.box(6, 0, -4, 8, 5, 4, dark);
  g.box(15, 0, -4, 17, 5, 4, dark);
  g.roundBox(5, 5, -5, 18, 7, 5, wood);
  return g.compile({ voxelSize: 0.040, roughness: 0.65 });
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
  const vs = 0.078; // Much finer arched crimson bridge planks & railings!

  const plank1 = 0x874822;
  const plank2 = 0x753c1b;
  const red = 0xc42e1a;
  const redBright = 0xdb3d24;
  const darkWood = 0x42200e;
  const gold = 0xebaf38;
  const stone = 0x737078;
  const spiritOuter = 0x3cecff;
  const spiritCore = 0xe8ffff;

  const totalZ = 172; // ~13.4m long
  const halfW = 27;   // ~4.2m wide

  for (let zi = 0; zi <= totalZ; zi++) {
    const t = zi / totalZ;
    const archY = Math.round(Math.sin(t * Math.PI) * 9.0);
    const z = -zi;

    const pCol = zi % 5 === 0 ? plank2 : plank1;
    g.box(-halfW + 1, archY - 1, z, halfW - 1, archY, z, pCol);
    g.box(-halfW, archY - 3, z, -halfW, archY + 1, z, red);
    g.box(halfW, archY - 3, z, halfW, archY + 1, z, red);

    g.box(-halfW, archY + 11, z, -halfW, archY + 12, z, redBright);
    g.box(halfW, archY + 11, z, halfW, archY + 12, z, redBright);
    g.box(-halfW, archY + 6, z, -halfW, archY + 6, z, red);
    g.box(halfW, archY + 6, z, halfW, archY + 6, z, red);

    if (zi % 6 === 0) {
      g.box(-halfW, archY + 1, z, -halfW, archY + 11, z, red);
      g.box(halfW, archY + 1, z, halfW, archY + 11, z, red);
    }

    if (zi % 20 === 0) {
      for (const sx of [-halfW, halfW]) {
        g.box(sx - 1, archY, z - 1, sx + 1, archY + 14, z + 1, red);
        g.box(sx - 1, archY + 15, z - 1, sx + 1, archY + 16, z + 1, gold);
        g.set(sx, archY + 17, z, gold);
      }
      if (zi % 40 === 0 && zi > 0 && zi < totalZ - 10) {
        for (const sx of [-halfW, halfW]) {
          g.box(sx - 2, archY + 1, z - 2, sx + 2, archY + 6, z + 2, stone);
          // Carved stone lantern cradle holding an eerie Yokai ghost-fire wisp!
          g.box(sx - 2, archY + 15, z - 2, sx + 2, archY + 15, z + 2, stone);
          g.box(sx - 2, archY + 16, z - 2, sx - 2, archY + 21, z - 2, stone);
          g.box(sx + 2, archY + 16, z - 2, sx + 2, archY + 21, z - 2, stone);
          g.box(sx - 2, archY + 16, z + 2, sx - 2, archY + 21, z + 2, stone);
          g.box(sx + 2, archY + 16, z + 2, sx + 2, archY + 21, z + 2, stone);
          g.box(sx - 1, archY + 16, z - 1, sx + 1, archY + 19, z + 1, spiritOuter, true);
          g.set(sx, archY + 18, z, spiritCore, true);
          g.set(sx, archY + 20, z, spiritOuter, true);
          g.box(sx - 3, archY + 22, z - 3, sx + 3, archY + 22, z + 3, stone);
          g.box(sx - 2, archY + 23, z - 2, sx + 2, archY + 23, z + 2, darkWood);
          g.box(sx - 1, archY + 24, z - 1, sx + 1, archY + 24, z + 1, stone);
        }
      }
    }
  }

  const mesh = g.compile({
    voxelSize: vs,
    centerX: true,
    centerZ: false,
    minYToZero: false,
    roughness: 0.64,
    emissiveBoost: 1.5,
    jitter: 0.025,
  });
  mesh.position.set(0, -0.05, startZ);
  group.add(mesh);

  for (const zi of [40, 80, 120, 160]) {
    const t = zi / totalZ;
    const ay = Math.sin(t * Math.PI) * 9.0 * vs + 18.5 * vs;
    const az = startZ - zi * vs;
    for (const sx of [-halfW * vs, halfW * vs]) {
      const halo = createColoredGlowHalo(2.15, 0.50, zi % 80 === 0 ? 0x42ffa8 : 0x3cecff);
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
  const vs = 0.048; // ~1.6x finer slatted kumiko cabinetry & beveled slab top!
  const hw = Math.round(widthMeters / vs / 2);
  const hd = Math.round(depthMeters / vs / 2);
  const hV = Math.round(heightMeters / vs);

  const dark = 0x452210;
  const cedar = 0x6e3a1c;
  const warmWood = 0x915228;
  const topWood = 0xba753a;
  const topLight = 0xcf8748;

  g.box(-hw + 1, 0, -hd + 1, hw - 1, 2, hd - 1, dark);
  g.box(-hw + 1, 3, -hd + 1, hw - 1, hV - 3, hd - 1, cedar);
  for (let x = -hw + 1; x <= hw - 1; x++) {
    const isRib = Math.abs(x) % 4 === 0;
    for (let y = 3; y <= hV - 3; y++) {
      g.set(x, y, hd, isRib ? dark : warmWood);
      g.set(x, y, -hd, isRib ? dark : warmWood);
    }
  }
  for (let z = -hd + 1; z <= hd - 1; z++) {
    const isRib = Math.abs(z) % 4 === 0;
    for (let y = 3; y <= hV - 3; y++) {
      g.set(-hw, y, z, isRib ? dark : warmWood);
      g.set(hw, y, z, isRib ? dark : warmWood);
    }
  }
  g.box(-hw, 3, -hd, hw, 4, hd, dark);
  g.box(-hw, hV - 3, -hd, hw, hV - 2, hd, dark);
  for (const cx of [-hw, hw]) {
    for (const cz of [-hd, hd]) {
      g.box(cx, 0, cz, cx, hV - 2, cz, dark);
    }
  }
  for (let x = -hw - 1; x <= hw + 1; x++) {
    g.box(x, hV - 1, -hd - 1, x, hV, hd + 1, Math.abs(x) % 7 === 0 ? topWood : topLight);
  }

  return g.compile({ voxelSize: vs, roughness: 0.62, jitter: 0.025 });
}

export function buildDetailedApothecaryCabinet() {
  const g = new VoxelGrid();
  const vs = 0.048;
  const dark = 0x452210;
  const cedar = 0x6e3a1c;
  const jarColors = [0xd6c3a5, 0x73a85b, 0xc77442, 0x9c826b, 0x5c7d48, 0xe0aa58];

  g.box(0, 0, -45, 6, 68, 45, dark);
  for (const [y0, y1] of [[24, 35], [38, 49], [52, 64]]) {
    g.clearBox(0, y0, -42, 4, y1, 42);
    for (let z = -28; z <= 28; z += 18) {
      g.box(0, y0, z, 4, y1, z + 1, cedar);
    }
    for (let z = -38; z <= 38; z += 7) {
      if (Math.abs(z % 18) <= 2) continue;
      const col = jarColors[Math.abs(z + y0) % jarColors.length];
      g.roundBox(1, y0, z - 2, 4, y0 + 5, z + 2, col);
      g.box(2, y0 + 6, z - 1, 3, y0 + 7, z + 1, 0x4a2813);
    }
  }

  return g.compile({ voxelSize: vs, roughness: 0.72, jitter: 0.028 });
}

export function buildDetailedMatchaAndLantern() {
  const g = new VoxelGrid();
  const vs = 0.030;
  g.roundBox(-11, 0, -8, 11, 1, 8, 0x6e3b1b);
  g.cylinder(-3, 2, 7, 0, 5.2, 5.2, 0x3b472a);
  g.clearBox(-6, 5, -3, 0, 7, 3);
  g.cylinder(-3, 5, 6, 0, 3.8, 3.8, 0x74bd38, true);
  g.cylinder(-3, 6, 6, 0, 2.2, 2.2, 0xd9f7a8, true);
  g.cylinder(6, 2, 5, 0, 1.4, 1.4, 0x9c6a2b);
  g.cone(6, 5, 11, 0, 1.5, 2.8, 0xdba556);
  return g.compile({ voxelSize: vs, roughness: 0.62, emissiveBoost: 1.1 });
}

export function buildEntranceArchBeam() {
  const g = new VoxelGrid();
  const vs = 0.062;
  const red = 0xc22f1a;
  const dark = 0x42200e;
  const cedar = 0x6e3a1c;
  const gold = 0xebad38;

  g.box(-45, 5, -5, 45, 13, 5, red);
  g.box(-46, 3, -3, 46, 4, 3, dark);
  g.box(-46, 14, -6, 46, 16, 6, dark);
  for (let x = -40; x <= 40; x += 6) {
    g.box(x, 0, -9, x + 2, 3, 9, cedar);
    g.box(x, 1, -9, x + 2, 2, -9, gold);
    g.box(x, 1, 9, x + 2, 2, 9, gold);
  }
  g.box(-11, 2, 5, 11, 14, 6, dark);
  g.box(-9, 3, 6, 9, 13, 6, 0x2b150b);
  g.box(-8, 4, 6, 8, 12, 6, gold, true);
  g.box(-6, 6, 6, 6, 10, 6, 0x3a1c0d);
  g.box(-2, 6, 6, 2, 10, 6, gold, true);

  return g.compile({ voxelSize: vs, roughness: 0.62, emissiveBoost: 1.25 });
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
  const vs = 0.082; // Finer micro-voxel gnarled trunk & airy lacy sakura sprays!
  const bark = 0x4d2a1b;
  const barkDark = 0x381d11;
  const barkLight = 0x633723;
  const pinks = [0xf06b9e, 0xff8ab8, 0xffa8cc, 0xffc6df, 0xffe0ee];

  g.roundBox(-5, 0, -5, 5, 3, 5, barkDark);
  g.box(-7, 0, -2, 7, 2, 2, bark);
  g.box(-2, 0, -7, 2, 2, 7, bark);
  for (let y = 3; y <= 34; y++) {
    const leanX = Math.round(Math.sin(y * 0.1) * 3.0);
    const leanZ = Math.round(Math.cos(y * 0.08) * 2.0);
    const r = y < 11 ? 4 : y < 24 ? 3 : 2;
    g.cylinder(leanX, y, y, leanZ, r, r, y % 5 === 0 ? barkLight : bark);
  }

  const drawBranch = (x0, y0, z0, x1, y1, z1, thick = 2) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    for (let i = 0; i <= steps; i++) {
      const t = i / Math.max(1, steps);
      const bx = Math.round(x0 + (x1 - x0) * t);
      const by = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 3.2);
      const bz = Math.round(z0 + (z1 - z0) * t);
      const r = t < 0.45 ? thick : Math.max(1, thick - 1);
      g.box(bx - r, by - r, bz - r, bx + r, by + r, bz + r, bark);
    }
  };
  drawBranch(1, 25, 0, -19, 38, 7, 2);
  drawBranch(1, 28, 0, 19, 41, -6, 2);
  drawBranch(0, 29, 0, -8, 43, -18, 2);
  drawBranch(0, 27, 1, 13, 37, 17, 2);
  drawBranch(0, 32, 0, 1, 49, 1, 2);

  const sprays = [
    [-19, 40, 7, 13.0, 6.2, 11.5],
    [-11, 44, 12, 10.5, 5.4, 10.0],
    [19, 43, -6, 13.5, 6.5, 12.0],
    [13, 39, 15, 11.5, 5.6, 11.0],
    [-8, 46, -17, 12.5, 6.0, 11.5],
    [1, 51, 1, 14.2, 7.0, 14.0],
    [10, 48, 6, 10.2, 5.2, 10.0],
    [-11, 48, -4, 11.0, 5.4, 10.5],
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
          if (d < 0.56 || (d < 0.96 && h > 0.36)) {
            const heightRatio = (y - (cy - ry)) / Math.max(1, ry * 2);
            const shadeIdx = Math.min(4, Math.max(0, Math.floor(heightRatio * 4.2 + (h - 0.5) * 1.4)));
            g.set(x, y, z, pinks[shadeIdx], shadeIdx === 4 && h > 0.80);
          }
        }
      }
    }
  }

  return g.compile({
    voxelSize: vs,
    roughness: 0.82,
    emissiveBoost: 1.08,
    jitter: 0.022,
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
  const vs = 0.044;
  const dark = 0x472311;
  const cedar = 0x7d4320;
  const redCushion = 0xb82e22;
  const goldTrim = 0xde9e32;
  const paper = 0xffe49e;

  g.box(-23, 0, -7, -20, 10, 7, dark);
  g.box(20, 0, -7, 23, 10, 7, dark);
  g.box(-20, 3, -2, 20, 5, 2, dark);
  g.roundBox(-25, 10, -8, 25, 12, 8, cedar);
  g.roundBox(-21, 13, -7, 21, 15, 7, redCushion);
  g.box(-22, 13, -7, -22, 14, 7, goldTrim);
  g.box(22, 13, -7, 22, 14, 7, goldTrim);

  const lx = 34;
  g.roundBox(lx - 5, 0, -5, lx + 5, 2, 5, dark);
  g.box(lx - 3, 3, -3, lx + 3, 21, 3, cedar);
  g.roundBox(lx - 5, 22, -5, lx + 5, 24, 5, dark);
  g.box(lx - 5, 25, -5, lx + 5, 37, 5, paper, true);
  for (const cx of [lx - 5, lx + 5]) {
    for (const cz of [-5, 5]) g.box(cx, 25, cz, cx, 37, cz, dark);
  }
  g.roundBox(lx - 7, 38, -7, lx + 7, 39, 7, dark);
  g.roundBox(lx - 4, 40, -4, lx + 4, 41, 4, dark);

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
  const vs = 0.052;
  const halfL = Math.round(lengthMeters / vs / 2);
  const red = 0x9c241b;
  const redLight = 0xb52d22;
  const gold = 0xd99b2e;
  const border = 0x4f1810;

  for (let z = -halfL; z <= halfL; z++) {
    for (let x = -22; x <= 22; x++) {
      let col = (Math.abs(x) + Math.abs(z)) % 8 === 0 ? redLight : red;
      if (Math.abs(x) >= 21 || Math.abs(z) >= halfL - 1) col = border;
      else if (Math.abs(x) === 18 || Math.abs(z) === halfL - 4) col = gold;
      g.set(x, 0, z, col);
    }
  }
  return g.compile({ voxelSize: vs, roughness: 0.88, castShadow: false, receiveShadow: true, jitter: 0.014 });
}

/**
 * Tidy Roped-Off Tatami Lounge Placeholder before Player Buys the 4th Luxury Bath Expansion!
 */
export function buildExpansionSitePlaceholder() {
  const g = new VoxelGrid();
  const vs = 0.052;
  const tatami = 0xb8a363;
  const border = 0x4f3a1e;
  const post = 0x6b3a1b;
  const gold = 0xe6ab38;
  g.box(-28, 0, -21, 28, 1, 21, tatami);
  for (let x = -28; x <= 28; x++) {
    g.box(x, 1, -21, x, 1, -20, border);
    g.box(x, 1, 20, x, 1, 21, border);
  }
  for (let z = -21; z <= 21; z++) {
    g.box(-28, 1, z, -27, 1, z, border);
    g.box(27, 1, z, 28, 1, z, border);
  }
  for (const cx of [-26, 26]) {
    for (const cz of [-19, 19]) {
      g.box(cx - 1, 2, cz - 1, cx + 1, 15, cz + 1, post);
      g.box(cx - 1, 16, cz - 1, cx + 1, 17, cz + 1, gold, true);
    }
  }
  g.box(-8, 2, -6, 8, 7, 6, 0x5c3016);
  g.roundBox(-10, 8, -8, 10, 9, 8, 0x99582a);
  return g.compile({ voxelSize: vs, roughness: 0.78, emissiveBoost: 1.3 });
}

/**
 * Indoor Decorative Blooming Sakura Bonsai Pot (unlocked with Deluxe Bathhouse Expansion!).
 */
export function buildIndoorSakuraBonsai() {
  const g = new VoxelGrid();
  const vs = 0.042;
  g.roundBox(-8, 0, -8, 8, 7, 8, 0x3a2e2b);
  g.roundBox(-9, 7, -9, 9, 9, 9, 0x57423a);
  g.box(-6, 9, -6, 6, 9, 6, 0x3b2416);
  g.cylinder(0, 10, 24, 0, 2.2, 2.2, 0x4d2a1b);
  g.box(-8, 20, -1, 0, 24, 1, 0x4d2a1b);
  g.box(0, 23, -1, 9, 27, 1, 0x4d2a1b);
  g.ellipsoid(-8, 29, 1, 7.2, 4.6, 6.2, 0xff94be);
  g.ellipsoid(9, 32, 0, 7.6, 5.0, 6.6, 0xffb3d1);
  g.ellipsoid(0, 35, -1, 8.2, 5.0, 7.0, 0xffd1e6, true);
  return g.compile({ voxelSize: vs, roughness: 0.74, emissiveBoost: 1.15 });
}

/**
 * 3D Voxel Souvenir Trophy Display Shelf (神明纪念品陈列架) behind Reception Counter!
 * Holds 6 individual 3D voxel souvenirs that pop into view as you unlock each yokai's trust!
 */
export function buildSouvenirDisplayShelf() {
  const root = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.044;
  const dark = 0x452210;
  const cedar = 0x733d1e;
  const gold = 0xde9e2f;

  g.box(-22, 0, -6, 22, 3, 6, dark);
  g.box(-22, 3, -6, -19, 46, 6, dark);
  g.box(19, 3, -6, 22, 46, 6, dark);
  g.box(-19, 3, -6, 19, 46, -4, cedar);
  g.box(-19, 17, -4, 19, 19, 6, dark);
  g.box(-19, 32, -4, 19, 34, 6, dark);
  g.roundBox(-24, 46, -8, 24, 48, 8, dark);
  g.box(-7, 49, -3, 7, 51, 3, gold, true);
  root.add(g.compile({ voxelSize: vs, roughness: 0.72, emissiveBoost: 1.2 }));

  const trophies = {};
  const makeTrophy = (id, x, y, drawFn) => {
    const tg = new VoxelGrid();
    drawFn(tg);
    const mesh = tg.compile({ voxelSize: 0.028, roughness: 0.6, emissiveBoost: 1.45 });
    mesh.position.set(x, y, 0.04);
    mesh.visible = false;
    root.add(mesh);
    trophies[id] = mesh;
  };

  makeTrophy('kappa', -0.52, 0.88, (tg) => {
    tg.roundBox(-5, 0, -5, 5, 3, 5, 0x754424);
    tg.cylinder(0, 4, 14, 0, 1.8, 1.8, 0x4bbf39);
    tg.box(-1, 15, -1, 1, 16, 1, 0xffe066, true);
  });
  makeTrophy('tanuki', 0.0, 0.88, (tg) => {
    tg.ellipsoid(0, 4, 0, 3.4, 4.2, 3.4, 0xc79252);
    tg.cylinder(0, 8, 12, 0, 1.6, 1.6, 0x99582a);
    tg.box(-3, 5, 3, 3, 7, 3, 0xd6362b);
  });
  makeTrophy('lantern', 0.52, 0.88, (tg) => {
    tg.roundBox(-3, 0, -3, 3, 2, 3, 0x3b1e0e);
    tg.ellipsoid(0, 7, 0, 3.4, 4.4, 3.4, 0xff4522, true);
    tg.roundBox(-3, 12, -3, 3, 13, 3, 0x3b1e0e);
  });

  makeTrophy('yukionna', -0.52, 1.56, (tg) => {
    tg.ellipsoid(0, 11, 0, 3.2, 2.4, 3.2, 0x9ef4ff, true);
    tg.box(-2, 5, -2, 2, 9, 2, 0x5cc4ff, true);
    tg.box(0, 0, 0, 0, 5, 0, 0xffffff);
  });
  makeTrophy('inari', 0.0, 1.56, (tg) => {
    tg.box(-5, 0, 0, -3, 11, 2, 0xd93025);
    tg.box(3, 0, 0, 5, 11, 2, 0xd93025);
    tg.box(-8, 11, 0, 8, 13, 2, 0xd93025);
    tg.box(-6, 8, 0, 6, 9, 2, 0x2b1710);
  });
  makeTrophy('rivergod', 0.52, 1.56, (tg) => {
    tg.roundBox(-5, 0, -3, 5, 2, 3, 0x452210);
    tg.roundBox(-3, 3, -2, 3, 11, 2, 0xffd23f, true);
    tg.box(-2, 5, 0, 2, 9, 2, 0x3ed9c2, true);
  });

  return { group: root, trophies };
}

/**
 * Compiles 3 authentic Yokai Ghost-Fire (鬼火 / 狐火) voxel templates:
 * 0 = Ghost Cyan (幽蓝鬼火), 1 = Jade Fox-Fire (灵翠狐火), 2 = Mystic Violet (妖紫魂火).
 * Each template provides a sculpted teardrop flame mesh + detached rising wisp-spark tail mesh
 * so dozens of drifting spirit-fires render at 60 FPS with shared geometry!
 */
export function buildGhostFireTemplates() {
  const palettes = [
    { core: 0xebffff, mid: 0x42efff, outer: 0x1688ff, tip: 0x1f49d6, halo: 0x38ecff },
    { core: 0xf0fff6, mid: 0x4dffae, outer: 0x12c976, tip: 0x0e7855, halo: 0x44ffa8 },
    { core: 0xf7ecff, mid: 0xb778ff, outer: 0x733af5, tip: 0x431ba8, halo: 0xa66bff },
  ];

  return palettes.map((pal) => {
    const fg = new VoxelGrid();
    // Plump luminous teardrop base orb (y = 0..7)
    fg.ellipsoid(0, 3.6, 0, 3.8, 3.6, 3.8, pal.outer, true);
    fg.ellipsoid(0, 3.5, 0, 2.9, 2.9, 2.9, pal.mid, true);
    fg.ellipsoid(0, 3.3, 0, 1.9, 2.0, 1.9, pal.core, true);

    // Sculpted S-curved flickering flame tongue tapering upward (y = 6..15)
    for (let y = 6; y <= 15; y++) {
      const t = (y - 6) / 9;
      const rad = Math.max(0.55, (1 - t) * 3.1);
      const cx = Math.sin(t * Math.PI * 1.35) * 1.45;
      const cz = Math.cos(t * Math.PI * 1.1) * 0.75;
      const rInt = Math.ceil(rad);
      for (let dx = -rInt; dx <= rInt; dx++) {
        for (let dz = -rInt; dz <= rInt; dz++) {
          const d = Math.hypot(dx, dz);
          if (d <= rad) {
            const col = t > 0.72 ? pal.tip : d < rad * 0.42 && t < 0.45 ? pal.core : d < rad * 0.78 ? pal.mid : pal.outer;
            fg.set(Math.round(cx + dx), y, Math.round(cz + dz), col, true);
          }
        }
      }
    }

    // Detached rising spirit spark droplets hovering above the flame tip!
    const tg = new VoxelGrid();
    tg.box(1, 17, 0, 2, 18, 1, pal.mid, true);
    tg.set(-1, 19, 1, pal.core, true);
    tg.set(1, 21, -1, pal.outer, true);
    tg.set(-2, 11, 2, pal.mid, true);
    tg.set(3, 8, -2, pal.mid, true);

    return {
      flameMesh: fg.compile({ voxelSize: 0.046, emissiveBoost: 1.95, castShadow: false, receiveShadow: false }),
      tailMesh: tg.compile({ voxelSize: 0.046, emissiveBoost: 1.85, castShadow: false, receiveShadow: false }),
      haloColor: pal.halo,
    };
  });
}

/**
 * Moss-Dusted Japanese Stone Garden Lantern (苔石灯笼 / 雪见灯笼) housing a glowing Ghost-Fire flame!
 */
export function buildStoneGardenLantern(variant = 0) {
  const root = new THREE.Group();
  const g = new VoxelGrid();
  const vs = 0.056;
  const stone = 0x5c5e69;
  const stoneDark = 0x41444f;
  const stoneLight = 0x767885;
  const moss = 0x2c4f3d;
  const flameOuter = variant === 1 ? 0x45ffaa : variant === 2 ? 0xa86eff : 0x3cecff;
  const flameCore = variant === 1 ? 0xeffff6 : variant === 2 ? 0xf6ebff : 0xebffff;

  // Stepped mossy granite pedestal & slender carved shaft
  g.roundBox(-6, 0, -6, 6, 2, 6, stoneDark);
  g.roundBox(-5, 3, -5, 5, 4, 5, stone);
  g.box(-4, 3, 4, -1, 4, 5, moss);
  g.box(2, 1, -6, 5, 2, -4, moss);
  g.cylinder(0, 5, 16, 0, 2.4, 2.4, stone);
  g.roundBox(-5, 17, -5, 5, 18, 5, stoneLight);

  // Open 4-corner stone firebox (火袋) with luminous Ghost-Fire nestled inside!
  for (const sx of [-4, 4]) {
    for (const sz of [-4, 4]) {
      g.box(sx, 19, sz, sx, 26, sz, stoneDark);
    }
  }
  g.ellipsoid(0, 22, 0, 2.4, 2.6, 2.4, flameOuter, true);
  g.ellipsoid(0, 22, 0, 1.3, 1.5, 1.3, flameCore, true);
  g.set(0, 25, 0, flameOuter, true);

  // Broad curved stone umbrella roof (笠) + moss accents + lotus finial (宝珠)
  g.roundBox(-8, 27, -8, 8, 28, 8, stone);
  g.roundBox(-6, 29, -6, 6, 30, 6, stoneLight);
  g.roundBox(-3, 31, -3, 3, 31, 3, stoneDark);
  g.box(-1, 32, -1, 1, 34, 1, stoneLight);
  g.box(-7, 29, 3, -4, 29, 6, moss);
  g.box(3, 29, -7, 6, 29, -4, moss);

  root.add(g.compile({ voxelSize: vs, roughness: 0.88, emissiveBoost: 1.85, castShadow: false, receiveShadow: false }));
  const halo = createColoredGlowHalo(2.3, 0.48, flameOuter);
  halo.position.set(0, 22.5 * vs, 0);
  root.add(halo);
  return root;
}

/**
 * Gnarled Japanese Night Pine Tree (夜松) with cloud-pruned deep evergreen pads!
 */
export function buildNightPineTree() {
  const g = new VoxelGrid();
  const vs = 0.095;
  const bark = 0x3b261b;
  const barkDark = 0x261812;
  const pine1 = 0x1a3b34;
  const pine2 = 0x234f42;
  const pine3 = 0x2f6351;

  // Root flare & curving gnarled trunk
  g.roundBox(-4, 0, -4, 4, 2, 4, barkDark);
  for (let y = 0; y <= 30; y++) {
    const cx = Math.round(Math.sin(y * 0.14) * 2.4);
    const cz = Math.round(Math.cos(y * 0.11) * 1.4);
    const r = y < 8 ? 2.4 : y < 20 ? 1.8 : 1.3;
    g.cylinder(cx, y, y, cz, r, r, y % 4 === 0 ? barkDark : bark);
  }
  // Reaching side boughs
  g.box(-11, 15, -1, 1, 17, 1, bark);
  g.box(0, 21, -2, 12, 23, 0, bark);
  g.box(-8, 25, -7, 0, 27, 1, bark);

  // Cloud-pruned layered pine needle pads
  const pads = [
    [-11, 18, 0, 8.2, 3.0, 6.8],
    [11, 24, -1, 8.6, 3.2, 7.2],
    [-6, 28, -6, 7.5, 2.8, 6.6],
    [2, 32, 2, 9.4, 3.6, 8.4],
    [0, 36, 0, 6.8, 2.8, 6.2],
  ];
  for (const [px, py, pz, rx, ry, rz] of pads) {
    g.ellipsoid(px, py, pz, rx, ry, rz, pine1);
    g.ellipsoid(px, py + 1.2, pz, rx * 0.82, ry * 0.65, rz * 0.82, pine2);
    g.ellipsoid(px - 0.5, py + 1.9, pz + 0.5, rx * 0.52, ry * 0.45, rz * 0.52, pine3);
  }
  return g.compile({ voxelSize: vs, roughness: 0.86, jitter: 0.03, castShadow: false, receiveShadow: false });
}

/**
 * Slender Japanese Night Bamboo Cluster (夜竹林) for South & East moss courtyards!
 */
export function buildBambooCluster() {
  const g = new VoxelGrid();
  const vs = 0.072;
  const stalk = 0x2c5c3e;
  const node = 0x1c3d28;
  const leaf1 = 0x234d36;
  const leaf2 = 0x356e4b;

  const stalks = [
    [-5, -4, 48, 0.05],
    [4, -3, 56, -0.04],
    [-1, 4, 42, 0.06],
    [6, 5, 52, -0.05],
    [-6, 3, 38, 0.03],
  ];
  for (const [bx, bz, h, lean] of stalks) {
    for (let y = 0; y <= h; y++) {
      const sx = Math.round(bx + y * lean);
      const col = y % 7 === 0 ? node : stalk;
      g.box(sx, y, bz, sx + 1, y, bz + 1, col);
      if (y > h * 0.52 && y % 6 === 0) {
        g.box(sx - 4, y + 1, bz - 1, sx + 5, y + 1, bz + 2, leaf1);
        g.box(sx - 2, y + 2, bz - 3, sx + 3, y + 2, bz + 4, leaf2);
      }
    }
    const topX = Math.round(bx + h * lean);
    g.ellipsoid(topX, h + 1, bz, 5.2, 2.2, 4.8, leaf1);
    g.ellipsoid(topX, h + 2, bz, 3.6, 1.6, 3.4, leaf2);
  }
  return g.compile({ voxelSize: vs, roughness: 0.82, castShadow: false, receiveShadow: false });
}

/**
 * Sculpted Moss-Capped River & Garden Boulder (青苔庭石 / 溪石).
 */
export function buildMossyBoulder(variant = 0) {
  const g = new VoxelGrid();
  const vs = 0.082;
  const rock1 = 0x454954;
  const rock2 = 0x575b66;
  const rockDark = 0x31343e;
  const moss1 = 0x264a38;
  const moss2 = 0x35664b;

  if (variant === 0) {
    g.ellipsoid(0, 3, 0, 8.4, 4.8, 6.8, rock1);
    g.ellipsoid(4, 2, 2, 5.4, 3.6, 5.2, rockDark);
    g.ellipsoid(-2, 5.8, -1, 6.4, 2.2, 5.0, moss1);
    g.ellipsoid(-1, 6.6, 0, 4.2, 1.4, 3.4, moss2);
  } else {
    g.ellipsoid(0, 4, 0, 6.2, 6.4, 5.6, rock2);
    g.ellipsoid(-4, 2, 3, 4.6, 3.2, 4.2, rock1);
    g.ellipsoid(0, 8.2, 0, 4.6, 2.2, 4.2, moss1);
    g.ellipsoid(1, 9.2, -1, 2.8, 1.2, 2.6, moss2);
  }
  return g.compile({ voxelSize: vs, roughness: 0.9, jitter: 0.035, castShadow: false, receiveShadow: false });
}

/**
 * Shoreline Marsh Reeds & Cattails (河畔芦苇丛) grounding the stone river embankments.
 */
export function buildRiversideReeds() {
  const g = new VoxelGrid();
  const vs = 0.068;
  const stem = 0x284d37;
  const stemBright = 0x366949;
  const cattail = 0x593422;

  const blades = [
    [-4, -2, 16, true], [-2, 3, 21, false], [0, -3, 24, true],
    [2, 2, 19, false], [4, -1, 22, true], [-3, 1, 14, false], [3, 4, 17, false],
  ];
  for (const [rx, rz, h, hasHead] of blades) {
    for (let y = 0; y <= h; y++) {
      const lean = y > h * 0.6 ? Math.sign(rx || 1) : 0;
      g.set(rx + lean, y, rz, y % 3 === 0 ? stemBright : stem);
    }
    if (hasHead) {
      const tipX = rx + Math.sign(rx || 1);
      g.box(tipX, h - 3, rz, tipX, h, rz, cattail);
    }
  }
  return g.compile({ voxelSize: vs, roughness: 0.85, castShadow: false, receiveShadow: false });
}



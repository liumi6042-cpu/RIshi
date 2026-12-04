import * as THREE from 'three';
import { createGlowHalo } from './cartoonTextures.js';

export const CARTOON_HERB_STYLES = {
  clear: { name: '清水', color: 0x62ced9, emissive: 0x267e8a, emissiveIntensity: 0.45 },
  yuzu: { name: '柚子汤', color: 0xffc83b, emissive: 0xe88a12, emissiveIntensity: 0.62 },
  mugwort: { name: '艾草汤', color: 0x5ec966, emissive: 0x2a8738, emissiveIntensity: 0.52 },
  sakura: { name: '樱花汤', color: 0xffa6cb, emissive: 0xd9568c, emissiveIntensity: 0.56 },
  cold: { name: '清凉冷泉', color: 0x5be3d6, emissive: 0x26999c, emissiveIntensity: 0.58 },
  dirty: { name: '浑浊脏水', color: 0x57482f, emissive: 0x21190d, emissiveIntensity: 0.14 },
};

// --- Helper: Crisp Rounded Speech Bubble Sprite above Yokai ---
export function createCartoonBubble() {
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(1.22, 0.42, 1);
  sprite.userData = { canvas, ctx, tex, lastKey: '' };
  return sprite;
}

export function updateCartoonBubble(sprite, { icon = '♨️', label = '', progress = 1, border = '#ffbe4d', barColor = '#ffbe4d' }) {
  const d = sprite.userData;
  const q = Math.round(Math.max(0, Math.min(1, progress)) * 20);
  const key = `${icon}|${label}|${q}|${border}|${barColor}`;
  if (key === d.lastKey) return;
  d.lastKey = key;

  const { ctx, canvas } = d;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(42, 22, 14, 0.92)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, canvas.width / 2, 40);

  const bx = 26, by = 66, bw = canvas.width - 52, bh = 12;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 6);
  ctx.fill();
  if (progress > 0.02) {
    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(10, bw * Math.max(0, Math.min(1, progress))), bh, 6);
    ctx.fill();
  }
  d.tex.needsUpdate = true;
}

// --- 1. Smooth Ribbed Paper Lantern (Chochin) ---
export function buildCartoonLantern(textures, scale = 1.0, cordLen = 0.65) {
  const group = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const ang = t * Math.PI;
    const r = (0.14 + Math.sin(ang) * 0.24) * scale;
    const y = t * 0.64 * scale;
    pts.push(new THREE.Vector2(r, y));
  }
  const bodyGeo = new THREE.LatheGeometry(pts, 20);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.lanternPaper,
    emissive: 0xffb84d,
    emissiveMap: textures.lanternPaper,
    emissiveIntensity: 1.05,
    roughness: 0.72,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  const capMat = new THREE.MeshStandardMaterial({ color: 0x452212, roughness: 0.65 });
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.18 * scale, 0.06 * scale, 18), capMat);
  topCap.position.y = 0.65 * scale;
  group.add(topCap);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * scale, 0.14 * scale, 0.06 * scale, 18), capMat);
  botCap.position.y = -0.01 * scale;
  group.add(botCap);

  if (cordLen > 0.02) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, cordLen, 8), capMat);
    cord.position.y = 0.68 * scale + cordLen / 2;
    group.add(cord);
  }

  const halo = createGlowHalo(textures, 2.2 * scale, 0.42, 0xffb347);
  halo.position.y = 0.32 * scale;
  group.add(halo);

  return { group, halo };
}

// --- 2. Smooth Round Cedar Hinoki Bath Barrel Tub (Matching preview art!) ---
export function buildCartoonTub({ id, name, x, z, radius = 1.62, isCold = false, initialHerb = 'yuzu', textures }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const h = 0.92;
  const cedarMat = new THREE.MeshStandardMaterial({
    map: textures.cedarBarrel,
    roughness: 0.58,
    metalness: 0.04,
  });
  const rimWoodMat = new THREE.MeshStandardMaterial({ color: 0xdeb078, roughness: 0.52 });
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x6e4425, roughness: 0.48, metalness: 0.25 });

  // Outer tapered circular barrel wall (LatheGeometry with smooth bevel rim!)
  const wallPts = [
    new THREE.Vector2(radius * 0.92, 0),
    new THREE.Vector2(radius, h * 0.96),
    new THREE.Vector2(radius - 0.03, h),
    new THREE.Vector2(radius - 0.14, h),
    new THREE.Vector2(radius - 0.16, h * 0.94),
    new THREE.Vector2(radius - 0.20, 0.14),
    new THREE.Vector2(0, 0.14),
  ];
  const barrel = new THREE.Mesh(new THREE.LatheGeometry(wallPts, 32), cedarMat);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  g.add(barrel);

  // Smooth rounded top rim torus
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.075, 0.078, 12, 36), rimWoodMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = h - 0.02;
  rimTorus.castShadow = true;
  g.add(rimTorus);

  // Two recessed cedar/bronze barrel bands
  for (const [bandY, bandR] of [[0.24, radius * 0.95], [0.64, radius * 0.985]]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(bandR, 0.026, 8, 36), hoopMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = bandY;
    g.add(hoop);
  }

  // Carved wooden water spout & pouring water stream + cozy wax candle on left rim!
  const spoutGroup = new THREE.Group();
  spoutGroup.position.set(-radius + 0.05, 0, -0.35);
  spoutGroup.rotation.y = 0.22;
  const postMat = new THREE.MeshStandardMaterial({ color: 0xc98a4e, roughness: 0.62 });
  const spoutPost = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.18, 0.44), postMat);
  spoutPost.position.set(-0.14, 0.59, 0);
  spoutPost.castShadow = true;
  spoutGroup.add(spoutPost);
  // Wooden trough lip
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.26), rimWoodMat);
  chute.position.set(0.12, 1.0, 0);
  chute.rotation.z = -0.18;
  spoutGroup.add(chute);
  // Animated translucent water stream pouring into the barrel!
  const streamMat = new THREE.MeshStandardMaterial({
    color: isCold ? 0x9cf7f0 : 0xfff5e0,
    emissive: isCold ? 0x3ec2bf : 0xffd280,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
  });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.34, 12), streamMat);
  stream.position.set(0.32, 0.84, 0);
  stream.rotation.z = 0.16;
  spoutGroup.add(stream);
  // Glowing wax candle sitting atop the wooden spout post!
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xfff4de, roughness: 0.65 }));
  candle.position.set(-0.14, 1.30, 0);
  spoutGroup.add(candle);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffdf66 });
  const candleFlame = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 10), flameMat);
  candleFlame.position.set(-0.14, 1.47, 0);
  spoutGroup.add(candleFlame);
  const candleHalo = createGlowHalo(textures, 0.72, 0.55, 0xffaa33);
  candleHalo.position.set(-0.14, 1.48, 0);
  spoutGroup.add(candleHalo);
  g.add(spoutGroup);

  // Smooth circular glowing bath water disc
  const style = CARTOON_HERB_STYLES[isCold ? 'cold' : initialHerb];
  const waterMat = new THREE.MeshStandardMaterial({
    color: style.color,
    emissive: style.emissive,
    emissiveIntensity: style.emissiveIntensity,
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.14, radius - 0.14, 0.08, 32), waterMat);
  waterMesh.position.y = 0.74;
  g.add(waterMesh);

  const waterHalo = createGlowHalo(textures, radius * 2.1, isCold ? 0.2 : 0.3, style.color);
  waterHalo.position.y = 1.1;
  g.add(waterHalo);

  // Cute sculpted floating 3D yuzu fruits (with tiny green leaves!) & lotus petals!
  const floaters = [];
  const yuzuMat = new THREE.MeshStandardMaterial({ color: 0xffc61a, emissive: 0xd98000, emissiveIntensity: 0.28, roughness: 0.35 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4db83c, roughness: 0.55 });
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xffa6c9, emissive: 0xc44b7c, emissiveIntensity: 0.25, roughness: 0.45 });
  const floaterCount = 9;
  for (let i = 0; i < floaterCount; i++) {
    const fg = new THREE.Group();
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), isCold ? petalMat : yuzuMat);
    fruit.scale.set(1.0, isCold ? 0.32 : 0.86, 1.0);
    fg.add(fruit);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), leafMat);
    leaf.scale.set(1.3, 0.32, 0.72);
    leaf.position.set(0.06, isCold ? 0.02 : 0.09, 0);
    leaf.rotation.z = 0.35;
    fg.add(leaf);

    const ang = (i / floaterCount) * Math.PI * 2 + 0.4;
    const dist = radius * (0.34 + (i % 3) * 0.18);
    fg.position.set(Math.cos(ang) * dist, 0.77, Math.sin(ang) * dist);
    fg.userData = { phase: i * 1.15, fruit, leaf };
    g.add(fg);
    floaters.push(fg);
  }

  // Fluffy smooth cloud-like rising cartoon steam puffs
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    emissive: 0xffdfa8,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.28,
    roughness: 1.0,
    depthWrite: false,
  });
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const sg = new THREE.Group();
    sg.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), steamMat));
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), steamMat);
    s2.position.set(0.15, 0.08, 0.06);
    sg.add(s2);
    const ang = (i / 6) * Math.PI * 2;
    sg.position.set(Math.cos(ang) * radius * 0.45, 0.9 + i * 0.3, Math.sin(ang) * radius * 0.45);
    g.add(sg);
    steamPuffs.push({ mesh: sg, baseY: 0.85, maxY: 2.6, speed: 0.32 + (i % 3) * 0.08, phase: i * 1.4 });
  }

  // Cute round wooden bath bucket (oke) & folded fluffy white towel beside foreground rim!
  const oke = new THREE.Group();
  oke.position.set(radius + 0.26, 0, 0.35);
  const okePts = [
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.29, 0.30),
    new THREE.Vector2(0.25, 0.30),
    new THREE.Vector2(0.21, 0.06),
    new THREE.Vector2(0, 0.06),
  ];
  oke.add(new THREE.Mesh(new THREE.LatheGeometry(okePts, 20), cedarMat));
  const towelFold = buildCartoonTowelStack(0.82);
  towelFold.position.set(0, 0.30, 0);
  oke.add(towelFold);
  g.add(oke);

  const hitProxy = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.12, radius + 0.12, 1.3, 18), new THREE.MeshBasicMaterial({ visible: false }));
  hitProxy.position.y = 0.65;
  g.add(hitProxy);

  return {
    id,
    name,
    group: g,
    x,
    z,
    radius,
    isCold,
    herb: isCold ? 'cold' : initialHerb,
    dirty: false,
    scrubProgress: 0,
    occupant: null,
    waterMesh,
    waterMat,
    waterHalo,
    floaters,
    steamPuffs,
    candleFlame,
    stream,
    hitProxy,
    entryPoint: new THREE.Vector3(x + radius + 0.68, 0, z),
    soakPoint: new THREE.Vector3(x, 0.32, z),
  };
}

export function applyCartoonTubVisual(tub) {
  const key = tub.dirty ? 'dirty' : tub.isCold ? 'cold' : tub.herb;
  const st = CARTOON_HERB_STYLES[key] || CARTOON_HERB_STYLES.clear;
  tub.waterMat.color.setHex(st.color);
  tub.waterMat.emissive.setHex(st.emissive);
  tub.waterMat.emissiveIntensity = st.emissiveIntensity;
  tub.waterHalo.material.color.setHex(st.color);
  tub.waterHalo.material.opacity = tub.dirty ? 0.04 : tub.isCold ? 0.18 : 0.3;

  tub.floaters.forEach((fg) => {
    fg.visible = !tub.dirty && (key === 'yuzu' || key === 'sakura' || key === 'mugwort' || key === 'cold');
    const col = key === 'sakura' || key === 'cold' ? 0xffa6c9 : key === 'mugwort' ? 0x4cc452 : 0xffc61a;
    fg.userData.fruit.material.color.setHex(col);
    fg.userData.fruit.scale.y = key === 'yuzu' ? 0.86 : 0.34;
  });
}

// --- 3. Domed Stone-Brick Boiler Furnace (Matching cartoon_01_bathhall_1f.jpg!) ---
export function buildCartoonBoiler(textures) {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.domeBrick, roughness: 0.82 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x7c6a5e, roughness: 0.85 });
  const capWoodMat = new THREE.MeshStandardMaterial({ color: 0xa6612d, roughness: 0.62 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.45, metalness: 0.5 });

  // Rounded stone hearth apron
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.66, 0.16, 28), baseMat);
  apron.position.y = 0.08;
  apron.receiveShadow = true;
  g.add(apron);

  // Beehive rounded stone-brick dome (LatheGeometry!)
  const domePts = [
    new THREE.Vector2(1.36, 0.14),
    new THREE.Vector2(1.32, 0.62),
    new THREE.Vector2(1.18, 1.15),
    new THREE.Vector2(0.92, 1.62),
    new THREE.Vector2(0.68, 1.88),
    new THREE.Vector2(0, 1.94),
  ];
  const dome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 28), stoneMat);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // Warm wooden boiler lid sitting atop the stone dome
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.16, 24), capWoodMat);
  lid.position.y = 1.96;
  g.add(lid);
  const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.16), capWoodMat);
  lidHandle.position.y = 2.08;
  g.add(lidHandle);

  // Smooth dark iron chimney pipe climbing cleanly up from the boiler dome apex!
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 2.25, 18), ironMat);
  chimney.position.set(0.16, 2.82, -0.14);
  g.add(chimney);

  // Arched glowing brick hearth mouth facing -X into the bath hall!
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.14, 12, 22, Math.PI), baseMat);
  archFrame.position.set(-1.14, 0.42, 0);
  archFrame.rotation.y = Math.PI / 2;
  g.add(archFrame);

  const fireBackMat = new THREE.MeshBasicMaterial({ color: 0xff6b14 });
  const fireBack = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), fireBackMat);
  fireBack.scale.set(0.42, 1.0, 1.0);
  fireBack.position.set(-1.05, 0.56, 0);
  g.add(fireBack);

  // Crossed burning firewood logs
  const logMat = new THREE.MeshStandardMaterial({ color: 0x522512, roughness: 0.9 });
  for (const rz of [-0.32, 0.34]) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.56, 10), logMat);
    log.rotation.x = Math.PI / 2;
    log.rotation.y = rz;
    log.position.set(-1.12, 0.26, 0);
    g.add(log);
  }

  // Layered animated teardrop cartoon flames!
  const flames = [];
  const flameSpecs = [
    { r: 0.22, h: 0.56, col: 0xff4c12, x: -1.16, y: 0.54, z: 0 },
    { r: 0.16, h: 0.44, col: 0xff941a, x: -1.20, y: 0.50, z: -0.11 },
    { r: 0.15, h: 0.40, col: 0xff941a, x: -1.20, y: 0.48, z: 0.12 },
    { r: 0.11, h: 0.32, col: 0xffe066, x: -1.24, y: 0.46, z: 0 },
  ];
  for (let i = 0; i < flameSpecs.length; i++) {
    const sp = flameSpecs[i];
    const fm = new THREE.Mesh(new THREE.ConeGeometry(sp.r, sp.h, 12), new THREE.MeshBasicMaterial({ color: sp.col }));
    fm.position.set(sp.x, sp.y, sp.z);
    g.add(fm);
    flames.push({ mesh: fm, baseY: sp.y, phase: i * 1.6 });
  }

  const fireHalo = createGlowHalo(textures, 2.8, 0.52, 0xff7722);
  fireHalo.position.set(-1.42, 0.72, 0);
  g.add(fireHalo);

  // Round woven charcoal basket next to the furnace
  const basket = new THREE.Group();
  basket.position.set(-1.35, 0, -1.02);
  const bPts = [new THREE.Vector2(0.28, 0), new THREE.Vector2(0.38, 0.42), new THREE.Vector2(0.34, 0.42), new THREE.Vector2(0.25, 0.06)];
  basket.add(new THREE.Mesh(new THREE.LatheGeometry(bPts, 18), new THREE.MeshStandardMaterial({ color: 0x7d4c24, roughness: 0.85 })));
  const coalDark = new THREE.MeshStandardMaterial({ color: 0x262124, roughness: 0.88 });
  const coalHot = new THREE.MeshBasicMaterial({ color: 0xff7a1c });
  for (let i = 0; i < 8; i++) {
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.10, 0), i < 2 ? coalHot : coalDark);
    const a = (i / 8) * Math.PI * 2;
    chunk.position.set(Math.cos(a) * 0.16, 0.42 + (i % 2) * 0.06, Math.sin(a) * 0.16);
    basket.add(chunk);
  }
  g.add(basket);

  const hitProxy = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 14), new THREE.MeshBasicMaterial({ visible: false }));
  hitProxy.position.y = 1.1;
  g.add(hitProxy);

  return { group: g, flames, fireHalo, hitProxy };
}

// --- 4. Smooth Stylized Counter Props (Ema Plaques, Milk, Dango, Matcha, Towels, Maneki-Neko) ---
export function buildCartoonPlaque(textures, kind = 'yuzu', scale = 1.0) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, -0.14);
  shape.lineTo(0.18, -0.14);
  shape.lineTo(0.18, 0.09);
  shape.lineTo(0, 0.18);
  shape.lineTo(-0.18, 0.09);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 });
  extrude.center();
  const woodEdgeMat = new THREE.MeshStandardMaterial({ color: 0xb0733d, roughness: 0.65 });
  const plaqueBase = new THREE.Mesh(extrude, woodEdgeMat);
  g.add(plaqueBase);

  // Crisp hand-illustrated front & back wood face
  const faceMat = new THREE.MeshStandardMaterial({ map: textures.plaques[kind] || textures.plaques.yuzu, roughness: 0.55 });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.25), faceMat);
  frontFace.position.set(0, -0.015, 0.029);
  g.add(frontFace);
  const backFace = frontFace.clone();
  backFace.position.z = -0.029;
  backFace.rotation.y = Math.PI;
  g.add(backFace);

  // Braided rope loop at top
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 16), new THREE.MeshStandardMaterial({ color: 0xd49d62, roughness: 0.85 }));
  cord.position.y = 0.19;
  g.add(cord);

  g.scale.setScalar(scale);
  return g;
}

export function buildCartoonMilkBottle(scale = 1.0) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.088, 0),
    new THREE.Vector2(0.092, 0.18),
    new THREE.Vector2(0.055, 0.25),
    new THREE.Vector2(0.052, 0.31),
    new THREE.Vector2(0.062, 0.33),
    new THREE.Vector2(0.048, 0.33),
  ];
  const milkMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.18, metalness: 0.08 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 18), milkMat));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.062, 0.045, 16), new THREE.MeshStandardMaterial({ color: 0xe63c3c, roughness: 0.35 }));
  cap.position.y = 0.34;
  g.add(cap);
  g.scale.setScalar(scale);
  return g;
}

export function buildCartoonDango(scale = 1.0) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 8), new THREE.MeshStandardMaterial({ color: 0xd19b58, roughness: 0.72 }));
  stick.position.y = 0.22;
  g.add(stick);
  const cols = [0x82cc50, 0xfff8e8, 0xff9ec4];
  for (let i = 0; i < 3; i++) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.42 }));
    ball.position.y = 0.14 + i * 0.115;
    g.add(ball);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildCartoonMatchaBowl(scale = 1.0) {
  const g = new THREE.Group();
  const bowlPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.18, 0.09),
    new THREE.Vector2(0.19, 0.18),
    new THREE.Vector2(0.165, 0.18),
    new THREE.Vector2(0.15, 0.08),
    new THREE.Vector2(0, 0.05),
  ];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 20), new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 0.35 })));
  const tea = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162, 0.15, 0.03, 20),
    new THREE.MeshStandardMaterial({ color: 0x76bf3b, emissive: 0x3b6e16, emissiveIntensity: 0.35, roughness: 0.45 })
  );
  tea.position.y = 0.14;
  g.add(tea);
  g.scale.setScalar(scale);
  return g;
}

export function buildCartoonTowelStack(scale = 1.0) {
  const g = new THREE.Group();
  const mat1 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const mat2 = new THREE.MeshStandardMaterial({ color: 0xf2ece1, roughness: 0.9 });
  for (let i = 0; i < 2; i++) {
    const layer = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 6, 12), i === 0 ? mat2 : mat1);
    layer.rotation.z = Math.PI / 2;
    layer.scale.set(0.85, 1.0, 1.85);
    layer.position.y = 0.055 + i * 0.095;
    g.add(layer);
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildCartoonManekiNeko() {
  const g = new THREE.Group();
  const ceramicWhite = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.24, metalness: 0.05 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc633, roughness: 0.28, metalness: 0.55 });
  const darkEye = new THREE.MeshStandardMaterial({ color: 0x241712, roughness: 0.2 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff9eb8, roughness: 0.5 });

  // Plump seated body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), ceramicWhite);
  body.scale.set(0.95, 1.15, 0.9);
  body.position.y = 0.22;
  g.add(body);

  // Cute round head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), ceramicWhite);
  head.scale.set(1.06, 0.95, 0.95);
  head.position.y = 0.50;
  g.add(head);

  // Pointed cat ears with pink insides
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 12), ceramicWhite);
    ear.position.set(sx * 0.115, 0.66, 0);
    ear.rotation.z = -sx * 0.25;
    g.add(ear);
    const inEar = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.08, 10), pinkMat);
    inEar.position.set(sx * 0.115, 0.65, 0.025);
    inEar.rotation.z = -sx * 0.25;
    g.add(inEar);
    // Shiny eyes + rosy blush
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), darkEye);
    eye.position.set(sx * 0.068, 0.52, 0.16);
    g.add(eye);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), pinkMat);
    blush.scale.set(1.3, 0.7, 0.4);
    blush.position.set(sx * 0.105, 0.47, 0.155);
    g.add(blush);
  }
  // Cute nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), redMat);
  nose.position.set(0, 0.485, 0.175);
  g.add(nose);

  // Red collar + golden bell + oval gold koban coin
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.028, 10, 20), redMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.36;
  g.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), goldMat);
  bell.position.set(0, 0.33, 0.175);
  g.add(bell);
  const koban = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.024, 16), goldMat);
  koban.rotation.x = Math.PI / 2;
  koban.scale.set(0.75, 1, 1.25);
  koban.position.set(-0.07, 0.17, 0.19);
  g.add(koban);

  // Animated waving right paw!
  const pawPivot = new THREE.Group();
  pawPivot.position.set(0.17, 0.36, 0.04);
  const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 8, 12), ceramicWhite);
  paw.position.y = 0.09;
  pawPivot.add(paw);
  g.add(pawPivot);

  return { group: g, pawPivot };
}

// --- 5. Adorable Smooth Sculpted 3D Cartoon Yokai Cast! ---
export function buildCartoonYokai(kind, textures) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const extras = { headTowel: null, tails: null, eyesOpen: [], eyesHappy: [] };
  const darkEyeMat = new THREE.MeshStandardMaterial({ color: 0x1e130e, roughness: 0.12, metalness: 0.1 });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xff8fa8, roughness: 0.65 });

  const addKawaiiEyes = (parent, y, z, spacing = 0.13, size = 0.044) => {
    for (const sx of [-1, 1]) {
      const openGroup = new THREE.Group();
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 10), darkEyeMat);
      openGroup.add(pupil);
      const spec = new THREE.Mesh(new THREE.SphereGeometry(size * 0.36, 8, 8), sparkleMat);
      spec.position.set(sx * size * 0.22, size * 0.28, size * 0.78);
      openGroup.add(spec);
      openGroup.position.set(sx * spacing, y, z);
      parent.add(openGroup);
      extras.eyesOpen.push(openGroup);

      // Happy smiling ^ ^ arc eyes shown when soaking contentedly!
      const happyArc = new THREE.Mesh(new THREE.TorusGeometry(size * 1.15, size * 0.24, 8, 12, Math.PI), darkEyeMat);
      happyArc.position.set(sx * spacing, y - 0.01, z + 0.01);
      happyArc.visible = false;
      parent.add(happyArc);
      extras.eyesHappy.push(happyArc);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(size * 1.05, 10, 8), blushMat);
      blush.scale.set(1.25, 0.62, 0.35);
      blush.position.set(sx * (spacing + 0.075), y - 0.075, z - 0.01);
      parent.add(blush);
    }
  };

  if (kind === 'kappa') {
    const green = new THREE.MeshStandardMaterial({ color: 0x69c74c, roughness: 0.48 });
    const belly = new THREE.MeshStandardMaterial({ color: 0xe6f2b3, roughness: 0.55 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.4 });
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x3b7a36, roughness: 0.52 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x2f7d2b, roughness: 0.6 });

    // Plump pear-shaped body
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), green);
    torso.scale.set(1.0, 1.15, 0.94);
    torso.position.y = 0.56;
    torso.castShadow = true;
    body.add(torso);
    const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), belly);
    tummy.scale.set(0.95, 1.05, 0.55);
    tummy.position.set(0, 0.53, 0.22);
    body.add(tummy);
    // Cute turtle shell on back
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), shellMat);
    shell.scale.set(0.95, 1.12, 0.52);
    shell.position.set(0, 0.58, -0.24);
    body.add(shell);

    // Big adorable round head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), green);
    head.scale.set(1.08, 0.96, 1.0);
    head.position.y = 1.12;
    head.castShadow = true;
    body.add(head);

    // Cheerful rounded yellow duckbill beak
    const beakTop = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), beakMat);
    beakTop.scale.set(1.2, 0.52, 1.05);
    beakTop.position.set(0, 1.06, 0.34);
    body.add(beakTop);
    const beakBot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.45 }));
    beakBot.scale.set(1.0, 0.42, 0.85);
    beakBot.position.set(0, 1.01, 0.31);
    body.add(beakBot);

    addKawaiiEyes(body, 1.18, 0.31, 0.135, 0.044);

    // Leafy green kappa hair fringe + pale water dish on crown!
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.06, 18), new THREE.MeshStandardMaterial({ color: 0xb7ebdc, roughness: 0.3 }));
    dish.position.y = 1.44;
    body.add(dish);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.19, 8), hairMat);
      leaf.position.set(Math.cos(a) * 0.24, 1.38, Math.sin(a) * 0.24);
      leaf.rotation.z = -Math.cos(a) * 0.95;
      leaf.rotation.x = Math.sin(a) * 0.95;
      body.add(leaf);
    }

    // Stubby cute arms & webbed feet
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 8, 10), green);
      arm.position.set(sx * 0.38, 0.66, 0.08);
      arm.rotation.z = sx * 0.45;
      body.add(arm);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), beakMat);
      foot.scale.set(1.0, 0.55, 1.35);
      foot.position.set(sx * 0.17, 0.07, 0.05);
      body.add(foot);
    }

    // Folded fluffy white bath towel perched on head when soaking!
    const towel = buildCartoonTowelStack(0.95);
    towel.position.set(0, 1.45, 0);
    towel.visible = false;
    body.add(towel);
    extras.headTowel = towel;
  } else if (kind === 'tanuki') {
    const fur = new THREE.MeshStandardMaterial({ color: 0xb56b38, roughness: 0.65 });
    const darkFur = new THREE.MeshStandardMaterial({ color: 0x522912, roughness: 0.7 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf7e3c3, roughness: 0.6 });
    const yukata = new THREE.MeshStandardMaterial({ map: textures.yukataWave, roughness: 0.72 });

    // Chubby body wearing cozy blue seigaiha yukata!
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), yukata);
    torso.scale.set(1.05, 1.15, 0.96);
    torso.position.y = 0.58;
    torso.castShadow = true;
    body.add(torso);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.30, 16, 14), cream);
    belly.scale.set(0.92, 0.95, 0.52);
    belly.position.set(0, 0.54, 0.29);
    body.add(belly);

    // Big adorable chubby Tanuki head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), fur);
    head.scale.set(1.12, 0.96, 0.98);
    head.position.y = 1.16;
    head.castShadow = true;
    body.add(head);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), cream);
    snout.scale.set(1.15, 0.78, 0.85);
    snout.position.set(0, 1.08, 0.31);
    body.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), darkFur);
    nose.position.set(0, 1.12, 0.42);
    body.add(nose);

    // Signature dark brown Tanuki eye masks + expressive eyes + round ears!
    for (const sx of [-1, 1]) {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), darkFur);
      mask.scale.set(1.15, 0.92, 0.35);
      mask.position.set(sx * 0.145, 1.20, 0.31);
      body.add(mask);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), fur);
      ear.scale.set(1.0, 1.0, 0.65);
      ear.position.set(sx * 0.28, 1.44, 0.02);
      body.add(ear);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 8, 10), yukata);
      arm.position.set(sx * 0.44, 0.68, 0.12);
      arm.rotation.z = sx * 0.5;
      body.add(arm);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), darkFur);
      paw.position.set(sx * 0.20, 0.09, 0.05);
      body.add(paw);
    }
    addKawaiiEyes(body, 1.20, 0.36, 0.145, 0.042);

    // Magic green leaf perched cheekily on top of Tanuki's head!
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshStandardMaterial({ color: 0x52bd42, roughness: 0.5 }));
    leaf.scale.set(1.4, 0.25, 0.85);
    leaf.position.set(0.05, 1.52, 0.06);
    leaf.rotation.z = -0.22;
    body.add(leaf);

    // Big fluffy striped Tanuki tail!
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.38, -0.34);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.38, 10, 14), fur);
    tail.rotation.x = -0.75;
    tail.position.set(0, 0.12, -0.22);
    tailGroup.add(tail);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.036, 8, 16), darkFur);
    stripe.rotation.x = Math.PI / 2 - 0.75;
    stripe.position.set(0, 0.12, -0.22);
    tailGroup.add(stripe);
    body.add(tailGroup);
    extras.tails = tailGroup;
  } else if (kind === 'inari') {
    // Graceful Snow-White Nine-Tailed Inari Fox Spirit!
    const snow = new THREE.MeshStandardMaterial({ color: 0xfffcf5, emissive: 0xffe4a8, emissiveIntensity: 0.22, roughness: 0.38 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffcf45, emissive: 0xffa61a, emissiveIntensity: 0.45, roughness: 0.3 });
    const red = new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.45 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.46, 12, 16), snow);
    torso.position.y = 0.66;
    torso.castShadow = true;
    body.add(torso);
    const bib = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.38, 18), red);
    bib.position.y = 0.82;
    body.add(bib);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), gold);
    bell.position.set(0, 0.84, 0.28);
    body.add(bell);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), snow);
    head.scale.set(1.06, 0.94, 1.05);
    head.position.y = 1.24;
    head.castShadow = true;
    body.add(head);
    const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 14), snow);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 1.18, 0.34);
    body.add(muzzle);

    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 14), snow);
      ear.position.set(sx * 0.17, 1.58, -0.02);
      ear.rotation.z = -sx * 0.24;
      body.add(ear);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 10), gold);
      tip.position.set(sx * 0.21, 1.72, -0.02);
      tip.rotation.z = -sx * 0.24;
      body.add(tip);
    }
    addKawaiiEyes(body, 1.26, 0.29, 0.125, 0.04);

    // 9 Majestic Fanning Luminous White-and-Gold Tails!
    const tailsGroup = new THREE.Group();
    tailsGroup.position.set(0, 0.62, -0.26);
    for (let i = 0; i < 9; i++) {
      const frac = (i - 4) / 4; // -1 .. +1
      const tg = new THREE.Group();
      tg.rotation.z = frac * 1.15;
      tg.rotation.x = -0.32 - Math.abs(frac) * 0.16;
      const tMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.68, 8, 12), snow);
      tMesh.position.y = 0.42;
      tg.add(tMesh);
      const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.24, 10), gold);
      tTip.position.y = 0.85;
      tg.add(tTip);
      tailsGroup.add(tg);
    }
    body.add(tailsGroup);
    extras.tails = tailsGroup;

    const aura = createGlowHalo(textures, 2.3, 0.32, 0xffe485);
    aura.position.y = 1.05;
    body.add(aura);
  } else {
    // Adorable Floating Orange Paper-Lantern Yokai!
    const lanMat = new THREE.MeshStandardMaterial({
      map: textures.lanternPaper,
      color: 0xffa64d,
      emissive: 0xff8224,
      emissiveIntensity: 0.95,
      roughness: 0.55,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), lanMat);
    orb.scale.set(1.06, 0.94, 1.0);
    orb.position.y = 1.06;
    orb.castShadow = true;
    body.add(orb);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x452212, roughness: 0.6 });
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.07, 16), capMat);
    topCap.position.y = 1.39;
    body.add(topCap);
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.07, 16), capMat);
    botCap.position.y = 0.72;
    body.add(botCap);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 16, Math.PI), capMat);
    handle.position.y = 1.43;
    body.add(handle);
    addKawaiiEyes(body, 1.08, 0.34, 0.135, 0.044);
    const halo = createGlowHalo(textures, 1.85, 0.45, 0xff9d3b);
    halo.position.y = 1.06;
    body.add(halo);
  }

  const bubble = createCartoonBubble();
  bubble.position.set(0, 2.05, 0);
  root.add(bubble);

  const hitProxy = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.75, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hitProxy.position.y = 0.88;
  root.add(hitProxy);

  const setHappyEyes = (happy) => {
    for (const e of extras.eyesOpen) e.visible = !happy;
    for (const e of extras.eyesHappy) e.visible = happy;
  };

  return { root, body, bubble, hitProxy, extras, setHappyEyes };
}

// --- 6. Outside Arched Crimson Bridge & Fluffy Multi-Sphere Sakura Trees ---
export function buildCartoonBridgeAndSakura(textures) {
  const g = new THREE.Group();
  const vermMat = new THREE.MeshStandardMaterial({ color: 0xc22a1e, roughness: 0.48 });
  const deckMat = new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2bc44, roughness: 0.32, metalness: 0.45 });

  // Arched wooden bridge planks (z = -9.6 -> -21.0)
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const t = (i + 0.5) / segments;
    const z = -9.6 - t * 11.4;
    const y = Math.sin(t * Math.PI) * 0.78;
    const slope = Math.cos(t * Math.PI) * 0.19;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.78), deckMat);
    plank.position.set(0, y - 0.08, z);
    plank.rotation.x = slope;
    g.add(plank);
    // Curved side beams & vertical balusters
    for (const sx of [-1.85, 1.85]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.92, 10), vermMat);
      post.position.set(sx, y + 0.42, z);
      g.add(post);
      if (i % 4 === 0 || i === segments - 1) {
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), goldMat);
        finial.position.set(sx, y + 0.92, z);
        g.add(finial);
      }
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.82, 10), vermMat);
      rail.rotation.x = Math.PI / 2 + slope;
      rail.position.set(sx, y + 0.84, z);
      g.add(rail);
    }
  }

  // Fluffy Multi-Sphere Stylized Pink Sakura Trees framing the bridge!
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523120, roughness: 0.82 });
  const pink1 = new THREE.MeshStandardMaterial({ color: 0xffa8cc, emissive: 0x802a52, emissiveIntensity: 0.25, roughness: 0.65 });
  const pink2 = new THREE.MeshStandardMaterial({ color: 0xffc7e0, emissive: 0x993d66, emissiveIntensity: 0.22, roughness: 0.65 });
  const pink3 = new THREE.MeshStandardMaterial({ color: 0xee85b5, emissive: 0x6e2042, emissiveIntensity: 0.25, roughness: 0.65 });

  const makeSakuraTree = (tx, tz, sc = 1.0) => {
    const tg = new THREE.Group();
    tg.position.set(tx, -0.6, tz);
    tg.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 3.2, 12), trunkMat);
    trunk.position.y = 1.6;
    tg.add(trunk);
    const puffs = [
      [0, 3.7, 0, 1.55, pink1],
      [-1.1, 3.3, 0.4, 1.18, pink2],
      [1.15, 3.4, -0.3, 1.24, pink3],
      [0.3, 4.35, 0.35, 1.15, pink2],
      [-0.5, 3.9, -0.8, 1.08, pink1],
    ];
    for (const [px, py, pz, r, m] of puffs) {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), m);
      sph.scale.set(1.12, 0.82, 1.08);
      sph.position.set(px, py, pz);
      tg.add(sph);
    }
    g.add(tg);
  };
  makeSakuraTree(-5.8, -13.2, 1.15);
  makeSakuraTree(5.8, -13.5, 1.1);
  makeSakuraTree(-6.5, -20.5, 1.25);
  makeSakuraTree(6.8, -20.0, 1.2);

  // Shimmering twilight indigo river
  const river = new THREE.Mesh(
    new THREE.BoxGeometry(56, 0.2, 26),
    new THREE.MeshStandardMaterial({ color: 0x1a264d, emissive: 0x161938, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.22 })
  );
  river.position.set(0, -1.05, -20);
  g.add(river);

  // Distant glowing 3-tier Japanese wooden pagoda silhouette
  const pag = new THREE.Group();
  pag.position.set(-10.5, -0.8, -24.5);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x352c4a, roughness: 0.72 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd170 });
  for (let tier = 0; tier < 3; tier++) {
    const w = 3.2 - tier * 0.65;
    const by = tier * 2.2;
    const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 1.4, w * 0.65), winMat);
    core.position.y = by + 0.9;
    pag.add(core);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.95, 0.85, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = by + 1.95;
    pag.add(roof);
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.8, 8), goldMat);
  spire.position.y = 7.4;
  pag.add(spire);
  g.add(pag);

  return g;
}

// --- 7. Smooth Stylized First-Person Yukata Hand (Matching cartoon_01_bathhall_1f.jpg!) ---
export function createCartoonHand(camera, textures) {
  const root = new THREE.Group();
  root.position.set(0.42, -0.34, -0.56);
  root.rotation.set(0.12, -0.25, 0.05);
  camera.add(root);

  const handGroup = new THREE.Group();
  root.add(handGroup);

  const sleeveMat = new THREE.MeshStandardMaterial({ map: textures.yukataWave, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcca3, roughness: 0.52 });

  // Flowing flared Japanese yukata sleeve!
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.145, 0.42, 16), sleeveMat);
  sleeve.rotation.x = Math.PI / 2;
  sleeve.position.set(0.02, -0.02, 0.24);
  handGroup.add(sleeve);

  // Smooth rounded palm & thumb
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), skinMat);
  palm.scale.set(0.95, 0.78, 1.2);
  palm.position.set(0, -0.01, -0.02);
  handGroup.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.062, 6, 10), skinMat);
  thumb.rotation.set(0.35, -0.25, -0.65);
  thumb.position.set(0.055, 0.015, -0.09);
  handGroup.add(thumb);

  const propHolder = new THREE.Group();
  propHolder.position.set(-0.11, 0.06, -0.23);
  handGroup.add(propHolder);

  const props = {
    yuzu: buildCartoonPlaque(textures, 'yuzu', 0.86),
    mugwort: buildCartoonPlaque(textures, 'mugwort', 0.86),
    sakura: buildCartoonPlaque(textures, 'sakura', 0.86),
    milk: buildCartoonMilkBottle(0.88),
    dango: buildCartoonDango(0.88),
    matcha: buildCartoonMatchaBowl(0.86),
    towel: buildCartoonTowelStack(0.86),
  };

  // Rounded wooden scrub brush
  const brush = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.22, 6, 10), new THREE.MeshStandardMaterial({ color: 0x9c5a2b, roughness: 0.65 }));
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.08;
  brush.add(handle);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.055, 14), new THREE.MeshStandardMaterial({ color: 0xf2e3c2, roughness: 0.9 }));
  head.position.set(0, -0.01, -0.10);
  brush.add(head);
  props.brush = brush;

  for (const [k, obj] of Object.entries(props)) {
    obj.visible = false;
    if (k === 'yuzu' || k === 'mugwort' || k === 'sakura') obj.rotation.y = 0.28;
    propHolder.add(obj);
  }

  let currentItem = null;
  let tempBrushTimer = 0;
  let swingTimer = 0;
  let bobPhase = 0;

  const refresh = () => {
    const active = tempBrushTimer > 0 ? 'brush' : currentItem;
    for (const [k, obj] of Object.entries(props)) obj.visible = k === active;
  };

  return {
    setItem(id) {
      currentItem = id;
      refresh();
    },
    triggerSwing(useBrush = false) {
      swingTimer = 0.28;
      if (useBrush) {
        tempBrushTimer = 0.45;
        refresh();
      }
    },
    update(dt, moveNorm, sprinting) {
      if (tempBrushTimer > 0) {
        tempBrushTimer -= dt;
        if (tempBrushTimer <= 0) refresh();
      }
      bobPhase += dt * (moveNorm > 0.05 ? (sprinting ? 13 : 8.5) : 1.7);
      const bobX = Math.cos(bobPhase) * (moveNorm > 0.05 ? 0.022 : 0.004);
      const bobY = Math.abs(Math.sin(bobPhase)) * (moveNorm > 0.05 ? 0.022 : 0.005);
      let sx = 0, sz = 0, rx = 0, ry = 0;
      if (swingTimer > 0) {
        swingTimer = Math.max(0, swingTimer - dt);
        const t = Math.sin((swingTimer / 0.28) * Math.PI);
        if (tempBrushTimer > 0) {
          sx = Math.sin(swingTimer * 42) * 0.09;
          sz = -t * 0.14;
          rx = -0.35 * t;
        } else {
          sz = -t * 0.18;
          rx = -0.45 * t;
          ry = 0.22 * t;
        }
      }
      handGroup.position.set(bobX + sx, -bobY, sz);
      handGroup.rotation.set(rx, ry, 0);
    },
  };
}

import * as THREE from 'three';

const materialCache = new Map();
const textureCache = new Map();
let contactShadowMatCache = null;
const contactShadowGeo = new THREE.PlaneGeometry(1, 1);
contactShadowGeo.rotateX(-Math.PI / 2);

/**
 * Lightweight soft ground contact shadow placed cleanly beneath tubs, counters,
 * tables, and yokai characters so every micro-voxel object sits firmly grounded!
 */
export function createContactShadow(w = 1.4, d = 1.4, opacity = 0.42) {
  if (!contactShadowMatCache) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(18, 7, 2, 0.82)');
    g.addColorStop(0.55, 'rgba(22, 9, 3, 0.45)');
    g.addColorStop(1.0, 'rgba(22, 9, 3, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    contactShadowMatCache = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    });
  }
  const mat = opacity === 0.42 ? contactShadowMatCache.clone() : contactShadowMatCache.clone();
  mat.opacity = opacity;
  const m = new THREE.Mesh(contactShadowGeo, mat);
  m.scale.set(w, 1, d);
  m.position.y = 0.012;
  return m;
}

export function createPixelTexture(key, width, height, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  if (textureCache.has(key)) return textureCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getVoxelMaterial(color, opts = {}) {
  const rough = opts.roughness ?? 0.72;
  const metal = opts.metalness ?? 0.05;
  const useLambert = metal <= 0.12 && rough >= 0.55;
  const key = `${useLambert ? 'L' : 'S'}_${color}_${rough}_${metal}_${opts.emissive ?? 0}_${opts.emissiveIntensity ?? 0}_${opts.transparent ? 1 : 0}_${opts.opacity ?? 1}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = useLambert
    ? new THREE.MeshLambertMaterial({
        color,
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
      })
    : new THREE.MeshStandardMaterial({
        color,
        roughness: rough,
        metalness: metal,
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
      });
  materialCache.set(key, mat);
  return mat;
}

export function createBox(w, h, d, materialOrColor, x = 0, y = 0, z = 0, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat =
    typeof materialOrColor === 'number' || typeof materialOrColor === 'string'
      ? getVoxelMaterial(materialOrColor, opts)
      : materialOrColor;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow ?? false;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

export function buildSharedTextures() {
  // Fine-grain warm hinoki timber floor planks (192x192 crisp micro-pixel wood planks matching micro-voxel scale!)
  const woodFloorMap = createPixelTexture('woodFloorMap', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#7e431e';
    ctx.fillRect(0, 0, w, h);
    const plankColors = ['#8c4b22', '#763d1a', '#965226', '#6f3817', '#864720', '#7b401c'];
    const rows = 6;
    const rh = h / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * rh;
      ctx.fillStyle = plankColors[row % plankColors.length];
      ctx.fillRect(0, y, w, rh - 2);
      // Subtle top bevel warm highlight along each plank
      ctx.fillStyle = 'rgba(255, 200, 130, 0.11)';
      ctx.fillRect(0, y, w, 2);
      // Fine micro-voxel wood grain flecks & knots
      for (let gx = 0; gx < w; gx += 6) {
        const h1 = (gx * 7 + row * 19) % 13;
        ctx.fillStyle = h1 < 5 ? 'rgba(255,190,118,0.08)' : 'rgba(35,14,4,0.13)';
        ctx.fillRect(gx, y + 4 + ((gx + row * 5) % (rh - 10)), 8, 2);
      }
      // Crisp dark timber plank seam + staggered vertical end joint
      ctx.fillStyle = '#3a1908';
      ctx.fillRect(0, y + rh - 2, w, 2);
      const jointX = ((row * 53 + 28) % (w - 24)) + 12;
      ctx.fillRect(jointX, y, 2, rh - 2);
      ctx.fillStyle = 'rgba(255, 195, 130, 0.10)';
      ctx.fillRect(jointX + 2, y + 1, 2, rh - 4);
    }
  }, 8, 9, true);

  const woodFloorRoughness = createPixelTexture('woodFloorRough', 192, 192, (ctx, w, h) => {
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const rh = h / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * rh;
      ctx.fillStyle = row % 2 === 0 ? '#a6a6a6' : '#bebebe';
      ctx.fillRect(0, y, w, rh - 2);
      ctx.fillStyle = '#747474';
      ctx.fillRect((row * 43 + 12) % 130, y + 10, 42, 6);
      ctx.fillStyle = '#e5e5e5';
      ctx.fillRect(0, y + rh - 2, w, 2);
    }
  }, 8, 9, false);

  // Vermilion lacquered pillar texture
  const vermilionMap = createPixelTexture('vermilionMap', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#c4321c';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? '#d83e22' : '#ad2916';
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.fillStyle = 'rgba(255,190,120,0.08)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 2);
    }
  }, 1, 2, true);

  // Dark warm timber rafters
  const darkTimberMap = createPixelTexture('darkTimberMap', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#5e341c';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? '#6e3d21' : '#4f2a15';
      ctx.fillRect(0, y, w, 2);
    }
  }, 2, 1, true);

  // Shoji glowing warm lattice window
  const shojiMap = createPixelTexture('shojiMap', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#ffd996';
    ctx.fillRect(0, 0, w, h);
    // Warm glow gradient inside panes
    ctx.fillStyle = '#ffebb8';
    ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#4a2612';
    for (let i = 0; i <= 32; i += 8) {
      ctx.fillRect(i, 0, 2, h);
      ctx.fillRect(0, i, w, 2);
    }
    ctx.fillRect(w - 2, 0, 2, h);
    ctx.fillRect(0, h - 2, w, 2);
  }, 1, 1, true);

  // Stone brick furnace wall
  const stoneBrickMap = createPixelTexture('stoneBrickMap', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#736c66';
    ctx.fillRect(0, 0, w, h);
    const tones = ['#948b83', '#847b74', '#a1988f', '#78706a'];
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const offset = (row % 2) * 8;
      for (let col = -1; col < 3; col++) {
        const x = col * 16 + offset;
        ctx.fillStyle = tones[(row * 3 + col + 4) % tones.length];
        ctx.fillRect(x + 1, y + 1, 14, 6);
        ctx.fillStyle = 'rgba(255,245,230,0.12)';
        ctx.fillRect(x + 1, y + 1, 14, 1);
      }
    }
  }, 2, 2, true);

  // Iconic square paper lantern motif matching concept_01_bathhall.png
  const lanternMap = createPixelTexture('lanternMap', 16, 16, (ctx) => {
    ctx.fillStyle = '#fff1be';
    ctx.fillRect(0, 0, 16, 16);
    // Outer frame
    ctx.fillStyle = '#d4822c';
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
    // Geometric traditional diamond emblem
    ctx.fillStyle = '#d16b22';
    const px = [
      [7, 3], [8, 3],
      [6, 4], [9, 4],
      [5, 5], [10, 5],
      [4, 6], [11, 6],
      [4, 7], [11, 7],
      [4, 8], [11, 8],
      [4, 9], [11, 9],
      [5, 10], [10, 10],
      [6, 11], [9, 11],
      [7, 12], [8, 12],
      [7, 7], [8, 7], [7, 8], [8, 8],
    ];
    for (const [x, y] of px) ctx.fillRect(x, y, 1, 1);
  }, 1, 1, true);

  // Wooden bath tub planks
  const tubWoodMap = createPixelTexture('tubWoodMap', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#be793d';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = x % 16 === 0 ? '#ca8445' : '#b26e35';
      ctx.fillRect(x, 0, 7, h);
      ctx.fillStyle = '#73411a';
      ctx.fillRect(x + 7, 0, 1, h);
    }
    // Top rim highlight
    ctx.fillStyle = '#dfa05e';
    ctx.fillRect(0, 0, w, 2);
  }, 3, 1, true);

  // Herbal token face textures
  const makeTokenTex = (key, drawSymbol) =>
    createPixelTexture(`token_${key}`, 16, 16, (ctx) => {
      ctx.fillStyle = '#ba7b42';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#925a2b';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      drawSymbol(ctx);
    }, 1, 1, true);

  const tokenYuzu = makeTokenTex('yuzu', (ctx) => {
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(5, 5, 6, 7);
    ctx.fillRect(4, 6, 8, 5);
    ctx.fillStyle = '#ffd64d';
    ctx.fillRect(5, 6, 3, 2);
    ctx.fillStyle = '#4ea832';
    ctx.fillRect(8, 3, 3, 2);
    ctx.fillRect(7, 4, 2, 1);
  });

  const tokenMugwort = makeTokenTex('mugwort', (ctx) => {
    ctx.fillStyle = '#389e3c';
    ctx.fillRect(6, 4, 4, 7);
    ctx.fillRect(4, 6, 8, 4);
    ctx.fillStyle = '#62c456';
    ctx.fillRect(6, 5, 2, 3);
    ctx.fillStyle = '#256b28';
    ctx.fillRect(7, 11, 2, 2);
  });

  const tokenSakura = makeTokenTex('sakura', (ctx) => {
    ctx.fillStyle = '#ff85b3';
    ctx.fillRect(6, 3, 4, 3);
    ctx.fillRect(6, 10, 4, 3);
    ctx.fillRect(3, 6, 3, 4);
    ctx.fillRect(10, 6, 3, 4);
    ctx.fillStyle = '#ffb8d2';
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(7, 7, 2, 2);
  });

  return {
    woodFloorMap,
    woodFloorRoughness,
    vermilionMap,
    darkTimberMap,
    shojiMap,
    stoneBrickMap,
    lanternMap,
    tubWoodMap,
    tokenYuzu,
    tokenMugwort,
    tokenSakura,
  };
}

export function createBubbleSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.78, 1);
  sprite.userData = { canvas, ctx: canvas.getContext('2d'), tex, lastKey: '' };
  return sprite;
}

export function updateBubbleSprite(sprite, { icon = '', label = '', progress = 1, bg = 'rgba(42,20,11,0.94)', border = '#e6a832', barColor = '#5ce082', visible = true }) {
  sprite.visible = visible;
  if (!visible) return;
  const safeIcon = icon === '🪙' ? '💰' : icon === '🪵' ? '📦' : icon === '🩴' ? '👣' : icon;
  const clamped = Math.max(0, Math.min(1, progress));
  const roundedProg = Math.floor(clamped * 32) / 32;
  const key = `${safeIcon}|${label}|${roundedProg}|${bg}|${border}|${barColor}`;
  if (sprite.userData.lastKey === key) return;
  sprite.userData.lastKey = key;

  const { ctx, canvas, tex } = sprite.userData;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Miniature hanging red cord stub at top center
  ctx.fillStyle = '#a32417';
  ctx.fillRect(123, 0, 10, 12);
  ctx.fillStyle = '#1a0904';
  ctx.strokeStyle = '#1a0904';
  ctx.lineWidth = 2;
  ctx.strokeRect(123, 0, 10, 12);

  // Gabled Japanese wooden hanging bathhouse plaque (绘马挂牌)
  const drawGablePath = (inset = 0) => {
    ctx.beginPath();
    ctx.moveTo(128, 7 + inset);
    ctx.lineTo(246 - inset, 26 + inset);
    ctx.lineTo(246 - inset, 105 - inset);
    ctx.lineTo(10 + inset, 105 - inset);
    ctx.lineTo(10 + inset, 26 + inset);
    ctx.closePath();
  };

  // Outer dark ink outline
  drawGablePath(-2);
  ctx.fillStyle = '#180a05';
  ctx.fill();

  // Warm wood / lacquer fill
  const isUrgent = border.toLowerCase().includes('ff6') || border.toLowerCase().includes('f5') || barColor.toLowerCase().includes('ff5');
  const grad = ctx.createLinearGradient(0, 10, 0, 105);
  if (isUrgent) {
    grad.addColorStop(0, '#6e2514');
    grad.addColorStop(1, '#3b130a');
  } else {
    grad.addColorStop(0, '#542a16');
    grad.addColorStop(1, '#2b130a');
  }
  drawGablePath(0);
  ctx.fillStyle = grad;
  ctx.fill();

  // Gold-wood inner frame line
  drawGablePath(3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = border || '#e6a832';
  ctx.stroke();

  // Pixel gold-leaf corner ticks at bottom corners
  ctx.fillStyle = '#ffe072';
  ctx.fillRect(11, 93, 12, 4);
  ctx.fillRect(11, 93, 4, 11);
  ctx.fillRect(233, 93, 12, 4);
  ctx.fillRect(241, 93, 4, 11);

  // Small downward pointer triangle
  ctx.fillStyle = '#180a05';
  ctx.beginPath();
  ctx.moveTo(116, 105);
  ctx.lineTo(140, 105);
  ctx.lineTo(128, 124);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = border || '#e6a832';
  ctx.beginPath();
  ctx.moveTo(119, 105);
  ctx.lineTo(137, 105);
  ctx.lineTo(128, 120);
  ctx.closePath();
  ctx.fill();

  // Crisp label + icon
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px "Microsoft YaHei", "PingFang SC", sans-serif';
  const displayText = safeIcon ? `${safeIcon} ${label}` : label;
  ctx.fillStyle = '#160904';
  ctx.fillText(displayText, 129, 55);
  ctx.fillStyle = '#fff6df';
  ctx.fillText(displayText, 128, 53);

  // Segmented pixel patience / progress bar
  const bx = 32, by = 78, bw = 192, bh = 14;
  ctx.fillStyle = '#1a0b06';
  ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
  ctx.strokeStyle = '#8c5a2b';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx - 2, by - 2, bw + 4, bh + 4);

  const fillW = roundedProg * bw;
  if (fillW >= 1) {
    ctx.fillStyle = barColor;
    ctx.fillRect(bx, by, fillW, bh);
    // Subtle top highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(bx, by, fillW, 4);
  }
  // Crisp pixel segment dividers
  ctx.fillStyle = 'rgba(22, 9, 4, 0.72)';
  for (let sx = bx + 24; sx < bx + bw; sx += 24) {
    ctx.fillRect(sx, by, 3, bh);
  }

  tex.needsUpdate = true;
}

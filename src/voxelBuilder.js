import * as THREE from 'three';

const materialCache = new Map();
const textureCache = new Map();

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
  const key = `${color}_${opts.roughness ?? 0.72}_${opts.metalness ?? 0.05}_${opts.emissive ?? 0}_${opts.emissiveIntensity ?? 0}_${opts.transparent ? 1 : 0}_${opts.opacity ?? 1}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.05,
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
  // Warm hinoki timber floor planks (rich roasted amber wood + tight subtle sheen roughness)
  const woodFloorMap = createPixelTexture('woodFloorMap', 64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#7e431e';
    ctx.fillRect(0, 0, w, h);
    const plankColors = ['#8c4b22', '#763d1a', '#965226', '#6f3817'];
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      ctx.fillStyle = plankColors[row % plankColors.length];
      ctx.fillRect(0, y, w, 15);
      // Warm wood grain variation
      for (let gx = 0; gx < w; gx += 4) {
        ctx.fillStyle = (gx + row * 7) % 8 === 0 ? 'rgba(255,185,110,0.09)' : 'rgba(35,14,4,0.16)';
        ctx.fillRect(gx, y + 2 + ((gx + row * 3) % 10), 4, 2);
      }
      // Crisp dark timber plank seam
      ctx.fillStyle = '#3d1b09';
      ctx.fillRect(0, y + 15, w, 1);
      const jointX = (row * 19 + 11) % w;
      ctx.fillRect(jointX, y, 1, 15);
    }
  }, 9, 9, true);

  const woodFloorRoughness = createPixelTexture('woodFloorRough', 64, 64, (ctx, w, h) => {
    // Mostly warm satin wood (#a8-#c8), with only narrow localized damp streaks (#66) so highlights stay tight & soft
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      ctx.fillStyle = row % 2 === 0 ? '#a6a6a6' : '#bebebe';
      ctx.fillRect(0, y, w, 15);
      // Narrow subtle damp wood highlight streak along plank center
      ctx.fillStyle = '#6c6c6c';
      ctx.fillRect((row * 19 + 4) % 46, y + 5, 14, 4);
      ctx.fillStyle = '#e5e5e5';
      ctx.fillRect(0, y + 15, w, 1);
    }
  }, 9, 9, false);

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

export function updateBubbleSprite(sprite, { icon = '', label = '', progress = 1, bg = 'rgba(28,18,14,0.88)', border = '#ffbe55', barColor = '#5ce082', visible = true }) {
  sprite.visible = visible;
  if (!visible) return;
  const roundedProg = Math.round(progress * 20) / 20;
  const key = `${icon}|${label}|${roundedProg}|${bg}|${border}|${barColor}`;
  if (sprite.userData.lastKey === key) return;
  sprite.userData.lastKey = key;

  const { ctx, canvas, tex } = sprite.userData;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Speech bubble card
  const x = 10, y = 10, w = 236, h = 92, r = 20;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Little downward tail
  ctx.fillStyle = border;
  ctx.beginPath();
  ctx.moveTo(116, 102);
  ctx.lineTo(140, 102);
  ctx.lineTo(128, 122);
  ctx.closePath();
  ctx.fill();

  // Text + emoji
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillStyle = '#fff8e7';
  ctx.fillText(`${icon} ${label}`, 128, 48);

  // Patience / progress bar
  const bx = 34, by = 74, bw = 188, bh = 14;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 7);
  ctx.fill();
  const fillW = Math.max(0, Math.min(1, progress)) * bw;
  if (fillW > 2) {
    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(bx, by, fillW, bh, 7);
    ctx.fill();
  }

  tex.needsUpdate = true;
}

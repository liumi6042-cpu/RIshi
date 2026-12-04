import * as THREE from 'three';

function makeCanvasTex(w, h, drawFn, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCartoonTextures() {
  // 1. Warm hand-painted wide cedar floorboards (smooth storybook wood planks!)
  const woodFloor = makeCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      const plankColors = ['#b66a35', '#a95e2c', '#c1733b', '#9f5626', '#b86c36', '#ac612e'];
      const rows = 6;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const grad = ctx.createLinearGradient(0, y, 0, y + rh);
        grad.addColorStop(0, '#cf8347');
        grad.addColorStop(0.12, plankColors[r % plankColors.length]);
        grad.addColorStop(0.88, plankColors[(r + 1) % plankColors.length]);
        grad.addColorStop(1, '#633012');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, w, rh);

        // Soft painted wood-grain waves
        ctx.strokeStyle = 'rgba(92, 42, 14, 0.22)';
        ctx.lineWidth = 2.2;
        for (let g = 0; g < 5; g++) {
          ctx.beginPath();
          const gy = y + 12 + g * (rh / 5.5);
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.3, gy + Math.sin(r + g) * 5, w * 0.7, gy - Math.cos(r + g) * 5, w, gy);
          ctx.stroke();
        }
        // Subtle plank end-joint
        const jx = ((r * 173 + 90) % (w - 80)) + 40;
        ctx.fillStyle = 'rgba(72, 32, 11, 0.65)';
        ctx.fillRect(jx, y, 3, rh);
        ctx.fillStyle = 'rgba(255, 206, 150, 0.22)';
        ctx.fillRect(jx + 3, y + 2, 2, rh - 4);
      }
    },
    { repeatX: 5, repeatY: 6 }
  );

  // 2. Smooth honey-cedar vertical barrel staves for round hinoki bath tubs!
  const cedarBarrel = makeCanvasTex(
    512,
    256,
    (ctx, w, h) => {
      const staves = 16;
      const sw = w / staves;
      const tones = ['#dba065', '#cf9055', '#e3aa71', '#c9894e', '#d99c60'];
      for (let i = 0; i < staves; i++) {
        const x = i * sw;
        const grad = ctx.createLinearGradient(x, 0, x + sw, 0);
        grad.addColorStop(0, '#965c2d');
        grad.addColorStop(0.15, tones[i % tones.length]);
        grad.addColorStop(0.85, tones[(i + 2) % tones.length]);
        grad.addColorStop(1, '#854e24');
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, sw, h);

        // Gentle vertical cedar grain
        ctx.strokeStyle = 'rgba(130, 74, 32, 0.18)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + sw * 0.45, 0);
        ctx.quadraticCurveTo(x + sw * 0.62, h * 0.5, x + sw * 0.42, h);
        ctx.stroke();
      }
      // Subtle top rim shadow & bottom damp darkening
      const vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(92, 45, 16, 0.22)');
      vg.addColorStop(0.18, 'rgba(255, 224, 178, 0.08)');
      vg.addColorStop(0.82, 'rgba(0, 0, 0, 0)');
      vg.addColorStop(1, 'rgba(65, 32, 12, 0.38)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    },
    { repeatX: 2, repeatY: 1 }
  );

  // 3. Hand-painted rounded cobblestone dome brick texture for the cozy boiler furnace!
  const domeBrick = makeCanvasTex(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#5c463c';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 10;
      const rh = h / rows;
      const cw = w / cols;
      const shades = ['#a48b7c', '#967c6e', '#b39988', '#8d7467', '#a88d7d'];
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset + 3;
          const y = r * rh + 3;
          const bw = cw - 6;
          const bh = rh - 6;
          const col = shades[Math.abs(r * 7 + c * 3) % shades.length];
          const g = ctx.createLinearGradient(x, y, x, y + bh);
          g.addColorStop(0, '#c2aa99');
          g.addColorStop(0.28, col);
          g.addColorStop(1, '#6f594d');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(x, y, bw, bh, 8);
          ctx.fill();
        }
      }
    },
    { repeatX: 2, repeatY: 1 }
  );

  // 4. Warm backlit glowing Shoji rice-paper lattice screen!
  const shojiScreen = makeCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 30, w * 0.5, h * 0.5, w * 0.72);
      bg.addColorStop(0, '#fff4cf');
      bg.addColorStop(0.55, '#ffd485');
      bg.addColorStop(1, '#f0a651');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle warm washi paper fibers
      ctx.fillStyle = 'rgba(255, 255, 240, 0.16)';
      for (let i = 0; i < 60; i++) {
        ctx.fillRect((i * 83) % w, (i * 57) % h, 26, 2);
      }

      // Crisp rounded cedar wood lattice mullions
      ctx.fillStyle = '#5e2e14';
      const cols = 6;
      const rows = 6;
      for (let c = 0; c <= cols; c++) {
        const x = Math.round((c / cols) * w) - 5;
        ctx.fillRect(x, 0, 10, h);
      }
      for (let r = 0; r <= rows; r++) {
        const y = Math.round((r / rows) * h) - 5;
        ctx.fillRect(0, y, w, 10);
      }
      // Outer thicker frame
      ctx.strokeStyle = '#47200c';
      ctx.lineWidth = 22;
      ctx.strokeRect(0, 0, w, h);
    },
    { repeatX: 1, repeatY: 1, clamp: true }
  );

  // 5. Ribbed warm paper lantern texture (chochin)
  const lanternPaper = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#ffcf78');
      grad.addColorStop(0.25, '#fff3c4');
      grad.addColorStop(0.55, '#fff9de');
      grad.addColorStop(0.82, '#ffd685');
      grad.addColorStop(1, '#e89b48');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Delicate horizontal bamboo lantern ribs
      ctx.strokeStyle = 'rgba(181, 107, 42, 0.34)';
      ctx.lineWidth = 3;
      for (let y = 24; y < h; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    { repeatX: 1, repeatY: 1, clamp: true }
  );

  // 6. Japanese Seigaiha scalloped blue wave yukata fabric pattern!
  const yukataWave = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#526ca8';
      ctx.fillRect(0, 0, w, h);
      const r = 32;
      for (let row = -1; row <= 10; row++) {
        for (let col = -1; col <= 6; col++) {
          const cx = col * r * 2 + (row % 2 ? r : 0);
          const cy = row * (r * 0.72);
          for (let ring = 3; ring >= 1; ring--) {
            ctx.beginPath();
            ctx.arc(cx, cy, (r * ring) / 3, Math.PI, Math.PI * 2);
            ctx.fillStyle = ring % 2 === 1 ? '#6b85c2' : '#d6e3f8';
            ctx.fill();
            ctx.strokeStyle = '#3f568c';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }
    },
    { repeatX: 2, repeatY: 2 }
  );

  // 7. Deep indigo Noren doorway curtain with white hot-spring emblem!
  const norenCloth = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2e3c61');
      g.addColorStop(1, '#232e4d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // White hot-spring circle + 3 curved steam lines
      ctx.strokeStyle = '#f2e8d5';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.56, 48, 0.2 * Math.PI, 0.8 * Math.PI, false);
      ctx.stroke();
      for (const ox of [-26, 0, 26]) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + ox, h * 0.56);
        ctx.bezierCurveTo(w / 2 + ox - 14, h * 0.42, w / 2 + ox + 14, h * 0.34, w / 2 + ox, h * 0.22);
        ctx.stroke();
      }
    },
    { clamp: true }
  );

  // 8. Illustrated carved wooden Ema bath plaques (Yuzu, Mugwort, Sakura) matching preview art!
  const makePlaqueTex = (kind) =>
    makeCanvasTex(
      256,
      256,
      (ctx, w, h) => {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#e0ac72');
        bg.addColorStop(0.5, '#cf9358');
        bg.addColorStop(1, '#b5783f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        // Subtle horizontal wood grain
        ctx.strokeStyle = 'rgba(110, 58, 22, 0.18)';
        ctx.lineWidth = 3;
        for (let y = 18; y < h; y += 26) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.quadraticCurveTo(w * 0.5, y + 6, w, y - 3);
          ctx.stroke();
        }
        // Dark brown carved border frame
        ctx.strokeStyle = '#75421b';
        ctx.lineWidth = 10;
        ctx.strokeRect(12, 12, w - 24, h - 24);

        const cx = w * 0.5;
        const cy = h * 0.55;
        if (kind === 'yuzu') {
          ctx.fillStyle = '#ffbe14';
          ctx.strokeStyle = '#5c300a';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx, cy, 56, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Dimples & glossy highlight
          ctx.fillStyle = '#fff1a6';
          ctx.beginPath();
          ctx.ellipse(cx - 20, cy - 18, 13, 8, -0.5, 0, Math.PI * 2);
          ctx.fill();
          // Cute green leaf on top
          ctx.fillStyle = '#58b83c';
          ctx.beginPath();
          ctx.ellipse(cx + 16, cy - 56, 26, 12, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (kind === 'mugwort') {
          ctx.fillStyle = '#4cb852';
          ctx.strokeStyle = '#245c27';
          ctx.lineWidth = 6;
          for (const [ox, oy, rot, sx, sy] of [
            [0, -18, 0, 22, 48],
            [-28, 8, -0.65, 18, 38],
            [28, 8, 0.65, 18, 38],
          ]) {
            ctx.save();
            ctx.translate(cx + ox, cy + oy);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, sx, sy, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else {
          // 5-petal pink sakura blossom!
          ctx.fillStyle = '#ff99c2';
          ctx.strokeStyle = '#9e3864';
          ctx.lineWidth = 5;
          for (let i = 0; i < 5; i++) {
            const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
            ctx.save();
            ctx.translate(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.ellipse(0, 0, 28, 19, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      { clamp: true }
    );

  // 9. Soft radial glow sprite texture
  const softGlow = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.32, 'rgba(255,230,170,0.52)');
      g.addColorStop(0.68, 'rgba(255,175,90,0.16)');
      g.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { clamp: true }
  );

  return {
    woodFloor,
    cedarBarrel,
    domeBrick,
    shojiScreen,
    lanternPaper,
    yukataWave,
    norenCloth,
    softGlow,
    plaques: {
      yuzu: makePlaqueTex('yuzu'),
      mugwort: makePlaqueTex('mugwort'),
      sakura: makePlaqueTex('sakura'),
    },
  };
}

export function createGlowHalo(textures, size, opacity, colorHex) {
  const mat = new THREE.SpriteMaterial({
    map: textures.softGlow,
    color: colorHex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  return sp;
}

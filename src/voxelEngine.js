import * as THREE from 'three';

const _sharedVoxelLambertMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const _sharedVoxelGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

const FACE_DIRS = [
  // +X
  {
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1],
    ],
    uAxis: [0, 0, -1],
    vAxis: [0, 1, 0],
    shade: 0.90,
  },
  // -X
  {
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0],
    ],
    uAxis: [0, 0, 1],
    vAxis: [0, 1, 0],
    shade: 0.86,
  },
  // +Y (top)
  {
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0],
    ],
    uAxis: [1, 0, 0],
    vAxis: [0, 0, -1],
    shade: 1.0,
  },
  // -Y (bottom)
  {
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1],
    ],
    uAxis: [1, 0, 0],
    vAxis: [0, 0, 1],
    shade: 0.65,
  },
  // +Z (front)
  {
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
    ],
    uAxis: [1, 0, 0],
    vAxis: [0, 1, 0],
    shade: 0.95,
  },
  // -Z (back)
  {
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0],
    ],
    uAxis: [-1, 0, 0],
    vAxis: [0, 1, 0],
    shade: 0.82,
  },
];

// Corner signs in (u, v) plane for each of the 4 face vertices (BL, BR, TR, TL)
const CORNER_UV_SIGNS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

function hash3(x, y, z) {
  let n = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

/**
 * True 3D Voxel Grid Sculptor with hidden-face culling, baked per-vertex AO,
 * subtle per-voxel color jitter, and automatic emissive bloom split.
 */
export class VoxelGrid {
  constructor() {
    this.map = new Map();
  }

  _key(x, y, z) {
    return (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  }

  set(x, y, z, color, emissive = false) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    const k = (ix + 512) * 1048576 + (iy + 512) * 1024 + (iz + 512);
    if (color === null || color === undefined) {
      this.map.delete(k);
      return;
    }
    this.map.set(k, { x: ix, y: iy, z: iz, color, emissive });
  }

  has(x, y, z) {
    return this.map.has((x + 512) * 1048576 + (y + 512) * 1024 + (z + 512));
  }

  clear(x, y, z) {
    this.map.delete((Math.round(x) + 512) * 1048576 + (Math.round(y) + 512) * 1024 + (Math.round(z) + 512));
  }

  box(x0, y0, z0, x1, y1, z1, color, emissive = false) {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.set(x, y, z, color, emissive);
        }
      }
    }
  }

  clearBox(x0, y0, z0, x1, y1, z1) {
    this.box(x0, y0, z0, x1, y1, z1, null);
  }

  ellipsoid(cx, cy, cz, rx, ry, rz, color, emissive = false) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const dx = (x - cx) / rx;
          const dy = (y - cy) / ry;
          const dz = (z - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1.0) {
            this.set(x, y, z, color, emissive);
          }
        }
      }
    }
  }

  roundBox(x0, y0, z0, x1, y1, z1, color, emissive = false, bevelY = false) {
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    const canXZ = maxX - minX >= 3 && maxZ - minZ >= 3;
    const canY = bevelY && maxY - minY >= 3;
    for (let x = minX; x <= maxX; x++) {
      const edgeX = x === minX || x === maxX;
      for (let y = minY; y <= maxY; y++) {
        const edgeY = y === minY || y === maxY;
        for (let z = minZ; z <= maxZ; z++) {
          const edgeZ = z === minZ || z === maxZ;
          if (canXZ && edgeX && edgeZ) continue;
          if (canY && edgeY && (edgeX || edgeZ)) continue;
          this.set(x, y, z, color, emissive);
        }
      }
    }
  }

  cylinder(cx, y0, y1, cz, rx, rz, color, emissive = false) {
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    const z0 = Math.floor(cz - rz), z1 = Math.ceil(cz + rz);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const dx = (x - cx) / rx;
        const dz = (z - cz) / rz;
        if (dx * dx + dz * dz <= 1.0) {
          for (let y = minY; y <= maxY; y++) this.set(x, y, z, color, emissive);
        }
      }
    }
  }

  cone(cx, y0, y1, cz, rBottom, rTop, color, emissive = false) {
    const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
    const span = Math.max(1, maxY - minY);
    for (let y = minY; y <= maxY; y++) {
      const t = (y - minY) / span;
      const r = rBottom + (rTop - rBottom) * t;
      if (r <= 0.1) {
        this.set(Math.round(cx), y, Math.round(cz), color, emissive);
        continue;
      }
      const x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r);
      const z0 = Math.floor(cz - r), z1 = Math.ceil(cz + r);
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const dx = (x - cx) / r;
          const dz = (z - cz) / r;
          if (dx * dx + dz * dz <= 1.0) this.set(x, y, z, color, emissive);
        }
      }
    }
  }

  /**
   * Compiles the voxel grid into a THREE.Group containing up to two merged meshes:
   * 1. Solid shaded voxel mesh with baked corner AO + subtle color variation
   * 2. Emissive glowing voxel mesh (triggers UnrealBloomPass cleanly!)
   */
  compile({
    voxelSize = 0.08,
    centerX = true,
    centerZ = true,
    minYToZero = true,
    roughness = 0.72,
    metalness = 0.04,
    emissiveBoost = 1.65,
    jitter = 0.045,
    castShadow = true,
    receiveShadow = true,
  } = {}) {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    for (const v of this.map.values()) {
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z;
      if (v.z > maxZ) maxZ = v.z;
    }
    if (!isFinite(minX)) return new THREE.Group();

    const offX = centerX ? -(minX + maxX + 1) * 0.5 : 0;
    const offY = minYToZero ? -minY : 0;
    const offZ = centerZ ? -(minZ + maxZ + 1) * 0.5 : 0;

    const buckets = {
      solid: { pos: [], norm: [], col: [], idx: [] },
      glow: { pos: [], norm: [], col: [], idx: [] },
    };
    const tmpColor = new THREE.Color();

    for (const v of this.map.values()) {
      const target = v.emissive ? buckets.glow : buckets.solid;
      tmpColor.setHex(v.color);
      // Slight per-voxel warm/dark micro-variation makes blocks feel genuinely handcrafted!
      if (jitter > 0 && !v.emissive) {
        const h = (hash3(v.x, v.y, v.z) - 0.5) * 2 * jitter;
        tmpColor.offsetHSL(0, 0, h);
      }

      for (const face of FACE_DIRS) {
        const nx = v.x + face.dir[0];
        const ny = v.y + face.dir[1];
        const nz = v.z + face.dir[2];
        // Cull internal faces shared with same emissive category
        const neighbor = this.map.get(this._key(nx, ny, nz));
        if (neighbor && neighbor.emissive === v.emissive) continue;

        const baseVertex = target.pos.length / 3;
        const aoValues = [];

        for (let ci = 0; ci < 4; ci++) {
          const c = face.corners[ci];
          target.pos.push(
            (v.x + c[0] + offX) * voxelSize,
            (v.y + c[1] + offY) * voxelSize,
            (v.z + c[2] + offZ) * voxelSize
          );
          target.norm.push(face.dir[0], face.dir[1], face.dir[2]);

          // MagicaVoxel / Minecraft style 4-corner Ambient Occlusion
          let ao = 1.0;
          if (!v.emissive) {
            const [su, sv] = CORNER_UV_SIGNS[ci];
            const s1 = this.has(nx + face.uAxis[0] * su, ny + face.uAxis[1] * su, nz + face.uAxis[2] * su) ? 1 : 0;
            const s2 = this.has(nx + face.vAxis[0] * sv, ny + face.vAxis[1] * sv, nz + face.vAxis[2] * sv) ? 1 : 0;
            const cr = this.has(
              nx + face.uAxis[0] * su + face.vAxis[0] * sv,
              ny + face.uAxis[1] * su + face.vAxis[1] * sv,
              nz + face.uAxis[2] * su + face.vAxis[2] * sv
            ) ? 1 : 0;
            const occ = (s1 && s2) ? 3 : (s1 + s2 + cr);
            ao = 1.0 - occ * 0.16;
          }
          aoValues.push(ao);

          const mult = v.emissive ? emissiveBoost : face.shade * ao;
          target.col.push(
            tmpColor.r * mult,
            tmpColor.g * mult,
            tmpColor.b * mult
          );
        }

        // Flip quad diagonal when AO anisotropy requires it to prevent diagonal artifacts
        if (aoValues[0] + aoValues[2] > aoValues[1] + aoValues[3]) {
          target.idx.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3);
        } else {
          target.idx.push(baseVertex + 1, baseVertex + 2, baseVertex + 3, baseVertex + 1, baseVertex + 3, baseVertex);
        }
      }
    }

    const group = new THREE.Group();
    const buildMesh = (data, mat, doShadow) => {
      if (data.pos.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.norm, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(data.col, 3));
      geo.setIndex(data.idx);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = doShadow && castShadow;
      mesh.receiveShadow = doShadow && receiveShadow;
      group.add(mesh);
      return mesh;
    };

    if (buckets.solid.pos.length > 0) {
      // Matte voxel meshes share a single fast Lambert material (cuts mobile GPU shader cost & state switches!)
      const solidMat =
        metalness <= 0.15
          ? _sharedVoxelLambertMat
          : new THREE.MeshStandardMaterial({
              vertexColors: true,
              roughness,
              metalness,
            });
      buildMesh(buckets.solid, solidMat, true);
    }

    if (buckets.glow.pos.length > 0) {
      buildMesh(buckets.glow, _sharedVoxelGlowMat, false);
    }

    return group;
  }
}

/**
 * Generates a warm candlelit bathhouse indoor environment cubemap via PMREM
 * — deep warm cedar shadows + gentle localized amber pools (no cold blue wash, no harsh floor glare).
 */
export function createBathhouseEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x241108);

  const warmAmber = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.62, 0.18) });
  const hotOrange = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.48, 0.1) });
  const warmWood = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.38, 0.16, 0.06) });
  const softGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.52, 0.16) });

  const addPanel = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    envScene.add(m);
  };

  addPanel(20, 0.5, 20, warmWood, 0, -5, 0);
  addPanel(20, 0.5, 20, warmWood, 0, 7, 0);
  for (const [x, y, z] of [
    [-4, 4.5, 2], [0, 4.8, -1.5], [4, 4.5, 2], [-3, 3.8, -5], [3, 3.8, -5],
  ]) {
    addPanel(1.3, 1.3, 1.3, warmAmber, x, y, z);
  }
  addPanel(2.0, 2.0, 2.0, hotOrange, 8, 1.2, -2);
  addPanel(2.6, 1.0, 2.6, softGold, -3.5, 0.8, 1.5);

  const envRT = pmrem.fromScene(envScene, 0.06);
  pmrem.dispose();
  return envRT.texture;
}

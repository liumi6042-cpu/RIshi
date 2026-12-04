import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';
import { buildServedDishMesh } from './decorCatalog.js';

export const ITEM_LABELS = {
  yuzu: '柚子药牌',
  mugwort: '艾草药牌',
  sakura: '樱花药牌',
  elixir: '秘制神明汤',
  towel: '热毛巾',
  milk: '冰牛奶',
  dango: '三色团子',
  matcha: '现沏热抹茶',
  coal: '发光煤块',
  brush: '搓澡大木刷',
  // 2F Yokai Izakaya Dishes!
  eel: '炭烤蒲烧鳗鱼',
  fish: '盐烤秋刀鱼',
  ramen: '妖怪豚骨拉面',
  oden: '暖胃关东煮',
  sushi: '河童黄瓜寿司',
  sake: '温润樱花清酒',
};

function buildVoxelPlaque(drawIconFn) {
  const g = new VoxelGrid();
  const wood = 0xb8763c;
  const edge = 0x8a5123;
  g.box(-4, 0, -1, 4, 8, 1, wood);
  for (let x = -4; x <= 4; x++) {
    g.set(x, 0, 1, edge);
    g.set(x, 8, 1, edge);
  }
  for (let y = 0; y <= 8; y++) {
    g.set(-4, y, 1, edge);
    g.set(4, y, 1, edge);
  }
  drawIconFn(g);
  return g.compile({ voxelSize: 0.028, roughness: 0.62, emissiveBoost: 1.45 });
}

export function createFirstPersonHand(camera) {
  const root = new THREE.Group();
  root.position.set(0.42, -0.34, -0.56);
  root.rotation.set(0.14, -0.28, 0.06);
  camera.add(root);

  const handGroup = new THREE.Group();
  root.add(handGroup);

  const hg = new VoxelGrid();
  const indigo = 0x2a3f75;
  const indigoLight = 0x5c79bd;
  const skin = 0xffcca3;
  const skinShadow = 0xf0b488;
  hg.box(-3, -3, 1, 4, 3, 12, indigo);
  for (let z = 3; z <= 10; z += 4) {
    hg.set(-3, 0, z, indigoLight);
    hg.set(-3, 1, z + 1, indigoLight);
    hg.set(0, 3, z, indigoLight);
    hg.set(1, 3, z + 1, indigoLight);
  }
  hg.box(-3, -3, 1, 4, 3, 2, 0x3b579c);
  hg.box(-2, -2, -4, 3, 2, 1, skin);
  hg.box(-4, -1, -5, -2, 1, -2, skinShadow);
  hg.box(1, -2, -6, 3, 1, -4, skinShadow);
  handGroup.add(hg.compile({ voxelSize: 0.036, centerX: false, centerZ: false, minYToZero: false, castShadow: false, receiveShadow: false }));

  const propHolder = new THREE.Group();
  propHolder.position.set(-0.04, 0.03, -0.2);
  handGroup.add(propHolder);

  const props = {};

  props.yuzu = buildVoxelPlaque((g) => {
    g.box(-2, 2, 2, 2, 5, 2, 0xffbe0b, true);
    g.box(-1, 3, 2, 1, 5, 2, 0xffd94d, true);
    g.box(0, 6, 2, 2, 6, 2, 0x4db839);
    g.set(0, 7, 2, 0x3d942c);
  });
  props.yuzu.rotation.y = 0.25;

  props.mugwort = buildVoxelPlaque((g) => {
    g.box(-1, 2, 2, 1, 6, 2, 0x42b846, true);
    g.box(-2, 3, 2, 2, 5, 2, 0x5cd455, true);
    g.set(0, 1, 2, 0x2b7a30);
  });
  props.mugwort.rotation.y = 0.25;

  props.sakura = buildVoxelPlaque((g) => {
    g.box(-2, 3, 2, 2, 5, 2, 0xff8bb8, true);
    g.box(-1, 2, 2, 1, 6, 2, 0xffa6c9, true);
    g.set(0, 4, 2, 0xffe066, true);
  });
  props.sakura.rotation.y = 0.25;

  // 4th Purple-Gold Spirit Elixir Plaque (matching concept_03 purple flower slot & Mud River God cure!)
  props.elixir = buildVoxelPlaque((g) => {
    g.box(-2, 2, 2, 2, 6, 2, 0x9b5de5, true);
    g.box(-3, 3, 2, 3, 5, 2, 0xb87aff, true);
    g.box(-1, 3, 2, 1, 5, 2, 0xffe066, true);
  });
  props.elixir.rotation.y = 0.25;

  const tg = new VoxelGrid();
  tg.box(-5, 0, -4, 5, 2, 4, 0xfcf8f0);
  tg.box(-5, 3, -4, 5, 5, 4, 0xf2ebe0);
  for (let x = -4; x <= 4; x += 2) {
    tg.set(x, 6, -2, 0xffffff);
    tg.set(x, 6, 2, 0xffffff);
  }
  props.towel = tg.compile({ voxelSize: 0.025, roughness: 0.9, castShadow: false });
  props.towel.rotation.y = 0.22;

  const mg = new VoxelGrid();
  mg.box(-2, 0, -2, 2, 5, 2, 0xfff8e6);
  mg.box(-3, 0, -2, -3, 5, 2, 0xd8e8ff);
  mg.box(3, 0, -2, 3, 5, 2, 0xd8e8ff);
  mg.box(-2, 6, -2, 2, 7, 2, 0xe8f3ff);
  mg.box(-2, 8, -2, 2, 9, 2, 0xe6353b);
  props.milk = mg.compile({ voxelSize: 0.028, roughness: 0.3, castShadow: false });

  const dg = new VoxelGrid();
  dg.box(0, 0, 0, 0, 11, 0, 0xc79252);
  dg.box(-1, 2, -1, 1, 4, 1, 0x7bc94b);
  dg.box(-1, 5, -1, 1, 7, 1, 0xfff7e6);
  dg.box(-1, 8, -1, 1, 10, 1, 0xff85b3);
  props.dango = dg.compile({ voxelSize: 0.028, roughness: 0.55, castShadow: false });
  props.dango.rotation.z = 0.24;

  // Freshly whisked steaming ceramic matcha bowl!
  const mt = new VoxelGrid();
  mt.box(-3, 0, -3, 3, 4, 3, 0x3b472a);
  mt.clearBox(-2, 3, -2, 2, 4, 2);
  mt.box(-2, 3, -2, 2, 3, 2, 0x7ac73c, true);
  mt.box(-1, 4, -1, 1, 4, 1, 0xd6f5a3, true); // golden frothy tea foam
  props.matcha = mt.compile({ voxelSize: 0.028, roughness: 0.55, emissiveBoost: 1.25, castShadow: false });

  const cg = new VoxelGrid();
  cg.box(-2, 0, -2, 2, 4, 2, 0xff6218, true);
  cg.box(-1, 1, 2, 1, 3, 2, 0xffcf38, true);
  props.coal = cg.compile({ voxelSize: 0.032, emissiveBoost: 2.0, castShadow: false });

  const bg = new VoxelGrid();
  bg.box(0, 1, -2, 1, 2, 7, 0x8f5324);
  bg.box(-2, 1, -7, 3, 2, -2, 0xbe7a3b);
  bg.box(-2, 0, -7, 3, 0, -2, 0xf2e6cc);
  props.brush = bg.compile({ voxelSize: 0.03, roughness: 0.72, castShadow: false });

  // 6 Handcrafted 3D Voxel Dishes for the 2nd Floor Yokai Izakaya!
  for (const dishId of ['eel', 'fish', 'ramen', 'oden', 'sushi', 'sake']) {
    const dm = buildServedDishMesh(dishId);
    dm.scale.setScalar(0.68);
    dm.position.set(0, -0.02, -0.02);
    dm.rotation.y = 0.25;
    props[dishId] = dm;
  }

  for (const p of Object.values(props)) {
    p.visible = false;
    propHolder.add(p);
  }

  let currentItem = null;
  let tempBrushTimer = 0;
  let swingTimer = 0;
  let bobPhase = 0;

  const refreshVisibility = () => {
    const active = tempBrushTimer > 0 ? 'brush' : currentItem;
    for (const [k, obj] of Object.entries(props)) {
      obj.visible = k === active;
    }
  };

  const setItem = (itemId) => {
    currentItem = itemId;
    refreshVisibility();
  };

  const triggerSwing = (useBrush = false) => {
    swingTimer = 0.28;
    if (useBrush) {
      tempBrushTimer = 0.45;
      refreshVisibility();
    }
  };

  const update = (dt, moveSpeedNorm, sprinting) => {
    if (tempBrushTimer > 0) {
      tempBrushTimer -= dt;
      if (tempBrushTimer <= 0) refreshVisibility();
    }

    if (moveSpeedNorm > 0.05) {
      bobPhase += dt * (sprinting ? 13 : 8.5);
    } else {
      bobPhase += dt * 1.6;
    }

    const bobX = Math.cos(bobPhase) * (moveSpeedNorm > 0.05 ? 0.022 : 0.004);
    const bobY = Math.abs(Math.sin(bobPhase)) * (moveSpeedNorm > 0.05 ? 0.024 : 0.005);

    let swingX = 0;
    let swingZ = 0;
    let swingRotX = 0;
    let swingRotY = 0;
    if (swingTimer > 0) {
      swingTimer = Math.max(0, swingTimer - dt);
      const t = Math.sin((swingTimer / 0.28) * Math.PI);
      if (tempBrushTimer > 0) {
        swingX = Math.sin(swingTimer * 42) * 0.085;
        swingZ = -t * 0.14;
        swingRotX = -0.35 * t;
      } else {
        swingZ = -t * 0.18;
        swingRotX = -0.45 * t;
        swingRotY = 0.22 * t;
      }
    }

    handGroup.position.set(bobX + swingX, -bobY, swingZ);
    handGroup.rotation.set(swingRotX, swingRotY, 0);
  };

  return { setItem, triggerSwing, update };
}

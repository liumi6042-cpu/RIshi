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
  const wood = 0xc28042;
  const edge = 0x854b1f;
  const rope = 0xd9a76a;
  // Fine 0.016m micro-voxel pentagonal wooden Ema bath plaque with rope loop!
  g.roundBox(-7, 0, -1, 7, 11, 1, wood);
  for (let y = 12; y <= 15; y++) {
    const hw = 7 - (y - 11) * 2;
    if (hw >= 0) g.box(-hw, y, -1, hw, y, 1, wood);
  }
  for (let x = -7; x <= 7; x++) {
    g.set(x, 0, 2, edge);
    g.set(x, 11, 2, edge);
  }
  for (let y = 0; y <= 11; y++) {
    g.set(-7, y, 2, edge);
    g.set(7, y, 2, edge);
  }
  g.box(-2, 16, 0, -2, 18, 0, rope);
  g.box(2, 16, 0, 2, 18, 0, rope);
  g.box(-1, 18, 0, 1, 18, 0, rope);
  drawIconFn(g);
  return g.compile({ voxelSize: 0.016, roughness: 0.6, emissiveBoost: 1.38 });
}

export function createFirstPersonHand(camera) {
  const root = new THREE.Group();
  root.position.set(0.42, -0.34, -0.56);
  root.rotation.set(0.14, -0.28, 0.06);
  camera.add(root);

  const handGroup = new THREE.Group();
  root.add(handGroup);

  // Ultra-fine 0.018m micro-voxel Yukata Sleeve + Sculpted Fingers (2x finer right in front of your eyes!)
  const hg = new VoxelGrid();
  const indigo = 0x2a3f75;
  const indigoMid = 0x3b579c;
  const indigoLight = 0x7392d9;
  const waveWhite = 0xdbe6fa;
  const skin = 0xffcca3;
  const skinShadow = 0xedaf82;

  hg.roundBox(-6, -6, 2, 7, 6, 23, indigo);
  hg.roundBox(-6, -6, 2, 7, 6, 4, indigoMid);
  // Crisp woven seigaiha wave accents on yukata sleeve
  for (let z = 6; z <= 20; z += 6) {
    hg.box(-6, 0, z, -6, 2, z + 1, indigoLight);
    hg.set(-6, 1, z + 2, waveWhite);
    hg.box(0, 6, z, 2, 6, z + 1, indigoLight);
    hg.set(1, 6, z + 2, waveWhite);
  }
  // Sculpted rounded palm, wrist, thumb & curled fingers!
  hg.roundBox(-4, -4, -7, 5, 4, 2, skin);
  hg.roundBox(-8, -2, -10, -4, 2, -4, skinShadow); // thumb
  hg.roundBox(2, -4, -12, 5, 1, -7, skinShadow);   // index knuckle
  hg.roundBox(-2, -4, -11, 1, 0, -7, skin);        // mid knuckle
  handGroup.add(hg.compile({ voxelSize: 0.018, centerX: false, centerZ: false, minYToZero: false, castShadow: false, receiveShadow: false }));

  const propHolder = new THREE.Group();
  propHolder.position.set(-0.04, 0.03, -0.2);
  handGroup.add(propHolder);

  const props = {};

  props.yuzu = buildVoxelPlaque((g) => {
    g.ellipsoid(0, 5.5, 2, 3.8, 3.6, 1.0, 0xffbe0b, true);
    g.box(-2, 7, 2, 0, 8, 2, 0xffe46b, true);
    g.box(1, 9, 2, 4, 10, 2, 0x4db839);
    g.set(0, 9, 2, 0x388528);
  });
  props.yuzu.rotation.y = 0.25;

  props.mugwort = buildVoxelPlaque((g) => {
    g.box(-1, 3, 2, 1, 10, 2, 0x42b846, true);
    g.box(-4, 5, 2, 4, 8, 2, 0x5cd455, true);
    g.box(-2, 2, 2, 2, 3, 2, 0x2b7a30);
  });
  props.mugwort.rotation.y = 0.25;

  props.sakura = buildVoxelPlaque((g) => {
    g.ellipsoid(0, 6, 2, 4.2, 3.4, 1.0, 0xff8bb8, true);
    g.ellipsoid(0, 6, 2, 2.8, 4.2, 1.0, 0xffa6c9, true);
    g.box(-1, 5, 2, 1, 7, 2, 0xffe066, true);
  });
  props.sakura.rotation.y = 0.25;

  props.elixir = buildVoxelPlaque((g) => {
    g.ellipsoid(0, 6, 2, 4.2, 4.2, 1.0, 0x9b5de5, true);
    g.ellipsoid(0, 6, 2, 2.6, 2.6, 1.0, 0xc792ff, true);
    g.box(-1, 5, 2, 1, 7, 2, 0xffe066, true);
  });
  props.elixir.rotation.y = 0.25;

  const tg = new VoxelGrid();
  tg.roundBox(-8, 0, -6, 8, 3, 6, 0xfcf8f0);
  tg.roundBox(-8, 4, -6, 8, 7, 6, 0xf2ebe0);
  for (let x = -6; x <= 6; x += 3) {
    tg.box(x, 8, -3, x + 1, 8, 3, 0xffffff);
  }
  props.towel = tg.compile({ voxelSize: 0.015, roughness: 0.9, castShadow: false });
  props.towel.rotation.y = 0.22;

  const mg = new VoxelGrid();
  mg.cylinder(0, 0, 10, 0, 4.2, 4.2, 0xfff8eb);
  mg.cylinder(0, 11, 14, 0, 2.6, 2.6, 0xe8f3ff);
  mg.cylinder(0, 15, 16, 0, 3.0, 3.0, 0xe6353b);
  props.milk = mg.compile({ voxelSize: 0.016, roughness: 0.28, castShadow: false });

  const dg = new VoxelGrid();
  dg.box(0, 0, 0, 0, 20, 0, 0xc79252);
  dg.ellipsoid(0, 5, 0, 2.6, 2.4, 2.6, 0x7bc94b);
  dg.ellipsoid(0, 10.5, 0, 2.6, 2.4, 2.6, 0xfff7e6);
  dg.ellipsoid(0, 16, 0, 2.6, 2.4, 2.6, 0xff85b3);
  props.dango = dg.compile({ voxelSize: 0.016, roughness: 0.52, castShadow: false });
  props.dango.rotation.z = 0.24;

  const mt = new VoxelGrid();
  mt.cylinder(0, 0, 7, 0, 5.4, 5.4, 0x3b472a);
  mt.clearBox(-4, 5, -4, 4, 7, 4);
  mt.cylinder(0, 5, 6, 0, 4.2, 4.2, 0x7ac73c, true);
  mt.cylinder(0, 6, 6, 0, 2.4, 2.4, 0xd6f5a3, true);
  props.matcha = mt.compile({ voxelSize: 0.016, roughness: 0.52, emissiveBoost: 1.25, castShadow: false });

  const cg = new VoxelGrid();
  cg.ellipsoid(0, 4, 0, 4.2, 4.0, 4.2, 0xff6218, true);
  cg.box(-2, 3, 3, 2, 6, 4, 0xffd245, true);
  props.coal = cg.compile({ voxelSize: 0.018, emissiveBoost: 2.0, castShadow: false });

  const bg = new VoxelGrid();
  bg.roundBox(0, 2, -4, 2, 4, 13, 0x8f5324);
  bg.roundBox(-4, 2, -13, 6, 4, -4, 0xbe7a3b);
  bg.box(-4, 0, -13, 6, 1, -4, 0xf2e6cc);
  props.brush = bg.compile({ voxelSize: 0.016, roughness: 0.72, castShadow: false });

  // Ultra-fine First-Person 2F Kitchen Cooking Utensils: Chef Knife, Wok Ladle, Charcoal Grill Tongs!
  const kf = new VoxelGrid();
  kf.roundBox(0, 0, 2, 2, 2, 11, 0x452210);
  kf.box(1, 0, -15, 1, 5, 1, 0xe4eef7);
  kf.box(1, 0, -15, 1, 1, 1, 0xffffff, true);
  props.knife = kf.compile({ voxelSize: 0.015, roughness: 0.25, metalness: 0.55, castShadow: false });
  props.knife.rotation.set(0.18, 0.08, 0);

  const ld = new VoxelGrid();
  ld.roundBox(0, 2, -5, 2, 3, 15, 0x9c5a2b);
  ld.cylinder(1, 0, 2, -10, 4.2, 4.2, 0x733e1b);
  ld.cylinder(1, 2, 2, -10, 2.8, 2.8, 0xffd266, true);
  props.ladle = ld.compile({ voxelSize: 0.016, roughness: 0.62, castShadow: false });

  const tg2 = new VoxelGrid();
  tg2.roundBox(-2, 2, 2, 2, 3, 11, 0x8f5324);
  tg2.box(-3, 2, -15, -2, 2, 1, 0xc9d1d9);
  tg2.box(2, 2, -15, 3, 2, 1, 0xc9d1d9);
  tg2.box(-3, 2, -17, 3, 2, -15, 0xffa638, true);
  props.tongs = tg2.compile({ voxelSize: 0.015, roughness: 0.4, metalness: 0.45, castShadow: false });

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
  let tempTool = null;
  let tempToolTimer = 0;
  let swingTimer = 0;
  let bobPhase = 0;

  const refreshVisibility = () => {
    const active = tempToolTimer > 0 && tempTool ? tempTool : currentItem;
    for (const [k, obj] of Object.entries(props)) {
      obj.visible = k === active;
    }
  };

  const setItem = (itemId) => {
    currentItem = itemId;
    refreshVisibility();
  };

  const triggerSwing = (tool = false) => {
    swingTimer = 0.28;
    const toolName = tool === true ? 'brush' : typeof tool === 'string' && props[tool] ? tool : null;
    if (toolName) {
      tempTool = toolName;
      tempToolTimer = toolName === 'brush' ? 0.45 : 0.65;
      refreshVisibility();
    }
  };

  const update = (dt, moveSpeedNorm, sprinting) => {
    if (tempToolTimer > 0) {
      tempToolTimer -= dt;
      if (tempToolTimer <= 0) {
        tempTool = null;
        refreshVisibility();
      }
    }

    if (moveSpeedNorm > 0.05) {
      bobPhase += dt * (sprinting ? 13 : 8.5);
    } else {
      bobPhase += dt * 1.6;
    }

    const bobX = Math.cos(bobPhase) * (moveSpeedNorm > 0.05 ? 0.022 : 0.004);
    const bobY = Math.abs(Math.sin(bobPhase)) * (moveSpeedNorm > 0.05 ? 0.024 : 0.005);

    let swingX = 0;
    let swingY = 0;
    let swingZ = 0;
    let swingRotX = 0;
    let swingRotY = 0;
    let swingRotZ = 0;
    if (swingTimer > 0) {
      swingTimer = Math.max(0, swingTimer - dt);
      const t = Math.sin((swingTimer / 0.28) * Math.PI);
      if (tempTool === 'brush') {
        swingX = Math.sin(swingTimer * 42) * 0.085;
        swingZ = -t * 0.14;
        swingRotX = -0.35 * t;
      } else if (tempTool === 'knife') {
        // Crisp vertical sushi-chop downward motion!
        swingY = -t * 0.12;
        swingZ = -t * 0.14;
        swingRotX = -0.72 * t;
      } else if (tempTool === 'ladle') {
        // Wide circular wok-stirring & tossing swoop!
        swingX = Math.sin(swingTimer * 28) * 0.11;
        swingY = t * 0.07;
        swingZ = -t * 0.16;
        swingRotX = -0.38 * t;
        swingRotZ = Math.cos(swingTimer * 28) * 0.32;
      } else if (tempTool === 'tongs') {
        // Wrist-flick flipping motion!
        swingY = t * 0.09;
        swingZ = -t * 0.16;
        swingRotX = -0.45 * t;
        swingRotZ = t * 0.65;
      } else {
        swingZ = -t * 0.18;
        swingRotX = -0.45 * t;
        swingRotY = 0.22 * t;
      }
    }

    handGroup.position.set(bobX + swingX, -bobY + swingY, swingZ);
    handGroup.rotation.set(swingRotX, swingRotY, swingRotZ);
  };

  return { setItem, triggerSwing, update };
}

import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';
import { createBubbleSprite } from './voxelBuilder.js';

export const YOKAI_CATALOG = {
  kappa: {
    id: 'kappa',
    name: '河童',
    prefersCold: false, // loves yuzu OR cold pool!
    herbs: ['yuzu', 'mugwort'],
    snacks: ['milk', 'towel'],
    basePay: 28,
    leavesPuddle: true,
    fakeCoinChance: 0,
    vip: false,
  },
  tanuki: {
    id: 'tanuki',
    name: '贪吃狸猫',
    prefersCold: false,
    herbs: ['yuzu', 'sakura'],
    snacks: ['dango', 'towel'],
    basePay: 32,
    leavesPuddle: false,
    fakeCoinChance: 0.65,
    vip: false,
  },
  lantern: {
    id: 'lantern',
    name: '提灯小鬼',
    prefersCold: false,
    herbs: ['mugwort', 'yuzu'],
    snacks: ['milk', 'towel'],
    basePay: 24,
    leavesPuddle: false,
    fakeCoinChance: 0,
    coldSensitive: true,
    vip: false,
  },
  yukionna: {
    id: 'yukionna',
    name: '雪女',
    prefersCold: true,
    strictCold: true,
    herbs: ['sakura'],
    snacks: ['milk'],
    basePay: 40,
    leavesPuddle: false,
    fakeCoinChance: 0,
    vip: false,
  },
  inari: {
    id: 'inari',
    name: '稻荷狐神',
    prefersCold: false,
    herbs: ['sakura', 'yuzu'],
    snacks: ['dango', 'milk'],
    basePay: 80,
    leavesPuddle: false,
    fakeCoinChance: 0,
    vip: true,
  },
};

// Cache compiled voxel geometries per character kind so spawning is instant
function compileVoxelCharacter(buildFn, voxelSize = 0.068, opts = {}) {
  const g = new VoxelGrid();
  buildFn(g);
  return g.compile({ voxelSize, roughness: 0.72, jitter: 0.035, ...opts });
}

function sculptKappa(g) {
  const skin = 0x86cc42;
  const skinLight = 0xbde66e;
  const hair = 0x457d24;
  const hairDark = 0x35611b;
  const plate = 0xf0f8ff;
  const beak = 0x6ea82d;
  const blush = 0xff92ad;
  const eye = 0x201510;
  const shell = 0x3d6e22;

  // Stubby legs
  g.box(-4, 0, -2, -2, 3, 2, skin);
  g.box(2, 0, -2, 4, 3, 2, skin);
  // Plump torso + lighter belly + voxel turtle shell on back
  g.box(-5, 4, -3, 5, 10, 3, skin);
  g.box(-3, 4, 3, 3, 9, 4, skinLight);
  g.box(-4, 4, -5, 4, 10, -3, shell);
  g.box(-3, 5, -6, 3, 9, -5, hairDark);
  // Arms
  g.box(-7, 5, -1, -5, 9, 2, skin);
  g.box(5, 5, -1, 7, 9, 2, skin);
  // Wide cute Kappa head matching concept_01!
  g.box(-5, 11, -4, 5, 17, 4, skin);
  g.box(-6, 12, -3, 6, 16, 3, skin);
  // Shaggy stepped leafy hair bob all around top of head
  g.box(-6, 17, -5, 6, 18, 5, hair);
  g.box(-7, 16, -4, -6, 17, 4, hairDark);
  g.box(6, 16, -4, 7, 17, 4, hairDark);
  g.box(-5, 16, -5, 5, 17, -5, hairDark);
  // Jagged bangs across forehead
  for (let x = -5; x <= 5; x++) {
    if (Math.abs(x) % 2 === 1) g.set(x, 16, 4, hair);
  }
  // Iconic shiny white dish on top of head
  g.box(-4, 19, -3, 4, 19, 3, plate);
  g.box(-3, 20, -2, 3, 20, 2, 0xffffff);
  // Happy curved eyes (^^), rosy cheeks & cute ducky snout smile
  g.set(-3, 14, 5, eye); g.set(-2, 15, 5, eye); g.set(-1, 14, 5, eye);
  g.set(1, 14, 5, eye);  g.set(2, 15, 5, eye);  g.set(3, 14, 5, eye);
  g.box(-5, 12, 4, -4, 13, 5, blush);
  g.box(4, 12, 4, 5, 13, 5, blush);
  g.box(-2, 12, 5, 2, 13, 6, beak);
  g.box(-1, 12, 6, 1, 12, 6, eye); // cute smiling beak line
}

function sculptTanuki(g) {
  const fur = 0xa66230;
  const furLight = 0xc47b40;
  const dark = 0x542c14;
  const cream = 0xf4e0be;
  const leaf = 0x52c43a;
  const eye = 0x1a100a;
  const wood = 0xbe7a3c;

  // Feet
  g.box(-4, 0, -2, -2, 2, 2, dark);
  g.box(2, 0, -2, 4, 2, 2, dark);
  // Plump rounded chubby voxel body & big cream belly (concept_01!)
  g.box(-6, 3, -5, 6, 11, 4, fur);
  g.box(-5, 2, -4, 5, 12, 5, furLight);
  g.box(-4, 3, 4, 4, 10, 6, cream);
  g.box(-3, 4, 6, 3, 9, 6, cream);
  // Arms + voxel wooden bath bucket held in right paw!
  g.box(-8, 6, -1, -6, 10, 2, dark);
  g.box(6, 6, -1, 8, 10, 2, dark);
  g.box(6, 3, 2, 10, 7, 6, wood);
  g.clearBox(7, 5, 3, 9, 7, 5); // hollow bucket interior
  g.box(6, 4, 2, 10, 4, 6, 0x804b1e); // bucket hoop
  // Big bushy striped raccoon tail
  g.box(-3, 3, -9, 3, 7, -5, fur);
  g.box(-3, 4, -10, 3, 6, -8, dark);
  g.box(-2, 4, -11, 2, 6, -10, furLight);
  // Wide adorable head + round ears
  g.box(-6, 12, -4, 6, 19, 5, furLight);
  g.box(-7, 13, -3, 7, 18, 4, fur);
  g.box(-6, 19, -2, -4, 21, 1, dark);
  g.set(-5, 20, 1, cream);
  g.box(4, 19, -2, 6, 21, 1, dark);
  g.set(5, 20, 1, cream);
  // Cream muzzle + raccoon eye patches + big joyful smile!
  g.box(-3, 13, 5, 3, 15, 6, cream);
  g.set(0, 15, 7, dark); // nose
  g.box(-1, 13, 6, 1, 14, 6, 0xd94b58); // happy open smile
  g.box(-5, 15, 5, -2, 17, 5, dark);
  g.box(2, 15, 5, 5, 17, 5, dark);
  g.set(-4, 16, 6, eye); g.set(-3, 17, 6, eye);
  g.set(4, 16, 6, eye);  g.set(3, 17, 6, eye);
  // Iconic bright green voxel leaf perched on head!
  g.box(-2, 20, 0, 2, 20, 3, leaf);
  g.box(-1, 21, 1, 2, 21, 2, 0x72db52);
  g.set(0, 20, -1, 0x3a8c28);
}

function sculptLanternSpirit(g) {
  const red = 0xf53d22;
  const orangeGlow = 0xff6f29;
  const darkCap = 0x2e1710;
  const whiteGlow = 0xfff8e6;
  const pupil = 0x1a0c08;

  // Tiny stubby black legs
  g.box(-3, 0, -1, -1, 2, 1, darkCap);
  g.box(1, 0, -1, 3, 2, 1, darkCap);
  // Bottom cap
  g.box(-4, 3, -4, 4, 3, 4, darkCap);
  // Ribbed rounded glowing red paper lantern body (matching concept_01!)
  g.ellipsoid(0, 8, 0, 5.2, 4.6, 5.2, red, true);
  // Bright glowing orange ribs
  for (const y of [6, 8, 10]) {
    for (let x = -5; x <= 5; x++) {
      for (let z = -5; z <= 5; z++) {
        if (g.has(x, y, z) && (Math.abs(x) >= 4 || Math.abs(z) >= 4)) {
          g.set(x, y, z, orangeGlow, true);
        }
      }
    }
  }
  // Top cap + arched wire handle
  g.box(-4, 13, -4, 4, 13, 4, darkCap);
  g.box(-2, 14, 0, -2, 16, 0, darkCap);
  g.box(2, 14, 0, 2, 16, 0, darkCap);
  g.box(-2, 16, 0, 2, 16, 0, darkCap);
  // Crisp cute giant single eye on front!
  g.box(-2, 7, 5, 2, 10, 5, whiteGlow, true);
  g.box(-3, 8, 5, 3, 9, 5, whiteGlow, true);
  g.box(-1, 8, 6, 1, 9, 6, pupil, false);
}

function sculptYukiOnna(g) {
  const kimono = 0xf2f7ff;
  const kimonoShade = 0xdbe9fc;
  const obi = 0x5c96e0;
  const hair = 0x8cc8ff;
  const hairLight = 0xb5dfff;
  const skin = 0xfdf0f5;
  const eye = 0x243454;
  const blush = 0xffa6c9;
  const iceGlow = 0xc2f6ff;

  // Flowing white kimono robe & wide flared sleeves (concept_02!)
  g.box(-4, 0, -3, 4, 11, 3, kimono);
  g.box(-5, 0, -3, 5, 4, 3, kimonoShade);
  g.box(-4, 7, -3, 4, 9, 4, obi);
  // Wide draping kimono sleeves
  g.box(-7, 5, -2, -5, 11, 2, kimono);
  g.box(5, 5, -2, 7, 11, 2, kimono);
  g.set(-7, 7, 2, skin);
  g.set(7, 7, 2, skin);
  // Delicate voxel head + long layered ice-blue voxel hair
  g.box(-4, 12, -3, 4, 18, 4, skin);
  // Hair crown, back curtain & side locks
  g.box(-5, 18, -4, 5, 20, 4, hair);
  g.box(-4, 20, -3, 4, 21, 3, hairLight);
  g.box(-5, 11, -5, 5, 18, -3, hair);
  g.box(-5, 12, -3, -4, 18, 3, hairLight);
  g.box(4, 12, -3, 5, 18, 3, hairLight);
  // Bangs
  g.box(-4, 17, 4, 4, 18, 4, hairLight);
  g.clear(0, 17, 4);
  // Glowing voxel snowflake hair clip on side!
  g.box(4, 19, 2, 6, 21, 4, iceGlow, true);
  // Smiling curved eyes + blush
  g.set(-3, 15, 5, eye); g.set(-2, 16, 5, eye); g.set(-1, 15, 5, eye);
  g.set(1, 15, 5, eye);  g.set(2, 16, 5, eye);  g.set(3, 15, 5, eye);
  g.set(-3, 14, 5, blush);
  g.set(3, 14, 5, blush);
}

function sculptInariFox(g) {
  const white = 0xfffaf2;
  const cream = 0xf2e6d5;
  const red = 0xd62822;
  const eye = 0x261210;

  // Slender legs
  g.box(-3, 0, -2, -1, 4, 2, white);
  g.box(1, 0, -2, 3, 4, 2, white);
  // Graceful white fox body + vibrant crimson shrine scarf (concept_02!)
  g.box(-4, 5, -3, 4, 11, 3, white);
  g.box(-3, 6, 3, 3, 10, 4, cream);
  g.box(-5, 11, -4, 5, 13, 4, red);
  g.box(1, 7, 4, 3, 11, 5, red); // hanging scarf tail
  // Arms
  g.box(-6, 6, -1, -4, 10, 2, white);
  g.box(4, 6, -1, 6, 10, 2, white);
  // Fluffy white fox head with cheek tufts & snout
  g.box(-5, 14, -4, 5, 20, 4, white);
  g.box(-6, 14, -2, 6, 17, 3, white); // fluffy cheeks
  g.box(-2, 14, 4, 2, 16, 6, white);  // fox snout
  g.set(0, 16, 7, eye); // cute dark nose
  // Tall pointy fox ears with red inner trim
  g.box(-5, 21, -2, -2, 23, 1, white);
  g.box(-4, 24, -1, -3, 25, 1, white);
  g.box(-4, 21, 1, -3, 23, 1, red);
  g.box(2, 21, -2, 5, 23, 1, white);
  g.box(3, 24, -1, 4, 25, 1, white);
  g.box(3, 21, 1, 4, 23, 1, red);
  // Happy curved eyes
  g.set(-3, 17, 5, eye); g.set(-2, 18, 5, eye);
  g.set(3, 17, 5, eye);  g.set(2, 18, 5, eye);
  // Three voluminous stepped fluffy tails fanning out behind!
  g.ellipsoid(0, 9, -7, 2.5, 3.2, 4.2, white);
  g.ellipsoid(-4, 8, -6, 2.2, 2.8, 3.8, cream);
  g.ellipsoid(4, 8, -6, 2.2, 2.8, 3.8, cream);
  g.box(-1, 11, -11, 1, 12, -9, red);
}

function sculptSootSprite(g) {
  const black = 0x1b1822;
  const fuzzy = 0x262130;
  // Fluffy spiky voxel soot ball matching concept_01 & 03!
  g.ellipsoid(0, 5, 0, 4.4, 4.2, 4.2, black);
  // Spiky fuzzy tufts sticking out around silhouette
  const spikes = [
    [-5, 5, 0], [5, 5, 0], [0, 10, 0], [-3, 9, 1], [3, 9, -1],
    [-4, 7, -3], [4, 7, -3], [-4, 3, 2], [4, 3, 2], [0, 6, -5],
  ];
  for (const [sx, sy, sz] of spikes) g.set(sx, sy, sz, fuzzy);
  // Tiny legs
  g.box(-2, 0, 0, -2, 1, 0, black);
  g.box(2, 0, 0, 2, 1, 0, black);
  // Huge expressive white voxel eyes!
  g.box(-3, 5, 4, -1, 7, 4, 0xffffff, true);
  g.box(1, 5, 4, 3, 7, 4, 0xffffff, true);
  g.set(-2, 6, 5, 0x0d0b12);
  g.set(2, 6, 5, 0x0d0b12);
}

function sculptFrogAttendant(g) {
  const green = 0x67c437;
  const darkGreen = 0x459122;
  const apron = 0xfaf2e3;
  const mouth = 0xd9414e;
  const eye = 0x1a1512;

  // Feet
  g.box(-4, 0, -2, -2, 2, 3, darkGreen);
  g.box(2, 0, -2, 4, 2, 3, darkGreen);
  // Plump frog torso + bathhouse apron (concept_02 & 03!)
  g.box(-5, 3, -3, 5, 10, 3, green);
  g.box(-4, 2, 3, 4, 9, 4, apron);
  g.box(-5, 6, -4, 5, 6, 4, apron); // apron tie
  // Wide frog head + raised frog eyes on top!
  g.box(-6, 11, -4, 6, 16, 4, green);
  g.box(-5, 17, -1, -2, 19, 2, green);
  g.box(2, 17, -1, 5, 19, 2, green);
  g.set(-4, 18, 3, eye); g.set(-3, 18, 3, eye);
  g.set(3, 18, 3, eye);  g.set(4, 18, 3, eye);
  // Cheerful wide smiling frog mouth!
  g.box(-3, 12, 5, 3, 13, 5, mouth);
  g.box(-4, 13, 4, 4, 13, 5, mouth);
  // Left waving arm
  g.box(-8, 7, -1, -6, 10, 2, green);
}

function sculptFoxClerk(g) {
  const orange = 0xe87822;
  const orangeLight = 0xff9a42;
  const cream = 0xfff3de;
  const navy = 0x25376b;
  const dark = 0x261812;
  const glass = 0x221b18;

  // Navy kimono vest torso (concept_03!)
  g.box(-5, 0, -3, 5, 10, 3, navy);
  g.box(-2, 2, 3, 2, 10, 4, cream);
  g.box(-7, 3, -1, -5, 9, 2, cream);
  g.box(5, 3, -1, 7, 9, 2, cream);
  // Big fluffy sculpted orange fox head
  g.box(-6, 11, -4, 6, 18, 4, orange);
  g.box(-7, 11, -2, 7, 15, 3, orangeLight);
  g.box(-5, 11, 4, 5, 13, 5, cream); // white cheeks & chin
  g.box(-2, 12, 5, 2, 14, 6, cream); // muzzle
  g.set(0, 14, 7, dark);
  g.box(-1, 11, 6, 1, 12, 6, 0xd63e4a); // cheerful open smile
  // Tall orange fox ears with dark tips
  g.box(-6, 19, -2, -2, 22, 1, orange);
  g.box(-5, 23, -1, -3, 24, 1, dark);
  g.box(-5, 19, 1, -3, 21, 1, cream);
  g.box(2, 19, -2, 6, 22, 1, orange);
  g.box(3, 23, -1, 5, 24, 1, dark);
  g.box(3, 19, 1, 5, 21, 1, cream);
  // Cute round voxel spectacles!
  g.box(-4, 14, 5, -2, 16, 5, glass);
  g.box(2, 14, 5, 4, 16, 5, glass);
  g.set(-3, 15, 5, 0xffffff);
  g.set(3, 15, 5, 0xffffff);
  g.set(-3, 15, 6, dark);
  g.set(3, 15, 6, dark);
  g.box(-1, 15, 5, 1, 15, 5, glass); // nose bridge
  // Fluffy tail behind
  g.ellipsoid(0, 5, -6, 2.5, 2.5, 3.8, orange);
  g.box(-2, 5, -10, 2, 7, -8, cream);
}

export function buildYokaiMesh(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  let headHeight = 1.65;
  const extras = {};

  if (kind === 'kappa') {
    body.add(compileVoxelCharacter(sculptKappa, 0.068));
    // Optional towel on head when soaking
    const tg = new VoxelGrid();
    tg.box(-3, 0, -2, 3, 1, 2, 0xffffff);
    const headTowel = tg.compile({ voxelSize: 0.068 });
    headTowel.position.set(0, 1.42, 0);
    headTowel.visible = false;
    body.add(headTowel);
    extras.headTowel = headTowel;
    headHeight = 1.68;
  } else if (kind === 'tanuki') {
    body.add(compileVoxelCharacter(sculptTanuki, 0.068));
    headHeight = 1.72;
  } else if (kind === 'lantern') {
    body.add(compileVoxelCharacter(sculptLanternSpirit, 0.068, { emissiveBoost: 1.55 }));
    const glow = new THREE.PointLight(0xff5420, 2.4, 4.2, 1.6);
    glow.position.set(0, 0.65, 0);
    body.add(glow);
    headHeight = 1.38;
  } else if (kind === 'yukionna') {
    body.add(compileVoxelCharacter(sculptYukiOnna, 0.068, { emissiveBoost: 1.65 }));
    const sparkles = new THREE.Group();
    const spGrid = new VoxelGrid();
    spGrid.set(0, 0, 0, 0x9ef4ff, true);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = spGrid.compile({ voxelSize: 0.085, emissiveBoost: 1.8 });
      sp.position.set(Math.cos(a) * 0.62, 0.55 + (i % 3) * 0.35, Math.sin(a) * 0.62);
      sparkles.add(sp);
    }
    body.add(sparkles);
    extras.sparkles = sparkles;
    headHeight = 1.72;
  } else if (kind === 'inari') {
    body.add(compileVoxelCharacter(sculptInariFox, 0.068));
    const aura = new THREE.PointLight(0xffd250, 3.2, 5.2, 1.5);
    aura.position.set(0, 1.25, 0);
    body.add(aura);
    headHeight = 1.95;
  }

  const bubble = createBubbleSprite();
  bubble.position.set(0, headHeight + 0.45, 0);
  root.add(bubble);

  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, headHeight + 0.2, 1.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, (headHeight + 0.2) / 2, 0);
  root.add(hitProxy);

  return { root, body, bubble, hitProxy, extras };
}

export function buildWorkerMesh(role) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const extras = {};

  if (role === 'soot') {
    body.add(compileVoxelCharacter(sculptSootSprite, 0.072, { emissiveBoost: 1.25 }));
    // Glowing HDR orange coal chunk held in front (matching concept_01 & 03!)
    const cg = new VoxelGrid();
    cg.box(-1, 0, -1, 1, 2, 1, 0xff6b1a, true);
    cg.set(0, 1, 1, 0xffcc33, true);
    const coal = cg.compile({ voxelSize: 0.08, emissiveBoost: 2.1 });
    coal.position.set(0, 0.24, 0.38);
    const coalLight = new THREE.PointLight(0xff6b18, 2.2, 3.8, 1.8);
    coalLight.position.set(0, 0.34, 0.42);
    coal.add(coalLight);
    body.add(coal);
    extras.coal = coal;
  } else if (role === 'frog') {
    body.add(compileVoxelCharacter(sculptFrogAttendant, 0.066));
    // Right arm holding sculpted wooden scrub brush!
    const armGroup = new THREE.Group();
    armGroup.position.set(0.42, 0.56, 0.06);
    const ag = new VoxelGrid();
    ag.box(0, -2, 0, 2, 1, 2, 0x67c437);
    ag.box(1, -1, 2, 1, 0, 7, 0x8f5324); // brush handle
    ag.box(0, -1, 7, 2, 0, 10, 0xbe7a3b); // brush back
    ag.box(0, -2, 7, 2, -2, 10, 0xf2e4c4); // brush bristles
    armGroup.add(ag.compile({ voxelSize: 0.066, centerX: false, centerZ: false, minYToZero: false }));
    body.add(armGroup);
    extras.rightArm = armGroup;
  } else if (role === 'foxClerk') {
    body.add(compileVoxelCharacter(sculptFoxClerk, 0.064));
  }

  return { root, body, extras };
}

import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';
import { createBubbleSprite } from './voxelBuilder.js';
import { createSoftGlowHalo } from './voxelArchitecture.js';

export const YOKAI_CATALOG = {
  kappa: {
    id: 'kappa',
    name: '河童',
    prefersCold: false,
    herbs: ['yuzu', 'mugwort'],
    snacks: ['milk', 'towel'],
    basePay: 12,
    leavesPuddle: true,
    fakeCoinChance: 0,
    vip: false,
    souvenir: { name: '🥒 小黄瓜盆景', buff: '河童留水渍几率减半', targetCount: 3 },
    bio: '头顶光滑小水碟的绿皮水妖，最爱柚子与清凉冷泉，走过木板总会滴答留水渍。',
  },
  tanuki: {
    id: 'tanuki',
    name: '贪吃狸猫',
    prefersCold: false,
    herbs: ['yuzu', 'sakura'],
    snacks: ['dango', 'towel'],
    basePay: 13,
    leavesPuddle: false,
    fakeCoinChance: 0.65,
    vip: false,
    souvenir: { name: '🍶 迷你陶酒壶', buff: '拆穿假钱奖励额外 +6 妖币', targetCount: 3 },
    bio: '圆滚滚爱吃三色团子的调皮狸猫，结账时总想拿头顶绿叶变假钱糊弄老板。',
  },
  lantern: {
    id: 'lantern',
    name: '提灯小鬼',
    prefersCold: false,
    herbs: ['mugwort', 'yuzu'],
    snacks: ['milk', 'towel'],
    basePay: 10,
    leavesPuddle: false,
    fakeCoinChance: 0,
    coldSensitive: true,
    vip: false,
    souvenir: { name: '🏮 发光小纸灯', buff: '锅炉掉温速度永久减缓 15%', targetCount: 3 },
    bio: '一蹦一跳的大眼红灯笼精，最怕水温变凉，泡完热汤最爱来一口冰牛奶。',
  },
  yukionna: {
    id: 'yukionna',
    name: '雪女',
    prefersCold: true,
    strictCold: true,
    herbs: ['sakura'],
    snacks: ['milk', 'matcha'],
    basePay: 17,
    leavesPuddle: false,
    fakeCoinChance: 0,
    vip: false,
    souvenir: { name: '❄️ 冰晶小风铃', buff: '排队客人耐心大幅提升', targetCount: 3 },
    bio: '伴着冰蓝雪花飘来的优雅雪女，只泡清凉冷泉池，最喜冰牛奶与现沏抹茶。',
  },
  inari: {
    id: 'inari',
    name: '稻荷狐神',
    prefersCold: false,
    herbs: ['sakura', 'elixir'],
    snacks: ['matcha', 'dango'],
    basePay: 32,
    leavesPuddle: false,
    fakeCoinChance: 0,
    vip: true,
    souvenir: { name: '⛩️ 朱红小鸟居', buff: '全店所有妖币收入永久 +8%', targetCount: 2 },
    bio: '雪白多尾的丰收神使，最爱樱花汤与现沏极品抹茶，满意后会降下招财祝福。',
  },
  rivergod: {
    id: 'rivergod',
    name: '淤泥河神',
    prefersCold: false,
    herbs: ['elixir'],
    snacks: [],
    basePay: 62,
    leavesPuddle: true,
    fakeCoinChance: 0,
    vip: true,
    boss: true,
    souvenir: { name: '💎 金色河神玉佩', buff: '搓澡刷池速度永久 +35%', targetCount: 1 },
    bio: '被人类垃圾淤泥缠身的古老河神！先投入「秘制神明汤」再左右狂刷搓澡，洗净瞬间蜕变金光水神撒下金币雨！',
  },
};

const _compiledCharCache = new Map();
let _cachedHeadTowel = null;
const _sharedGuestHitGeo = new THREE.BoxGeometry(1, 1, 1);
const _sharedInvisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });
function getHeadTowelClone() {
  if (!_cachedHeadTowel) {
    const tg = new VoxelGrid();
    tg.box(-3, 0, -2, 3, 1, 2, 0xffffff);
    _cachedHeadTowel = tg.compile({ voxelSize: 0.068 });
  }
  return _cachedHeadTowel.clone();
}
function compileVoxelCharacter(buildFn, voxelSize = 0.068, opts = {}) {
  const key = `${buildFn.name}_${voxelSize}_${opts.emissiveBoost ?? 1}`;
  let tpl = _compiledCharCache.get(key);
  if (!tpl) {
    const g = new VoxelGrid();
    buildFn(g);
    tpl = g.compile({ voxelSize, roughness: 0.72, jitter: 0.035, ...opts });
    _compiledCharCache.set(key, tpl);
  }
  return tpl.clone();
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

  g.box(-4, 0, -2, -2, 3, 2, skin);
  g.box(2, 0, -2, 4, 3, 2, skin);
  g.box(-5, 4, -3, 5, 10, 3, skin);
  g.box(-3, 4, 3, 3, 9, 4, skinLight);
  g.box(-4, 4, -5, 4, 10, -3, shell);
  g.box(-3, 5, -6, 3, 9, -5, hairDark);
  g.box(-7, 5, -1, -5, 9, 2, skin);
  g.box(5, 5, -1, 7, 9, 2, skin);
  g.box(-5, 11, -4, 5, 17, 4, skin);
  g.box(-6, 12, -3, 6, 16, 3, skin);
  g.box(-6, 17, -5, 6, 18, 5, hair);
  g.box(-7, 16, -4, -6, 17, 4, hairDark);
  g.box(6, 16, -4, 7, 17, 4, hairDark);
  g.box(-5, 16, -5, 5, 17, -5, hairDark);
  for (let x = -5; x <= 5; x++) {
    if (Math.abs(x) % 2 === 1) g.set(x, 16, 4, hair);
  }
  g.box(-4, 19, -3, 4, 19, 3, plate);
  g.box(-3, 20, -2, 3, 20, 2, 0xffffff);
  g.set(-3, 14, 5, eye); g.set(-2, 15, 5, eye); g.set(-1, 14, 5, eye);
  g.set(1, 14, 5, eye);  g.set(2, 15, 5, eye);  g.set(3, 14, 5, eye);
  g.box(-5, 12, 4, -4, 13, 5, blush);
  g.box(4, 12, 4, 5, 13, 5, blush);
  g.box(-2, 12, 5, 2, 13, 6, beak);
  g.box(-1, 12, 6, 1, 12, 6, eye);
}

function sculptTanuki(g) {
  const fur = 0xa66230;
  const furLight = 0xc47b40;
  const dark = 0x542c14;
  const cream = 0xf4e0be;
  const leaf = 0x52c43a;
  const eye = 0x1a100a;
  const wood = 0xbe7a3c;

  g.box(-4, 0, -2, -2, 2, 2, dark);
  g.box(2, 0, -2, 4, 2, 2, dark);
  g.box(-6, 3, -5, 6, 11, 4, fur);
  g.box(-5, 2, -4, 5, 12, 5, furLight);
  g.box(-4, 3, 4, 4, 10, 6, cream);
  g.box(-3, 4, 6, 3, 9, 6, cream);
  g.box(-8, 6, -1, -6, 10, 2, dark);
  g.box(6, 6, -1, 8, 10, 2, dark);
  g.box(6, 3, 2, 10, 7, 6, wood);
  g.clearBox(7, 5, 3, 9, 7, 5);
  g.box(6, 4, 2, 10, 4, 6, 0x804b1e);
  g.box(-3, 3, -9, 3, 7, -5, fur);
  g.box(-3, 4, -10, 3, 6, -8, dark);
  g.box(-2, 4, -11, 2, 6, -10, furLight);
  g.box(-6, 12, -4, 6, 19, 5, furLight);
  g.box(-7, 13, -3, 7, 18, 4, fur);
  g.box(-6, 19, -2, -4, 21, 1, dark);
  g.set(-5, 20, 1, cream);
  g.box(4, 19, -2, 6, 21, 1, dark);
  g.set(5, 20, 1, cream);
  g.box(-3, 13, 5, 3, 15, 6, cream);
  g.set(0, 15, 7, dark);
  g.box(-1, 13, 6, 1, 14, 6, 0xd94b58);
  g.box(-5, 15, 5, -2, 17, 5, dark);
  g.box(2, 15, 5, 5, 17, 5, dark);
  g.set(-4, 16, 6, eye); g.set(-3, 17, 6, eye);
  g.set(4, 16, 6, eye);  g.set(3, 17, 6, eye);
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

  g.box(-3, 0, -1, -1, 2, 1, darkCap);
  g.box(1, 0, -1, 3, 2, 1, darkCap);
  g.box(-4, 3, -4, 4, 3, 4, darkCap);
  g.ellipsoid(0, 8, 0, 5.2, 4.6, 5.2, red, true);
  for (const y of [6, 8, 10]) {
    for (let x = -5; x <= 5; x++) {
      for (let z = -5; z <= 5; z++) {
        if (g.has(x, y, z) && (Math.abs(x) >= 4 || Math.abs(z) >= 4)) {
          g.set(x, y, z, orangeGlow, true);
        }
      }
    }
  }
  g.box(-4, 13, -4, 4, 13, 4, darkCap);
  g.box(-2, 14, 0, -2, 16, 0, darkCap);
  g.box(2, 14, 0, 2, 16, 0, darkCap);
  g.box(-2, 16, 0, 2, 16, 0, darkCap);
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

  g.box(-4, 0, -3, 4, 11, 3, kimono);
  g.box(-5, 0, -3, 5, 4, 3, kimonoShade);
  g.box(-4, 7, -3, 4, 9, 4, obi);
  g.box(-7, 5, -2, -5, 11, 2, kimono);
  g.box(5, 5, -2, 7, 11, 2, kimono);
  g.set(-7, 7, 2, skin);
  g.set(7, 7, 2, skin);
  g.box(-4, 12, -3, 4, 18, 4, skin);
  g.box(-5, 18, -4, 5, 20, 4, hair);
  g.box(-4, 20, -3, 4, 21, 3, hairLight);
  g.box(-5, 11, -5, 5, 18, -3, hair);
  g.box(-5, 12, -3, -4, 18, 3, hairLight);
  g.box(4, 12, -3, 5, 18, 3, hairLight);
  g.box(-4, 17, 4, 4, 18, 4, hairLight);
  g.clear(0, 17, 4);
  g.box(4, 19, 2, 6, 21, 4, iceGlow, true);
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

  g.box(-3, 0, -2, -1, 4, 2, white);
  g.box(1, 0, -2, 3, 4, 2, white);
  g.box(-4, 5, -3, 4, 11, 3, white);
  g.box(-3, 6, 3, 3, 10, 4, cream);
  g.box(-5, 11, -4, 5, 13, 4, red);
  g.box(1, 7, 4, 3, 11, 5, red);
  g.box(-6, 6, -1, -4, 10, 2, white);
  g.box(4, 6, -1, 6, 10, 2, white);
  g.box(-5, 14, -4, 5, 20, 4, white);
  g.box(-6, 14, -2, 6, 17, 3, white);
  g.box(-2, 14, 4, 2, 16, 6, white);
  g.set(0, 16, 7, eye);
  g.box(-5, 21, -2, -2, 23, 1, white);
  g.box(-4, 24, -1, -3, 25, 1, white);
  g.box(-4, 21, 1, -3, 23, 1, red);
  g.box(2, 21, -2, 5, 23, 1, white);
  g.box(3, 24, -1, 4, 25, 1, white);
  g.box(3, 21, 1, 4, 23, 1, red);
  g.set(-3, 17, 5, eye); g.set(-2, 18, 5, eye);
  g.set(3, 17, 5, eye);  g.set(2, 18, 5, eye);
  g.ellipsoid(0, 9, -7, 2.5, 3.2, 4.2, white);
  g.ellipsoid(-4, 8, -6, 2.2, 2.8, 3.8, cream);
  g.ellipsoid(4, 8, -6, 2.2, 2.8, 3.8, cream);
  g.box(-1, 11, -11, 1, 12, -9, red);
}

/**
 * BOSS Form 1: Towering Dripping Mud River God (淤泥河神 — 致敬经典名场面!)
 */
function sculptMudRiverGod(g) {
  const mudDark = 0x3b3123;
  const mudMid = 0x524530;
  const mudSlime = 0x45522c;
  const weed = 0x2f4d26;
  const junk = 0x736b63;
  const glowEye = 0xffc83d;

  // Massive oozing mud mound base
  g.ellipsoid(0, 5, 0, 8.2, 6.2, 7.6, mudDark);
  g.ellipsoid(0, 11, 0, 7.0, 5.8, 6.5, mudMid);
  g.ellipsoid(0, 17, 0, 5.6, 4.6, 5.4, mudDark);
  // Dripping mud tendrils & clinging river weeds + rusty bike-handle debris
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dx = Math.round(Math.cos(a) * 6.8);
    const dz = Math.round(Math.sin(a) * 6.5);
    g.box(dx - 1, 0, dz - 1, dx + 1, 6 + (i % 4), dz + 1, i % 2 ? mudSlime : mudDark);
  }
  g.box(-7, 13, 2, -4, 15, 5, weed);
  g.box(4, 15, -3, 7, 19, 1, weed);
  g.box(5, 11, 3, 8, 12, 4, junk); // little stuck rusty metal bar!
  // Heavy drooping mud brow & weary glowing amber eyes
  g.box(-5, 17, 4, 5, 18, 6, mudMid);
  g.box(-4, 15, 6, -2, 16, 6, glowEye, true);
  g.box(2, 15, 6, 4, 16, 6, glowEye, true);
  g.box(-3, 12, 6, 3, 13, 6, 0x211b12); // weary grumbling mouth
}

/**
 * BOSS Form 2: Radiant Purified Golden White-Bearded River Spirit (洗净蜕变的金光河神!)
 */
function sculptPurifiedRiverGod(g) {
  const robeWhite = 0xfffaf0;
  const robeGold = 0xffcf40;
  const jade = 0x3ed9c2;
  const skin = 0xffe4c4;
  const beard = 0xffffff;
  const eye = 0x261610;

  // Flowing luminous white & gold deity robes
  g.box(-6, 0, -4, 6, 13, 4, robeWhite);
  g.box(-6, 0, -4, 6, 2, 4, robeGold, true);
  g.box(-5, 8, -4, 5, 10, 5, jade, true); // jade sash
  g.box(-9, 6, -2, -6, 13, 3, robeWhite);
  g.box(6, 6, -2, 9, 13, 3, robeWhite);
  // Wise joyful elder deity head + flowing long white beard & golden crown halo!
  g.box(-5, 14, -4, 5, 21, 4, skin);
  g.box(-6, 21, -4, 6, 22, 4, beard);
  g.box(-4, 23, -3, 4, 24, 3, robeGold, true); // golden water-spirit crown
  // Majestic long flowing white mustache & beard
  g.box(-4, 10, 4, 4, 15, 6, beard);
  g.box(-3, 7, 4, 3, 10, 5, beard);
  // Joyful crescent eyes & rosy cheeks
  g.set(-3, 18, 5, eye); g.set(-2, 19, 5, eye); g.set(-1, 18, 5, eye);
  g.set(1, 18, 5, eye);  g.set(2, 19, 5, eye);  g.set(3, 18, 5, eye);
  g.set(-4, 17, 5, 0xff9eb5); g.set(4, 17, 5, 0xff9eb5);
}

function sculptSootSprite(g) {
  const black = 0x1b1822;
  const fuzzy = 0x262130;
  g.ellipsoid(0, 5, 0, 4.4, 4.2, 4.2, black);
  const spikes = [
    [-5, 5, 0], [5, 5, 0], [0, 10, 0], [-3, 9, 1], [3, 9, -1],
    [-4, 7, -3], [4, 7, -3], [-4, 3, 2], [4, 3, 2], [0, 6, -5],
  ];
  for (const [sx, sy, sz] of spikes) g.set(sx, sy, sz, fuzzy);
  g.box(-2, 0, 0, -2, 1, 0, black);
  g.box(2, 0, 0, 2, 1, 0, black);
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

  g.box(-4, 0, -2, -2, 2, 3, darkGreen);
  g.box(2, 0, -2, 4, 2, 3, darkGreen);
  g.box(-5, 3, -3, 5, 10, 3, green);
  g.box(-4, 2, 3, 4, 9, 4, apron);
  g.box(-5, 6, -4, 5, 6, 4, apron);
  g.box(-6, 11, -4, 6, 16, 4, green);
  g.box(-5, 17, -1, -2, 19, 2, green);
  g.box(2, 17, -1, 5, 19, 2, green);
  g.set(-4, 18, 3, eye); g.set(-3, 18, 3, eye);
  g.set(3, 18, 3, eye);  g.set(4, 18, 3, eye);
  g.box(-3, 12, 5, 3, 13, 5, mouth);
  g.box(-4, 13, 4, 4, 13, 5, mouth);
  g.box(-8, 7, -1, -6, 10, 2, green);
}

function sculptFoxClerk(g) {
  const orange = 0xe87822;
  const orangeLight = 0xff9a42;
  const cream = 0xfff3de;
  const navy = 0x25376b;
  const dark = 0x261812;
  const glass = 0x221b18;

  g.box(-5, 0, -3, 5, 10, 3, navy);
  g.box(-2, 2, 3, 2, 10, 4, cream);
  g.box(-7, 3, -1, -5, 9, 2, cream);
  g.box(5, 3, -1, 7, 9, 2, cream);
  g.box(-6, 11, -4, 6, 18, 4, orange);
  g.box(-7, 11, -2, 7, 15, 3, orangeLight);
  g.box(-5, 11, 4, 5, 13, 5, cream);
  g.box(-2, 12, 5, 2, 14, 6, cream);
  g.set(0, 14, 7, dark);
  g.box(-1, 11, 6, 1, 12, 6, 0xd63e4a);
  g.box(-6, 19, -2, -2, 22, 1, orange);
  g.box(-5, 23, -1, -3, 24, 1, dark);
  g.box(-5, 19, 1, -3, 21, 1, cream);
  g.box(2, 19, -2, 6, 22, 1, orange);
  g.box(3, 23, -1, 5, 24, 1, dark);
  g.box(3, 19, 1, 5, 21, 1, cream);
  g.box(-4, 14, 5, -2, 16, 5, glass);
  g.box(2, 14, 5, 4, 16, 5, glass);
  g.set(-3, 15, 5, 0xffffff);
  g.set(3, 15, 5, 0xffffff);
  g.set(-3, 15, 6, dark);
  g.set(3, 15, 6, dark);
  g.box(-1, 15, 5, 1, 15, 5, glass);
  g.ellipsoid(0, 5, -6, 2.5, 2.5, 3.8, orange);
  g.box(-2, 5, -10, 2, 7, -8, cream);
}

/**
 * 2F Master Chef: Kappa Chef in crisp white jacket & tall chef toque! (二楼河童大厨)
 */
function sculptKappaChef(g) {
  const green = 0x5ab844;
  const darkGreen = 0x3b852a;
  const white = 0xfffaf2;
  const redScarf = 0xd93626;
  const beak = 0xf2b530;
  const eye = 0x1a1410;

  // Feet & crisp white chef uniform jacket + red neckerchief
  g.box(-4, 0, -2, -2, 2, 2, darkGreen);
  g.box(2, 0, -2, 4, 2, 2, darkGreen);
  g.box(-5, 3, -3, 5, 11, 3, white);
  g.box(-5, 3, -4, 5, 10, -3, darkGreen); // little shell peeking out back
  g.box(-4, 10, 3, 4, 11, 4, redScarf);
  g.set(0, 8, 4, 0x2a1f1b); g.set(0, 6, 4, 0x2a1f1b); // chef buttons
  g.box(-7, 5, -1, -5, 10, 2, white);
  g.box(5, 5, -1, 7, 10, 2, white);
  // Happy kappa head + beak + tall puffy white chef toque hat!
  g.box(-5, 12, -4, 5, 18, 4, green);
  g.box(-2, 13, 4, 2, 15, 6, beak);
  g.set(-3, 16, 5, eye); g.set(3, 16, 5, eye);
  g.set(-4, 15, 5, 0xff94a8); g.set(4, 15, 5, 0xff94a8);
  g.box(-5, 19, -4, 5, 20, 4, white);
  g.ellipsoid(0, 23, 0, 5.2, 3.2, 4.6, white);
}

/**
 * 2F Agile Server: Calico Cat-Girl Waitress in red kimono apron with tray! (二楼三花猫娘传菜员)
 */
function sculptCatWaiter(g, opts = {}) {
  const cream = opts.cream ?? 0xfff5e4;
  const patch1 = opts.patch1 ?? 0xe8832c;
  const patch2 = opts.patch2 ?? 0x2c201b;
  const kimono = opts.kimono ?? 0xc9342b;
  const apron = opts.apron ?? 0xfffaf0;
  const eye = opts.eye ?? 0x2c201b;
  const eyeEmissive = Boolean(opts.eyeEmissive);
  const pink = 0xff9eb5;

  // Kimono + crisp waitress/washer apron
  g.box(-4, 0, -3, 4, 10, 3, kimono);
  g.box(-3, 1, 3, 3, 9, 4, apron);
  g.box(-5, 6, -4, 5, 7, 4, apron);
  g.box(-7, 4, -1, -5, 9, 2, kimono);
  g.box(5, 4, -1, 7, 9, 2, kimono);
  // Cute round cat head + pointy ears + twitching tail
  g.box(-5, 11, -4, 5, 18, 4, cream);
  g.box(-5, 15, -4, -1, 18, 4, patch1);
  g.box(2, 15, -3, 5, 18, 2, patch2);
  g.box(-5, 19, -1, -2, 22, 1, patch1);
  g.box(2, 19, -1, 5, 22, 1, patch2);
  g.set(-4, 20, 2, pink); g.set(4, 20, 2, pink);
  g.set(-3, 14, 5, eye, eyeEmissive); g.set(3, 14, 5, eye, eyeEmissive);
  g.set(0, 13, 5, pink);
  g.set(-4, 13, 5, pink); g.set(4, 13, 5, pink);
  g.box(-1, 4, -6, 1, 10, -4, patch1);
  g.box(-1, 10, -7, 1, 12, -5, cream);
}

function sculptTanukiPorter(g) {
  const fur = 0xb87a3d;
  const dark = 0x452815;
  const belly = 0xf0deb8;
  const apron = 0x3b7d38;
  const white = 0xfff8eb;
  g.box(-5, 0, -4, 5, 10, 4, apron);
  g.box(-3, 1, 4, 3, 8, 4, white);
  g.box(-7, 4, -1, -5, 9, 2, fur);
  g.box(5, 4, -1, 7, 9, 2, fur);
  g.box(-5, 11, -4, 5, 18, 4, fur);
  g.box(-4, 14, 4, -1, 16, 4, dark);
  g.box(1, 14, 4, 4, 16, 4, dark);
  g.set(-2, 15, 5, 0xffffff, true); g.set(2, 15, 5, 0xffffff, true);
  g.box(-1, 12, 4, 1, 13, 5, belly);
  g.set(0, 13, 5, 0x1e130c);
  g.box(-5, 19, -1, -3, 21, 1, dark);
  g.box(3, 19, -1, 5, 21, 1, dark);
  g.box(-2, 2, -8, 2, 7, -4, fur);
  g.box(-2, 4, -8, 2, 5, -5, dark);
}

function sculptYukiAttendant(g) {
  const skin = 0xf2faff;
  const hair = 0x263554;
  const kimono = 0x82d0ff;
  const sash = 0xffffff;
  g.box(-4, 0, -3, 4, 11, 3, kimono);
  g.box(-4, 5, -4, 4, 7, 4, sash);
  g.box(-7, 4, -1, -5, 9, 2, kimono);
  g.box(5, 4, -1, 7, 9, 2, kimono);
  g.box(-5, 11, -4, 5, 18, 4, skin);
  g.box(-6, 10, -5, 6, 19, -2, hair);
  g.box(-6, 17, -4, 6, 20, 4, hair);
  g.set(-2, 15, 5, 0x2e82e0, true); g.set(2, 15, 5, 0x2e82e0, true);
  g.set(-4, 13, 5, 0xff9ec2); g.set(4, 13, 5, 0xff9ec2);
  g.set(0, 21, 1, 0xa8f5ff, true);
}

function sculptDarumaBouncer(g) {
  const red = 0xd62920;
  const gold = 0xf5c23b;
  const face = 0xfff0d4;
  const ink = 0x1e130c;
  g.ellipsoid(0, 9, 0, 6.4, 8.6, 5.8, red);
  g.box(-4, 10, 3, 4, 15, 6, face);
  g.box(-4, 14, 6, -1, 14, 6, ink);
  g.box(1, 14, 6, 4, 14, 6, ink);
  g.set(-2, 12, 6, ink); g.set(2, 12, 6, ink);
  g.box(-3, 4, 5, 3, 6, 6, gold, true);
  g.box(-1, 2, 5, 1, 3, 6, gold, true);
  g.box(-3, 18, -2, 3, 19, 2, gold, true);
}

function sculptShibaGrill(g) {
  const fur = 0xe88a35;
  const cream = 0xfff5de;
  const coat = 0x2c2220;
  const red = 0xd92b1e;
  const dark = 0x1e130c;
  g.box(-5, 0, -3, 5, 11, 3, coat);
  g.box(-1, 2, 3, 1, 10, 4, red);
  g.box(-7, 5, -1, -5, 10, 2, coat);
  g.box(5, 5, -1, 7, 10, 2, coat);
  g.box(-5, 12, -4, 5, 19, 4, fur);
  g.box(-3, 12, 4, 3, 15, 5, cream);
  g.box(-5, 17, -5, 5, 18, 5, red); // chef hachimaki headband!
  g.box(-5, 19, -1, -2, 22, 1, fur);
  g.box(2, 19, -1, 5, 22, 1, fur);
  g.set(-3, 16, 5, dark); g.set(3, 16, 5, dark);
  g.set(0, 14, 6, dark);
  g.box(-1, 5, -6, 1, 10, -4, fur);
}

function sculptOwlSushi(g) {
  const feather = 0x4e5c82;
  const coat = 0x22293d;
  const white = 0xf5f5f5;
  const gold = 0xffcf45;
  const beak = 0xe69524;
  g.box(-5, 0, -3, 5, 11, 3, coat);
  g.box(-3, 2, 3, 3, 10, 4, white);
  g.box(-7, 5, -1, -5, 10, 2, coat);
  g.box(5, 5, -1, 7, 10, 2, coat);
  g.box(-5, 12, -4, 5, 19, 4, feather);
  g.box(-5, 17, -5, 5, 18, 5, white); // white sushi master headband
  g.box(-5, 20, -1, -3, 22, 1, feather);
  g.box(3, 20, -1, 5, 22, 1, feather);
  g.box(-4, 14, 4, -2, 16, 5, gold, true);
  g.box(2, 14, 4, 4, 16, 5, gold, true);
  g.set(-3, 15, 5, 0x1a120d); g.set(3, 15, 5, 0x1a120d);
  g.box(-1, 12, 4, 1, 14, 6, beak);
}

export function buildYokaiMesh(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  let headHeight = 1.65;
  const extras = {};

  if (kind === 'kappa') {
    body.add(compileVoxelCharacter(sculptKappa, 0.068));
    const headTowel = getHeadTowelClone();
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
    const glow = createSoftGlowHalo(1.65, 0.46, 0xff5e24);
    glow.position.set(0, 0.72, 0);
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
    const aura = createSoftGlowHalo(2.3, 0.44, 0xffd250);
    aura.position.set(0, 1.25, 0);
    body.add(aura);
    headHeight = 1.95;
  } else if (kind === 'rivergod') {
    const mudForm = compileVoxelCharacter(sculptMudRiverGod, 0.085, { emissiveBoost: 1.6 });
    const pureForm = compileVoxelCharacter(sculptPurifiedRiverGod, 0.082, { emissiveBoost: 1.6 });
    pureForm.visible = false;
    const pureAura = createSoftGlowHalo(3.1, 0.52, 0xffd64d);
    pureAura.position.set(0, 1.4, 0);
    pureForm.add(pureAura);
    body.add(mudForm, pureForm);
    extras.mudForm = mudForm;
    extras.pureForm = pureForm;
    headHeight = 2.25;
  }

  const bubble = createBubbleSprite();
  bubble.position.set(0, headHeight + 0.48, 0);
  root.add(bubble);

  const hitProxy = new THREE.Mesh(_sharedGuestHitGeo, _sharedInvisibleHitMat);
  const hw = kind === 'rivergod' ? 1.65 : 1.1;
  hitProxy.scale.set(hw, headHeight + 0.25, hw);
  hitProxy.position.set(0, (headHeight + 0.25) / 2, 0);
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
    const cg = new VoxelGrid();
    cg.box(-1, 0, -1, 1, 2, 1, 0xff6b1a, true);
    cg.set(0, 1, 1, 0xffcc33, true);
    const coal = cg.compile({ voxelSize: 0.08, emissiveBoost: 2.1 });
    coal.position.set(0, 0.24, 0.38);
    const coalGlow = createSoftGlowHalo(0.95, 0.42, 0xff6b18);
    coalGlow.position.set(0, 0.14, 0.06);
    coal.add(coalGlow);
    body.add(coal);
    extras.coal = coal;
  } else if (role === 'frog') {
    body.add(compileVoxelCharacter(sculptFrogAttendant, 0.066));
    const armGroup = new THREE.Group();
    armGroup.position.set(0.42, 0.56, 0.06);
    const ag = new VoxelGrid();
    ag.box(0, -2, 0, 2, 1, 2, 0x67c437);
    ag.box(1, -1, 2, 1, 0, 7, 0x8f5324);
    ag.box(0, -1, 7, 2, 0, 10, 0xbe7a3b);
    ag.box(0, -2, 7, 2, -2, 10, 0xf2e4c4);
    armGroup.add(ag.compile({ voxelSize: 0.066, centerX: false, centerZ: false, minYToZero: false }));
    body.add(armGroup);
    extras.rightArm = armGroup;
  } else if (role === 'foxClerk') {
    body.add(compileVoxelCharacter(sculptFoxClerk, 0.064));
  } else if (role === 'tanukiPorter') {
    body.add(compileVoxelCharacter(sculptTanukiPorter, 0.064));
    const tg = new VoxelGrid();
    tg.box(-4, 0, -3, 4, 1, 3, 0x7d431e);
    tg.box(-2, 2, -1, 0, 4, 1, 0x73bf43, true);
    tg.box(1, 2, -1, 3, 4, 1, 0xfff5e4);
    const tray = tg.compile({ voxelSize: 0.055, emissiveBoost: 1.2 });
    tray.position.set(0, 0.56, 0.42);
    body.add(tray);
    extras.tray = tray;
  } else if (role === 'yukiAttendant') {
    body.add(compileVoxelCharacter(sculptYukiAttendant, 0.062, { emissiveBoost: 1.45 }));
  } else if (role === 'darumaBouncer') {
    body.add(compileVoxelCharacter(sculptDarumaBouncer, 0.064, { emissiveBoost: 1.2 }));
  } else if (role === 'chef' || role === 'shibaGrill' || role === 'owlSushi') {
    if (role === 'chef') body.add(compileVoxelCharacter(sculptKappaChef, 0.064));
    else if (role === 'shibaGrill') body.add(compileVoxelCharacter(sculptShibaGrill, 0.064));
    else body.add(compileVoxelCharacter(sculptOwlSushi, 0.064, { emissiveBoost: 1.25 }));
    const armGroup = new THREE.Group();
    armGroup.position.set(0.45, 0.56, 0.08);
    const lg = new VoxelGrid();
    lg.box(0, 0, 0, 1, 1, 6, 0x8f5324);
    lg.box(-1, -1, 6, 2, 1, 8, role === 'owlSushi' ? 0xe0ecf5 : 0xd4a438);
    armGroup.add(lg.compile({ voxelSize: 0.062, centerX: false, centerZ: false, minYToZero: false }));
    body.add(armGroup);
    extras.rightArm = armGroup;
  } else if (role === 'waiter' || role === 'blackCatWasher' || role === 'manekiHost') {
    if (role === 'waiter') {
      body.add(compileVoxelCharacter((g) => sculptCatWaiter(g), 0.064));
    } else if (role === 'blackCatWasher') {
      body.add(
        compileVoxelCharacter(
          (g) => sculptCatWaiter(g, {
            cream: 0x2d2830,
            patch1: 0x1e1a21,
            patch2: 0x3b3540,
            kimono: 0x29699e,
            apron: 0xb8f0ff,
            eye: 0x70f5d8,
            eyeEmissive: true,
          }),
          0.064,
          { emissiveBoost: 1.4 }
        )
      );
    } else {
      body.add(
        compileVoxelCharacter(
          (g) => sculptCatWaiter(g, {
            cream: 0xffb859,
            patch1: 0xe68422,
            patch2: 0xffcf78,
            kimono: 0xd93025,
            apron: 0xffe27a,
            eye: 0x24150e,
          }),
          0.064
        )
      );
    }
    // Red lacquer wooden serving tray held in front!
    const tg = new VoxelGrid();
    tg.box(-5, 0, -4, 5, 1, 4, role === 'blackCatWasher' ? 0x26547c : 0x991e1a);
    tg.box(-4, 1, -3, 4, 1, 3, role === 'blackCatWasher' ? 0x3c7ab0 : 0xb82e22);
    const tray = tg.compile({ voxelSize: 0.056 });
    tray.position.set(0, 0.56, 0.42);
    body.add(tray);
    extras.tray = tray;

    // Visible dirty bowl stack on tray when cat is carrying dirty dishes to the 2F Dishwashing Sink!
    const dbg = new VoxelGrid();
    dbg.box(-3, 0, -3, 3, 2, 3, 0xd4ccb8);
    dbg.box(-2, 2, -2, 2, 3, 2, 0x8f7c66);
    dbg.box(-2, 3, -2, 2, 5, 2, 0xe3dcc8);
    dbg.box(-1, 5, -1, 1, 6, 1, 0x7d6b56);
    const dirtyBowlsOnTray = dbg.compile({ voxelSize: 0.048 });
    dirtyBowlsOnTray.position.set(0, 0.12, 0);
    dirtyBowlsOnTray.visible = false;
    tray.add(dirtyBowlsOnTray);
    extras.dirtyBowlsOnTray = dirtyBowlsOnTray;
  }

  return { root, body, extras };
}

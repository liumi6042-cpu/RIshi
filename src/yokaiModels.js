import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';
import { createBubbleSprite, createContactShadow } from './voxelBuilder.js';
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

// Cache compiled micro-voxel templates so spawning guests/workers is instantaneous (0ms)!
const templateCache = new Map();
function getCachedVoxelModel(cacheKey, buildFn, voxelSize = 0.034, opts = {}) {
  if (!templateCache.has(cacheKey)) {
    const g = new VoxelGrid();
    buildFn(g);
    templateCache.set(cacheKey, g.compile({ voxelSize, roughness: 0.68, jitter: 0.028, ...opts }));
  }
  return templateCache.get(cacheKey).clone();
}

// Helper: Draw expressive glossy 2x2 micro-voxel eye with 1-voxel bright white catchlight!
function paintMicroEye(g, cx, cy, cz, eyeCol = 0x1d130e, sparkleCol = 0xffffff) {
  g.box(cx, cy, cz, cx + 1, cy + 1, cz, eyeCol);
  g.set(cx, cy + 1, cz, sparkleCol, true);
}

// ============================================================================
// MICRO-VOXEL SCULPTED YOKAI GUESTS (0.034m = 8x finer volume detail!)
// ============================================================================

function sculptKappaHD(g) {
  const skin = 0x76c746;
  const skinMid = 0x67b83a;
  const belly = 0xd9f09c;
  const hair = 0x3b7822;
  const hairDark = 0x2c5c19;
  const dishRim = 0xdaf2eb;
  const dishWater = 0x9cf0e8;
  const beak = 0xf5c23b;
  const beakShade = 0xd69b1e;
  const shell = 0x3b6e24;
  const shellRim = 0x5c8f38;
  const blush = 0xff94b0;

  // Webbed yellow feet & chubby green legs
  g.roundBox(-7, 0, -3, -3, 2, 5, beak);
  g.roundBox(3, 0, -3, 7, 2, 5, beak);
  g.cylinder(-5, 2, 7, 0, 2.3, 2.3, skinMid);
  g.cylinder(5, 2, 7, 0, 2.3, 2.3, skinMid);

  // Rounded pear-shaped torso + warm pale belly
  g.ellipsoid(0, 14, 0, 9.2, 8.8, 7.6, skin);
  g.ellipsoid(0, 13, 3.8, 6.4, 6.8, 4.6, belly);

  // Detailed hexagonal-rimmed turtle shell on back
  g.ellipsoid(0, 14, -5.2, 8.0, 8.2, 4.2, shell);
  g.ellipsoid(0, 14, -6.2, 6.2, 6.2, 3.2, shellRim);
  g.ellipsoid(0, 14, -7.2, 4.4, 4.4, 2.2, shell);

  // Cute chubby arms reaching slightly forward
  g.ellipsoid(-10.5, 14, 1.5, 3.2, 4.6, 3.2, skinMid);
  g.ellipsoid(10.5, 14, 1.5, 3.2, 4.6, 3.2, skinMid);

  // Big sculpted round kawaii head
  g.ellipsoid(0, 28, 0.5, 10.6, 9.2, 9.2, skin);

  // Layered leafy Kappa hair bob wrapping around crown!
  g.cylinder(0, 33, 37, 0.5, 11.4, 10.2, hair);
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    const fx = Math.round(Math.cos(ang) * 10.4);
    const fz = Math.round(Math.sin(ang) * 9.4 + 0.5);
    const drop = a % 2 === 0 ? 31 : 32;
    g.box(fx - 1, drop, fz - 1, fx + 1, 35, fz + 1, a % 3 === 0 ? hairDark : hair);
  }
  // Smooth pale concave water dish on top of head!
  g.cylinder(0, 36, 38, 0.5, 6.8, 5.8, dishRim);
  g.cylinder(0, 38, 39, 0.5, 5.0, 4.2, dishWater, true);

  // Glossy expressive micro-voxel eyes + pink rosy cheeks!
  paintMicroEye(g, -6, 27, 9);
  paintMicroEye(g, 4, 27, 9);
  g.box(-9, 24, 8, -7, 25, 9, blush);
  g.box(7, 24, 8, 9, 25, 9, blush);

  // Sculpted cheerful duckbill beak!
  g.ellipsoid(0, 25, 10.2, 4.2, 2.2, 2.8, beak);
  g.box(-3, 23, 9, 3, 24, 11, beakShade);
  g.box(-2, 24, 12, 2, 24, 12, 0x3b1f12); // cheerful smile line
}

function sculptTanukiHD(g) {
  const fur = 0xa86030;
  const furLight = 0xc97d42;
  const dark = 0x4d2712;
  const cream = 0xf7e4c4;
  const yukata = 0x3c5894;
  const yukataTrim = 0xe8effa;
  const leaf = 0x4ec43c;
  const leafLight = 0x7be05c;
  const wood = 0xc47e3c;
  const hoop = 0x6e3e19;

  // Dark paws
  g.roundBox(-7, 0, -3, -3, 4, 4, dark);
  g.roundBox(3, 0, -3, 7, 4, 4, dark);

  // Plump rounded chubby body wearing blue seigaiha yukata vest + cream tummy!
  g.ellipsoid(0, 14, 0, 11.2, 10.2, 9.6, yukata);
  // Subtle yukata wave dots
  for (let y = 8; y <= 18; y += 4) {
    for (let x = -9; x <= 9; x += 4) {
      if (g.has(x, y, 8)) g.set(x, y, 8, yukataTrim);
      if (g.has(x, y, -8)) g.set(x, y, -8, yukataTrim);
    }
  }
  g.ellipsoid(0, 13, 5.2, 7.6, 7.2, 5.4, cream);
  // Dark brown arms + mini wooden bath bucket tucked under right arm!
  g.ellipsoid(-12, 15, 2, 3.6, 4.8, 3.6, dark);
  g.ellipsoid(12, 15, 2, 3.6, 4.8, 3.6, dark);
  g.cylinder(14, 7, 15, 6, 4.2, 4.2, wood);
  g.clearBox(12, 10, 4, 16, 15, 8);
  g.cylinder(14, 9, 10, 6, 4.4, 4.4, hoop);

  // Big fluffy striped Tanuki tail behind!
  g.ellipsoid(0, 10, -11, 5.4, 4.8, 7.5, fur);
  g.cylinder(0, 7, 13, -13, 5.6, 2.2, dark);
  g.ellipsoid(0, 11, -17, 4.0, 3.8, 3.2, furLight);

  // Big adorable chubby Tanuki head + cream muzzle + dark chocolate eye masks!
  g.ellipsoid(0, 29, 0.5, 11.6, 9.6, 9.4, furLight);
  g.ellipsoid(0, 26, 7.2, 6.2, 4.2, 4.2, cream);
  g.roundBox(-2, 27, 10, 2, 28, 12, dark); // glossy button nose
  g.box(-2, 24, 10, 2, 25, 11, 0xd94c5a); // cheerful open smile

  // Signature dark Tanuki raccoon masks + glossy catchlight eyes!
  g.ellipsoid(-5.5, 30, 8.2, 3.8, 3.2, 2.0, dark);
  g.ellipsoid(5.5, 30, 8.2, 3.8, 3.2, 2.0, dark);
  paintMicroEye(g, -6, 30, 10);
  paintMicroEye(g, 4, 30, 10);

  // Round ears with cream inner hollows
  g.ellipsoid(-9, 38, 0, 3.4, 3.6, 2.2, dark);
  g.ellipsoid(-9, 38, 1.4, 1.8, 2.0, 1.2, cream);
  g.ellipsoid(9, 38, 0, 3.4, 3.6, 2.2, dark);
  g.ellipsoid(9, 38, 1.4, 1.8, 2.0, 1.2, cream);

  // Crisp veined magic green leaf perched playfully on top of head!
  g.ellipsoid(1, 39.5, 2.5, 5.2, 1.3, 3.6, leaf);
  g.box(-2, 40, 2, 3, 41, 3, leafLight);
  g.box(0, 39, -2, 1, 40, 0, 0x2f7a22); // leaf stem
}

function sculptLanternSpiritHD(g) {
  const red = 0xf24222;
  const orange = 0xff7b29;
  const warmRib = 0xc92c14;
  const darkCap = 0x2e1710;
  const gold = 0xe8b238;
  const whiteGlow = 0xfff9eb;
  const pupil = 0x1a0c08;
  const blush = 0xff9eb8;

  // Tiny wooden geta sandals & dangling feet
  g.roundBox(-6, 0, -2, -2, 3, 3, darkCap);
  g.roundBox(2, 0, -2, 6, 3, 3, darkCap);
  g.box(-5, 3, -1, -3, 5, 1, 0xd94c38);
  g.box(3, 3, -1, 5, 5, 1, 0xd94c38);

  // Ornate bottom & top timber collars
  g.cylinder(0, 6, 8, 0, 7.6, 7.6, darkCap);
  g.cylinder(0, 28, 30, 0, 7.6, 7.6, darkCap);
  g.cylinder(0, 29, 30, 0, 8.2, 8.2, gold);

  // Plump glowing ribbed paper lantern orb!
  g.ellipsoid(0, 18, 0, 10.6, 10.0, 10.6, red, true);
  // Horizontal bamboo paper ribs & bright core glow bands
  for (const y of [11, 15, 19, 23, 26]) {
    for (let x = -11; x <= 11; x++) {
      for (let z = -11; z <= 11; z++) {
        if (g.has(x, y, z) && (Math.abs(x) >= 7 || Math.abs(z) >= 7)) {
          g.set(x, y, z, y % 2 === 1 ? orange : warmRib, y % 2 === 1);
        }
      }
    }
  }

  // Curved iron top carry handle
  g.box(-5, 30, 0, -4, 35, 0, darkCap);
  g.box(4, 30, 0, 5, 35, 0, darkCap);
  g.box(-4, 35, 0, 4, 36, 0, darkCap);

  // Expressive oversized glowing kawaii eye + white sparkle + rosy cheeks + cheerful tongue!
  g.ellipsoid(0, 19, 10.0, 5.2, 4.4, 1.8, whiteGlow, true);
  g.ellipsoid(0, 19, 11.2, 2.5, 2.6, 1.0, pupil, false);
  g.box(-1, 20, 12, 0, 21, 12, 0xffffff, true);
  g.box(-8, 15, 9, -6, 16, 10, blush, true);
  g.box(6, 15, 9, 8, 16, 10, blush, true);
  g.roundBox(-3, 12, 9, 3, 14, 11, 0xff5978, true); // cute playful tongue smile
}

function sculptYukiOnnaHD(g) {
  const kimono = 0xf4f9ff;
  const kimonoIce = 0xd6e9ff;
  const obi = 0x4b85d6;
  const obiGold = 0xf5d678;
  const hair = 0x8ccaff;
  const hairLight = 0xbde2ff;
  const hairDeep = 0x6baee8;
  const skin = 0xfff0f5;
  const eye = 0x22365e;
  const blush = 0xffa6c9;
  const crystal = 0xbef7ff;

  // Flowing flared furisode kimono hem -> waist -> shoulders
  g.cone(0, 0, 22, 0, 10.2, 7.2, kimono);
  g.cylinder(0, 0, 5, 0, 10.4, 8.8, kimonoIce);
  // Ornate sapphire obi sash + back bow knot
  g.cylinder(0, 13, 18, 0, 8.4, 7.6, obi);
  g.cylinder(0, 15, 16, 0, 8.7, 7.9, obiGold);
  g.roundBox(-5, 13, -10, 5, 19, -7, obi);

  // Flowing long furisode sleeves
  g.roundBox(-13, 9, -3, -8, 22, 4, kimono);
  g.roundBox(8, 9, -3, 13, 22, 4, kimono);
  g.roundBox(-13, 9, -3, -8, 12, 4, kimonoIce);
  g.roundBox(8, 9, -3, 13, 12, 4, kimonoIce);

  // Delicate pale face + graceful long ice-blue hair + crystal hairpin!
  g.ellipsoid(0, 29, 0.5, 8.2, 8.2, 7.6, skin);
  g.ellipsoid(0, 32, -1.0, 9.4, 8.8, 8.6, hair);
  // Cascading long hair down back & framing cheeks
  g.roundBox(-9, 14, -9, 9, 31, -4, hairDeep);
  g.roundBox(-9, 21, -2, -7, 33, 6, hairLight);
  g.roundBox(7, 21, -2, 9, 33, 6, hairLight);
  // Soft parted bangs
  g.box(-7, 33, 6, 7, 36, 8, hairLight);
  g.clearBox(-1, 33, 7, 1, 34, 8);
  // Sparkling crystal ice-blossom hairpin
  g.box(7, 36, 4, 10, 39, 7, crystal, true);
  g.set(11, 38, 6, 0xffffff, true);

  // Gentle expressive eyes + subtle blush
  paintMicroEye(g, -5, 28, 8, eye);
  paintMicroEye(g, 3, 28, 8, eye);
  g.box(-7, 26, 7, -5, 26, 8, blush);
  g.box(5, 26, 7, 7, 26, 8, blush);
}

function sculptInariFoxHD(g) {
  const white = 0xfffcf5;
  const cream = 0xf5e8d5;
  const red = 0xd92922;
  const gold = 0xffcf45;
  const eye = 0x261210;

  // Slender deity legs & flowing white shrine robe
  g.cylinder(-4, 0, 8, 0, 2.2, 2.2, white);
  g.cylinder(4, 0, 8, 0, 2.2, 2.2, white);
  g.cone(0, 6, 24, 0, 9.2, 7.6, white);
  g.ellipsoid(0, 15, 4.5, 5.8, 6.2, 4.0, cream);
  // Scarlet shrine bib collar + gleaming golden bell!
  g.cylinder(0, 20, 25, 0, 9.2, 8.2, red);
  g.roundBox(2, 13, 6, 6, 21, 9, red);
  g.ellipsoid(0, 21, 8.8, 2.2, 2.2, 2.2, gold, true);
  // Wide divine sleeves
  g.ellipsoid(-10, 17, 1.5, 3.2, 5.2, 3.4, white);
  g.ellipsoid(10, 17, 1.5, 3.2, 5.2, 3.4, white);

  // Sculpted elegant fox head & pointed fox muzzle
  g.ellipsoid(0, 32, 0.5, 9.8, 8.4, 8.6, white);
  g.ellipsoid(0, 29, 8.5, 4.4, 3.2, 4.4, white);
  g.box(-1, 30, 12, 1, 31, 13, eye); // delicate nose tip
  // Serene eyes with subtle crimson shrine eyeliner flicks!
  paintMicroEye(g, -6, 32, 8, eye);
  paintMicroEye(g, 4, 32, 8, eye);
  g.set(-7, 33, 8, red);
  g.set(6, 33, 8, red);
  g.box(-1, 36, 8, 1, 37, 8, gold, true); // divine forehead mark

  // Tall pointed fox ears lined in scarlet & tipped with gold!
  for (const sx of [-1, 1]) {
    g.cone(sx * 6.2, 38, 49, 0, 3.6, 0.8, white);
    g.cone(sx * 6.2, 39, 45, 1.6, 1.9, 0.5, red);
    g.cone(sx * 6.2, 46, 50, 0, 1.6, 0.4, gold, true);
  }

  // 5 Majestic Fanning Sculpted Luminous Fox Tails with golden-crimson tips!
  const tailAngles = [-0.95, -0.48, 0, 0.48, 0.95];
  for (const ang of tailAngles) {
    for (let step = 0; step <= 11; step++) {
      const f = step / 11;
      const tx = Math.sin(ang) * (4 + f * 12);
      const ty = 13 + f * 15 + Math.sin(f * Math.PI) * 3;
      const tz = -7 - Math.cos(ang) * (2 + f * 10);
      const r = 2.0 + Math.sin(f * Math.PI) * 2.2;
      const col = f > 0.78 ? gold : f > 0.65 ? cream : white;
      g.ellipsoid(tx, ty, tz, r, r * 1.1, r, col, f > 0.82);
    }
  }
}

function sculptMudRiverGodHD(g) {
  const mudDark = 0x362c1f;
  const mudMid = 0x4d402c;
  const mudSlime = 0x3f4f28;
  const weed = 0x2c4d24;
  const junk = 0x7a7168;
  const glowEye = 0xffcf40;

  // Massive multi-tiered dripping mud colossus (at 0.044m micro-voxels!)
  g.ellipsoid(0, 9, 0, 14.5, 10.5, 13.5, mudDark);
  g.ellipsoid(0, 20, 0, 12.2, 9.8, 11.4, mudMid);
  g.ellipsoid(0, 30, 0, 9.6, 7.6, 9.2, mudDark);
  // Sculpted dripping mud tendrils around base
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dx = Math.cos(a) * 12.4;
    const dz = Math.sin(a) * 11.6;
    g.cylinder(dx, 0, 10 + (i % 5) * 2, dz, 2.2, 2.2, i % 2 ? mudSlime : mudDark);
  }
  // Draped river seaweed & crooked rusty bike handlebar stuck in his side!
  g.roundBox(-13, 21, 3, -7, 27, 9, weed);
  g.roundBox(7, 25, -5, 13, 33, 2, weed);
  g.box(8, 19, 6, 15, 20, 7, junk);
  g.box(14, 17, 6, 15, 22, 8, junk);
  // Heavy drooping mud brow + glowing weary amber eyes + wide grumbling mouth
  g.roundBox(-9, 30, 7, 9, 32, 11, mudMid);
  g.box(-7, 26, 10, -4, 29, 11, glowEye, true);
  g.box(4, 26, 10, 7, 29, 11, glowEye, true);
  g.roundBox(-6, 20, 9, 6, 23, 11, 0x1d170f);
}

function sculptPurifiedRiverGodHD(g) {
  const robeWhite = 0xfffcf5;
  const robeGold = 0xffcf40;
  const jade = 0x3ed9c2;
  const skin = 0xffe4c4;
  const beard = 0xffffff;
  const eye = 0x261610;

  // Radiant wide-sleeved celestial deity robes
  g.cone(0, 0, 25, 0, 12.5, 9.2, robeWhite);
  g.cylinder(0, 0, 4, 0, 12.8, 10.2, robeGold, true);
  g.cylinder(0, 14, 18, 0, 10.6, 9.0, jade, true);
  g.ellipsoid(-13, 18, 1, 4.4, 7.2, 4.6, robeWhite);
  g.ellipsoid(13, 18, 1, 4.4, 7.2, 4.6, robeWhite);

  // Wise elder deity head + flowing long white beard & gleaming golden crown!
  g.ellipsoid(0, 32, 0, 9.5, 8.6, 8.2, skin);
  g.cylinder(0, 38, 41, 0, 10.2, 8.8, beard);
  g.cylinder(0, 41, 44, 0, 7.4, 6.4, robeGold, true);
  g.box(-2, 44, 0, 2, 47, 1, robeGold, true);
  // Cascading cloud-like beard & mustache
  g.ellipsoid(0, 24, 6.8, 7.6, 6.2, 4.0, beard);
  g.ellipsoid(0, 17, 6.2, 5.4, 5.4, 3.2, beard);
  // Joyful smiling crescent eyes & rosy cheeks
  g.box(-6, 33, 8, -5, 34, 8, eye); g.set(-4, 35, 8, eye); g.set(-3, 34, 8, eye);
  g.box(5, 33, 8, 6, 34, 8, eye);  g.set(4, 35, 8, eye);  g.set(3, 34, 8, eye);
  g.box(-8, 30, 8, -6, 31, 8, 0xff9eb5);
  g.box(6, 30, 8, 8, 31, 8, 0xff9eb5);
}

// ============================================================================
// MICRO-VOXEL SCULPTED WORKERS (0.032m = adorable miniature figurines!)
// ============================================================================

function sculptSootSpriteHD(g) {
  const black = 0x1a1721;
  const fuzzy = 0x292336;
  g.ellipsoid(0, 10, 0, 8.5, 8.2, 8.2, black);
  // Delicate radiating fuzzy micro-voxel soot spikes!
  for (let i = 0; i < 18; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const sx = Math.round(Math.sin(phi) * Math.cos(theta) * 9.5);
    const sy = Math.round(10 + Math.cos(phi) * 9.2);
    const sz = Math.round(Math.sin(phi) * Math.sin(theta) * 9.2);
    if (sz > 6 && sy > 7 && sy < 14) continue; // keep face clear for big round eyes
    g.box(sx, sy, sz, sx + (sx >= 0 ? 1 : -1), sy, sz, fuzzy);
  }
  // Tiny twig legs
  g.box(-4, 0, 0, -3, 3, 1, black);
  g.box(3, 0, 0, 4, 3, 1, black);
  // Huge bright round white eyes with crisp dark pupils!
  g.ellipsoid(-4, 11, 8.2, 2.6, 2.8, 1.2, 0xffffff, true);
  g.ellipsoid(4, 11, 8.2, 2.6, 2.8, 1.2, 0xffffff, true);
  g.box(-4, 10, 9, -3, 11, 9, 0x0c0a12);
  g.box(3, 10, 9, 4, 11, 9, 0x0c0a12);
}

function sculptFrogAttendantHD(g) {
  const green = 0x62c437;
  const darkGreen = 0x428f22;
  const apron = 0xfcf4e6;
  const redBand = 0xd6362b;
  const mouth = 0xd94552;

  g.roundBox(-7, 0, -3, -3, 3, 5, darkGreen);
  g.roundBox(3, 0, -3, 7, 3, 5, darkGreen);
  g.ellipsoid(0, 12, 0, 9.4, 8.5, 7.6, green);
  g.roundBox(-7, 4, 5, 7, 17, 8, apron);
  g.cylinder(0, 11, 13, 0, 9.8, 8.2, redBand);
  g.ellipsoid(-11, 14, 1, 3.2, 4.4, 3.2, green);

  // Wide frog head + twin protruding round top-eyes!
  g.ellipsoid(0, 25, 0.5, 11.2, 6.8, 8.4, green);
  g.ellipsoid(-6.5, 32, 2, 3.8, 3.8, 3.6, green);
  g.ellipsoid(6.5, 32, 2, 3.8, 3.8, 3.6, green);
  g.ellipsoid(-6.5, 32, 4.6, 2.4, 2.4, 1.4, 0xffffff, true);
  g.ellipsoid(6.5, 32, 4.6, 2.4, 2.4, 1.4, 0xffffff, true);
  g.box(-7, 31, 6, -6, 32, 6, 0x1a1512);
  g.box(6, 31, 6, 7, 32, 6, 0x1a1512);
  g.roundBox(-6, 21, 7, 6, 24, 9, mouth);
}

function sculptFoxClerkHD(g) {
  const orange = 0xe87822;
  const orangeLight = 0xff9a42;
  const cream = 0xfff3de;
  const navy = 0x263a70;
  const dark = 0x261812;
  const glass = 0x1e1816;

  g.cone(0, 0, 21, 0, 9.6, 8.2, navy);
  g.roundBox(-4, 4, 6, 4, 20, 8, cream);
  g.ellipsoid(-11, 12, 1, 3.2, 5.2, 3.4, cream);
  g.ellipsoid(11, 12, 1, 3.2, 5.2, 3.4, cream);

  // Fox head + white cheeks + sleek snout + dark-tipped fox ears!
  g.ellipsoid(0, 29, 0.5, 10.6, 8.6, 8.6, orange);
  g.ellipsoid(0, 26, 6.2, 8.2, 4.2, 4.8, cream);
  g.ellipsoid(0, 26, 10.2, 3.6, 2.6, 3.2, cream);
  g.box(-1, 27, 13, 1, 28, 13, dark);
  for (const sx of [-1, 1]) {
    g.cone(sx * 6.5, 35, 45, 0, 3.6, 0.8, orange);
    g.cone(sx * 6.5, 42, 46, 0, 1.8, 0.4, dark);
    g.cone(sx * 6.5, 36, 41, 1.5, 1.8, 0.5, cream);
  }
  // Crisp round dark spectacles with sparkling white lens glint!
  g.box(-8, 28, 8, -3, 32, 9, glass);
  g.box(3, 28, 8, 8, 32, 9, glass);
  g.box(-2, 30, 9, 2, 30, 9, glass);
  g.box(-7, 29, 9, -4, 31, 9, 0xffffff, true);
  g.box(4, 29, 9, 7, 31, 9, 0xffffff, true);
  g.box(-6, 29, 10, -5, 30, 10, dark);
  g.box(5, 29, 10, 6, 30, 10, dark);
  // Fluffy orange & white-tipped fox tail
  g.ellipsoid(0, 10, -11, 4.8, 4.8, 7.6, orangeLight);
  g.ellipsoid(0, 11, -18, 3.8, 3.8, 3.8, cream);
}

function sculptKappaChefHD(g) {
  const green = 0x5ab844;
  const darkGreen = 0x3b852a;
  const white = 0xfffbf4;
  const redScarf = 0xd93626;
  const beak = 0xf5be36;

  g.roundBox(-7, 0, -3, -3, 3, 4, darkGreen);
  g.roundBox(3, 0, -3, 7, 3, 4, darkGreen);
  g.cone(0, 3, 22, 0, 9.8, 8.6, white);
  g.ellipsoid(0, 12, -6.5, 7.4, 7.4, 3.6, darkGreen); // shell peeking out back!
  g.cylinder(0, 19, 22, 0, 9.0, 8.2, redScarf); // chef neckerchief
  g.box(-2, 16, 8, -1, 17, 9, 0x2a1f1b); g.box(1, 16, 8, 2, 17, 9, 0x2a1f1b);
  g.box(-2, 11, 8, -1, 12, 9, 0x2a1f1b); g.box(1, 11, 8, 2, 12, 9, 0x2a1f1b);
  g.ellipsoid(-11, 14, 1, 3.2, 5.2, 3.4, white);
  g.ellipsoid(11, 14, 1, 3.2, 5.2, 3.4, white);

  g.ellipsoid(0, 29, 0.5, 9.8, 8.2, 8.4, green);
  g.ellipsoid(0, 26, 9.5, 4.0, 2.2, 2.8, beak);
  paintMicroEye(g, -6, 29, 8);
  paintMicroEye(g, 4, 29, 8);
  g.box(-8, 26, 8, -6, 27, 8, 0xff94a8);
  g.box(6, 26, 8, 8, 27, 8, 0xff94a8);

  // Tall puffy pleated white Chef Toque Hat!
  g.cylinder(0, 35, 39, 0.5, 9.6, 8.6, white);
  g.ellipsoid(0, 44, 0.5, 10.8, 6.2, 9.4, white);
  g.ellipsoid(-5, 46, 0.5, 5.2, 4.5, 5.2, white);
  g.ellipsoid(5, 46, 0.5, 5.2, 4.5, 5.2, white);
}

function sculptCatWaiterHD(g) {
  const cream = 0xfff6e8;
  const orange = 0xe8832c;
  const dark = 0x2c201b;
  const kimono = 0xc9342b;
  const apron = 0xfffcf5;
  const pink = 0xff9eb5;

  g.cone(0, 0, 21, 0, 9.4, 7.6, kimono);
  g.roundBox(-6, 2, 5, 6, 18, 8, apron);
  g.cylinder(0, 12, 15, 0, 9.0, 8.0, apron);
  g.roundBox(-5, 11, -10, 5, 16, -7, apron); // waitress apron back bow!
  g.ellipsoid(-10, 14, 1.5, 3.2, 4.8, 3.4, kimono);
  g.ellipsoid(10, 14, 1.5, 3.2, 4.8, 3.4, kimono);

  // Cute round calico cat head with orange & charcoal patches!
  g.ellipsoid(0, 29, 0.5, 9.8, 8.4, 8.4, cream);
  g.ellipsoid(-5.5, 33, 1.5, 5.2, 4.5, 6.8, orange);
  g.ellipsoid(5.5, 33, -0.5, 4.8, 4.2, 5.6, dark);
  // Pointed calico cat ears + pink insides
  g.cone(-6.5, 36, 44, 0, 3.4, 0.7, orange);
  g.cone(-6.5, 37, 41, 1.6, 1.7, 0.4, pink);
  g.cone(6.5, 36, 44, 0, 3.4, 0.7, dark);
  g.cone(6.5, 37, 41, 1.6, 1.7, 0.4, pink);
  // Expressive cat eyes + pink nose & blush
  paintMicroEye(g, -5, 28, 8, dark);
  paintMicroEye(g, 3, 28, 8, dark);
  g.box(-1, 26, 9, 1, 27, 9, pink);
  g.box(-8, 26, 8, -6, 27, 8, pink);
  g.box(6, 26, 8, 8, 27, 8, pink);
  // Cheerful curved raised calico tail!
  g.cylinder(0, 8, 20, -10, 2.0, 2.0, orange);
  g.ellipsoid(0, 22, -12, 2.4, 2.6, 2.6, cream);
}

// ============================================================================
// PUBLIC BUILDERS (With Cached Micro-Voxel Meshes & Ground Contact Shadows!)
// ============================================================================

export function buildYokaiMesh(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Soft ground contact shadow under every guest so they feel deeply grounded on wood planks!
  const shadowSize = kind === 'rivergod' ? 1.85 : kind === 'inari' ? 1.35 : 1.15;
  root.add(createContactShadow(shadowSize, shadowSize, 0.44));

  let headHeight = 1.65;
  const extras = {};

  if (kind === 'kappa') {
    body.add(getCachedVoxelModel('kappa_hd', sculptKappaHD, 0.034));
    const headTowel = getCachedVoxelModel('kappa_towel_hd', (tg) => {
      tg.roundBox(-6, 0, -4, 6, 2, 4, 0xf5efe6);
      tg.roundBox(-6, 2, -4, 6, 3, 4, 0xffffff);
    }, 0.034);
    headTowel.position.set(0, 1.34, 0);
    headTowel.visible = false;
    body.add(headTowel);
    extras.headTowel = headTowel;
    headHeight = 1.65;
  } else if (kind === 'tanuki') {
    body.add(getCachedVoxelModel('tanuki_hd', sculptTanukiHD, 0.034));
    headHeight = 1.72;
  } else if (kind === 'lantern') {
    body.add(getCachedVoxelModel('lantern_hd', sculptLanternSpiritHD, 0.034, { emissiveBoost: 1.48 }));
    const halo = createSoftGlowHalo(1.85, 0.46, 0xff6e2b);
    halo.position.set(0, 0.68, 0);
    body.add(halo);
    headHeight = 1.38;
  } else if (kind === 'yukionna') {
    body.add(getCachedVoxelModel('yukionna_hd', sculptYukiOnnaHD, 0.034, { emissiveBoost: 1.55 }));
    const sparkles = new THREE.Group();
    const crystalTpl = getCachedVoxelModel('yuki_crystal_hd', (sg) => {
      sg.box(-1, 0, 0, 1, 0, 0, 0xaef6ff, true);
      sg.box(0, -1, 0, 0, 1, 0, 0xffffff, true);
      sg.box(0, 0, -1, 0, 0, 1, 0xaef6ff, true);
    }, 0.032, { emissiveBoost: 1.75 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = crystalTpl.clone();
      sp.position.set(Math.cos(a) * 0.62, 0.55 + (i % 3) * 0.35, Math.sin(a) * 0.62);
      sparkles.add(sp);
    }
    body.add(sparkles);
    extras.sparkles = sparkles;
    headHeight = 1.72;
  } else if (kind === 'inari') {
    body.add(getCachedVoxelModel('inari_hd', sculptInariFoxHD, 0.034, { emissiveBoost: 1.45 }));
    const aura = createSoftGlowHalo(2.35, 0.38, 0xffdf70);
    aura.position.set(0, 1.15, 0);
    body.add(aura);
    headHeight = 1.95;
  } else if (kind === 'rivergod') {
    const mudForm = getCachedVoxelModel('rivergod_mud_hd', sculptMudRiverGodHD, 0.044, { emissiveBoost: 1.55 });
    const pureForm = getCachedVoxelModel('rivergod_pure_hd', sculptPurifiedRiverGodHD, 0.042, { emissiveBoost: 1.55 });
    pureForm.visible = false;
    const pureAura = createSoftGlowHalo(3.4, 0.52, 0xffe066);
    pureAura.position.set(0, 1.35, 0);
    pureForm.add(pureAura);
    body.add(mudForm, pureForm);
    extras.mudForm = mudForm;
    extras.pureForm = pureForm;
    headHeight = 2.25;
  }

  const bubble = createBubbleSprite();
  bubble.position.set(0, headHeight + 0.48, 0);
  root.add(bubble);

  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(kind === 'rivergod' ? 1.65 : 1.1, headHeight + 0.25, kind === 'rivergod' ? 1.65 : 1.1),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, (headHeight + 0.25) / 2, 0);
  root.add(hitProxy);

  return { root, body, bubble, hitProxy, extras };
}

export function buildWorkerMesh(role) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.add(createContactShadow(role === 'soot' ? 0.72 : 1.05, role === 'soot' ? 0.72 : 1.05, 0.42));
  const extras = {};

  if (role === 'soot') {
    body.add(getCachedVoxelModel('worker_soot_hd', sculptSootSpriteHD, 0.034, { emissiveBoost: 1.25 }));
    const coal = getCachedVoxelModel('worker_soot_coal_hd', (cg) => {
      cg.ellipsoid(0, 3, 0, 3.2, 3.0, 3.0, 0xff6218, true);
      cg.box(-1, 3, 2, 1, 5, 3, 0xffd645, true);
    }, 0.032, { emissiveBoost: 1.9 });
    coal.position.set(0, 0.20, 0.34);
    const coalHalo = createSoftGlowHalo(1.15, 0.45, 0xff7a24);
    coalHalo.position.set(0, 0.14, 0.05);
    coal.add(coalHalo);
    body.add(coal);
    extras.coal = coal;
  } else if (role === 'frog') {
    body.add(getCachedVoxelModel('worker_frog_hd', sculptFrogAttendantHD, 0.034));
    const armGroup = new THREE.Group();
    armGroup.position.set(0.38, 0.54, 0.06);
    armGroup.add(getCachedVoxelModel('worker_frog_brush_hd', (ag) => {
      ag.roundBox(0, -3, 0, 4, 2, 4, 0x62c437);
      ag.box(1, -1, 4, 3, 0, 14, 0x8f5324);
      ag.roundBox(-1, -1, 14, 5, 1, 20, 0xbe7a3b);
      ag.box(-1, -3, 14, 5, -2, 20, 0xf2e4c4);
    }, 0.032, { centerX: false, centerZ: false, minYToZero: false }));
    body.add(armGroup);
    extras.rightArm = armGroup;
  } else if (role === 'foxClerk') {
    body.add(getCachedVoxelModel('worker_fox_hd', sculptFoxClerkHD, 0.033));
  } else if (role === 'chef') {
    body.add(getCachedVoxelModel('worker_chef_hd', sculptKappaChefHD, 0.033));
    const armGroup = new THREE.Group();
    armGroup.position.set(0.42, 0.56, 0.08);
    armGroup.add(getCachedVoxelModel('worker_chef_ladle_hd', (lg) => {
      lg.box(0, 0, 0, 2, 2, 12, 0x8f5324);
      lg.roundBox(-2, -1, 12, 4, 2, 17, 0xdba938);
      lg.clearBox(-1, 1, 13, 3, 2, 16);
    }, 0.031, { centerX: false, centerZ: false, minYToZero: false }));
    body.add(armGroup);
    extras.rightArm = armGroup;
  } else if (role === 'waiter') {
    body.add(getCachedVoxelModel('worker_waiter_hd', sculptCatWaiterHD, 0.033));
    const tray = getCachedVoxelModel('worker_waiter_tray_hd', (tg) => {
      tg.roundBox(-9, 0, -7, 9, 1, 7, 0x991e1a);
      tg.box(-8, 1, -6, 8, 2, 6, 0xb82e22);
      tg.clearBox(-7, 2, -5, 7, 2, 5);
    }, 0.028);
    tray.position.set(0, 0.54, 0.40);
    body.add(tray);
    extras.tray = tray;
  }

  return { root, body, extras };
}

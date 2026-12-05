// Dave-the-Diver inspired Yokai Staff Roster (12 distinct employees, Lv.1-10, Initial Skill + Lv.10 Mastery Skill)
// Departments & Active Deployment Slots expand cleanly with Shop Stage (1..4)!

export const STAFF_MAX_LEVEL = 10;

export const STAFF_DEPTS = [
  {
    id: 'bath',
    name: '一楼汤屋岗',
    icon: '♨️',
    desc: '负责烧炉、刷池、收银、送茶与迎宾',
    slotsByStage: [2, 2, 3, 4],
  },
  {
    id: 'kitchen',
    name: '二楼厨房岗',
    icon: '🍳',
    desc: '驻守二楼炉灶看火、现做热菜出餐',
    requiresSecondFloor: true,
    slotsByStage: [0, 1, 2, 2],
  },
  {
    id: 'hall',
    name: '二楼洗碗大厅岗',
    icon: '🍽️',
    desc: '收桌端盘、刷洗脏碗补充净碗、招待食客',
    requiresSecondFloor: true,
    slotsByStage: [0, 1, 2, 3],
  },
];

export const STAFF_DEPT_MAP = Object.fromEntries(STAFF_DEPTS.map((d) => [d.id, d]));

export const STAFF_ROSTER = [
  // ===================== 1F BATHHOUSE DEPT (6 Staff) =====================
  {
    id: 'soot',
    dept: 'bath',
    name: '小煤球兄弟',
    title: '炭火锅炉工',
    visual: 'soot',
    hireCost: 260,
    baseUpgradeCost: 110,
    wagePerNight: 14,
    skill1: {
      name: '炭火搬运',
      desc: '两只小煤球自动添煤稳住水温，等级越高跑得越快、单次升温越多。',
    },
    skill10: {
      name: '烟道神修',
      desc: '锅炉卡壳冒黑烟时自动冲去秒修疏通，并瞬间回补 +35% 水温！',
    },
  },
  {
    id: 'frog',
    dept: 'bath',
    name: '青蛙大叔',
    title: '池底保洁员',
    visual: 'frog',
    hireCost: 340,
    baseUpgradeCost: 130,
    wagePerNight: 16,
    skill1: {
      name: '快手刷池',
      desc: '扛大木刷自动刷净脏汤池并擦干水渍，等级越高刷洗越快。',
    },
    skill10: {
      name: '洁净财神',
      desc: '主动冲去合力猛刷淤泥河神 BOSS，每次刷净汤池额外奖 +15 妖币！',
    },
  },
  {
    id: 'foxClerk',
    dept: 'bath',
    name: '玉藻狐掌柜',
    title: '玄关收银员',
    visual: 'foxClerk',
    hireCost: 480,
    baseUpgradeCost: 165,
    wagePerNight: 20,
    skill1: {
      name: '火眼收银',
      desc: '守在收银台自动结账，一眼识破贪吃狸猫的树叶假钱！',
    },
    skill10: {
      name: '八面玲珑',
      desc: '全店结账收益永久 +22%，还会顺手给泡澡客人送牛奶与热毛巾！',
    },
  },
  {
    id: 'tanukiPorter',
    dept: 'bath',
    name: '豆柴狸跑腿',
    title: '茶饮点心师',
    visual: 'tanukiPorter',
    hireCost: 420,
    baseUpgradeCost: 145,
    wagePerNight: 18,
    skill1: {
      name: '茶点速递',
      desc: '自动给泡澡中要毛巾、冰牛奶、三色团子或抹茶的客人送去饮品小食！',
    },
    skill10: {
      name: '极品茶艺',
      desc: '送出的茶点 65% 触发「极品」暴击小费，且一楼客人耐心掉速减缓 20%！',
    },
  },
  {
    id: 'yukiAttendant',
    dept: 'bath',
    name: '小雪童',
    title: '花香侍浴师',
    visual: 'yukiAttendant',
    hireCost: 520,
    baseUpgradeCost: 160,
    wagePerNight: 20,
    skill1: {
      name: '花香引浴',
      desc: '自动往泡澡客人池中投放对应柚子、艾草或樱花药浴牌（不耗货架库存）！',
    },
    skill10: {
      name: '冰心驻颜',
      desc: '全一楼泡澡客人的耐心消耗减缓 35%，并吸引更多稻荷狐神贵客！',
    },
  },
  {
    id: 'darumaBouncer',
    dept: 'bath',
    name: '达摩大管家',
    title: '招财大掌柜',
    visual: 'darumaBouncer',
    hireCost: 620,
    baseUpgradeCost: 185,
    wagePerNight: 24,
    skill1: {
      name: '福运迎客',
      desc: '坐镇玄关迎客，全店小费随等级提升（Lv.1 +6% → Lv.10 +24%），顺手擦干门口水渍！',
    },
    skill10: {
      name: '黄金雨招福',
      desc: '每位客人结账有 45% 概率额外爆落一颗大金元宝（+28 妖币）！',
    },
  },

  // ===================== 2F KITCHEN DEPT (3 Staff) =====================
  {
    id: 'chef',
    dept: 'kitchen',
    name: '河童大厨',
    title: '二楼炭火总厨',
    visual: 'chef',
    requiresSecondFloor: true,
    hireCost: 560,
    baseUpgradeCost: 175,
    wagePerNight: 22,
    skill1: {
      name: '看火掌勺',
      desc: '看护炭火烤炉绝不烤焦，自动在二楼厨房为等菜客人现做热菜上桌！',
    },
    skill10: {
      name: '御前火候',
      desc: '自动出菜 60% 必出「极品」（+50% 餐费），且全二楼菜品收入永久 +20%！',
    },
  },
  {
    id: 'shibaGrill',
    dept: 'kitchen',
    name: '赤柴烧烤师',
    title: '烈火快手烤匠',
    visual: 'shibaGrill',
    requiresSecondFloor: true,
    hireCost: 640,
    baseUpgradeCost: 185,
    wagePerNight: 24,
    skill1: {
      name: '猛火快勺',
      desc: '极速烹饪全二楼菜品，出菜速度比普通厨师快 35%，同样守护烤炉不烤焦！',
    },
    skill10: {
      name: '焦香满堂',
      desc: '亲手出菜与玩家做菜时每盘额外奖励 +18 妖币锅气赏金，烤炉金黄期更久！',
    },
  },
  {
    id: 'owlSushi',
    dept: 'kitchen',
    name: '枭老师傅',
    title: '寿司清酒匠人',
    visual: 'owlSushi',
    requiresSecondFloor: true,
    hireCost: 720,
    baseUpgradeCost: 195,
    wagePerNight: 25,
    skill1: {
      name: '匠心精作',
      desc: '稳健出餐并自带高额品质，自动做菜基础极品率高达 35%（随等级提升）！',
    },
    skill10: {
      name: '漆盒免碗',
      desc: '在岗期间全二楼出菜有 50% 概率用特制木盒盛装，**不消耗干净碗盘**！',
    },
  },

  // ===================== 2F HALL & DISHWASH DEPT (3 Staff) =====================
  {
    id: 'waiter',
    dept: 'hall',
    name: '三花猫娘',
    title: '收桌洗碗猫猫',
    visual: 'waiter',
    requiresSecondFloor: true,
    hireCost: 460,
    baseUpgradeCost: 150,
    wagePerNight: 18,
    skill1: {
      name: '收碗洗盘',
      desc: '穿梭二楼收走餐桌脏碗，亲自端去洗碗池刷洗干净放回碗架，保障厨房有碗用！',
    },
    skill10: {
      name: '闪电双洗',
      desc: '一次洗碗直接洗净 2 只碗，跑动极快，每擦净一张餐桌额外奖 +14 妖币！',
    },
  },
  {
    id: 'blackCatWasher',
    dept: 'hall',
    name: '黑猫洗碗长',
    title: '后厨刷碗专员',
    visual: 'blackCatWasher',
    requiresSecondFloor: true,
    hireCost: 520,
    baseUpgradeCost: 160,
    wagePerNight: 20,
    skill1: {
      name: '疾风刷碗',
      desc: '优先守在洗碗池以 2 倍神速刷碗，池空时也会主动去收脏桌，彻底杜绝断碗！',
    },
    skill10: {
      name: '备碗大师',
      desc: '只要在岗，二楼干净碗盘容量上限永久 +6 只，洗碗速度再翻倍！',
    },
  },
  {
    id: 'manekiHost',
    dept: 'hall',
    name: '招财橘猫',
    title: '二楼迎宾传菜',
    visual: 'manekiHost',
    requiresSecondFloor: true,
    hireCost: 590,
    baseUpgradeCost: 175,
    wagePerNight: 22,
    skill1: {
      name: '干饭吆喝',
      desc: '帮收碗洗碗的同时吸引更多妖怪上二楼点大菜，二楼客人等菜耐心掉速减缓 30%！',
    },
    skill10: {
      name: '豪客翻台',
      desc: '二楼食客用餐小费额外 +28%，且收走脏碗时瞬间净化餐桌不留水渍！',
    },
  },
];

export const STAFF_MAP = Object.fromEntries(STAFF_ROSTER.map((s) => [s.id, s]));

// Utility equipment upgrades (kept cleanly separate from the Staff Management screen!)
export const UTILITY_UPGRADES = [
  {
    id: 'shoes',
    title: '轻便木屐草鞋',
    desc: '老板跑腿速度 +28%，冲刺体力恢复快一倍！',
    cost: 260,
  },
  {
    id: 'bigBoiler',
    title: '紫铜保温大锅炉',
    desc: '全店水温掉温速度减半，单次添煤保温更持久！',
    cost: 580,
  },
  {
    id: 'dishRack',
    title: '双层桧木碗盘架',
    desc: '二楼厨房干净碗盘上限 +4 只（8→12只），高峰期出菜更从容！',
    cost: 480,
    requiresSecondFloor: true,
  },
];

export function getDeptSlotCap(deptId, shopStage) {
  const dept = STAFF_DEPT_MAP[deptId];
  if (!dept) return 0;
  const idx = Math.max(0, Math.min(dept.slotsByStage.length - 1, (shopStage || 1) - 1));
  return dept.slotsByStage[idx];
}

export function getStaffUpgradeCost(emp, currentLv) {
  if (!emp || currentLv <= 0 || currentLv >= STAFF_MAX_LEVEL) return 0;
  // Smooth Lv.1 -> Lv.10 curve (Lv.10 breakthrough slightly pricier as a satisfying milestone!)
  const base = emp.baseUpgradeCost || 140;
  const mult = currentLv === 9 ? 1.55 : 1.0;
  return Math.round((base * (0.72 + currentLv * 0.34)) * mult / 10) * 10;
}

export function getStaffNightWage(emp, level) {
  if (!emp || level <= 0) return 0;
  return emp.wagePerNight + Math.floor((level - 1) * 3);
}

export function getStaffStatSummary(emp, level) {
  const lv = Math.max(1, level || 1);
  const spdPct = Math.round((lv - 1) * 12);
  if (emp.dept === 'kitchen') {
    return `烹饪速度 +${spdPct}% · ${lv >= 10 ? '满级觉醒已生效' : `距满级觉醒还差 ${10 - lv} 级`}`;
  }
  if (emp.dept === 'hall') {
    return `收碗洗碗速度 +${spdPct}% · ${lv >= 10 ? '满级觉醒已生效' : `距满级觉醒还差 ${10 - lv} 级`}`;
  }
  return `工作效率 +${spdPct}% · ${lv >= 10 ? '满级觉醒已生效' : `距满级觉醒还差 ${10 - lv} 级`}`;
}

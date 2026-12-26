/* ============================================================
 * 无畏契约(VALORANT) 全武器数据 + 后坐力/散布模型
 * 数据来源：VALORANT 官方 Wiki (wiki.playvalorant.com) / valorant-api 游戏文件
 * 后坐力弹道为社区测得的近似还原，用于练枪手感迁移
 * ============================================================ */

/* 后坐力模型说明：
 * recoil.up    —— 每发子弹的垂直上仰角度(度)，数组为前 N 发精确值，超出取最后一发
 * recoil.side  —— 每发子弹的水平偏移角度(度)，正=右 负=左，数组同理
 * recoil.random—— 每发随机散布(度，标准差)
 * recoil.recovery —— 停火后准星恢复速度(度/秒)
 * recoil.firstSpread —— 首发散布(度)
 * spread.move —— 移动时额外散布系数
 * spread.jump —— 跳跃时额外散布系数
 */

const WEAPONS = {

  /* ================= 手枪 (Sidearms) ================= */

  classic: {
    name: 'Classic', cn: '标配', category: 'sidearm', price: 0,
    auto: false, fireRate: 6.75, magazine: 12, reserve: 48, reloadTime: 1.75,
    moveSpeed: 5.73, penetration: 'low',
    damage:     { head: 78,  body: 26,  leg: 22.1 },
    damageFar:  { head: 66,  body: 22,  leg: 18.7 },
    falloff: [30, 50],
    recoil: {
      up: [0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4],
      side: [0, 0.05, -0.04, 0.06, -0.05, 0.04, -0.04, 0.03, -0.03, 0.02, -0.02, 0.01],
      random: 0.06, recovery: 26, firstSpread: 0.12,
    },
  },

  shorty: {
    name: 'Shorty', cn: '短炮', category: 'sidearm', price: 200,
    auto: false, fireRate: 3.3, magazine: 2, reserve: 6, reloadTime: 1.75,
    moveSpeed: 5.73, penetration: 'low', pellets: 15,
    damage:     { head: 36,  body: 12,  leg: 10 },
    damageFar:  { head: 9,   body: 3,   leg: 2.6 },
    falloff: [7, 15],
    recoil: {
      up: [1.6, 1.5], side: [0, 0.1], random: 0.5, recovery: 14, firstSpread: 1.2,
    },
  },

  frenzy: {
    name: 'Frenzy', cn: '狂怒', category: 'sidearm', price: 450,
    auto: true, fireRate: 10, magazine: 15, reserve: 45, reloadTime: 1.5,
    moveSpeed: 5.73, penetration: 'low',
    damage:     { head: 78,  body: 26,  leg: 22.1 },
    damageFar:  { head: 63,  body: 21,  leg: 17.9 },
    falloff: [20, 50],
    recoil: {
      up: [0.8, 0.78, 0.75, 0.72, 0.7, 0.68, 0.65, 0.62, 0.6, 0.58, 0.55, 0.52, 0.5, 0.48, 0.45],
      side: [0, 0.1, -0.12, 0.1, -0.14, 0.12, -0.1, 0.14, -0.12, 0.1, -0.1, 0.08, -0.08, 0.06, -0.06],
      random: 0.1, recovery: 20, firstSpread: 0.2,
    },
  },

  ghost: {
    name: 'Ghost', cn: '鬼魅', category: 'sidearm', price: 500,
    auto: false, fireRate: 6.75, magazine: 15, reserve: 45, reloadTime: 1.5,
    moveSpeed: 5.73, penetration: 'medium',
    damage:     { head: 105, body: 30,  leg: 25.5 },
    damageFar:  { head: 87.5, body: 25, leg: 21.3 },
    falloff: [30, 50],
    recoil: {
      up: [0.7, 0.65, 0.6, 0.58, 0.55, 0.52, 0.5, 0.48, 0.46, 0.44, 0.42, 0.4, 0.38, 0.36, 0.34],
      side: [0, 0.04, -0.03, 0.05, -0.04, 0.03, -0.03, 0.04, -0.03, 0.02, -0.02, 0.02, -0.02, 0.01, -0.01],
      random: 0.05, recovery: 24, firstSpread: 0.1,
    },
  },

  sheriff: {
    name: 'Sheriff', cn: '正义', category: 'sidearm', price: 800,
    auto: false, fireRate: 4, magazine: 6, reserve: 18, reloadTime: 2.25,
    moveSpeed: 5.73, penetration: 'high',
    damage:     { head: 160, body: 55,  leg: 46.8 },
    damageFar:  { head: 145, body: 50,  leg: 42.5 },
    falloff: [30, 50],
    recoil: {
      up: [1.5, 1.4, 1.3, 1.2, 1.1, 1.0],
      side: [0, 0.02, -0.02, 0.02, -0.02, 0.01],
      random: 0.04, recovery: 12, firstSpread: 0.08,
    },
  },

  /* ================= 冲锋枪 (SMGs) ================= */

  stinger: {
    name: 'Stinger', cn: '蜂刺', category: 'smg', price: 1100,
    auto: true, fireRate: 16, magazine: 20, reserve: 60, reloadTime: 2.25,
    moveSpeed: 5.73, penetration: 'low',
    damage:     { head: 67,  body: 27,  leg: 23 },
    damageFar:  { head: 62,  body: 25,  leg: 21 },
    falloff: [20, 50],
    recoil: {
      up: [0.72, 0.7, 0.68, 0.65, 0.62, 0.6, 0.58, 0.55, 0.52, 0.5, 0.48, 0.45, 0.42, 0.4, 0.38, 0.35, 0.33, 0.3, 0.28, 0.25],
      side: [0, 0.12, -0.14, 0.15, -0.16, 0.13, -0.15, 0.14, -0.12, 0.15, -0.13, 0.1, -0.12, 0.12, -0.1, 0.08, -0.09, 0.08, -0.07, 0.05],
      random: 0.12, recovery: 18, firstSpread: 0.25,
    },
  },

  spectre: {
    name: 'Spectre', cn: '骇灵', category: 'smg', price: 1600,
    auto: true, fireRate: 13.33, magazine: 30, reserve: 90, reloadTime: 2.25,
    moveSpeed: 5.73, penetration: 'medium',
    damage:     { head: 78,  body: 26,  leg: 22 },
    damageFar:  { head: 66,  body: 22,  leg: 18 },
    falloff: [20, 50],
    recoil: {
      up: [0.58, 0.56, 0.54, 0.52, 0.5, 0.48, 0.46, 0.44, 0.42, 0.4, 0.38, 0.36, 0.34, 0.32, 0.3, 0.28, 0.26, 0.24, 0.22, 0.2, 0.18, 0.16, 0.14, 0.13, 0.12, 0.11, 0.1, 0.09, 0.08, 0.07],
      side: [0, 0.06, -0.08, 0.09, -0.07, 0.08, -0.09, 0.07, -0.08, 0.06, -0.07, 0.06, -0.06, 0.05, -0.05, 0.05, -0.05, 0.04, -0.04, 0.04, -0.04, 0.03, -0.03, 0.03, -0.03, 0.02, -0.02, 0.02, -0.02, 0.01],
      random: 0.09, recovery: 20, firstSpread: 0.2,
    },
  },

  /* ================= 步枪 (Rifles) ================= */

  bulldog: {
    name: 'Bulldog', cn: '獠犬', category: 'rifle', price: 2100,
    auto: true, fireRate: 9.15, magazine: 24, reserve: 72, reloadTime: 2.5,
    moveSpeed: 5.4, penetration: 'medium',
    damage:     { head: 116, body: 35,  leg: 30 },
    damageFar:  { head: 103, body: 31,  leg: 26 },
    falloff: [30, 50],
    recoil: {
      up: [0.6, 0.58, 0.55, 0.52, 0.5, 0.48, 0.45, 0.42, 0.4, 0.38, 0.36, 0.34, 0.32, 0.3, 0.28, 0.26, 0.24, 0.22, 0.2, 0.18, 0.16, 0.14, 0.12, 0.1],
      side: [0, 0.03, 0.06, 0.09, 0.11, 0.12, 0.1, 0.06, 0, -0.06, -0.1, -0.12, -0.1, -0.06, 0, 0.05, 0.08, 0.06, 0.03, 0, -0.03, -0.05, -0.03, -0.01],
      random: 0.07, recovery: 20, firstSpread: 0.15,
    },
  },

  guardian: {
    name: 'Guardian', cn: '戍卫', category: 'rifle', price: 2250,
    auto: false, fireRate: 5.25, magazine: 12, reserve: 36, reloadTime: 2.5,
    moveSpeed: 5.4, penetration: 'high',
    damage:     { head: 195, body: 65,  leg: 49 },
    damageFar:  { head: 195, body: 65,  leg: 49 },
    falloff: [0, 0],
    recoil: {
      up: [1.1, 1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5],
      side: [0, 0.02, -0.02, 0.02, -0.01, 0.02, -0.02, 0.01, -0.01, 0.01, -0.01, 0.01],
      random: 0.03, recovery: 15, firstSpread: 0.06,
    },
  },

  phantom: {
    name: 'Phantom', cn: '幻影', category: 'rifle', price: 2900,
    auto: true, fireRate: 11, magazine: 30, reserve: 90, reloadTime: 2.5,
    moveSpeed: 5.4, penetration: 'medium',
    damage:     { head: 156, body: 39,  leg: 33 },
    damageFar:  { head: 124, body: 31,  leg: 26 },
    falloff: [15, 30],
    recoil: {
      up: [0.5, 0.48, 0.45, 0.43, 0.41, 0.39, 0.37, 0.35, 0.33, 0.31, 0.29, 0.27, 0.25, 0.23, 0.21, 0.19, 0.17, 0.15, 0.14, 0.13, 0.12, 0.11, 0.1, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03],
      side: [0, 0, 0, 0.03, 0.06, 0.09, 0.12, 0.14, 0.15, 0.13, 0.09, 0.03, -0.03, -0.08, -0.11, -0.12, -0.11, -0.08, -0.04, 0, 0.03, 0.05, 0.05, 0.03, 0.01, -0.01, -0.02, -0.02, -0.01, 0],
      random: 0.06, recovery: 22, firstSpread: 0.14,
    },
  },

  vandal: {
    name: 'Vandal', cn: '狂徒', category: 'rifle', price: 2900,
    auto: true, fireRate: 9.75, magazine: 25, reserve: 75, reloadTime: 2.5,
    moveSpeed: 5.4, penetration: 'medium',
    damage:     { head: 160, body: 40,  leg: 34 },
    damageFar:  { head: 160, body: 40,  leg: 34 },
    falloff: [0, 0],
    recoil: {
      up: [0.65, 0.6, 0.56, 0.53, 0.5, 0.47, 0.44, 0.41, 0.38, 0.35, 0.32, 0.29, 0.26, 0.24, 0.22, 0.2, 0.18, 0.16, 0.14, 0.12, 0.1, 0.08, 0.06, 0.05, 0.04],
      side: [0, 0, 0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.18, 0.12, 0.04, -0.04, -0.1, -0.14, -0.16, -0.14, -0.1, -0.04, 0.02, 0.06, 0.08, 0.06, 0.03, 0, -0.03],
      random: 0.07, recovery: 20, firstSpread: 0.15,
    },
  },

  /* ================= 狙击枪 (Snipers) ================= */

  marshal: {
    name: 'Marshal', cn: '莽侠', category: 'sniper', price: 950,
    auto: false, fireRate: 1.5, magazine: 5, reserve: 15, reloadTime: 2.5,
    moveSpeed: 5.13, penetration: 'medium',
    damage:     { head: 202, body: 101, leg: 85 },
    damageFar:  { head: 202, body: 101, leg: 85 },
    falloff: [0, 0],
    recoil: {
      up: [2.6, 2.4, 2.2, 2.0, 1.8], side: [0, 0, 0, 0, 0],
      random: 0.02, recovery: 8, firstSpread: 0.03,
    },
  },

  operator: {
    name: 'Operator', cn: '冥驹', category: 'sniper', price: 4500,
    auto: false, fireRate: 0.75, magazine: 5, reserve: 15, reloadTime: 3.5,
    moveSpeed: 5.13, penetration: 'high',
    damage:     { head: 255, body: 150, leg: 127 },
    damageFar:  { head: 255, body: 150, leg: 127 },
    falloff: [0, 0],
    recoil: {
      up: [3.2, 3.0, 2.8, 2.6, 2.4], side: [0, 0, 0, 0, 0],
      random: 0.015, recovery: 6, firstSpread: 0.02,
    },
  },

  /* ================= 重武器/机枪 (Heavy) ================= */

  ares: {
    name: 'Ares', cn: '战神', category: 'heavy', price: 1700,
    auto: true, fireRate: 11.5, magazine: 50, reserve: 150, reloadTime: 3.5,
    moveSpeed: 4.32, penetration: 'high', spinUp: true,
    damage:     { head: 72,  body: 30,  leg: 25 },
    damageFar:  { head: 67,  body: 28,  leg: 23 },
    falloff: [30, 50],
    recoil: {
      up: [0.62, 0.6, 0.58, 0.55, 0.52, 0.5, 0.48, 0.45, 0.42, 0.4, 0.38, 0.35, 0.33, 0.3, 0.28, 0.25, 0.23, 0.2, 0.18, 0.16, 0.14, 0.12, 0.1, 0.08, 0.07],
      side: [0, 0.08, -0.1, 0.11, -0.12, 0.1, -0.11, 0.09, -0.1, 0.08, -0.09, 0.07, -0.08, 0.07, -0.06, 0.06, -0.05, 0.05, -0.04, 0.04, -0.04, 0.03, -0.03, 0.03, -0.02],
      random: 0.1, recovery: 16, firstSpread: 0.3,
    },
  },

  odin: {
    name: 'Odin', cn: '奥丁', category: 'heavy', price: 3200,
    auto: true, fireRate: 13.8, magazine: 100, reserve: 200, reloadTime: 5,
    moveSpeed: 4.32, penetration: 'high', spinUp: true,
    damage:     { head: 95,  body: 38,  leg: 32 },
    damageFar:  { head: 77,  body: 31,  leg: 26 },
    falloff: [30, 50],
    recoil: {
      up: [0.52, 0.5, 0.48, 0.45, 0.43, 0.4, 0.38, 0.35, 0.33, 0.3, 0.28, 0.25, 0.23, 0.2, 0.18, 0.16, 0.14, 0.12, 0.1, 0.08, 0.07, 0.06, 0.05, 0.05, 0.04],
      side: [0, 0.06, -0.07, 0.08, -0.09, 0.08, -0.07, 0.08, -0.07, 0.06, -0.07, 0.06, -0.06, 0.05, -0.05, 0.05, -0.04, 0.04, -0.04, 0.03, -0.03, 0.03, -0.02, 0.02, -0.02],
      random: 0.09, recovery: 15, firstSpread: 0.28,
    },
  },

  /* ================= 霰弹枪 (Shotguns) ================= */

  bucky: {
    name: 'Bucky', cn: '雄鹿', category: 'shotgun', price: 850,
    auto: false, fireRate: 1.1, magazine: 5, reserve: 15, reloadTime: 2.5,
    moveSpeed: 5.13, penetration: 'low', pellets: 15,
    damage:     { head: 22,  body: 11,  leg: 9.4 },
    damageFar:  { head: 6,   body: 3,   leg: 2.6 },
    falloff: [7, 15],
    recoil: {
      up: [1.3, 1.2, 1.1, 1.0, 0.9], side: [0, 0.05, 0.05, 0.05, 0.05],
      random: 0.4, recovery: 15, firstSpread: 0.9,
    },
  },

  judge: {
    name: 'Judge', cn: '判官', category: 'shotgun', price: 1850,
    auto: true, fireRate: 3.5, magazine: 7, reserve: 21, reloadTime: 2.5,
    moveSpeed: 5.13, penetration: 'low', pellets: 12,
    damage:     { head: 34,  body: 17,  leg: 14.5 },
    damageFar:  { head: 10,  body: 5,   leg: 4.3 },
    falloff: [7, 15],
    recoil: {
      up: [0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6], side: [0, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06],
      random: 0.35, recovery: 18, firstSpread: 0.8,
    },
  },
};

/* 武器分类展示顺序 */
const WEAPON_ORDER = [
  'classic', 'shorty', 'frenzy', 'ghost', 'sheriff',
  'stinger', 'spectre',
  'bulldog', 'guardian', 'phantom', 'vandal',
  'marshal', 'operator',
  'ares', 'odin',
  'bucky', 'judge',
];

const CATEGORY_NAMES = {
  sidearm: '手枪',
  smg: '冲锋枪',
  rifle: '步枪',
  sniper: '狙击枪',
  heavy: '机枪',
  shotgun: '霰弹枪',
};

function getWeapon(id) {
  return WEAPONS[id] || WEAPONS.vandal;
}

/* 取后坐力数组第 i 项（超出取末项） */
function arrAt(arr, i) {
  if (!arr || arr.length === 0) return 0;
  return arr[Math.min(i, arr.length - 1)];
}

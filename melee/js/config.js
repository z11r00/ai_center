/* ============================================================
 * 近战格斗 · 配置表
 * ------------------------------------------------------------
 * 加新角色：
 *   1) 把 spine 资源放到 assets/<Name>/ 下（.atlas + .json + png）
 *   2) 在 CHARS 里追加一条，填 spine 路径、anims 动作名、数值
 *   3) unlocked: true 即出现在选人页
 * 动作名要和 spine json 里 animations 的 key 一致；缺 hit/ko 动作时
 * 引擎会用程序化位移与闪白代替（见 actor.js / battle.js）。
 * ============================================================ */
(function (W) {
  'use strict';
  var M = W.MELEE = W.MELEE || {};

  /* 虚拟舞台：所有战斗数值都用这套坐标，再按屏幕尺寸缩放 */
  M.CFG = {
    VH: 540,              // 虚拟高度，宽度按屏幕比例换算
    GROUND_FAR: 432,      // 纵深最远的地面线（虚拟 y）
    DEPTH: 74,            // 纵深可移动范围（0=远，74=近）
    DEPTH_HIT: 32,        // 命中的纵深容差
    ASSIST: 52,           // 起手时向对手纵深吸附的最大泳道差
    WORLD_W: 1500,        // 战场世界宽度，镜头在其中平移
    X_MIN: 130, X_MAX: 1370,
    PUSH: 96,             // 两人重叠时互相推开的间距
    HP: 1000,
    ROUND_TIME: 99,
    ENERGY_MAX: 100,
    ENERGY_ON_HIT: 15,    // 打中人攒的怒气
    ENERGY_ON_HURT: 9,    // 被打攒的怒气
    ENERGY_START: 20,
    COMBO_WINDOW: 1.1,    // 连击计数窗口（秒）
    SPELL_MAX: 3,         // 最多几个大招按钮（角色 spells 长度上限）
    DMG_SCALE: [1, .88, .74, .6] // 连段伤害递减
  };

  /* 招式帧数据：dur 是实际播放时长（秒），动画会按此自动调速；
   * hits[i] = {at, to, dmg, range, kb, hs} 命中窗口（秒，相对起手）
   * 普攻三段链所有角色共用，大招按角色配置（见 CHARS[].spells） */
  M.MOVES = {
    /* 三段普攻，越到后面伤害低但击退大 */
    atk: [
      { dur: .62, hits: [{ at: .17, to: .32, dmg: 58, range: 168, kb: 54, hs: .07 }], lunge: 46, chainAfter: .30 },
      { dur: .58, hits: [{ at: .15, to: .28, dmg: 50, range: 162, kb: 48, hs: .07 }], lunge: 58, chainAfter: .28 },
      { dur: .78, hits: [{ at: .22, to: .40, dmg: 74, range: 178, kb: 132, hs: .12 }], lunge: 74, chainAfter: .99 }
    ]
  };

  M.CHARS = [
    {
      id: 'dante',
      name: 'Dante',
      title: '半魔 · 大剑',
      unlocked: true,
      spine: 'assets/Dante/xiaowang.json',
      anims: { idle: 'idle_r', walk: 'walk_r', attack: 'attack_r', sp1: 'dazhao_r', hurt: '', ko: '' },
      faceDefault: 1,      // 资源本身朝右；face=1 朝右、-1 朝左
      speed: 275,          // 横向速度（虚拟 px/s）
      depthSpeed: 92,      // 纵深速度
      height: 236,         // 角色在虚拟舞台上的目标身高（px）
      weight: 1,           // 越大越不容易被击退
      tint: 0xe0453c,
      stars: ['★★★★', '★★★'],
      /* 资源实测锚点修正：dx 水平、dy 脚底相对包围盒底部 */
      anchorFix: { dx: 0, dy: 0 },
      /* 测量包围盒时跳过的槽位（这套 spine 自带地面贴花，会干扰脚底定位） */
      boundsIgnore: '^(dimian|eye_zun)',
      /* 大招表：一段，怒气一次清空 */
      spells: [
        {
          name: '魔人斩', cost: 100, dur: 1.55, lunge: 120, flash: .22, zoom: 1.1, slow: .92,
          hits: [
            { at: .34, to: .50, dmg: 55, range: 205, kb: 40, hs: .06 },
            { at: .58, to: .74, dmg: 55, range: 210, kb: 40, hs: .06 },
            { at: .84, to: 1.04, dmg: 128, range: 232, kb: 210, hs: .16 }
          ]
        }
      ]
    },
    {
      id: 'kate',
      name: 'Kate',
      title: '机械 · 旋刃',
      unlocked: true,
      spine: 'assets/Kate/1.json',
      effect: 'assets/Kate/1_effect.json',   // 特效副骨架，与主体同坐标叠加
      anims: {
        idle: 'battle_idle',   // 呼吸待机
        walk: 'idle',          // 武器旋转的移动姿态
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源本身朝左：挥剑方向与飞剑特效都指向 -x
      speed: 292,
      depthSpeed: 104,
      height: 232,
      weight: .92,
      tint: 0x6fd0ff,
      stars: ['★★★', '★★★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_shadow|W_|propeller|pin)',
      /* 招式帧数据按 tools/char_curve.js?char=kate 的实测前伸标定（镜像后：前伸 = -x）。
       * 平A 举剑蓄力到 35% 才向前挥（37.5% 前伸冲到 370，之后保持 277），
       * 所以三段判定都放在 38%~62%，range 仍取保守值，别让这把长刀比 Dante 还手长。
       * 旋刃 27%~57% 刀身在前、62% 后飞剑离手；裂风有两个前伸峰（12%、27%）与 77% 后的回扫；
       * 终焉前 32% 只是抬手（前伸 150），52% 之后气场撑到 577，靠 lunge 冲脸。 */
      atk: [
        { dur: .58, hits: [{ at: .22, to: .35, dmg: 58, range: 158, kb: 54, hs: .07 }], lunge: 46, chainAfter: .38 },
        { dur: .54, hits: [{ at: .20, to: .33, dmg: 50, range: 152, kb: 48, hs: .07 }], lunge: 58, chainAfter: .36 },
        { dur: .72, hits: [{ at: .27, to: .44, dmg: 74, range: 166, kb: 132, hs: .12 }], lunge: 74, chainAfter: .99 }
      ],
      spells: [
        {
          name: '旋刃', cost: 40, dur: 1.5, lunge: 84, flash: .12, zoom: 1.06, slow: .95,
          hits: [
            { at: .50, to: .74, dmg: 60, range: 210, kb: 62, hs: .07 },
            { at: .82, to: 1.16, dmg: 76, range: 235, kb: 96, hs: .09 }
          ]
        },
        {
          name: '裂风', cost: 65, dur: 1.7, lunge: 120, flash: .18, zoom: 1.08, slow: .92,
          hits: [
            { at: .22, to: .50, dmg: 68, range: 215, kb: 74, hs: .07 },
            { at: 1.08, to: 1.36, dmg: 104, range: 205, kb: 158, hs: .12 }
          ]
        },
        {
          name: '终焉', cost: 100, dur: 3.2, lunge: 150, flash: .42, zoom: 1.16, slow: .8,
          hits: [
            { at: .60, to: .90, dmg: 66, range: 132, kb: 52, hs: .06 },
            { at: 1.30, to: 1.60, dmg: 66, range: 136, kb: 52, hs: .06 },
            { at: 2.00, to: 2.35, dmg: 82, range: 146, kb: 70, hs: .08 },
            { at: 2.60, to: 3.05, dmg: 152, range: 168, kb: 232, hs: .18 }
          ]
        }
      ]
    },
    {
      id: 'tia',
      name: 'Tia',
      title: '赤刃 · 双剑',
      unlocked: true,
      spine: 'assets/Tia/2.json',
      effect: 'assets/Tia/2_effect.json',
      anims: {
        idle: 'battle_idle',
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: 1,       // 资源本身朝右，出招轨迹指向 +x
      speed: 300,
      depthSpeed: 100,
      height: 230,
      weight: .9,
      tint: 0xff5f7a,
      stars: ['★★★★', '★★★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_shadow|eff_|innerline|blade|swordS)',
      /* 招式帧数据按 tools/char_curve.js 实测（前伸相对身体锚点，单位＝虚拟 px）。
       * 平A 有两记前伸峰：15%~25%（110）和 72%~80%（123），中间 32%~67% 是收剑蓄力，
       * 所以前两段吃第一个峰，第三段吃第二个峰，range 压在 Dante 之下。
       * 赤斩 37%~52% 巨刃下劈（峰值 332）、67% 后是拖刀弧；疾影是突进技，
       * 7%~22% 边冲边砍（身体前移 8→83），77% 才补最后一刀；
       * 暗华 0~40% 只是起手，42% 之后动画给根骨推了一大段镜头位移，渲染层会把这段位移丢掉
       * （人还站在判定点上，爆发图跑屏幕外去了），所以判定按爆发节奏平铺四段，
       * 冲击感交给引擎自己的命中特效，靠 lunge 冲脸。 */
      atk: [
        { dur: .56, hits: [{ at: .07, to: .15, dmg: 54, range: 158, kb: 50, hs: .07 }], lunge: 52, chainAfter: .30 },
        { dur: .52, hits: [{ at: .06, to: .14, dmg: 48, range: 154, kb: 46, hs: .07 }], lunge: 62, chainAfter: .28 },
        { dur: .74, hits: [{ at: .50, to: .60, dmg: 70, range: 170, kb: 126, hs: .12 }], lunge: 78, chainAfter: .99 }
      ],
      spells: [
        {
          name: '赤斩', cost: 40, dur: 1.5, lunge: 96, flash: .14, zoom: 1.07, slow: .94,
          hits: [
            { at: .55, to: .74, dmg: 62, range: 200, kb: 66, hs: .08 },
            { at: 1.00, to: 1.22, dmg: 84, range: 212, kb: 104, hs: .1 }
          ]
        },
        {
          name: '疾影', cost: 65, dur: 1.7, lunge: 150, flash: .2, zoom: 1.08, slow: .9,
          hits: [
            { at: .12, to: .36, dmg: 56, range: 186, kb: 44, hs: .06 },
            { at: .38, to: .46, dmg: 62, range: 192, kb: 60, hs: .07 },
            { at: 1.3, to: 1.44, dmg: 98, range: 200, kb: 168, hs: .13 }
          ]
        },
        {
          name: '暗华', cost: 100, dur: 2.8, lunge: 140, flash: .4, zoom: 1.16, slow: .82,
          hits: [
            { at: .55, to: .85, dmg: 58, range: 150, kb: 48, hs: .06 },
            { at: 1.05, to: 1.35, dmg: 62, range: 156, kb: 50, hs: .06 },
            { at: 1.55, to: 1.9, dmg: 78, range: 162, kb: 72, hs: .08 },
            { at: 2.15, to: 2.6, dmg: 150, range: 186, kb: 226, hs: .18 }
          ]
        }
      ]
    },
    { id: 'verga', name: 'Vergil', title: '待解锁', unlocked: false, placeholder: true },
    { id: 'nero', name: 'Nero', title: '待解锁', unlocked: false, placeholder: true }
  ];

  M.SCENES = [
    { id: 'cathedral', name: '废墟教堂', img: 'assets/scenes/scene_cathedral.jpg', tint: 0x2a3550, fog: .18 },
    { id: 'rooftop', name: '霓虹天台', img: 'assets/scenes/scene_rooftop.jpg', tint: 0x1b2a3a, fog: .12 },
    { id: 'lock3', name: '敬请期待', locked: true }
  ];

  M.DIFFS = [
    { name: '简易', react: .34, aggro: .32, combo: .25, spUse: .35, mistake: .35 },
    { name: '中等', react: .19, aggro: .58, combo: .55, spUse: .7, mistake: .16 },
    { name: '困难', react: .10, aggro: .82, combo: .85, spUse: .95, mistake: .05 }
  ];

  M.UTIL = {
    clamp: function (v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    rand: function (a, b) { return a + Math.random() * (b - a); },
    pick: function (arr) { return arr[(Math.random() * arr.length) | 0]; }
  };
})(window);

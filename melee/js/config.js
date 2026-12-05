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
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'run',           // 左右/上下移动时使用奔跑动画（主副骨架均有 run）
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
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源本身朝左：双剑与突刺轨迹都指向 -x，需要整体镜像
      speed: 300,
      depthSpeed: 100,
      height: 230,
      weight: .9,
      tint: 0xff5f7a,
      stars: ['★★★★', '★★★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_shadow|eff_|innerline|blade|swordS)',
      /* 招式帧数据按 tools/char_curve.js 实测（前伸＝剑尖相对身体锚点，单位＝虚拟 px）。
       * 平A 双剑常驻身前 220 左右，32%~37% 有一记突刺峰（394），50% 之后是收招弧（376），
       * 所以三段判定压在身前距离上，range 收到 Dante 之下。
       * 赤斩 0~50% 是举剑过头的蓄力（剑反而在身后 333），52%~63% 才是巨刃下劈（剑 273＋残影 383），
       * 67% 之后拖刀弧铺满身前，两段判定分别吃下劈和拖刀。
       * 疾影 0~20% 压低身位突进、剑收在身后，22%~30% 前斩（444），32% 之后只剩拖尾残影（864）；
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
            { at: .79, to: .95, dmg: 62, range: 200, kb: 66, hs: .08 },
            { at: 1.00, to: 1.22, dmg: 84, range: 212, kb: 104, hs: .1 }
          ]
        },
        {
          name: '疾影', cost: 65, dur: 1.7, lunge: 150, flash: .2, zoom: 1.08, slow: .9,
          hits: [
            { at: .38, to: .52, dmg: 56, range: 186, kb: 44, hs: .06 },
            { at: .55, to: .70, dmg: 62, range: 192, kb: 60, hs: .07 },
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
    {
      id: 'verga',
      name: 'Vergil',
      title: '稚子 · 战锤',
      unlocked: true,
      spine: 'assets/Vergil/5.json',
      anims: {
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源朝左：抡锤轨迹指向 -x
      speed: 272,
      depthSpeed: 92,
      height: 234,
      weight: 1.06,
      tint: 0x2ec5b6,
      stars: ['★★★★★', '★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(shadow|weapon|eff_)',
      /* 实测（tools/char_scan.js + _analyze.py，单位＝虚拟 px，已扣掉渲染层丢掉的根骨位移）：
       * 平A 起手有一记 190 的预摆，38% 之后锤头才压到身前 260 并一路挂到尾。
       * 碎岩 前 50% 是把锤举过头（锤反而收到身后），52% 之后才砸下来并推到 457；
       * 裂地 整段都在收势蓄力，只有 78% 之后那一记砸地够得着人；
       * 陨坠 前 72% 是原地举锤（身前只 200），75% 之后锤压到 769，末段靠 lunge 补。 */
      atk: [
        { dur: .56, hits: [{ at: .22, to: .34, dmg: 60, range: 176, kb: 52, hs: .07 }], lunge: 54, chainAfter: .28 },
        { dur: .52, hits: [{ at: .24, to: .36, dmg: 54, range: 172, kb: 50, hs: .07 }], lunge: 64, chainAfter: .26 },
        { dur: .70, hits: [{ at: .34, to: .52, dmg: 78, range: 186, kb: 130, hs: .12 }], lunge: 80, chainAfter: .99 }
      ],
      spells: [
        {
          name: '碎岩', cost: 40, dur: 1.35, lunge: 104, flash: .16, zoom: 1.07, slow: .93,
          hits: [
            { at: .72, to: .94, dmg: 64, range: 208, kb: 60, hs: .07 },
            { at: 1.06, to: 1.30, dmg: 92, range: 218, kb: 150, hs: .11 }
          ]
        },
        {
          name: '裂地', cost: 65, dur: 1.9, lunge: 126, flash: .24, zoom: 1.09, slow: .9,
          hits: [
            { at: 1.42, to: 1.60, dmg: 70, range: 210, kb: 62, hs: .07 },
            { at: 1.64, to: 1.88, dmg: 100, range: 218, kb: 176, hs: .12 }
          ]
        },
        {
          name: '陨坠', cost: 100, dur: 2.8, lunge: 150, flash: .44, zoom: 1.17, slow: .82,
          hits: [
            { at: 1.05, to: 1.30, dmg: 58, range: 168, kb: 50, hs: .06 },
            { at: 1.62, to: 1.86, dmg: 62, range: 176, kb: 54, hs: .06 },
            { at: 2.10, to: 2.42, dmg: 78, range: 200, kb: 80, hs: .09 },
            { at: 2.46, to: 2.78, dmg: 152, range: 224, kb: 230, hs: .18 }
          ]
        }
      ]
    },
    {
      id: 'nero',
      name: 'Nero',
      title: '紫氅 · 肩炮',
      unlocked: true,
      spine: 'assets/Nero/3.json',
      effect: 'assets/Nero/3_effect.json',
      anims: {
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源朝左：肩炮与炮口风都指向 -x
      speed: 288,
      depthSpeed: 100,
      height: 236,
      weight: 1.02,
      tint: 0x3f74e0,
      stars: ['★★★★', '★★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_|weapon|dust)',
      /* 平A 17% 就把炮管甩到身前 330，之后一直挂在 240~300，判定给得早但不给超长 range。
       * 速射 有两个前伸峰（18% 与 47%~52% 的 462），后段是持续的炮口风；
       * 蓄炮 动画把根骨推了 -290（渲染层丢掉），量到的 800 多是冲脸位移，只能靠 lunge 顶上；
       * 歼灭 6 秒的长段同样带 -275 的根骨位移，判定按爆发节奏平铺四段。 */
      atk: [
        { dur: .62, hits: [{ at: .12, to: .21, dmg: 58, range: 170, kb: 56, hs: .07 }], lunge: 48, chainAfter: .30 },
        { dur: .58, hits: [{ at: .11, to: .20, dmg: 52, range: 166, kb: 50, hs: .07 }], lunge: 60, chainAfter: .28 },
        { dur: .78, hits: [{ at: .50, to: .66, dmg: 76, range: 180, kb: 134, hs: .12 }], lunge: 76, chainAfter: .99 }
      ],
      spells: [
        {
          name: '速射', cost: 40, dur: 2.0, lunge: 96, flash: .16, zoom: 1.07, slow: .93,
          hits: [
            { at: .38, to: .60, dmg: 60, range: 196, kb: 60, hs: .07 },
            { at: .92, to: 1.34, dmg: 88, range: 210, kb: 120, hs: .1 }
          ]
        },
        {
          name: '蓄炮', cost: 65, dur: 2.2, lunge: 132, flash: .22, zoom: 1.09, slow: .9,
          hits: [
            { at: .86, to: 1.10, dmg: 66, range: 186, kb: 60, hs: .07 },
            { at: 1.30, to: 1.60, dmg: 74, range: 194, kb: 82, hs: .08 },
            { at: 1.72, to: 2.12, dmg: 126, range: 206, kb: 186, hs: .15 }
          ]
        },
        {
          name: '歼灭', cost: 100, dur: 3.8, lunge: 170, flash: .42, zoom: 1.16, slow: .82,
          hits: [
            { at: .95, to: 1.25, dmg: 60, range: 162, kb: 52, hs: .06 },
            { at: 1.55, to: 1.90, dmg: 66, range: 170, kb: 56, hs: .07 },
            { at: 2.35, to: 2.75, dmg: 84, range: 188, kb: 84, hs: .09 },
            { at: 3.15, to: 3.62, dmg: 156, range: 206, kb: 238, hs: .18 }
          ]
        }
      ]
    },
    {
      id: 'lady',
      name: 'Lady',
      title: '白裙 · 手铳',
      unlocked: true,
      spine: 'assets/Lady/4.json',
      anims: {
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源朝左：枪口与炮光都指向 -x
      speed: 276,
      depthSpeed: 96,
      height: 228,
      weight: .94,
      tint: 0xf0d26b,
      stars: ['★★★★', '★★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(shadow|gun|eff_)',
      /* 她是远程：42% 枪口一次点亮，身前直接铺到 490 并且一直亮到收尾，
       * 但那是炮光不是刀刃，range 仍然只给到刀枪之间，别让她隔着半个屏幕打人。
       * 铳鸣 与平A 是同一段动作（资源里 skill1 复刻了 attack），靠时长和伤害拉开差距；
       * 轰爆 前 57% 只是举炮，60% 之后炮口才压上来；灭却 要等到 62% 才进入射程。 */
      atk: [
        { dur: .56, hits: [{ at: .24, to: .34, dmg: 56, range: 172, kb: 50, hs: .07 }], lunge: 34, chainAfter: .30 },
        { dur: .52, hits: [{ at: .26, to: .36, dmg: 50, range: 168, kb: 48, hs: .07 }], lunge: 38, chainAfter: .28 },
        { dur: .68, hits: [{ at: .44, to: .60, dmg: 72, range: 180, kb: 124, hs: .12 }], lunge: 46, chainAfter: .99 }
      ],
      spells: [
        {
          name: '铳鸣', cost: 40, dur: .9, lunge: 60, flash: .12, zoom: 1.06, slow: .95,
          hits: [
            { at: .38, to: .54, dmg: 60, range: 202, kb: 58, hs: .07 },
            { at: .58, to: .78, dmg: 82, range: 212, kb: 110, hs: .1 }
          ]
        },
        {
          name: '轰爆', cost: 65, dur: 1.3, lunge: 78, flash: .2, zoom: 1.08, slow: .92,
          hits: [
            { at: .72, to: .92, dmg: 66, range: 206, kb: 66, hs: .07 },
            { at: .98, to: 1.24, dmg: 104, range: 216, kb: 158, hs: .12 }
          ]
        },
        {
          name: '灭却', cost: 100, dur: 2.6, lunge: 112, flash: .4, zoom: 1.15, slow: .84,
          hits: [
            { at: 1.50, to: 1.72, dmg: 66, range: 198, kb: 58, hs: .07 },
            { at: 1.80, to: 2.06, dmg: 72, range: 206, kb: 78, hs: .08 },
            { at: 2.14, to: 2.56, dmg: 146, range: 218, kb: 226, hs: .18 }
          ]
        }
      ]
    },
    {
      id: 'lolita',
      name: 'Lolita',
      title: '金冠 · 臼炮',
      unlocked: true,
      spine: 'assets/Lolita/6.json',
      effect: 'assets/Lolita/6_effect.json',
      anims: {
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源朝左：臼炮的抬管与炮口风都指向 -x
      speed: 296,
      depthSpeed: 106,
      height: 224,
      weight: .88,
      tint: 0xffa24a,
      stars: ['★★★', '★★★★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_|weapon)',
      /* 平A 32% 才把炮管压到身前（250），65% 之后回抬又涨到 330，判定分两段用；
       * 疾射 用的是同一段 attack，但背后的炮管从头到尾挂着 206，起手就能蹭到人；
       * 弹幕 动画里她整个人冲出去 250（根骨位移渲染层不留），所以前段判定偏保守；
       * 终幕 整段身前只有 126，纯粹是原地架炮齐射，判定平铺四段、靠 lunge 冲脸。 */
      atk: [
        { dur: .66, hits: [{ at: .21, to: .31, dmg: 56, range: 164, kb: 50, hs: .07 }], lunge: 50, chainAfter: .34 },
        { dur: .60, hits: [{ at: .22, to: .32, dmg: 50, range: 160, kb: 48, hs: .07 }], lunge: 58, chainAfter: .32 },
        { dur: .80, hits: [{ at: .46, to: .66, dmg: 74, range: 172, kb: 128, hs: .12 }], lunge: 70, chainAfter: .99 }
      ],
      spells: [
        {
          name: '疾射', cost: 40, dur: 1.5, lunge: 80, flash: .14, zoom: 1.06, slow: .94,
          hits: [
            { at: .06, to: .40, dmg: 52, range: 180, kb: 44, hs: .06 },
            { at: .50, to: .70, dmg: 66, range: 192, kb: 96, hs: .08 },
            { at: 1.00, to: 1.36, dmg: 96, range: 200, kb: 160, hs: .12 }
          ]
        },
        {
          name: '弹幕', cost: 65, dur: 2.2, lunge: 126, flash: .22, zoom: 1.09, slow: .91,
          hits: [
            { at: 1.20, to: 1.62, dmg: 70, range: 196, kb: 66, hs: .08 },
            { at: 1.72, to: 2.14, dmg: 132, range: 212, kb: 186, hs: .14 }
          ]
        },
        {
          name: '终幕', cost: 100, dur: 3.4, lunge: 160, flash: .42, zoom: 1.16, slow: .83,
          hits: [
            { at: .80, to: 1.15, dmg: 58, range: 150, kb: 48, hs: .06 },
            { at: 1.45, to: 1.85, dmg: 64, range: 156, kb: 52, hs: .06 },
            { at: 2.15, to: 2.55, dmg: 80, range: 164, kb: 72, hs: .08 },
            { at: 2.85, to: 3.30, dmg: 148, range: 182, kb: 226, hs: .18 }
          ]
        }
      ]
    },
    {
      id: 'jimmy',
      name: 'Jimmy',
      title: '星核 · 环杖',
      unlocked: true,
      spine: 'assets/Jimmy/7.json',
      anims: {
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源朝左：环杖与激光都架在 -x 一侧
      speed: 262,
      depthSpeed: 88,
      height: 238,
      weight: 1.12,
      tint: 0x9d7bff,
      stars: ['★★★★★', '★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_|W_|Weff_|laser|LLL)',
      /* 7_effect.json 缺 atlas，等重新导出后再挂 effect 副骨架（8.json 同样先搁置）。
       * 平A 45% 环杖才顶到身前（177），之后一路挂在 150，判定压在峰上；
       * 双星 50%~90% 是持续推进的杖头，末段掉得很快，别把判定放到 95% 之后；
       * 光轮 曲线很碎（20%~50% 与 80%~97% 两段），按爆发点铺三段；
       * 湮灭环 5.57 秒，25% 之后身前常驻 240~320，判定铺四段吃满整段。 */
      atk: [
        { dur: .60, hits: [{ at: .27, to: .38, dmg: 58, range: 162, kb: 56, hs: .07 }], lunge: 40, chainAfter: .30 },
        { dur: .56, hits: [{ at: .28, to: .40, dmg: 52, range: 158, kb: 52, hs: .07 }], lunge: 44, chainAfter: .28 },
        { dur: .74, hits: [{ at: .34, to: .50, dmg: 76, range: 168, kb: 132, hs: .12 }], lunge: 56, chainAfter: .99 }
      ],
      spells: [
        {
          name: '双星', cost: 40, dur: 1.45, lunge: 66, flash: .14, zoom: 1.07, slow: .94,
          hits: [
            { at: .72, to: 1.00, dmg: 64, range: 196, kb: 62, hs: .07 },
            { at: 1.06, to: 1.32, dmg: 98, range: 208, kb: 140, hs: .11 }
          ]
        },
        {
          name: '光轮', cost: 65, dur: 2.6, lunge: 92, flash: .22, zoom: 1.08, slow: .92,
          hits: [
            { at: .55, to: .78, dmg: 58, range: 180, kb: 52, hs: .06 },
            { at: 1.08, to: 1.32, dmg: 66, range: 188, kb: 70, hs: .07 },
            { at: 2.06, to: 2.48, dmg: 130, range: 204, kb: 190, hs: .15 }
          ]
        },
        {
          name: '湮灭环', cost: 100, dur: 3.6, lunge: 140, flash: .44, zoom: 1.17, slow: .82,
          hits: [
            { at: .95, to: 1.30, dmg: 60, range: 186, kb: 54, hs: .06 },
            { at: 1.60, to: 1.98, dmg: 66, range: 192, kb: 62, hs: .07 },
            { at: 2.30, to: 2.72, dmg: 82, range: 200, kb: 84, hs: .09 },
            { at: 3.00, to: 3.50, dmg: 154, range: 214, kb: 232, hs: .18 }
          ]
        }
      ]
    },
    {
      id: 'tom',
      name: 'Tom',
      title: '黑纱 · 十架',
      unlocked: true,
      spine: 'assets/Tom/8.json',
      effect: 'assets/Tom/8_effect.json',
      anims: {
        idle: 'idle',          // 站立待机（停止移动时播放）
        walk: 'idle',
        attack: 'attack',
        sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate',
        hurt: 'hit', ko: 'death'
      },
      faceDefault: -1,      // 资源朝左：十架杖与紫色光束都在 -x 一侧
      speed: 270,
      depthSpeed: 92,
      height: 196,         // 3.7 资源量到的 stance 只到眼睛，按 tools/char_scale.js 的实渲身高折算
      weight: .96,
      tint: 0xa94dff,
      stars: ['★★★★', '★★'],
      anchorFix: { dx: 0, dy: 0 },
      boundsIgnore: '^(eff_|shadow|dust)',
      /* Spine 3.7 导出、部件全是 mesh，区域附件量不到尺寸，曲线改用 tools/char_reach.js 量（身体取 body 骨骼）。
       * 平A 前 55% 只是举杖，63% 之后杖身横扫到 216，判定压在 65%~88%；
       * 十字焰 18%~30% 杖头亮起，75% 后白色新月离手飞到 480 开外，末段留一次远距离判定；
       * 紫曜爆 8%~13% 抬手引球，55% 起紫球在身前炸开并一路推到 88%；
       * 长夜炮 38%~60% 是把光往身后收（蓄力），63% 光束出手后能铺满整屏，判定铺三段吃满。 */
      atk: [
        { dur: .62, hits: [{ at: .40, to: .55, dmg: 58, range: 178, kb: 54, hs: .07 }], lunge: 42, chainAfter: .40 },
        { dur: .58, hits: [{ at: .38, to: .52, dmg: 50, range: 174, kb: 48, hs: .07 }], lunge: 50, chainAfter: .38 },
        { dur: .74, hits: [{ at: .46, to: .64, dmg: 78, range: 190, kb: 132, hs: .12 }], lunge: 62, chainAfter: .99 }
      ],
      spells: [
        {
          name: '十字焰', cost: 40, dur: 1.5, lunge: 44, flash: .14, zoom: 1.06, slow: .95,
          hits: [
            { at: .27, to: .50, dmg: 62, range: 200, kb: 60, hs: .07 },
            { at: 1.13, to: 1.42, dmg: 92, range: 236, kb: 150, hs: .12 }
          ]
        },
        {
          name: '紫曜爆', cost: 65, dur: 1.5, lunge: 56, flash: .20, zoom: 1.07, slow: .93,
          hits: [
            { at: .12, to: .26, dmg: 56, range: 190, kb: 52, hs: .06 },
            { at: .83, to: 1.05, dmg: 66, range: 212, kb: 70, hs: .07 },
            { at: 1.10, to: 1.32, dmg: 78, range: 226, kb: 168, hs: .13 }
          ]
        },
        {
          name: '长夜炮', cost: 100, dur: 3.2, lunge: 70, flash: .40, zoom: 1.14, slow: .85,
          hits: [
            { at: 2.02, to: 2.30, dmg: 82, range: 226, kb: 54, hs: .06 },
            { at: 2.40, to: 2.72, dmg: 88, range: 240, kb: 62, hs: .07 },
            { at: 2.80, to: 3.15, dmg: 150, range: 258, kb: 224, hs: .18 }
          ]
        }
      ]
    }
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

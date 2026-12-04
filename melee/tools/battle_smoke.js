/* 无头逻辑冒烟测试：stub 掉 Pixi/DOM，跑 60 秒战斗，断言状态机与伤害流转
 * node tools/battle_smoke.js */
const path = require('path');
const fs = require('fs');
const vm = require('vm');

/* ---------- Pixi / DOM 桩 ---------- */
class Container {
  constructor() { this.children = []; this.x = 0; this.y = 0; this.scale = { x: 1, y: 1, set(a, b) { this.x = a; this.y = b || a; } }; }
  addChild(c) { this.children.push(c); c.parent = this; return c; }
  removeChild(c) { this.children = this.children.filter(x => x !== c); }
  removeChildren() { this.children = []; }
  destroy() {}
  clear() {}
  beginFill() {} drawRect() {} drawCircle() {} drawEllipse() {} endFill() {} lineStyle() {} moveTo() {} lineTo() {} arc() {}
}
class Graphics extends Container {}
class Sprite extends Container {
  constructor() { super(); this.anchor = { set() {} }; this.texture = { width: 1200, height: 800 }; this.width = 0; this.height = 0; }
  static from() { return new Sprite(); }
}
class Text extends Container { constructor() { super(); this.width = 10; this.height = 10; this.style = {}; } }
class Application {
  constructor() {
    this.stage = new Container();
    this.screen = { width: 960, height: 540 };
    this.renderer = { width: 960, height: 540, resolution: 1 };
    this.ticker = { add() {} };
  }
}
const spineStub = {
  Spine: class {
    constructor() {
      this.stateData = {
        defaultMix: 0,
        skeletonData: { findAnimation: (n) => ({ duration: 1.5, name: n }) }
      };
      this.state = {
        tracks: [{}], defaultMix: 0,
        setAnimation(i, n) { this.tracks[0].animation = { name: n, duration: 1.5 }; this._n = n; },
        addAnimation() {}, update() {}, apply() {}
      };
      this.skeleton = { slots: [], updateWorldTransform() {} };
      this.scale = { x: 1, y: 1, set(a, b) { this.x = a; this.y = b || a; } };
      this.texture = { width: 100, height: 100 };
    }
    update() {} getBounds() { return { x: -50, y: -100, width: 100, height: 100 }; }
  }
};
const PIXI = {
  Container, Graphics, Sprite, Text, Application, spine: spineStub,
  Assets: { load: () => Promise.resolve({ spineData: { version: '3.8.75' } }) },
  settings: {}
};

/* ---------- DOM 桩 ---------- */
function el(id) {
  var mk = () => { var s = new Set(); return { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c), toggle: (c, f) => { f ? s.add(c) : s.delete(c); } }; };
  return {
    id, textContent: '', innerHTML: '', hidden: false, style: {},
    classList: mk(), dataset: {}, children: [],
    parentNode: { classList: mk() },
    appendChild() {}, querySelector: () => el('q'), querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 400 }),
    addEventListener() {}, closest: () => null, onclick: null
  };
}
const els = {};
const document = {
  getElementById: (id) => els[id] || (els[id] = el(id)),
  createElement: () => el('new'),
  querySelectorAll: () => [], querySelector: () => el('q'),
  addEventListener() {}, body: el('body'), hidden: false
};

/* ---------- 运行游戏脚本 ---------- */
const sandbox = {
  window: null, document, PIXI, console, setTimeout, clearTimeout, performance,
  URLSearchParams, Math, JSON, Promise, Date,
  addEventListener: () => {}, matchMedia: () => ({ matches: false, addEventListener: () => {} })
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
for (const f of ['config.js', 'audio.js', 'fx.js', 'actor.js', 'input.js', 'ai.js', 'battle.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), sandbox, { filename: f });
}

const M = sandbox.MELEE;
/* orient.js 依赖真实视口，这里只给逻辑尺寸 */
M.Orient = { w: () => 844, h: () => 390, point: (e) => ({ x: e.clientX, y: e.clientY }), rect: (r) => r };
M.Input.init();
const assert = [];
function ok(name, cond, extra) { assert.push([name, !!cond, extra]); }

/* 战斗不需要真实音频/渲染 */
M.Sound.resume = () => {};

M.Battle.attach(new Application());
M.Battle.resize(960, 540);

const scene = M.SCENES[0];

function fakeSrc(nSp) {
  var s = { mx: 0, my: 0, atk: false, sp: [] };
  for (var i = 0; i < nSp; i++) s.sp.push(false);
  return {
    read: function () { return s; },
    clear: function (k, idx) { if (k === 'sp') s.sp[idx] = false; else s[k] = false; },
    st: s
  };
}

function runFight(charIdx) {
  const char = M.CHARS[charIdx];
  char.boundsIgnore = null;
  return M.loadCharData(char).then(() => {
    return M.Battle.start({ char, scene, diff: 2, onEnd: (r) => { M._result = r; } }).then(() => {
      const st = M.Battle.state();
      const p = st.fighters[0], e = st.fighters[1];
      const nSp = (char.spells || []).length;
      ok(char.name + ' · 两名参战者', st.fighters.length === 2);
      ok(char.name + ' · 初始 HP', p.hp === M.CFG.HP && e.hp === M.CFG.HP);
      ok(char.name + ' · 大招列数', nSp >= 1 && nSp <= M.CFG.SPELL_MAX, nSp);

      for (let i = 0; i < 120; i++) M.Battle.update(1 / 60);      // 快进开场
      ok(char.name + ' · 进入战斗阶段', st.phase === 'fight', st.phase);

      const src = fakeSrc(nSp);
      p.src = src;

      /* 玩家完全不动：验证 AI 会自己拉近距离并打中人 */
      for (let i = 0; i < 300 && p.hp > M.CFG.HP * .4; i++) M.Battle.update(1 / 60);
      ok(char.name + ' · CPU 主动进攻', p.hp < M.CFG.HP, 'player hp=' + p.hp);

      let frames = 0, spFired = [], koSeen = false;
      while (frames++ < 1200 && e.hp > 0 && p.hp > 0) {
        e.x = p.x + 120; e.z = p.z;                               // 保持在普攻链的判定距离内
        src.st.atk = frames % 40 < 24;                            // 人类节奏，留给 CPU 反应窗口
        if (p.state === 'idle') {
          if (p.energy >= nSp * 20 && Math.random() < .5) {        // 轮流放大招
            const i = spFired.length % nSp;
            src.st.sp[i] = true;
            spFired.push(i);
          }
        }
        M.Battle.update(1 / 60);
        if (e.state === 'ko') koSeen = true;
      }
      for (let i = 0; i < 1200 && st.phase !== 'over'; i++) M.Battle.update(1 / 60);
      const dmgDone = M.CFG.HP - e.hp;
      ok(char.name + ' · 普攻造成伤害', dmgDone > 0, 'dealt=' + dmgDone + ' frames=' + frames);
      ok(char.name + ' · 怒气累积', p.energy > 0 || e.energy > 0);
      ok(char.name + ' · 大招全部起手过', spFired.length >= nSp, JSON.stringify(spFired));
      ok(char.name + ' · 战斗结束', st.phase === 'over' || e.hp <= 0 || p.hp <= 0 || koSeen, st.phase);
      M.Battle.update(1 / 60);
      const r = M._result;
      ok(char.name + ' · 结算回调触发', !!r, JSON.stringify(r));
      ok(char.name + ' · 结果值合法', !r || ['win', 'lose', 'draw'].includes(r.result), r && r.result);
    });
  });
}

/* CPU 可以是非镜像角色：验证 opts.cpu 生效 */
function runCross(pIdx, cIdx) {
  const char = M.CHARS[pIdx], cpu = M.CHARS[cIdx];
  char.boundsIgnore = cpu.boundsIgnore = null;
  return Promise.all([M.loadCharData(char), M.loadCharData(cpu)]).then(() =>
    M.Battle.start({ char: char, cpu: cpu, scene, diff: 1, onEnd: () => {} }).then(() => {
      const st = M.Battle.state();
      ok('跨角色 · 1P 选人', st.fighters[0].char.id === char.id, st.fighters[0].char.id);
      ok('跨角色 · CPU 选人', st.fighters[1].char.id === cpu.id, st.fighters[1].char.id);
      ok('跨角色 · CPU 名字上 HUD', els.nm2.textContent.indexOf(cpu.name) >= 0, els.nm2.textContent);
      ok('跨角色 · 默认朝向相对', st.fighters[0].face === 1 && st.fighters[1].face === -1,
        st.fighters[0].face + '/' + st.fighters[1].face);
      for (let i = 0; i < 120; i++) M.Battle.update(1 / 60);
      ok('跨角色 · 战斗可推进', st.phase === 'fight', st.phase);
    }));
}

/* 朝向跟随左右操作，松手回身面向对手 */
function runFacing(charIdx) {
  const char = M.CHARS[charIdx];
  char.boundsIgnore = null;
  return M.loadCharData(char).then(() =>
    M.Battle.start({ char, scene, diff: 1, onEnd: () => {} }).then(() => {
      const st = M.Battle.state(), p = st.fighters[0], e = st.fighters[1];
      for (let i = 0; i < 120; i++) M.Battle.update(1 / 60);
      const src = fakeSrc((char.spells || []).length);
      p.src = src;
      e.x = p.x + 260; e.z = p.z;                         // 钉住对手，让期望朝向可算
      src.st.mx = -1; for (let i = 0; i < 6; i++) M.Battle.update(1 / 60);
      ok(char.name + ' · 朝向 · 左移翻向左', p.face === -1, p.face);
      src.st.mx = 0; p.face = -1;                         // 背对对手松手
      for (let i = 0; i < 6; i++) M.Battle.update(1 / 60);
      ok(char.name + ' · 朝向 · 松手回身朝对手', p.face === (e.x > p.x ? 1 : -1), p.face);
      src.st.mx = 1; for (let i = 0; i < 6; i++) M.Battle.update(1 / 60);
      ok(char.name + ' · 朝向 · 右移翻向右', p.face === 1, p.face);
      src.st.mx = 0; for (let i = 0; i < 6; i++) M.Battle.update(1 / 60);
      ok(char.name + ' · 朝向 · 静止仍向右', p.face === 1, p.face);
    }));
}

/* 背对对手、贴着对手出招也要打得到（判定用中心横向距，不回身就是整段落空） */
function runBackHit(charIdx) {
  const char = M.CHARS[charIdx];
  char.boundsIgnore = null;
  return M.loadCharData(char).then(() =>
    M.Battle.start({ char, scene, diff: 1, onEnd: () => {} }).then(() => {
      const st = M.Battle.state(), p = st.fighters[0], e = st.fighters[1];
      for (let i = 0; i < 120; i++) M.Battle.update(1 / 60);
      const src = fakeSrc((char.spells || []).length);
      p.src = src;
      e.src.think = function () {};
      const nil = { mx: 0, my: 0, atk: false, sp: [] };
      e.src.read = () => nil; e.src.clear = function () {};
      e.hp = M.CFG.HP; p.hp = M.CFG.HP;
      e.x = p.x + 150; e.z = p.z + 26;                    // 同一条水平线附近
      p.face = -1;                                        // 起手瞬间背对对手
      src.st.atk = true;
      for (let i = 0; i < 90 && (p.state === 'atk' || p.state === 'sp' || p.state === 'idle') && e.hp === M.CFG.HP; i++) {
        e.x = Math.max(e.x, p.x + 140);
        M.Battle.update(1 / 60);
      }
      ok(char.name + ' · 背对起手能命中', e.hp < M.CFG.HP, 'hp=' + e.hp + ' face=' + p.face);
    }));
}

let chain = Promise.resolve();
M.CHARS.forEach((c, i) => { chain = chain.then(() => runFight(i)); });
[[0, 3], [3, 0], [1, 4], [4, 1], [2, 5], [5, 2], [6, 7], [7, 6], [3, 6], [7, 1], [8, 0], [2, 8]]
  .forEach(([p, c]) => { chain = chain.then(() => runCross(p, c)); });
M.CHARS.forEach((c, i) => { chain = chain.then(() => runFacing(i)); });
M.CHARS.forEach((c, i) => { chain = chain.then(() => runBackHit(i)); });
chain.then(() => {
  let fail = 0;
  for (const [n, pass, extra] of assert) {
    console.log((pass ? 'PASS  ' : 'FAIL  ') + n + (extra !== undefined ? '  [' + extra + ']' : ''));
    if (!pass) fail++;
  }
  console.log(fail ? '\n' + fail + ' 项未通过' : '\n全部通过');
  process.exit(fail ? 1 : 0);
}, (err) => { console.error('start 失败', err); process.exit(1); });

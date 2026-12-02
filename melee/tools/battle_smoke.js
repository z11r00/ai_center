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
class Sprite extends Container { static from() { return new Sprite(); } }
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
  return {
    id, textContent: '', innerHTML: '', hidden: false, style: {}, _cls: new Set(),
    classList: { add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle(c, f) { f ? this._s.add(c) : this._s.delete(c); }, _s: new Set() },
    dataset: {}, children: [], parentNode: null,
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
  URLSearchParams, Math, JSON, Promise, Date, Promise
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
for (const f of ['config.js', 'audio.js', 'fx.js', 'actor.js', 'input.js', 'ai.js', 'battle.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), sandbox, { filename: f });
}

const M = sandbox.MELEE;
const assert = [];
function ok(name, cond, extra) { assert.push([name, !!cond, extra]); }

/* 战斗不需要真实音频/渲染 */
M.Sound.resume = () => {};

M.Battle.attach(new Application());
M.Battle.resize(960, 540);

const char = M.CHARS[0], scene = M.SCENES[0];
char.boundsIgnore = null;                 // 桩没有真实附件，跳过量测
M.loadSpineData(char).then(() => {
  M.Battle.start({ char, scene, diff: 2, onEnd: (r) => { M._result = r; } }).then(() => {
    const st = M.Battle.state();
    const p = st.fighters[0], e = st.fighters[1];
    ok('两名参战者', st.fighters.length === 2);
    ok('初始 HP', p.hp === M.CFG.HP && e.hp === M.CFG.HP);

    /* 快进开场 */
    for (let i = 0; i < 120; i++) M.Battle.update(1 / 60);
    ok('进入战斗阶段', st.phase === 'fight', st.phase);

    /* 模拟玩家：贴脸 + 出普攻 */
    const fake = { mx: 0, my: 0, atk: false, sp: false };
    p.src = { read: () => fake, clear: (k) => { fake[k] = false; } };
    fake.atk = true;
    let dmgDone = 0, frames = 0;
    while (frames++ < 240 && e.hp > 0) {
      e.x = p.x + 120; e.z = p.z;                 // 保持贴脸
      if (!fake.atk && p.state === 'idle') fake.atk = true;
      M.Battle.update(1 / 60);
    }
    dmgDone = M.CFG.HP - e.hp;
    ok('普攻造成伤害', dmgDone > 0, 'dealt=' + dmgDone + ' frames=' + frames);
    ok('CPU 有还手', p.hp < M.CFG.HP, 'player hp=' + p.hp);
    ok('怒气累积', p.energy > 0 || e.energy > 0);
    ok('战斗结束', st.phase === 'over' || e.hp <= 0 || p.hp <= 0, st.phase);

    /* 大招路径 */
    M.Battle.update(1 / 60);
    const r = M._result;
    ok('结算回调触发', !!r, JSON.stringify(r));
    ok('结果值合法', !r || ['win', 'lose', 'draw'].includes(r.result), r && r.result);

    let fail = 0;
    for (const [n, pass, extra] of assert) {
      console.log((pass ? 'PASS  ' : 'FAIL  ') + n + (extra !== undefined ? '  [' + extra + ']' : ''));
      if (!pass) fail++;
    }
    console.log(fail ? '\n' + fail + ' 项未通过' : '\n全部通过');
    process.exit(fail ? 1 : 0);
  }).catch(err => { console.error('start 失败', err); process.exit(1); });
}).catch(err => { console.error('load 失败', err); process.exit(1); });

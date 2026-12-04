/* 近战格斗 · 战斗层：belt-scroll 走位、判定、怒气、顿帧、镜头、回合流程 */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL, C = M.CFG, MOVES = M.MOVES;
  var B = M.Battle = {};

  var app = null, lay = {}, view = { w: 0, h: 0, s: 1, vw: C.WORLD_W };
  var st = null;          // 当前战斗会话
  var hud = {};

  /* ---------- 图层 ---------- */
  B.attach = function (pixiApp) {
    app = pixiApp;
    lay.root = new PIXI.Container();
    lay.world = new PIXI.Container();
    lay.bg = new PIXI.Container();
    lay.actors = new PIXI.Container();
    lay.fx = new PIXI.Container();
    lay.screen = new PIXI.Container();
    lay.world.addChild(lay.bg, lay.actors, lay.fx);
    lay.root.addChild(lay.world, lay.screen);
    app.stage.addChild(lay.root);
    lay.shadow = new PIXI.Graphics();
    lay.fx.addChild(lay.shadow);
    M.FX.init(lay.fx, lay.screen, 100, 100);
    ['hp1', 'hp2', 'en1', 'en2', 'timer', 'nm1', 'nm2', 'cmb1', 'cmb2', 'roundTxt'].forEach(function (id) {
      hud[id] = document.getElementById(id);
    });
  };

  B.resize = function (w, h) {
    view.w = w; view.h = h;
    /* 保证纵向铺满、横向至少看到 760 虚拟像素 */
    view.s = Math.min(h / C.VH, w / 760);
    view.vw = w / view.s;
    M.FX.resize(w, h);
    if (st) layoutBg();
  };

  function groundY(z) { return C.GROUND_FAR + z; }
  function depthScale(z) { return .86 + .16 * (z / C.DEPTH); }

  /* ---------- 回合会话 ---------- */
  B.start = function (opts) {
    /* opts: {char, cpu, scene, diff, onEnd}；cpu 省略时按镜像对局处理 */
    var cpu = opts.cpu || opts.char;
    return Promise.all([M.loadCharData(opts.char), M.loadCharData(cpu)]).then(function (rs) {
      var assets = rs[0], cpuAssets = rs[1];
      B.destroy();
      st = {
        opts: opts, phase: 'intro', phaseT: 0, time: C.ROUND_TIME,
        hitstop: 0, shake: 0, shakeT: 0, zoom: 1, zoomT: 1, slow: 1,
        cam: { x: C.WORLD_W / 2 }, scene: opts.scene, assets: assets,
        fighters: [mkFighter(opts.char, assets, 0, M.Input),
                   mkFighter(cpu, cpuAssets, 1, new M.AI(opts.diff))]
      };
      st.bg = PIXI.Sprite.from(opts.scene.img);
      st.bg.anchor.set(.5);
      lay.bg.addChild(st.bg);
      layoutBg();
      hud.nm1.textContent = opts.char.name + ' (1P)';
      hud.nm2.textContent = cpu.name + ' (CPU)';
      setBar('hp', 0, 1); setBar('hp', 1, 1); setBar('en', 0, C.ENERGY_START / C.ENERGY_MAX);
      setBar('en', 1, C.ENERGY_START / C.ENERGY_MAX);
      hud.roundTxt.textContent = 'READY';
      M.Input.enable(true);
      return st;
    });
  };

  B.isRunning = function () { return !!st && st.phase !== 'over'; };
  B.paused = function (p) { if (st) st.paused = p; };
  B.state = function () { return st; };   // 供 tools/shot.js 断言与调参
  B.layers = function () { return lay; };
  B.viewInfo = function () { return view; };
  B.syncSpellBtns = function () { if (st) refreshSpells(st.fighters[0]); };

  function mkFighter(char, assets, side, src) {
    var f = {
      side: side, src: src, char: char,
      actor: new M.Actor(char, assets.data, assets.effect),
      x: side ? C.WORLD_W * .58 : C.WORLD_W * .42,
      z: C.DEPTH * .5,
      hp: C.HP, energy: C.ENERGY_START,
      state: 'idle', st: 0, step: 0, spell: 0, move: null, applied: [],
      hurtDur: .3, kbVel: 0, kbSpin: 0, koAnim: false,
      combo: 0, comboT: 0, face: side ? -1 : 1, koT: 0
    };
    lay.actors.addChild(f.actor.node);
    sync(f);
    return f;
  }

  function sync(f) {
    f.actor.node.x = f.x;
    f.actor.node.y = groundY(f.z);
    f.actor.node.scale.set(depthScale(f.z));
    f.actor.setFace(f.face);
  }

  /* ---------- 背景与镜头 ---------- */
  function layoutBg() {
    if (!st || !st.bg) return;
    var tex = st.bg.texture;
    var k = Math.max((view.vw * 1.35) / tex.width, (C.VH * 1.06) / tex.height);
    st.bg.width = tex.width * k;
    st.bg.height = tex.height * k;
  }

  function updateCamera(dt) {
    var a = st.fighters[0], b = st.fighters[1];
    var mid = (a.x + b.x) / 2;
    var half = view.vw / 2 / st.zoom;
    var target = U.clamp(mid, Math.min(half, C.WORLD_W / 2), Math.max(C.WORLD_W - half, C.WORLD_W / 2));
    st.cam.x += (target - st.cam.x) * (1 - Math.exp(-dt * 5));
    st.zoom += (st.zoomT - st.zoom) * (1 - Math.exp(-dt * 4));

    var sx = 0, sy = 0;
    if (st.shake > 0) {
      st.shake = Math.max(0, st.shake - dt * 3.2);
      sx = U.rand(-1, 1) * st.shake * 14;
      sy = U.rand(-1, 1) * st.shake * 9;
    }
    var s = view.s * st.zoom;
    lay.root.scale.set(s);
    lay.root.x = view.w / 2 - st.cam.x * s + sx * s;
    lay.root.y = view.h - C.VH * s + sy * s;
    lay.screen.scale.set(1 / s);            // 全屏闪光用屏幕空间
    lay.screen.x = -(lay.root.x) / s;
    lay.screen.y = -(lay.root.y) / s;
    if (st.bg) st.bg.x = C.WORLD_W / 2 + (st.cam.x - C.WORLD_W / 2) * .22;   // 轻微视差
    if (st.bg) st.bg.y = C.VH - st.bg.height * .5 + 6;
  }

  /* ---------- 招式 ---------- */
  /* 起手吸附：泳道差在 ASSIST 内自动对齐，避免「明明贴着却全打空」；
   * 差得多说明对手真的走位躲开了，仍然落空。起手吸一次，进判定段再吸一次
   * （起手之后对手沿纵深漂出的那十几像素，就是「同一水平线却打空」的来源）。 */
  function laneAssist(f, def, k) {
    def = def || other(f);
    var dz = def.z - f.z;
    if (Math.abs(dz) > C.ASSIST) return;
    f.z = U.clamp(f.z + dz * (k == null ? .75 : k), 0, C.DEPTH);
  }

  /* 判定用的是中心横向距，背对对手就整段落空——出招瞬间按对手方位定向。
   * 留 ±4 死区：贴身时不来回抖。 */
  function aimAt(f, def) {
    var dx = def.x - f.x;
    if (dx > 4) f.face = 1; else if (dx < -4) f.face = -1;
  }

  function startAtk(f, step) {
    var table = f.char.atk || MOVES.atk;
    f.state = 'atk'; f.st = 0; f.step = step; f.move = table[step];
    f.applied = [];
    aimAt(f, other(f));
    laneAssist(f);
    f.actor.play('attack');
    f.actor.rate(f.move.dur);
    M.Sound.slash();
  }
  function startSp(f, i) {
    var sp = f.char.spells[i];
    if (!sp) return;
    f.state = 'sp'; f.st = 0; f.step = 0; f.spell = i; f.move = sp;
    f.applied = [];
    aimAt(f, other(f));
    laneAssist(f);
    f.energy = Math.max(0, f.energy - sp.cost);
    setBar('en', f.side, f.energy / C.ENERGY_MAX);
    if (!f.actor.play('sp' + (i + 1))) f.actor.play('attack');
    f.actor.rate(sp.dur);
    M.Sound.charge();
    M.FX.screenFlash(sp.flash || .2, 0xbfe6ff);
    st.zoomT = sp.zoom || 1.1;
    st.slow = sp.slow || .92;
  }
  function toIdle(f) {
    f.state = 'idle'; f.st = 0; f.move = null;
    f.actor.play('idle', true);
    f.actor.timeScale = 1;
  }

  /* 怒气不够的大招按钮置灰 */
  function refreshSpells(f) {
    var btns = document.querySelectorAll('#spellBtns .skill');
    for (var i = 0; i < btns.length; i++) {
      var sp = f.char.spells[i];
      btns[i].classList.toggle('off', !sp || f.energy < sp.cost);
    }
  }

  function inRange(att, def, hit) {
    var dx = def.x - att.x;
    return Math.abs(dx) <= hit.range && dx * att.face > -30 && Math.abs(def.z - att.z) <= C.DEPTH_HIT;
  }

  function applyHit(att, def, hit, isSp) {
    var scale = C.DMG_SCALE[Math.min(att.combo, C.DMG_SCALE.length - 1)];
    var dmg = Math.round(hit.dmg * scale);
    def.hp = Math.max(0, def.hp - dmg);
    att.energy = Math.min(C.ENERGY_MAX, att.energy + C.ENERGY_ON_HIT);
    def.energy = Math.min(C.ENERGY_MAX, def.energy + C.ENERGY_ON_HURT);
    setBar('hp', att.side, att.hp / C.HP);
    setBar('hp', def.side, def.hp / C.HP);
    setBar('en', att.side, att.energy / C.ENERGY_MAX);
    setBar('en', def.side, def.energy / C.ENERGY_MAX);

    /* 受击方进入硬直，击退按体重衰减 */
    if (def.state !== 'ko') {
      def.state = 'hurt'; def.st = 0;
      def.hurtDur = Math.max(.12, (.22 + hit.hs * 1.4) * Math.pow(.86, att.combo));
      def.kbVel = hit.kb * att.face / def.char.weight * 3.4;
      def.hurtAnim = def.actor.play('hurt');
      if (def.hurtAnim) def.actor.rate(def.hurtDur);
      def.actor.flash(0xff9a9a, .1);
    }
    att.combo++; att.comboT = C.COMBO_WINDOW;
    showCombo(att.side, att.combo, dmg);

    st.hitstop = Math.max(st.hitstop, hit.hs);
    st.shake = Math.max(st.shake, Math.min(1, hit.kb / 180));
    var p = depthScale(def.z);
    var hx = def.x - def.face * 26, hy = groundY(def.z) - 132 * p;
    M.FX.spark(hx, hy, att.face, hit.kb / 200, isSp ? 0xbfe6ff : 0xffe08a);
    M.FX.slash(hx + att.face * 20, hy, att.face, isSp ? 1.3 : 1, isSp ? 0x9ad8ff : 0xfff2c0);
    M.FX.text(hx, hy - 40 * p, '-' + dmg, att.side ? 0xff8d80 : 0xffe36b, isSp ? 34 : 26);
    if (isSp) { M.Sound.boom(); M.FX.wave(hx, hy, att.face, 0x9ad8ff); M.FX.screenFlash(.3, 0xffffff); }
    else M.Sound.hit(Math.min(1, hit.kb / 140));

    if (def.hp <= 0) ko(def, att);
  }

  function stepMove(f, dt, allowChain) {
    var mv = f.move;
    if (!mv) return;
    var prev = f.st;
    f.st += dt;
    /* 前冲：起手到判定段之间往前压 */
    if (f.st < mv.dur * .55) {
      f.x += f.face * mv.lunge / mv.dur * dt * .8;
      f.x = U.clamp(f.x, C.X_MIN, C.X_MAX);
    }
    var def = other(f);
    for (var i = 0; i < mv.hits.length; i++) {
      if (f.applied[i]) continue;
      var h = mv.hits[i];
      /* 窗口按 prev~f.st 这段区间算，不按采样点算：掉帧时一帧就能跨过整个判定段 */
      if (prev > h.to) { f.applied[i] = true; continue; }
      if (f.st < h.at) continue;
      if (def.state === 'ko') { f.applied[i] = true; continue; }
      /* 进判定段时再吸一次泳道：起手吸附之后，对手还能沿纵深漂出容差 */
      if (prev < h.at) laneAssist(f, def, .75);
      if (inRange(f, def, h)) {
        f.applied[i] = true;
        applyHit(f, def, h, f.state === 'sp');
      } else if (Math.abs(def.x - f.x) <= h.range && Math.abs(def.z - f.z) > C.DEPTH_HIT) {
        f.applied[i] = true;              // 横向到位、纵深差一个泳道：给个明确的落空反馈
        M.FX.text(def.x, groundY(def.z) - 168 * depthScale(def.z), '闪避', 0x9ad8ff, 22);
      }
    }
    /* 连段：判定段之后按攻击键接下一段 */
    if (allowChain && f.state === 'atk' && f.step < (f.char.atk || MOVES.atk).length - 1 && f.st > mv.chainAfter) {
      var r = f.src.read(0);
      if (r.atk) { f.src.clear('atk'); startAtk(f, f.step + 1); return; }
    }
    if (f.st >= mv.dur) {
      if (f.state === 'sp') { st.zoomT = 1; st.slow = 1; }
      toIdle(f);
    }
  }

  function other(f) { return st.fighters[f.side ? 0 : 1]; }

  /* ---------- 单个角色的状态推进 ---------- */
  function updateFighter(f, dt) {
    var busy = f.state !== 'idle' && f.state !== 'walk';
    var r = f.src.read(busy ? 0 : dt);   // 不能行动时冻结输入缓冲，收招瞬间立刻接下一招

    if (f.state === 'ko') {
      f.koT += dt;
      var t = Math.min(1, f.koT / .55);
      f.x = U.clamp(f.x + f.kbVel * dt, C.X_MIN, C.X_MAX);
      f.kbVel *= Math.exp(-dt * 3.2);
      sync(f);
      if (f.koAnim) { f.actor.update(dt); return; }
      f.actor.node.rotation = -f.face * 1.45 * t;
      f.actor.node.y = groundY(f.z) - 14 * t;
      f.actor.update(dt * .35);
      return;
    }

    if (f.state === 'hurt') {
      f.st += dt;
      f.x += f.kbVel * dt;
      f.kbVel *= Math.exp(-dt * 7);
      f.x = U.clamp(f.x, C.X_MIN, C.X_MAX);
      if (!f.hurtAnim && f.st > .12) f.actor.flash(0xffd0c8, .04);
      f.actor.update(dt);
      sync(f);
      if (f.st >= f.hurtDur) toIdle(f);
      return;
    }

    if (f.state === 'atk' || f.state === 'sp') {
      stepMove(f, dt, true);
      f.actor.update(dt);
      sync(f);
      return;
    }

    /* idle / walk：可移动、可起手 */
    var mx = r.mx, my = r.my;
    if (mx || my) {
      f.x = U.clamp(f.x + mx * f.char.speed * dt, C.X_MIN, C.X_MAX);
      f.z = U.clamp(f.z + my * f.char.depthSpeed * dt, 0, C.DEPTH);
      f.state = 'walk';
      if (f.actor.anim !== 'walk') { f.actor.play('walk', true); f.actor.timeScale = 1; }
      f.actor.timeScale = 1 + Math.abs(mx) * .25;
      if (Math.random() < dt * 7) M.FX.dust(f.x, groundY(f.z) + 2);
      if (Math.random() < dt * 3) M.Sound.step();
    } else if (f.state === 'walk' || f.actor.anim !== 'idle') {
      f.state = 'idle';
      f.actor.play('idle', true);
      f.actor.timeScale = 1;
    }
    /* 朝向跟着左右操作走（清版动作的做法）：松手就转向对手，免得贴着人却背对着打空 */
    if (mx < -.08) f.face = -1; else if (mx > .08) f.face = 1;
    else aimAt(f, other(f));

    /* 多段大招：按下的那一列里，怒气够的最先起手 */
    var spIdx = -1;
    for (var i = 0; i < r.sp.length; i++) {
      if (r.sp[i] && f.char.spells[i] && f.energy >= f.char.spells[i].cost) { spIdx = i; break; }
    }
    if (spIdx >= 0) { f.src.clear('sp', spIdx); startSp(f, spIdx); }
    else if (r.atk) { f.src.clear('atk'); startAtk(f, 0); }

    sync(f);
  }

  function pushApart() {
    var a = st.fighters[0], b = st.fighters[1];
    if (Math.abs(a.z - b.z) > C.DEPTH_HIT * .9) return;
    var dx = b.x - a.x, ad = Math.abs(dx);
    if (ad < C.PUSH) {
      var push = (C.PUSH - ad) / 2 * (dx >= 0 ? 1 : -1);
      a.x = U.clamp(a.x - push, C.X_MIN, C.X_MAX);
      b.x = U.clamp(b.x + push, C.X_MIN, C.X_MAX);
      sync(a); sync(b);
    }
  }

  function ko(f, killer) {
    f.state = 'ko'; f.koT = 0; f.hp = 0;
    f.actor.dead();
    f.koAnim = f.actor.play('ko');
    if (f.koAnim) f.actor.rate(1.2); else f.actor.play('idle', true);
    st.phase = 'ko'; st.phaseT = 0;
    st.slow = .28; st.zoomT = 1.22; st.shake = 1;
    M.FX.screenFlash(.6, 0xffffff);
    M.FX.wave(f.x, groundY(f.z) - 120, killer.face, 0xffd08a);
    M.Sound.ko();
  }

  /* ---------- HUD ---------- */
  function setBar(kind, side, ratio) {
    var el = hud[kind + (side + 1)];
    if (el) el.style.width = Math.round(U.clamp(ratio, 0, 1) * 100) + '%';
    if (kind === 'en') {
      var box = el.parentNode;
      box.classList.toggle('full', ratio >= 1);
      if (side === 0 && st) refreshSpells(st.fighters[0]);
    }
  }
  function showCombo(side, n, dmg) {
    var el = hud['cmb' + (side + 1)];
    var f = st.fighters[side];
    f.maxCombo = Math.max(f.maxCombo || 0, n);
    if (n < 2) { el.classList.remove('on'); return; }
    el.textContent = n + ' 连击 · ' + dmg;
    el.classList.add('on');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('on'); }, 900);
  }

  /* ---------- 主循环 ---------- */
  B.update = function (dt) {
    if (!st || st.paused) return;

    if (st.hitstop > 0) {           // 顿帧：只留镜头抖动
      st.hitstop = Math.max(0, st.hitstop - dt);
      updateCamera(dt);
      return;
    }

    var k = dt * st.slow;
    st.phaseT += k;

    if (st.phase === 'intro') {
      hud.roundTxt.textContent = st.phaseT > .7 ? 'FIGHT' : 'READY';
      if (st.phaseT > 1.15) { st.phase = 'fight'; st.phaseT = 0; hud.roundTxt.textContent = ''; }
      st.fighters.forEach(function (f) { f.actor.update(k); });
      updateCamera(dt); M.FX.update(k);
      return;
    }

    if (st.phase === 'fight') {
      if (st.fighters[0].state !== 'ko' && st.fighters[1].state !== 'ko') {
        st.fighters[1].src.think(k, st.fighters[1], st.fighters[0]);
      }
      st.fighters.forEach(function (f) { updateFighter(f, k); });
      pushApart();
      st.time -= k;
      hud.timer.textContent = Math.max(0, Math.ceil(st.time));
      st.fighters.forEach(function (f) {
        if (f.comboT > 0) { f.comboT -= k; if (f.comboT <= 0) f.combo = 0; }
      });
      if (st.time <= 0) timeUp();
    }

    if (st.phase === 'ko') {
      st.fighters.forEach(function (f) {
        if (f.state === 'ko') updateFighter(f, k);
        else f.actor.update(k);
      });
      if (st.phaseT > 1.5) finish();
    }

    updateCamera(dt);
    M.FX.update(k);
    drawShadow();
  };

  function timeUp() {
    var a = st.fighters[0], b = st.fighters[1];
    st.phase = 'ko'; st.phaseT = 1.2; st.slow = .5;
    st.result = a.hp === b.hp ? 'draw' : (a.hp > b.hp ? 'win' : 'lose');
  }

  function finish() {
    if (st.phase === 'over') return;
    st.phase = 'over';
    M.Input.enable(false);
    var a = st.fighters[0], b = st.fighters[1];
    var res = st.result || (a.hp <= 0 ? 'lose' : 'win');
    if (res === 'win') M.Sound.win(); else if (res === 'lose') M.Sound.lose();
    st.opts.onEnd && st.opts.onEnd({
      result: res, time: C.ROUND_TIME - Math.max(0, Math.ceil(st.time)),
      combo: Math.max(a.maxCombo || 0, 0)
    });
  }

  function drawShadow() {
    var g = lay.shadow;
    g.clear();
    st.fighters.forEach(function (f) {
      var p = depthScale(f.z);
      g.beginFill(0x000000, .34);
      g.drawEllipse(f.x, groundY(f.z) + 3, 52 * p, 13 * p);
      g.endFill();
    });
  }

  B.destroy = function () {
    if (!st) return;
    M.Input.enable(false);
    st.fighters.forEach(function (f) { f.actor.destroy(); });
    if (st.bg) { st.bg.destroy(); }
    lay.bg.removeChildren();
    M.FX.clear();
    st = null;
  };
})(window);

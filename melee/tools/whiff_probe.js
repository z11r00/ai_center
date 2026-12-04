/* 落空探针：把「同一水平线却打不到」拆成几个可变因素，逐个跑一遍看伤害。
 * 用法（shot.js，char 换成任意角色）：
 *   node tools/shot.js tools/v_whiff.png "http://127.0.0.1:8123/melee/index.html?screen=battle&char=dante&cpu=kate" 5000 844 390 "window.__SCAN" "@tools/whiff_probe.js"
 *   face=away 1P 背对对手（贴着打）；walk=1 对手全程沿纵深走（复刻 ai.js 的 evade）
 *   gap 起手横向距离，dz 起手泳道差（>ASSIST 属于真躲开，设计上就该落空）
 * hit 为 0 而 dx<=range 说明判定被别的条件卡住了。 */
(async function () {
  var M = window.MELEE, C = M.CFG;
  var st = M.Battle.state(), p = st.fighters[0], e = st.fighters[1];
  var src = { mx: 0, my: 0, atk: false, sp: [false, false, false] };
  p.src = { read: function () { return src; }, clear: function (k, i) { if (k === 'sp') src.sp[i] = false; else src[k] = false; }, st: src };
  var ewalk = { mx: 0, my: 0, atk: false, sp: [] };
  e.src.think = function () {}; e.src.read = function () { return ewalk; }; e.src.clear = function () {};
  st.phase = 'fight'; st.phaseT = 0; st.time = 60;

  function trial(o) {
    p.hp = C.HP; e.hp = C.HP; p.energy = C.ENERGY_MAX;
    p.state = 'idle'; p.st = 0; p.step = 0; p.combo = 0; e.state = 'idle'; e.st = 0;
    p.x = 560; p.z = o.pz == null ? C.DEPTH * .5 : o.pz;
    e.x = p.x + o.gap; e.z = Math.max(0, Math.min(C.DEPTH, p.z + o.dz));
    e.kbVel = 0; p.kbVel = 0;
    p.face = o.face === 'away' ? -1 : 1; e.face = -p.face;
    ewalk.my = o.walk ? 1 : 0;
    src.atk = false; src.sp = [false, false, false];
    for (var i = 0; i < 12; i++) { M.Battle.update(1 / 60); e.x = p.x + o.gap; }
    if (o.kind === 'atk') src.atk = true; else src.sp[+o.kind.slice(2) - 1] = true;
    if (o.face === 'away') p.face = -1;              // 起手瞬间背对对手
    var g = 0, maxDzAtWin = 0, minAbsDx = 1e9, mv = p.move, flips = 0, face0 = p.face;
    while (g++ < 40 && p.state === 'idle') M.Battle.update(1 / 60);
    while ((p.state === 'atk' || p.state === 'sp') && g++ < 600) {
      mv = p.move;
      M.Battle.update(1 / 60);
      e.x = Math.max(e.x, p.x + o.gap - 4);          // 顶住，别让击退把距离拉开掩盖问题
      if (p.face !== face0) flips++;
      var dx = Math.abs(e.x - p.x), dz = Math.abs(e.z - p.z), win = false;
      for (var k = 0; k < mv.hits.length; k++) if (p.st >= mv.hits[k].at && p.st <= mv.hits[k].to) win = true;
      if (win && dz > maxDzAtWin) maxDzAtWin = dz;
      if (dx < minAbsDx) minAbsDx = dx;
    }
    ewalk.my = 0;
    return { hit: Math.round(C.HP - e.hp), dx: Math.round(minAbsDx), dzWin: Math.round(maxDzAtWin),
      range: mv && mv.hits ? mv.hits[mv.hits.length - 1].range : 0, face: p.face, flips: flips };
  }

  var out = { char: p.char.id, ASSIST: C.ASSIST, DEPTH_HIT: C.DEPTH_HIT, DEPTH: C.DEPTH, t: {} };
  var R = out.t;
  ['atk', 'sp1', 'sp2', 'sp3'].forEach(function (kind) {
    R[kind + '_walk'] = trial({ kind: kind, gap: 150, dz: 0, walk: 1 });
    R[kind + '_away'] = trial({ kind: kind, gap: 150, dz: 0, face: 'away' });
  });
  R['atk_dz30'] = trial({ kind: 'atk', gap: 150, dz: 30 });
  R['atk_dz60'] = trial({ kind: 'atk', gap: 150, dz: 60, pz: 0 });
  R['atk_dz74'] = trial({ kind: 'atk', gap: 150, dz: 74, pz: 0 });
  R['atk_gap185'] = trial({ kind: 'atk', gap: 185, dz: 0 });
  R['atk_gap110'] = trial({ kind: 'atk', gap: 110, dz: 0 });
  window.__SCAN = JSON.stringify(out);
})().then(null, function (err) { window.__SCAN = 'ERR ' + (err && err.stack || err); });

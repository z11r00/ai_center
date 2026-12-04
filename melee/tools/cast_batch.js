/* 一把梭的出手核对：同一角色连打三段平A + 每个大招，报总伤害和实测最大前伸。
 * 用法 ?screen=battle&char=verga&cpu=kate&dist=150   （dist 可多跑几档对比）
 * dmg 为 0 说明判定窗口没落在打得到人的地方；fwd 明显大于 dist 说明动画比数值手长。 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var dist = +(q.get('dist') || 150);
  var st = M.Battle.state(), p = st.fighters[0], e = st.fighters[1];
  var src = { mx: 0, my: 0, atk: false, sp: [false, false, false] };
  p.src = { read: function () { return src; }, clear: function (k, i) { if (k === 'sp') src.sp[i] = false; else src[k] = false; }, st: src };
  var nil = { mx: 0, my: 0, atk: false, sp: [] };
  e.src.think = function () {};
  e.src.read = function () { return nil; };
  e.src.clear = function () {};
  st.phase = 'fight'; st.phaseT = 0; st.time = 60;

  var v = [];
  function fwd() {
    var best = -1e9;
    [p.actor.spine, p.actor.fx].forEach(function (sp) {
      if (!sp) return;
      var t2 = sp.skeleton, x0 = 1e9, x1 = -1e9;
      for (var s = 0; s < t2.slots.length; s++) {
        var slot = t2.slots[s], att = slot.getAttachment();
        if (!att || att.width === undefined) continue;
        var n;
        if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
        else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
        for (var k = 0; k < n; k += 2) {
          var x = v[k] * sp.scale.x + sp.x;
          if (x < x0) x0 = x; if (x > x1) x1 = x;
        }
      }
      var d = p.actor.flip.scale.x >= 0 ? 1 : -1;
      best = Math.max(best, d === 1 ? x1 : -x0);
    });
    return Math.round(best);
  }

  function tick() { M.Battle.update(1 / 60); e.x = p.x + dist; e.z = p.z; }
  function reset() {
    p.hp = M.CFG.HP; e.hp = M.CFG.HP; p.energy = M.CFG.ENERGY_MAX;
    p.state = 'idle'; p.st = 0; p.step = 0; e.state = 'idle'; e.st = 0;
    p.x = 560; e.x = p.x + dist; p.face = 1; e.face = -1;
    src.atk = false; src.sp = [false, false, false];
    for (var i = 0; i < 20; i++) tick();
  }
  function run(kind) {
    reset();
    if (kind === 'atk') src.atk = true; else src.sp[+kind.slice(2) - 1] = true;
    var g = 0, max = -1e9;
    while (g++ < 60 && p.state === 'idle') { tick(); }
    while ((p.state === 'atk' || p.state === 'sp') && g++ < 900) {
      tick();
      if (p.state === 'atk') src.atk = p.step < 2;          // 连段按到底，松手就停在当前段
      max = Math.max(max, fwd());
    }
    for (var i = 0; i < 40; i++) { tick(); max = Math.max(max, fwd()); }
    return { dmg: Math.round(M.CFG.HP - e.hp), fwd: max, ph: p.hp < M.CFG.HP ? 'hurt' : '' };
  }
  var out = { char: p.char.id, dist: dist, moves: {} };
  ['atk', 'sp1', 'sp2', 'sp3'].forEach(function (k) { out.moves[k] = run(k); });
  window.__SCAN = JSON.stringify(out);
})().then(null, function (err) { window.__SCAN = 'ERR ' + (err && err.stack || err); });

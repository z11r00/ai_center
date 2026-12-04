/* 出手核对：冻结 CPU，让 1P 朝右在指定进度停住，截图看兵器方向 + 看对手掉血
 * 用法 ?screen=battle&char=tia&cpu=dante 再带 kind=atk|sp1|sp2|sp3&t=0.4&dist=150&step=0 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var kind = q.get('kind') || 'atk';
  var frac = +(q.get('t') || .4);
  var dist = +(q.get('dist') || 150);
  var step = +(q.get('step') || 0);
  var st = M.Battle.state();
  var p = st.fighters[0], e = st.fighters[1];
  st.phase = 'fight'; st.phaseT = 0; st.time = 60;
  p.energy = M.CFG.ENERGY_MAX;
  var src = { mx: 0, my: 0, atk: false, sp: [false, false, false] };
  p.src = { read: function () { return src; }, clear: function (k, i) { if (k === 'sp') src.sp[i] = false; else src[k] = false; }, st: src };
  var nil = { mx: 0, my: 0, atk: false, sp: [] };
  e.src.think = function () {};
  e.src.read = function () { return nil; };
  e.src.clear = function () {};
  p.x = 560; e.x = p.x + dist; e.z = p.z; e.face = -1;
  p.face = 1;
  e.state = 'idle'; e.st = 0; e.step = 0;      // 开场时 CPU 可能已经排了一手，不清掉会打断测试
  function tick() { M.Battle.update(1 / 60); e.x = p.x + dist; }
  for (var i = 0; i < 10; i++) tick();
  if (kind === 'atk') src.atk = true; else src.sp[+kind.slice(2) - 1] = true;
  for (var s0 = 0; s0 < 12 && p.state !== 'atk' && p.state !== 'sp'; s0++) tick();
  /* 平A 后面几段要真把连段按出来：直接改 p.step 会让状态机和动画对不上 */
  var cg = 0;
  while (kind === 'atk' && p.step < step && p.state === 'atk' && cg++ < 900) {
    var mv = p.char.atk[p.step];
    while (p.state === 'atk' && p.st < mv.chainAfter + .05 && cg++ < 900) tick();
    src.atk = true; tick(); tick(); src.atk = false;
  }
  var dur = kind === 'atk' ? p.char.atk[step].dur : p.char.spells[+kind.slice(2) - 1].dur;
  var target = +(q.get('sec') || 0) || dur * frac;
  var guard = 0;
  while (p.st < target && guard++ < 900) tick();
  e.x = 560 + dist;                       // 对手钉在原位，方便看兵器是否指向它
  M.Battle.update(1 / 60);
  var v = [];
  function ext(sp) {
    if (!sp) return { x0: 0, x1: 0, body: null };
    var t2 = sp.skeleton, x0 = 1e9, x1 = -1e9, body = null;
    for (var s = 0; s < t2.slots.length; s++) {
      var slot = t2.slots[s], att = slot.getAttachment();
      if (!att || att.width === undefined) continue;
      var n;
      if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
      else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
      var ax0 = 1e9, ax1 = -1e9;
      for (var k = 0; k < n; k += 2) {
        var x = v[k] * sp.scale.x + sp.x;
        if (x < ax0) ax0 = x; if (x > ax1) ax1 = x;
      }
      if (ax0 < x0) x0 = ax0;
      if (ax1 > x1) x1 = ax1;
      if (att.name === 'body') body = Math.round((ax0 + ax1) / 2);
    }
    return { x0: Math.round(x0), x1: Math.round(x1), body: body };
  }
  var mb = ext(p.actor.spine), mf = ext(p.actor.fx);
  var lb = p.actor.node.getLocalBounds();
  var dir = p.actor.flip.scale.x >= 0 ? 1 : -1;   // 资源被镜像时，画面前方是骨架的 -x 一侧
  window.__CAST = JSON.stringify({
    kind: kind, t: frac, state: p.state, face: p.face, flipX: p.actor.flip.scale.x,
    st: Math.round(p.st * 100) / 100, dur: dur, ehp: Math.round(e.hp),
    rawDur: Math.round(p.actor.spine.state.tracks[0].animation.duration * 100) / 100,
    body: mb.body,
    fwd: Math.round(dir === 1 ? Math.max(mb.x1, mf.x1) : -Math.min(mb.x0, mf.x0)),
    back: Math.round(dir === 1 ? -Math.min(mb.x0, mf.x0) : Math.max(mb.x1, mf.x1)),
    box: [Math.round(lb.x), Math.round(lb.x + lb.width), Math.round(lb.height)]
  });
})().then(null, function (e) { window.__CAST = 'ERR ' + (e && e.stack || e); });

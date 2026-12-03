/* 主体 / 特效分开的前伸曲线（单位＝虚拟 px，0 = 脚底中心）
 * 用法：node tools/shot.js o.png url 3000 844 390 "window.__RB" "@tools/reach_body.js" */
(async function () {
  var M = window.MELEE;
  var NAMES = ['idle', 'attack', 'sp1', 'sp2', 'sp3'];
  function verts(att, slot, v) {
    if (!att || att.width === undefined) return 0;
    if (att.worldVerticesLength) {
      var n = att.worldVerticesLength;
      if (v.length < n) v.length = n;
      att.computeWorldVertices(slot, 0, n, v, 0, 2);
      return n;
    }
    if (att.computeWorldVertices) {
      if (v.length < 8) v.length = 8;
      att.computeWorldVertices(slot, v, 0, 2);
      return 8;
    }
    return 0;
  }
  function boxOf(sp, ig) {
    var sk = sp.skeleton, v = [], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var i = 0; i < sk.slots.length; i++) {
      var slot = sk.slots[i], att = slot.getAttachment();
      var n = verts(att, slot, v);
      if (!n) continue;
      if (ig && (ig.test(slot.data.name) || ig.test(att.name))) continue;
      for (var k = 0; k < n; k += 2) {
        if (v[k] < x0) x0 = v[k]; if (v[k] > x1) x1 = v[k];
        if (v[k + 1] < y0) y0 = v[k + 1]; if (v[k + 1] > y1) y1 = v[k + 1];
      }
    }
    if (x0 === 1e9) return null;
    return { x: x0 * sp.scale.x + sp.x, y: y0 * sp.scale.y + sp.y, w: (x1 - x0) * sp.scale.x, h: (y1 - y0) * sp.scale.y };
  }
  function probe(char) {
    return M.loadCharData(char).then(function (assets) {
      var a = new M.Actor(char, assets.data, assets.effect);
      var ig = char.boundsIgnore && new RegExp(char.boundsIgnore);
      var out = { id: char.id, body: {}, fx: {} };
      var chain = Promise.resolve();
      NAMES.forEach(function (n) {
        chain = chain.then(function () {
          var ok = a.play(n, n === 'idle');
          a.timeScale = 1;
          var t = a.spine.state.tracks[0];
          var dur = ok && t && t.animation ? t.animation.duration : 0;
          if (!dur) { out.body[n] = 'MISSING'; out.fx[n] = 'MISSING'; return; }
          var step = dur / 40, b = [], f = [], bm = 0, fm = 0;
          for (var i = 0; i < 40; i++) {
            a.update(step);
            var vb = boxOf(a.spine, ig), vf = a.fx ? boxOf(a.fx, ig) : null;
            var bx = vb ? Math.round(vb.x + vb.w) : 0, fx = vf ? Math.round(vf.x + vf.w) : 0;
            if (i % 4 === 3) { b.push(bx); f.push(fx); }
            bm = Math.max(bm, bx); fm = Math.max(fm, fx);
          }
          out.body[n] = { dur: +dur.toFixed(2), max: bm, curve: b };
          out.fx[n] = { max: fm, curve: f };
        });
      });
      return chain.then(function () { a.destroy(); return out; });
    });
  }
  var res = [], list = M.CHARS.filter(function (c) { return c.unlocked; });
  for (var i = 0; i < list.length; i++) res.push(await probe(list[i]));
  return JSON.stringify(res);
})().then(function (s) { window.__RB = s; }, function (e) { window.__RB = 'ERR ' + (e && e.stack || e); });

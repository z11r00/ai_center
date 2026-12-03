/* 单帧解剖：?char=tia&anim=sp3&t=0.6 列出该时刻各附件的 x 跨度（node 坐标，右为正）
 * 用来分清"身体在哪"和"判定区/特效铺到哪"，range 就照这个定。 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var c = M.CHARS.filter(function (x) { return x.id === (q.get('char') || 'kate'); })[0];
  var anim = q.get('anim') || 'attack';
  var t = +(q.get('t') || 0);
  var a = await M.loadCharData(c);
  var ac = new M.Actor(c, a.data, a.effect), v = [];
  ac.setFace(1);
  ac.play(anim, false);
  ac.update(ac.spine.state.tracks[0].animation.duration * t);
  function dump(sp, tag) {
    var t2 = sp.skeleton, rows = [];
    for (var s = 0; s < t2.slots.length; s++) {
      var slot = t2.slots[s], att = slot.getAttachment();
      if (!att || att.width === undefined) continue;
      var n;
      if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
      else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var k = 0; k < n; k += 2) {
        var x = v[k] * sp.scale.x + sp.x, y = v[k + 1] * sp.scale.y + sp.y;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      rows.push({ n: att.name, x0: Math.round(x0), x1: Math.round(x1), w: Math.round(x1 - x0), h: Math.round(y1 - y0) });
    }
    rows.sort(function (p, r) { return p.x0 - r.x0; });
    return tag + ': ' + rows.map(function (r) { return r.n + '[' + r.x0 + ',' + r.x1 + ']'; }).join(' ');
  }
  window.__DIR = c.id + ' ' + anim + ' t=' + t + '\n' + dump(ac.spine, 'body') + '\n' + dump(ac.fx, 'fx');
  ac.destroy();
})().then(null, function (e) { window.__DIR = 'ERR ' + (e && e.stack || e); });

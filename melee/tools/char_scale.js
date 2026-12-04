/* 全员实渲身高核对：按各自 config.height fit 之后，量真实可见包围盒（mesh+region 全算）。
 * 用来发现"测量盒只到眼睛/含不含兵器"造成的比例失真。 */
(function () {
  var M = window.MELEE;
  var v = [], out = [];
  function box(sp) {
    if (!sp) return null;
    var t = sp.skeleton, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
    for (var s = 0; s < t.slots.length; s++) {
      var slot = t.slots[s], att = slot.getAttachment();
      if (!att) continue;
      var c;
      if (att.worldVerticesLength) {
        c = att.worldVerticesLength; if (v.length < c) v.length = c;
        att.computeWorldVertices(slot, 0, c, v, 0, 2);
      } else if (att.width) {
        c = 8; if (v.length < 8) v.length = 8;
        att.computeWorldVertices(slot, v, 0, 2);
      } else continue;
      for (var k = 0; k < c; k += 2) {
        var x = v[k] * sp.scale.x + sp.x, y = v[k + 1] * sp.scale.y + sp.y;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      n++;
    }
    return n ? { x0: x0, x1: x1, y0: y0, y1: y1 } : null;
  }
  function bodyBox(sp) {                       // 只统计名字不像兵器的附件
    if (!sp) return null;
    var t = sp.skeleton, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var s = 0; s < t.slots.length; s++) {
      var slot = t.slots[s], att = slot.getAttachment();
      if (!att || /weapon|sword|blade|staff|gun|cannon|ring|propeller|laser|eff|shadow|dust|W_/i.test(att.name)) continue;
      var c;
      if (att.worldVerticesLength) {
        c = att.worldVerticesLength; if (v.length < c) v.length = c;
        att.computeWorldVertices(slot, 0, c, v, 0, 2);
      } else if (att.width) {
        c = 8; if (v.length < 8) v.length = 8;
        att.computeWorldVertices(slot, v, 0, 2);
      } else continue;
      for (var k = 0; k < c; k += 2) {
        var x = v[k] * sp.scale.x + sp.x, y = v[k + 1] * sp.scale.y + sp.y;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  var i = 0;
  (function next() {
    var c = M.CHARS[i++];
    if (!c) { window.__SCAN = JSON.stringify(out); return; }
    M.loadCharData(c).then(function (a) {
      var ac = new M.Actor(c, a.data, a.effect);
      ac.fit(c.height);
      ac.play('idle', true); ac.update(.4);
      var all = [], body = [];
      [ac.spine, ac.fx].forEach(function (sp) {
        var b = box(sp), bb = bodyBox(sp);
        if (b) all.push(b);
        if (bb && bb.y0 < 1e8) body.push(bb);
      });
      function u(list) {
        if (!list.length) return null;
        var x0 = Math.min.apply(null, list.map(function (r) { return r.x0; }));
        var x1 = Math.max.apply(null, list.map(function (r) { return r.x1; }));
        var y0 = Math.min.apply(null, list.map(function (r) { return r.y0; }));
        var y1 = Math.max.apply(null, list.map(function (r) { return r.y1; }));
        return [Math.round(x0), Math.round(x1), Math.round(y0), Math.round(y1)];
      }
      out.push({ id: c.id, cfgH: c.height, stanceH: Math.round(ac.bounds.h),
                 all: u(all), body: u(body) });
      ac.destroy();
      next();
    }, function (e) { out.push({ id: c.id, err: String(e) }); next(); });
  })();
})();

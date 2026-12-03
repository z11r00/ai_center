/* Kate 镜像后（她本体朝左）的真实前伸曲线：fwd = -minX，同时给出身体中心的位移 */
(function () {
  var M = window.MELEE;
  var c = M.CHARS.filter(function (x) { return x.id === 'kate'; })[0];
  var NAMES = ['attack', 'sp1', 'sp2', 'sp3'];
  M.loadCharData(c).then(function (a) {
    var ac = new M.Actor(c, a.data, a.effect), v = [], out = {};
    function ext(sp) {
      var t = sp.skeleton, x0 = 1e9, x1 = -1e9, body = null;
      for (var s = 0; s < t.slots.length; s++) {
        var slot = t.slots[s], att = slot.getAttachment();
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
      if (x0 === 1e9) return null;
      return { fwd: Math.round(-x0), back: Math.round(x1), body: body };
    }
    NAMES.forEach(function (n) {
      ac.play(n, false); ac.timeScale = 1;
      var bd = ac.spine.state.tracks[0].animation.duration, rows = [];
      for (var i = 0; i < 40; i++) {
        ac.update(bd / 40);
        var b = ext(ac.spine), f = ext(ac.fx);
        var fwd = Math.max(b ? b.fwd : -9999, f ? f.fwd : -9999);
        var back = Math.max(b ? b.back : -9999, f ? f.back : -9999);
        rows.push(((i + 1) * 2.5).toFixed(1) + '% f' + fwd + '/b' + back + (b && b.body != null ? '/c' + (-b.body) : ''));
      }
      out[n] = { dur: +bd.toFixed(2), rows: rows };
    });
    ac.destroy();
    window.__CV = JSON.stringify(out);
  }, function (e) { window.__CV = 'ERR ' + (e && e.stack || e); });
})();

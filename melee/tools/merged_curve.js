/* 主体与特效按同一 dt 推进（与战斗层 rate() 压缩一致）时的前伸曲线。
 * 输出每 2.5% 的合并前伸（node px），并给出两个骨架各自的动画时长。 */
(function () {
  var M = window.MELEE;
  var c = M.CHARS.filter(function (x) { return x.id === 'kate'; })[0];
  var NAMES = ['attack', 'sp1', 'sp2', 'sp3'];
  function edge(sp, v) {
    var t = sp.skeleton, x1 = -1e9, x0 = 1e9;
    for (var s = 0; s < t.slots.length; s++) {
      var slot = t.slots[s], att = slot.getAttachment();
      if (!att || att.width === undefined) continue;
      var n;
      if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
      else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
      for (var k = 0; k < n; k += 2) { if (v[k] > x1) x1 = v[k]; if (v[k] < x0) x0 = v[k]; }
    }
    if (x1 === -1e9) return null;
    return [Math.round(x0 * sp.scale.x + sp.x), Math.round(x1 * sp.scale.x + sp.x)];
  }
  M.loadCharData(c).then(function (a) {
    var ac = new M.Actor(c, a.data, a.effect), out = {}, v = [];
    NAMES.forEach(function (n) {
      ac.play(n, false); ac.timeScale = 1;
      var bt = ac.spine.state.tracks[0], ft = ac.fx.state.tracks[0];
      var bd = bt.animation.duration, fd = ft.animation ? ft.animation.duration : 0;
      var rows = [];
      for (var i = 0; i < 40; i++) {
        ac.update(bd / 40);
        var b = edge(ac.spine, v), f = edge(ac.fx, v);
        rows.push((i + 1) * 2.5 + '%:' + (b ? b[1] : '-') + (f ? '/' + f[1] : ''));
      }
      out[n] = { body: +bd.toFixed(2), fx: +fd.toFixed(2), rows: rows };
    });
    ac.destroy();
    window.__MC = JSON.stringify(out);
  }, function (e) { window.__MC = 'ERR ' + (e && e.stack || e); });
})();

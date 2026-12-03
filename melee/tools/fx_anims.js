/* 列出主体与特效骨架各自的动画名，以及每个特效动画的前伸曲线 */
(function () {
  var M = window.MELEE;
  var c = M.CHARS.filter(function (x) { return x.id === 'kate'; })[0];
  M.loadCharData(c).then(function (a) {
    var ac = new M.Actor(c, a.data, a.effect);
    function names(sp) {
      var l = sp.skeleton.data.animations, out = [];
      for (var i = 0; i < l.length; i++) out.push(l[i].name);
      return out;
    }
    function fwd(sp, name) {
      var st = sp.state.setAnimation(0, name, false);
      if (!st) return 'NO';
      var dur = st.animation.duration, v = [], mx = -1e9, t = sp.skeleton;
      for (var i = 0; i < 20; i++) {
        sp.update(dur / 20);
        var x1 = -1e9;
        for (var s = 0; s < t.slots.length; s++) {
          var slot = t.slots[s], att = slot.getAttachment();
          if (!att || att.width === undefined) continue;
          var n;
          if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
          else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
          for (var k = 0; k < n; k += 2) if (v[k] > x1) x1 = v[k];
        }
        if (x1 > -1e9) mx = Math.max(mx, x1 * sp.scale.x + sp.x);
      }
      return Math.round(mx);
    }
    var out = { bodyAnims: names(ac.spine), fxAnims: names(ac.fx) };
    out.fxPeak = {};
    out.fxAnims.forEach(function (n) { out.fxPeak[n] = fwd(ac.fx, n); });
    ac.destroy();
    window.__FX = JSON.stringify(out);
  }, function (e) { window.__FX = 'ERR ' + (e && e.stack || e); });
})();

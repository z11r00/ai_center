/* 逐帧计算「剑尖相对握把/手」的方向，判断 Kate 的攻击究竟刺向哪一侧 */
(function () {
  var M = window.MELEE;
  var c = M.CHARS.filter(function (x) { return x.id === 'kate'; })[0];
  M.loadCharData(c).then(function (a) {
    var ac = new M.Actor(c, a.data, a.effect), v = [];
    function slots(sp) {
      var t = sp.skeleton, map = {};
      for (var s = 0; s < t.slots.length; s++) {
        var slot = t.slots[s], att = slot.getAttachment();
        if (!att || att.width === undefined) continue;
        var n;
        if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
        else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
        var pts = [];
        for (var k = 0; k < n; k += 2) pts.push([v[k] * sp.scale.x + sp.x, v[k + 1] * sp.scale.y + sp.y]);
        map[att.name] = pts;
      }
      return map;
    }
    function cx(p) { var s = 0; for (var i = 0; i < p.length; i++) s += p[i][0]; return s / p.length; }
    function far(p, ref) { var best = p[0], bd = -1; for (var i = 0; i < p.length; i++) { var d = Math.abs(p[i][0] - ref); if (d > bd) { bd = d; best = p[i]; } } return best[0]; }
    function row(tag, m) {
      var g = m.W_grip ? cx(m.W_grip) : (m.W_body ? cx(m.W_body) : 0);
      var tip = m.W_blade ? far(m.W_blade, g) : null;
      var hb = m.handB ? cx(m.handB) : null, ha = m.handA ? cx(m.handA) : null;
      var body = m.body ? cx(m.body) : null;
      return tag + ' grip=' + Math.round(g) + ' tip=' + (tip === null ? '-' : Math.round(tip)) +
        ' tipGrip=' + (tip === null ? '-' : Math.round(tip - g)) +
        ' body=' + Math.round(body) + ' handB=' + (hb === null ? '-' : Math.round(hb)) +
        ' handA=' + (ha === null ? '-' : Math.round(ha));
    }
    var out = [];
    ac.play('idle', true); ac.update(.4); out.push(row('idle      ', slots(ac.spine)));
    ac.play('attack', false);
    var d = ac.spine.state.tracks[0].animation.duration;
    for (var i = 1; i <= 8; i++) { ac.play('attack', false); ac.update(d * i / 8); out.push(row('atk ' + Math.round(i / 8 * 100) + '%', slots(ac.spine))); }
    ac.play('skill1', false); d = ac.spine.state.tracks[0].animation.duration; ac.update(d * .6); out.push(row('sp1 60%   ', slots(ac.spine)));
    ac.destroy();
    window.__DIR = out.join('\n');
  }, function (e) { window.__DIR = 'ERR ' + (e && e.stack || e); });
})();

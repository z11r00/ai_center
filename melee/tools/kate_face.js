/* 判定 Kate 未镜像骨架（flipX=1）时究竟朝哪边：列出攻击峰值各附件的 node 空间横向区间 */
(function () {
  var M = window.MELEE;
  var c = M.CHARS.filter(function (x) { return x.id === 'kate'; })[0];
  M.loadCharData(c).then(function (a) {
    var ac = new M.Actor(c, a.data, a.effect), v = [], out = {};
    ac.setFace(1);
    function dump(sp, tag) {
      var t = sp.skeleton, rows = [];
      for (var s = 0; s < t.slots.length; s++) {
        var slot = t.slots[s], att = slot.getAttachment();
        if (!att || att.width === undefined) continue;
        var n;
        if (att.worldVerticesLength) { n = att.worldVerticesLength; if (v.length < n) v.length = n; att.computeWorldVertices(slot, 0, n, v, 0, 2); }
        else { n = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (var k = 0; k < n; k += 2) {
          if (v[k] < x0) x0 = v[k]; if (v[k] > x1) x1 = v[k];
          if (v[k + 1] < y0) y0 = v[k + 1]; if (v[k + 1] > y1) y1 = v[k + 1];
        }
        rows.push([att.name, Math.round(x0 * sp.scale.x + sp.x), Math.round(x1 * sp.scale.x + sp.x),
                   Math.round(y0 * sp.scale.y + sp.y), Math.round(y1 * sp.scale.y + sp.y)]);
      }
      out[tag] = rows;
    }
    /* 待机：看脸/头发/兵器各在身体哪一侧 */
    ac.play('idle', true); ac.update(.4);
    dump(ac.spine, 'idle');
    /* 攻击峰值 */
    ac.play('attack', false); ac.timeScale = 1;
    var bd = ac.spine.state.tracks[0].animation.duration;
    ac.update(bd * .12);
    dump(ac.spine, 'atk12');
    ac.play('attack', false); ac.update(bd * .30);
    dump(ac.spine, 'atk30');
    window.__FACE = JSON.stringify(out);
  }, function (e) { window.__FACE = 'ERR ' + (e && e.stack || e); });
})();

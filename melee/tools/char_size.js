/* 新人物体检第二趟：动画名清单 + 待机姿态下每个附件的跨度（已按 fit 缩放）。
 * 用法 ?p=assets/Nero/3.json&e=assets/Nero/3_effect.json&h=230
 * 用来挑 height（身体纯高度）和 boundsIgnore（哪些名字算兵器/特效）。 */
(function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var h = parseInt(q.get('h') || '230', 10);
  var char = { id: 'probe', name: 'probe', spine: q.get('p'), effect: q.get('e') || undefined,
    anims: { idle: 'battle_idle', walk: 'idle', attack: 'attack',
             sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate', hurt: 'hit', ko: 'death' },
    height: h, boundsIgnore: '^(eff_shadow|eff_)' };
  var v = [], out = { spine: char.spine, fit: h };
  function ext(sp) {
    if (!sp) return null;
    var t = sp.skeleton, rows = [];
    for (var s = 0; s < t.slots.length; s++) {
      var slot = t.slots[s], att = slot.getAttachment();
      if (!att || att.width === undefined) continue;
      var c;
      if (att.worldVerticesLength) { c = att.worldVerticesLength; if (v.length < c) v.length = c; att.computeWorldVertices(slot, 0, c, v, 0, 2); }
      else { c = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var k = 0; k < c; k += 2) {
        var x = v[k] * sp.scale.x + sp.x, y = v[k + 1] * sp.scale.y + sp.y;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      rows.push([att.name, Math.round(x0), Math.round(x1), Math.round(y0), Math.round(y1)]);
    }
    return rows;
  }
  function names(sp) {
    if (!sp) return [];
    var l = sp.skeleton.data.animations, r = [];
    for (var i = 0; i < l.length; i++) r.push(l[i].name);
    return r;
  }
  M.loadCharData(char).then(function (a) {
    var ac = new M.Actor(char, a.data, a.effect);
    ac.fit(h);
    out.anims = names(ac.spine);
    out.fxAnims = names(ac.fx);
    ac.play('idle', true); ac.update(.4);
    out.att = ext(ac.spine);
    ac.destroy();
    window.__SCAN = JSON.stringify(out);
  }, function (e) { window.__SCAN = 'ERR ' + (e && e.stack || e); });
})();

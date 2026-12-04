/* 新人物体检（网格版）：给 Tom 这类"部件全是 mesh、区域附件量不到尺寸"的骨架用。
 * 只统计有 worldVerticesLength 的网格附件，身体位置取指定骨骼的 worldX，
 * 用法 ?p=assets/Tom/8.json&e=assets/Tom/8_effect.json&b=body
 * 输出同样是 fit(230) 后的虚拟 px（相对脚底锚点）。 */
(function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var boneName = q.get('b') || 'body';
  var char = { id: 'probe', name: 'probe', spine: q.get('p'), effect: q.get('e') || undefined,
    anims: { idle: 'battle_idle', walk: 'idle', attack: 'attack',
             sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate', hurt: 'hit', ko: 'death' },
    height: 230, boundsIgnore: '^(eff_shadow|eff_)' };
  var v = [], out = { spine: char.spine, effect: char.effect || null, bone: boneName };

  function ext(sp) {
    if (!sp) return null;
    var t = sp.skeleton, n = 1e9, p = -1e9, cnt = 0;
    for (var s = 0; s < t.slots.length; s++) {
      var slot = t.slots[s], att = slot.getAttachment();
      if (!att || !att.worldVerticesLength) continue;
      var c = att.worldVerticesLength;
      if (v.length < c) v.length = c;
      att.computeWorldVertices(slot, 0, c, v, 0, 2);
      for (var k = 0; k < c; k += 2) {
        var x = v[k] * sp.scale.x + sp.x;
        if (x < n) n = x; if (x > p) p = x;
      }
      cnt++;
    }
    if (!cnt) return null;
    var b = t.findBone(boneName);
    return { n: Math.round(n), p: Math.round(p),
             body: b ? Math.round(b.worldX * sp.scale.x + sp.x) : null, meshes: cnt };
  }
  function both(ac) {
    var a = ext(ac.spine), f = ext(ac.fx);
    if (!a) return f;
    if (!f) return a;
    return { n: Math.min(a.n, f.n), p: Math.max(a.p, f.p), body: a.body,
             meshes: a.meshes + f.meshes };
  }

  M.loadCharData(char).then(function (a) {
    var ac = new M.Actor(char, a.data, a.effect);
    ac.fit(230);
    out.stance = (function () { var b = ac.stance; return b ? [Math.round(b.x), Math.round(b.x + b.w), Math.round(b.h)] : null; })();
    ac.play('idle', true); ac.update(.4);
    out.idle = both(ac);
    out.moves = {};
    ['attack', 'sp1', 'sp2', 'sp3'].forEach(function (name) {
      if (!ac.play(name, false)) { out.moves[name] = 'MISSING'; return; }
      ac.timeScale = 1;
      var dur = ac.spine.state.tracks[0].animation.duration, rows = [];
      for (var i = 0; i < 40; i++) {
        ac.update(dur / 40);
        var b = both(ac);
        rows.push(Math.round((i + 1) * 2.5) + ':' +
          (b ? -b.n + '/' + b.p + '/b' + b.body : 'none'));
      }
      out.moves[name] = { dur: +dur.toFixed(2), rows: rows };
    });
    ac.destroy();
    window.__SCAN = JSON.stringify(out);
  }, function (e) { window.__SCAN = 'ERR ' + (e && e.stack || e); });
})();

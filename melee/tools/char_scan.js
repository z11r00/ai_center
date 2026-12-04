/* 新人物体检：一次跑完"资源朝哪边 + 各招式前伸曲线"，纯数字不用看图。
 * 用法 ?p=assets/Nero/3.json&e=assets/Nero/3_effect.json
 * raw 是骨架自身坐标（未镜像）：n = 最负 x（-x 端），p = 最正 x（+x 端），
 * b0/b1 = body 附件跨度。兵器集中在 -x 说明资源朝左（faceDefault=-1）。 */
(function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var char = { id: 'probe', name: 'probe', spine: q.get('p'), effect: q.get('e') || undefined,
    anims: { idle: 'battle_idle', walk: 'idle', attack: 'attack',
             sp1: 'skill1', sp2: 'skill2', sp3: 'ultimate', hurt: 'hit', ko: 'death' },
    height: 230, boundsIgnore: '^(eff_shadow|eff_)' };
  var v = [], out = { spine: char.spine, effect: char.effect || null };
  function ext(sp) {
    if (!sp) return null;
    var t = sp.skeleton, n = 1e9, p = -1e9, body = null, atts = [];
    for (var s = 0; s < t.slots.length; s++) {
      var slot = t.slots[s], att = slot.getAttachment();
      if (!att || att.width === undefined) continue;
      var c;
      if (att.worldVerticesLength) { c = att.worldVerticesLength; if (v.length < c) v.length = c; att.computeWorldVertices(slot, 0, c, v, 0, 2); }
      else { c = 8; if (v.length < 8) v.length = 8; att.computeWorldVertices(slot, v, 0, 2); }
      var a0 = 1e9, a1 = -1e9;
      for (var k = 0; k < c; k += 2) {
        var x = v[k] * sp.scale.x + sp.x;
        if (x < a0) a0 = x; if (x > a1) a1 = x;
      }
      if (a0 < n) n = a0;
      if (a1 > p) p = a1;
      if (att.name === 'body') body = [Math.round(a0), Math.round(a1)];
      atts.push({ n: att.name, x0: Math.round(a0), x1: Math.round(a1) });
    }
    return { n: Math.round(n), p: Math.round(p), body: body, atts: atts };
  }
  M.loadCharData(char).then(function (a) {
    var ac = new M.Actor(char, a.data, a.effect);
    ac.fit(230);
    out.stance = (function () { var b = ac.stance; return b ? [Math.round(b.x), Math.round(b.x + b.w), Math.round(b.h)] : null; })();
    ac.play('idle', true); ac.update(.4);
    var idle = ext(ac.spine);
    out.idle = { n: idle.n, p: idle.p, body: idle.body };
    out.idleAtts = idle.atts.sort(function (x, y) { return x.x0 - y.x0; }).slice(0, 6)
      .map(function (r) { return r.n + '[' + r.x0 + ',' + r.x1 + ']'; });
    out.moves = {};
    out.peaks = {};
    ['attack', 'sp1', 'sp2', 'sp3'].forEach(function (name) {
      if (!ac.play(name, false)) { out.moves[name] = 'MISSING'; return; }
      ac.timeScale = 1;
      var dur = ac.spine.state.tracks[0].animation.duration, rows = [];
      var best = -1e9, bestAtts = null;
      for (var i = 0; i < 40; i++) {
        ac.update(dur / 40);
        var b = ext(ac.spine), f = ext(ac.fx);
        var reach = -Math.min(b.n, f ? f.n : 1e9);
        rows.push(Math.round((i + 1) * 2.5) + ':' + Math.min(b.n, f ? f.n : 1e9) + '/' +
          Math.max(b.p, f ? f.p : -1e9) + (b.body ? '/b' + Math.round((b.body[0] + b.body[1]) / 2) : ''));
        if (name === 'attack' && reach > best) {
          best = reach;
          bestAtts = b.atts.concat(f ? f.atts : []).sort(function (x, y) { return x.x0 - y.x0; });
        }
      }
      if (name === 'attack') {
        out.peaks = (bestAtts || []).map(function (r) { return r.n + '[' + r.x0 + ',' + r.x1 + ']'; });
      }
      out.moves[name] = { dur: +dur.toFixed(2), rows: rows };
    });
    ac.destroy();
    window.__SCAN = JSON.stringify(out);
  }, function (e) { window.__SCAN = 'ERR ' + (e && e.stack || e); });
})();

/* 摆姿势截图：冻结战斗，把 1P 放在 630、CPU 放在 630+dist，把 1P 的动作推进到 at 比例
 * 用法：node tools/shot.js o.png "url?char=kate&screen=battle&anim=sp1&at=0.5&dist=300" 3000 844 390 "window.__POSE" "@tools/kate_pose.js" */
(function () {
  var M = window.MELEE;
  try {
    var st = M.Battle.state();
    if (!st) return (window.__POSE = 'NO BATTLE');
    st.paused = true; st.phase = 'fight';
    var q = new URLSearchParams(location.search);
    var anim = q.get('anim') || 'attack';
    var at = Math.min(1, Math.max(0, +(q.get('at') || .5)));
    var dist = +(q.get('dist') || 300);
    var a = st.fighters[0], b = st.fighters[1];
    a.x = 630;
    b.x = 630 + dist; b.z = a.z; b.hp = M.CFG.HP;
    a.face = 1; b.face = -1;
    a.actor.setFace(1); b.actor.setFace(-1);
    if (!a.actor.play(anim, false)) return (window.__POSE = 'NO ANIM ' + anim);
    a.actor.timeScale = 1;
    var t = a.actor.spine.state.tracks[0];
    var dur = t && t.animation ? t.animation.duration : 0;
    var n = Math.round(at * dur * 60);
    for (var i = 0; i < n; i++) a.actor.update(1 / 60);
    [a, b].forEach(function (f) {
      f.actor.node.x = f.x;
      f.actor.node.y = 432 + f.z;
      f.actor.node.scale.set(.86 + .16 * f.z / 74);
    });
    var box = a.actor.visualBox();
    b.actor.play('idle', true); b.actor.update(.05);
    var eb = b.actor.visualBox();
    var tip = 630 + (box ? box.x + box.w : 0);
    window.__POSE = JSON.stringify({
      anim: anim, at: at, dur: +dur.toFixed(2), dist: dist,
      fwd: box ? Math.round(box.x + box.w) : null,
      foeNear: eb ? Math.round(b.x + eb.x) : null,
      tipVsNear: eb ? Math.round(tip - (b.x + eb.x)) : null,
      tipVsCenter: Math.round(tip - b.x)
    });
  } catch (e) { window.__POSE = 'POSE ERR ' + (e && e.stack || e); }
})();

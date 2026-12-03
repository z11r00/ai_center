/* 战斗中把玩家钉在原地朝左/朝右各截一张，肉眼核对 Kate 的镜像是否符合直觉 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var want = +(q.get('face') || 1);
  var st = M.Battle.state();
  var p = st.fighters[0], e = st.fighters[1];
  st.phase = 'fight'; st.phaseT = 0; st.time = 60;
  p.x = 620; e.x = 620 + want * 190; e.z = p.z;
  p.face = want;
  var src = { mx: 0, my: 0, atk: false, sp: [false, false, false] };
  p.src = { read: function () { return src; }, clear: function () {}, st: src };
  for (var i = 0; i < 24; i++) M.Battle.update(1 / 60);
  window.__F = JSON.stringify({ face: p.face, flipX: p.actor.flip.scale.x, px: Math.round(p.x), ex: Math.round(e.x) });
})().then(null, function (e) { window.__F = 'ERR ' + (e && e.stack || e); });

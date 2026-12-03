/* 把 Kate 单独放大渲染，用于肉眼判断待机/攻击峰值到底朝哪边 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var face = +(q.get('face') || 1);
  var anim = q.get('anim') || 'idle';
  var tt = +(q.get('t') || 0);
  var c = M.CHARS.filter(function (x) { return x.id === 'kate'; })[0];
  var a = await M.loadCharData(c);
  var ac = new M.Actor(c, a.data, a.effect);
  window.MELEE.debug.stage().addChild(ac.node);
  ac.setFace(face);
  if (anim !== 'idle') { ac.play(anim, false); ac.update((ac.spine.state.tracks[0].animation.duration) * tt); }
  else ac.update(.4);
  ac.fit(330);
  ac.node.x = 430; ac.node.y = 372;
  window.__ORIENT = 'face=' + face + ' anim=' + anim + ' t=' + tt;
})().then(null, function (e) { window.__ORIENT = 'ERR ' + (e && e.stack || e); });

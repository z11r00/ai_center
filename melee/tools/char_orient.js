/* 单角色放大渲染，肉眼判断待机/出招峰值朝哪边：?char=tia&face=1&anim=sp2&t=0.4 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  [].forEach.call(document.querySelectorAll('.screen'), function (s) { s.classList.remove('on'); });
  var c = M.CHARS.filter(function (x) { return x.id === (q.get('char') || 'kate'); })[0];
  var face = +(q.get('face') || 1);
  var anim = q.get('anim') || 'idle';
  var tt = +(q.get('t') || 0);
  var a = await M.loadCharData(c);
  var ac = new M.Actor(c, a.data, a.effect);
  M.debug.stage().addChild(ac.node);
  ac.setFace(face);
  if (anim !== 'idle') { ac.play(anim, false); ac.update((ac.spine.state.tracks[0].animation.duration) * tt); }
  else ac.update(.4);
  ac.fit(330);
  ac.node.x = 430; ac.node.y = 372;
  window.__ORIENT = c.id + ' face=' + face + ' anim=' + anim + ' t=' + tt;
})().then(null, function (e) { window.__ORIENT = 'ERR ' + (e && e.stack || e); });

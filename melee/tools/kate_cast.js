/* 让 Kate 朝右出手（平A / 大招），停在指定进度截图，核对视觉挥击方向与判定方向一致 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var kind = q.get('kind') || 'atk';
  var frac = +(q.get('t') || .4);
  var dist = +(q.get('dist') || 150);
  var st = M.Battle.state();
  var p = st.fighters[0], e = st.fighters[1];
  st.phase = 'fight'; st.phaseT = 0; st.time = 60;
  p.energy = M.CFG.ENERGY_MAX;
  var src = { mx: 0, my: 0, atk: false, sp: [false, false, false] };
  p.src = { read: function () { return src; }, clear: function (k, i) { if (k === 'sp') src.sp[i] = false; else src[k] = false; }, st: src };
  var nil = { mx: 0, my: 0, atk: false, sp: [] };
  e.src.think = function () {};
  e.src.read = function () { return nil; };
  e.src.clear = function () {};
  p.x = 560; e.x = p.x + dist; e.z = p.z; e.face = -1;
  p.face = 1;
  for (var i = 0; i < 10; i++) M.Battle.update(1 / 60);
  if (kind === 'atk') src.atk = true; else src.sp[+kind.slice(2) - 1] = true;
  var dur = kind === 'atk' ? p.char.atk[0].dur : p.char.spells[+kind.slice(2) - 1].dur;
  var n = Math.round(dur * frac * 60);
  for (var j = 0; j < n; j++) M.Battle.update(1 / 60);
  e.x = 560 + dist;                       // 对手钉在原位，方便看兵器是否指向它
  M.Battle.update(1 / 60);
  window.__CAST = JSON.stringify({
    kind: kind, t: frac, state: p.state, face: p.face, flipX: p.actor.flip.scale.x,
    st: Math.round(p.st * 100) / 100, dur: dur, ehp: Math.round(e.hp)
  });
})().then(null, function (e) { window.__CAST = 'ERR ' + (e && e.stack || e); });

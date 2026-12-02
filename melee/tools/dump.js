(function () {
  var st = window.MELEE.Battle.state();
  if (!st) return 'no state';
  var f = st.fighters;
  return JSON.stringify({
    phase: st.phase, time: Math.round(st.time),
    hp: [f[0].hp, f[1].hp],
    st: [f[0].state, f[1].state],
    step: [f[0].step, f[1].step],
    x: [Math.round(f[0].x), Math.round(f[1].x)],
    z: [Math.round(f[0].z), Math.round(f[1].z)],
    en: [f[0].energy, f[1].energy],
    combo: [f[0].combo, f[1].combo],
    maxCombo: [f[0].maxCombo || 0, f[1].maxCombo || 0],
    anim: [f[0].actor.anim, f[1].actor.anim],
    hitstop: +st.hitstop.toFixed(3),
    ov: document.getElementById('ovResult').classList.contains('on'),
    title: document.getElementById('resTitle').textContent
  });
})()

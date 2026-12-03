(function () {
  var M = window.MELEE, st = M.Battle.state();
  st.phase = 'fight'; st.phaseT = 0;
  var a = st.fighters[0], b = st.fighters[1];
  b.src.think = function () {};
  window.__hp0 = b.hp;
  window.__seen = {};
  window.__dist = +(new URLSearchParams(location.search).get('dist') || 120);
  window.__tick = setInterval(function () {
    if (M.Battle.state() !== st) return;
    b.x = a.x + window.__dist; b.z = a.z;
    a.energy = 100; M.Battle.syncSpellBtns();
    if (a.state === 'sp') window.__seen[a.spell] = (window.__seen[a.spell] || 0) + 1;
  }, 16);
})();

(function () {
  var st = window.MELEE.Battle.state();
  return JSON.stringify({
    dmg: window.__hp0 - st.fighters[1].hp,
    spellFrames: window.__seen
  });
})();

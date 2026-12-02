/* 困难档全流程：选困难 → 开战 → 键盘驱动打满一局 */
(function () {
  document.querySelector('#segDiff button[data-v="2"]').click();
  document.getElementById('btnFight').click();

  var kd = function (c) { window.dispatchEvent(new KeyboardEvent('keydown', { code: c })); };
  var ku = function (c) { window.dispatchEvent(new KeyboardEvent('keyup', { code: c })); };
  var held = null;
  function setMove(dir) {
    var k = dir > 0 ? 'KeyD' : dir < 0 ? 'KeyA' : null;
    if (held && held !== k) ku(held);
    if (k) kd(k);
    held = k;
  }
  window.__drv = setInterval(function () {
    var s = window.MELEE.Battle.state();
    if (!s) return;
    var a = s.fighters[0], b = s.fighters[1];
    if (s.phase !== 'fight' || b.state === 'ko') { setMove(0); return; }
    var d = b.x - a.x;
    if (Math.abs(d) > 118) setMove(d > 0 ? 1 : -1);
    else {
      setMove(0);
      if (a.energy >= 100 && Math.random() < .4) { kd('KeyK'); ku('KeyK'); }
      else { kd('KeyJ'); ku('KeyJ'); }
    }
    var dz = b.z - a.z;
    if (Math.abs(dz) > 10) { var k = dz > 0 ? 'KeyS' : 'KeyW'; kd(k); setTimeout(function () { ku(k); }, 90); }
  }, 130);
})()

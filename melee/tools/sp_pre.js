/* 大招验证：1P 怒气拉满，逼近后放一次大招 */
(function () {
  var kd = function (c) { window.dispatchEvent(new KeyboardEvent('keydown', { code: c })); };
  var ku = function (c) { window.dispatchEvent(new KeyboardEvent('keyup', { code: c })); };
  var held = null;
  function setMove(dir) {
    var k = dir > 0 ? 'KeyD' : dir < 0 ? 'KeyA' : null;
    if (held && held !== k) ku(held);
    if (k) kd(k);
    held = k;
  }
  var st = window.MELEE.Battle.state();
  st.fighters[0].energy = 100;
  st.fighters[1].src.d = window.MELEE.DIFFS[0];
  window.__hp0 = st.fighters[1].hp;
  window.__drv = setInterval(function () {
    var s = window.MELEE.Battle.state();
    if (!s) return;
    var a = s.fighters[0], b = s.fighters[1];
    if (s.phase !== 'fight') { setMove(0); return; }
    var d = b.x - a.x;
    if (a.state === 'sp') { setMove(0); return; }
    if (Math.abs(d) > 100) setMove(d > 0 ? 1 : -1);
    else if (a.energy >= 100) { setMove(0); kd('KeyK'); ku('KeyK'); }
    else setMove(0);
    var dz = b.z - a.z;
    if (Math.abs(dz) > 10) { var k = dz > 0 ? 'KeyS' : 'KeyW'; kd(k); setTimeout(function () { ku(k); }, 90); }
  }, 120);
})()

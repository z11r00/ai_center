/* 快速触发 KO：驱动 1P 进攻，同时把 CPU 血量压到 40 */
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
  st.fighters[1].hp = 40;
  st.fighters[1].src.d = window.MELEE.DIFFS[0];   // 切到简易，别反打
  window.__drv = setInterval(function () {
    var s = window.MELEE.Battle.state();
    if (!s) return;
    var a = s.fighters[0], b = s.fighters[1];
    if (s.phase !== 'fight') { setMove(0); return; }
    var d = b.x - a.x;
    if (Math.abs(d) > 118) setMove(d > 0 ? 1 : -1);
    else { setMove(0); kd('KeyJ'); ku('KeyJ'); }
    var dz = b.z - a.z;
    if (Math.abs(dz) > 10) { var k = dz > 0 ? 'KeyS' : 'KeyW'; kd(k); setTimeout(function () { ku(k); }, 90); }
  }, 130);
})()

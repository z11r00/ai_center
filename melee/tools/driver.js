/* 键盘驱动：模拟真人——逼近、对齐纵深、够不着就走，够得着就连段/攒满放大招 */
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
  window.__drv && clearInterval(window.__drv);
  window.__drv = setInterval(function () {
    var st = window.MELEE.Battle.state();
    if (!st) return;
    var a = st.fighters[0], b = st.fighters[1];
    if (st.phase !== 'fight' || b.state === 'ko') { setMove(0); return; }
    var d = b.x - a.x;
    if (Math.abs(d) > 118) {
      setMove(d > 0 ? 1 : -1);
    } else {
      setMove(0);
      if (a.energy >= 100 && Math.random() < .4) { kd('KeyK'); ku('KeyK'); }
      else { kd('KeyJ'); ku('KeyJ'); }
    }
    var dz = b.z - a.z;
    if (Math.abs(dz) > 10) {
      var k = dz > 0 ? 'KeyS' : 'KeyW';
      kd(k);
      setTimeout(function () { ku(k); }, 90);
    }
  }, 130);
})()

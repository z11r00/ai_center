/* 结算覆盖层按钮：再来一局 → 新会话，换个角色 → 回到选人 */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function ovOn() { return document.getElementById('ovResult').classList.contains('on'); }
  function on() {
    return ['Home', 'Char', 'Scene', 'Battle'].filter(function (k) {
      return document.getElementById('scr' + k).classList.contains('on');
    })[0];
  }
  var out = {}, t = 0;
  while (!ovOn() && t < 12000) { await sleep(200); t += 200; }
  out.ovAfter = ovOn();
  out.koWait = t;

  document.getElementById('btnAgain').click();
  await sleep(1800);
  var st = window.MELEE.Battle.state();
  out.again = [st && st.fighters[0].hp, st && st.phase, ovOn(), on()];

  document.getElementById('btnToChar').click();
  await sleep(1000);
  out.toChar = [on(), !!window.MELEE.debug.preview(), window.MELEE.Battle.state()];
  return JSON.stringify(out);
})()

/* 全流程点击：主页 → 选人 → 选场景 → 开战 → 暂停 → 结算 */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function on() {
    return ['Home', 'Char', 'Scene', 'Battle'].filter(function (k) {
      return document.getElementById('scr' + k).classList.contains('on');
    })[0];
  }
  var out = { steps: [] };
  out.steps.push(['boot', on()]);
  document.getElementById('btnStart').click();
  await sleep(600);
  out.steps.push(['start', on(), document.querySelectorAll('#charGrid .card').length]);
  document.getElementById('btnToScene').click();
  await sleep(300);
  out.steps.push(['toScene', on(), document.querySelectorAll('#sceneGrid .scene').length]);
  document.getElementById('btnFight').click();
  await sleep(2200);
  out.steps.push(['fight', on(), window.MELEE.Battle.state() ? window.MELEE.Battle.state().phase : 'none']);
  var f = window.MELEE.Battle.state().fighters[0];
  out.previewCleared = !window.MELEE.debug.preview();
  out.bodyFight = document.body.classList.contains('fight');
  document.getElementById('btnQuit').click();       // 暂停覆盖层里退出
  await sleep(400);
  out.steps.push(['quit', on()]);
  out.afterQuit = {
    state: window.MELEE.Battle.state(),
    fightClass: document.body.classList.contains('fight'),
    bgMenuVisible: getComputedStyle(document.getElementById('bgMenu')).display
  };
  return JSON.stringify(out);
})()

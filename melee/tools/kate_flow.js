/* 真实点击流程：主页 → 选中 Kate 卡片 → 预览切换 → 场景 → 开战 → 三个大招按钮 */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function on() {
    return ['Home', 'Char', 'Scene', 'Battle'].filter(function (k) {
      return document.getElementById('scr' + k).classList.contains('on');
    })[0];
  }
  var out = { steps: [] };
  document.getElementById('btnStart').click();
  await sleep(700);
  var cards = document.querySelectorAll('#charGrid .card');
  out.steps.push(['char', on(), cards.length]);
  cards[1].click();                                   // Kate
  await sleep(1200);
  var pv = window.MELEE.debug.preview();
  out.steps.push(['pick', on(), pv && pv.char.id, document.querySelector('#charPreview .pvHint').textContent]);
  document.getElementById('btnToScene').click();
  await sleep(400);
  out.steps.push(['scene', on()]);
  document.getElementById('btnFight').click();
  await sleep(2600);
  var st = window.MELEE.Battle.state();
  var btns = [].map.call(document.querySelectorAll('#spellBtns .skill'), function (b) {
    return b.textContent.trim();
  });
  out.steps.push(['fight', on(), st && st.phase, st && st.fighters[0].char.id, btns]);
  out.previewCleared = !window.MELEE.debug.preview();
  out.spellCount = (st && st.fighters[0].char.spells || []).length;
  window.__FLOW = JSON.stringify(out);
})().then(function () {}, function (e) { window.__FLOW = 'ERR ' + (e && e.stack || e); });

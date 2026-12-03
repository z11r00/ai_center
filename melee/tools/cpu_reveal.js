/* 选人页对峙亮相：随机 CPU 抽取 + 返回后保持亮出（截图停在选择页） */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var D = window.MELEE.debug;
  var out = {};

  document.getElementById('btnStart').click();
  await sleep(700);
  out.hiddenBeforePick = !document.getElementById('charPreview').classList.contains('versus');

  document.querySelectorAll('#charGrid .card')[0].click();   // Dante
  await sleep(1800);
  out.rolled = D.sel.cpu && D.sel.cpu.id;
  out.picked = D.sel.picked;
  out.versus = document.getElementById('charPreview').classList.contains('versus');
  out.pv2 = document.getElementById('pv2').textContent;
  var cp1 = D.cpuPreview();
  out.cpuModel = cp1 && cp1.char.id;
  out.stageActors = D.stage().children.length;
  out.pvLayerKids = D.preview() && D.preview().node.parent.children.length;
  out.pvMasked = !!(D.preview() && D.preview().node.parent.mask);

  /* 去场景页再返回，不应退回「未亮出」状态 */
  document.getElementById('btnToScene').click();
  await sleep(400);
  document.querySelector('#scrScene .back').click();
  await sleep(1800);
  var cp2 = D.cpuPreview();
  out.afterBack = {
    versus: document.getElementById('charPreview').classList.contains('versus'),
    cpuModel: cp2 && cp2.char.id,
    sameCpu: !!(cp2 && cp2.char === D.sel.cpu),
    pv2: document.getElementById('pv2').textContent
  };

  /* 换人不应重抽对手 */
  document.querySelectorAll('#charGrid .card')[1].click();
  await sleep(1800);
  var pv2a = D.preview();
  out.afterSwitch = { rolled: D.sel.cpu && D.sel.cpu.id, player: pv2a && pv2a.char.id };

  window.__REV = JSON.stringify(out);
})().then(function () {}, function (e) { window.__REV = 'ERR ' + (e && e.stack || e); });

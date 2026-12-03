/* 真实点击流程：主页 → 选 Kate → CPU 随机对手亮相 → 场景 → 开战 → 大招按钮 + 左右朝向 */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function on() {
    return ['Home', 'Char', 'Scene', 'Battle'].filter(function (k) {
      return document.getElementById('scr' + k).classList.contains('on');
    })[0];
  }
  var D = window.MELEE.debug;
  var out = { steps: [] };

  document.getElementById('btnStart').click();
  await sleep(700);
  var cards = document.querySelectorAll('#charGrid .card');
  out.steps.push(['char', on(), cards.length]);

  cards[1].click();                                    // Kate
  await sleep(1400);
  var pv = D.preview(), cpv = D.cpuPreview();
  out.steps.push(['pick', on(), pv && pv.char.id,
    document.getElementById('pv1').textContent]);

  /* 选完人立刻亮出随机 CPU：类名、文字、模型三者对齐 */
  out.cpuRolled = !!D.sel.cpu && !!D.sel.cpu.id;
  out.cpuUnlocked = !!(D.sel.cpu && D.sel.cpu.unlocked);
  out.versusClass = document.getElementById('charPreview').classList.contains('versus');
  out.pv2Text = document.getElementById('pv2').textContent;
  out.cpuModel = !!(cpv && cpv.char);
  out.cpuModelId = cpv && cpv.char.id;
  out.cpuMatchSel = !!(cpv && D.sel.cpu && cpv.char.id === D.sel.cpu.id);
  out.cpuFaceLeft = !!(cpv && cpv.face === -1);
  out.playerFaceRight = !!(pv && pv.face === 1);
  out.appearFlipped = !!(pv && cpv && pv.node.x < cpv.node.x);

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
  out.previewCleared = !D.preview() && !D.cpuPreview();
  out.spellCount = (st && st.fighters[0].char.spells || []).length;
  out.cpuCharId = st && st.fighters[1].char.id;
  out.hudNames = st && [document.getElementById('nm1').textContent,
                        document.getElementById('nm2').textContent];

  /* 朝向：按住左键几帧应当翻向左，松开保持，再按右翻回 */
  function key(code, type) {
    window.dispatchEvent(new KeyboardEvent(type, { code: code, bubbles: true }));
  }
  var f = window.MELEE.Battle.state().fighters[0];
  function center() { f.x = Math.min(Math.max(f.x, 400), window.MELEE.CFG.WORLD_W - 400); }
  out.faceInit = f.face;
  center(); key('KeyA', 'keydown'); await sleep(320); key('KeyA', 'keyup');
  out.faceAfterLeft = f.face;
  await sleep(200);
  out.faceHold = f.face;
  center(); key('KeyD', 'keydown'); await sleep(320); key('KeyD', 'keyup');
  out.faceAfterRight = f.face;
  out.flipScaleX = f.actor.flip.scale.x;

  window.__FLOW = JSON.stringify(out);
})().then(function () {}, function (e) { window.__FLOW = 'ERR ' + (e && e.stack || e); });

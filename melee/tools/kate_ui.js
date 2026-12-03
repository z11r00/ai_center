/* 浏览器端验收：大招按钮数量/文案/置灰、怒气按 cost 扣减、三段大招都能打中人、
 * 受击与死亡走动画分支。结果写 window.__UI
 * 用法：node tools/shot.js o.png "url?char=kate&screen=battle&diff=0" 4000 844 390 "window.__UI" "@tools/kate_ui.js" */
(async function () {
  var M = window.MELEE;
  var log = [];
  function key(code) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: code }));
    return new Promise(function (r) { setTimeout(function () {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: code })); r();
    }, 60); });
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var st = M.Battle.state();
  if (!st) return 'NO BATTLE';
  var a = st.fighters[0], b = st.fighters[1];
  var btns = document.querySelectorAll('#spellBtns .skill');
  log.push('char=' + st.opts.char.id);
  log.push('buttons=' + btns.length + ' labels=[' + [].map.call(btns, function (x) { return x.textContent; }).join(' | ') + ']');
  log.push('inputSlots=' + M.Input.read(0).sp.length);
  log.push('off@energy' + a.energy + '=' + [].map.call(btns, function (x) { return x.classList.contains('off') ? 1 : 0; }).join(''));

  /* 跳过开场，冻结 AI 走位，把 CPU 摆在够得着的地方 */
  st.phase = 'fight'; st.phaseT = 0;
  b.src.think = function () {};
  function place(d) { b.x = a.x + d; b.z = a.z; }

  /* 满怒：三颗按钮都应点亮 */
  a.energy = 100; M.Battle.syncSpellBtns();
  log.push('off@energy100=' + [].map.call(btns, function (x) { return x.classList.contains('off') ? 1 : 0; }).join(''));

  var casts = [];
  var codes = ['Digit1', 'Digit2', 'Digit3'];
  for (var i = 0; i < st.opts.char.spells.length; i++) {
    a.state = 'idle'; a.st = 0; a.move = null; a.actor.play('idle', true);
    place(150);
    a.energy = 100; M.Battle.syncSpellBtns();
    var hp0 = b.hp, cost = st.opts.char.spells[i].cost;
    await key(codes[i]);
    var seen = { anim: null, hurt: false };
    for (var f = 0; f < 200 && b.hp > 0; f++) {
      b.x = a.x + 150; b.z = a.z;
      if (a.actor.anim && a.actor.anim !== 'idle') seen.anim = a.actor.anim;
      if (b.state === 'hurt' && b.hurtAnim) seen.hurt = true;
      M.Battle.update(1 / 60);
    }
    casts.push(codes[i] + ':' + seen.anim + ' dmg=' + (hp0 - b.hp) + ' en=' + (100 - a.energy) + '/' + cost + ' hit=' + (hp0 - b.hp > 0) + ' hurtAnim=' + seen.hurt);
  }
  log.push('casts[' + casts.join(' ; ') + ']');

  /* 普攻链 + 死亡动画 */
  b.hp = 120; place(120);
  for (var g = 0; g < 400 && b.state !== 'ko'; g++) {
    if (a.state === 'idle') { b.x = a.x + 120; await key('KeyJ'); }
    M.Battle.update(1 / 60);
  }
  for (var h = 0; h < 60; h++) M.Battle.update(1 / 60);
  log.push('ko: state=' + b.state + ' koAnim=' + b.koAnim + ' actorAnim=' + b.actor.anim + ' tint=' + b.actor.spine.tint);

  /* 结算 */
  for (var k = 0; k < 600 && st.phase !== 'over'; k++) M.Battle.update(1 / 60);
  log.push('phase=' + st.phase + ' result=' + (M.debug && M.debug.sel ? M.debug.sel.char.id : '?'));
  return log.join('\n');
})().then(function (s) { window.__UI = s; }, function (e) { window.__UI = 'UI ERR ' + (e && e.stack || e); });

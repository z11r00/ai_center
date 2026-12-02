/* 触屏链路验证：摇杆推动 → 位移/纵深，技能键点击 → 出招，暂停按钮 → 覆盖层 */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function pe(type, x, y, target) {
    var ev = new PointerEvent(type, {
      bubbles: true, cancelable: true, clientX: x, clientY: y,
      pointerId: 7, pointerType: 'touch', isPrimary: true
    });
    (target || window).dispatchEvent(ev);
  }
  var B = window.MELEE.Battle, out = {};
  var f = B.state().fighters[0];
  B.state().fighters[1].src = {
    read: function () { return { mx: 0, my: 0, atk: false, sp: false }; },
    clear: function () {}, think: function () {}
  };                                       // 站桩假人，便于复现

  pe('pointerdown', 150, 300);
  pe('pointermove', 262, 300);            // 推右
  await sleep(420);
  out.xAfterRight = Math.round(f.x);
  pe('pointermove', 150, 236);            // 推上（远端）
  await sleep(300);
  out.zAfterUp = Math.round(f.z);
  out.animMove = f.actor.anim;
  pe('pointerup', 150, 236);
  out.stickIdle = JSON.stringify([f.actor.node.scale.x.toFixed(2)]);

  var x0 = Math.round(f.x), z0 = Math.round(f.z);
  var atk = document.getElementById('btnAtk');
  pe('pointerdown', 780, 300, atk);
  pe('pointerup', 780, 300, atk);
  await sleep(700);
  out.afterAtkTap = [f.state, f.actor.anim, x0 !== Math.round(f.x) || z0 !== Math.round(f.z)];

  var sp = document.getElementById('btnSp');
  f.energy = 100;
  pe('pointerdown', 700, 300, sp);
  pe('pointerup', 700, 300, sp);
  await sleep(300);
  out.afterSpTap = [f.state, f.actor.anim, f.energy];

  document.getElementById('btnPause').click();
  await sleep(80);
  out.paused = [document.getElementById('ovPause').classList.contains('on'), B.state().paused];
  document.getElementById('btnResume').click();
  await sleep(80);
  out.resumed = [document.getElementById('ovPause').classList.contains('on'), B.state().paused];
  return JSON.stringify(out);
})()

/* 移动动画探针：把玩家输入换成假来源，逐段驱动左右/上下移动，读实际播到的 spine 动画名。
 * 用法：node tools/shot.js tools/v_kate_run.png "<url>?screen=battle&char=kate&cpu=dante" 5000 844 390 "window.__SCAN" "@tools/run_probe.js"
 * env HOLD=right|down|left 决定探针结束时保持的输入方向，让截图停在奔跑姿态。 */
(async function () {
  var M = window.MELEE, q = new URLSearchParams(location.search);
  var st = M.Battle.state(), p = st.fighters[0], e = st.fighters[1];
  for (var i = 0; i < 130; i++) M.Battle.update(1 / 60);          // 跳过开场
  var src = { mx: 0, my: 0, atk: false, sp: [false, false, false] };
  p.src = { read: function () { return src; }, clear: function (k, i) { if (k === 'sp') src.sp[i] = false; else src[k] = false; }, st: src };
  e.src.think = function () {};
  var nil = { mx: 0, my: 0, atk: false, sp: [] };
  e.src.read = function () { return nil; }; e.src.clear = function () {};

  function sample(tag) {
    var tr = p.actor.spine.state.tracks[0];
    var fx = p.actor.fx ? p.actor.fx.state.tracks[0] : null;
    return { tag: tag, state: p.state, key: p.actor.anim, anim: tr ? tr.animation.name : null,
      fx: fx && fx.animation ? fx.animation.name : null, ts: Math.round(p.actor.timeScale * 100) / 100,
      x: Math.round(p.x), z: Math.round(p.z) };
  }
  var out = [];
  src.mx = 1; for (i = 0; i < 25; i++) { M.Battle.update(1 / 60); } out.push(sample('right'));
  src.mx = 0; src.my = 1; for (i = 0; i < 25; i++) { M.Battle.update(1 / 60); } out.push(sample('down'));
  src.my = 0; src.mx = -1; for (i = 0; i < 25; i++) { M.Battle.update(1 / 60); } out.push(sample('left'));
  src.mx = 0; src.my = 1; for (i = 0; i < 25; i++) { M.Battle.update(1 / 60); } out.push(sample('up'));
  src.mx = 0; src.my = 0; for (i = 0; i < 12; i++) { M.Battle.update(1 / 60); } out.push(sample('stop'));
  var hold = q.get('hold') || 'right';
  src.mx = hold === 'right' ? 1 : hold === 'left' ? -1 : 0;
  src.my = hold === 'down' ? 1 : hold === 'up' ? -1 : 0;
  window.__SCAN = JSON.stringify({ char: p.char.id, walkAnim: p.char.anims.walk, samples: out });
})().then(null, function (err) { window.__SCAN = 'ERR ' + (err && err.stack || err); });

/* 打印两个预览模型的朝向与包围盒，判断对峙布局是否真的镜像 */
(async function () {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var D = window.MELEE.debug;
  document.getElementById('btnStart').click();
  await sleep(700);
  var card = +(new URLSearchParams(location.search).get('card') || 1);
  document.querySelectorAll('#charGrid .card')[card].click();
  await sleep(2200);
  function info(a) {
    if (!a) return null;
    return {
      id: a.char.id, face: a.face, faceDefault: a.char.faceDefault,
      flipX: a.flip.scale.x, spineX: Math.round(a.spine.x), nodeX: Math.round(a.node.x), nodeY: Math.round(a.node.y),
      baseScale: +a.baseScale.toFixed(3),
      vb: (function () { var b = a.visualBox(); return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) }; })()
    };
  }
  var r = document.getElementById('charPreview').getBoundingClientRect();
  window.__BOX = JSON.stringify({
    rect: { left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    orient: window.MELEE.Orient.mode ? window.MELEE.Orient.mode() : null,
    player: info(D.preview()),
    cpu: info(D.cpuPreview()),
    vsTag: (function () { var e = document.querySelector('.vsTag'); var s = getComputedStyle(e); return { op: s.opacity, left: s.left, top: s.top }; })()
  });
})().then(function () {}, function (e) { window.__BOX = 'ERR ' + (e && e.stack || e); });

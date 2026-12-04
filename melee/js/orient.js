/* 强制横屏：移动端竖屏访问时把整页旋转 90° 当横屏用，并负责屏幕坐标 → 逻辑坐标换算 */
(function (W) {
  'use strict';
  var M = W.MELEE;
  var mqPort = W.matchMedia ? W.matchMedia('(orientation: portrait)') : null;
  var mqTouch = W.matchMedia ? W.matchMedia('(pointer: coarse) and (hover: none)') : null;
  var cbs = [];
  var D = { forced: false, w: W.innerWidth, h: W.innerHeight };

  function flag() {
    try { return new URLSearchParams(W.location.search).get('ls'); } catch (e) { return null; }
  }

  // ?ls=1 竖屏必转（便于桌面调试），?ls=0 永不转
  function want() {
    var f = flag();
    if (f === '0') return false;
    if (f === '1') return !!(mqPort && mqPort.matches);
    return !!(mqPort && mqPort.matches && mqTouch && mqTouch.matches);
  }

  function apply() {
    var b = document.body, f = want();
    var vw = W.innerWidth, vh = W.innerHeight;
    D.forced = f;
    D.w = f ? vh : vw;
    D.h = f ? vw : vh;
    b.classList.toggle('ls', f);
    b.classList.toggle('short', D.h <= 420);
    b.classList.toggle('touch', !!(mqTouch && mqTouch.matches));
    b.style.setProperty('--ls-w', vh + 'px');
    b.style.setProperty('--ls-h', vw + 'px');
    b.style.setProperty('--lvw', (D.w / 100) + 'px');
    b.style.setProperty('--lvh', (D.h / 100) + 'px');
    for (var i = 0; i < cbs.length; i++) cbs[i](D);
  }

  function watch(mq) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener('change', apply);
    else if (mq.addListener) mq.addListener(apply);
  }

  if (document.body) apply();

  M.Orient = {
    init: function (cb) {
      if (cb) cbs.push(cb);
      apply();
      W.addEventListener('resize', apply);
      W.addEventListener('orientationchange', apply);
      watch(mqPort); watch(mqTouch);
      if (W.visualViewport && W.visualViewport.addEventListener) {
        W.visualViewport.addEventListener('resize', apply);
      }
      return D;
    },
    onChange: function (cb) { cbs.push(cb); },
    state: function () { return D; },
    forced: function () { return D.forced; },
    touch: function () { return !!(mqTouch && mqTouch.matches); },
    w: function () { return D.w; },
    h: function () { return D.h; },

    // 屏幕上的一个点 → 旋转后布局里的坐标
    point: function (e) {
      return D.forced
        ? { x: e.clientY, y: D.h - e.clientX }
        : { x: e.clientX, y: e.clientY };
    },
    // 屏幕上的包围盒（getBoundingClientRect）→ 旋转后布局里的盒子
    rect: function (r) {
      if (!D.forced) return { left: r.left, top: r.top, width: r.width, height: r.height };
      return { left: r.top, top: D.h - r.right, width: r.height, height: r.width };
    }
  };
})(window);

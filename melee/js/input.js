/* 近战格斗 · 统一输入（触屏摇杆 + 技能键 / 键盘） */
(function (W) {
  'use strict';
  var M = W.MELEE;
  var R = 52, DEAD = .2;              // 摇杆半径（CSS px）与死区
  var stick = { active: false, id: null, ox: 0, oy: 0, mx: 0, my: 0 };
  var keys = {}, buf = { atk: 0, sp: 0 };
  var enabled = false, els = {};

  function setKnob(x, y) {
    els.knob.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function moveStick(px, py) {
    var dx = px - stick.ox, dy = py - stick.oy;
    var d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    setKnob(dx, dy);
    var nx = dx / R, ny = dy / R;
    if (Math.hypot(nx, ny) < DEAD) { stick.mx = stick.my = 0; }
    else { stick.mx = nx; stick.my = ny; }
  }
  function resetStick() {
    stick.active = false; stick.id = null;
    stick.mx = stick.my = 0;
    setKnob(0, 0);
  }

  /* 摇杆中心跟随首次触摸位置，方便拇指不在原位时直接按（入参为逻辑坐标） */
  function placeStick(x, y) {
    var w = M.Orient.w(), h = M.Orient.h();
    x = Math.max(R + 12, Math.min(w * .42, x));
    y = Math.max(h * .38, Math.min(h - R - 16, y));
    els.zone.style.left = (x - R) + 'px';
    els.zone.style.top = (y - R) + 'px';
    els.zone.style.bottom = 'auto';
    stick.ox = x; stick.oy = y;
  }

  function onDown(e) {
    if (!enabled) return;
    var t = e.target && e.target.nodeType === 1 ? e.target : null;
    if (t && (t === els.atk || els.atk.contains(t))) { press('atk'); e.preventDefault(); return; }
    if (t && (t === els.sp || els.sp.contains(t))) { press('sp'); e.preventDefault(); return; }
    if (t && t.closest && t.closest('#btnPause')) return;
    if (stick.active) return;
    var p = M.Orient.point(e);
    if (p.x > M.Orient.w() * .5) return;                 // 右半屏留给技能键
    stick.active = true; stick.id = e.pointerId;
    placeStick(p.x, p.y);
    moveStick(p.x, p.y);
    e.preventDefault();
  }
  function onMove(e) {
    if (!stick.active || e.pointerId !== stick.id) return;
    var p = M.Orient.point(e);
    moveStick(p.x, p.y);
    e.preventDefault();
  }
  function onUp(e) {
    if (e.pointerId === stick.id) resetStick();
  }

  function press(kind) {
    buf[kind] = .17;                                     // 输入缓冲，收招瞬间也能接下一段
    if (kind === 'atk') flash(els.atk); else flash(els.sp);
    M.Sound.resume();
  }
  function flash(el) {
    el.classList.add('hit');
    setTimeout(function () { el.classList.remove('hit'); }, 110);
  }

  var KEY = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    KeyJ: 'atk', KeyZ: 'atk', KeyK: 'sp', KeyX: 'sp'
  };

  M.Input = {
    init: function () {
      els.zone = document.getElementById('padZone');
      els.stick = document.getElementById('stick');
      els.knob = document.getElementById('knob');
      els.atk = document.getElementById('btnAtk');
      els.sp = document.getElementById('btnSp');
      W.addEventListener('pointerdown', onDown, { passive: false });
      W.addEventListener('pointermove', onMove, { passive: false });
      W.addEventListener('pointerup', onUp);
      W.addEventListener('pointercancel', onUp);
      W.addEventListener('keydown', function (e) {
        if (e.repeat) return;
        document.body.classList.add('kbd');
        var a = KEY[e.code];
        if (a === 'atk' || a === 'sp') { press(a); e.preventDefault(); }
        else if (a) { keys[a] = 1; e.preventDefault(); }
        if (e.code === 'KeyP' || e.code === 'Escape') M.Input.onPause && M.Input.onPause();
        if (e.code === 'Enter') M.Input.onEnter && M.Input.onEnter();
      });
      W.addEventListener('keyup', function (e) { var a = KEY[e.code]; if (a) keys[a] = 0; });
      W.addEventListener('contextmenu', function (e) { if (enabled) e.preventDefault(); });
    },

    /* 战斗态才接收输入；菜单里关掉，避免点按钮被摇杆吃掉 */
    enable: function (v) {
      enabled = v;
      if (!v) { resetStick(); keys = {}; buf.atk = buf.sp = 0; }
    },

    /* 返回本帧的合并输入；atk/sp 为缓冲中的请求 */
    read: function (dt) {
      var mx = stick.mx, my = stick.my;
      if (keys.left) mx = -1; if (keys.right) mx = 1;
      if (keys.up) my = -1; if (keys.down) my = 1;
      buf.atk = Math.max(0, buf.atk - dt);
      buf.sp = Math.max(0, buf.sp - dt);
      return { mx: mx, my: my, atk: buf.atk > 0, sp: buf.sp > 0 };
    },
    clear: function (k) { buf[k] = 0; },
    resetStick: resetStick
  };
})(window);

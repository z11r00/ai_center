/* 近战格斗 · 程序化特效（单个 Graphics 每帧重绘，不额外要素材） */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL;
  var ps = [], texts = [], pool = [], worldG = null, screenG = null, textLayer = null;
  var flash = 0, flashColor = 0xffffff, flashMax = 0;
  var VW = 0, VH = 0;   // 屏幕空间尺寸，供全屏闪光用

  function P(o) { o.age = 0; ps.push(o); return o; }

  M.FX = {
    init: function (worldLayer, screenLayer, w, h) {
      VW = w; VH = h;
      worldG = new PIXI.Graphics();
      textLayer = new PIXI.Container();
      worldLayer.addChild(worldG);
      worldLayer.addChild(textLayer);
      screenG = new PIXI.Graphics();
      screenLayer.addChild(screenG);
    },
    resize: function (w, h) { VW = w; VH = h; },

    /* 命中火花：dir 为受力方向 */
    spark: function (x, y, dir, power, color) {
      var n = 5 + Math.round(power * 7);
      for (var i = 0; i < n; i++) {
        var a = dir * 0 + U.rand(-.9, .9) + (dir > 0 ? 0 : Math.PI);
        var sp = U.rand(260, 700) * (.6 + power);
        P({ k: 'line', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - U.rand(40, 220),
          g: 1400, life: U.rand(.16, .34), w: U.rand(2, 4.5), len: U.rand(6, 18),
          color: color || 0xffe08a });
      }
      P({ k: 'ring', x: x, y: y, r0: 6, r1: 34 + power * 46, life: .18, color: color || 0xfff0b8, lw: 3 });
    },

    /* 刀光：facing 决定朝哪边挥 */
    slash: function (x, y, facing, scale, color) {
      P({ k: 'arc', x: x, y: y, facing: facing, r: 74 * (scale || 1), life: .17,
          a0: -.95, a1: .95, color: color || 0xfff2c0, lw: 12 * (scale || 1) });
    },

    /* 大招冲击波 */
    wave: function (x, y, facing, color) {
      P({ k: 'arc', x: x, y: y, facing: facing, r: 96, life: .28, a0: -1.4, a1: 1.4,
          color: color || 0x9ad8ff, lw: 15, grow: 170 });
      P({ k: 'ring', x: x, y: y, r0: 10, r1: 150, life: .3, color: color || 0x9ad8ff, lw: 5 });
      for (var i = 0; i < 16; i++) {
        var a = U.rand(-Math.PI, Math.PI), sp = U.rand(300, 900);
        P({ k: 'line', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 600,
          life: U.rand(.2, .45), w: U.rand(2, 5), len: U.rand(8, 26), color: color || 0xbfe6ff });
      }
    },

    /* 走路扬尘 */
    dust: function (x, y) {
      P({ k: 'dot', x: x + U.rand(-8, 8), y: y - U.rand(0, 6), vx: U.rand(-40, 40), vy: -U.rand(10, 60),
        g: 60, life: U.rand(.2, .4), r: U.rand(3, 7), color: 0xbfc6d0, a: .35 });
    },

    /* 飘字 */
    text: function (x, y, str, color, size) {
      var t = pool.pop();
      if (!t) {
        t = new PIXI.Text('', { fontFamily: 'system-ui,sans-serif', fontSize: 26, fontWeight: '800',
          fill: 0xffffff, stroke: 0x000000, strokeThickness: 5 });
        textLayer.addChild(t);
      }
      t.text = str;
      t.style.fontSize = size || 26;
      t.style.fill = color || 0xffe36b;
      t.x = x - t.width / 2; t.y = y;
      t.alpha = 1; t.scale.set(1);
      t.visible = true;
      t._life = .85; t._vy = -150;
      texts.push(t);
    },

    /* 全屏闪光（顿帧、大招、KO） */
    screenFlash: function (strength, color) {
      flash = flashMax = strength; flashColor = color || 0xffffff;
    },

    update: function (dt) {
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i];
        p.age += dt;
        if (p.age >= p.life) { ps.splice(i, 1); continue; }
        if (p.vx != null) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; }
        if (p.grow) p.r += p.grow * dt;
      }
      for (var j = texts.length - 1; j >= 0; j--) {
        var t = texts[j];
        t._life -= dt;
        t.y += t._vy * dt; t._vy += 260 * dt;
        t.alpha = Math.min(1, t._life * 2.4);
        if (t._life <= 0) { t.visible = false; pool.push(t); texts.splice(j, 1); }
      }
      if (flash > 0) flash = Math.max(0, flash - dt * (flashMax > .6 ? 2.6 : 4.5));
      draw();
    },

    clear: function () {
      ps.length = 0;
      texts.forEach(function (t) { t.visible = false; pool.push(t); });
      texts.length = 0;
      flash = 0;
      if (worldG) worldG.clear();
      if (screenG) screenG.clear();
    }
  };

  function draw() {
    if (!worldG) return;
    worldG.clear();
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], k = p.age / p.life, al = (1 - k) * (p.a || 1);
      if (p.k === 'line') {
        var d = p.len / Math.hypot(p.vx, p.vy || 1);
        worldG.lineStyle(p.w * (1 - k * .5), p.color, al);
        worldG.moveTo(p.x, p.y);
        worldG.lineTo(p.x - p.vx * d, p.y - p.vy * d);
      } else if (p.k === 'dot') {
        worldG.beginFill(p.color, al * .8);
        worldG.drawCircle(p.x, p.y, p.r * (1 - k * .5));
        worldG.endFill();
      } else if (p.k === 'ring') {
        worldG.lineStyle(p.lw * (1 - k), p.color, al);
        worldG.drawCircle(p.x, p.y, U.lerp(p.r0, p.r1, 1 - Math.pow(1 - k, 2)));
      } else if (p.k === 'arc') {
        var sgn = p.facing > 0 ? 1 : -1;
        worldG.lineStyle(p.lw * (1 - k * .8), p.color, al);
        worldG.arc(p.x, p.y, p.r, p.a0 * sgn, p.a1 * sgn, sgn < 0);
      }
    }
    worldG.alpha = 1;

    if (screenG) {
      screenG.clear();
      if (flash > 0) {
        screenG.beginFill(flashColor, Math.min(.9, flash));
        screenG.drawRect(0, 0, VW, VH);
        screenG.endFill();
      }
    }
  }
})(window);

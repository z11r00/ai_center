/* 近战格斗 · Spine 角色封装（pixi-spine 4.0.6 + Spine 3.8 运行时） */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL;
  var cache = {};

  /* 加载 spine 资源：Assets.load 对 .json 会走 pixi-spine 的解析器，
   * 返回 {spineData, spineAtlas}。缓存里存的始终是 Promise，可安全重复调用。 */
  M.loadSpineData = function (char) {
    if (!cache[char.id]) {
      cache[char.id] = PIXI.Assets.load(char.spine).then(function (res) {
        var data = res && res.spineData ? res.spineData : res;
        if (!data || !data.version) throw new Error('spine 数据无效: ' + char.spine);
        return data;
      }, function (err) {
        delete cache[char.id];
        throw err;
      });
    }
    return cache[char.id];
  };

  /* 量出当前姿态的可见包围盒（只算普通区域附件，跳过地面贴花等干扰槽） */
  function measure(spine, ignore) {
    var sk = spine.skeleton, v = [];
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (var i = 0; i < sk.slots.length; i++) {
      var slot = sk.slots[i], att = slot.getAttachment();
      if (!att || !att.worldVerticesLength) continue;
      if (ignore && ignore.test(slot.data.name) || ignore && ignore.test(att.name)) continue;
      var n = att.worldVerticesLength;
      if (v.length < n) v.length = n;
      att.computeWorldVertices(slot, 0, n, v, 0, 2);
      for (var k = 0; k < n; k += 2) {
        if (v[k] < x0) x0 = v[k];
        if (v[k] > x1) x1 = v[k];
        if (v[k + 1] < y0) y0 = v[k + 1];
        if (v[k + 1] > y1) y1 = v[k + 1];
      }
    }
    if (x0 === Infinity) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function Actor(char, data) {
    this.char = char;
    this.spine = new PIXI.spine.Spine(data);
    this.spine.autoUpdate = false;          // 由战斗循环驱动，方便顿帧/慢动作
    this.spine.stateData.defaultMix = .05;
    this.timeScale = 1;
    this.face = char.faceDefault || 1;
    this.anim = null;
    this.flashT = 0;
    this.bounds = null;

    this.node = new PIXI.Container();       // 世界坐标（脚底）
    this.flip = new PIXI.Container();       // 朝向翻转层
    this.node.addChild(this.flip);
    this.flip.addChild(this.spine);

    this.play('idle', true);
    this.spine.update(.05);
    this.fit(char.height || 230);
  }

  /* 依据包围盒把脚底对齐到 node 原点，并按目标身高缩放。
   * 实测：computeWorldVertices 的输出在 pixi 空间不翻转，b.y+b.h 即画面底边（脚底）。 */
  Actor.prototype.fit = function (targetH) {
    var b = measure(this.spine, this.char.boundsIgnore && new RegExp(this.char.boundsIgnore));
    if (!b) return;
    this.bounds = b;
    var s = targetH / b.h;
    var fix = this.char.anchorFix || { dx: 0, dy: 0 };
    this.baseScale = s;
    this.spine.scale.set(s);
    this.spine.x = -(b.x + b.w / 2) * s + fix.dx;
    this.spine.y = -(b.y + b.h) * s + fix.dy;
    this.applyFace();
  };

  /* face=1 表示朝右；faceDefault=-1 说明资源本身朝左，需要整体镜像 */
  Actor.prototype.applyFace = function () {
    this.flip.scale.x = (this.char.faceDefault == null ? 1 : this.char.faceDefault) * this.face;
  };

  Actor.prototype.setFace = function (f) {
    f = f >= 0 ? 1 : -1;
    if (this.face !== f) { this.face = f; this.applyFace(); }
  };

  Actor.prototype.play = function (name, loop) {
    var key = this.char.anims[name] || name;
    if (!key) return;
    this.anim = name;
    this.animT = 0;
    this.spine.state.setAnimation(0, key, !!loop);
  };

  /* 在当前动作播完后接下一个（用于收招回 idle） */
  Actor.prototype.then = function (name, loop) {
    var key = this.char.anims[name] || name;
    if (!key) return;
    this.spine.state.addAnimation(0, key, !!loop, -.08);
    this.pending = name;
  };

  /* 按目标时长反推播放倍速（spine 原动作往往偏长） */
  Actor.prototype.rate = function (targetDur) {
    var d = this.spine.state.tracks[0] && this.spine.state.tracks[0].animation
      ? this.spine.state.tracks[0].animation.duration : 0;
    this.timeScale = d && targetDur ? d / targetDur : 1;
  };

  Actor.prototype.update = function (dt) {
    this.animT = (this.animT || 0) + dt;
    this.spine.update(dt * this.timeScale);
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.spine.tint = 0xffffff;
    }
  };

  Actor.prototype.flash = function (color, dur) {
    this.spine.tint = color;
    this.flashT = dur;
  };

  Actor.prototype.dead = function () {
    this.spine.tint = 0x50565e;
    this.timeScale = 1;
  };

  Actor.prototype.destroy = function () {
    this.node.destroy({ children: true });
  };

  M.Actor = Actor;
})(window);

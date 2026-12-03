/* 近战格斗 · Spine 角色封装（pixi-spine 4.0.6 + Spine 3.8 运行时） */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL;
  var cache = {};

  /* 加载 spine 资源：Assets.load 对 .json 会走 pixi-spine 的解析器，
   * 返回 {spineData, spineAtlas}。缓存里存的始终是 Promise，可安全重复调用。 */
  function loadSpineByUrl(url) {
    if (!cache[url]) {
      cache[url] = PIXI.Assets.load(url).then(function (res) {
        var data = res && res.spineData ? res.spineData : res;
        if (!data || !data.version) throw new Error('spine 数据无效: ' + url);
        return data;
      }, function (err) {
        delete cache[url];
        throw err;
      });
    }
    return cache[url];
  }

  M.loadSpineData = function (char) { return loadSpineByUrl(char.spine); };

  /* 主体 + 可选特效骨架（char.effect），一次取齐 */
  M.loadCharData = function (char) {
    return Promise.all([loadSpineByUrl(char.spine), char.effect ? loadSpineByUrl(char.effect) : null])
      .then(function (r) { return { data: r[0], effect: r[1] }; });
  };

  /* 取一个附件的世界顶点（成对 xy），返回顶点数；包围盒/剪切等多边形不算 */
  function verts(att, slot, v) {
    if (!att || att.width === undefined) return 0;
    if (att.worldVerticesLength) {                       // 网格
      var n = att.worldVerticesLength;
      if (v.length < n) v.length = n;
      att.computeWorldVertices(slot, 0, n, v, 0, 2);
      return n;
    }
    if (att.computeWorldVertices) {                      // 区域附件：四角 8 个浮点
      if (v.length < 8) v.length = 8;
      att.computeWorldVertices(slot, v, 0, 2);
      return 8;
    }
    return 0;
  }

  /* 量出当前姿态的可见包围盒（只算普通附件，跳过地面贴花等干扰槽） */
  function measure(spine, ignore) {
    var sk = spine.skeleton, v = [];
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (var i = 0; i < sk.slots.length; i++) {
      var slot = sk.slots[i], att = slot.getAttachment();
      if (!att) continue;
      if (ignore && (ignore.test(slot.data.name) || ignore.test(att.name))) continue;
      var n = verts(att, slot, v);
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

  function Actor(char, data, fxData) {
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

    /* 特效骨架：与主体同坐标系叠加，setup 姿态无附件，所以待机时是干净的 */
    this.fx = null;
    if (fxData) {
      this.fx = new PIXI.spine.Spine(fxData);
      this.fx.autoUpdate = false;
      this.fx.stateData.defaultMix = .05;
      this.flip.addChild(this.fx);
    }

    this.play('idle', true);
    /* 有的资源 setup 姿态没挂腿脚，单帧测量会量出半截身子，故采样待机循环取并集 */
    this.stance = stanceBox(this);
    this.play('idle', true);
    this.fit(char.height || 230);
  }

  function merge(u, b) {
    if (!b) return u;
    if (!u) return b;
    var x0 = Math.min(u.x, b.x), y0 = Math.min(u.y, b.y);
    var x1 = Math.max(u.x + u.w, b.x + b.w), y1 = Math.max(u.y + u.h, b.y + b.h);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function stanceBox(actor) {
    var ig = actor.char.boundsIgnore && new RegExp(actor.char.boundsIgnore);
    var u = null;
    for (var i = 0; i < 30; i++) {
      actor.spine.update(.04);
      if (actor.fx) actor.fx.update(.04);
      u = merge(u, measure(actor.spine, ig));
      if (actor.fx) u = merge(u, measure(actor.fx, ig));
    }
    return u;
  }

  /* 依据 stance 包围盒把脚底对齐到 node 原点，并按目标身高缩放。
   * 实测：computeWorldVertices 的输出在 pixi 空间不翻转，b.y+b.h 即画面底边（脚底）。 */
  Actor.prototype.fit = function (targetH) {
    var b = this.stance;
    if (!b) return;
    this.bounds = b;
    var s = targetH / b.h;
    var fix = this.char.anchorFix || { dx: 0, dy: 0 };
    this.baseScale = s;
    this.spine.scale.set(s);
    this.spine.x = -(b.x + b.w / 2) * s + fix.dx;
    this.spine.y = -(b.y + b.h) * s + fix.dy;
    if (this.fx) { this.fx.scale.set(s); this.fx.x = this.spine.x; this.fx.y = this.spine.y; }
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

  /* 角色没配或资源里没有该动画时静默跳过，由战斗层的程序化表现兜底。
   * 不同 pixi-spine 版本查表接口不一样：3.8 运行时的动画表在 skeletonData 上 */
  function hasAnim(spine, key) {
    var sd = spine && spine.stateData;
    if (!sd || !key) return false;
    if (sd.skeletonData && sd.skeletonData.findAnimation) return !!sd.skeletonData.findAnimation(key);
    if (sd.findAnimation) return !!sd.findAnimation(key);
    return !!(sd.animations && sd.animations[key]);
  }

  function animKey(actor, name) {
    var key = actor.char.anims && actor.char.anims[name];
    return hasAnim(actor.spine, key) ? key : null;
  }

  Actor.prototype.play = function (name, loop) {
    var key = animKey(this, name);
    if (!key) return false;
    this.anim = name;
    this.animT = 0;
    this.spine.state.setAnimation(0, key, !!loop);
    if (this.fx && hasAnim(this.fx, key)) this.fx.state.setAnimation(0, key, !!loop);
    return true;
  };

  /* 在当前动作播完后接下一个（用于收招回 idle） */
  Actor.prototype.then = function (name, loop) {
    var key = animKey(this, name);
    if (!key) return false;
    this.spine.state.addAnimation(0, key, !!loop, -.08);
    if (this.fx && hasAnim(this.fx, key)) this.fx.state.addAnimation(0, key, !!loop, -.08);
    this.pending = name;
    return true;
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
    if (this.fx) this.fx.update(dt * this.timeScale);
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.tint(0xffffff);
    }
  };

  Actor.prototype.tint = function (c) {
    this.spine.tint = c;
    if (this.fx) this.fx.tint = c;
  };

  Actor.prototype.flash = function (color, dur) {
    this.tint(color);
    this.flashT = dur;
  };

  Actor.prototype.dead = function () {
    this.tint(0x50565e);
    this.timeScale = 1;
  };

  /* 当前姿态下主体+特效的可见包围盒，单位＝角色节点空间（虚拟 px，0 = 脚底中心）。
   * computeWorldVertices 不含 spine 自身的 scale/position，这里补上，方便直接标定 hits.range。 */
  function toNode(sp, b) {
    return { x: b.x * sp.scale.x + sp.x, y: b.y * sp.scale.y + sp.y, w: b.w * sp.scale.x, h: b.h * sp.scale.y };
  }

  Actor.prototype.visualBox = function () {
    var ig = this.char.boundsIgnore && new RegExp(this.char.boundsIgnore);
    var b1 = measure(this.spine, ig), b2 = this.fx ? measure(this.fx, ig) : null;
    if (!b1) return b2 ? toNode(this.fx, b2) : null;
    if (!b2) return toNode(this.spine, b1);
    b1 = toNode(this.spine, b1); b2 = toNode(this.fx, b2);
    var x0 = Math.min(b1.x, b2.x), y0 = Math.min(b1.y, b2.y);
    var x1 = Math.max(b1.x + b1.w, b2.x + b2.w), y1 = Math.max(b1.y + b1.h, b2.y + b2.h);
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };

  Actor.prototype.destroy = function () {
    this.node.destroy({ children: true });
  };

  M.Actor = Actor;
})(window);

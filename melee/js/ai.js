/* 近战格斗 · 对手 AI（输出与玩家同构的输入对象，战斗层一视同仁） */
(function (W) {
  'use strict';
  var M = W.MELEE, U = M.UTIL;

  function AI(diff) {
    this.d = M.DIFFS[diff] || M.DIFFS[1];
    var n = M.CFG.SPELL_MAX, sp = [];
    while (n--) sp.push(false);
    this.want = { mx: 0, my: 0, atk: false, sp: sp };
    this.tReact = 0;      // 反应延迟
    this.tDecide = 0;     // 决策间隔
    this.tHold = 0;       // 当前意图保持时间
    this.tRest = 0;       // 发呆（失误）时间
    this.mode = 'wait';
  }

  AI.prototype.clear = function (k, i) {
    if (k === 'sp') { if (i == null) this.want.sp = this.want.sp.map(function () { return false; }); else this.want.sp[i] = false; }
    else this.want[k] = false;
  };

  AI.prototype.read = function () { return this.want; };

  AI.prototype.think = function (dt, me, foe) {
    var d = this.d, w = this.want;
    if (me.state === 'hurt' || me.state === 'ko' || foe.state === 'ko') { w.mx = w.my = 0; return; }

    this.tReact -= dt;
    this.tDecide -= dt;
    this.tHold -= dt;
    this.tRest -= dt;

    var dx = foe.x - me.x, dz = foe.z - me.z;
    var adx = Math.abs(dx);
    var atkTable = me.char.atk || M.MOVES.atk;
    var range = atkTable[0].hits[0].range * .82;
    var aligned = Math.abs(dz) <= M.CFG.DEPTH_HIT;

    /* 反应窗口内不做新决策，模拟人类延迟 */
    if (this.tReact > 0) return;
    if (this.tRest > 0) { w.mx = w.my = 0; return; }
    if (this.tDecide > 0 && this.tHold > 0) { return; }

    this.tDecide = U.rand(.06, .16);

    /* 对手起手时按难度决定是否拉开纵深 */
    if (foe.state === 'atk' || foe.state === 'sp') {
      if (adx < range * 1.5 && Math.random() < d.aggro * .9) {
        this.mode = 'evade';
        this.tHold = U.rand(.24, .5);
        w.my = foe.z > me.z ? -1 : 1;
        w.mx = dx > 0 ? -.6 : .6;
        w.atk = false;
        return;
      }
    }

    var r = Math.random();
    if (r > d.aggro) {
      /* 拉开距离重整 */
      this.mode = 'spacing';
      this.tHold = U.rand(.3, .8);
      w.mx = dx > 0 ? -.7 : .7;
      w.my = r < .5 ? (me.z > M.CFG.DEPTH * .5 ? -1 : 1) : 0;
    } else if (r < .06) {
      this.tRest = U.rand(.2, .7) * (1 - d.aggro + .2);   // 失误：走神
      w.mx = w.my = 0;
    } else {
      this.mode = 'attack';
      /* 逼近并对齐纵深 */
      if (adx > range * .92) {
        w.mx = dx > 0 ? 1 : -1;
        w.my = Math.abs(dz) > 6 ? (dz > 0 ? 1 : -1) : 0;
      } else {
        w.mx = 0;
        w.my = aligned ? 0 : (dz > 0 ? 1 : -1);
        if (aligned) {
          this.tHold = U.rand(.12, .3);
          w.sp = w.sp.map(function () { return false; });
          /* 怒气够、打得到的招里挑最狠的一段 */
          var best = -1;
          for (var i = 0; i < me.char.spells.length; i++) {
            var s = me.char.spells[i];
            if (me.energy < s.cost) continue;
            if (adx > s.hits[s.hits.length - 1].range * .8) continue;
            best = i;
          }
          if (best >= 0 && Math.random() < d.spUse) {
            w.sp[best] = true;
          } else if (Math.random() < .92) {
            w.atk = true;
            /* 连段倾向：难度高更爱追打 */
            if (Math.random() < d.combo) this.tReact = U.rand(.02, .08);
          }
        }
      }
    }
  };

  M.AI = AI;
})(window);

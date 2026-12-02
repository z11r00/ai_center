/* 对局状态机：摸/打/碰/杠/胡/抢杠/一炮多响/流局查大叫/金币结算 */
(function (G) {
  'use strict';
  var MJ = G.MJ;
  var FAN_CAP = 8;

  function Game(opts) {
    this.opts = opts || {};
    this.base = this.opts.base || 1;
    this.diff = this.opts.diff == null ? 1 : this.opts.diff;
    this.startScores = this.opts.startScores || [1000, 1000, 1000, 1000];
    this.on = this.opts.on || function () { };
    this.names = this.opts.names || ['你', '下家', '对家', '上家'];
    this.reset(this.opts.dealer || 0);
  }

  Game.prototype.emit = function (t, d) { this.on(t, d || {}); };

  Game.prototype.reset = function (dealer) {
    this.dealer = dealer;
    this.players = [];
    for (var i = 0; i < 4; i++) {
      this.players.push({
        seat: i, name: this.names[i], isAI: i !== 0,
        hand: [], melds: [], river: [],
        score: this.startScores[i] || 0
      });
    }
    this.wall = MJ.buildWall();
    this.turn = dealer;
    this.openSeat = dealer;
    this.state = 'pre-deal';
    this.drawn = -1;
    this.lastDiscard = null;
    this.gangShang = false;
    this.lastDraw = false;
    this.opened = false;
    this.tianHuTurn = false;
    this.openingDiscard = false;
    this.humanOptions = null;
    this.over = false;
    this.turnCount = 0;
  };

  Game.prototype.viewFor = function (seat) {
    var p = this.players;
    return {
      seat: seat,
      hand: p[seat].hand.slice(),
      melds: p[seat].melds.slice(),
      rivers: [p[0].river.slice(), p[1].river.slice(), p[2].river.slice(), p[3].river.slice()],
      meldsAll: [p[0].melds.slice(), p[1].melds.slice(), p[2].melds.slice(), p[3].melds.slice()],
      scores: [p[0].score, p[1].score, p[2].score, p[3].score],
      wallLeft: this.wall.length,
      diff: this.diffFor(seat)
    };
  };

  Game.prototype.handCounts = function (seat) { return MJ.counts(this.players[seat].hand); };

  Game.prototype.diffFor = function (seat) {
    if (this.opts.diffPerSeat) return this.opts.diffPerSeat[seat];
    return this.diff;
  };

  Game.prototype.setTurn = function (seat) {
    this.turn = seat;
    this.emit('turn', { seat: seat });
  };

  /* ---------------- 主循环 ---------------- */
  Game.prototype.pump = function () {
    if (this.over) return false;
    var s = this.state;
    if (s === 'pre-deal') return this.doPreDeal();
    if (s === 'pre-open') return this.doPreOpen();
    if (s === 'deal') return this.doDeal();
    if (s === 'turn-start') return this.doTurnStart();
    if (s === 'ai-discard') return this.doAIDiscard();
    if (s === 'claim') return this.doClaimStep();
    if (s === 'after-gang') return this.doAfterGang();
    return false; // 等待人类输入
  };

  Game.prototype.doPreDeal = function () {
    if (!this.opts.dealerRoll) { this.state = 'pre-open'; return true; }
    var rolls;
    for (;;) {
      rolls = MJ.rollDice(4);
      var hi = Math.max.apply(null, rolls);
      if (rolls.filter(function (v) { return v === hi; }).length === 1) break;
    }
    this.dealer = rolls.indexOf(hi);
    this.setTurn(this.dealer);
    this.emit('dice', { type: 'dealer', rolls: rolls, dealer: this.dealer, dealerName: this.names[this.dealer] });
    this.state = 'pre-open';
    return true;
  };

  Game.prototype.doPreOpen = function () {
    var vals = MJ.rollDice(2);
    var sum = vals[0] + vals[1];
    var seat = MJ.openSeat(this.dealer, sum);
    var stacks = sum;
    while (stacks > MJ.STACKS_PER_SIDE) { stacks -= MJ.STACKS_PER_SIDE; seat = (seat + 1) % 4; }
    var per = 28;
    var startIdx = seat * per + (per - stacks * 2);
    this.wall = this.wall.slice(startIdx).concat(this.wall.slice(0, startIdx));
    this.openSeat = seat;
    this.dice = vals;
    this.emit('dice', {
      type: 'open', values: vals, sum: sum, openSeat: seat,
      openName: this.names[seat], stacks: stacks, dealer: this.dealer
    });
    this.state = 'deal';
    return true;
  };

  Game.prototype.doDeal = function () {
    var order = [], i;
    for (i = 0; i < 4; i++) order.push((this.openSeat + i) % 4);
    for (var round = 0; round < 6; round++) {
      for (i = 0; i < 4; i++) {
        var s = order[i];
        this.players[s].hand.push(this.wall.shift(), this.wall.shift());
      }
    }
    // 庄家跳牌 2 张（第 2 张即庄家第一巡的摸牌），其余各补 1 张
    this.players[this.dealer].hand.push(this.wall.shift());
    this.drawn = this.wall.shift();
    this.players[this.dealer].hand.push(this.drawn);
    this.opened = true;
    for (i = 0; i < 4; i++) if (i !== this.dealer) this.players[i].hand.push(this.wall.shift());
    for (i = 0; i < 4; i++) this.sortHand(i);
    this.emit('deal', { dealer: this.dealer, wall: this.wall.length, openSeat: this.openSeat });
    this.setTurn(this.dealer);
    this.state = 'turn-start';
    return true;
  };

  Game.prototype.sortHand = function (seat) { this.players[seat].hand.sort(function (a, b) { return a - b; }); };

  Game.prototype.doTurnStart = function () {
    var seat = this.turn;
    var opening = this.opened;
    this.opened = false;
    if (!opening) {
      if (!this.wall.length) return this.liuJu();
      var k = this.wall.shift();
      this.drawn = k;
      this.players[seat].hand.push(k);
      this.lastDraw = this.wall.length === 0;
      this.turnCount++;
      this.emit('draw', { seat: seat, kind: k, wall: this.wall.length, last: this.lastDraw });
      this.sortHand(seat);
    } else {
      this.lastDraw = false;
      this.turnCount++;
      this.emit('draw', { seat: seat, kind: this.drawn, wall: this.wall.length, last: false, tianHu: true });
    }
    this.gangShang = false;

    if (this.players[seat].isAI) {
      var act = MJ.AI.selfAction(this.viewFor(seat));
      if (act.hu) return this.winRound([seat], { selfDraw: true, tianHu: opening, gangShang: this.gangShang, haiDi: this.lastDraw }, seat);
      if (act.gang >= 0) return this.doSelfGang(seat, act.gang);
      this.state = 'ai-discard';
      return true;
    }
    // 人类：给出可胡/可杠选项
    this.tianHuTurn = opening;
    var opts = this.selfOptions(seat);
    this.humanOptions = opts;
    this.state = 'human-act';
    this.emit('prompt', { kind: 'self', options: opts });
    return true;
  };

  Game.prototype.selfOptions = function (seat) {
    var c = this.handCounts(seat), melds = this.players[seat].melds;
    var opts = { hu: MJ.winInfo(c, melds, { selfDraw: true }).win, gangs: [] };
    var i, k;
    for (k = 0; k < 27; k++) if (c[k] === 4) opts.gangs.push({ type: 'an', kind: k });
    for (i = 0; i < melds.length; i++) if (melds[i].type === 'peng' && c[melds[i].kind] >= 1) opts.gangs.push({ type: 'bugang', kind: melds[i].kind });
    return opts;
  };

  Game.prototype.doAIDiscard = function () {
    var seat = this.turn;
    var k = MJ.AI.discard(this.viewFor(seat));
    return this.doDiscard(seat, k);
  };

  Game.prototype.doDiscard = function (seat, k) {
    var h = this.players[seat].hand;
    var idx = h.indexOf(k);
    if (idx < 0) return false;
    h.splice(idx, 1);
    this.drawn = -1;
    this.openingDiscard = this.turnCount === 1;
    this.tianHuTurn = false;
    this.players[seat].river.push(k);
    this.lastDiscard = { kind: k, from: seat };
    this.emit('discard', { seat: seat, kind: k });
    this.claimQueue = [];
    this.claimIdx = 0;
    this.claimResults = [];
    this.state = 'claim';
    return this.doClaimStep();
  };

  /* 依次询问其他三家 */
  Game.prototype.doClaimStep = function () {
    var from = this.lastDiscard.from, k = this.lastDiscard.kind;
    while (this.claimIdx < 3) {
      var seat = (from + 1 + this.claimIdx) % 4;
      this.claimIdx++;
      var opts = this.claimOptions(seat, k);
      if (!opts.hu && !opts.peng && !opts.gang) { this.claimResults.push({ seat: seat, act: null }); continue; }
      if (this.players[seat].isAI) {
        var act = MJ.AI.claim(this.viewFor(seat), k, from);
        this.claimResults.push({ seat: seat, act: act });
        continue;
      }
      this.humanOptions = opts;
      this.pendingClaimSeat = seat;
      this.state = 'human-claim';
      this.emit('prompt', { kind: 'claim', seat: seat, tile: k, from: from, options: opts });
      return true;
    }
    return this.resolveClaims();
  };

  Game.prototype.claimOptions = function (seat, k) {
    if (k === MJ.ZHONG) return { hu: false, peng: false, gang: false };
    var c = this.handCounts(seat), melds = this.players[seat].melds;
    c[k]++;
    var hu = MJ.winInfo(c, melds, { selfDraw: false }).win;
    c[k]--;
    return { hu: hu, peng: c[k] >= 2, gang: c[k] >= 3 };
  };

  Game.prototype.resolveClaims = function () {
    var res = this.claimResults, i;
    var winners = [];
    for (i = 0; i < res.length; i++) if (res[i].act === 'hu') winners.push(res[i].seat);
    if (winners.length) {
      var opening = this.openingDiscard;
      return this.winRound(winners, {
        selfDraw: false, haiDi: this.lastDraw,
        diHu: opening && winners.every(function (w) { return !this.players[w].melds.length; }, this)
      }, this.lastDiscard.from, this.lastDiscard.kind);
    }
    for (i = 0; i < res.length; i++) {
      if (res[i].act === 'gang') { this.emit('claim', { seat: res[i].seat, type: 'gang', kind: this.lastDiscard.kind }); return this.doMingGang(res[i].seat, this.lastDiscard.kind); }
    }
    for (i = 0; i < res.length; i++) {
      if (res[i].act === 'peng') { this.emit('claim', { seat: res[i].seat, type: 'peng', kind: this.lastDiscard.kind }); return this.doPeng(res[i].seat, this.lastDiscard.kind); }
    }
    if (!this.wall.length) return this.liuJu();
    this.setTurn((this.lastDiscard.from + 1) % 4);
    this.state = 'turn-start';
    return true;
  };

  Game.prototype.doPeng = function (seat, k) {
    var h = this.players[seat].hand, n = 0;
    for (var i = h.length - 1; i >= 0 && n < 2; i--) if (h[i] === k) { h.splice(i, 1); n++; }
    this.players[seat].melds.push({ type: 'peng', kind: k });
    // 收回牌河顶
    var from = this.lastDiscard.from;
    this.players[from].river.pop();
    this.setTurn(seat);
    this.drawn = -1;
    this.emit('meld', { seat: seat, melds: this.players[seat].melds.slice() });
    if (this.players[seat].isAI) { this.state = 'ai-discard'; return true; }
    this.humanOptions = { hu: false, gangs: [] };
    this.state = 'human-act';
    this.emit('prompt', { kind: 'self', options: this.humanOptions, afterPeng: true });
    return true;
  };

  Game.prototype.doMingGang = function (seat, k) {
    var h = this.players[seat].hand;
    for (var i = h.length - 1; i >= 0; i--) if (h[i] === k) h.splice(i, 1);
    this.players[seat].melds.push({ type: 'ming', kind: k });
    var from = this.lastDiscard.from;
    this.players[from].river.pop();
    this.pay(from, seat, 2 * this.base, 'gang');
    this.setTurn(seat);
    this.emit('meld', { seat: seat, melds: this.players[seat].melds.slice() });
    this.gangShang = true;
    this.state = 'after-gang';
    return true;
  };

  Game.prototype.doSelfGang = function (seat, k) {
    var p = this.players[seat], c = this.handCounts(seat);
    if (c[k] === 4) {
      for (var i = p.hand.length - 1; i >= 0; i--) if (p.hand[i] === k) p.hand.splice(i, 1);
      p.melds.push({ type: 'an', kind: k });
      for (var q = 0; q < 4; q++) if (q !== seat) this.pay(q, seat, 2 * this.base, 'gang');
      this.emit('meld', { seat: seat, melds: p.melds.slice() });
      this.gangShang = true;
      this.state = 'after-gang';
      return true;
    }
    // 补杠：先问抢杠
    for (var m = 0; m < p.melds.length; m++) if (p.melds[m].type === 'peng' && p.melds[m].kind === k) p.melds[m].type = 'bugang';
    var qiang = [];
    for (var o = 1; o < 4; o++) {
      var s2 = (seat + o) % 4;
      var cc = this.handCounts(s2); cc[k]++;
      if (MJ.winInfo(cc, this.players[s2].melds, { selfDraw: false }).win) qiang.push(s2);
    }
    if (qiang.length) {
      // 抢杠：杠不成立，牌归胡牌者
      for (var m2 = 0; m2 < p.melds.length; m2++) if (p.melds[m2].type === 'bugang' && p.melds[m2].kind === k) p.melds[m2].type = 'peng';
      var idx = p.hand.indexOf(k);
      if (idx >= 0) p.hand.splice(idx, 1);
      this.emit('meld', { seat: seat, melds: p.melds.slice() });
      return this.winRound(qiang, { selfDraw: false, qiangGang: true }, seat, k);
    }
    var idx2 = p.hand.indexOf(k);
    if (idx2 >= 0) p.hand.splice(idx2, 1);
    for (var q2 = 0; q2 < 4; q2++) if (q2 !== seat) this.pay(q2, seat, this.base, 'gang');
    this.emit('meld', { seat: seat, melds: p.melds.slice() });
    this.gangShang = true;
    this.state = 'after-gang';
    return true;
  };

  Game.prototype.doAfterGang = function () {
    if (!this.wall.length) return this.liuJu();
    var seat = this.turn;
    var k = this.wall.pop();
    this.players[seat].hand.push(k);
    this.lastDraw = this.wall.length === 0;
    this.emit('draw', { seat: seat, kind: k, wall: this.wall.length, last: this.lastDraw, gang: true });
    this.sortHand(seat);
    if (this.players[seat].isAI) {
      var act = MJ.AI.selfAction(this.viewFor(seat));
      if (act.hu) return this.winRound([seat], { selfDraw: true, gangShang: true, haiDi: this.lastDraw }, seat);
      if (act.gang >= 0) return this.doSelfGang(seat, act.gang);
      this.state = 'ai-discard';
      return true;
    }
    this.humanOptions = this.selfOptions(seat);
    this.state = 'human-act';
    this.emit('prompt', { kind: 'self', options: this.humanOptions });
    return true;
  };

  /* ---------------- 人类输入 ---------------- */
  Game.prototype.humanDiscard = function (k) {
    if (this.state !== 'human-act') return false;
    if (k === MJ.ZHONG) return false;
    if (this.players[0].hand.indexOf(k) < 0) return false;
    this.humanOptions = null;
    this.emit('prompt', { kind: 'clear' });
    return this.doDiscard(0, k);
  };
  Game.prototype.humanSelfPass = function () {
    if (this.state !== 'human-act') return false;
    this.humanOptions = null;
    this.emit('prompt', { kind: 'clear' });
    return true;
  };
  Game.prototype.humanSelfHu = function () {
    if (this.state !== 'human-act' || !this.humanOptions.hu) return false;
    return this.winRound([0], {
      selfDraw: true, tianHu: !!this.tianHuTurn,
      gangShang: this.gangShang, haiDi: this.lastDraw
    }, 0);
  };
  Game.prototype.humanSelfGang = function (k) {
    if (this.state !== 'human-act') return false;
    var ok = this.humanOptions.gangs.some(function (g) { return g.kind === k; });
    if (!ok) return false;
    this.humanOptions = null;
    this.emit('prompt', { kind: 'clear' });
    return this.doSelfGang(0, k);
  };
  Game.prototype.humanClaim = function (act) {
    if (this.state !== 'human-claim') return false;
    var seat = this.pendingClaimSeat, o = this.humanOptions;
    if (act !== 'pass' && !o[act === 'gang' ? 'gang' : act]) return false;
    this.claimResults.push({ seat: seat, act: act === 'pass' ? null : act });
    if (act !== 'pass') this.emit('claim', { seat: seat, type: act, kind: this.lastDiscard.kind });
    this.humanOptions = null;
    this.emit('prompt', { kind: 'clear' });
    this.state = 'claim';
    return this.doClaimStep();
  };

  /* ---------------- 结算 ---------------- */
  Game.prototype.pay = function (a, b, n, why) {
    this.players[a].score -= n;
    this.players[b].score += n;
    this.emit('pay', { from: a, to: b, n: n, why: why });
  };

  Game.prototype.winRound = function (winners, ctx, fromSeat, tile) {
    var i, w, info;
    if (tile != null && tile >= 0) {
      for (i = 0; i < winners.length; i++) {
        this.players[winners[i]].hand.push(tile);
        this.sortHand(winners[i]);
      }
    }
    var details = [];
    var deltas = [0, 0, 0, 0];
    for (i = 0; i < winners.length; i++) {
      w = winners[i];
      info = MJ.winInfo(this.handCounts(w), this.players[w].melds, ctx);
      var fan = Math.min(info.total, FAN_CAP);
      var mult = Math.pow(2, fan);
      var gain = 0;
      if (ctx.selfDraw) {
        for (var p = 0; p < 4; p++) if (p !== w) { deltas[p] -= this.base * mult; gain += this.base * mult; }
      } else {
        deltas[fromSeat] -= this.base * mult;
        gain = this.base * mult;
      }
      deltas[w] += gain;
      details.push({ seat: w, fans: info.fans, fan: info.total, mult: mult, gain: gain });
    }
    for (i = 0; i < 4; i++) this.players[i].score += deltas[i];
    this.over = true;
    this.state = 'end';
    var nextDealer = winners.indexOf(this.dealer) >= 0 ? this.dealer : (this.dealer + 1) % 4;
    this.emit('round-end', {
      type: 'win', winners: winners, from: fromSeat, ctx: ctx,
      details: details, deltas: deltas,
      scores: this.players.map(function (p) { return p.score; }),
      nextDealer: nextDealer
    });
    this.nextDealer = nextDealer;
    return true;
  };

  Game.prototype.liuJu = function () {
    var i, k;
    var ting = [], fans = [];
    for (i = 0; i < 4; i++) {
      var c = this.handCounts(i);
      var ws = MJ.waits(c, this.players[i].melds);
      ting.push(ws.length > 0);
      fans.push(ws.length ? MJ.tingMaxFan(c, this.players[i].melds) : 0);
    }
    var deltas = [0, 0, 0, 0];
    for (i = 0; i < 4; i++) {
      if (ting[i]) continue;
      for (k = 0; k < 4; k++) {
        if (k === i || !ting[k]) continue;
        var n = this.base * Math.pow(2, Math.min(fans[k], FAN_CAP));
        deltas[i] -= n; deltas[k] += n;
      }
    }
    for (i = 0; i < 4; i++) this.players[i].score += deltas[i];
    this.over = true;
    this.state = 'end';
    this.nextDealer = this.dealer; // 流局连庄
    this.emit('round-end', {
      type: 'liuju', ting: ting, fans: fans, deltas: deltas,
      scores: this.players.map(function (p) { return p.score; }),
      nextDealer: this.nextDealer
    });
    return true;
  };

  Game.prototype.nextRound = function () {
    var scores = this.players.map(function (p) { return p.score; });
    this.startScores = scores;
    this.reset(this.nextDealer == null ? this.dealer : this.nextDealer);
  };

  MJ.Game = Game;
})(typeof window !== 'undefined' ? window : global);

/* 三档 AI：0 简易 / 1 中等 / 2 困难
   view = { seat, hand:[], melds:[], rivers:[[],[],[],[]], meldsAll:[[],[],[],[]],
            scores:[], wallLeft, diff } */
(function (G) {
  'use strict';
  var MJ = G.MJ;
  var AI = MJ.AI = {};

  function countsOf(hand) { return MJ.counts(hand); }

  function visibleCount(view, k) {
    var n = 0, i, j;
    for (i = 0; i < 4; i++) {
      var r = view.rivers[i];
      for (j = 0; j < r.length; j++) if (r[j] === k) n++;
      var m = view.meldsAll[i];
      for (j = 0; j < m.length; j++) {
        if (m[j].kind === k) n += (m[j].type === 'peng' ? 3 : 4);
      }
    }
    return n;
  }
  function remaining(view, k) { return 4 - visibleCount(view, k); }

  function threat(view, p) {
    if (p === view.seat) return 0;
    var t = 0.2 + 0.3 * view.meldsAll[p].length;
    var rl = view.rivers[p].length;
    if (rl >= 10) t += 0.25;
    if (rl >= 13) t += 0.15;
    return t > 1 ? 1 : t;
  }
  function maxThreat(view) {
    var m = 0;
    for (var p = 0; p < 4; p++) { var t = threat(view, p); if (t > m) m = t; }
    return m;
  }
  /* 安全度 0..3：越高越安全 */
  function safeScore(view, k) {
    var s = 0, p, r, i;
    var vis = visibleCount(view, k);
    if (vis >= 3) s += 1.2;
    for (p = 0; p < 4; p++) {
      if (p === view.seat) continue;
      r = view.rivers[p];
      var gen = false, sujiL = false, sujiR = false;
      for (i = 0; i < r.length; i++) {
        if (r[i] === k) gen = true;
        if (MJ.suitOf(r[i]) === MJ.suitOf(k) && k < 27) {
          var d = MJ.numOf(k) - MJ.numOf(r[i]);
          if (d === 3 || d === -3) { if (d === 3) sujiL = true; else sujiR = true; }
        }
      }
      var w = threat(view, p);
      if (gen) s += w * 1.0;
      else if (sujiL && sujiR) s += w * 0.5;
      else if (sujiL || sujiR) s += w * 0.25;
    }
    return s;
  }

  function waitsWeighted(view, counts13, melds) {
    var ws = MJ.waits(counts13, melds), n = 0;
    for (var i = 0; i < ws.length; i++) n += remaining(view, ws[i]);
    return n;
  }
  /* 非听牌时的进张估算：能降低向听的牌种剩余数 */
  function ukeire(view, counts13, melds) {
    var s0 = MJ.shanten(counts13, melds.length);
    if (s0 <= 0) return waitsWeighted(view, counts13, melds) + 100;
    var n = 0;
    for (var k = 0; k < 28; k++) {
      if (counts13[k] >= 4) continue;
      counts13[k]++;
      if (MJ.shanten(counts13, melds.length) < s0) n += remaining(view, k);
      counts13[k]--;
    }
    return n;
  }

  function domSuitInfo(view) {
    var sc = [0, 0, 0], total = 0, i;
    for (i = 0; i < view.hand.length; i++) {
      var k = view.hand[i];
      if (k === 27) continue;
      sc[MJ.suitOf(k)]++; total++;
    }
    var best = 0;
    if (sc[1] > sc[best]) best = 1;
    if (sc[2] > sc[best]) best = 2;
    return { suit: best, frac: total ? sc[best] / total : 0 };
  }
  function pairCount(hand) {
    var c = countsOf(hand), n = 0;
    for (var i = 0; i < 28; i++) if (c[i] >= 2) n++;
    return n;
  }

  function candidates(view) {
    var seen = {}, out = [];
    for (var i = 0; i < view.hand.length; i++) {
      var k = view.hand[i];
      if (k === MJ.ZHONG || seen[k]) continue;
      seen[k] = 1; out.push(k);
    }
    return out;
  }

  function easyUsefulness(view, k) {
    var c = countsOf(view.hand), u = (c[k] - 1) * 3;
    if (k < 27) {
      var s = MJ.suitOf(k), n = MJ.numOf(k);
      for (var d = -2; d <= 2; d++) {
        if (!d) continue;
        var nn = n + d;
        if (nn >= 1 && nn <= 9) u += c[s * 9 + nn - 1] * (3 - Math.abs(d));
      }
    }
    return u;
  }

  /* ---------- 出牌 ---------- */
  AI.discard = function (view) {
    var cands = candidates(view);
    if (!cands.length) return MJ.ZHONG;
    var diff = view.diff, i, k;

    if (diff === 0) {
      if (Math.random() < 0.35) return cands[Math.floor(Math.random() * cands.length)];
      var bestU = 1e9, pool = [];
      for (i = 0; i < cands.length; i++) {
        var u = easyUsefulness(view, cands[i]);
        if (u < bestU) { bestU = u; pool = [cands[i]]; }
        else if (u === bestU) pool.push(cands[i]);
      }
      if (Math.random() < 0.2) return cands[Math.floor(Math.random() * cands.length)];
      return pool[Math.floor(Math.random() * pool.length)];
    }

    var hand = view.hand, melds = view.melds;
    var base = MJ.shanten(countsOf(hand), melds.length);
    var minS = 99, evals = [];
    for (i = 0; i < cands.length; i++) {
      k = cands[i];
      var c = countsOf(hand); c[k]--;
      var s = MJ.shanten(c, melds.length);
      evals.push({ k: k, s: s, c: c });
      if (s < minS) minS = s;
    }
    var keep = [];
    for (i = 0; i < evals.length; i++) if (evals[i].s === minS) keep.push(evals[i]);

    if (diff === 2 && maxThreat(view) > 0.55) {
      // 防守模式：允许牺牲 1 向听换绝对安全牌
      for (i = 0; i < evals.length; i++) {
        if (evals[i].s === minS + 1 && safeScore(view, evals[i].k) >= 1.6) keep.push(evals[i]);
      }
    }

    var dom = domSuitInfo(view);
    var pairs = pairCount(hand);
    var mt = maxThreat(view);
    var safetyK = diff === 2 ? (mt > 0.55 ? 8 : 1.5) : 1.0;
    var best = null, bestScore = -1e9;
    for (i = 0; i < keep.length; i++) {
      var e = keep[i];
      var uk;
      if (diff === 2) uk = ukeire(view, e.c.slice(), melds);
      else if (e.s === 0) uk = waitsWeighted(view, e.c.slice(), melds) + 100;
      else uk = easyUsefulness(view, e.k);
      var sc = uk;
      if (e.s > minS) sc *= 0.4;                       // 防守牌降权进张
      if (dom.frac >= 0.65 && MJ.suitOf(e.k) !== dom.suit && e.k !== 27) sc += 3;   // 清一色方向
      if (pairs >= 3 && countsOf(hand)[e.k] >= 2) sc -= 2;                          // 七对/碰碰方向留对
      sc += safeScore(view, e.k) * safetyK;
      if (sc > bestScore) { bestScore = sc; best = e.k; }
    }
    return best;
  };

  /* ---------- 响应别人出牌 ---------- */
  AI.claim = function (view, tile, from) {
    if (tile === MJ.ZHONG) return null;
    var hand = view.hand, melds = view.melds, diff = view.diff;
    var c = countsOf(hand);

    c[tile]++;
    var hu = MJ.winInfo(c, melds, { selfDraw: false }).win;
    c[tile]--;
    if (hu) return 'hu';

    if (c[tile] >= 3) {
      if (diff === 0) { if (Math.random() < 0.5) return 'gang'; }
      else {
        var cg = c.slice(); cg[tile] -= 3;
        if (MJ.shanten(cg, melds.length + 1) <= MJ.shanten(c, melds.length)) return 'gang';
      }
    }
    if (c[tile] >= 2) {
      if (diff === 0) { if (Math.random() < 0.5) return 'peng'; }
      else {
        var cp = c.slice(); cp[tile] -= 2;
        var before = MJ.shanten(c, melds.length);
        var after = MJ.shanten(cp, melds.length + 1);
        if (after < before) return 'peng';
        if (diff === 2 && after === before && pairCount(hand) >= 4) return 'peng';
      }
    }
    return null;
  };

  /* ---------- 自己回合的主动动作 ---------- */
  AI.selfAction = function (view) {
    var hand = view.hand, melds = view.melds, diff = view.diff;
    var c = countsOf(hand);
    var res = { hu: false, gang: -1 };

    if (MJ.winInfo(c, melds, { selfDraw: true }).win) { res.hu = true; return res; }

    var base = MJ.shanten(c, melds.length);
    var i, k;
    for (k = 0; k < 27; k++) {
      if (c[k] === 4) {
        if (diff === 0) { if (Math.random() < 0.5) { res.gang = k; return res; } continue; }
        var ca = c.slice(); ca[k] -= 4;
        if (MJ.shanten(ca, melds.length + 1) <= base) { res.gang = k; return res; }
      }
    }
    if (diff !== 0 && maxThreat(view) <= 0.55) {
      for (i = 0; i < melds.length; i++) {
        if (melds[i].type === 'peng' && c[melds[i].kind] >= 1) {
          var cb = c.slice(); cb[melds[i].kind]--;
          if (MJ.shanten(cb, melds.length) <= base) { res.gang = melds[i].kind; return res; }
        }
      }
    }
    return res;
  };
})(typeof window !== 'undefined' ? window : global);

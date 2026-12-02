/* 红中麻将规则引擎：牌型定义 / 胡牌判定(含癞子) / 番数 / 向听 / 听牌 */
(function (G) {
  'use strict';
  var MJ = G.MJ || (G.MJ = {});

  var ZHONG = 27;
  MJ.ZHONG = ZHONG;
  MJ.KINDS = 28;

  MJ.suitOf = function (k) { return k < 9 ? 0 : (k < 18 ? 1 : (k < 27 ? 2 : 3)); };
  MJ.numOf = function (k) { return k < 27 ? (k % 9) + 1 : 0; };
  var NUM_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var SUIT_CN = ['万', '筒', '条'];
  MJ.nameOf = function (k) { return k === ZHONG ? '红中' : NUM_CN[k % 9] + SUIT_CN[MJ.suitOf(k)]; };

  MJ.STACKS_PER_SIDE = 14;   // 112 张 / 4 家 = 每边 28 张 = 14 墩

  MJ.rollDie = function (rng) { return 1 + Math.floor((rng || Math.random)() * 6); };
  MJ.rollDice = function (n, rng) {
    var a = [];
    for (var i = 0; i < (n || 2); i++) a.push(MJ.rollDie(rng));
    return a;
  };
  /* 开门家：庄家算 1，逆时针依次数 */
  MJ.openSeat = function (dealer, sum) { return (dealer + sum - 1) % 4; };

  MJ.buildWall = function (rng) {
    rng = rng || Math.random;
    var wall = [];
    for (var k = 0; k < 27; k++) for (var n = 0; n < 4; n++) wall.push(k);
    for (var z = 0; z < 4; z++) wall.push(ZHONG);
    for (var i = wall.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = wall[i]; wall[i] = wall[j]; wall[j] = t;
    }
    return wall;
  };

  MJ.counts = function (tiles) {
    var c = [];
    for (var i = 0; i < 28; i++) c[i] = 0;
    for (var t = 0; t < tiles.length; t++) c[tiles[t]]++;
    return c;
  };

  function seqStart(i) { return i < 27 && (i % 9) <= 6; }

  /* ---------- 胡牌判定（红中为癞子） ----------
     counts: 28 长度计数（含红中）；meldsSet: 已完成副露组数
     手牌张数必须为 14-3*meldsSet */
  MJ.canWin = function (counts, meldsSet) {
    meldsSet = meldsSet || 0;
    var wilds = counts[ZHONG];
    var need = 4 - meldsSet;
    var c = counts.slice(0, 27);
    var memo = {};
    function dfs(i, w, sets, pair) {
      while (i < 27 && c[i] === 0) i++;
      if (i >= 27) {
        if (w >= 3 && sets < need) return dfs(i, w - 3, sets + 1, pair);
        if (!pair && w >= 2) return dfs(i, w - 2, sets, true);
        return sets === need && pair && w === 0;
      }
      var kk = i + '|' + w + '|' + sets + '|' + (pair ? 1 : 0) + '|' + c.join('');
      if (memo[kk] !== undefined) return memo[kk];
      var r = false, save;
      if (!r && w >= 3 && sets < need) r = dfs(i, w - 3, sets + 1, pair);              // 癞子刻
      if (!r && !pair && w >= 2) r = dfs(i, w - 2, sets, true);                        // 癞子将
      if (!r && c[i] >= 3 && sets < need) {                                            // 真刻
        c[i] -= 3; r = dfs(i, w, sets + 1, pair); c[i] += 3;
      }
      if (!r && c[i] <= 2 && (3 - c[i]) <= w && sets < need) {                         // 癞子补刻
        save = c[i]; c[i] = 0; r = dfs(i, w - (3 - save), sets + 1, pair); c[i] = save;
      }
      if (!r && seqStart(i) && c[i + 1] > 0 && c[i + 2] > 0 && sets < need) {          // 真顺
        c[i]--; c[i + 1]--; c[i + 2]--; r = dfs(i, w, sets + 1, pair); c[i]++; c[i + 1]++; c[i + 2]++;
      }
      if (!r && seqStart(i) && w >= 1 && sets < need &&
          ((c[i + 1] > 0) !== (c[i + 2] > 0))) {                                      // 癞子补顺(缺1)
        var has1 = c[i + 1] > 0;
        c[i]--; if (has1) c[i + 1]--; else c[i + 2]--;
        r = dfs(i, w - 1, sets + 1, pair);
        c[i]++; if (has1) c[i + 1]++; else c[i + 2]++;
      }
      if (!r && seqStart(i) && w >= 2 && sets < need && c[i + 1] === 0 && c[i + 2] === 0) { // 癞子补顺(缺2)
        c[i]--; r = dfs(i, w - 2, sets + 1, pair); c[i]++;
      }
      if (!r && !pair && c[i] >= 2) {                                                  // 真将
        c[i] -= 2; r = dfs(i, w, sets, true); c[i] += 2;
      }
      if (!r && !pair && c[i] === 1 && w >= 1) {                                       // 癞子补将
        c[i] = 0; r = dfs(i, w - 1, sets, true); c[i] = 1;
      }
      memo[kk] = r;
      return r;
    }
    return dfs(0, wilds, 0, false);
  };

  /* 碰碰胡判定：仅刻子+将 */
  MJ.canWinTriplets = function (counts, meldsSet) {
    meldsSet = meldsSet || 0;
    var wilds = counts[ZHONG];
    var need = 4 - meldsSet;
    var c = counts.slice(0, 27);
    function dfs(i, w, sets, pair) {
      while (i < 27 && c[i] === 0) i++;
      if (i >= 27) {
        if (w >= 3 && sets < need) return dfs(i, w - 3, sets + 1, pair);
        if (!pair && w >= 2) return dfs(i, w - 2, sets, true);
        return sets === need && pair && w === 0;
      }
      var r = false, save;
      if (w >= 3 && sets < need) r = dfs(i, w - 3, sets + 1, pair);
      if (!r && !pair && w >= 2) r = dfs(i, w - 2, sets, true);
      if (!r && c[i] >= 3 && sets < need) { c[i] -= 3; r = dfs(i, w, sets + 1, pair); c[i] += 3; }
      if (!r && c[i] <= 2 && (3 - c[i]) <= w && sets < need) {
        save = c[i]; c[i] = 0; r = dfs(i, w - (3 - save), sets + 1, pair); c[i] = save;
      }
      if (!r && !pair && c[i] >= 2) { c[i] -= 2; r = dfs(i, w, sets, true); c[i] += 2; }
      if (!r && !pair && c[i] === 1 && w >= 1) { c[i] = 0; r = dfs(i, w - 1, sets, true); c[i] = 1; }
      return r;
    }
    return dfs(0, wilds, 0, false);
  };

  /* 七对（无副露、14 张） */
  MJ.isSevenPairs = function (counts, meldsSet) {
    if (meldsSet) return false;
    var total = 0, wilds = counts[ZHONG], singles = 0;
    for (var i = 0; i < 28; i++) { total += counts[i]; if (counts[i] % 2 === 1) singles++; }
    if (total !== 14) return false;
    return singles <= wilds;
  };

  MJ.luxuryPairs = function (counts) {
    var n = 0;
    for (var i = 0; i < 27; i++) if (counts[i] === 4) n++;
    return n;
  };

  /* ---------- 番数 ----------
     hand:  concealed counts（含红中）
     melds: [{type:'peng'|'ming'|'an'|'bugang', kind:k}]
     ctx:   {selfDraw, gangShang, qiangGang, haiDi, tianHu, diHu} */
  MJ.winInfo = function (hand, melds, ctx) {
    ctx = ctx || {};
    melds = melds || [];
    var meldsSet = melds.length;
    var seven = MJ.isSevenPairs(hand, meldsSet);
    var std = MJ.canWin(hand, meldsSet);
    if (!seven && !std) return { win: false, fans: [], total: 0 };

    var fans = [], i;
    var add = function (n, f) { fans.push({ n: n, f: f }); };

    if (ctx.tianHu) add('天胡', 8);
    else if (ctx.diHu) add('地胡', 8);

    if (seven) {
      add('七对', 3);
      var lux = MJ.luxuryPairs(hand);
      if (lux > 0) add('豪华七对', lux);
    } else {
      add('平胡', 1);
      if (MJ.canWinTriplets(hand, meldsSet)) add('碰碰胡', 2);
    }

    var suits = {}, jiang = true;
    for (i = 0; i < 27; i++) if (hand[i] > 0) suits[MJ.suitOf(i)] = 1;
    for (i = 0; i < melds.length; i++) if (melds[i].kind !== ZHONG) suits[MJ.suitOf(melds[i].kind)] = 1;
    if (Object.keys(suits).length === 1) add('清一色', 3);
    for (i = 0; i < 27; i++) if (hand[i] > 0 && [2, 5, 8].indexOf(MJ.numOf(i)) < 0) jiang = false;
    for (i = 0; i < melds.length; i++) if ([2, 5, 8].indexOf(MJ.numOf(melds[i].kind)) < 0) jiang = false;
    if (jiang && !seven) add('将将胡', 3);

    var openMelds = 0;
    for (i = 0; i < melds.length; i++) if (melds[i].type !== 'an') openMelds++;
    if (openMelds === 0) add('门清', 1);
    if (meldsSet === 4 && !ctx.selfDraw) add('全求人', 2);

    if (ctx.selfDraw) add('自摸', 1);
    if (ctx.gangShang) add('杠上开花', 2);
    if (ctx.qiangGang) add('抢杠胡', 1);
    if (ctx.haiDi) add(ctx.selfDraw ? '海底捞月' : '海底炮', 1);

    var total = 0;
    for (i = 0; i < fans.length; i++) total += fans[i].f;
    return { win: true, fans: fans, total: total };
  };

  /* ---------- 向听数 ----------
     counts 含红中；meldsSet 副露组数。-1 = 已胡 */
  MJ.shanten = function (counts, meldsSet) {
    meldsSet = meldsSet || 0;
    var wilds = counts[ZHONG];
    var c = counts.slice(0, 27);
    var best = 99;
    var CAP = 5;
    function finish(sets, parts, pair, w) {
      while (w > 0 && meldsSet + sets + parts + pair < CAP) {
        if (!pair && w >= 2) { pair = 1; w -= 2; }
        else { parts++; w--; }
      }
      var room = 4 - meldsSet - sets;
      if (room < 0) room = 0;
      var p = parts > room ? room : parts;
      var sh = 8 - 2 * (meldsSet + sets) - p - pair;
      if (sh < best) best = sh;
    }
    function dfs(i, w, sets, parts, pair) {
      while (i < 27 && c[i] === 0) i++;
      if (i >= 27) { finish(sets, parts, pair, w); return; }
      if (meldsSet + sets + parts + pair >= CAP && w === 0) { finish(sets, parts, pair, w); return; }
      if (w >= 3) dfs(i, w - 3, sets + 1, parts, pair);                    // 癞子刻
      if (!pair && w >= 2) dfs(i, w - 2, sets, parts, true);               // 癞子将
      if (c[i] >= 3) { c[i] -= 3; dfs(i, w, sets + 1, parts, pair); c[i] += 3; }
      if (c[i] === 2 && w >= 1) { c[i] -= 2; dfs(i, w - 1, sets + 1, parts, pair); c[i] += 2; }
      if (seqStart(i) && c[i + 1] > 0 && c[i + 2] > 0) {
        c[i]--; c[i + 1]--; c[i + 2]--; dfs(i, w, sets + 1, parts, pair); c[i]++; c[i + 1]++; c[i + 2]++;
      }
      if (seqStart(i) && w >= 1 && ((c[i + 1] > 0) !== (c[i + 2] > 0))) {
        var has1 = c[i + 1] > 0;
        c[i]--; if (has1) c[i + 1]--; else c[i + 2]--;
        dfs(i, w - 1, sets + 1, parts, pair);
        c[i]++; if (has1) c[i + 1]++; else c[i + 2]++;
      }
      if (!pair && c[i] >= 2) { c[i] -= 2; dfs(i, w, sets, parts, true); c[i] += 2; }
      if (!pair && c[i] === 1 && w >= 1) { c[i]--; dfs(i, w - 1, sets, parts, true); c[i]++; }
      if (seqStart(i) && c[i + 1] > 0) { c[i]--; c[i + 1]--; dfs(i, w, sets, parts + 1, pair); c[i]++; c[i + 1]++; }
      if (i < 27 && (i % 9) <= 7 && c[i + 2] > 0) { c[i]--; c[i + 2]--; dfs(i, w, sets, parts + 1, pair); c[i]++; c[i + 2]++; }
      if (w >= 1) { c[i]--; dfs(i, w - 1, sets, parts + 1, pair); c[i]++; }   // 单张+癞子搭
      c[i]--; dfs(i, w, sets, parts, pair); c[i]++;                            // 孤张
    }
    dfs(0, wilds, 0, 0, 0);
    return best;
  };

  /* 听牌：返回可胡的牌种列表（melds 为副露数组） */
  MJ.waits = function (counts, melds) {
    melds = melds || [];
    var out = [];
    for (var k = 0; k < 28; k++) {
      if (counts[k] >= 4) continue;
      counts[k]++;
      if (MJ.winInfo(counts, melds, { selfDraw: true }).win) out.push(k);
      counts[k]--;
    }
    return out;
  };

  /* 听牌时的最大番（查大叫用），点炮视角 */
  MJ.tingMaxFan = function (counts, melds) {
    melds = melds || [];
    var best = 0;
    for (var k = 0; k < 28; k++) {
      if (counts[k] >= 4) continue;
      counts[k]++;
      var info = MJ.winInfo(counts, melds, { selfDraw: false });
      counts[k]--;
      if (info.win && info.total > best) best = info.total;
    }
    return best;
  };
})(typeof window !== 'undefined' ? window : global);

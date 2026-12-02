/* 无头对局测试：node tools/test_game.js [diff] [games] */
require('../js/rules.js');
require('../js/ai.js');
require('../js/game.js');
var MJ = global.MJ;

var diff = parseInt(process.argv[2] || '2', 10);
var games = parseInt(process.argv[3] || '40', 10);

function runOne(allAI) {
  var g = new MJ.Game({ diff: diff, base: 1, on: function () { } });
  if (allAI) for (var i = 0; i < 4; i++) g.players[i].isAI = true;
  var guard = 0;
  while (!g.over && guard++ < 20000) {
    if (!g.pump()) {
      // 模拟人类：自动出第一张非中 / 一律过
      if (g.state === 'human-act') {
        if (g.humanOptions && g.humanOptions.hu) g.humanSelfHu();
        else {
          var h = g.players[0].hand, k = -1;
          for (var j = 0; j < h.length; j++) if (h[j] !== MJ.ZHONG) { k = h[j]; break; }
          g.humanDiscard(k);
        }
      } else if (g.state === 'human-claim') g.humanClaim('pass');
      else throw new Error('stuck in state ' + g.state);
    }
  }
  if (!g.over) throw new Error('game did not terminate, state=' + g.state);
  var sum = g.players.reduce(function (a, p) { return a + p.score; }, 0);
  if (sum !== 4000) throw new Error('score not conserved: ' + sum);
  return g;
}

var stats = { win: 0, liuju: 0, turns: 0, maxFan: 0, seats: [0, 0, 0, 0] };
var t0 = Date.now();
for (var n = 0; n < games; n++) {
  var g = runOne(true);
  stats.turns += g.turnCount;
  // 从最后一局事件无法回溯，这里重跑收集：改为在 on 里统计
}
console.log('diff=' + diff + ' games=' + games + ' ok, ' + (Date.now() - t0) + 'ms, avg turns=' + (stats.turns / games).toFixed(1));

// 统计胡牌/流局分布
var agg = { win: 0, liuju: 0, seats: [0, 0, 0, 0], fans: [] };
for (n = 0; n < games; n++) {
  var gg = new MJ.Game({
    diff: diff, base: 1, on: function (t, d) {
      if (t === 'round-end') {
        if (d.type === 'liuju') agg.liuju++;
        else { agg.win++; d.winners.forEach(function (w) { agg.seats[w]++; }); d.details.forEach(function (x) { agg.fans.push(x.fan); }); }
      }
    }
  });
  for (var i2 = 0; i2 < 4; i2++) gg.players[i2].isAI = true;
  var guard2 = 0;
  while (!gg.over && guard2++ < 20000) gg.pump();
}
console.log('win=' + agg.win + ' liuju=' + agg.liuju + ' seatWins=' + agg.seats.join('/') +
  ' avgFan=' + (agg.fans.length ? (agg.fans.reduce(function (a, b) { return a + b; }, 0) / agg.fans.length).toFixed(2) : 0));

// 人类路径冒烟
runOne(false);
console.log('human-path smoke ok');

// 开局掷骰 + 真实发牌校验
(function () {
  var bad = [];
  for (var n = 0; n < 200; n++) {
    var ev = [];
    var g = new MJ.Game({ diff: diff, base: 1, dealer: 0, dealerRoll: true, on: function (t, d) { ev.push([t, d]); } });
    var guard = 0;
    while (g.state !== 'turn-start' && guard++ < 50) g.pump();
    var dice = ev.filter(function (e) { return e[0] === 'dice'; });
    if (dice.length !== 2 || dice[0][1].type !== 'dealer' || dice[1][1].type !== 'open') { bad.push('dice order ' + dice.length); break; }
    var rolls = dice[0][1].rolls, hi = Math.max.apply(null, rolls);
    if (rolls.filter(function (v) { return v === hi; }).length !== 1) bad.push('tie not rerolled');
    if (g.dealer !== rolls.indexOf(hi)) bad.push('dealer mismatch');
    var od = dice[1][1];
    if (od.sum !== od.values[0] + od.values[1]) bad.push('sum mismatch');
    if (od.stacks !== od.sum || od.openSeat !== MJ.openSeat(g.dealer, od.sum)) bad.push('open mismatch');
    var lens = g.players.map(function (p) { return p.hand.length; });
    if (g.wall.length !== 59) bad.push('wall ' + g.wall.length);
    var all = g.wall.concat.apply(g.wall, g.players.map(function (p) { return p.hand; }));
    if (all.length !== 112 || MJ.counts(all).reduce(function (a, v) { return a + v; }, 0) !== 112) bad.push('tiles lost');
    var exp = [13, 13, 13, 13]; exp[g.dealer] = 14;
    if (JSON.stringify(lens) !== JSON.stringify(exp)) bad.push('hands ' + lens.join(','));
    if (g.turn !== g.dealer) bad.push('turn not dealer');
    g.pump(); // 庄家第一巡：跳牌即摸牌，不应再摸一张
    var lens2 = g.players.map(function (p) { return p.hand.length; });
    var inPlay = g.wall.length + lens2.reduce(function (a, b) { return a + b; }, 0);
    var inRiver = g.players.reduce(function (a, p) { return a + p.river.length; }, 0);
    var inMelds = g.players.reduce(function (a, p) {
      return a + p.melds.reduce(function (x, m) { return x + (m.type === 'peng' ? 3 : 4); }, 0);
    }, 0);
    if (lens2[g.dealer] > 14) bad.push('dealer drew again: ' + lens2[g.dealer]);
    if (inPlay + inRiver + inMelds !== 112) bad.push('tiles ' + (inPlay + inRiver + inMelds));
    if (g.turnCount !== 1) bad.push('turnCount ' + g.turnCount);
    if (bad.length) break;
  }
  console.log(bad.length ? 'DICE FAIL: ' + bad.join('; ') : 'dice+deal ok (200 games)');
})();

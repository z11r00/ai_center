/* 三档 AI 强度对照：node tools/test_strength.js [gamesPerDiff] */
require('../js/rules.js');
require('../js/ai.js');
require('../js/game.js');
var MJ = global.MJ;
var N = parseInt(process.argv[2] || '90', 10);

function run(d) {
  var wins = 0, delta = 0, fans = 0, hu = 0, deals = 0;
  for (var n = 0; n < N; n++) {
    var g = new MJ.Game({
      base: 1, diffPerSeat: [d, 1, 1, 1], dealer: n % 4,
      on: function (t, e) {
        if (t === 'round-end' && e.type === 'win') {
          if (e.winners.indexOf(0) >= 0) wins++;
          e.details.forEach(function (x) { if (x.seat === 0) { fans += x.fan; hu++; } });
        }
      }
    });
    for (var i = 0; i < 4; i++) g.players[i].isAI = true;
    var guard = 0;
    while (!g.over && guard++ < 20000) g.pump();
    delta += g.players[0].score - 1000;
    deals++;
  }
  return { wins: wins, avgDelta: (delta / deals).toFixed(1), winRate: (wins / deals * 100).toFixed(1) + '%', avgFan: hu ? (fans / hu).toFixed(2) : '-' };
}

['简易', '中等', '困难'].forEach(function (label, d) {
  var t0 = Date.now();
  var r = run(d);
  console.log(label + '(0号位) vs 中等x3 → 胡牌率 ' + r.winRate + ' | 场均净金币 ' + r.avgDelta + ' | 平均番 ' + r.avgFan + '  (' + (Date.now() - t0) + 'ms)');
});

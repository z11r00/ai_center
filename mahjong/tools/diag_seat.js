/* 座位胜率诊断：node tools/diag_seat.js [diff] [games] */
require('../js/rules.js');
require('../js/ai.js');
require('../js/game.js');
var MJ = global.MJ;
var diff = parseInt(process.argv[2] || '1', 10);
var games = parseInt(process.argv[3] || '200', 10);

var wins = [0, 0, 0, 0], dealerWins = 0, dealerGames = 0, liuju = 0, other = 0;
for (var n = 0; n < games; n++) {
  var dealer = n % 4;
  var g = new MJ.Game({ diff: diff, base: 1, dealer: dealer, dealerRoll: true, on: function (t, d) {
    if (t !== 'round-end') return;
    if (d.type === 'liuju') { liuju++; return; }
    if (d.winners.indexOf(dealer) >= 0) dealerWins++;
    d.winners.forEach(function (w) { wins[w]++; });
  } });
  for (var i = 0; i < 4; i++) g.players[i].isAI = true;
  var guard = 0, stalled = false;
  while (!g.over) { if (!g.pump()) { stalled = true; break; } if (++guard > 20000) { stalled = true; break; } }
  if (stalled) { other++; console.log('STALLED at state=' + g.state + ' turn=' + g.turn + ' round=' + n); }
  dealerGames++;
}
console.log('diff=' + diff + ' games=' + games);
console.log('seatWins=' + wins.join('/') + ' (total ' + wins.reduce(function (a, b) { return a + b; }, 0) + ')');
console.log('dealerWins=' + dealerWins + '/' + dealerGames + ' liuju=' + liuju + ' stalled=' + other);

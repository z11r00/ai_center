/* 诊断：打印一局胡牌时的手牌/副露/番，人工核对判定是否过宽 */
require('../js/rules.js');
require('../js/ai.js');
require('../js/game.js');
var MJ = global.MJ;

function show(counts, melds) {
  var out = [];
  for (var k = 0; k < 28; k++) for (var i = 0; i < counts[k]; i++) out.push(MJ.nameOf(k));
  return out.join(' ') + '  | 副露: ' + melds.map(function (m) { return m.type + MJ.nameOf(m.kind); }).join(',');
}

for (var n = 0; n < 3; n++) {
  var captured = null;
  var g = new MJ.Game({
    diff: 2, base: 1, on: function (t, d) {
      if (t === 'round-end' && d.type === 'win' && !captured) captured = d;
    }
  });
  for (var i = 0; i < 4; i++) g.players[i].isAI = true;
  var guard = 0;
  while (!g.over && guard++ < 20000) g.pump();
  if (!captured) { console.log('game', n, 'liuju'); continue; }
  console.log('--- game', n, 'turns=', g.turnCount, 'winners=', captured.winners, 'ctx=', JSON.stringify(captured.ctx));
  captured.winners.forEach(function (w) {
    console.log(' seat', w, show(MJ.counts(g.players[w].hand), g.players[w].melds));
    console.log('   fans:', captured.details.filter(function (x) { return x.seat === w; })[0].fans.map(function (f) { return f.n + f.f; }).join(' '));
  });
}

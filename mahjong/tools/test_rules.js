/* 规则引擎单元测试：node tools/test_rules.js */
require('../js/rules.js');
var MJ = global.MJ;
var pass = 0, fail = 0;
function eq(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; }
  else { fail++; console.log('FAIL', name, 'got', JSON.stringify(got), 'want', JSON.stringify(want)); }
}
function C(list) { return MJ.counts(list); }
function W(list, melds) { return MJ.canWin(C(list), (melds || []).length); }

// 1 标准胡 4顺+将
eq('win-4seq', W([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12]), true);
// 2 刻子+顺+将
eq('win-mix', W([0, 0, 0, 1, 2, 3, 4, 5, 6, 9, 9, 9, 12, 12]), true);
// 3 不胡
eq('nowin', W([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), false);
// 4 癞子补顺
eq('win-wild-seq', W([0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 27, 9, 9]), true);
// 5 癞子补将/补刻
eq('win-wild-pair', W([0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 27]), true); // 9+中 成将
eq('win-wild-trip', W([0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 27, 27]), true); // 78+中顺, 9+中将
// 6 七对
eq('seven', MJ.isSevenPairs(C([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 27, 27]), 0), true);
eq('seven-wild', MJ.isSevenPairs(C([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 27, 27]), 0), true);
eq('seven-no', MJ.isSevenPairs(C([0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6]), 0), false);
// 7 碰碰胡
eq('pph', MJ.canWinTriplets(C([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4]), 0), true);
eq('pph-no', MJ.canWinTriplets(C([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12]), 0), false);
// 8 向听
eq('shanten-win', MJ.shanten(C([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12]), 0), -1);
eq('shanten-tenpai', MJ.shanten(C([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 0), 0);
// 9 听牌
var t = C([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
eq('waits', MJ.waits(t, []).slice().sort(function (a, b) { return a - b; }), [9, 12, 27]);
// 9b 一向听：3 面子 + 2 搭子无将
eq('shanten-1', MJ.shanten(C([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13]), 0), 1);
// 10 番数：清一色碰碰胡自摸
var info = MJ.winInfo(C([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4]), [], { selfDraw: true });
eq('fan-qys-pph', info.win, true);
var names = info.fans.map(function (f) { return f.n; }).sort();
eq('fan-names', names, ['门清', '自摸', '碰碰胡', '平胡', '清一色'].sort());
// 11 将将胡
var jj = MJ.winInfo(C([1, 1, 1, 4, 4, 4, 7, 7, 7, 10, 10, 10, 13, 13]), [], {});
eq('jiangjiang', jj.fans.some(function (f) { return f.n === '将将胡'; }), true);
// 12 副露后胡牌 (3 组副露 + 5 张手牌)
eq('win-melds', MJ.canWin(C([5, 6, 7, 8, 8]), 3), true);
// 13 查大叫番
var tf = MJ.tingMaxFan(C([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), []);
eq('tingfan>0', tf > 0, true);

// 14 开局掷骰
var ds = [];
for (var i = 0; i < 400; i++) ds.push(MJ.rollDie());
eq('die-range', ds.every(function (v) { return v >= 1 && v <= 6; }), true);
eq('dice-len', MJ.rollDice(4).length, 4);
eq('open-2', MJ.openSeat(0, 2), 1);      // 庄家数起第 2 家 = 下家
eq('open-5', MJ.openSeat(0, 5), 0);      // 数满一圈回庄家自己
eq('open-7', MJ.openSeat(2, 7), 0);      // 庄=对家，数第 7 家回到 你
eq('stacks-side', MJ.STACKS_PER_SIDE * 4 * 2, 112);

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

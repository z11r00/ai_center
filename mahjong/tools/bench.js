/* 性能基准：node tools/bench.js */
require('../js/rules.js');
var MJ = global.MJ;
var t0 = Date.now(), n = 3000, i;
for (i = 0; i < n; i++) MJ.shanten(MJ.counts(MJ.buildWall().slice(0, 14)), 0);
console.log('shanten x' + n + ' = ' + (Date.now() - t0) + 'ms');
t0 = Date.now(); n = 600;
for (i = 0; i < n; i++) MJ.waits(MJ.counts(MJ.buildWall().slice(0, 13)), []);
console.log('waits x' + n + ' = ' + (Date.now() - t0) + 'ms');
t0 = Date.now(); n = 3000;
for (i = 0; i < n; i++) MJ.canWin(MJ.counts(MJ.buildWall().slice(0, 14)), 0);
console.log('canWin x' + n + ' = ' + (Date.now() - t0) + 'ms');

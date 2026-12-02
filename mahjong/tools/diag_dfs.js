/* 调试：记录 canWin 接受的拆解路径 */
require('../js/rules.js');
var MJ = global.MJ;
var h = [5, 5, 5, 6, 7, 9, 10, 15, 16, 17, 18, 18, 18, 27];
var counts = MJ.counts(h);
var wilds = counts[27], need = 4;
var c = counts.slice(0, 27);
var path = [];
function dfs(i, w, sets, pair) {
  while (i < 27 && c[i] === 0) i++;
  if (i >= 27) {
    if (w >= 3 && sets < need) { path.push('W3'); var r0 = dfs(i, w - 3, sets + 1, pair); if (r0) return true; path.pop(); }
    if (!pair && w >= 2) { path.push('W2pair'); var r1 = dfs(i, w - 2, sets, true); if (r1) return true; path.pop(); }
    var ok = sets === need && pair && w === 0;
    if (ok) console.log('ACCEPT path:', path.join(' > '));
    return ok;
  }
  var r = false, save;
  if (!r && w >= 3 && sets < need) { path.push('wildtrip@' + i); r = dfs(i, w - 3, sets + 1, pair); path.pop(); }
  if (!r && !pair && w >= 2) { path.push('wildpair@' + i); r = dfs(i, w - 2, sets, true); path.pop(); }
  if (!r && c[i] >= 3 && sets < need) { c[i] -= 3; path.push('trip@' + i); r = dfs(i, w, sets + 1, pair); path.pop(); c[i] += 3; }
  if (!r && c[i] <= 2 && (3 - c[i]) <= w && sets < need) {
    save = c[i]; c[i] = 0; path.push('tripW@' + i); r = dfs(i, w - (3 - save), sets + 1, pair); path.pop(); c[i] = save;
  }
  if (!r && i < 27 && (i % 9) <= 6 && c[i + 1] > 0 && c[i + 2] > 0 && sets < need) {
    c[i]--; c[i + 1]--; c[i + 2]--; path.push('seq@' + i); r = dfs(i, w, sets + 1, pair); path.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
  }
  if (!r && i < 27 && (i % 9) <= 6 && w >= 1 && sets < need && ((c[i + 1] > 0) !== (c[i + 2] > 0))) {
    var has1 = c[i + 1] > 0;
    c[i]--; if (has1) c[i + 1]--; else c[i + 2]--;
    path.push('seqW1@' + i); r = dfs(i, w - 1, sets + 1, pair); path.pop();
    c[i]++; if (has1) c[i + 1]++; else c[i + 2]++;
  }
  if (!r && i < 27 && (i % 9) <= 6 && w >= 2 && sets < need && c[i + 1] === 0 && c[i + 2] === 0) {
    c[i]--; path.push('seqW2@' + i); r = dfs(i, w - 2, sets + 1, pair); path.pop(); c[i]++;
  }
  if (!r && !pair && c[i] >= 2) { c[i] -= 2; path.push('pair@' + i); r = dfs(i, w, sets, true); path.pop(); c[i] += 2; }
  if (!r && !pair && c[i] === 1 && w >= 1) { c[i] = 0; path.push('pairW@' + i); r = dfs(i, w - 1, sets, true); path.pop(); c[i] = 1; }
  return r;
}
console.log('result', dfs(0, wilds, 0, false));

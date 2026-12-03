/* 解析 kate_face.js 的输出，按横向区间排序打印附件位置 */
const fs = require('fs');
const raw = fs.readFileSync(process.argv[2] || 'tools/_face.json', 'utf8').trim();
const s = JSON.parse(JSON.parse(raw.replace(/^EVAL\s+/, '')));
for (const k of Object.keys(s)) {
  const byRight = s[k].slice().sort((a, b) => b[2] - a[2]);
  const byLeft = s[k].slice().sort((a, b) => a[1] - b[1]);
  console.log('== ' + k);
  console.log('  right-most: ' + byRight.slice(0, 5).map(r => r[0] + '[' + r[1] + ',' + r[2] + ']').join('  '));
  console.log('  left-most : ' + byLeft.slice(0, 5).map(r => r[0] + '[' + r[1] + ',' + r[2] + ']').join('  '));
}

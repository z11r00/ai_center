/* 浏览器端到端走查：CDP 手机视口下自动打完一局（含开局掷骰）
   node tools/test_play.js [diff] [url-后缀] */
const { spawn } = require('child_process');
const fs = require('fs');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const DRIVER = `(async () => {
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var log = [], last = '', hands = [];
  function note(s) { if (s !== last) { last = s; log.push(s); } }
  var hidden = function (id) { return document.getElementById(id).classList.contains('hidden'); };
  for (var h = 0; h < 2; h++) {
    var settled = false;
    for (var i = 0; i < 400; i++) {
      await sleep(150);
      if (!hidden('settle')) { settled = true; break; }
      if (!hidden('diceBox')) { note('dice:' + document.getElementById('diceTxt').textContent.trim()); continue; }
      var acts = Array.prototype.slice.call(document.querySelectorAll('#actions button'));
      var hu = acts.filter(function (b) { return b.textContent === '胡'; })[0];
      var pass = acts.filter(function (b) { return b.textContent === '过'; })[0];
      var peng = acts.filter(function (b) { return b.textContent === '碰'; })[0];
      if (hu) { note('act:hu'); hu.click(); continue; }
      if (peng && i % 7 === 0) { note('act:peng'); peng.click(); continue; }
      if (pass) { note('act:pass'); pass.click(); continue; }
      var tiles = Array.prototype.slice.call(document.querySelectorAll('#hand0 .t'));
      if (!tiles.length) continue;
      var t = tiles.filter(function (x) { return x.dataset.kind !== '27'; })[0];
      if (!t) continue;
      var k = t.dataset.kind;
      t.click();
      await sleep(60);
      var again = document.querySelector('#hand0 .t[data-kind="' + k + '"]');
      if (again) { note('discard:' + k); again.click(); }
    }
    hands.push({
      settled: settled,
      title: document.getElementById('stTitle').textContent,
      fans: document.getElementById('stBody').textContent.replace(/\\s+/g, ' ').slice(0, 70)
    });
    if (h === 0) { document.getElementById('btnNext').click(); await sleep(400); }
  }
  return JSON.stringify({
    hands: hands,
    round: document.getElementById('tbRound').textContent,
    wall: document.getElementById('tbWall').textContent,
    coin: document.getElementById('tbCoin').textContent,
    badge: document.querySelector('#sp0 .cn').textContent,
    steps: log.slice(0, 8),
    overflowX: document.documentElement.scrollWidth > window.innerWidth
  });
})()`;

async function main() {
  const diff = process.argv[2] || '1';
  const url = 'file:///D:/set-soft/03_dev/phpstudy_pro/WWW/06_game/mahjong/index.html?auto=1&diff=' + diff;
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-allow-origins=*',
    '--remote-debugging-port=' + PORT, 'about:blank'
  ], { stdio: 'ignore' });

  let ws, id = 0, pending = {};
  const send = (method, params) => new Promise((res, rej) => {
    const n = ++id;
    pending[n] = { res, rej };
    ws.send(JSON.stringify({ id: n, method, params: params || {} }));
  });

  try {
    for (let t = 0; t < 30; t++) {
      try {
        const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
        const page = list.find((x) => x.type === 'page');
        if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
      } catch (e) { /* 等待 chrome */ }
      await sleep(300);
    }
    if (!ws) throw new Error('无法连接 CDP');
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (m) => {
      const o = JSON.parse(m.data);
      if (o.id && pending[o.id]) { pending[o.id].res(o.result); delete pending[o.id]; return; }
      if (o.method === 'Log.entryAdded' && o.params.entry.level === 'error') {
        console.log('PAGE-ERR ' + o.params.entry.text);
      }
      if (o.method === 'Runtime.exceptionThrown') {
        console.log('PAGE-EXC ' + JSON.stringify(o.params.exceptionDetails.text || o.params.exceptionDetails));
      }
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url });
    await sleep(2500);
    const r = await send('Runtime.evaluate', { expression: DRIVER, awaitPromise: true, returnByValue: true });
    console.log(r.result && r.result.value);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(__dirname + '/play_' + diff + '.png', Buffer.from(shot.data, 'base64'));
    console.log('saved tools/play_' + diff + '.png');
  } finally {
    if (ws) ws.close();
    chrome.kill();
  }
}
main().then(() => process.exit(0), (e) => { console.log('ERR ' + e.message); process.exit(1); });

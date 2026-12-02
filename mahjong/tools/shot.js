/* 手机视口截图 + 几何断言：node tools/shot.js <out.png> <url> [waitMs] [w] [h] [evalExpr] */
const { spawn } = require('child_process');
const fs = require('fs');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const [out, url, waitMs, W, H, expr] = process.argv.slice(2);
  const wait = parseInt(waitMs || '1200', 10);
  const vw = parseInt(W || '390', 10);
  const vh = parseInt(H || '844', 10);
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-allow-origins=*',
    '--remote-debugging-port=' + PORT, 'about:blank'
  ], { stdio: 'ignore' });

  let ws, id = 0, pending = {}, events = [];
  const send = (method, params) => new Promise((res, rej) => {
    const n = ++id;
    pending[n] = { res, rej };
    ws.send(JSON.stringify({ id: n, method, params: params || {} }));
  });

  try {
    for (var tries = 0; tries < 30; tries++) {
      try {
        const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
        const page = list.find((t) => t.type === 'page');
        if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
      } catch (e) { /* chrome 还没起 */ }
      await sleep(300);
    }
    if (!ws) throw new Error('无法连接 CDP');
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (m) => {
      const o = JSON.parse(m.data);
      if (o.id && pending[o.id]) { pending[o.id].res(o.result); delete pending[o.id]; }
      else if (o.method) events.push(o.method);
    };
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url });
    for (let i = 0; i < wait / 100; i++) { await sleep(100); if (events.indexOf('Page.loadEventFired') >= 0) break; }
    await sleep(wait);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    if (expr) {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
      console.log('EVAL ' + JSON.stringify(r.result && r.result.value));
    }
    console.log('saved ' + out + ' (' + vw + 'x' + vh + ')');
  } finally {
    if (ws) ws.close();
    chrome.kill();
  }
}
main().then(() => process.exit(0), (e) => { console.log('ERR ' + e.message); process.exit(1); });

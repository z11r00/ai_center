/* 手机视口截图 + 断言：node tools/shot.js <out.png> <url> [waitMs] [w] [h] [evalExpr]
 * 默认横屏 844x390（格斗玩法要求横屏），同时把页面异常打印出来。 */
const { spawn } = require('child_process');
const fs = require('fs');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const [out, url, waitMs, W, H, expr, preExpr] = process.argv.slice(2);
  const inline = (s) => (s && s[0] === '@' ? fs.readFileSync(s.slice(1), 'utf8') : s);
  const wait = parseInt(waitMs || '2500', 10);
  const vw = parseInt(W || '844', 10);
  const vh = parseInt(H || '390', 10);
  const chrome = spawn(CHROME, [
    '--headless=new', '--hide-scrollbars', '--remote-allow-origins=*',
    '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
    '--remote-debugging-port=' + PORT, 'about:blank'
  ], { stdio: 'ignore' });

  let ws, id = 0, pending = {}, errs = [];
  const send = (method, params) => new Promise((res) => {
    const n = ++id;
    pending[n] = { res };
    ws.send(JSON.stringify({ id: n, method, params: params || {} }));
  });

  try {
    for (var t = 0; t < 40; t++) {
      try {
        const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
        const page = list.find((x) => x.type === 'page');
        if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
      } catch (e) { /* chrome 还没起 */ }
      await sleep(300);
    }
    if (!ws) throw new Error('无法连接 CDP');
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (m) => {
      const o = JSON.parse(m.data);
      if (o.id && pending[o.id]) { pending[o.id].res(o.result); delete pending[o.id]; }
      else if (o.method === 'Runtime.exceptionThrown') {
        const d = o.params.exceptionDetails;
        const ex = d.exception || {};
        errs.push([ex.description || ex.value || d.text, d.url + ':' + d.lineNumber].filter(Boolean).join('\n  at '));
      } else if (o.method === 'Runtime.consoleAPICalled' && (o.params.type === 'error' || o.params.type === 'warning')) {
        errs.push(o.params.args.map((a) => a.value || a.description).join(' '));
      }
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: true });
    if (process.env.TOUCH) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.navigate', { url });
    await sleep(wait);
    if (preExpr) { await send('Runtime.evaluate', { expression: inline(preExpr), returnByValue: true }); await sleep(parseInt(process.env.POST || '1200', 10)); }
    const parse = (s) => (s || '').split(';').filter(Boolean).map(function (x) {
      var p = x.split('@');
      return [p[0], parseInt(p[1] || '160', 10)];
    });
    for (const [v, ms] of parse(process.env.CLICK)) {
      const xy = v.split(',').map(Number);
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: xy[0], y: xy[1], button: 'left', clickCount: 1, pointerType: 'mouse' });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: xy[0], y: xy[1], button: 'left', clickCount: 1, pointerType: 'mouse' });
      await sleep(ms);
    }
    for (const [code, ms] of parse(process.env.KEY)) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: '', windowsVirtualKeyCode: 0, nativeVirtualKeyCode: 0 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: '', windowsVirtualKeyCode: 0, nativeVirtualKeyCode: 0 });
      await sleep(ms);
    }
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    if (expr) {
      const r = await send('Runtime.evaluate', { expression: inline(expr), returnByValue: true, awaitPromise: true });
      console.log('EVAL ' + JSON.stringify(r.result && r.result.value));
    }
    console.log('saved ' + out + ' (' + vw + 'x' + vh + ')');
    console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'ERRORS none');
  } finally {
    if (ws) ws.close();
    chrome.kill();
  }
}
main().then(() => process.exit(0), (e) => { console.log('ERR ' + e.message); process.exit(1); });

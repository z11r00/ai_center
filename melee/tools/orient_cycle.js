/* 转向回归测试：竖屏强制横屏 → 真机转到横屏后应自动解除旋转、画面照常。
 * node tools/orient_cycle.js [url]  —— 依赖 shot.js 同款 CDP 流程 */
const { spawn } = require('child_process');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;
const URL = process.argv[2] || 'http://127.0.0.1:8123/melee/index.html?screen=battle';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SNAP = `(function(){var O=MELEE.Orient,c=document.querySelector('#pixiHost canvas');
  var dpr=Math.min(devicePixelRatio||1,2);
  return {forced:O.forced(),cls:document.body.className,logical:O.w()+'x'+O.h(),
    canvas:Math.round(c.width/dpr)+'x'+Math.round(c.height/dpr),
    atk:JSON.stringify(O.rect(document.getElementById('btnAtk').getBoundingClientRect())),
    running:MELEE.Battle.isRunning()};})()`;

async function main() {
  const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--remote-allow-origins=*',
    '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--remote-debugging-port=' + PORT, 'about:blank'], { stdio: 'ignore' });
  let ws, id = 0, pending = {};
  const send = (method, params) => new Promise((res) => { const n = ++id; pending[n] = { res }; ws.send(JSON.stringify({ id: n, method, params: params || {} })); });
  const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
  try {
    for (let t = 0; t < 40; t++) {
      try {
        const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
        const page = list.find((x) => x.type === 'page');
        if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
      } catch (e) { /* chrome 还没起 */ }
      await sleep(300);
    }
    await new Promise((res) => { ws.onopen = res; });
    ws.onmessage = (m) => { const o = JSON.parse(m.data); if (o.id && pending[o.id]) { pending[o.id].res(o.result); delete pending[o.id]; } };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url: URL });
    await sleep(6000);
    console.log('portrait  ' + JSON.stringify(await evalJs(SNAP)));
    await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
    await sleep(1200);
    console.log('landscape ' + JSON.stringify(await evalJs(SNAP)));
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await sleep(1200);
    console.log('back      ' + JSON.stringify(await evalJs(SNAP)));
  } finally {
    if (ws) ws.close();
    chrome.kill();
  }
}
main().then(() => process.exit(0), (e) => { console.log('ERR ' + e.message); process.exit(1); });

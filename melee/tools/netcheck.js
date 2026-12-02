/* 百度统计有效性探测：node tools/netcheck.js <url> [waitMs]
 * 抓 hm.baidu.com 的请求（hm.js 脚本 + hm.gif 上报信标）、控制台报错、_hmt 状态。 */
const { spawn } = require('child_process');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const url = process.argv[2];
  const wait = parseInt(process.argv[3] || '6000', 10);
  if (!url) { console.log('usage: node tools/netcheck.js <url> [waitMs]'); process.exit(1); }
  const chrome = spawn(CHROME, [
    '--headless=new', '--hide-scrollbars', '--remote-allow-origins=*',
    '--remote-debugging-port=' + PORT, 'about:blank'
  ], { stdio: 'ignore' });

  let ws, id = 0, pending = {}, reqs = [], errs = [];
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
      if (o.id && pending[o.id]) { pending[o.id].res(o.result); delete pending[o.id]; return; }
      if (o.method === 'Network.requestWillBeSent') {
        const u = o.params.request.url;
        if (/baidu|hm\.js|hm\.gif/.test(u)) reqs.push({ id: o.params.requestId, url: u });
      } else if (o.method === 'Network.responseReceived') {
        const r = reqs.find((x) => x.id === o.params.requestId);
        if (r) { r.status = o.params.response.status; r.type = o.params.response.mimeType; }
      } else if (o.method === 'Network.loadingFailed') {
        const r = reqs.find((x) => x.id === o.params.requestId);
        if (r && !r.status) r.status = 'failed';
      } else if (o.method === 'Runtime.exceptionThrown') {
        const d = o.params.exceptionDetails, ex = d.exception || {};
        errs.push((ex.description || ex.value || d.text) + ' @' + (d.url || '') + ':' + d.lineNumber);
      }
    };
    await send('Network.enable');
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url });
    await sleep(wait);

    const probe = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: '(function(){return JSON.stringify({' +
        'hmtType: typeof window._hmt,' +
        'hmtIsArray: window._hmt instanceof Array,' +
        'hmScript: !!document.querySelector("script[src^=\\"https://hm.baidu.com\\"]"),' +
        'hmCookies: document.cookie.split(";").filter(function(c){return /^\\s*Hm_/.test(c)}).map(function(c){return c.trim().split("=")[0]}),' +
        'btf: typeof window.btf' +
        '});})()'
    });
    console.log('URL     ' + url);
    console.log('REQUESTS');
    if (!reqs.length) console.log('  (没有任何百度统计相关请求)');
    reqs.forEach((r) => console.log('  [' + (r.status || '?') + '] ' + r.type + '  ' + r.url.slice(0, 420)));
    console.log('STATE   ' + (probe.result && probe.result.value));
    console.log('ERRORS  ' + (errs.length ? '\n  ' + errs.join('\n  ') : 'none'));
  } finally {
    if (ws) ws.close();
    chrome.kill();
  }
}
main().then(() => process.exit(0), (e) => { console.log('ERR ' + e.message); process.exit(1); });

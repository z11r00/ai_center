/* 姿态探针：加载角色并逐个动作截图 + 打印包围盒（相对 root 骨）
 * node tools/probe.js <outPrefix> [w] [h] */
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9335, WEB = 8123;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.atlas': 'text/plain' };

function serve() {
  const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    fs.readFile(f, (e, d) => (e ? (res.statusCode = 404, res.end()) : (res.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream'), res.end(d))));
  });
  s.listen(WEB);
  return s;
}

const PROBE = `(function(){
  var P=window.__P||{}; window.__P=P;
  var M=window.MELEE;
  P.boot={pixi:!!window.PIXI, spineNs:!!(window.PIXI&&window.PIXI.spine)};
  if(!P.boot.spineNs) return P;
  var skel=null, skelY=null;
  function yOf(name){
    var o={};
    if(!skel) return o;
    skel.updateWorldTransform();
    for(var i=0;i<skel.bones.length;i++){var b=skel.bones[i]; if(b.data.name.indexOf(name)===0) o[b.data.name]=Math.round(b.worldY);}
    return o;
  }
  P.loadChar=function(id){
    var ch=M.CHARS.filter(function(c){return c.id===id})[0];
    return M.loadSpineData(ch).then(function(d){ P.data=d; P.ch=ch;
      var s=new PIXI.spine.Spine(d); s.autoUpdate=false; P.s=s; skel=s.skeleton;
      P.ver=d.version; P.anims=d.animations.map(function(a){return a.name+':'+a.duration.toFixed(2)});
      P.bones=d.bones.map(function(b){return b.name}).slice(0,80);
      return d; });
  };
  P.pose=function(name,t){
    var s=P.s; if(!s) return null;
    s.state.setAnimation(0,name,false); s.state.update(t); s.state.apply(s.skeleton);
    s.skeleton.updateWorldTransform();
    var v=[],x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(var i=0;i<s.skeleton.slots.length;i++){
      var slot=s.skeleton.slots[i], att=slot.getAttachment();
      if(!att||!att.worldVerticesLength) continue;
      if(/^(dimian|eye_zun)/.test(slot.data.name)) continue;
      var n=att.worldVerticesLength; if(v.length<n) v.length=n;
      att.computeWorldVertices(slot,0,n,v,0,2);
      for(var k=0;k<n;k+=2){ if(v[k]<x0)x0=v[k]; if(v[k]>x1)x1=v[k]; if(v[k+1]<y0)y0=v[k+1]; if(v[k+1]>y1)y1=v[k+1]; }
    }
    P.last={x0:Math.round(x0),x1:Math.round(x1),y0:Math.round(y0),y1:Math.round(y1)};
    P.head=yOf('head'); P.hand=yOf('hand'); P.foot=yOf('foot');
    return P.last;
  };
  return P;
})()`;

async function main() {
  const prefix = process.argv[2] || 'tools/probe';
  const srv = serve();
  const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--remote-allow-origins=*',
    '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--remote-debugging-port=' + PORT, 'about:blank'], { stdio: 'ignore' });
  let ws, id = 0, pending = {}, errs = [];
  const send = (m, p) => new Promise((r) => { const n = ++id; pending[n] = { r }; ws.send(JSON.stringify({ id: n, method: m, params: p || {} })); });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval 失败');
    return r.result.value;
  };
  try {
    for (let t = 0; t < 40; t++) {
      try {
        const l = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
        const p = l.find((x) => x.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; }
      } catch (e) { }
      await sleep(300);
    }
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    ws.onmessage = (m) => {
      const o = JSON.parse(m.data);
      if (o.id && pending[o.id]) { pending[o.id].r(o.result); delete pending[o.id]; }
      else if (o.method === 'Runtime.exceptionThrown') errs.push(o.params.exceptionDetails.exception?.description || o.params.text);
    };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 500, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'http://127.0.0.1:' + WEB + '/index.html' });
    await sleep(2500);
    await ev(PROBE);
    console.log('boot', JSON.stringify(await ev('JSON.stringify(window.__P.boot)')));
    await ev('window.__P.loadChar("dante")');
    console.log('ver', await ev('window.__P.ver'), 'anims', await ev('JSON.stringify(window.__P.anims)'));
    console.log('bones', await ev('JSON.stringify(window.__P.bones)'));
    for (const [anim, t] of [['idle_r', 0.5], ['walk_r', 0.4], ['attack_r', 0.55], ['dazhao_r', 1.2]]) {
      console.log(anim, JSON.stringify(await ev(`JSON.stringify(window.__P.pose(${JSON.stringify(anim)},${t}))`)));
      console.log('  head', await ev('JSON.stringify(window.__P.head)'), 'hand', await ev('JSON.stringify(window.__P.hand)'));
      await ev(`(function(){var P=window.__P,s=P.s;
        s.scale.set(0.18); s.x=0; s.y=0;
        var host=document.getElementById('pixiHost'); host.innerHTML='';
        host.appendChild(s); window.__P.app.stage.addChild(s); s.x=200; s.y=300;
      })()`);
      await sleep(200);
      const sh = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(`${prefix}_${anim}.png`, Buffer.from(sh.data, 'base64'));
    }
    console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'ERRORS none');
  } finally { srv.close(); if (ws) ws.close(); chrome.kill(); }
}
main().then(() => process.exit(0), (e) => { console.log('ERR ' + e.message); process.exit(1); });

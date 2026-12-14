# -*- coding: utf-8 -*-
"""生成自包含 preview.html：内嵌 Pico.json(3.7.94) + 各部件 PNG 的 base64，
使用自制 Canvas 插值播放器渲染骨骼动画。"""
import json, os, base64

BASE = os.path.dirname(os.path.abspath(__file__))
DST = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico"
IMAGES = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\roam\assets\robot\images"  # part-N.png 源

d = json.load(open(os.path.join(DST, "Pico.json"), encoding="utf-8"))

# 组装 src: 附件名 -> 该部件图 base64（部件图来自 images/part-N.png，region 名即 part-N）
src = {}
skins = d["skins"]["default"]
for slot in d["slots"]:
    sname = slot["name"]
    att_name = slot["attachment"]
    att = skins.get(sname, {}).get(att_name, {})
    region = att.get("path", "")  # e.g. part-0
    if not region:
        region = os.path.splitext(os.path.basename(att.get("path", "")))[0]
    png = os.path.join(IMAGES, region + ".png")
    if not os.path.exists(png):
        raise FileNotFoundError(png)
    b64 = base64.b64encode(open(png, "rb").read()).decode("ascii")
    src[att_name] = "data:image/png;base64," + b64

# 动画列表与按钮（中文标签）
LABELS = {
    "idle": "待机", "walk": "行走", "run": "奔跑",
    "jump": "跳跃", "wave": "挥手", "attack": "攻击",
}
anims = list(d["animations"].keys())
default_anim = "idle" if "idle" in anims else anims[0]

buttons = []
for a in anims:
    cls = "active" if a == default_anim else ""
    buttons.append('<button class="%s" data-a="%s">%s</button>' % (cls, a, LABELS.get(a, a)))
buttons.append('<button id="pause">暂停</button>')
buttons_html = "".join(buttons)

data_json = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
src_json = json.dumps(src, ensure_ascii=False, separators=(",", ":"))

html = """<!doctype html><meta charset=utf-8><title>PICO / ROBOT</title>
<style>body{text-align:center;background:#101d32;color:#ffeec9;font:18px system-ui;margin:0;padding:12px}canvas{display:block;margin:auto;background:radial-gradient(#385971,#192942);border-radius:32px;width:min(94vw,480px)}button{background:#60ffe1;border:none;border-radius:20px;padding:10px 16px;margin:16px 3px;cursor:pointer;font:16px system-ui}button.active{background:#ffac32}.hint{font:14px system-ui;color:#9fb8cc;margin-top:10px}</style>
<h2>LITTLE ROBOT　/　SPINE 3.7.94</h2><canvas width=960 height=1040></canvas>
<div>%s</div>
<div class=hint>自制 Canvas 插值播放器 · 骨骼动画离线预览 · %d 个动作</div>
<script>
const D=%s,src=%s,C=document.querySelector('canvas').getContext('2d'),imgs={};
for(let k in src){imgs[k]=new Image();imgs[k].src=src[k]}
let mode='%s',run=true,t=0,last=performance.now();
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{document.querySelector('.active')?.classList.remove('active');b.className='active';mode=b.dataset.a;t=0});
const btn=document.querySelector('#pause');btn.onclick=()=>{run=!run;btn.textContent=run?'暂停':'继续'};
function val(f,k,v=0){if(!f||!f.length)return v;let i=f.findIndex(a=>a.time>=t);if(i<=0)return f[i<0?f.length-1:0][k]??v;let a=f[i-1],b=f[i];return (a[k]??v)+((b[k]??v)-(a[k]??v))*(t-a.time)/(b.time-a.time||1)}
function animFrames(A,bn){return (A[bn]||{})}
function frame(now){
let A=D.animations[mode].bones,M={};
if(run)t=(t+(now-last)/1000)%%D.animations[mode].duration;
last=now;C.resetTransform();C.clearRect(0,0,960,1040);
const BASE=new DOMMatrix().translateSelf(480,520).scaleSelf(1.8,1.8).translateSelf(-150,-190);
for(let b of D.bones){if(b.parent&&M[b.parent])C.setTransform(M[b.parent]);else C.setTransform(BASE);let a=animFrames(A,b.name);
C.translate((b.x||0)+val(a.translate,'x'),(b.y||0)+val(a.translate,'y'));C.rotate(val(a.rotate,'angle')*Math.PI/180);C.scale(val(a.scale,'x',1),val(a.scale,'y',1));M[b.name]=C.getTransform()}
for(let s of [...D.slots].sort((a,b)=>(a.order||0)-(b.order||0))){let r=D.skins.default[s.name][s.attachment];let img=imgs[s.attachment];if(!img||!r)continue;C.setTransform(M[s.bone]);C.drawImage(img,-r.width/2,-r.y-r.height/2,r.width,r.height)}
requestAnimationFrame(frame)}
requestAnimationFrame(frame)</script>
""" % (buttons_html, len(anims), data_json, src_json, default_anim)

out = os.path.join(DST, "preview.html")
open(out, "w", encoding="utf-8").write(html)
print("wrote:", out, "bytes:", len(html))
print("anims:", anims)
print("img keys:", list(src.keys()))

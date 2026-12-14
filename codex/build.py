import json,struct,base64,zipfile
from pathlib import Path
p=Path('Pico')
atlas='\nPico.png\nsize: 512,256\nformat: RGBA8888\nfilter: Linear,Linear\nrepeat: none\n'
sizes={}
rects=[]
for line in Path('layout.txt').read_text().splitlines():
 n,x,y=line.split()
 w,h=struct.unpack('>II',(p/'images'/f'{n}.png').read_bytes()[16:24])
 sizes[n]=(w,h)
 l,b=int(x),int(y)
 assert l+w<=512 and b+h<=256 and all(l>=r or l+w<=a or b>=t or b+h<=c for a,c,r,t in rects)
 rects.append((l,b,l+w,b+h))
 atlas+=f'{n}\n  rotate: false\n  xy: {x}, {y}\n  size: {w}, {h}\n  orig: {w}, {h}\n  offset: 0, 0\n  index: -1\n'
(p/'Pico.atlas').write_text(atlas)
bones=[dict(name='root'),dict(name='hip',parent='root',y=56)]
slots=[];skin={}
def add(n,parent,x,y,dy=0):
 key=n.rstrip('LR')
 w,h=sizes[key]
 bones.append(dict(name=n,parent=parent,x=x,y=y))
 slots.append(dict(name=n,bone=n,attachment=key))
 skin[n]={key:dict(y=dy,width=w,height=h)}
for side,i in [('L',-1),('R',1)]:
 add('foot'+side,'hip',32*i,0,-19)
 add('arm'+side,'hip',69*i,57,-27)
add('body','hip',0,36)
add('aerial','body',0,176,32)
add('head','body',0,48,69)
add('eyes','head',0,74)
animations={}
def motion(name,d,ys,arms,legs,tilts,whip):
 a=animations[name]={'bones':{}}
 def track(n,k,values):
  a['bones'].setdefault(n,{})[k]=[dict(time=round(i*d/(len(values)-1),5),**v) for i,v in enumerate(values)]
 def rot(n,v):track(n,'rotate',[dict(angle=x) for x in v])
 track('hip','translate',[dict(x=0,y=y) for y in ys])
 for s,i in [('L',-1),('R',1)]:
  rot('arm'+s,[i*x for x in arms])
  rot('foot'+s,[i*x for x in legs])
  track('foot'+s,'translate',[dict(x=0,y=-y if name=='idle' else max(0,-y) if name=='jump' else -y+max(0,i*z*.7)) for y,z in zip(ys,legs)])
 rot('head',tilts);rot('aerial',whip)
motion('idle',2.4,[0,2,5,3,0], [9,13,9],[0,0,0,0,0],[0,3,0,-3,0],[0,-9,0,9,0])
animations['idle']['bones']['eyes']={'scale':[dict(time=t,x=1,y=v) for t,v in [(0,1),(1.66,1),(1.73,.09),(1.81,1),(2.4,1)]]}
motion('walk',.8,[0,4,7,4,0,4,7,4,0],[9,-12,9,30,9],[0,16,23,16,0,-16,-23,-16,0],[0,-4,0,4,0],[0,13,0,-13,0])
motion('jump',1,[0,-12,0,72,116,130,116,72,0,-12,0],[9,22,45,85,115,125,115,85,30,17,9],[0,0,0,12,24,30,24,12,0,0,0],[0,4,-5,-7,4,0],[0,19,-19,-8,20,0])
seen=set()
for b in bones:
 assert 'parent' not in b or b['parent'] in seen
 seen.add(b['name'])
for a in animations.values():
 for n,tracks in a['bones'].items():
  assert n in seen
  for frames in tracks.values():
   assert frames[0]|{'time':frames[-1]['time']}==frames[-1]
   assert all(x['time']<y['time'] for x,y in zip(frames,frames[1:]))
data=dict(skeleton=dict(spine='3.7.94',width=230,height=340,images='./images/'),bones=bones,slots=slots,skins={'default':skin},animations=animations)
j=json.dumps(data,indent=2)
(p/'Pico.json').write_text(j)
images={k:'data:image/png;base64,'+base64.b64encode((p/'images'/f'{k}.png').read_bytes()).decode() for k in sizes}
html="""<!doctype html><meta charset=utf-8><title>PICO / 01</title>
<style>body{text-align:center;background:#101d32;color:#ffeec9;font:18px system-ui}canvas{display:block;margin:auto;background:radial-gradient(#385971,#192942);border-radius:32px;width:min(94vw,480px)}button{background:#60ffe1;border:none;border-radius:20px;padding:10px 16px;margin:16px 3px;cursor:pointer}button.active{background:#ffac32}</style>
<h2>P I C O　 /　 01</h2><canvas width=960 height=1040></canvas>
<button class=active data-a=idle>待机</button><button data-a=walk>行走</button><button data-a=jump>跳跃</button><button id=pause>暂停</button>
<script>const D=DATA,src=IMAGES,C=document.querySelector('canvas').getContext('2d'),imgs={}
for(let k in src){imgs[k]=new Image();imgs[k].src=src[k]}
let mode='idle',run=true,t=0,last=performance.now()
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{document.querySelector('.active').className='';b.className='active';mode=b.dataset.a;t=0})
const btn=document.querySelector('#pause');btn.onclick=()=>{run=!run;btn.textContent=run?'暂停':'继续'}
function val(f,k,v=0){if(!f)return v;let i=f.findIndex(a=>a.time>=t);if(i<=0)return f[i<0?f.length-1:0][k];let a=f[i-1],b=f[i];return a[k]+(b[k]-a[k])*(t-a.time)/(b.time-a.time)}
function frame(now){
let A=D.animations[mode].bones,M={}
if(run)t=(t+(now-last)/1000)%A.hip.translate.at(-1).time
last=now;C.resetTransform();C.clearRect(0,0,960,1040);C.translate(480,980);C.scale(2,-2)
C.fillStyle='#102038';C.beginPath();C.ellipse(0,0,105-val(A.hip.translate,'y')*.28,12,0,0,7);C.fill()
for(let b of D.bones){if(b.parent)C.setTransform(M[b.parent]);let a=A[b.name]||{}
C.translate((b.x||0)+val(a.translate,'x'),(b.y||0)+val(a.translate,'y'));C.rotate(val(a.rotate,'angle')*Math.PI/180);C.scale(val(a.scale,'x',1),val(a.scale,'y',1));M[b.name]=C.getTransform()}
for(let s of D.slots){let r=D.skins.default[s.name][s.attachment];C.setTransform(M[s.bone]);C.scale(1,-1);C.drawImage(imgs[s.attachment],-r.width/2,-r.y-r.height/2)}
requestAnimationFrame(frame)}
requestAnimationFrame(frame)</script>""".replace('DATA',j).replace('IMAGES',json.dumps(images))
(p/'preview.html').write_text(html,encoding='utf8')
(p/'README.txt').write_text('Pico | Spine 3.7 目标格式，尚未实机导入验证。\n编辑器中选择 Import Data 导入 Pico.json，比例 1，图片路径 ./images/。\n运行时使用同目录 Pico.json、Pico.atlas、Pico.png，直通 Alpha，关闭预乘。\nidle 2.4s、walk 0.8s 原地循环，jump 1s 建议单次播放，已包含垂直位移。\n双击 preview.html 离线预览，使用自制 Canvas 插值播放器。',encoding='utf-8-sig')
with zipfile.ZipFile('Pico-Spine37.zip','w',8) as z:
 for f in p.rglob('*'):
  if f.is_file():z.write(f)
with zipfile.ZipFile('Pico-Spine37.zip') as z:assert z.testzip() is None
print(len(bones),len(slots),len(animations))


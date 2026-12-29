// Lucky Center: a lift between floors, 3D rooms with walking characters, emotes and chat.
window.Center=(()=>{
const T=(ka,en)=>lang==='ka'?ka:en;
const FLOORS=[
  {icon:'🛎️',name:T('ჰოლი','Lobby')},{icon:'🎳',name:T('ბოულინგი','Bowling')},{icon:'🎱',name:T('ბილიარდი','Billiards')},
  {icon:'🎯',name:T('დარტსი','Darts')},{icon:'🛋️',name:T('ლაუნჯი','Lounge')},{icon:'🌃',name:T('სახურავი','Rooftop')}];
const PHRASES=[T('გამარჯობა!','Hi!'),T('ვითამაშოთ?','Want to play?'),T('მოდი ბილიარდზე','Come to billiards'),T('მოდი დარტსზე','Come to darts'),T('ყოჩაღ!','Well done!'),T('მადლობა','Thanks'),T('მალე მოვალ','Back soon'),T('ნახვამდის','Bye')];
const EMOTES={wave:['👋',2200],dance:['💃',5200],clap:['👏',2400],cheer:['🎉',2400]};
const S_=Math.sin;
const POSE={
  wave:t=>({R:[.04,.16,.15,.08],L:[2.4,.7,.5,.4+S_(t*.3)*.45],tilt:.08}),
  dance:t=>({R:[1.3+S_(t*.2)*.9,.8,.5],L:[1.3-S_(t*.2)*.9,.8,.5],sway:S_(t*.2)*.18,tilt:-S_(t*.2)*.14,hop:Math.abs(S_(t*.2))*.08,legR:[0,Math.max(0,S_(t*.2))*.55],legL:[0,Math.max(0,-S_(t*.2))*.55],spin:S_(t*.05)*.6}),
  clap:t=>{const c=Math.abs(S_(t*.34)),a=[.95,1.5,.16,-.2-.32*(1-c)];return{R:a,L:a,hop:Math.abs(S_(t*.17))*.08,head:-.06}},
  cheer:t=>{const a=[2.9,.3,.45,.3],u=Math.abs(S_(t*.17));return{R:a,L:a,hop:u*.28,head:-.1,legR:[-.15*u,1.5*u]}}};

// ---------- screen ----------
document.head.append(el('style',{textContent:`
#center{position:fixed;inset:0;z-index:40;background:#0b0e1f;color:#fff;font-family:Outfit,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
#center[hidden]{display:none}
#cwrap{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100vw,64dvh);overflow:hidden}
#cwrap>canvas{position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:0;box-shadow:none}
#cwrap button{font:700 14px Outfit,system-ui,sans-serif;color:#fff;background:#1b2040e6;border:1px solid #4a5478;border-radius:12px;padding:9px 12px;margin:0}
.ctop{position:absolute;top:calc(6px + env(safe-area-inset-top,0px));left:6px;right:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;z-index:2}
#ctitle{text-align:center;font:16px Bungee,Outfit,sans-serif;text-shadow:0 0 10px #ff2d7a;line-height:1.3}#ctitle small{display:block;font:500 12px Outfit,sans-serif;color:#bae6fd}
.cbot{position:absolute;left:6px;right:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:6px;z-index:2}
.cbot>div{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#cwrap .cmain{background:#e8347c;border-color:#e8347c;font-size:16px;padding:12px 20px}
#clift{background:#ffd24a!important;color:#1b1200!important;border-color:#ffd24a!important}
.cpanel{position:absolute;left:12px;right:12px;bottom:12%;background:#10142af7;border:1px solid #4a5478;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:8px;z-index:5;max-height:74%;overflow:auto;text-align:center}
.cpanel[hidden]{display:none}
#cchat{bottom:auto;top:60px;height:48%;z-index:45}#clog{flex:1;min-height:60px;overflow:auto;text-align:left;overflow-wrap:anywhere}#clog b{color:#35c8ff}
.cquick{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}#cwrap .cquick button{font-size:12px;padding:6px 8px}
#cchat form{display:flex;gap:6px}#cchat input{flex:1;min-width:0;margin:0;background:#161b36;color:#fff;border:1px solid #4a5478;border-radius:10px;padding:9px}
#cdoors{position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden}
#cdoors i{position:absolute;top:0;bottom:0;width:50.5%;background:linear-gradient(90deg,#6c7185,#c9cedd 45%,#8b90a4);border:3px solid #3c4052;box-sizing:border-box;transition:transform .55s ease-in-out}
#cdoors i:first-child{left:0;transform:translateX(-101%)}#cdoors i:nth-child(2){right:0;transform:translateX(101%)}
#cdoors.shut i{transform:none}
#cdoors b{position:absolute;left:0;right:0;top:42%;z-index:1;text-align:center;font:26px Bungee,Outfit,sans-serif;color:#ffd24a;text-shadow:0 2px 8px #000;opacity:0;transition:opacity .2s}#cdoors.shut b{opacity:1}
#ctoast{position:absolute;left:20px;right:20px;top:66px;z-index:46;text-align:center;background:#10142aee;border:1px solid #35c8ff;border-radius:12px;padding:8px;pointer-events:none}#ctoast[hidden]{display:none}
#centerbtn{display:block;width:100%;margin:8px 0 0;padding:15px;font:18px Bungee,Outfit,sans-serif;border-radius:16px;color:#1b1200;background:#ffd24a;box-shadow:0 5px 0 #9a7a12;border:0}
`}));
const gcv=el('canvas',{}),lab=el('canvas',{}),title=el('div',{id:'ctitle'}),toastBox=el('div',{id:'ctoast',hidden:true}),
  actions=el('div',{}),log=el('div',{id:'clog'}),quick=el('div',{className:'cquick'}),text=el('input',{maxLength:120,enterKeyHint:'send',autocomplete:'off'}),
  form=el('form',{},text,el('button',{textContent:T('გაგზავნა','Send')})),
  chat=el('div',{id:'cchat',className:'cpanel',hidden:true},log,quick,form),
  lift=el('div',{className:'cpanel',hidden:true}),door=el('b',{}),doors=el('div',{id:'cdoors'},el('i',{}),el('i',{}),door),
  emotes=el('div',{}),privBtn=el('button',{type:'button'}),chatBtn=el('button',{type:'button',textContent:'💬'});
const wrap=el('div',{id:'cwrap'},gcv,lab,
  el('div',{className:'ctop'},el('button',{type:'button',textContent:T('✕ მენიუ','✕ Menu'),onclick:()=>close()}),title,privBtn),
  el('div',{className:'cbot'},actions,emotes,el('div',{},el('button',{type:'button',id:'clift',textContent:T('🛗 ლიფტი','🛗 Lift'),onclick:()=>{chat.hidden=true;lift.hidden=!lift.hidden}}),chatBtn)),
  lift,chat,toastBox,doors);
const root=el('div',{id:'center',hidden:true},wrap);document.body.append(root);
for(const[e,[icon]]of Object.entries(EMOTES))emotes.append(el('button',{type:'button',textContent:icon,ariaLabel:e,onclick:()=>post('cEmote',{e}).catch(say)}));
PHRASES.forEach((p,q)=>quick.append(el('button',{type:'button',textContent:p,onclick:()=>post('cSay',{q}).catch(say)})));
form.onsubmit=e=>{e.preventDefault();const v=text.value;if(!v.trim())return;post('cSay',{text:v}).then(()=>text.value='').catch(say)};
let unread=0;
chatBtn.onclick=()=>{lift.hidden=true;chat.hidden=!chat.hidden;unread=0;chatBtn.textContent='💬'};
chat.prepend(el('button',{type:'button',textContent:T('✕ დახურვა','✕ Close'),onclick:()=>chat.hidden=true}));
FLOORS.forEach((f,i)=>lift.prepend(el('button',{type:'button',textContent:`${i}  ${f.icon}  ${f.name}`,onclick:()=>{lift.hidden=true;go(i)}})));
lift.append(el('button',{type:'button',textContent:T('დახურვა','Close'),onclick:()=>lift.hidden=true}));

let toastT=0;
function say(s){toastBox.textContent=typeof s==='string'?tr(s):T('კავშირი ვერ მოხერხდა','Connection failed');toastBox.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>toastBox.hidden=true,2800)}
async function post(path,data){
  const res=await fetch('/api/'+path,{method:'POST',body:JSON.stringify({token,...data})}),j=await res.json();
  if(!res.ok){if(/sign in/.test(j.error))token=null;throw j.error}
  return j;
}

// ---------- state ----------
const people=new Map(),hidden=new Set(),tables=new Map();
let open=false,floor=0,space='',es=null,myId=null,busy=false,cam={x:0,z:0},tick=0,raf=0,last=0;
const listeners={table:()=>{},gone:()=>{}};
try{space=sessionStorage.getItem('space')||''}catch{}
const invited=new URLSearchParams(location.search).get('center');
if(invited!==null)space=invited.toUpperCase();

async function enter(f){
  es?.close();es=null;
  await ensureLogin();
  const chosen=()=>({floor:f,space,name:$('name').value||T('სტუმარი','Guest'),g:$('gender').value,ch:window.myChar?.()});
  let r;try{r=await post('cEnter',chosen())}catch(e){if(token)throw e;await ensureLogin();r=await post('cEnter',chosen())}
  floor=r.floor;space=r.space;myId=me;try{sessionStorage.setItem('space',space)}catch{}
  Center.voice?.reset();people.clear();tables.clear();cam={x:r.x,z:r.z};
  build(floor);header();connect();
}
function connect(){
  es=new EventSource('/center/events?token='+token);
  const on=(n,f)=>es.addEventListener(n,e=>f(JSON.parse(e.data)));
  on('floor',d=>{d.people.forEach(add);[...people.keys()].forEach(id=>{if(!d.people.some(p=>p.id===id))people.delete(id)});tables.clear();d.tables.forEach(t=>tables.set(t.id,t));header();d.tables.forEach(t=>listeners.table(t));Center.voice?.ready()});
  on('join',p=>{add(p);header()});
  on('left',d=>{Center.voice?.drop(d.id);people.delete(d.id);header()});
  on('voice',d=>{const p=people.get(d.id);if(p)p.voice=d.on;if(!d.on)Center.voice?.drop(d.id);Center.voice?.list()});
  on('signal',d=>Center.voice?.signal(d));
  on('move',d=>{const p=people.get(d.id);if(p&&d.id!==myId){p.tx=d.x;p.tz=d.z;p.emote=null}});
  on('emote',d=>{const p=people.get(d.id);if(p){p.emote={e:d.e,at:performance.now()};p.tx=p.x;p.tz=p.z}});
  on('say',d=>{
    if(hidden.has(d.id))return;
    const line=d.q!==undefined?PHRASES[d.q]:d.text,p=people.get(d.id);
    if(p)p.bubble={text:line,until:performance.now()+4500};
    const row=el('div',{},el('b',{textContent:d.name+': '}),line);
    if(d.id!==myId)row.append(' ',el('button',{type:'button',textContent:'🔇',ariaLabel:T('დადუმება','Mute'),onclick:()=>{hidden.add(d.id);row.remove();say(d.name+T(' დადუმებულია',' is muted'))}}));
    log.append(row);while(log.children.length>40)log.firstChild.remove();log.scrollTop=log.scrollHeight;
    if(chat.hidden&&d.id!==myId)chatBtn.textContent='💬 '+ ++unread;
  });
  on('table',t=>{tables.set(t.id,t);listeners.table(t)});
  on('gone',d=>{tables.delete(d.id);listeners.gone(d.id)});
  es.onerror=()=>{if(es?.readyState===2&&open){es=null;token=null;setTimeout(()=>open&&enter(floor).catch(say),2000)}};
}
function add(p){
  const old=people.get(p.id);
  if(old){old.name=p.name;if(p.id!==myId){old.tx=p.x;old.tz=p.z}return}
  people.set(p.id,{...p,tx:p.x,tz:p.z});
}
function header(){
  title.replaceChildren(FLOORS[floor].icon+' '+FLOORS[floor].name,el('small',{textContent:(space?'🔒 '+space:'🌍 '+T('საერთო','Public'))+' · '+people.size+' '+T('კაცი','here')}));
  privBtn.textContent=space?T('📨 მოწვევა','📨 Invite'):T('🔒 ჩემი','🔒 Private');
}
privBtn.onclick=()=>{
  if(space)return invite();
  const code=el('input',{maxLength:6,placeholder:T('კოდი','Code'),style:'width:auto'});
  const box=el('div',{className:'cpanel'},el('div',{textContent:T('მეგობრების ცენტრი: მხოლოდ კოდით შემოდიან','A center only for people with your code')}),
    el('button',{type:'button',textContent:T('შექმნა','Create'),onclick:()=>{box.remove();change('NEW').then(invite)}}),code,
    el('button',{type:'button',textContent:T('შესვლა','Join'),onclick:()=>{box.remove();change(code.value)}}),
    el('button',{type:'button',textContent:T('დახურვა','Close'),onclick:()=>box.remove()}));
  wrap.append(box);
};
async function change(code){space=code.trim().toUpperCase();log.replaceChildren();await enter(floor).catch(say)}
async function invite(){
  const url=location.origin+'/?center='+space;
  try{if(navigator.share)await navigator.share({title:'Lucky Center',text:T('მოდი ჩემთან, კოდი ','Join me, code ')+space,url});else{await navigator.clipboard.writeText(url);say(T('ბმული დაკოპირდა','Link copied'))}}catch{}
}
// ride the lift: the doors close, the floor changes behind them, they open
async function go(f){
  if(busy||f===floor&&es)return;busy=true;
  door.textContent=FLOORS[f].icon+' '+f;doors.classList.add('shut');
  const wait=new Promise(ok=>setTimeout(ok,900));
  try{await wait;listeners.gone();await enter(f);await new Promise(ok=>setTimeout(ok,350))}catch(e){say(e)}
  doors.classList.remove('shut');busy=false;
}

// ---------- rooms ----------
let gl,pr,uV,uM,uc,ue,meshes,scene=[],signs=[],solids=[],stations=[],fx=[];
const chars=new Map();
function setupGL(){
  gl=gcv.getContext('webgl',{antialias:true});
  if(!gl)return say(T('3D გრაფიკა არ ირთვება ამ მოწყობილობაზე','3D is not available on this device'));
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
  pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;uniform mat4 V,M;varying vec3 N,W;void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M)*n;gl_Position=V*w;}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec3 c;uniform float e;varying vec3 N,W;
  void main(){float d=max(dot(normalize(N),normalize(vec3(.3,.9,.5))),0.);vec3 lit=c*(.5+.6*d);gl_FragColor=vec4(mix(lit,c,e),1.);}`));
  gl.bindAttribLocation(pr,0,'p');gl.bindAttribLocation(pr,1,'n');gl.linkProgram(pr);
  [uV,uM,uc,ue]=['V','M','c','e'].map(n=>gl.getUniformLocation(pr,n));
  const mesh=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return{b,n:a.length/6}};
  const lathe=(pts,seg=18)=>{const a=[],v=(i,j)=>{const[r,y]=pts[i],A=pts[Math.max(0,i-1)],B=pts[Math.min(pts.length-1,i+1)],dr=B[0]-A[0],dy=B[1]-A[1],h=Math.hypot(dr,dy)||1,t=j/seg*6.2832,c=Math.cos(t),s=Math.sin(t);a.push(r*c,y,r*s,c*dy/h,-dr/h,s*dy/h)};
    for(let i=0;i<pts.length-1;i++)for(let j=0;j<seg;j++){v(i,j);v(i+1,j);v(i+1,j+1);v(i,j);v(i+1,j+1);v(i,j+1)}return mesh(a)};
  meshes={
    box:mesh([0,1,2].flatMap(k=>[-1,1].flatMap(s=>[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].flatMap(([u,w])=>{const p=[0,0,0],n=[0,0,0];p[k]=s/2;p[(k+1)%3]=u/2;p[(k+2)%3]=w/2;n[k]=s;return[...p,...n]})))),
    cyl:lathe([[0,-.5],[1,-.5],[1,-.5],[1,.5],[1,.5],[0,.5]]),
    ball:lathe(Array.from({length:11},(_,i)=>{const t=i/10*Math.PI;return[Math.sin(t),-Math.cos(t)]}))};
}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const part=(m,x,y,z,w,h,d,c,e=0)=>scene.push({m,M:[w,0,0,0,0,h,0,0,0,0,d,0,x,y,z,1],c:hex(c),e});
const box=(x,y,z,w,h,d,c,e)=>part('box',x,y,z,w,h,d,c,e);
const cyl=(x,y,z,r,h,c,e)=>part('cyl',x,y,z,r,h,r,c,e);
const ball=(x,y,z,r,c,e)=>part('ball',x,y,z,r,r,r,c,e);
const sign=(x,y,z,s,color='#fff',size=1)=>signs.push({x,y,z,s,color,size});
const block=(x,z,w,d)=>solids.push([x-w/2-.45,x+w/2+.45,z-d/2-.35,z+d/2+.35]);
const station=(x,z,label,run,r=2.3)=>stations.push({x,z,label,run,r});
function plant(x,z){cyl(x,.35,z,.34,.7,'#8a4b2a');ball(x,1.1,z,.6,'#2f8f4e');ball(x+.2,1.6,z,.42,'#3fae62');block(x,z,.7,.7)}
function sofa(x,z,c,w=3){box(x,.4,z,w,.5,1.1,c);box(x,.95,z-.45,w,1,.3,c);box(x-w/2,.65,z,.3,.8,1.1,c);box(x+w/2,.65,z,.3,.8,1.1,c);block(x,z,w,1.1)}
function liftDoor(){
  box(-6,2.4,-7.85,3,4.8,.2,'#8b90a4');box(-6.68,2.2,-7.72,1.3,4.3,.1,'#c3c8d8');box(-5.32,2.2,-7.72,1.3,4.3,.1,'#c3c8d8');box(-6,4.7,-7.7,1,.3,.1,'#ffd24a',1);
  sign(-6,5.3,-7.6,T('🛗 ლიფტი','🛗 LIFT'),'#ffd24a');station(-6,-6.2,T('🛗 ლიფტში შესვლა','🛗 Take the lift'),()=>lift.hidden=false,1.6);
}
function shell(floorC,wallC,trim,night){
  if(!night){box(0,3.5,-8.2,19,7,.3,wallC);box(-9.3,3.5,-2.5,.3,7,11.6,wallC);box(9.3,3.5,-2.5,.3,7,11.6,wallC);box(0,6.2,-8,18,.12,.1,trim,1)}
  box(0,-.25,-2,19,.5,13,floorC);box(0,.12,-7.95,18,.14,.1,trim,1);
  for(let x=-7.5;x<9;x+=3)box(x,.006,-2,.04,.01,12.6,night?'#3a3f66':wallC);
}
const BUILD=[
  ()=>{ // lobby
    shell('#3a2b55','#24184a','#ff2d7a');
    box(2.5,.6,-5.6,4,1.2,1,'#7a3d1e');box(2.5,1.25,-5.6,4.3,.12,1.2,'#e8c27a');block(2.5,-5.6,4,1);
    sign(2.5,4.9,-8,'LUCKY CENTER','#ff6b9b',1.7);sign(2.5,3.9,-8,'A Game by Gigi','#bae6fd',.8);
    FLOORS.slice(1).forEach((f,i)=>{const x=-.6+(i%3)*3,y=i<3?2.8:1.9;sign(x+.2,y,-8,(i+1)+' '+f.icon+' '+f.name,'#fff',.68)});
    sofa(-5.6,-1,'#c2416b');sofa(5.6,-1,'#3b6fd4');plant(-8.2,-4.5);plant(8.2,-6.8);plant(8.2,.8);plant(-8.2,1.6);
    cyl(0,.25,-2,1,.5,'#d9c9a3');cyl(0,.55,-2,.8,.12,'#35c8ff',1);cyl(0,1,-2,.14,.9,'#d9c9a3');ball(0,1.6,-2,.28,'#35c8ff',1);block(0,-2,1.8,1.8);
  },
  ()=>{ // bowling hall
    shell('#5a3519','#1c1440','#35c8ff');
    for(const x of[-2,1.3,4.6,7.6]){box(x,.04,-4.6,2.2,.08,6,'#d9a45b');box(x-1.3,.03,-4.6,.3,.06,6,'#20222e');box(x,1.5,-7.7,2.6,1.4,.4,'#3b1f66');box(x,2.3,-7.5,2.4,.12,.1,'#ff2d7a',1);
      for(let r=0;r<4;r++)for(let i=0;i<=r;i++){const px=x+(i-r/2)*.42,pz=-6.1-r*.38;cyl(px,.35,pz,.11,.55,'#f4f1ea');ball(px,.74,pz,.12,'#f4f1ea');cyl(px,.6,pz,.075,.07,'#d52b3c')}
      ball(x-.3,.36,-2.1,.3,['#2563eb','#e8347c','#10b981','#f59e0b'][Math.round(x+2)%4]);block(x,-4.8,2.9,5.4)}
    sign(2.8,4.4,-7.4,T('🎳 ბოულინგი','🎳 BOWLING'),'#35c8ff',1.4);
    sofa(-6,-1,'#5b46d6',2.6);plant(-8.2,1.6);
    station(2,-.9,T('🎳 ბოულინგის თამაში','🎳 Play bowling'),()=>{close();$('friends').scrollIntoView?.({block:'center'})},5);
  },
  ()=>{ // billiards
    shell('#23343a','#10261f','#ffd24a');
    [[1.2,-5.2],[-4,-1.6],[4.6,-1]].forEach(([x,z],n)=>{
      for(const dx of[-1.5,1.5])for(const dz of[-.65,.65])box(x+dx,.45,z+dz,.22,.9,.22,'#4a2412');
      box(x,1,z,3.7,.3,1.95,'#6b3416');box(x,1.17,z,3.3,.06,1.6,'#0f8a5f');
      for(const dx of[-1.6,0,1.6])for(const dz of[-.77,.77])cyl(x+dx,1.19,z+dz,.13,.05,'#07100c');
      [['#f4f1ea',-1,0],['#eab308',.6,0],['#dc2626',.85,.16],['#1d4ed8',.85,-.16],['#111111',1.1,0]].forEach(([c,dx,dz])=>ball(x+dx,1.3,z+dz,.11,c));
      cyl(x,3.6,z,.5,.3,'#1f6f4a');cyl(x,3.42,z,.4,.06,'#fff3c4',1);box(x,5,z,.04,2.6,.04,'#222222');
      block(x,z,3.7,1.95);sign(x,2.3,z,T('მაგიდა ','Table ')+(n+1),'#ffd24a',.7);
      station(x,z+1.5,T('🎱 მაგიდა ','🎱 Table ')+(n+1),()=>CenterGames.open('pool',n),2.2);
    });
    for(const x of[5.6,6.1,6.6,7.1])box(x,2.6,-7.9,.1,3.4,.1,'#e0b978');box(6.35,1.6,-7.9,2,.2,.3,'#6b3416');plant(-8.2,1.6);plant(8.2,-6.8);
  },
  ()=>{ // darts
    shell('#3b2418','#2a1020','#45e0b0');
    [-1.6,2.2,6].forEach((x,n)=>{
      box(x,2.9,-7.95,2.8,3.4,.15,'#5a3519');
      [[1.05,'#111111'],[.9,'#dc2626'],[.78,'#efe6cf'],[.56,'#16a34a'],[.46,'#171717'],[.14,'#16a34a'],[.07,'#dc2626']].forEach(([r,c],i)=>scene.push({m:'cyl',M:[r,0,0,0,0,0,.05,0,0,r,0,0,x,2.9,-7.85+i*.012,1],c:hex(c),e:.5}));
      box(x,.02,-3.6,1.8,.03,.14,'#ffd24a',1);sign(x,5,-7.8,T('დაფა ','Board ')+(n+1),'#45e0b0',.75);
      station(x,-4,T('🎯 დაფა ','🎯 Board ')+(n+1),()=>CenterGames.open('darts',n),1.9);
    });
    sofa(-5.5,-1,'#178f7a',2.6);cyl(5.5,.6,-.6,.8,.1,'#e8c27a');cyl(5.5,.3,-.6,.1,.6,'#555555');block(5.5,-.6,1.4,1.4);plant(-8.2,1.6);plant(8.2,1.6);
  },
  ()=>{ // lounge
    shell('#4a2d3f','#2b1a3f','#ffb82e');
    box(3,.7,-5.8,7,1.4,.9,'#6b2f4a');box(3,1.45,-5.8,7.3,.12,1.1,'#f0d49a');block(3,-5.8,7,.9);
    for(let x=0;x<=6;x+=1.2){cyl(x,.55,-4.6,.3,.12,'#ffb82e');cyl(x,.28,-4.6,.07,.56,'#777777')}
    for(const y of[2.2,3.2]){box(3,y,-7.95,6.5,.1,.4,'#8a5a2a');for(let x=.2;x<6;x+=.45)cyl(x,y+.35,-7.9,.11,.6,['#16a34a','#dc2626','#eab308','#2563eb'][Math.round(x*7)%4],.4)}
    sign(3,4.5,-7.8,T('🍹 ბარი','🍹 BAR'),'#ffb82e',1.4);
    for(const[x,z]of[[-4.5,-3],[-4.5,.6]]){sofa(x,z-.9,'#c2416b');cyl(x,.55,z+.5,.75,.12,'#e8c27a');cyl(x,.27,z+.5,.09,.54,'#555555');ball(x+.2,.78,z+.5,.14,'#35c8ff',.6);block(x,z+.5,1.3,1.1)}
    sofa(5,-.6,'#3b6fd4');plant(-8.2,-6.8);plant(8.2,1.6);
  },
  ()=>{ // rooftop
    shell('#1d2038','#101330','#8b5cf6',true);
    for(let x=-9;x<=9;x+=1.5){const h=2+((x*37%7)+7)%7*.6;box(x,h/2-2,-11,1.3,h,1,'#14183a');for(let y=.3;y<h-2.5;y+=.7)box(x+((y*9|0)%2?.25:-.25),y,-10.45,.22,.25,.05,'#ffd978',1)}
    box(0,.6,-8.1,19,.1,.15,'#8b5cf6',1);for(let x=-9;x<=9;x+=1.2)box(x,.3,-8.1,.1,.6,.1,'#666a88');
    for(let i=0;i<60;i++)ball((i*7.31%24)-12,4+(i*3.17%7),-13,.04,'#ffffff',1);ball(6.5,8,-13,.7,'#fdf6d0',1);
    const C=['#e8347c','#35c8ff','#ffd24a','#45e0b0','#8b5cf6'];
    for(let i=0;i<8;i++)for(let j=0;j<4;j++){box(-4.2+i*1.2,.015,-4.6+j*1.2,1.12,.03,1.12,C[(i+j)%5],.5);fx.push({at:scene.length-1,i,j,C})}
    box(-7.4,.8,-6,2,1.6,1,'#22263f');cyl(-7.8,1.65,-6,.4,.08,'#111111');cyl(-7,1.65,-6,.4,.08,'#111111');block(-7.4,-6,2,1);
    sign(0,4,-8,T('🌃 საცეკვაო მოედანი','🌃 DANCE FLOOR'),'#c9b6ff',1.1);
    sofa(6.8,-.5,'#5b46d6',2.4);plant(-8.2,1.6);plant(8.2,-6.8);
  }];
function build(f){
  scene=[];signs=[];solids=[];stations=[];fx=[];actions.replaceChildren();shown=null;
  liftDoor();BUILD[f]();
}

// ---------- camera ----------
const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
let V=null,view={eye:[0,9,11],fx:0,fy:0,fz:1,tan:.5,asp:.5};
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function camera(asp){
  const at=[Math.max(-6.5,Math.min(6.5,cam.x)),1.2,cam.z*.45-2.3],eye=[at[0],9.6,at[2]+14.5],f=norm([at[0]-eye[0],at[1]-eye[1],at[2]-eye[2]]),s=norm(cross(f,[0,1,0])),u=cross(s,f),
    tan=Math.tan((asp<.8?32:24)*Math.PI/180),n=.5,far=60;
  view={eye,f,s,u,tan,asp};
  V=mul([1/(tan*asp),0,0,0,0,1/tan,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0],[s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-dot(s,eye),-dot(u,eye),dot(f,eye),1]);
}
function project(x,y,z,W,H){
  const d=[x-view.eye[0],y-view.eye[1],z-view.eye[2]],depth=dot(d,view.f);if(depth<1)return null;
  return[(dot(d,view.s)/(depth*view.tan*view.asp)+1)*W/2,(1-dot(d,view.u)/(depth*view.tan))*H/2,H/(2*view.tan*depth)];
}
// where a tap on the screen meets the floor
function floorPoint(px,py,W,H){
  const a=(px/W*2-1)*view.tan*view.asp,b=(1-py/H*2)*view.tan,d=[0,1,2].map(i=>view.f[i]+view.s[i]*a+view.u[i]*b);
  if(d[1]>-.05)return null;
  const k=-view.eye[1]/d[1];return[view.eye[0]+d[0]*k,view.eye[2]+d[2]*k];
}
const free=(x,z)=>!solids.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
lab.addEventListener('pointerdown',e=>{
  lift.hidden=true;
  const r=lab.getBoundingClientRect(),p=floorPoint(e.clientX-r.left,e.clientY-r.top,r.width,r.height),m=people.get(myId);
  if(!p||!m)return;
  m.tx=Math.max(-8,Math.min(8,p[0]));m.tz=Math.max(-7,Math.min(3,p[1]));m.emote=null;
  post('cMove',{x:m.tx,z:m.tz}).catch(say);
});
function walk(p,dt){
  const dx=p.tx-p.x,dz=p.tz-p.z,d=Math.hypot(dx,dz);if(d<.04)return;
  const k=Math.min(1,2.7*dt/d),nx=p.x+dx*k,nz=p.z+dz*k;
  if(free(nx,nz)||!free(p.x,p.z)){p.x=nx;p.z=nz} // slide along furniture, or walk round its side
  else if(Math.abs(dx)>.05&&free(nx,p.z))p.x=nx;
  else if(Math.abs(dz)>.05&&free(p.x,nz))p.z=nz;
  else{const side=p.side||=dx>0?1:-1;if(free(p.x+side*2.7*dt,p.z))p.x+=side*2.7*dt;else p.side=-side}
}

let shown=null;
function frame(now){
  if(!open)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;tick+=dt*60;
  const W=wrap.clientWidth,H=wrap.clientHeight,dpr=Math.min(devicePixelRatio||1,low?1:2);
  for(const c of[gcv,lab])if(c.width!==Math.round(W*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}else if(c.height!==Math.round(H*dpr))c.height=Math.round(H*dpr);
  for(const p of people.values())walk(p,dt);
  const m=people.get(myId);
  if(m){cam.x+=(m.x-cam.x)*Math.min(1,dt*5);cam.z+=(m.z-cam.z)*Math.min(1,dt*5)}
  camera(W/H);
  if(gl){
    gl.viewport(0,0,gcv.width,gcv.height);gl.clearColor(.043,.055,.12,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    for(const l of fx)scene[l.at].c=hex(l.C[(l.i+l.j+(tick/30|0))%5]);
    gl.useProgram(pr);gl.uniformMatrix4fv(uV,false,V);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
    for(const o of scene){const g=meshes[o.m];gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
      gl.uniformMatrix4fv(uM,false,o.M);gl.uniform3fv(uc,o.c);gl.uniform1f(ue,o.e);gl.drawArrays(gl.TRIANGLES,0,g.n)}
    // characters: the nearest twelve are drawn, you always
    const near=[...people.values()].sort((a,b)=>(b.id===myId)-(a.id===myId)||Math.hypot(a.x-cam.x,a.z-cam.z)-Math.hypot(b.x-cam.x,b.z-cam.z)).slice(0,12);
    for(const p of near){
      let c=chars.get(p.id);
      if(!c||c.kind!==p.ch){c={kind:p.ch,b:window.GirlBowler(gl,pr,p.ch)};chars.set(p.id,c)}
      let mood=null,k=0,time=0;
      if(p.emote){const ms=now-p.emote.at,len=EMOTES[p.emote.e][1];
        if(ms>len)p.emote=null;else{mood={pose:POSE[p.emote.e]};k=Math.min(1,ms/250,(len-ms)/250);time=ms*.06}}
      if(c.b.ready)c.b.draw(V,{ballX:100,wind:0,follow:0,at:[p.x,p.z],mood,k,time,now:tick});
    }
  }
  // names, signs and speech
  const g=lab.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';
  const write=(s,x,y,size,color,bg)=>{g.font=`700 ${size}px Outfit,system-ui,sans-serif`;const w=g.measureText(s).width;
    if(bg){g.fillStyle=bg;g.beginPath();g.roundRect?g.roundRect(x-w/2-8,y-size*.8,w+16,size*1.6,size*.6):g.rect(x-w/2-8,y-size*.8,w+16,size*1.6);g.fill()}
    else{g.lineWidth=4;g.strokeStyle='#000b';g.strokeText(s,x,y)}g.fillStyle=color;g.fillText(s,x,y)};
  for(const s of signs){const q=project(s.x,s.y,s.z,W,H);if(q)write(s.s,q[0],q[1],Math.max(9,Math.min(34,q[2]*.42*s.size)),s.color)}
  for(const p of people.values()){
    const q=project(p.x,4.05,p.z,W,H);if(!q)continue;
    write((p.voice?'🎙️ ':'')+p.name,q[0],q[1],13,p.id===myId?'#ffd24a':'#fff');
    if(p.bubble&&p.bubble.until>now){const s=p.bubble.text.length>34?p.bubble.text.slice(0,33)+'…':p.bubble.text;write(s,Math.max(90,Math.min(W-90,q[0])),q[1]-24,13,'#10142a','#fff')}
  }
  // the button for whatever you are standing next to
  const at=m&&stations.find(s=>Math.hypot(m.x-s.x,m.z-s.z)<s.r)||null;
  if(at!==shown){shown=at;actions.replaceChildren(...at?[el('button',{type:'button',className:'cmain',textContent:at.label,onclick:at.run})]:[])}
  // a row of shortcuts, so nobody has to walk to start playing
}
function shortcuts(){}

async function start(f=0){
  if(open)return;
  if(!gl)setupGL();
  open=true;root.hidden=false;$('lobby').hidden=true;last=performance.now();raf=requestAnimationFrame(frame);
  doors.classList.add('shut');door.textContent=FLOORS[f].icon+' '+f;
  try{await enter(f);await new Promise(ok=>setTimeout(ok,400));doors.classList.remove('shut')}
  catch(e){doors.classList.remove('shut');say(e)}
}
function close(){
  if(!open)return;open=false;Center.voice?.stop();cancelAnimationFrame(raf);listeners.gone();es?.close();es=null;post('cLeave').catch(()=>{});
  root.hidden=true;$('lobby').hidden=false;lift.hidden=chat.hidden=true;people.clear();
}
// a button in the main menu, and a lift button at the bowling table
$('solo').before(el('button',{type:'button',id:'centerbtn',textContent:T('🛗 Lucky Center','🛗 Lucky Center'),onclick:()=>start(0)}));
$('back').after(el('button',{type:'button',ariaLabel:T('ლიფტი','Lift'),textContent:'🛗',onclick:()=>{$('back').click();setTimeout(()=>start(0),150)}}));
if(invited!==null){$('msg').textContent=T('ჩაწერე სახელი და დააჭირე Lucky Center-ს','Type your name, then tap Lucky Center')}

return{T,post,say,people,hidden,chat,chatBtn,root,wrap,tables,listeners,go,start,close,emote:e=>post('cEmote',{e}).catch(say),get me(){return myId},toggleChat:()=>chatBtn.click(),
  debug:()=>({floor,space,people:[...people.values()],stations})};
})();

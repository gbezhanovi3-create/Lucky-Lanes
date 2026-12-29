// The billiard table and the dart board. The server owns the rules and the physics; this draws and aims.
window.CenterGames=(()=>{
const{T,post,say,wrap,tables,listeners}=Center;
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
document.head.append(el('style',{textContent:`
#cgame{position:absolute;inset:0;z-index:20;background:radial-gradient(circle at 50% 30%,#1d2b4a,#090c1a);display:flex;flex-direction:column;align-items:center;gap:6px;padding:calc(6px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px));box-sizing:border-box;text-align:center}
#cgame[hidden]{display:none}
#cghead{display:flex;width:100%;justify-content:space-between;align-items:center;gap:6px}
#cgscore{font-weight:700;line-height:1.35;min-height:38px}#cgstate{color:#ffd24a;font-weight:700;min-height:20px;font-size:14px}
#cgarea{flex:1;min-height:0;width:100%;display:flex;justify-content:center;align-items:center}
#cgarea canvas{touch-action:none;max-width:100%;max-height:100%}
#cgfoot{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:40px}
`}));
const title=el('b',{}),score=el('div',{id:'cgscore'}),state=el('div',{id:'cgstate'}),cv=el('canvas',{}),area=el('div',{id:'cgarea'},cv),foot=el('div',{id:'cgfoot'});
const box=el('div',{id:'cgame',hidden:true},el('div',{id:'cghead'},el('button',{type:'button',textContent:T('‹ ოთახში','‹ Room'),onclick:()=>leave()}),title,el('button',{type:'button',textContent:'💬',onclick:()=>Center.toggleChat()})),score,state,area,foot);
wrap.append(box);
let game=null,n=0,t=null,anim=null,drag=null,cue=null,raf=0,sent=false,fx=null,hitQueue=[];
const g=cv.getContext('2d');
const mine=()=>t?.players.some(p=>p.id===Center.me);
const myTurn=()=>{if(!t||t.over!==null||anim||sent)return false;const p=t.players[t.turn];
  return!!p&&(p.id===Center.me||t.mode==='solo'&&mine())&&(t.mode!=='online'||t.players.length===2)};

function open(kind,num){
  game=kind;n=num;t=tables.get(n)||null;anim=drag=cue=fx=null;sent=false;
  box.hidden=false;title.textContent=(kind==='pool'?T('🎱 მაგიდა ','🎱 Table '):T('🎯 დაფა ','🎯 Board '))+(n+1);
  size();draw();refresh();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
function leave(){
  if(mine())post('cStand').catch(()=>{});
  hide();
}
function hide(){box.hidden=true;game=null;cancelAnimationFrame(raf)}
function sit(mode){post('cSit',{n,mode}).then(v=>{t=v;tables.set(n,v);refresh()}).catch(say)}
function button(label,run,cls){return el('button',{type:'button',textContent:label,className:cls||'',onclick:run})}
function name(p){return p.id==='bot'?T('კომპიუტერი','Computer'):p.name}
function refresh(){
  if(!game)return;
  foot.replaceChildren();
  if(!t){
    score.textContent='';state.textContent=T('მაგიდა თავისუფალია. როგორ ვითამაშოთ?','This spot is free. How do you want to play?');
    foot.append(button(T('👥 ონლაინ','👥 Online'),()=>sit('online'),'cmain'),button(T('🤖 კომპიუტერთან','🤖 vs Computer'),()=>sit('bot')),button(T('📱 ორი ერთ ტელეფონზე','📱 Two, one phone'),()=>sit('solo')));
    return;
  }
  const rows=t.players.map((p,i)=>{
    const d=el('div',{},(t.over===null&&t.turn===i&&t.players.length>1?'▶ ':'')+name(p));
    if(game==='darts')d.append(' — '+t.score[i]);
    else if(t.groups[i])d.append(' — '+(t.groups[i]==='solid'?T('ერთფერი (1–7)','solids (1–7)'):T('ზოლიანი (9–15)','stripes (9–15)')));
    return d});
  score.replaceChildren(...rows);
  let s='';
  if(t.over!==null)s='🏆 '+name(t.players[t.over]||t.players[0])+T(' იგებს!',' wins!');
  else if(t.mode==='online'&&t.players.length<2)s=t.note==='left'?T('მოწინააღმდეგე გავიდა. ველოდებით ახალს…','Your rival left. Waiting for another…'):T('ველოდებით მეორე მოთამაშეს…','Waiting for a second player…');
  else if(myTurn())s=game==='pool'?(t.hand?T('თეთრი ბურთი გადააადგილე, მერე მოქაჩე','Drag the white ball, then pull to shoot'):T('მოქაჩე უკან და აუშვი','Pull back and release')):T('დაიჭირე, დაუმიზნე და აუშვი','Hold, aim and release');
  else s=name(t.players[t.turn]||t.players[0])+T(' თამაშობს…',' is playing…');
  if(t.note==='foul')s=T('ფოლი! ','Foul! ')+s;
  if(t.note==='bust')s=T('გადაცილება! ','Bust! ')+s;
  state.textContent=s;
  if(!mine()){
    if(t.mode==='online'&&t.players.length<2)foot.append(button(T('🙋 შევუერთდები','🙋 Join'),()=>sit('online'),'cmain'));
    else foot.append(el('span',{textContent:T('👀 უყურებ','👀 You are watching')}));
  }else if(t.over!==null)foot.append(button(T('თავიდან','Play again'),()=>post('cAgain',{n}).catch(say),'cmain'));
  for(const[e,icon]of[['clap','👏'],['cheer','🎉'],['dance','💃']])foot.append(button(icon,()=>Center.emote(e)));
}
listeners.table=v=>{
  if(!game||v.id!==n||v.game!==game){return}
  sent=false;
  if(v.frames){anim={frames:v.frames,at:performance.now(),next:v};refresh();return}
  if(v.hit){fx={hit:v.hit,at:performance.now()}}
  t=v;cue=null;if(anim)anim=null;refresh();
};
listeners.gone=id=>{if(id===undefined)hide();else if(id===n&&game){t=null;anim=null;refresh()}};

// ---------- drawing ----------
const COLORS=['#f6f3ea','#eab308','#1d4ed8','#dc2626','#6d28d9','#ea580c','#15803d','#7f1d1d','#111111'];
let K=1;
function size(){
  const W=area.clientWidth,H=area.clientHeight,[w,h]=game==='pool'?[116,216]:[240,300],k=Math.max(1,Math.min(W/w,H/h)),d=Math.min(devicePixelRatio||1,2);
  cv.style.width=w*k+'px';cv.style.height=h*k+'px';cv.width=Math.round(w*k*d);cv.height=Math.round(h*k*d);K=k*d;
}
addEventListener('resize',()=>{if(game)size()});
const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
function drawBall(x,y,i){
  circle(x+.6,y+.8,2.9,'#0006');
  circle(x,y,2.9,i>8?COLORS[0]:COLORS[i]);
  if(i>8){g.save();g.beginPath();g.arc(x,y,2.9,0,7);g.clip();g.fillStyle=COLORS[i-8];g.fillRect(x-3,y-1.6,6,3.2);g.restore()}
  if(i){circle(x,y,1.35,'#fff');g.fillStyle='#000';g.font='700 2px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(i,x,y+.1)}
  circle(x-.9,y-1,.7,'#fff8');
}
function balls(){
  if(anim){const k=Math.min(anim.frames.length-1,Math.floor((performance.now()-anim.at)/33.3)),f=anim.frames[k];
    const out=Array.from({length:16},(_,i)=>f[i*2]<0?null:[f[i*2],f[i*2+1]]);
    if(k===anim.frames.length-1){t=anim.next;tables.set(n,t);anim=null;refresh()}
    return out}
  if(!t)return null;
  const b=t.balls.slice();if(cue)b[0]=cue;return b;
}
function drawPool(){
  g.setTransform(K,0,0,K,8*K,8*K);
  g.fillStyle='#5b2c12';g.beginPath();g.roundRect?g.roundRect(-8,-8,116,216,8):g.rect(-8,-8,116,216);g.fill();
  g.fillStyle='#0b6b49';g.fillRect(-2.5,-2.5,105,205);g.fillStyle='#10875c';g.fillRect(0,0,100,200);
  g.strokeStyle='#fff3';g.lineWidth=.5;g.beginPath();g.moveTo(0,150);g.lineTo(100,150);g.stroke();
  for(const[x,y]of[[0,0],[100,0],[0,100],[100,100],[0,200],[100,200]])circle(x,y,y===100?4.6:5.4,'#04110b');
  const b=balls();
  if(!b){[[50,150,0],[50,62,1],[47,57,9],[53,57,2]].forEach(([x,y,i])=>drawBall(x,y,i));return}
  b.forEach((p,i)=>p&&drawBall(p[0],p[1],i));
  if(drag&&drag.aim&&b[0]){
    const[x,y]=b[0],a=drag.a,dx=Math.cos(a),dy=Math.sin(a);
    // guide: up to the first ball or cushion
    let len=230;
    for(let i=1;i<16;i++){const p=b[i];if(!p)continue;const along=(p[0]-x)*dx+(p[1]-y)*dy,off=Math.abs((p[0]-x)*dy-(p[1]-y)*dx);if(along>0&&off<5.8)len=Math.min(len,along-Math.sqrt(5.8*5.8-off*off))}
    if(dx>0)len=Math.min(len,(97.1-x)/dx);if(dx<0)len=Math.min(len,(2.9-x)/dx);if(dy>0)len=Math.min(len,(197.1-y)/dy);if(dy<0)len=Math.min(len,(2.9-y)/dy);
    g.strokeStyle='#fffc';g.lineWidth=.6;g.setLineDash([2,2]);g.beginPath();g.moveTo(x,y);g.lineTo(x+dx*len,y+dy*len);g.stroke();g.setLineDash([]);
    g.beginPath();g.arc(x+dx*len,y+dy*len,2.9,0,7);g.stroke();
    const back=5+drag.p*22;g.strokeStyle='#e0b978';g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(x-dx*back,y-dy*back);g.lineTo(x-dx*(back+62),y-dy*(back+62));g.stroke();
    g.fillStyle='#0008';g.fillRect(2,193,40,4);g.fillStyle=drag.p>.7?'#ff3b30':drag.p>.4?'#ffd24a':'#45e0b0';g.fillRect(2,193,40*drag.p,4);
  }
}
const BX=120,BY=125,BR=100;
function drawDarts(){
  g.setTransform(K,0,0,K,0,0);g.clearRect(0,0,240,300);
  circle(BX,BY,BR*1.18,'#111');
  const ring=(r0,r1,a0,a1,c)=>{g.fillStyle=c;g.beginPath();g.arc(BX,BY,BR*r1,a0,a1);g.arc(BX,BY,BR*r0,a1,a0,true);g.fill()};
  ORDER.forEach((v,i)=>{const a0=(i*18-99)*Math.PI/180,a1=a0+Math.PI/10,dark=i%2===0;
    ring(.12,1,a0,a1,dark?'#181818':'#efe6cf');ring(.56,.66,a0,a1,dark?'#c81e2b':'#15803d');ring(.9,1,a0,a1,dark?'#c81e2b':'#15803d');
    const m=a0+Math.PI/20;g.fillStyle='#fff';g.font='700 11px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(v,BX+Math.cos(m)*BR*1.09,BY+Math.sin(m)*BR*1.09)});
  circle(BX,BY,BR*.12,'#15803d');circle(BX,BY,BR*.05,'#c81e2b');
  for(const d of t?.darts||[]){const x=BX+d.x*BR,y=BY+d.y*BR,c=d.by?'#35c8ff':'#ffd24a';
    g.strokeStyle='#ddd';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+7,y+9);g.stroke();circle(x+9,y+12,4,c);circle(x,y,2.2,'#fff')}
  g.fillStyle='#fff';g.font='700 13px system-ui';g.textAlign='center';
  if(t?.darts?.length)g.fillText(t.darts.map(d=>d.label).join('  ·  '),120,262);
  if(t)g.fillText(T('301 — ზუსტად ნულზე დაასრულე','301 — finish exactly on zero'),120,288);
  if(fx&&performance.now()-fx.at<900){g.font='700 30px system-ui';g.fillStyle='#ffd24a';g.strokeStyle='#000';g.lineWidth=4;g.strokeText(fx.hit.label,120,125);g.fillText(fx.hit.label,120,125)}
  if(drag){const[x,y]=wobble();g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,9,0,7);g.moveTo(x-14,y);g.lineTo(x+14,y);g.moveTo(x,y-14);g.lineTo(x,y+14);g.stroke();circle(x,y,1.8,'#ff3b30')}
}
// the hand is never quite still: the sight drifts around the finger
const wobble=()=>{const s=(performance.now()-drag.at)/1000,r=7+Math.max(0,s-2.5)*3;return[drag.x+Math.sin(s*3.7)*r,drag.y+Math.cos(s*4.9)*r*.8]};
function draw(){if(game==='pool')drawPool();else drawDarts()}
function loop(){if(!game)return;raf=requestAnimationFrame(loop);if(area.clientWidth&&!cv.width)size();draw()}

// ---------- aiming ----------
const point=e=>{const r=cv.getBoundingClientRect(),w=game==='pool'?116:240,off=game==='pool'?8:0;return[(e.clientX-r.left)*w/r.width-off,(e.clientY-r.top)*w/r.width-off]};
cv.addEventListener('pointerdown',e=>{
  if(!myTurn())return;cv.setPointerCapture(e.pointerId);
  const[x,y]=point(e);
  if(game==='darts'){drag={x,y:y-45,at:performance.now()};return} // the sight sits above the finger
  const b=cue||t.balls[0];
  drag={sx:x,sy:y,move:t.hand&&Math.hypot(x-b[0],y-b[1])<9,a:0,p:0,aim:false};
});
cv.addEventListener('pointermove',e=>{
  if(!drag)return;const[x,y]=point(e);
  if(game==='darts'){drag.x=x;drag.y=y-45;return}
  if(drag.move){const c=[Math.max(3,Math.min(97,x)),Math.max(3,Math.min(197,y))];if(t.balls.every((p,i)=>!i||!p||Math.hypot(p[0]-c[0],p[1]-c[1])>6))cue=c;return}
  const dx=drag.sx-x,dy=drag.sy-y,d=Math.hypot(dx,dy);
  drag.aim=d>3;drag.a=Math.atan2(dy,dx);drag.p=Math.min(1,d/55);
});
cv.addEventListener('pointerup',()=>{
  const d=drag;drag=null;if(!d||!myTurn())return;
  if(game==='darts'){drag=d;const[x,y]=wobble();drag=null;sent=true;post('cDart',{n,x:(x-BX)/BR,y:(y-BY)/BR}).catch(e=>{sent=false;say(e)});return}
  if(!d.aim||d.p<.06)return;
  sent=true;post('cShot',{n,a:d.a,p:d.p,...(cue?{cx:cue[0],cy:cue[1]}:{})}).catch(e=>{sent=false;say(e)});
});
cv.addEventListener('pointercancel',()=>drag=null);
return{open,close:leave};
})();

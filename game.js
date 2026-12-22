
const $=id=>document.getElementById(id),g=$('c').getContext('2d');
g.scale(3,3);
let token,me,state,es,phase='idle',t=0,x=100,a=0,frames=null,f=0,hold=0,drop=1,clock=0,party=0,word='',bits=[],fall=[];
const rack=()=>{const p=[[100,350,0]];for(let r=0;r<4;r++)for(let i=0;i<=r;i++)p.push([100+(i-r/2)*32,118-r*28,0]);return p};
let shown=rack();
let wind=0,follow=0,zoom=1,trail=[],sparks=[],coins=[],bank=500;
function who(){return state?.players.find(p=>p.id===(frames?state.by:state.turn))}
function reset(){const st=state?.players.find(p=>p.id===state.turn)?.standing;shown=rack().map((o,i)=>i&&st&&!st.includes(i-1)?[-999,-999,0]:o);fall=[];drop=1;trail=[]}
function burst(x,y,n,c){for(let i=0;i<n;i++)sparks.push({x,y,vx:Math.random()*4-2,vy:Math.random()*4-2.5,life:25+Math.random()*20,c:c||`hsl(${Math.random()*360},95%,65%)`})}
async function api(path,data){
  const res=await fetch('/api/'+path,{method:'POST',body:JSON.stringify({token,...data})}),j=await res.json();
  if(!res.ok){if(/sign in/.test(j.error))token=null;$('msg').textContent=j.error;throw j.error}
  return j;
}
async function enter(opts){
  $('msg').textContent='Connecting…';
  if(!token){const u=await api('login',{name:$('name').value});token=u.token;me=u.id}
  await api('join',{...opts,g:$('gender').value,skin:+$('skin').value,lefty:!!$('hand').value});
  $('msg').textContent='Play chips only. No real money.';
  $('lobby').hidden=true;$('game').hidden=false;
  frames=null;phase='idle';hold=party=0;reset();es?.close();
  es=new EventSource('/events?token='+token);
  es.onmessage=e=>{state=JSON.parse(e.data);if(state.frames){reset();shown=rack();drop=0;frames=state.frames;f=0;hold=0;wind=48;party=0;phase='idle'}render()};
}
$('solo').onclick=()=>enter({bot:true});
$('friends').onclick=()=>$('online').hidden=!$('online').hidden;
$('create').onclick=()=>enter({});
$('quick').onclick=()=>enter({open:true});
$('join').onclick=()=>$('code').value.trim()?enter({code:$('code').value}):$('msg').textContent='Enter a room code.';
$('back').onclick=()=>{wind=follow=party=0;coins=[];sparks=[];es?.close();es=null;state=null;frames=null;phase='idle';$('game').hidden=true;$('lobby').hidden=false;api('leave').catch(()=>{})};
function list(id,rows){$(id).replaceChildren(...rows.map(s=>Object.assign(document.createElement('div'),{textContent:s})))}
function render(){
  if(!state)return;
  const mine=state.turn===me;
  if(!mine)phase='idle';
  $('room').textContent=state.code;
  list('players',state.players.map(p=>(p.id===state.turn?'▶ ':'')+p.name+(p.id===me?' (you)':'')+': '+p.chips+' chips, profit '+p.net));
  list('log',state.log.map(h=>h.name+': '+h.n+' pins, bet '+h.bet+', won '+h.win));
  list('top',state.top.map(p=>p.name+': '+p.net));
  $('go').disabled=!mine||!!frames;
  $('go').textContent=frames?'Rolling…':!mine?'Waiting for turn':{idle:'Start throw',pos:'Lock position',ang:'Throw!'}[phase];
}
$('go').onclick=()=>{
  if(phase==='idle'){phase='pos';t=0;a=0;hold=party=0;reset();drop=0}
  else if(phase==='pos'){phase='ang';t=0}
  else{phase='idle';const s=$('stake').value;api('throw',{x,a,stake:s==='all'?s:+s,target:+$('target').value}).catch(()=>{})}
  render();
};
function celebrate(){
  const h=state?.log[0];if(!h)return;
  const mine=state.players.find(p=>p.id===me);
  if(mine&&h.name===mine.name&&h.win)coins=Array.from({length:18},(_,i)=>({t:-i*.07,x:60+Math.random()*80,y:110+Math.random()*40}));
  const ev=state.ev;if(!ev&&!h.win)return;
  word=ev||'WIN +'+h.win;
  party=150;navigator.vibrate?.(h.n===10?[100,60,200]:60);if(ev==='GUTTER')return;
  bits=Array.from({length:/STRIKE|TURKEY/.test(ev)?120:30},()=>({x:100,y:150,vx:Math.random()*5-2.5,vy:-Math.random()*5,c:`hsl(${Math.random()*360},95%,60%)`}));
}
function tick(){
  clock++;
  const speed=$('stake').value==='all'?1.8:1;
  if(phase==='pos'){t+=speed;x=100+Math.sin(t/28)*65;shown[0]=[x,350,0]}
  if(phase==='ang'){t+=speed;a=Math.sin(t/24)*.24}
  if(frames){
    const i=Math.floor(f),k=f-i,p=frames[i],q=frames[i+1]||p;
    shown=p.map((o,n)=>[o[0]+(q[n][0]-o[0])*k,o[1]+(q[n][1]-o[1])*k,o[2]]);
    const slow=/STRIKE|TURKEY/.test(state.ev)&&fall.length;
    if(wind){if(!--wind)follow=30}else f+=slow?1/9:1/3;
    if(f>=frames.length){frames=null;hold=110;celebrate();render()}
  }else if(hold&&!--hold)reset();
  shown.forEach((o,i)=>{if(!o[2])return;if(fall[i]===undefined){const[X,Y]=P(o[0],o[1]);burst(X,Y-12,9,'#ffe9a0')}fall[i]=Math.min(1,(fall[i]||0)+.03)});
  if(follow)follow--;
  if(party&&party%22===0&&/STRIKE|TURKEY/.test(word))burst(30+Math.random()*140,50+Math.random()*120,35);
  sparks.forEach(s=>{s.x+=s.vx;s.y+=s.vy;s.vy+=.08;s.life--});sparks=sparks.filter(s=>s.life>0);
  coins.forEach(c=>c.t+=.022);coins=coins.filter(c=>c.t<1);
  const me_=state?.players.find(p=>p.id===me);if(me_&&!frames)bank+=(me_.chips-bank)*.08;
  drop=Math.max(0,drop-.018);
  if(party){party--;bits.forEach(b=>{b.x+=b.vx;b.y+=b.vy;b.vy+=.11})}
}
function P(x,y){const s=480/(640-y);return[100+(x-100)*s*.72,-92+255*s,s*.72]}
function oval(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()}
function quad(x1,x2,c){g.fillStyle=c;g.beginPath();[P(x1,-20),P(x2,-20),P(x2,400),P(x1,400)].forEach(p=>g.lineTo(p[0],p[1]));g.fill()}
function glow(c,b){g.shadowColor=c;g.shadowBlur=b}
function scene(){
  g.fillStyle='#090b19';g.fillRect(0,0,200,380);
  for(const lx of[30,100,170]){const r=g.createRadialGradient(lx,0,2,lx,60,110);r.addColorStop(0,'#ffe9b044');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,200,200)}
  for(let i=0;i<14;i++){const on=(i+Math.floor(clock/(party?4:20)))%3===0,c=`hsl(${i*26+(party?clock*8:0)},95%,${on?70:35}%)`;glow(c,on?18:5);oval(8+i*14.2,16,3,3,c)}
  quad(-14,214,'#232a4d');quad(0,200,'#05060d');
  const w=g.createLinearGradient(0,90,0,380);w.addColorStop(0,'#8a5a2b');w.addColorStop(.35,'#e0ae62');w.addColorStop(1,'#b57c3a');
  quad(18,182,w);
  for(let i=34;i<180;i+=16)quad(i,i+.7,'#6b401c55');
  quad(70,90,'#ffffff14');quad(108,116,'#ffffff1c');
  glow('#35d6ff',10);quad(-3,1,'#35d6ff');quad(199,203,'#35d6ff');glow('#000',0);
  for(let i=-2;i<3;i++){const[X,Y]=P(100+i*26,240+Math.abs(i)*12);g.fillStyle='#6b3d18';g.beginPath();g.moveTo(X,Y-9);g.lineTo(X+3,Y+4);g.lineTo(X-3,Y+4);g.fill()}
}
function pin(ox,oy,i){
  const[X,Y,s]=P(ox,oy),d=fall[i]||0,n=fall[i]?0:Math.max(0,drop-i*.012),lift=n*n*90+Math.sin(d*Math.PI)*34;
  oval(X,Y,(9+d*6)*s,3.5*s,'#0007');
  g.save();g.translate(X,Y-lift-d*4*s);g.rotate((ox<100?-1:1)*d*(Math.PI*2+1.5));g.scale(s,s);
  const w=g.createLinearGradient(-8,0,8,0);w.addColorStop(0,'#8f93ad');w.addColorStop(.35,'#fff');w.addColorStop(1,'#777b99');
  oval(0,-13,8,13,w);oval(0,-28,3.8,9,w);oval(0,-36,5.5,6.5,w);
  oval(0,-28,4,1.5,'#d81f55');oval(0,-24.5,4.6,1.3,'#d81f55');oval(-2,-17,1.5,5,'#fff');
  g.restore();
}
function ball(ox,oy){
  const[X,Y,s]=P(ox,oy),r=15*s,cy=Y-r;
  oval(X,Y,r*1.1,r*.35,'#0008');
  const w=g.createRadialGradient(X-r*.4,cy-r*.4,1,X,cy,r);w.addColorStop(0,'#c8b8ff');w.addColorStop(.35,'#6a55e0');w.addColorStop(1,'#140a3d');
  glow('#6a55e0',frames?14:4);oval(X,cy,r,r,w);glow('#000',0);
  const roll=frames?f*1.1:0;
  for(const[dx,o]of[[-.3,0],[.12,-.15],[0,.4]]){const q=Math.cos(roll+o);if(q>0)oval(X+dx*r,cy-Math.sin(roll+o)*r*.7,r*.11,r*.11*q,'#05030f')}
}
function hand(X,Y,r,alpha){
  const u=who();if(!u||$('style').value==='ball')return;
  const fem=u.g==='f',k=fem?.82:1,skin=['#ffd9bd','#eab08a','#c28560','#86543a'][u.skin??1],glove=fem?'#ff4fa0':'#1f7bff';
  g.save();g.globalAlpha=alpha;g.translate(X,Y);if(u.lefty)g.scale(-1,1);
  g.lineCap='round';g.lineJoin='round';
  const curve=(c,w,p)=>{g.strokeStyle=c;g.lineWidth=w*r*k;g.beginPath();g.moveTo(p[0]*r,p[1]*r);g.quadraticCurveTo(p[2]*r,p[3]*r,p[4]*r,p[5]*r);g.stroke()};
  curve(skin,1.15,[3.4,5,2.2,2.6,1.15,1.35]);
  curve(glove,1.2,[1.45,1.75,.9,1.1,.45,.85]);
  for(const p of[[.45,.95,1.25,.5,1,-.15],[.2,1,1,.55,.72,-.05],[-.05,1.05,.6,.7,.45,.15]]){
    curve(skin,.34,p);if(fem)oval(p[4]*r,p[5]*r,r*.09,r*.14,'#d5105a')}
  curve(skin,.4,[.2,1.15,-.8,1,-.95,.15]);if(fem)oval(-.95*r,.15*r,r*.1,r*.15,'#d5105a');
  curve(glove,.9,[.8,1.05,.35,1.1,-.1,.95]);curve(glove,.48,[.4,1.1,-.4,1.1,-.7,.75]);
  curve('#0d1230',.22,[1.95,1.65,1.55,2,1.1,2.1]);curve('#fff9',.08,[1.05,.9,.7,.65,.2,.8]);
  g.restore();
}
function swing(){
  const[X,Y,s]=P(shown[0][0],shown[0][1]),r=15*s,cy=Y-r;
  if(wind){
    const p=1-wind/48,dy=Math.sin(p*Math.PI)*48,dx=Math.sin(p*Math.PI)*14,k=1+Math.sin(p*Math.PI)*.25;
    const w=g.createRadialGradient(X+dx-8,cy+dy-8,1,X+dx,cy+dy,r*k);w.addColorStop(0,'#c8b8ff');w.addColorStop(.35,'#6a55e0');w.addColorStop(1,'#140a3d');
    oval(X+dx,cy+dy,r*k,r*k,w);hand(X+dx,cy+dy,r*k,1);
  }else if(!frames&&!hold&&state){hand(X,cy,r,1);
  }else if(follow){const p=1-follow/30;hand(X+p*8,cy-p*70,r*(1-p*.3),1-p)}
}
function totals(r){const out=[];let i=0,sum=0;for(let f=0;f<10;f++){
  const t=r.slice(i,i+3),strike=t[0]===10,spare=!strike&&t[0]+t[1]===10,need=strike||spare?3:2;
  const m=(v,prev)=>v===undefined?'':prev!==undefined&&prev<10&&prev+v===10?'/':v===10?'X':v||'-';
  let marks;
  if(f<9){marks=strike?'X':m(t[0])+''+m(t[1],t[0])}
  else marks=m(t[0])+''+m(t[1],t[0]===10?undefined:t[0])+m(t[2],t[0]===10&&t[1]<10?t[1]:undefined);
  let total='';if(t.length>=need||(f===9&&t.length===2&&!strike&&!spare)){sum+=t.slice(0,need).reduce((a,b)=>a+b,0);total=sum}
  out.push([marks,total]);i+=strike?1:2}return out}
function board(){
  g.fillStyle='#555d80';g.fillRect(50,0,3,26);g.fillRect(147,0,3,26);
  g.fillStyle='#02040c';g.fillRect(3,24,194,64);g.strokeStyle='#35d6ff';g.lineWidth=1.5;g.strokeRect(3,24,194,64);
  if(!state)return;
  const all=state.players,cur=who()||all[0],two=all.length>2?[cur,all[(all.indexOf(cur)+1)%all.length]]:[...all].sort((a,b)=>a.g<b.g?1:-1);
  two.forEach((u,n)=>{
    const y=27+n*30,on=u===cur,c=u.g==='f'?'#ff6bb5':'#4aa8ff';
    if(on){g.fillStyle=c+'44';g.fillRect(5,y,190,28)}
    g.fillStyle=c;g.textAlign='center';g.font='bold 13px system-ui';g.fillText(u.g==='f'?'♀':'♂',13,y+14);
    g.font='5px system-ui';g.fillText(u.name.slice(0,6),13,y+24);
    totals(u.rolls||[]).forEach(([mk,tot],f)=>{const X=23+f*17;
      g.strokeStyle='#ffffff33';g.lineWidth=.5;g.strokeRect(X,y+2,17,24);
      g.fillStyle='#fff';g.font='bold 7px system-ui';if(!(frames&&on))g.fillText(mk,X+8.5,y+11);
      g.fillStyle='#ffe45c';if(!(frames&&on))g.fillText(tot,X+8.5,y+22)});
  });
  if(party&&clock%20<14){g.fillStyle='#000d';g.fillRect(20,40,160,32);g.fillStyle='#ffe45c';g.font='900 22px system-ui';g.textAlign='center';g.fillText(word,100,64)}
}
function draw(){
  const rolling=frames&&!wind,aim=rolling?1+.55*Math.min(1,Math.max(0,(350-shown[0][1])/230)):party?1.3:1;
  zoom+=(aim-zoom)*.06;
  g.save();g.translate(100,135);g.scale(zoom,zoom);g.translate(-100,-135);
  scene();
  if(phase==='ang'){const p=P(x,350),q=P(x+Math.sin(a)*240,350-Math.cos(a)*240);g.strokeStyle='#fff';g.lineWidth=1.5;g.setLineDash([5,5]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();g.setLineDash([])}
  shown.map((o,i)=>[...o,i]).sort((p,q)=>p[1]-q[1]).forEach(([ox,oy,,i])=>{
    if(i){if(!(hold&&hold<55&&fall[i]&&oy<150-hold*2.6))pin(ox,oy,i);return}
    if(wind)return;
    if(rolling){const[X,Y,s]=P(ox,oy);trail.push([X,Y-15*s,15*s]);if(trail.length>12)trail.shift();
      trail.forEach(([tx,ty,tr],n)=>oval(tx,ty,tr*n/13,tr*n/13,`rgba(120,170,255,${n/40})`))}
    ball(ox,oy);
  });
  swing();
  if(hold&&hold<55){const[X,Y,s]=P(100,150-hold*2.6);glow('#35d6ff',10);g.fillStyle='#7983c4';g.fillRect(X-85*s,Y-14*s,170*s,9*s);g.fillRect(X-3,40,6,Y-52*s);glow('#000',0)}
  sparks.forEach(s=>oval(s.x,s.y,1.6,1.6,s.c));
  if(drop>.05){const y=70+Math.sin(drop*Math.PI)*22;glow('#35d6ff',8);g.fillStyle='#515b8f';g.fillRect(48,y,104,9);glow('#000',0)}
  g.restore();
  board();g.textAlign='center';
  coins.forEach(c=>{if(c.t<0)return;const k=c.t*c.t,X=c.x+(30-c.x)*k,Y=c.y+(362-c.y)*k-Math.sin(c.t*Math.PI)*50,w=Math.abs(Math.cos(c.t*14))*6+1;oval(X,Y,w,7,'#c98a00');oval(X,Y,w*.7,5,'#ffd94a')});
  g.fillStyle='#000a';g.fillRect(6,353,78,20);g.fillStyle='#ffe45c';g.font='bold 11px system-ui';g.textAlign='left';g.fillText('Chips '+Math.round(bank),12,367);g.textAlign='center';
  if(party){
    if(clock%16<8){g.fillStyle='#ffffff18';g.fillRect(0,0,200,380)}
    bits.forEach(b=>{g.fillStyle=b.c;g.fillRect(b.x,b.y,3,5)});
  }
}
let last=0,acc=0;
function loop(now){acc+=Math.min(now-last,100);last=now;while(acc>=16){tick();acc-=16}draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);

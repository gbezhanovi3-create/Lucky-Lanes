// Character emotions: a portrait that reacts to every throw.
(()=>{
const cv=document.createElement('canvas');cv.width=cv.height=240;
cv.style.cssText='position:fixed;left:8px;bottom:14%;width:96px;height:96px;z-index:5;pointer-events:none;display:none';
document.body.append(cv);
const g=cv.getContext('2d'),SKIN=['#f6cfae','#dfa878','#b67a4e','#7a4a2e'];
const TEXT={strike:'ვაუ!!! 🔥',spare:'ყოჩაღ! 😎',good:'კარგია!',meh:'ეჰ…',gutter:'ოოო არა!',wait:'აბა, აბა…',win:'მოვიგე! 🏆',lose:'წავაგე…'};
let mood='',until=0,who_=null,rolling=null,wasOver=false;
const show=(m,u,ms)=>{mood=m;who_=u;until=performance.now()+ms};
function line(pts,w=6,c='#2a1a14'){g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(pts[0],pts[1]);g.quadraticCurveTo(...pts.slice(2));g.stroke()}
function dot(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()}
function draw(t){
  const mine=who_.id===me,fem=(mine?$('gender').value:who_.g)==='f',skin=SKIN[mine?+$('skin').value:who_.skin??1]||SKIN[1];
  const happy=/strike|spare|good|win/.test(mood),sad=/gutter|lose/.test(mood),big=/strike|win/.test(mood);
  g.clearRect(0,0,240,240);g.save();
  g.translate(0,big?-Math.abs(Math.sin(t/130))*18:sad?10+Math.sin(t/400)*3:Math.sin(t/300)*3);
  const hair=fem?'#5a2d1c':'#231812';
  if(fem)dot(120,122,78,88,hair);
  dot(120,212,62,34,fem?'#ff6bb5':'#4aa8ff');
  dot(120,118,60,66,skin);dot(120,70,64,32,hair);
  for(const x of[96,144]){
    if(mood==='strike'){g.font='34px system-ui';g.textAlign='center';g.fillText('⭐',x,121)}
    else if(happy&&(mood!=='spare'||x>120))line([x-12,112,x,96,x+12,112]);
    else{dot(x,110,12,mood==='wait'?15:11,'#fff');dot(x+(mood==='wait'?Math.sin(t/250)*4:0),112,6,6,'#2a1a14')}
    const d=x<120?1:-1;
    line([x-14,sad?94:86,x,sad?88:80,x+14,sad?94-d*14:86],5,hair);
    if(happy)dot(x-d*8,132,10,6,'#ff5a6e55');
    if(mood==='gutter'||mood==='lose')dot(x,126+(t/6+(x<120?0:25))%50,4,7,'#6fd0ff');
  }
  if(big){dot(120,148,24,18,'#5a1620');dot(120,156,14,8,'#ff6b7a')}
  else if(happy)line([96,144,120,170,144,144]);
  else if(sad)line([98,162,120,138,142,162]);
  else if(mood==='wait')dot(120,154,9,11,'#5a1620');
  else line([100,154,120,150,142,150]);
  if(mood==='gutter'){dot(160,88,20,26,skin);for(let i=0;i<4;i++)line([148+i*8,80,146+i*8,62,148+i*8,54],7,skin)} // facepalm
  if(big)for(const x of[30,210]){const y=120-Math.abs(Math.sin(t/130))*30;line([x<120?70:170,200,x,190,x,y],14,skin);dot(x,y,15,15,skin)} // raised fists
  g.restore();
  g.font='bold 27px system-ui';g.textAlign='center';g.lineWidth=7;g.strokeStyle='#161b36';g.strokeText(TEXT[mood],120,30,232);g.fillStyle='#ffe45c';g.fillText(TEXT[mood],120,30,232);
}
function loop(t){
  requestAnimationFrame(loop);
  if(!state||$('game').hidden){cv.style.display='none';rolling=null;mood='';wasOver=false;return}
  const player=id=>state.players.find(p=>p.id===id);
  if(frames){
    const u=player(state.by);rolling={u,ev:state.ev||'',last:frames[frames.length-1],start:frames[0]};
    if(u&&mood!=='wait')show('wait',u,1e6);
  }else if(rolling){
    const{u,ev,last,start}=rolling;rolling=null;
    const n=last.filter((p,i)=>i&&p[2]&&!start[i]?.[2]).length;
    if(u)show(/STRIKE|TURKEY/.test(ev)?'strike':/SPARE/.test(ev)?'spare':/GUTTER/.test(ev)||!n?'gutter':n>=7?'good':'meh',u,3200);
  }
  if(state.over&&!wasOver&&!frames&&player(me)){wasOver=true;show(state.over.scores?.[0]?.id===me?'win':'lose',player(me),6000)}
  if(!state.over)wasOver=false;
  const on=mood&&who_&&t<until;cv.style.display=on?'block':'none';if(on)draw(t);
}
requestAnimationFrame(loop);
})();

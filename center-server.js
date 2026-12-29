// Lucky Center: floors reached by lift, people walking about, chat, and the billiard and darts tables.
// Kept apart from bowling: it uses u.cres / u.floor, bowling uses u.res / u.room.
const crypto=require('crypto');
const FLOORS=6,TABLES={2:'pool',3:'darts'},CAP=20;
const members=new Set(),tables=new Map(); // tables: "space|floor|n"
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const here=(space,floor)=>[...members].filter(u=>u.space===space&&u.floor===floor);
const emit=(u,ev,data)=>u.cres?.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`);
const cast=(space,floor,ev,data)=>here(space,floor).forEach(u=>emit(u,ev,data));
const person=u=>({id:u.id,name:u.name,g:u.g,ch:u.ch,x:u.x,z:u.z,voice:!!u.voice});

// ---------- voice: the sound goes straight between phones (WebRTC); the server only introduces them ----------
const VOICE_CAP=8; // every phone sends to every other one, so a floor's voice group stays small
function ice(){
  const{TURN_URL,TURN_USER,TURN_PASS,TURN_ONLY}=process.env;
  const iceServers=[{urls:'stun:stun.l.google.com:19302'}];
  if(TURN_URL)iceServers.push({urls:TURN_URL,username:TURN_USER,credential:TURN_PASS});
  return{iceServers,...(TURN_URL&&TURN_ONLY?{iceTransportPolicy:'relay'}:{})}; // relay only: players never see each other's IP
}

// ---------- billiards: table 100 x 200, ball radius 2.9 ----------
const R=2.9,POCKETS=[[0,0],[100,0],[0,100],[100,100],[0,200],[100,200]];
function rack(){
  const balls=Array(16).fill(null);balls[0]=[50,150];
  const order=[1,9,2,10,8,3,11,4,12,5,13,6,14,7,15];let i=0;
  for(let row=0;row<5;row++)for(let k=0;k<=row;k++)balls[order[i++]]=[50+(k-row/2)*(R*2+.1),62-row*(R*1.75+.1)];
  return balls;
}
function strike(balls,angle,power){
  const b=balls.map(p=>p&&{x:p[0],y:p[1],vx:0,vy:0});
  const v=1+clamp(power,0,1)*5.2;b[0].vx=Math.cos(angle)*v;b[0].vy=Math.sin(angle)*v;
  const frames=[],potted=[];let first=null;
  const snap=()=>frames.push(b.flatMap(o=>o?[Math.round(o.x*10)/10,Math.round(o.y*10)/10]:[-9,-9]));
  for(let t=0;t<900;t++){
    for(let s=0;s<4;s++){
      for(let i=0;i<16;i++){const o=b[i];if(!o)continue;o.x+=o.vx/4;o.y+=o.vy/4;
        if(POCKETS.some(([px,py])=>Math.hypot(o.x-px,o.y-py)<(py===100?6:7.6))){b[i]=null;potted.push(i);continue}
        if(o.x<R){o.x=R;o.vx=Math.abs(o.vx)*.82}if(o.x>100-R){o.x=100-R;o.vx=-Math.abs(o.vx)*.82}
        if(o.y<R){o.y=R;o.vy=Math.abs(o.vy)*.82}if(o.y>200-R){o.y=200-R;o.vy=-Math.abs(o.vy)*.82}}
      for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){const p=b[i],q=b[j];if(!p||!q)continue;
        let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);if(d>=R*2||!d)continue;
        if(!i&&first===null)first=j;
        dx/=d;dy/=d;const o=(R*2-d)/2;p.x-=dx*o;p.y-=dy*o;q.x+=dx*o;q.y+=dy*o;
        const k=(p.vx-q.vx)*dx+(p.vy-q.vy)*dy;if(k<=0)continue;
        p.vx-=k*dx*.98;p.vy-=k*dy*.98;q.vx+=k*dx*.98;q.vy+=k*dy*.98}
    }
    let moving=false;
    for(const o of b){if(!o)continue;const s=Math.hypot(o.vx,o.vy);if(!s)continue;
      const n=Math.max(0,s*.992-.016);o.vx*=n/s;o.vy*=n/s;if(n)moving=true}
    if(t%2===0)snap();
    if(!moving)break;
  }
  snap();
  return{frames,potted,first,balls:b.map(o=>o&&[o.x,o.y])};
}
const groupOf=i=>i>0&&i<8?'solid':i>8?'stripe':null;
const left=(balls,g)=>balls.some((p,i)=>p&&groupOf(i)===g);
const free=(balls,x,y)=>balls.every((p,i)=>!i||!p||Math.hypot(p[0]-x,p[1]-y)>R*2+.2);
function spot(balls,x,y){for(let k=0;k<200;k++){const yy=clamp(y+(k%2?1:-1)*Math.ceil(k/2)*2,R,200-R);if(free(balls,x,yy))return[x,yy]}return[x,y]}
function poolTurn(t,angle,power){
  const me=t.turn,mine=t.groups[me],balls0=t.balls,wasBreak=t.breaking;t.breaking=false;t.hand=false;
  const cleared=!!mine&&!left(balls0,mine);
  const s=strike(balls0,angle,power);t.balls=s.balls;
  const foul=s.potted.includes(0)||s.first===null||(mine?(cleared?s.first!==8:groupOf(s.first)!==mine):s.first===8&&!wasBreak);
  let again=false;t.note='';
  if(s.potted.includes(8)){
    if(wasBreak){t.balls[8]=spot(t.balls,50,62-7)}
    else{t.over=cleared&&!foul?me:1-me;t.note='eight'}
  }
  if(t.over===null){
    let g=t.groups[me];
    const own=s.potted.filter(i=>groupOf(i));
    if(!g&&own.length&&!foul&&!wasBreak){g=groupOf(own[0]);t.groups[me]=g;t.groups[1-me]=g==='solid'?'stripe':'solid'}
    again=!foul&&(g?own.some(i=>groupOf(i)===g):own.length>0);
    if(foul){t.hand=true;t.note='foul'}
    if(!t.balls[0])t.balls[0]=spot(t.balls,50,150);
    if(!again)t.turn=1-me;
  }else if(!t.balls[0])t.balls[0]=spot(t.balls,50,150);
  return{frames:s.frames,potted:s.potted};
}
// the computer: the easiest straight line from cue to a ball to a pocket
function clear(balls,a,b,skip){
  const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1;
  return balls.every((p,i)=>{if(!p||skip.includes(i))return true;const k=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L,0,1);return Math.hypot(a[0]+dx*k-p[0],a[1]+dy*k-p[1])>R*2-.3});
}
function poolBot(t){
  const g=t.groups[t.turn],balls=t.balls,cue=balls[0];
  let targets=balls.map((p,i)=>i).filter(i=>i&&balls[i]&&i!==8&&(!g||groupOf(i)===g));
  if(!targets.length)targets=[8];
  let best=null;
  for(const i of targets)for(const k of POCKETS){
    const b=balls[i],d=Math.hypot(k[0]-b[0],k[1]-b[1]),ux=(k[0]-b[0])/d,uy=(k[1]-b[1])/d,ghost=[b[0]-ux*R*2,b[1]-uy*R*2];
    const e=Math.hypot(ghost[0]-cue[0],ghost[1]-cue[1])||1,cut=((ghost[0]-cue[0])*ux+(ghost[1]-cue[1])*uy)/e;
    if(cut<.3||!clear(balls,cue,ghost,[0,i])||!clear(balls,b,k,[0,i]))continue;
    const score=cut*cut/(1+(d+e)/90);
    if(!best||score>best.score)best={score,a:Math.atan2(ghost[1]-cue[1],ghost[0]-cue[0]),p:clamp((d+e)/(260*cut)+.12,.2,.85)};
  }
  const noise=(Math.random()+Math.random()-1)*.025;
  if(t.breaking)return[-Math.PI/2+noise,1];
  if(best)return[best.a+noise,best.p];
  const b=balls[targets[0]];return[Math.atan2(b[1]-cue[1],b[0]-cue[0])+noise*3,.5];
}

// ---------- darts: 301, finish exactly on zero. The board has radius 1 ----------
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function dartScore(x,y){
  const r=Math.hypot(x,y);
  if(r<.05)return{n:50,label:'BULL'};
  if(r<.12)return{n:25,label:'25'};
  if(r>1)return{n:0,label:'0'};
  const deg=(Math.atan2(x,-y)*180/Math.PI+360+9)%360,v=ORDER[Math.floor(deg/18)];
  const k=r>.56&&r<.66?3:r>.9?2:1;
  return{n:v*k,label:(k===3?'T':k===2?'D':'')+v};
}
const gauss=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());
function dartTurn(t,x,y,noise){
  x+=gauss()*noise;y+=gauss()*noise;
  const me=t.turn,hit={x:Math.round(x*1000)/1000,y:Math.round(y*1000)/1000,...dartScore(x,y),by:me};
  if(t.darts.length>=3||t.darts.some(d=>d.by!==me)){t.darts=[];t.start=t.score[me]}
  t.darts.push(hit);t.note='';
  const rest=t.score[me]-hit.n;
  if(rest===0){t.score[me]=0;t.over=me}
  else if(rest<0){t.score[me]=t.start;t.note='bust';pass()}
  else{t.score[me]=rest;if(t.darts.length===3)pass()}
  function pass(){if(t.players.length>1)t.turn=1-me;t.fresh=true}
  return{hit};
}
function dartBot(t){
  const rest=t.score[t.turn],aim=(v,k)=>{if(v===50)return[0,0];const a=ORDER.indexOf(v)*18*Math.PI/180,r=k===3?.61:k===2?.95:.8;return[Math.sin(a)*r,-Math.cos(a)*r]};
  if(rest>62)return aim(20,3);
  if(rest===50)return[0,0];
  if(rest<=20)return aim(rest,1);
  if(rest<=40&&rest%2===0)return aim(rest/2,2);
  return aim(Math.min(20,rest-20>0?rest-20:1),1);
}

// ---------- tables ----------
const view=t=>({id:t.n,game:t.game,mode:t.mode,turn:t.turn,over:t.over,note:t.note,
  players:t.players.map(p=>({id:p.id,name:p.name})),
  ...(t.game==='pool'?{balls:t.balls,groups:t.groups,hand:t.hand,breaking:t.breaking}:{score:t.score,darts:t.darts})});
const key=(space,floor,n)=>space+'|'+floor+'|'+n;
const show=(t,extra)=>cast(t.space,t.floor,'table',{...view(t),...extra});
function fresh(t){
  clearTimeout(t.timer);
  Object.assign(t,{turn:0,over:null,note:'',busy:0});
  if(t.game==='pool')Object.assign(t,{balls:rack(),groups:[null,null],hand:false,breaking:true});
  else Object.assign(t,{score:t.players.map(()=>301),darts:[],start:301,fresh:false});
}
function drop(u){
  for(const[k,t]of tables){
    if(!t.players.some(p=>p.owner===u))continue;
    clearTimeout(t.timer);
    if(t.mode==='online'&&t.players.length>1){t.players=t.players.filter(p=>p.owner!==u);fresh(t);t.note='left';show(t)}
    else{tables.delete(k);cast(t.space,t.floor,'gone',{id:t.n})}
  }
}
function botMove(t,ms){
  clearTimeout(t.timer);
  if(t.over!==null||!t.players[t.turn]?.bot)return;
  t.timer=setTimeout(()=>{
    let out;
    if(t.game==='pool'){if(t.hand){t.balls[0]=spot(t.balls,50,150)}out=poolTurn(t,...poolBot(t))}
    else out=dartTurn(t,...dartBot(t),.11);
    const wait=out.frames?out.frames.length*33:700;t.busy=Date.now()+wait;show(t,out);botMove(t,wait+1100);
  },ms);
}

function remove(u){
  if(!members.has(u))return;
  drop(u);members.delete(u);u.voice=false;
  cast(u.space,u.floor,'left',{id:u.id});u.floor=null;
}
const inside=u=>{if(!members.has(u))throw'Please enter the center again.';return u};
function myTable(u,n){
  inside(u);
  const t=tables.get(key(u.space,u.floor,n));
  if(!t)throw'This table is closed.';
  return t;
}
function move(u,t){
  if(t.over!==null)throw'The game is over.';
  if(t.players[t.turn]?.owner!==u)throw'It is not your turn.';
  if(t.mode==='online'&&t.players.length<2)throw'Wait for a second player.';
  if(Date.now()<t.busy-250)throw'Wait a moment.';
}

const api={
  cEnter({floor,space,name,g,ch},u){
    floor=Number.isInteger(floor)&&floor>=0&&floor<FLOORS?floor:0;
    space=String(space||'').trim().toUpperCase();
    if(space==='NEW')space=crypto.randomBytes(3).toString('hex').toUpperCase();
    else if(!/^[0-9A-F]{6}$/.test(space))space='';
    if(here(space,floor).filter(p=>p!==u).length>=CAP)throw'This floor is full. Try another floor.';
    remove(u);
    if(name!==undefined)u.name=String(name).trim().slice(0,12)||'Player';
    Object.assign(u,{space,floor,g:g==='f'?'f':'m',ch:['girl','girl2','girl3','boy'].includes(ch)?ch:'boy',x:-2+Math.random()*4,z:-.4+Math.random()*1.4});
    members.add(u);
    here(space,floor).filter(p=>p!==u).forEach(p=>emit(p,'join',person(u)));
    return{space,floor,x:u.x,z:u.z};
  },
  cMove({x,z},u){
    inside(u);if(!Number.isFinite(x)||!Number.isFinite(z))return{};
    u.x=clamp(x,-8,8);u.z=clamp(z,-7,3);
    cast(u.space,u.floor,'move',{id:u.id,x:u.x,z:u.z});return{};
  },
  // free text everywhere in the center; each player can mute anyone on their own screen
  cSay({text,q},u){
    inside(u);
    if(Date.now()-(u.spoke||0)<800)throw'Slow down a little.';
    const m={id:u.id,name:u.name};
    if(Number.isInteger(q)&&q>=0&&q<8)m.q=q;
    else{m.text=String(text||'').trim().slice(0,120);if(!m.text)return{}}
    u.spoke=Date.now();cast(u.space,u.floor,'say',m);return{};
  },
  cEmote({e},u){inside(u);if(['wave','dance','clap','cheer'].includes(e))cast(u.space,u.floor,'emote',{id:u.id,e});return{}},
  cVoice({on},u){
    inside(u);
    const others=here(u.space,u.floor).filter(p=>p!==u&&p.voice);
    if(on&&others.length>=VOICE_CAP)throw'Voice is full on this floor.';
    u.voice=!!on;cast(u.space,u.floor,'voice',{id:u.id,on:u.voice});
    return on?{peers:others.map(p=>p.id),rtc:ice()}:{};
  },
  cSignal({to,type,sdp},u){
    inside(u);
    const p=here(u.space,u.floor).find(p=>p.id===to&&p!==u);
    if(p&&u.voice&&p.voice&&(type==='offer'||type==='answer')&&typeof sdp==='string')emit(p,'signal',{from:u.id,type,sdp});
    return{};
  },
  cLeave(d,u){remove(u);return{}},
  cSit({n,mode},u){
    inside(u);
    const game=TABLES[u.floor];
    if(!game||![0,1,2].includes(n))throw'No such table.';
    const k=key(u.space,u.floor,n);let t=tables.get(k);
    if(t&&t.players.some(p=>p.owner===u))return view(t);
    if(t&&!(t.mode==='online'&&t.players.length<2))return view(t); // taken: you watch
    drop(u);t=tables.get(k);
    const me={id:u.id,owner:u,name:u.name};
    if(!t){
      mode=['online','bot','solo'].includes(mode)?mode:'online';
      t={n,game,mode,space:u.space,floor:u.floor,players:[me]};
      if(mode==='bot')t.players.push({id:'bot',name:'Computer',bot:true});
      if(mode==='solo')t.players.push({id:u.id+'b',owner:u,name:'Player 2'});
      tables.set(k,t);
    }else t.players.push(me);
    fresh(t);show(t);return view(t);
  },
  cStand(d,u){inside(u);drop(u);return{}},
  cAgain({n},u){
    const t=myTable(u,n);
    if(!t.players.some(p=>p.owner===u))throw'You are only watching.';
    if(t.over===null)return{};
    fresh(t);show(t);return{};
  },
  cShot({n,a,p,cx,cy},u){
    const t=myTable(u,n);if(t.game!=='pool')throw'Wrong table.';move(u,t);
    if(!Number.isFinite(a)||!Number.isFinite(p))throw'Bad shot.';
    if(t.hand&&Number.isFinite(cx)&&Number.isFinite(cy)){cx=clamp(cx,R,100-R);cy=clamp(cy,R,200-R);if(free(t.balls,cx,cy))t.balls[0]=[cx,cy]}
    const from=t.balls[0].slice(),out=poolTurn(t,a,p),wait=out.frames.length*33;
    t.busy=Date.now()+wait;show(t,{...out,from});botMove(t,wait+1200);return{};
  },
  cDart({n,x,y},u){
    const t=myTable(u,n);if(t.game!=='darts')throw'Wrong table.';move(u,t);
    if(!Number.isFinite(x)||!Number.isFinite(y))throw'Bad throw.';
    const out=dartTurn(t,clamp(x,-1.3,1.3),clamp(y,-1.3,1.3),.035);
    t.busy=Date.now()+600;show(t,out);botMove(t,1800);return{};
  }
};

function events(u,req,res){
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
  u.cres=res;clearTimeout(u.gone);
  emit(u,'floor',{people:here(u.space,u.floor).map(person),tables:[0,1,2].map(n=>tables.get(key(u.space,u.floor,n))).filter(Boolean).map(view)});
  req.on('close',()=>{if(u.cres===res){u.cres=null;u.gone=setTimeout(()=>remove(u),20000)}});
}
module.exports={api,events,strike,rack,dartScore};

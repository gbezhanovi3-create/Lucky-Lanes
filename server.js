// Lucky Lanes online server. No dependencies.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const users=new Map(),rooms=new Map();
// profiles (best score, coins, shop items): in Supabase when SUPABASE_URL and SUPABASE_SECRET_KEY are set, else in a JSON file
const SB=(process.env.SUPABASE_URL||'').replace(/\/+$/,''),SECRET=process.env.SUPABASE_SECRET_KEY||'',PUBLIC=process.env.SUPABASE_PUBLISHABLE_KEY||'';
const CLOUD=!!(SB&&SECRET);
const DB=process.env.DATA_FILE||path.join(__dirname,'data.json'),profiles=new Map(),saved=new Map();
if(!CLOUD)try{for(const[k,v]of Object.entries(JSON.parse(fs.readFileSync(DB,'utf8'))))profiles.set(k,v)}catch(e){if(e.code!=='ENOENT'){console.error('Cannot read '+DB,e.message);process.exit(1)}}
async function rest(query,opts={}){
  const headers={apikey:SECRET,'Content-Type':'application/json',...opts.headers};
  if(SECRET.startsWith('eyJ'))headers.Authorization='Bearer '+SECRET; // old style service_role key
  const r=await fetch(SB+'/rest/v1/profiles'+query,{...opts,headers,signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error('Supabase '+r.status+' '+await r.text());
  return r;
}
let loaded=false,saving=false,again=false;
async function loadCloud(){
  try{
    const rows=[];
    for(let from=0;;from+=1000){const page=await(await rest('?select=key,data&order=key&limit=1000&offset='+from)).json();rows.push(...page);if(page.length<1000)break}
    for(const{key,data}of rows){profiles.set(key,data);saved.set(key,JSON.stringify(data))}
    loaded=true;console.log('Loaded '+rows.length+' profiles from Supabase');
  }catch(e){console.error('Load failed, will retry:',e.message);setTimeout(loadCloud,30000)} // nothing is written until a load succeeds
}
async function saveCloud(){
  if(!loaded)return;
  if(saving){again=true;return}
  saving=true;
  try{
    const rows=[];
    for(const[key,data]of profiles){const json=JSON.stringify(data);if(saved.get(key)!==json)rows.push({key,json})}
    if(rows.length){
      await rest('?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:'['+rows.map(r=>'{"key":'+JSON.stringify(r.key)+',"data":'+r.json+'}').join()+']'});
      rows.forEach(r=>saved.set(r.key,r.json));
    }
    for(const key of[...saved.keys()])if(!profiles.has(key)){await rest('?key=eq.'+encodeURIComponent(key),{method:'DELETE'});saved.delete(key)}
  }catch(e){console.error('Save failed',e.message);setTimeout(saveCloud,10000)}
  saving=false;
  if(again){again=false;saveCloud()}
}
function saveDB(){if(CLOUD)return void saveCloud();try{fs.writeFileSync(DB+'.tmp',JSON.stringify(Object.fromEntries(profiles)));fs.renameSync(DB+'.tmp',DB)}catch(e){console.error('Save failed',e.message)}}
// asks Supabase who owns a sign-in token; the browser's word alone is never trusted
async function googleUser(access){
  if(!CLOUD||!PUBLIC||typeof access!=='string'||!access)return null;
  try{
    const r=await fetch(SB+'/auth/v1/user',{headers:{apikey:PUBLIC,Authorization:'Bearer '+access},signal:AbortSignal.timeout(8000)});
    return r.ok?(await r.json()).id||null:null;
  }catch{return null}
}
function profile(u){let p=profiles.get(u.key);if(!p){p={name:u.name,best:null,coins:0,owned:[],trail:''};profiles.set(u.key,p)}return p}
const SHOP={gold:30,ice:60,rainbow:100,fire:150};
const wallet=p=>({coins:p.coins,owned:p.owned,trail:p.trail,best:p.best,prices:SHOP,ach:p.ach||[],daily:p.day!==today(),streak:p.day===today()?p.streak||1:p.day===today(1)?(p.streak||0)+1:1});
const today=(back=0)=>new Date(Date.now()+4*3600e3-back*864e5).toISOString().slice(0,10); // Georgian date
const ACH={strike:10,turkey:30,hard:50,games10:40};
function award(p,id){p.ach||=[];if(!p.ach.includes(id)){p.ach.push(id);p.coins+=ACH[id];saveDB()}}
// computer difficulty
function botShot(r,p){
  const R=(a,b)=>a+Math.random()*(b-a);
  if(r.level==='easy')return{x:R(60,140),a:R(-.11,.11),p:R(.7,1.1),col:p.next};
  if(r.level!=='hard')return{x:R(88,112),a:R(-.04,.04),p:1,col:p.next};
  let best=null,top=-1;
  for(let i=0;i<16;i++){const c={x:R(65,135),a:R(-.09,.09),p:R(.8,1.45),col:p.next};let n=0;
    for(let k=0;k<3;k++)n+=simulate(c.x,c.a,false,p.standing,c.p).n;
    if(n>top){top=n;best=c}}
  return best;
}

const botPicks=[];
const CHARS={f:['girl','girl2','girl3'],m:['boy']}; // the characters each choice offers
const anyChar=g=>CHARS[g][crypto.randomInt(CHARS[g].length)];
function botLook(){
  let g=crypto.randomInt(2)?'m':'f';
  if(botPicks[0]===g&&botPicks[1]===g)g=g==='m'?'f':'m';
  botPicks.unshift(g);botPicks.length=2;
  return{g,ch:anyChar(g),skin:crypto.randomInt(4)};
}
function frameAt(r,n=10){let i=0;for(let f=0;f<n-1;f++){if(i>=r.length)return[f,0];if(r[i]===10){i++;continue}if(i+1>=r.length)return[f,1];i+=2}
  const t=r.slice(i);return t.length<2?[n-1,t.length]:t.length===2&&t[0]+t[1]>=10?[n-1,2]:[n,0]}
function score(r,n=10){let s=0,i=0;for(let f=0;f<n;f++){
  const strike=r[i]===10,two=(r[i]||0)+(r[i+1]||0),bonus=strike||two===10;
  s+=bonus?(r[i]||0)+(r[i+1]||0)+(r[i+2]||0):two;i+=strike?1:2}return s}
function result(players,n){
  if(!players.every(p=>frameAt(p.rolls||[],n)[0]>=n))return'';
  const all=players.map(p=>[p.name,score(p.rolls,n)]),best=Math.max(...all.map(p=>p[1])),top=all.filter(p=>p[1]===best);
  return all.length<2?'FINAL '+best:top.length>1?'DRAW '+best:top[0][0]+' WINS '+best;
}
const WEIGHT=[1,2,1,0,2,0]; // by ball colour: blue 1, fire 2, green 1, orange 0, purple 2, pink 0 (0 light, 2 heavy)
function simulate(x,a,hard,keep,power=1,spin=0,wt=1,sand=false,long=false){
  const raw=power,drag=raw>1.38?.985:raw>1.15?.972:raw<.7?.9:raw<.9?.945:.96; // hard throws scatter pins further, soft ones topple them
  const pins=[];
  for(let r=0;r<4;r++)for(let i=0;i<=r;i++)pins.push({x:100+(i-r/2)*32,y:28-r*28,vx:0,vy:0,r:7,m:1,down:false});
  pins.forEach((p,i)=>{if(keep&&!keep.includes(i)){p.x=-999;p.y=-999-i*30}});
  a+=(Math.random()-.5)*(hard?.18:long?.15:.05); // the longer classic lane is less forgiving
  const ball={x,y:350,vx:Math.sin(a)*6*power*[1.08,1,.9][wt],vy:-Math.cos(a)*6*power*[1.08,1,.9][wt],r:raw>1.38?13.5:12,m:(raw>1.38?17:raw>1.15?13:4)*[.65,1,1.6][wt],gut:false},frames=[];
  ball.vx-=spin*1.2*power;
  const hit=(p,q)=>{
    let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),o=p.r+q.r-d;
    if(o<=0||!d)return;
    dx/=d;dy/=d;
    if(sand&&p===ball){ // beach: the pins are sand, the coconut ploughs straight through
      q.x+=dx*o;q.y+=dy*o;const k=Math.max(0,(p.vx-q.vx)*dx+(p.vy-q.vy)*dy)*1.3;q.vx+=k*dx;q.vy+=k*dy;q.down=true;return}
    p.x-=dx*o/2;p.y-=dy*o/2;q.x+=dx*o/2;q.y+=dy*o/2;
    const v=(p.vx-q.vx)*dx+(p.vy-q.vy)*dy;
    if(v<=0)return;
    const j=(raw>1.38?1.8:1.7)*(long?.9:1)*v/(1/p.m+1/q.m);
    p.vx-=j*dx/p.m;p.vy-=j*dy/p.m;q.vx+=j*dx/q.m;q.vy+=j*dy/q.m;if(v>.7||p.down||q.down)p.down=q.down=true; // a light touch only rocks a pin
  };
  for(let t=0;t<230;t++){
    if(!ball.gut){
      if(spin&&ball.y<260&&ball.y>-60)ball.vx+=spin*.11*power*power; // hook: the ball bends the way the finger moved
    }
    for(let s=0;s<3;s++){
      for(const o of [ball,...pins]){o.x+=o.vx/3;o.y+=o.vy/3}
      if(!ball.gut&&ball.y>50&&(ball.x<20||ball.x>180)){ball.gut=true;ball.vx*=.3}
      if(ball.gut)ball.x+=((ball.x<100?9:191)-ball.x)*.07; // ease into the side canal
      // the side plates of the pit: the ball bounces off them instead of passing through
      if(!ball.gut&&ball.y<=50&&(ball.x<9||ball.x>191)){ball.x=ball.x<100?9:191;ball.vx*=-.55}
      if(!ball.gut)pins.forEach(p=>hit(ball,p));
      pins.forEach((p,i)=>pins.slice(i+1).forEach(q=>hit(p,q)));
    }
    if(!ball.gut&&ball.y<80&&ball.vy>-1.8)ball.vy=-1.8; // never stalls among the pins: it rolls on and drops
    pins.forEach(p=>{
      p.vx*=drag;p.vy*=drag;
      if(p.vy>0){p.vy*=-.35;p.vx*=1.15} // sweeper reaches only the back: never travel towards the bowler
      if(p.x<-500)return; // pin removed before this ball
      if(p.x<4||p.x>196){p.x=p.x<4?4:196;p.vx*=-.45} // side kickback walls
      if(p.y<-104){p.y=-104;p.vx=p.vy=0;p.down=true} // dropped into the pit
    });
    if(t%3===0)frames.push([ball,...pins].map(o=>[Math.round(o.x*10)/10,Math.round(o.y*10)/10,o.down?1:0]));
  }
  // stop the replay shortly after everything has come to rest
  let end=frames.length-1;
  while(end>0&&frames[end-1][0][1]<-120&&frames[end].every((o,i)=>!i||Math.abs(o[0]-frames[end-1][i][0])+Math.abs(o[1]-frames[end-1][i][1])<.6))end--;
  frames.length=Math.min(frames.length,end+10);
  return{frames,n:pins.filter(p=>p.down).length,gut:ball.gut,
    left:pins.map((p,i)=>i).filter(i=>!pins[i].down&&(!keep||keep.includes(i)))};
}

const THEME_IDS=['classic','beach'];
// the host (the room's creator) chooses the lane on entering the table
function startPick(r){
  r.players.forEach(p=>p.pick=null);r.picking=true;
  clearTimeout(r.timer);r.timer=setTimeout(()=>{endPick(r);send(r)},60000); // no agreement: keep the lane
}
function endPick(r,theme){r.theme=theme||r.theme;r.picking=false;arm(r)}
function agree(r){
  const t=r.players[0]?.pick; // players[0] is the host
  if(r.picking&&t)endPick(r,t);
}

const view=r=>({theme:r.theme,picking:!!r.picking,code:r.code,canChat:!r.open&&!r.solo,rounds:r.rounds,over:r.over||null,turn:r.players[r.turn]?.id,
  local:!!r.local,level:r.level,players:r.players.map(u=>({trail:u.trail||'',local:!!u.local,id:u.id,name:u.name,g:u.g,ch:u.ch,skin:u.skin,lefty:u.lefty,col:u.col,next:u.next,rolls:u.rolls,standing:u.standing,again:!!u.again,pick:u.pick||null})),
  log:r.log,
  top:[...profiles.values()].filter(u=>u.best!=null).sort((a,b)=>b.best-a.best).slice(0,10).map(u=>({name:u.name,best:u.best}))});
function send(r,extra){
  const msg=`data: ${JSON.stringify({...view(r),...extra})}\n\n`;
  r.players.forEach(u=>u.res?.write(msg));
}
const done=(r,p)=>frameAt(p.rolls||[],r.rounds)[0]>=r.rounds;
// the winner is kept in the room, so every player gets it (also after a reconnect)
function finish(r){
  if(r.over||!r.players.length||!r.players.every(p=>done(r,p)))return;
  const scores=r.players.map(p=>({id:p.id,name:p.name,score:score(p.rolls,r.rounds),coins:p.coins||0})).sort((a,b)=>b.score-a.score);
  r.over={text:result(r.players,r.rounds),scores};
  r.players.forEach(p=>{
    if(!p.key||p.bot)return;
    const d=profile(p),mine=score(p.rolls,r.rounds),won=!r.local&&r.players.length>1&&scores[0].id===p.id&&scores[1].score<mine;
    const earned=(p.coins||0)+Math.floor(mine/5)+(won?10:0);
    d.coins+=earned;d.name=p.name;d.games=(d.games||0)+1;
    if(d.games>=10)award(d,'games10');
    if(won&&r.level==='hard'&&r.players.some(q=>q.bot))award(d,'hard');
    scores.find(s=>s.id===p.id).coins=earned;
  });
  saveDB();
  r.players.forEach(p=>p.again=false);
}
// a new game starts once every person still in the room has tapped "Play again"
function rematch(r){
  if(!r.over||!r.players.filter(p=>!p.bot).every(p=>p.again))return;
  r.players.forEach(p=>Object.assign(p,p.bot?botLook():{},{rolls:[],standing:null,streak:0,coins:0,again:false}));
  r.over=null;r.turn=0;r.log=[];r.busy=0;arm(r);
}
function next(r){
  clearTimeout(r.timer);
  r.turn=r.players.length?(r.turn+1)%r.players.length:0;
  for(let i=0;i<r.players.length&&done(r,r.players[r.turn]);i++)r.turn=(r.turn+1)%r.players.length;
  arm(r);
}
function botIn(r,p,ms){
  clearTimeout(r.timer);
  r.timer=setTimeout(()=>{
    try{api.throw(botShot(r,p),p)}
    catch{next(r);send(r)}
  },ms);
}
function arm(r){
  if(r.picking)return; // turns wait while the lane is being chosen
  clearTimeout(r.timer);
  if(r.over)return;
  const p=r.players[r.turn];
  if(p?.bot)p.next=crypto.randomInt(6); // chosen now, so the aimed ball is the thrown ball
  r.hurried=false;
  if(p?.bot)botIn(r,p,(r.theme||'classic')==='classic'?19500:22000); // fallback: the player's screen normally says sooner that it is ready
  else if(!r.solo)r.timer=setTimeout(()=>{next(r);send(r)},60000);
}
function leave(u){
  const r=rooms.get(u.room);if(!r)return;
  const i=r.players.indexOf(u);if(i<0)return;
  r.players.splice(i,1);u.room=null;
  for(let k=r.players.length-1;k>=0;k--)if(r.players[k].owner===u.id){r.players.splice(k,1);if(k<r.turn)r.turn--;}
  if(!r.players.some(p=>!p.bot)){clearTimeout(r.timer);rooms.delete(r.code);return}
  if(i<r.turn)r.turn--;
  r.turn%=r.players.length;
  agree(r);
  if(r.over)rematch(r);else finish(r);
  arm(r);send(r);
}
function join(u,code,open,solo,rounds){
  leave(u);
  let r=code?rooms.get(code):open?[...rooms.values()].find(r=>r.open&&r.rounds===rounds&&r.players.length<6):null;
  if(code&&!r)throw'No room with that code.';
  if(r&&r.players.length>=6)throw'That room is full.';
  if(!r){
    let c;do c=crypto.randomBytes(3).toString('hex').toUpperCase();while(rooms.has(c));
    r={code:c,open,solo,rounds,players:[],turn:0,log:[],busy:0};rooms.set(c,r);
  }
  r.players.push(u);u.room=r.code;
  if(r.players.length===1)arm(r);
  return r;
}
// the center: who is standing where. With a group code only friends see each other and may type;
// without one it is public, where (as at the lanes) strangers get ready-made phrases only.
const halls=new Map(),PHRASES=['გამარჯობა!','ვითამაშოთ?','მაგარია!','წამო ბილიარდზე','წამო დარტსზე','ნახვამდის'];
function hallOf(code){
  for(const[k,h]of halls){for(const[id,p]of h.people)if(Date.now()-p.seen>6000)h.people.delete(id);if(!h.people.size&&k!==code)halls.delete(k)}
  if(!halls.has(code))halls.set(code,{people:new Map(),chat:[],seq:0,tables:new Map()});
  return halls.get(code);
}
const groupCode=c=>String(c||'').trim().toUpperCase().replace(/[^0-9A-Zა-ჰ]/g,'').slice(0,8);
const api={
  hall({code,floor,x,z,ch,mood,after,lane},u){
    const c=groupCode(code),h=hallOf(c),f=[2,3,4].includes(floor)?floor:2;
    const num=(v,a)=>Number.isFinite(v)?Math.max(-a,Math.min(a,v)):0;
    const m=mood&&['joy','sad'].includes(mood.kind)?{kind:mood.kind,name:String(mood.name).slice(0,12),id:mood.id|0}:null;
    h.people.set(u.id,{id:u.id,name:u.name,floor:f,x:num(x,40),z:num(z,40),ch:Object.values(CHARS).flat().includes(ch)?ch:'boy',mood:m,lane:c&&/^[0-9A-F]{6}$/.test(lane||'')?lane:null,seen:Date.now()});
    const all=[...h.people.values()],count={2:0,3:0,4:0};all.forEach(p=>count[p.floor]++);
    return{me:u.id,private:!!c,phrases:PHRASES,count,seq:h.seq,people:all.filter(p=>p.floor===f&&p.id!==u.id).slice(0,12).map(({seen,...p})=>p),
      chat:h.chat.filter(q=>q.floor===f&&q.seq>(after|0)),
      waiting:[...h.tables].filter(([,t])=>t.seats.length===1&&t.seats[0].id!==u.id&&Date.now()-t.seats[0].seen<5000).map(([key,t])=>({key,name:t.seats[0].name}))};
  },
  // a table two phones play at: the first to sit waits, the second starts the match; moves are passed on in order
  table({code,key,match,after,send,leave},u){
    const h=hallOf(groupCode(code));
    if(!/^(pool|darts)[0-2]$/.test(key||''))throw'No such table.';
    let t=h.tables.get(key);
    // a phone may sleep for a moment during a match; someone only waiting is let go sooner
    if(t){t.seats.forEach(s=>{if(s.id===u.id)s.seen=Date.now()});if(t.seats.some(s=>Date.now()-s.seen>(t.seats.length<2?5000:30000))){h.tables.delete(key);t=null}}
    const mine=t?t.seats.findIndex(s=>s.id===u.id):-1;
    if(leave){if(mine>=0)h.tables.delete(key);return{}}
    if(match&&(!t||t.match!==match||mine<0))return{gone:true};
    if(!t){t={match:crypto.randomUUID().slice(0,8),seats:[],msgs:[],seq:0,last:{}};h.tables.set(key,t)}
    let seat=mine;
    if(seat<0){if(t.seats.length>1)throw'ეს მაგიდა დაკავებულია.';seat=t.seats.push({id:u.id,name:u.name,seen:Date.now()})-1}
    for(const m of Array.isArray(send)?send.slice(0,8):[]){
      if(!m||!['shot','state','hit','new'].includes(m.t)||(m.n|0)<=(t.last[u.id]||0))continue;
      t.last[u.id]=m.n|0;t.msgs.push({...m,seq:++t.seq,by:u.id});
    }
    t.msgs=t.msgs.slice(-60);
    return{match:t.match,seat,names:t.seats.map(s=>s.name),ack:t.last[u.id]||0,seq:t.seq,msgs:t.msgs.filter(m=>m.seq>(after|0)&&m.by!==u.id)};
  },
  hallSay({code,text,phrase},u){
    const c=groupCode(code),h=hallOf(c),p=h.people.get(u.id);
    if(!p)throw'Enter the center first.';
    const t=c?String(text||PHRASES[phrase]||'').trim().slice(0,120):PHRASES[phrase];
    if(!t)throw'In the public center use the ready-made phrases.';
    if(Date.now()-(u.said||0)<700)throw'Slow down a little.';
    u.said=Date.now();
    h.chat=[...h.chat,{seq:++h.seq,floor:p.floor,by:u.id,name:u.name,text:t}].slice(-40);
    return{};
  },
  // the screen has finished showing the last ball: the computer throws 2 seconds from now
  ready(d,u){
    const r=rooms.get(u.room),p=r?.players[r.turn];
    if(p?.bot&&!r.hurried&&!r.over&&!r.picking&&(r.theme||'classic')==='classic'){r.hurried=true;botIn(r,p,Math.max(2000,(r.busy||0)-Date.now()+100))}
    return{};
  },
  // live aim: pass the shooter's position to everyone else in the room
  aim({x,a,pull,ph,col},u){
    const r=rooms.get(u.room);
    if(!r||r.players[r.turn]!==u||![x,a,pull].every(Number.isFinite))return{};
    u.next=[0,1,2,3,4,5].includes(col)?col:0;
    const msg=`event: aim\ndata: ${JSON.stringify({by:u.id,x:Math.max(35,Math.min(165,x)),a:Math.max(-.3,Math.min(.3,a)),pull:Math.max(0,Math.min(1,pull)),col:u.next,ph:ph==='ang'||ph==='pos'?ph:'idle'})}\n\n`;
    r.players.forEach(p=>{if(p!==u)p.res?.write(msg)});return{};
  },
  again(d,u){
    const r=rooms.get(u.room);
    if(!r)throw'This room has closed.';
    if(r.over){u.again=true;r.players.forEach(p=>{if(p.owner===u.id)p.again=true});rematch(r);send(r)}
    return{};
  },
  // live chat: private rooms only, so strangers from "Play with anyone" can't message you
  gift({to,kind},u){
    const r=rooms.get(u.room);
    if(!r)throw'No room.';
    const t=r.players[r.turn];if(r.local&&t?.owner===u.id)u=t; // same phone: whoever's turn it is gives
    const q=r.players.find(p=>p.id===to&&(p!==u||r.players.length===1));
    if(!q||!['rose','kiss','food','cocktail','present'].includes(kind))throw'Bad gift.';
    if(Date.now()-(u.gifted||0)<3000)throw'Wait a moment before the next gift.';
    u.gifted=Date.now();
    const m={by:u.id,name:u.name,to:q.id,toName:q.name,kind};
    r.players.forEach(p=>p.res?.write(`event: gift\ndata: ${JSON.stringify(m)}\n\n`));
    return{};
  },
  chat({text},u){
    const r=rooms.get(u.room);
    if(!r||r.open||r.solo)throw'Chat is only for private rooms.';
    const t=String(text||'').trim().slice(0,120);
    if(!t)return{};
    if(Date.now()-(u.said||0)<700)throw'Slow down a little.';
    u.said=Date.now();
    const m={by:u.id,name:u.name,text:t};
    r.chat=[...(r.chat||[]),m].slice(-30);
    r.players.forEach(p=>p.res?.write(`event: chat\ndata: ${JSON.stringify({msg:m})}\n\n`));
    return{};
  },
  shop({buy,equip,daily},u){
    const d=profile(u);
    if(daily&&d.day!==today()){d.streak=d.day===today(1)?(d.streak||0)+1:1;d.day=today();d.coins+=10+2*Math.min(6,d.streak-1);saveDB()}
    if(buy!==undefined){
      if(!Object.hasOwn(SHOP,buy))throw'No such item.';
      if(!d.owned.includes(buy)){if(d.coins<SHOP[buy])throw'Not enough coins.';d.coins-=SHOP[buy];d.owned.push(buy);d.trail=buy;saveDB()}
    }
    if(equip!==undefined){if(equip!==''&&!d.owned.includes(equip))throw'You do not own this.';d.trail=equip;saveDB()}
    u.trail=d.trail;const r=rooms.get(u.room);if(r)send(r);
    return wallet(d);
  },
  async login({name,key,access}){
    if(!/^[0-9a-f-]{36}$/.test(key||''))key=crypto.randomUUID();
    let own=key; // the profile this player uses
    const uid=await googleUser(access);
    if(uid&&loaded){
      own='g:'+uid;
      // first sign-in: the progress made on this phone moves to the Google account
      if(!profiles.has(own)&&profiles.has(key)){profiles.set(own,profiles.get(key));profiles.delete(key);key=crypto.randomUUID();saveDB()}
    }
    const token=crypto.randomUUID(),id=crypto.randomUUID().slice(0,8);
    users.set(token,{id,key:own,name:String(name||'Player').slice(0,12),room:null,trail:profiles.get(own)?.trail||''});
    return{token,id,key,google:own!==key};
  },
  leave(d,u){leave(u);return{}},
  pick({theme},u){
    const r=rooms.get(u.room);
    if(!r||(r.open&&!r.picking))throw'The lane cannot be changed now.';
    if(r.players[0]!==u)throw'Only the host chooses the lane.';
    if(!r.picking)startPick(r);
    if(THEME_IDS.includes(theme))u.pick=theme;
    agree(r);send(r);return{};
  },
  join({code,open,bot,local,name2,key2,level,g,ch,skin,lefty,name,rounds,theme},u){
    if(name!==undefined)u.name=String(name).trim().slice(0,12)||'Player'; // the name can change between games
    Object.assign(u,{g:g==='f'?'f':'m',skin:[0,1,2,3].includes(skin)?skin:1,lefty:!!lefty,rolls:[],standing:null,streak:0,coins:0,again:false});
    u.ch=CHARS[u.g].includes(ch)?ch:CHARS[u.g][0];
    const alone=!!bot||!!local;const r=join(u,alone?'':String(code||'').trim().toUpperCase(),!alone&&!!open,alone,[1,5].includes(rounds)?rounds:10); // whoever creates the room picks the length
    r.theme=r.theme||(THEME_IDS.includes(theme)?theme:'classic');u.pick=null;
    if(r.players.length===1)startPick(r); // a new table: ask for the lane
    if(local){r.local=true;r.players.push({id:u.id+'b',owner:u.id,local:true,name:String(name2||'').trim().slice(0,12)||'Player 2',g:u.g==='m'?'f':'m',ch:anyChar(u.g==='m'?'f':'m'),skin:u.skin,lefty:false,rolls:[],room:r.code});
      const q=r.players[r.players.length-1];if(/^[0-9a-f-]{36}$/.test(key2||'')&&key2!==u.key){q.key=key2;q.trail=profiles.get(key2)?.trail||''}}
    if(bot){r.level=['easy','medium','hard'].includes(level)?level:'medium';r.players.push({id:'bot',name:'Computer',...botLook(),rolls:[],room:r.code,bot:true})}setTimeout(()=>send(r),50);return{code:r.code}},
  throw({x,a,col,p,s:spin},u){
    const r=rooms.get(u.room);
    if(r&&r.players[r.turn]?.owner===u.id)u=r.players[r.turn]; // second player on the same phone
    if(!r||r.players[r.turn]!==u)throw'It is not your turn.';
    if(r.picking)throw'Choose the lane first.';
    if(Date.now()<r.busy)throw'Wait for the ball to stop.';
    if(!Number.isFinite(x)||!Number.isFinite(a))throw'Bad throw.';
    if(r.over||done(r,u))throw'The game is over.';
    u.rolls=u.rolls||[];
    u.col=[0,1,2,3,4,5].includes(col)?col:0;
    const thrown=u.col;u.next=thrown;
    const n=r.rounds;
    const[f,ball]=frameAt(u.rolls,n),fresh=!u.standing;
    const hook=Number.isFinite(spin)?Math.max(-1,Math.min(1,spin)):0;
    const s=simulate(Math.max(35,Math.min(165,x)),Math.max(-.3,Math.min(.3,a)),false,u.standing,Number.isFinite(p)?Math.max(.5,Math.min(1.5,p)):1,hook,WEIGHT[thrown],r.theme==='beach',(r.theme||'classic')==='classic');
    u.rolls.push(s.n);
    const cleared=!s.left.length;
    u.streak=cleared&&fresh?(u.streak||0)+1:0;
    const ev=cleared?(fresh?(u.streak>=3?'TURKEY!':'STRIKE!'):'SPARE!'):s.gut&&!s.n?'GUTTER':'';
    const now=frameAt(u.rolls,n)[0],over=now!==f;
    u.standing=cleared||over?null:s.left;
    if(u.key&&!u.bot&&cleared&&fresh){const d=profile(u);award(d,'strike');if(u.streak>=3)award(d,'turkey')}
    r.log=[{name:u.name,n:s.n},...r.log].slice(0,10);
    if(over&&n===10&&now>=n&&u.key&&!u.bot){const d=profile(u);d.name=u.name;d.best=Math.max(d.best||0,score(u.rolls));saveDB()}
    r.busy=Date.now()+5000;if(over&&now>=n)finish(r);if(over)next(r);else arm(r);send(r,{hook,frames:s.frames,ev,by:u.id,col:thrown,pw:Number.isFinite(p)?p:1});
    return{};
  }
};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://x');
  if(url.pathname==='/events'){
    const u=users.get(url.searchParams.get('token')),r=u&&rooms.get(u.room);
    if(!r){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
    u.res=res;send(r);
    res.write(`event: chat\ndata: ${JSON.stringify({all:r.chat||[]})}\n\n`);
    req.on('close',()=>{if(u.res===res){u.res=null;setTimeout(()=>{if(!u.res)leave(u)},300000)}});
    return;
  }
  const fn=url.pathname.slice(5);
  if(req.method==='POST'&&url.pathname.startsWith('/api/')&&Object.hasOwn(api,fn)){
    let body='';
    req.on('data',d=>{body+=d;if(body.length>(fn==='login'?10000:2000))req.destroy()});
    req.on('end',async()=>{
      let code=200,out;
      try{
        const d=JSON.parse(body||'{}'),u=users.get(d.token);
        if(fn!=='login'&&!u)throw'Please reload and sign in again.';
        out=await api[fn](d,u);
      }catch(e){code=400;out={error:typeof e==='string'?e:'Bad request.'}}
      res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(out));
    });
    return;
  }
  if(url.pathname.startsWith('/music/')){
    const dir=path.join(__dirname,'public','music');
    let list=[];try{list=fs.readdirSync(dir).filter(f=>/\.mp3$/i.test(f)).sort()}catch{}
    if(url.pathname==='/music/list'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'});return res.end(JSON.stringify(list))}
    let name='';try{name=decodeURIComponent(url.pathname.slice(7))}catch{}
    if(!list.includes(name)){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':fs.statSync(path.join(dir,name)).size});
    return fs.createReadStream(path.join(dir,name)).pipe(res);
  }
  if(url.pathname==='/config'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(CLOUD&&PUBLIC?{url:SB,key:PUBLIC}:{}))}
  if(url.pathname==='/ping'){res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end('lucky')}
  const pic=/^\/((?:lane|hand|char)-\w+\.(jpg|webp))$/.exec(url.pathname); // pictures, cached by the browser for a week
  if(pic){
    const file=path.join(__dirname,'public',pic[1]);
    if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':pic[2]==='jpg'?'image/jpeg':'image/webp','Cache-Control':'public, max-age=604800'});return fs.createReadStream(file).pipe(res);
  }
  const files={'/center.html':'text/html; charset=utf-8','/center.js':'text/javascript; charset=utf-8','/darts.js':'text/javascript; charset=utf-8','/pool.js':'text/javascript; charset=utf-8','/sw.js':'text/javascript; charset=utf-8','/loading.html':'text/html; charset=utf-8','/emotions.js':'text/javascript; charset=utf-8','/girl.js':'text/javascript; charset=utf-8','/girl.glb':'model/gltf-binary','/girl2.glb':'model/gltf-binary','/girl3.glb':'model/gltf-binary','/boy.glb':'model/gltf-binary','/manifest.json':'application/manifest+json','/icon-192.png':'image/png','/icon-512.png':'image/png','/icon-mask-192.png':'image/png','/icon-mask-512.png':'image/png','/privacy.html':'text/html; charset=utf-8','/style.css':'text/css','/game.js':'text/javascript','/game3d.js':'text/javascript','/beach.js':'text/javascript','/cat.js':'text/javascript','/lemur.js':'text/javascript','/lemuri.glb':'model/gltf-binary','/emotes.js':'text/javascript','/extras.js':'text/javascript','/auth.js':'text/javascript','/.well-known/assetlinks.json':'application/json'};
  if(Object.hasOwn(files,url.pathname)){
    const file=path.join(__dirname,'public',path.basename(url.pathname));
    if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
    res.writeHead(200,{'Content-Type':files[url.pathname],'Cache-Control':'no-cache'});return fs.createReadStream(file).pipe(res);
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Lucky':'1'});
  fs.createReadStream(path.join(__dirname,'public','index.html')).pipe(res);
});
(async()=>{
  if(CLOUD)await loadCloud();
  server.listen(process.env.PORT||3000,()=>console.log('Lucky Lanes running'));
})();

// Billiards, a short form of 8-ball: seven solids, seven stripes and the black. Against the computer or two on one phone.
// Drag anywhere and pull back, like a cue; the further you pull the harder the shot.
window.Pool={open(me,net=null,computer=true){ // net: a match against another phone
  const W=500,H=900,IN=40,R=13,L=IN+R,T=IN+R,Rr=W-IN-R,B=H-IN-R;
  const POCKETS=[[IN+6,IN+6],[W-IN-6,IN+6],[IN,H/2],[W-IN,H/2],[IN+6,H-IN-6],[W-IN-6,H-IN-6]];
  const COL=['#fff8e8','#e8b923','#2255cc','#cc2b2b','#6a2c91','#e07018','#1f7a45','#7c1f2b','#141414'];
  const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
  const c=el('canvas',{width:W,height:H}),g=c.getContext('2d'),info=el('div'),mode=el('button');
  let acc=0,local=true,bot=computer&&!net,balls,turn,group,msg,over,moving,potted,first,drag=null,timer=0,raf,names;
  const wrap=el('div',{className:'game'},el('div',{className:'row'},el('button',{textContent:'‹ ოთახში',onclick:()=>{clearTimeout(timer);cancelAnimationFrame(raf);net?.close();wrap.remove()}}),info,mode),c);
  document.body.append(wrap);
  const ball=(n,x,y)=>({n,x,y,vx:0,vy:0,in:false});
  function reset(){
    clearTimeout(timer);names=net?net.names:[me,bot?'კომპიუტერი':'მეორე'];mode.textContent=net?'🌐 ონლაინ':bot?'🤖 კომპიუტერთან':'👥 ორნი';
    balls=[ball(0,W/2,H*.73)];const order=[1,9,2,10,8,3,11,4,12,5,13,6,14,7,15];let k=0;
    for(let row=0;row<5;row++)for(let i=0;i<=row;i++)balls.push(ball(order[k++],W/2+(i-row/2)*(R*2+.6),H*.3-row*(R*1.75+.5)));
    turn=0;group=[null,null];msg='უკან გამოქაჩე და გაუშვი';over=false;moving=false;drag=null;
  }
  mode.onclick=()=>{if(net)return;bot=!bot;reset()};
  const kind=n=>n===8?'black':n<8?'solid':'stripe',rest=who=>balls.filter(b=>!b.in&&b.n&&(group[who]?kind(b.n)===group[who]:b.n!==8));
  function shoot(a,power){const q=balls[0],v=200+power*1500;q.vx=Math.cos(a)*v;q.vy=Math.sin(a)*v;moving=true;potted=[];first=null;msg='';acc=0}
  function step(dt){
    for(const b of balls){if(b.in)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;
      const v=Math.hypot(b.vx,b.vy);if(v){const n=Math.max(0,v-(130+v*.55)*dt)/v;b.vx*=n;b.vy*=n}
      if(POCKETS.some(([x,y])=>Math.hypot(b.x-x,b.y-y)<26)){b.in=true;b.vx=b.vy=0;potted.push(b.n);continue}
      if(b.x<L){b.x=L;b.vx=Math.abs(b.vx)*.8}if(b.x>Rr){b.x=Rr;b.vx=-Math.abs(b.vx)*.8}
      if(b.y<T){b.y=T;b.vy=Math.abs(b.vy)*.8}if(b.y>B){b.y=B;b.vy=-Math.abs(b.vy)*.8}}
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j];if(a.in||b.in)continue;
      let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=R*2||!d)continue;dx/=d;dy/=d;
      const o=(R*2-d)/2;a.x-=dx*o;a.y-=dy*o;b.x+=dx*o;b.y+=dy*o;
      const rel=(a.vx-b.vx)*dx+(a.vy-b.vy)*dy;if(rel<=0)continue;const j2=rel*.97;a.vx-=j2*dx;a.vy-=j2*dy;b.vx+=j2*dx;b.vy+=j2*dy;
      if(!a.n&&first===null)first=b.n}
  }
  function settle(){
    moving=false;const who=turn,had=group[who],own=potted.filter(n=>n&&n!==8);
    const cleared=had&&!balls.some(b=>!b.in&&kind(b.n)===had&&b.n);
    const foul=potted.includes(0)||first===null||(had?first!==8&&kind(first)!==had:first===8)||(first===8&&!cleared&&!own.length);
    if(potted.includes(8)){over=true;const win=cleared&&!potted.includes(0)?who:1-who;msg=names[win]+' მოიგო! 🏆 (შეეხე თავიდან)';return}
    if(!had&&own.length&&!foul){group[who]=kind(own[0]);group[1-who]=group[who]==='solid'?'stripe':'solid'}
    const again=!foul&&own.some(n=>kind(n)===group[who]);
    if(potted.includes(0)){const q=balls[0];let x=W/2,y=H*.73;while(balls.some(b=>b!==q&&!b.in&&Math.hypot(b.x-x,b.y-y)<R*2))y-=R;Object.assign(q,{x,y,in:false,vx:0,vy:0})}
    if(!again)turn=1-who;
    msg=(foul?'ფოლი! ':again?'კიდევ ერთი! ':'')+names[turn]+' ურტყამს';
    if(bot&&turn===1)timer=setTimeout(robot,1100);
  }
  // the phone that struck the ball has the last word on where everything came to rest
  const snapshot=()=>({t:'state',b:balls.map(b=>[+b.x.toFixed(1),+b.y.toFixed(1),b.in?1:0]),turn,group,msg,over});
  function restore(m){balls.forEach((b,i)=>{[b.x,b.y]=m.b[i];b.in=!!m.b[i][2];b.vx=b.vy=0});turn=m.turn;group=m.group;msg=m.msg;over=m.over}
  function robot(){ // picks the straightest ball-to-pocket line with a clear way, then misses it a little
    const q=balls[0];let list=rest(1);if(!list.length)list=balls.filter(b=>b.n===8);
    const blocked=(x0,y0,x1,y1,skip)=>balls.some(b=>{if(b.in||skip.includes(b))return false;const dx=x1-x0,dy=y1-y0,t=Math.max(0,Math.min(1,((b.x-x0)*dx+(b.y-y0)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(b.x-x0-dx*t,b.y-y0-dy*t)<R*1.9});
    let best=null;
    for(const b of list)for(const[px,py]of POCKETS){const d=Math.hypot(px-b.x,py-b.y),gx=b.x-(px-b.x)/d*R*2,gy=b.y-(py-b.y)/d*R*2,d0=Math.hypot(gx-q.x,gy-q.y);
      const cut=((gx-q.x)*(px-b.x)+(gy-q.y)*(py-b.y))/(d0*d||1);if(cut<.3)continue;
      const s=cut*900-d-d0*.5-(blocked(q.x,q.y,gx,gy,[q,b])?900:0)-(blocked(b.x,b.y,px,py,[q,b])?600:0);
      if(!best||s>best.s)best={s,a:Math.atan2(gy-q.y,gx-q.x),p:Math.min(.8,.2+(d+d0)/1600/cut)}}
    if(!best){const b=list[0];best={a:Math.atan2(b.y-q.y,b.x-q.x),p:.5}}
    shoot(best.a+(Math.random()-.5)*.045,best.p);
  }
  const at=e=>{const r=c.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H);return[(e.clientX-r.left-(r.width-W*k)/2)/k,(e.clientY-r.top-(r.height-H*k)/2)/k]};
  const pull=()=>{const dx=drag.x0-drag.x,dy=drag.y0-drag.y,d=Math.hypot(dx,dy);return{a:Math.atan2(dy,dx),p:Math.min(1,d/220),d}};
  c.onpointerdown=e=>{if(over){if(net){if(net.gone)return;net.send({t:'new'})}return reset()}if(moving||(bot&&turn===1)||(net&&(turn!==net.seat||net.gone)))return;c.setPointerCapture(e.pointerId);const[x,y]=at(e);drag={x0:x,y0:y,x,y}};
  c.onpointermove=e=>{if(drag)[drag.x,drag.y]=at(e)};
  c.onpointerup=()=>{if(!drag)return;const s=pull();drag=null;if(s.d>14){local=true;net?.send({t:'shot',a:s.a,p:s.p});shoot(s.a,s.p)}};
  c.onpointercancel=()=>drag=null;
  const dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  let last=performance.now();
  function paint(now){
    raf=requestAnimationFrame(paint);
    const dt=Math.min(.05,(now-last)/1000)||0;last=now;
    // fixed small steps, so both phones see the same roll whatever their frame rate
    for(acc+=moving?dt:0;moving&&acc>=1/600;acc-=1/600){step(1/600);if(balls.every(b=>b.in||Math.hypot(b.vx,b.vy)<3)){balls.forEach(b=>b.vx=b.vy=0);settle();if(net&&local)net.send(snapshot())}}
    if(net&&!moving){const m=net.take();if(m?.t==='shot'){local=false;drag=null;shoot(+m.a,+m.p)}else if(m?.t==='state'&&m.b?.length===balls.length)restore(m);else if(m?.t==='new'&&over)reset()}
    if(net?.gone&&!over)msg='მეგობარი გავიდა თამაშიდან';
    g.fillStyle='#5a3418';g.fillRect(0,0,W,H);g.fillStyle='#0f6b46';g.fillRect(IN-8,IN-8,W-2*IN+16,H-2*IN+16);g.fillStyle='#17855a';g.fillRect(IN,IN,W-2*IN,H-2*IN);
    for(const[x,y]of POCKETS)dot(x,y,24,'#08080a');
    g.strokeStyle='#ffffff30';g.lineWidth=2;g.beginPath();g.moveTo(IN,H*.73);g.lineTo(W-IN,H*.73);g.stroke();
    if(drag&&!moving){const s=pull(),q=balls[0],ux=Math.cos(s.a),uy=Math.sin(s.a);
      g.setLineDash([8,10]);g.strokeStyle='#fff9';g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x+ux*220,q.y+uy*220);g.stroke();g.setLineDash([]);
      const back=R+6+s.p*70;g.strokeStyle='#d9a860';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(q.x-ux*back,q.y-uy*back);g.lineTo(q.x-ux*(back+260),q.y-uy*(back+260));g.stroke();
      g.fillStyle='#0008';g.fillRect(8,H*.3,14,H*.4);g.fillStyle=s.p>.7?'#ff4d4d':'#ffd35a';g.fillRect(8,H*.7-H*.4*s.p,14,H*.4*s.p)}
    for(const b of balls){if(b.in)continue;dot(b.x+3,b.y+4,R,'#0005');const col=COL[b.n>8?b.n-8:b.n];
      if(b.n>8){dot(b.x,b.y,R,'#fff8e8');g.save();g.beginPath();g.arc(b.x,b.y,R,0,7);g.clip();g.fillStyle=col;g.fillRect(b.x-R,b.y-R*.55,R*2,R*1.1);g.restore()}else dot(b.x,b.y,R,col);
      if(b.n){dot(b.x,b.y,6,'#fff');g.fillStyle='#111';g.font='bold 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(b.n,b.x,b.y+.5)}
      dot(b.x-4,b.y-5,3,'#fff6')}
    g.textAlign='center';g.textBaseline='middle';g.font='bold 22px system-ui';g.fillStyle='#fff';g.fillText(msg,W/2,H-18);
    const tag=i=>(i===turn&&!over?'▶ ':'')+names[i]+(group[i]?group[i]==='solid'?' ●':' ◐':'');
    info.textContent=tag(0)+'  |  '+tag(1)+(net&&!over&&!net.gone?turn===net.seat?' · შენი ჯერია':' · ელოდები':'');
  }
  reset();paint(performance.now());
}};

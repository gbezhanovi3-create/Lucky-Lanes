// Darts: 301, three darts a turn, finish on exactly zero. Against the computer or two on one phone.
// Drag to aim (the dart sits above your finger), let go to throw; the longer you hold, the steadier the hand, up to a point.
window.Darts={open(me,net=null,computer=true){ // net: a match against another phone
  const NUM=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],W=600,H=800,CX=300,CY=330,R=235;
  const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
  const c=el('canvas',{width:W,height:H}),g=c.getContext('2d'),info=el('div'),mode=el('button');
  let bot=computer&&!net,p,turn,darts,left,start,aim=null,msg='',over=false,timer=0,busy=false;
  const wrap=el('div',{className:'game'},el('div',{className:'row'},el('button',{textContent:'‹ ოთახში',onclick:()=>{clearTimeout(timer);cancelAnimationFrame(raf);net?.close();wrap.remove()}}),info,mode),c);
  document.body.append(wrap);
  function reset(){clearTimeout(timer);busy=false;p=(net?net.names:[me,bot?'კომპიუტერი':'მეორე']).map(n=>({n,s:301}));turn=0;darts=[];left=3;start=301;over=false;msg='გადაათრიე თითი და გაუშვი';mode.textContent=net?'🌐 ონლაინ':bot?'🤖 კომპიუტერთან':'👥 ორნი'}
  mode.onclick=()=>{if(net)return;bot=!bot;reset()};
  // what a point on the board is worth, in board radii
  function value(x,y){const r=Math.hypot(x-CX,y-CY)/R;if(r<.045)return[50,'ბული'];if(r<.1)return[25,'25'];if(r>1)return[0,'აცდა'];
    const a=(Math.atan2(x-CX,CY-y)*180/Math.PI+369)%360,n=NUM[a/18|0];
    return r>.56&&r<.65?[n*3,'T'+n]:r>.91?[n*2,'D'+n]:[n,''+n]}
  function hit(x,y){
    const[v,label]=value(x,y);darts.push([x,y]);left--;msg=label+(v?' · '+v:'');
    const q=p[turn];
    if(v>q.s){q.s=start;msg='ბევრია! ქულა უკან ბრუნდება';left=0}else q.s-=v;
    if(!q.s){over=true;msg=q.n+' მოიგო! 🏆 (შეეხე თავიდან)';return}
    if(!left){busy=true;timer=setTimeout(()=>{turn=1-turn;left=3;darts=[];start=p[turn].s;busy=false;msg=p[turn].n+' ისვრის';if(bot&&turn===1)timer=setTimeout(robot,800)},1300)}
  }
  const gauss=s=>Math.sqrt(-2*Math.log(Math.random()||1e-9))*Math.cos(6.283*Math.random())*s;
  function robot(){ // aims for the treble twenty, or for exactly what it still needs
    const s=p[1].s;let tx=CX,ty=CY-R*.605;
    if(s<=60){const n=s<=20?s:s%2===0&&s<=40?s/2:Math.min(20,s-1),dbl=s>20&&s%2===0&&s<=40,a=NUM.indexOf(n)*18*Math.PI/180,r=R*(dbl?.955:.8);tx=CX+Math.sin(a)*r;ty=CY-Math.cos(a)*r}
    hit(tx+gauss(30),ty+gauss(30));if(!over&&!busy)timer=setTimeout(robot,800);
  }
  const at=e=>{const r=c.getBoundingClientRect(),k=Math.min(r.width/W,r.height/H);return[(e.clientX-r.left-(r.width-W*k)/2)/k,(e.clientY-r.top-(r.height-H*k)/2)/k]};
  const mine=()=>!over&&!busy&&!(bot&&turn===1)&&!(net&&(turn!==net.seat||net.gone));
  c.onpointerdown=e=>{if(over){if(net){if(net.gone)return;net.send({t:'new'})}return reset()}if(!mine())return;c.setPointerCapture(e.pointerId);const[x,y]=at(e);aim={x,y:y-110,t:performance.now()}};
  c.onpointermove=e=>{if(aim){const[x,y]=at(e);aim.x=x;aim.y=y-110}};
  c.onpointerup=()=>{if(!aim)return;const w=wobble(),x=aim.x+w[0]+gauss(7),y=aim.y+w[1]+gauss(7);aim=null;net?.send({t:'hit',x,y});hit(x,y)};
  c.onpointercancel=()=>aim=null;
  // the hand sways: a lot at first, calmest after about a second, then it tires
  function wobble(){const t=(performance.now()-aim.t)/1000,a=t<1?30-20*t:10+Math.min(30,(t-1)*10);return[Math.sin(t*5.3)*a,Math.cos(t*4.1)*a]}
  const ring=(r,col)=>{g.fillStyle=col;g.beginPath();g.arc(CX,CY,r,0,7);g.fill()};
  function wedge(i,r0,r1,col){const a=(i*18-99)*Math.PI/180,b=a+Math.PI/10;g.fillStyle=col;g.beginPath();g.arc(CX,CY,r1*R,a,b);g.arc(CX,CY,r0*R,b,a,true);g.fill()}
  let raf;
  function paint(){
    raf=requestAnimationFrame(paint);
    if(net){if(!busy){const m=net.take();if(m?.t==='hit'&&!over)hit(+m.x,+m.y);else if(m?.t==='new'&&over)reset()}
      if(net.gone&&!over)msg='მეგობარი გავიდა თამაშიდან'}
    g.clearRect(0,0,W,H);ring(R+55,'#15151a');
    for(let i=0;i<20;i++){const odd=i%2;wedge(i,.1,1,odd?'#efe3c2':'#1b1b1f');wedge(i,.56,.65,odd?'#1f8a4c':'#d8303a');wedge(i,.91,1,odd?'#1f8a4c':'#d8303a');
      const a=i*18*Math.PI/180;g.fillStyle='#fff';g.font='bold 26px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(NUM[i],CX+Math.sin(a)*(R+28),CY-Math.cos(a)*(R+28))}
    ring(R*.1,'#1f8a4c');ring(R*.045,'#d8303a');
    for(const[x,y]of darts){g.strokeStyle='#dfe6ff';g.lineWidth=5;g.beginPath();g.moveTo(x,y);g.lineTo(x+14,y+30);g.stroke();g.fillStyle=turn?'#ff5fae':'#3fd0ff';g.beginPath();g.moveTo(x+10,y+22);g.lineTo(x+34,y+38);g.lineTo(x+16,y+46);g.fill();g.fillStyle='#ffd35a';g.beginPath();g.arc(x,y,4,0,7);g.fill()}
    if(aim){const w=wobble(),x=aim.x+w[0],y=aim.y+w[1];g.strokeStyle='#ffd35a';g.lineWidth=3;g.beginPath();g.arc(x,y,18,0,7);g.moveTo(x-28,y);g.lineTo(x+28,y);g.moveTo(x,y-28);g.lineTo(x,y+28);g.stroke()}
    p.forEach((q,i)=>{const x=i?450:150;g.fillStyle=i===turn&&!over?'#3b2a66':'#1c2038';g.beginPath();g.roundRect(x-135,650,270,105,18);g.fill();g.fillStyle='#cfd6ff';g.font='22px system-ui';g.fillText(q.n,x,678);g.fillStyle='#ffd35a';g.font='bold 52px system-ui';g.fillText(q.s,x,725)});
    g.fillStyle='#fff';g.font='bold 26px system-ui';g.fillText(msg,CX,625);
    info.textContent=net&&!over&&!net.gone?(turn===net.seat?'შენი ჯერია ':'ელოდები… ')+'🎯'.repeat(left):'301 · '+'🎯'.repeat(left);
  }
  reset();paint();
}};

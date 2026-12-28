// The bowler's reactions: poses, camera shots and drawn effects. Nothing here depends on the 3D model.
// pose: R/L = arm [shoulder angle, elbow bend, out (+) or in (-), forearm out/in]; legs = [hip, knee]
window.Emotions=(()=>{
  const S=Math.sin,A=Math.abs,sm=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k)},rest=[.1,.2,.2,.04];
  const both=a=>({R:a,L:a});
  const list={
    joy:{
      jump:{cam:['full'],fx:'stars',pose:t=>({...both([2.15+S(t*.3)*.18,.7,.6]),hop:A(S(t*.16))*.3,head:-.1,legR:[.25*(1-A(S(t*.16))),.6*(1-A(S(t*.16)))],legL:[.25*(1-A(S(t*.16))),.6*(1-A(S(t*.16)))]})},
      dance:{cam:['full'],fx:'notes',pose:t=>({R:[1.3+S(t*.2)*.9,.8,.5],L:[1.3-S(t*.2)*.9,.8,.5],sway:S(t*.2)*.22,hop:A(S(t*.2))*.08,legR:[0,Math.max(0,S(t*.2))*.5],legL:[0,Math.max(0,-S(t*.2))*.5]})},
      yes:{cam:['mid'],fx:'burst',pose:t=>{const p=sm(t,35,50);return{R:[1.7-1.3*p,1.6+.7*p,.25,-.1],L:rest,lean:.16*p,head:-.08,legR:[.5*p,.9*p],hop:S(Math.PI*sm(t,50,80))*.15}}},
      kiss:{cam:['mid','face'],fx:'hearts',pose:t=>{const p=sm(t,55,80);return{R:[.75+.75*p,2.1-1.9*p,-.2+.3*p,-.2+.2*p],L:rest,head:-.06}}}},
    sad:{
      cry:{cam:['mid','face'],fx:'tears',pose:t=>({...both([.75+S(t*.5)*.04,2.1,-.22,-.22]),head:.38+S(t*.45)*.03,lean:.12})},
      angry:{cam:['full','face'],fx:'anger',pose:t=>{const k=Math.max(0,S(t*.22));return{...both([.25,.6,.45]),legR:[.7*k,1.2*k],head:.14,lean:.08,sway:S(t*1.3)*.02}}},
      down:{cam:['full'],fx:'rain',pose:t=>({...both([.02,.05,.14]),head:.5+S(t*.09)*.04,lean:.2+S(t*.09)*.03,sway:S(t*.05)*.05,legR:[.08,.2],legL:[.08,.2]})},
      shock:{cam:['mid','face'],fx:'shock',pose:t=>({...both([1.5,1.6,.7,-.3]),lean:-.12*sm(t,0,30),head:-.1,sway:S(t*.9)*.015})},
      shy:{cam:['mid','face'],fx:'sweat',pose:t=>({R:[2.1,1.8+S(t*.55)*.12,.65,-.55],L:rest,head:.14,sway:S(t*.08)*.06})}}};
  const last={},other=(key,arr)=>{const a=arr.filter(v=>v!==last[key]);return last[key]=a[Math.random()*a.length|0]};
  function pick(kind,name){
    name=name||other(kind,Object.keys(list[kind]));const e=list[kind][name];
    return{kind,name,fx:e.fx,cam:e.cam,pose:alive(e.pose),yaw:other('yaw',[-.45,0,.45]),high:other('high'+kind,kind==='joy'?[0,-.6]:[0,.8])};
  }
  // follow-through: the left side trails a moment, the body never freezes, hops land softly
  const alive=f=>t=>{const a=f(t),b=f(Math.max(0,t-6)),hop=((f(Math.max(0,t-3)).hop||0)+(a.hop||0)+(f(t+3).hop||0))/3,
    arm=(v,p)=>[v[0]+S(t*.075+p)*.045,v[1]+S(t*.09+p+1)*.06,v[2],v[3]];
    return{...a,R:arm(a.R,0),L:arm(b.L,1.7),hop,head:(a.head||0)+S(t*.065)*.03,sway:(a.sway||0)+S(t*.042)*.018,
      lean:(a.lean||0)+S(t*.085)*.012+hop*.12}};
  // distance (times focal length) and the height the camera looks at
  const SHOT={full:[3.1,2.1],mid:[2.1,2.6],face:[1.55,2.95]};
  const camera=(m,t,f,x,z)=>{const name=m.cam[m.cam.length>1&&t>95?1:0],[d,y]=SHOT[name],D=d*f,yaw=m.yaw+(.7-m.yaw)*(1-sm(t,0,40));
    return{to:[x,y,z],eye:[x+D*S(yaw),y+.15+m.high*(name==='face'?.4:1),z+D*Math.cos(yaw)]}};
  // effects, in screen space around her projected eyes: a, b = eyes, d = their distance
  function draw(g,m,a,b,t){
    const d=Math.max(6,b[0]-a[0]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,fx=m.fx,
      dot=(px,py,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(px,py,rx,ry,0,0,7);g.fill()},
      line=(p,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()},
      text=(s,px,py,size,c)=>{g.font=`${size}px system-ui`;g.textAlign='center';g.fillStyle=c||'#fff';g.fillText(s,px,py)};
    g.save();g.lineCap='round';
    for(const[e,s]of[[a,-1],[b,1]]){
      dot(e[0]+s*d*.15,e[1]+d*.45,d*.22,d*.12,fx==='anger'?'#ff203080':'#ff4f7a50');
      if(fx==='tears'||fx==='rain')line([[e[0]-s*d*.22,e[1]-d*.46],[e[0]+s*d*.22,e[1]-d*.3]],'#4a2a1c',d*.08);
      if(fx==='anger')line([[e[0]-s*d*.22,e[1]-d*.28],[e[0]+s*d*.22,e[1]-d*.5]],'#4a2a1c',d*.1);
      if(fx==='tears'){line([[e[0],e[1]+d*.15],[e[0]+s*d*.12,e[1]+d*.95]],'#8fdcffcc',d*.11);
        for(let i=0;i<3;i++){const q=(t/34+i/3)%1;dot(e[0]+s*d*(.1+q*.3),e[1]+d*(.3+q*q*2.4),d*.09,d*.14,`rgba(190,234,255,${1-q*q})`)}}
    }
    for(let i=0;i<14;i++){const q=(t/50+i*.071)%1,an=i*2.4,px=x+Math.cos(an)*d*(1.5+q*2),py=y+S(an)*d*(1.2+q*1.6),size=d*(.35+.45*S(q*Math.PI));
      if(fx==='stars')text('✦',px,py,size,['#ffe45c','#ff7ad9','#7ff2ff'][i%3]);
      if(fx==='notes'&&i<6)text('♪♫'[i%2],x+(i-2.5)*d,y-d*(1+q*2),d*.8,['#ffe45c','#7ff2ff'][i%2]);
      if(fx==='hearts'&&i<7&&t>55)text('❤',x+S(q*7+i)*d*q*2,y+d*(.8-q*4),d*(.4+q),'#ff4f7a');
      if(fx==='confetti'){g.fillStyle=`hsl(${i*47},95%,62%)`;g.fillRect(x+(i-7)*d*.5,y-d*3+((t/70+i*.618)%1)*d*7,d*.18,d*.28)}
      if(fx==='rain'&&i<8){const px=x+(i-3.5)*d*.3,py=y-d*1.9+q*d*1.6;line([[px,py],[px-d*.05,py+d*.22]],'#8fdcff',d*.06)}}
    if(fx==='rain')for(let i=-2;i<3;i++)dot(x+i*d*.55,y-d*(2.2+(i%2?.2:0)),d*.55,d*.4,'#8791a8');
    if(fx==='burst'&&t>45){for(let i=0;i<10;i++){const an=i*.628,r=d*(2+S(t*.3)*.15);line([[x+Math.cos(an)*r,y+S(an)*r],[x+Math.cos(an)*r*1.35,y+S(an)*r*1.35]],'#ffe45c',d*.12)}text('YES!',x+d*2.3,y-d,d*.9,'#ffe45c')}
    if(fx==='anger')text('💢',x+d*1.3,y-d*1.2,d*(1+A(S(t*.2))*.3));
    if(fx==='shock'){text('!!',x+d*1.7,y-d*1.3,d*1.3,'#ffe45c');for(let i=-2;i<3;i++)line([[x+i*d*.35,y-d*1.5],[x+i*d*.55,y-d*2.1]],'#bfeaff',d*.08)}
    if(fx==='sweat')dot(x+d*1.05,y-d*.6+(t%60)/60*d,d*.14,d*.24,'#bfeaff');
    g.restore();
  }
  return{list,pick,camera,draw};
})();

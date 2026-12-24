// "Beach" map: visuals only. Game rules, ball/pin physics and timing stay in server.js, index.html and game3d.js.
// The animals follow the game's own state machine:
//   ROLLING  -> pins fall, then crumble into sand
//   SWEEP    (k 0..100 of the 200-tick pinsetter)  raccoon sweeps the sand off the deck
//   RACKING  (k 100..172)                           monkeys bring exactly the missing sand pins
//   IDLE     (k 172+)                               everybody is hidden again
//   RETURN   (ret.t 0..185, the game's ball return) otter rolls the coconut back to the stand
// Nothing here has a timer of its own that the game waits for, so it can never block a turn.
(()=>{
const SAND=[.86,.69,.43],SAND_D=[.66,.49,.28],BAMBOO=[.76,.58,.24],BAMBOO_D=[.46,.32,.12],ROPE=[.36,.24,.11],
  WOOD=[.40,.24,.12],LEAF=[.13,.50,.17],LEAF_D=[.06,.32,.13],LEAF_L=[.34,.63,.16],
  FUR=[.40,.22,.10],FACE=[.90,.68,.47],GREY=[.19,.18,.20],GREY_L=[.36,.34,.35],INK=[.04,.025,.02],WHITE=[.97,.95,.90],
  RAC=[.50,.36,.23],RAC_D=[.24,.15,.09],RAC_L=[.92,.82,.63],OTTER=[.34,.23,.15],OTTER_L=[.76,.62,.45];

window.BeachMap=A=>{
  const{gl,put,box,bar,mesh,decal,BALL,CYL,CONE,DISC,BOX,PINM,mul,T,S,R,RY,wx,wz,END,SPOTS,body,drawPin,ease,low,sandTex}=A;
  const DECK_F=wz(62),DECK_B=wz(-84),MZ=wz(-14)+1.5;
  const ell=(x,y,z,rx,ry,rz,c,m=20,rot)=>put(BALL,mul(T(x,y,z),rot?mul(rot,S(rx,ry,rz)):S(rx,ry,rz)),c,m);
  const Z=a=>R(0,1,a); // tilt in the screen plane
  const rod=(a,b,r,c,m=20)=>bar(a,b,r,c,m);
  const lerp=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v));
  const chain=(pts,r,cols)=>{for(let i=1;i<pts.length;i++){const c=cols[i%cols.length],rr=typeof r==='function'?r(i/pts.length):r;
    rod(pts[i-1],pts[i],rr,c);ell(...pts[i],rr,rr,rr,c)}};

  // ---- plants ----
  // one palm frond: a drooping, ragged blade from x=0 to x=1
  const FROND=(()=>{const a=[],N=14,at=(u,side,k)=>{const w=Math.sin(Math.PI*Math.min(.98,u*.92+.04))*.17*(k%2?.55:1);
      return[u,.42*u-.72*u*u+(side?-.035:0),side*w]},v=p=>a.push(p[0],p[1],p[2],0,1,.25);
    for(let k=0;k<N;k++)for(const s of[-1,1]){const u=k/N,u2=(k+1)/N,m=at(u,0,0),m2=at(u2,0,0),e=at(u+.5/N,s,0),e2=at(u2+.04,s,1);
      v(m);v(e);v(m2);v(m2);v(e);v(e2)}return mesh(a)})();
  const frond=(x,y,z,yaw,len,c,dip=0)=>put(FROND,mul(T(x,y,z),mul(RY(yaw),mul(Z(dip),S(len,len,len)))),c,20);
  function palm(x,z,h,lean,clock,size=1){
    const pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push([x+lean*u*u,-.3+h*u,z])}
    for(let i=1;i<=8;i++){rod(pts[i-1],pts[i],.26*size*(1-i*.045),i%2?WOOD:[.5,.32,.16],24);ell(...pts[i],.28*size*(1-i*.045),.07,.28*size*(1-i*.045),ROPE)}
    const[tx,ty,tz]=pts[8],sway=Math.sin(clock/55+x)*.05;
    for(let k=0;k<9;k++)frond(tx,ty,tz,k*.698+.3,(2.6+(k%3)*.45)*size,[LEAF,LEAF_D,LEAF_L][k%3],sway+(k%2?.12:-.05));
    for(let k=0;k<3;k++)ell(tx+(k-1)*.24*size,ty-.22,tz+.15,.17*size,.2*size,.17*size,[.32,.18,.08],22);
  }
  function bush(x,y,z,s,seed=0){
    for(let k=0;k<7;k++)frond(x,y,z,k*.9+seed,s*(1+(k%3)*.18),[LEAF,LEAF_D,LEAF_L][Math.abs(k+(seed|0))%3],.35+(k%2)*.4);
  }
  function flower(x,y,z,c){for(let k=0;k<5;k++)ell(x+Math.cos(k*1.256)*.11,y+Math.sin(k*1.256)*.11,z,.085,.085,.04,c);ell(x,y,z+.04,.05,.05,.04,[1,.85,.2])}
  function bamboo(a,b,r,c=BAMBOO){
    rod(a,b,r,c,24);
    const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/1.3));
    for(let i=0;i<=n;i++){const p=a.map((v,k)=>lerp(v,b[k],i/n)),q=a.map((v,k)=>lerp(v,b[k],Math.min(1,i/n+.012)));rod(p,q,r*1.18,BAMBOO_D,24)}
  }
  const lash=(x,y,z,r=.13)=>{ell(x,y,z,r,r*.8,r,ROPE);ell(x,y+r*.5,z,r*.9,r*.4,r*.9,ROPE)};
  const shell=(x,z,s,a,c)=>{ell(x,.02,z,s,s*.34,s*.8,c);for(let k=-2;k<=2;k++)rod([x,.05+s*.2,z-s*.6],[x+Math.sin(k*.42+a)*s,.04+s*.12,z+Math.cos(k*.42)*s*.55],s*.07,[c[0]*.8,c[1]*.7,c[2]*.68])};

  // ---- the whole beach around the lane ----
  function scenery(clock){
    const len=4-END,mid=(4+END)/2,far=END-13;
    box(0,6,far,70,22,.1,[0,0,0],25);                                 // sky with clouds
    box(-17,-.5,(10+far)/2,25,.2,10-far,[0,0,0],23);                  // ocean, left
    box(10.5,-.45,(10+far)/2,30,.2,10-far,SAND_D,26);                 // dry sand, right
    box(-4,-.38,(10+far)/2,3.4,.16,10-far,SAND,26);                   // shore under the ball chute
    for(let z=8;z>far;z-=1.15)ell(-5.7+Math.sin(z*.7+clock/45)*.22,-.3,z,.3,.04,.8,[.95,.98,1]); // surf line
    // green hills and jungle, behind and to the right
    for(let k=0;k<14;k++){const x=1+k*1.05+(k%3)*.3;ell(x,.3+(k%4)*.45,far+1.6+(k%2),1.5+(k%3)*.3,1.5+(k%4)*.35,.8,k%2?LEAF_D:[.08,.4,.16])}
    for(let k=0;k<9;k++)bush(2.9+k*1.15,.2+(k%3)*.35,END-3.5-(k%2)*1.5,1.5,k);
    // shallow sandy gutters with driftwood and bamboo edges
    for(const e of[-1,1]){
      put(A.GUTTER,mul(T(e*2.29,0,mid-.22),S(1,1,len+.44)),SAND_D,20);
      if(e<0)bamboo([-2.6,.04,4],[-2.6,.04,END],.085);
      else for(let z=4,k=0;z>END;z-=4.2,k++){const z2=Math.max(END,z-3.9),x=2.66+(k%2)*.05;
        rod([x,.05,z],[x+(k%2?-.06:.06),.05,z2],.17,WOOD,24);ell(x,.05,z+.02,.13,.13,.03,[.66,.46,.25]);ell(x,.05,z+.05,.07,.07,.02,[.2,.11,.05])}
    }
    // shells, pebbles and fallen leaves along the sides
    for(let k=0;k<22;k++){const e=k%2?1:-1,z=1.5-k*1.4,x=e*(3+((k*7)%5)*.13+(e<0?.45:0));
      if(k%4<2)shell(x,z,.13+(k%3)*.04,k,k%3?[.98,.66,.55]:WHITE);
      else if(k%4===2)ell(x,.0,z,.13,.07,.1,[.62,.56,.5]);
      else frond(x,.06,z,k*2.1,.9,LEAF,-.1)}
    // palms and undergrowth
    palm(-5.6,END+2,7,-.9,clock,1.05);palm(-6.6,-17,7.4,.7,clock,1.1);palm(6.9,-20,7.2,-.6,clock,1.1);
    palm(7.8,END-1,8,-1,clock,1.15);palm(-4.9,-9.5,5.8,-.5,clock,.85);
    if(!low){palm(8.6,-12,6.5,-.8,clock);palm(-9,END-4,7.5,.6,clock)}
    for(const[x,z,s]of[[3.9,-7.5,1.1],[4.3,-13,1.3],[3.8,-21,1.2],[4,END,1.4],[-4.9,-4,1]])bush(x,-.1,z,s,x*z);
    flower(3.5,.35,-10,[.95,.3,.45]);flower(3.7,.55,-22,[1,.45,.35]);flower(3.3,.3,-28,[.95,.3,.55]);
    // the start of the lane: wooden planks
    for(let k=0;k<5;k++)box(-.8+k*.4,.006,1.55,.37,.02,2.2,k%2?[.55,.34,.16]:[.62,.40,.19],24);
  }

  // ---- bamboo hut at the back of the lane ----
  function hut(clock){
    box(0,-1.25,END-.9,5,.1,1.9,[.1,.06,.03],3);
    for(let x=-2.4;x<=2.4;x+=.3)box(x,1.2,END-1.3,.28,3.4,.06,((x*10|0)%2)?[.15,.10,.05]:[.20,.13,.06],24);
    for(const e of[-1,1]){
      bamboo([e*2.46,-.2,MZ],[e*2.46,4.1,MZ],.11);bamboo([e*2.46,-.2,END-1],[e*2.46,3.2,END-1],.09,BAMBOO_D);
      bamboo([e*2.46,2.9,MZ],[e*2.46,2.9,END-1],.07);lash(e*2.46,2.86,MZ+.04);lash(e*2.46,3.74,MZ+.04);
    }
    // woven panel the monkeys hide behind
    for(let i=0;i<4;i++)bamboo([-2.6,2.93+i*.26,MZ+(i%2)*.02],[2.6,2.93+i*.26,MZ+(i%2)*.02],.125,i%2?BAMBOO_D:BAMBOO);
    for(let k=0;k<11;k++){const x=-2.3+k*.46;frond(x,3.86,MZ+.13,-1.57+Math.sin(k*2.2)*.7,.62+(k%3)*.14,[LEAF,LEAF_D,LEAF_L][k%3],-.35)}
    for(const x of[-1.7,1.55])flower(x,3.82,MZ+.22,[.95,.3,.45]);
    // two curly tails hang over the top while the monkeys wait
    for(const e of[-1,1]){const s=Math.sin(clock/28+e)*.08;
      chain([[e*1.1,3.75,MZ+.16],[e*1.18,3.35,MZ+.22],[e*(1.14+s),3.02,MZ+.23],[e*(1.3+s),2.9,MZ+.23],[e*(1.4+s),3.05,MZ+.23]],.045,[FUR])}
  }

  // ---- characters (all face the player) ----
  function eyes(x,y,z,gap,r,blink){for(const e of[-1,1]){ell(x+e*gap,y,z,r,r*blink,r*.6,WHITE);ell(x+e*gap,y,z+r*.55,r*.55,r*.6*blink,r*.35,INK,3)}}
  function monkey(x,y,z,s,clock,arms){
    const p=(a,b,c=0)=>[x+a*s,y+b*s,z+c*s],e=(a,b,c,rx,ry,rz,col)=>ell(...p(a,b,c),rx*s,ry*s,rz*s,col);
    e(0,.34,0,.24,.31,.2,FUR);e(0,.3,.14,.15,.21,.09,FACE);
    e(0,.82,.06,.3,.28,.25,FUR);
    for(const k of[-1,1]){e(k*.31,.86,.04,.12,.13,.07,FUR);e(k*.32,.86,.1,.07,.08,.04,FACE);e(k*.1,.86,.26,.13,.13,.07,FACE);
      rod(p(k*.14,.14),p(k*.25,-.06,.1),.075*s,FUR);e(k*.27,-.08,.16,.11,.06,.13,FACE);
      rod(p(k*.2,.52),p(k*.36,arms?.62:.22,.2),.065*s,FUR);rod(p(k*.36,arms?.62:.22,.2),p(k*.12,arms?.62:.04,.34),.058*s,FUR);e(k*.12,arms?.62:.04,.35,.085,.075,.07,FACE)}
    e(0,.73,.25,.17,.12,.09,FACE);eyes(...p(0,.88,.33),.095*s,.072*s,Math.sin(clock/23+x)>.985?.15:1);
    e(0,.77,.34,.035,.025,.02,INK);e(0,.69,.33,.085,.02,.02,INK);e(0,1.1,.08,.09,.1,.08,FUR);
    chain([p(.05,.16,-.18),p(.36,.08,-.22),p(.55,.34,-.2),p(.5,.66,-.18),p(.33,.66,-.18),p(.34,.5,-.18)],.045*s,[FUR]);
  }
  // raccoon with a big striped tail and a straw broom; hx,hz is where the broom head is
  function raccoon(x,z,hx,hz,clock){
    const bob=Math.abs(Math.sin(clock*.28))*.05,p=(a,b,c=0)=>[x+a,b+bob,z+c],e=(a,b,c,rx,ry,rz,col,rot)=>ell(...p(a,b,c),rx,ry,rz,col,20,rot);
    const tail=[];for(let i=0;i<=9;i++){const u=i/9,w=Math.sin(clock*.13+u*3)*.09*u;tail.push(p(.22+Math.sin(u*2.5)*.62+w,.45+u*1.75,-.25))}
    chain(tail,u=>.13+Math.sin(u*2.9)*.17,[RAC,RAC_D]);
    for(const k of[-1,1]){rod(p(k*.2,.45),p(k*.24,.08),.12,RAC);e(k*.26,.06,.12,.17,.09,.24,RAC_D)}
    e(0,.76,0,.38,.52,.32,RAC,Z(.18));e(-.07,.74,.21,.24,.38,.16,RAC_L,Z(.18));
    e(-.2,1.45,.1,.37,.31,.29,RAC);
    for(const k of[-1,1]){put(CONE,mul(T(...p(-.2+k*.24,1.63,.04)),mul(Z(-k*.4),S(.14,.32,.1))),RAC_D,20);
      e(-.2+k*.14,1.49,.34,.16,.11,.07,RAC_D,Z(k*.35));e(-.2+k*.15,1.62,.32,.11,.04,.05,RAC_L,Z(k*.35))}
    eyes(...p(-.2,1.49,.41),.12,.075,Math.sin(clock/31)>.98?.15:1);
    e(-.2,1.3,.33,.17,.12,.17,RAC_L);e(-.2,1.35,.5,.06,.045,.045,INK);e(-.2,1.23,.47,.07,.025,.03,[.55,.12,.12]);
    const grip=[lerp(x-.25,hx,.3),.82+bob,lerp(z,hz,.3)+.35],top=[x+.08,1.22+bob,z+.3],headTop=[hx,.34,hz];
    rod(top,headTop,.04,WOOD,24);
    for(const[s,g]of[[-1,top.map((v,i)=>lerp(v,headTop[i],.12))],[1,grip]]){const sh=p(s*.24-.06,1.05,.12);rod(sh,g,.085,RAC);ell(...g,.1,.09,.09,RAC_D)}
    put(CONE,mul(T(hx,0,hz),S(.34,.4,.22)),[.88,.68,.25],24);ell(hx,.35,hz,.11,.06,.09,[.7,.15,.1]);
    for(let k=-4;k<=4;k++)rod([hx,.3,hz],[hx+k*.085,.02,hz+((k&1)*.1-.05)],.018,[.94,.76,.32]);
  }
  // otter on all fours, running towards the player
  function otter(x,y,z,run,clock,push){
    const k_=1.3,hop=run?Math.abs(Math.sin(clock*.32))*.1:0,p=(a,b,c=0)=>[x+a*k_,y+b*k_+hop,z+c*k_],e=(a,b,c,rx,ry,rz,col)=>ell(...p(a,b,c),rx*k_,ry*k_,rz*k_,col),
      rod=(a,b,r,c)=>bar(a,b,r*k_,c,20),ell2=(a,r,c)=>ell(...a,r*k_,r*k_,r*k_,c);
    chain([p(0,.3,-.5),p(-.08,.24,-.85),p(-.2+Math.sin(clock*.1)*.08,.2,-1.15),p(-.3+Math.sin(clock*.1)*.14,.24,-1.4)],u=>.19*(1-u*.7),[OTTER]);
    e(0,.4,-.2,.25,.26,.52,OTTER);e(.06,.34,-.05,.19,.18,.38,OTTER_L);
    for(const k of[-1,1]){const s=run?Math.sin(clock*.32+(k>0?3.14:0))*.16:0;
      rod(p(k*.17,.28,-.5),p(k*.22,.04,-.5-s),.075,OTTER);e(k*.22,.03,-.46-s,.1,.055,.14,OTTER);
      if(push){rod(p(k*.16,.45,.12),[x+.45+k*.05,y+.45+k*.1,z+.5],.072,OTTER);ell2([x+.45+k*.05,y+.45+k*.1,z+.52],.085,OTTER)}
      else{rod(p(k*.16,.3,.14),p(k*.2,.04,.24+s),.072,OTTER);e(k*.2,.03,.28+s,.095,.055,.12,OTTER)}}
    e(0,.66,.24,.27,.24,.24,OTTER);e(0,.57,.4,.2,.13,.13,OTTER_L);
    for(const k of[-1,1]){e(k*.23,.82,.18,.075,.075,.05,OTTER);for(const d of[-.03,.04])rod(p(k*.08,.57+d,.52),p(k*.36,.56+d*3,.45),.006,WHITE)}
    eyes(...p(0,.72,.44),.105*k_,.06*k_,Math.sin(clock/27)>.98?.15:1);e(0,.63,.53,.065,.045,.04,INK);e(0,.52,.51,.07,.028,.03,[.6,.15,.15]);
  }

  // ---- scoreboard on the right with the gorilla leaning on it ----
  const face=document.createElement('canvas');face.width=512;face.height=256;const q=face.getContext('2d'),tex=gl.createTexture();let shown='',cheer=0,wasParty=0;
  function paintBoard(mask,info){
    const key=mask+'|'+info.rows.join()+info.word;if(key===shown){gl.bindTexture(3553,tex);return}shown=key;
    q.fillStyle='#f0dcab';q.fillRect(0,0,512,256);q.strokeStyle='#c7a96a55';q.lineWidth=3;
    for(let y=9;y<256;y+=17){q.beginPath();q.moveTo(0,y);q.bezierCurveTo(170,y+5,340,y-5,512,y+2);q.stroke()}
    let n=0;for(let i=0;i<10;i++)n+=mask>>i&1;
    q.fillStyle='#4a2a0c';q.textAlign='center';q.textBaseline='middle';
    q.font='900 54px system-ui';q.fillText(info.word||(n+'/10'),160,62,290);
    q.font='800 40px system-ui';info.rows.forEach((s,i)=>q.fillText(s,160,142+i*58,290));
    for(let r=0,k=0;r<4;r++)for(let j=0;j<=r;j++,k++){q.beginPath();q.arc(418+(j-r/2)*48,190-r*44,19,0,7);
      q.fillStyle=mask>>k&1?'#c2410c':'#d9c08c';q.fill();q.lineWidth=5;q.strokeStyle='#4a2a0c';q.stroke()}
    gl.bindTexture(3553,tex);gl.texImage2D(3553,0,6408,6408,5121,face);gl.texParameteri(3553,10241,9729);gl.texParameteri(3553,10242,33071);gl.texParameteri(3553,10243,33071);
  }
  function gorillaBoard(clock,n,mask,info){
    if(info.party&&/STRIKE|SPARE|TURKEY/.test(info.cheerWord)&&info.party>wasParty)cheer=260;
    wasParty=info.party;if(cheer>0&&!info.waiting)cheer-=n;
    const x=5.1,y=3.35,z=END+.6,glad=cheer>0,nod=glad?Math.sin(cheer*.2)*.09:Math.sin(clock/80)*.015,
      blink=glad?(Math.sin(cheer*.33)>.6?.1:1):Math.sin(clock/47)>.975?.1:1;
    // gorilla: behind the board, leaning over its top edge
    const gy=y+1.35;
    ell(x,gy-.3,z-.7,1.35,1.05,.6,GREY);
    ell(x,gy+1.02+nod,z-.3+nod,.66,.67,.55,GREY);ell(x,gy+1.55+nod,z-.3,.36,.3,.34,GREY);
    ell(x,gy+.9+nod*1.4,z+.12,.47,.49,.24,GREY_L);
    for(const e of[-1,1]){ell(x+e*.68,gy+1.04+nod,z-.3,.15,.18,.1,GREY_L);ell(x+e*.2,gy+1.19+nod*1.4,z+.33,.24,.09,.11,GREY,20,Z(-e*.18))}
    eyes(x,gy+1.04+nod*1.4,z+.36,.19,.1,blink);
    ell(x,gy+.79+nod*1.5,z+.34,.3,.2,.14,GREY_L);for(const e of[-1,1])ell(x+e*.09,gy+.84+nod*1.5,z+.48,.055,.04,.03,INK);
    ell(x,gy+.68+nod*1.5,z+.46,glad?.2:.15,glad?.075:.022,.03,INK);if(glad)ell(x,gy+.71+nod*1.5,z+.485,.15,.025,.02,WHITE);
    // board: two bamboo legs, a painted mat and a lashed frame
    paintBoard(mask,info);put(BOX,mul(T(x,y,z),S(3.6,1.8,.05)),[1,1,1],31);gl.bindTexture(3553,sandTex);
    for(const e of[-1,1]){bamboo([x+e*1.9,-.4,z+.05],[x+e*1.9,y+1.2,z+.05],.13);bamboo([x-2.15,y+e*.96,z+.12],[x+2.15,y+e*.96,z+.12],.12);
      for(const d of[-1,1])lash(x+e*1.9,y+d*.96,z+.16,.17);frond(x+e*1.75,y+.82,z+.2,e>0?-2.2:-.9,.8,LEAF,-.7)}
    // arms and hands resting over the top
    for(const e of[-1,1]){rod([x+e*1,gy+.2,z-.5],[x+e*1.42,gy+.12,z+.02],.3,GREY);ell(x+e*1.42,gy+.12,z+.02,.3,.3,.3,GREY);
      rod([x+e*1.42,gy+.12,z+.02],[x+e*.72,gy-.3,z+.3],.25,GREY);ell(x+e*.68,gy-.34,z+.32,.34,.2,.22,GREY_L);
      for(let f=-1;f<=1;f++)ell(x+e*.68+f*.17,gy-.5,z+.4,.085,.12,.09,GREY_L)}
  }

  // ---- sand: crumbling pins, heaps and loose grains ----
  let grains=[];
  function burst(x,y,z,num,spread,up,vx=0,vz=0){
    const rnd=()=>Math.random()-.5;
    for(let k=0;k<(low?num/3:num)&&grains.length<(low?140:460);k++)grains.push({x:x+rnd()*.22,y:y+Math.random()*.55,z:z+rnd()*.22,
      vx:rnd()*spread+vx,vy:Math.random()*up,vz:rnd()*spread+vz,life:30+Math.random()*45,w:.018+Math.random()*.038,a:Math.random()*6,
      c:[SAND,SAND_D,[.96,.82,.57]][k%3]});
  }
  function drawSand(n){
    for(const p of grains){p.life-=n;p.x+=p.vx*n;p.y+=p.vy*n;p.z+=p.vz*n;p.vy-=.0042*n;
      if(p.y<.01&&Math.abs(p.x)<2.05&&p.z>END){p.y=.01;p.vy=0;p.vx*=Math.pow(.7,n);p.vz*=Math.pow(.7,n)}
      const s=p.w*Math.min(1,p.life/16);if(s>0&&p.y>-1)put(BOX,mul(T(p.x,p.y,p.z),mul(RY(p.a),S(s,s,s))),p.c,20)}
    grains=grains.filter(p=>p.life>0&&p.y>-1);
  }
  // a heap of sand left where a pin crumbled
  const heap=(o,m,s=1)=>{decal(o+m.x,m.z,0,.42*s,.34*s,.3);ell(o+m.x,0,m.z,.3*s,.14*s,.25*s,SAND,21);
    ell(o+m.x+.19*s,.0,m.z+.1,.15*s,.09*s,.13*s,SAND_D,21);ell(o+m.x-.2*s,0,m.z-.06,.13*s,.08*s,.13*s,SAND,21)};
  function crumble(b,at){
    b.crumbled=true;b.mound={x:at.x,z:Math.max(END+.25,at.z)};
    burst(at.x,.02,at.z,34,.055,.075);
  }

  // ---- the pinsetter: k is 0 at rest and runs 1..200 while pins are being set ----
  function pinsetter(o,k,keep,pins){
    if(!(k>0&&pins.length))return;
    const full=!keep||!keep.length,stays=i=>!full&&keep.includes(i);
    const sweep=ease(k,54,98),hz=lerp(DECK_F+.25,DECK_B-.1,sweep);
    if(k<100)SPOTS.forEach((sp,i)=>{
      const b=pins[i];
      if(stays(i)){const e=ease(k,22,40),h=body(i);b.x+=(h.x-b.x)*e;b.y+=(h.y-b.y)*e;b.t*=1-e;b.h*=1-e;if(k>=40)Object.assign(b,h);drawPin(o,b);return}
      if(!b.gone&&!b.crumbled&&k>=26+i)crumble(b,A.pinPos(b));
      const m=b.mound;
      if(m&&!b.swept){
        if(k>=54&&m.z>hz-.15){m.z=hz-.2;if(Math.random()<.22)burst(o+m.x,.02,m.z,2,.03,.03,0,-.03)}
        if(m.z<=END+.2){b.swept=true;burst(o+m.x,.02,m.z,8,.03,.03,0,-.05)}else heap(o,m);
      }else if(!b.crumbled)drawPin(o,b);
    });
    // raccoon: in from the right, sweeps front to back, out again
    if(k>30&&k<126){
      const come=ease(k,30,54),go=ease(k,100,124),x=o+lerp(4.6,2.12,come-go),z=lerp(DECK_F-.1,DECK_B+.35,sweep);
      const hx=lerp(x-.75,o+Math.sin((k-54)*.33)*1.45-.1,ease(k,44,56)-ease(k,96,104));
      raccoon(x,z,hx,hz+.05,k*1.6);
    }
    if(k<100)return;
    // monkeys: hop out from behind the bamboo, set the missing pins and hop back
    const missing=SPOTS.map((_,i)=>i).filter(i=>!stays(i)).reverse(),crew=Math.min(4,missing.length),rounds=Math.ceil(missing.length/4),each=64/Math.max(1,rounds);
    const busy={};
    missing.forEach((i,j)=>{
      const who=j%4,start=101+Math.floor(j/4)*each+who*3,u=(k-start)/each,px=o+wx(SPOTS[i][0]),pz=wz(SPOTS[i][1]),b=pins[i];
      const set=k>=start+each*.48;
      if(set){if(b.crumbled||b.hit||b.gone){Object.assign(b,body(i));burst(px,0,pz,7,.035,.025)}else Object.assign(b,body(i));drawPin(o,b)}
      if(u>0&&u<1&&who<crew)busy[who]={u,px,pz,set};
    });
    SPOTS.forEach((_,i)=>{if(stays(i)){Object.assign(pins[i],body(i));drawPin(o,pins[i])}});
    for(const who in busy){
      const{u,px,pz,set}=busy[who],hx=o+(who-1.5)*1.25,out=u<.48?u/.48:u<.6?1:1-(u-.6)/.4,e=out*out*(3-2*out);
      // up over the top of the panel, then down to the spot
      const x=lerp(hx,px+(who-1.5)*.42,e),y=lerp(3,.55,e)+Math.sin(Math.PI*Math.min(1,e*1.25))*1.5*(1-e*.4),z=lerp(MZ-.5,pz-.34,clamp(e*1.6))+(e>.15&&e<.6?.9*Math.sin((e-.15)/.45*Math.PI):0);
      monkey(x,y,z,.95,k*2+who*9,!set);
      if(!set)put(PINM,T(lerp(x,px,e*e),Math.max(0,y-.02+.1*(1-e)),z+.36),[1,1,1],21);
    }
  }

  // ---- bamboo chute, coconut stand and the otter ----
  const CHUTE=-2.95;
  function chute(x){
    const far=END+.2,near=-5.2;
    for(const d of[-.2,.2]){bamboo([x+d,.34,near],[x+d,.34,-9],.065);bamboo([x+d,.34,-9],[x+d,.2,far],.065,BAMBOO_D)}
    box(x,.24,(near-9)/2,.34,.04,-9-near+.0001,BAMBOO_D,24);box(x,.17,(far-9)/2,.34,.04,-9-far,BAMBOO_D,24);
    for(const z of[-5.3,-6.8,-8.3,-10.2,-14,-19,-24])for(const d of[-.27,.27]){bamboo([x+d,-.3,z],[x+d,z<-9?.45:.6,z],.055);lash(x+d,.36,z,.08)}
    bamboo([x-.32,.55,near+.05],[x+.32,.55,near+.05],.075);
    bamboo([x,-.1,END+.1],[x,.3,END-.4],.34,BAMBOO_D);
  }
  // the coconut on its way back (t = 0..185), with the otter rolling it
  const incoming=t=>t<130?END+(-9.7-END)*t/130:-9.7+(t-130)/55*1.39;
  function otterRun(x,inc,clock){
    const t=inc?inc.t:-1,run=t>0&&t<185;
    if(run){const z=incoming(t);otter(x-.48,.05,z-.6,true,clock*1.2,true);return z}
    otter(x-.42,.08,-8.95,false,clock,false);return null;
  }

  return{scenery,hut,gorillaBoard,pinsetter,chute,otterRun,burst,drawSand,heap,CHUTE,clear:()=>{grains=[]}};
};

// ---- the flat (2D) coconut: the ball in the hand and the little ball sprite ----
window.coconutSprite=(c,band)=>{
  const q=c.getContext('2d'),r=c.width/2;
  const g=q.createRadialGradient(r*.65,r*.6,r*.1,r,r,r);g.addColorStop(0,'#c08a52');g.addColorStop(.55,'#7a4a22');g.addColorStop(1,'#34190a');
  q.fillStyle=g;q.beginPath();q.arc(r,r,r-1,0,7);q.fill();q.save();q.clip();
  for(let i=0;i<260;i++){const x=(i*47.3)%c.width,y=(i*91.7)%c.height;q.strokeStyle=i%3?'#2b140855':'#e0b47a66';q.lineWidth=1;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+4,y+7,x+2,y+13);q.stroke()}
  q.strokeStyle=`rgb(${band})`;q.lineWidth=r*.13;q.beginPath();q.ellipse(r,r*1.45,r*1.1,r*.42,0,3.3,6.1);q.stroke();q.restore();
};

// ---- coconut buttons; each keeps its ball colour as a painted ring ----
const css=[[59,95,208],[215,35,45],[25,160,80],[245,125,20],[75,75,85],[235,60,160]].map((c,i)=>
  `#game.beach #balls button:nth-child(${i+1}){background:radial-gradient(circle at 42% 34%,#160a03 0 6%,#0000 9%),radial-gradient(circle at 60% 36%,#160a03 0 6%,#0000 9%),radial-gradient(circle at 51% 50%,#160a03 0 6%,#0000 9%),radial-gradient(circle,#0000 56%,rgb(${c}) 58% 74%,#0000 76%),repeating-linear-gradient(68deg,#0000 0 2px,#e0b47a33 2px 3px),radial-gradient(circle at 36% 28%,#c08a52,#7a4a22 52%,#34190a)!important}`).join('');
document.head.append(Object.assign(document.createElement('style'),{textContent:css}));
})();

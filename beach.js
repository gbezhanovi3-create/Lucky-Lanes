// "Beach" map: visuals only. Game rules, ball/pin physics and timing stay in server.js, index.html and game3d.js.
// The animals follow the game's own state machine:
//   ROLLING  -> pins fall, then crumble into sand
//   SWEEP    (k 0..100 of the 200-tick pinsetter)  raccoon sweeps the sand off the deck
//   RACKING  (k 100..172)                           monkeys bring exactly the missing sand pins
//   IDLE     (k 172+)                               everybody is hidden again
//   RETURN   (ret.t 0..185, the game's ball return) the 3D cat (cat.js) carries the coconut back
// Nothing here has a timer of its own that the game waits for, so it can never block a turn.
(()=>{
const SAND=[.86,.69,.43],SAND_D=[.66,.49,.28],BAMBOO=[.76,.58,.24],BAMBOO_D=[.46,.32,.12],ROPE=[.36,.24,.11],
  WOOD=[.40,.24,.12],LEAF=[.13,.50,.17],LEAF_D=[.06,.32,.13],LEAF_L=[.34,.63,.16],
  FUR=[.72,.54,.17],FACE=[1,.80,.55],GREY=[.21,.21,.26],GREY_L=[.50,.47,.48],INK=[.04,.025,.02],WHITE=[.97,.95,.90],
  RAC=[.52,.50,.52],RAC_D=[.13,.11,.12],RAC_L=[.98,.95,.88],OTTER=[.46,.25,.11],OTTER_L=[.98,.83,.58];

window.BeachMap=A=>{
  const{gl,put,box,bar,mesh,decal,BALL,CYL,CONE,DISC,BOX,PINM,mul,T,S,R,RY,wx,wz,END,SPOTS,body,drawPin,ease,low,sandTex}=A;
  const DECK_F=wz(62),DECK_B=wz(-84),MZ=wz(-14)+1.5;
  const ell=(x,y,z,rx,ry,rz,c,m=20,rot)=>put(BALL,mul(T(x,y,z),rot?mul(rot,S(rx,ry,rz)):S(rx,ry,rz)),c,m);
  const Z=a=>R(0,1,a); // tilt in the screen plane
  const rod=(a,b,r,c,m=20)=>bar(a,b,r,c,m);
  const lerp=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v));
  const chain=(pts,r,cols)=>{for(let i=1;i<pts.length;i++){const c=cols[i%cols.length],rr=typeof r==='function'?r(i/pts.length):r;
    rod(pts[i-1],pts[i],rr,c);ell(...pts[i],rr,rr,rr,c)}};

  // ---- beach things ----
  function starfish(x,y,z,r,c,flat){for(let k=0;k<5;k++){const t=k*1.2566+1.5708,dx=Math.cos(t),dy=Math.sin(t);
    for(let i=0;i<4;i++){const u=i/4*r,w=r*(.3-i*.055);ell(x+dx*u,flat?y:y+dy*u,flat?z-dy*u:z,w,flat?w*.45:w,flat?w:w*.5,c)}}}
  function shellUp(x,y,z,r){for(let k=-2;k<=2;k++)ell(x+Math.sin(k*.45)*r*.75,y+Math.cos(k*.45)*r*.55,z,r*.2,r*.62,r*.16,k%2?[1,.72,.66]:[1,.92,.86],20,R(0,1,k*.45))}
  function umbrella(x,z,c1,c2){rod([x,-.3,z],[x+.25,2.5,z],.06,WHITE);
    for(let k=0;k<10;k++){const t=k*.6283;ell(x+.25+Math.cos(t)*.62,2.42,z+Math.sin(t)*.62,.56,.2,.56,k%2?c1:c2)}
    ell(x+.25,2.6,z,.8,.3,.8,c1);ell(x+.25,2.93,z,.1,.12,.1,c2)}
  function beachBall(x,z,r){const cols=[[.95,.2,.2],WHITE,[.1,.5,.95],[1,.8,.1],WHITE,[.1,.7,.45]];
    ell(x,r-.06,z,r,r,r,WHITE);for(let k=0;k<6;k++){const t=k*1.047;ell(x+Math.cos(t)*r*.14,r-.06,z+Math.sin(t)*r*.14,r*.9,r*.9,r*.9,cols[k])}
    ell(x,r*1.92,z,r*.2,r*.08,r*.2,WHITE)}
  function castle(x,z,s){const c=[.93,.73,.42],d=[.78,.57,.30];
    box(x,.18*s,z,1.0*s,.42*s,.6*s,c,21);
    for(const[dx,h]of[[-.5,.75],[0,1.05],[.5,.75]]){rod([x+dx*s,-.05,z+.12],[x+dx*s,h*s,z+.12],.19*s,c,24);
      put(CONE,mul(T(x+dx*s,h*s,z+.12),S(.25*s,.38*s,.25*s)),d,24)}
    ell(x,.12*s,z+.43*s,.11*s,.2*s,.04,[.3,.18,.08]);rod([x,1.4*s,z+.12],[x,1.72*s,z+.12],.015,WOOD);box(x+.13*s,1.66*s,z+.12,.26*s,.14*s,.02,[.95,.2,.25],20)}
  function sailboat(x,z,clock){const b=Math.sin(clock/40+x)*.06;
    ell(x,.0+b,z,.75,.17,.25,[.85,.18,.2]);rod([x,b,z],[x,1.9+b,z],.035,WOOD);
    for(let i=0;i<8;i++){const w=.72*(1-i/8);ell(x+.04+w/2,.35+i*.19+b,z,w/2+.03,.11,.03,WHITE);ell(x-.04-w*.3,.35+i*.17+b,z,w*.3+.02,.1,.03,[1,.45,.3])}}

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
    if(!low)for(let k=0;k<7;k++)frond(tx,ty+.06,tz,k*.897+.75,(1.9+(k%2)*.4)*size,[LEAF_L,LEAF][k%2],sway+.42);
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
      if(e>0)for(let z=4,k=0;z>END;z-=4.2,k++){const z2=Math.max(END,z-3.9),x=2.66+(k%2)*.05;
        rod([x,.05,z],[x+(k%2?-.06:.06),.05,z2],.17,WOOD,24);ell(x,.05,z+.02,.13,.13,.03,[.66,.46,.25]);ell(x,.05,z+.05,.07,.07,.02,[.2,.11,.05])}
    }
    // shells, pebbles and fallen leaves along the sides
    for(let k=0;k<22;k++){const e=k%2?1:-1,z=1.5-k*1.4,x=e*(3+((k*7)%5)*.13+(e<0?.45:0));
      if(k%4<2)shell(x,z,.13+(k%3)*.04,k,k%3?[.98,.66,.55]:WHITE);
      else if(k%4===2)ell(x,.0,z,.13,.07,.1,[.62,.56,.5]);
      else frond(x,.06,z,k*2.1,.9,LEAF,-.1)}
    // things to find on a beach: sun, boats, a far island, umbrella, ball, castle, starfish
    ell(-6.4,9.4,far+.4,1.15,1.15,.1,[1,.93,.45],3);ell(-6.4,9.4,far+.55,.85,.85,.1,[1,.98,.75],3);
    ell(-12.5,.1,far+1.2,4.2,1.25,.6,[.07,.42,.27]);ell(-12.5,-.35,far+1.9,4.6,.62,.4,[.93,.77,.46]);
    sailboat(-8.6,END-6,clock);sailboat(-12.8,-15,clock+90);
    umbrella(5.6,-14.5,[.95,.24,.24],WHITE);umbrella(-4.3,-27.5,[1,.72,.08],[.05,.66,.78]);
    box(4.9,.02,-14,.9,.04,1.7,[.08,.68,.78],20);box(4.9,.045,-14,.22,.04,1.7,WHITE,20);
    castle(3.75,-4.6,.85);beachBall(3.7,-1.9,.34);
    for(const[x,z,r,c]of[[3.3,-.3,.27,[1,.42,.2]],[-3.75,-2.2,.22,[.95,.3,.45]],[3.2,-9,.2,[1,.62,.15]],[3.15,-17,.24,[.95,.3,.3]]])starfish(x,.04,z,r,c,true);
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

  // ---- characters: illustrated sprites (lane-animals.webp, 3 x 2 cells of 512) that always face the player ----
  const OTTER_FRONT=0,OTTER_BACK=1,RACCOON=2,MONKEY_UP=3,MONKEY_HOLD=4,GORILLA=5;
  const atlas=new Image(),cells=[];atlas.src='/lane-animals.webp?v=2';
  function cell(k){
    if(cells[k]){gl.bindTexture(3553,cells[k]);return true}
    if(!atlas.complete||!atlas.naturalWidth)return false;
    const c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(atlas,(k%3)*512,(k/3|0)*512,512,512,0,0,512,512);
    if(k===RACCOON){const q=c.getContext('2d');q.clearRect(0,0,512,512);
      const o=(x,y,rx,ry,col)=>{q.beginPath();q.ellipse(x,y,rx,ry,0,0,7);q.fillStyle=col;q.fill();q.lineWidth=8;q.strokeStyle='#3b2a22';q.stroke()};
      o(170,470,55,26,'#4b4850');o(285,470,55,26,'#4b4850');o(228,360,108,118,'#8f8b92');o(228,378,70,84,'#d9d4cf');
      o(128,350,30,62,'#8f8b92');o(328,350,30,62,'#8f8b92');o(130,402,27,25,'#4b4850');o(326,402,27,25,'#4b4850');
      q.save();q.beginPath();q.ellipse(222,150,150,140,0,0,7);q.clip();q.drawImage(atlas,1024,0,512,512,0,0,512,512);q.restore()}
    const t=cells[k]=gl.createTexture();gl.bindTexture(3553,t);gl.pixelStorei(37441,true);gl.texImage2D(3553,0,6408,6408,5121,c);gl.pixelStorei(37441,false);
    gl.generateMipmap(3553);gl.texParameteri(3553,10241,9987);gl.texParameteri(3553,10242,33071);gl.texParameteri(3553,10243,33071);return true}
  // w = size in the world; (x,y,z) is the point under the feet
  function stand(k,x,y,z,w,tilt=0){
    if(cell(k)){gl.enable(3042);gl.blendFuncSeparate(1,771,0,1);
      put(BOX,mul(T(x,y+w*.46,z),mul(R(0,1,tilt),S(w,w,.001))),[1,1,1],32);gl.disable(3042)}
    gl.bindTexture(3553,sandTex)}

  // ---- scoreboard on the right with the gorilla leaning on it ----
  const face=document.createElement('canvas');face.width=512;face.height=256;const q=face.getContext('2d'),tex=gl.createTexture();let shown='',cheer=0,wasParty=0;
  function paintBoard(mask,info){
    const key=mask+'|'+info.rows.join()+info.word;if(key===shown){gl.bindTexture(3553,tex);return}shown=key;
    const sea=q.createLinearGradient(0,0,0,256);sea.addColorStop(0,'#0a7fa6');sea.addColorStop(1,'#19b9bd');q.fillStyle=sea;q.fillRect(0,0,512,256);
    q.strokeStyle='#04486255';q.lineWidth=3;for(let y=50;y<256;y+=52){q.beginPath();q.moveTo(0,y);q.lineTo(512,y);q.stroke()} // painted planks
    q.fillStyle='#fff6dc';q.beginPath();q.moveTo(0,256);for(let x=0;x<=512;x+=8)q.lineTo(x,226+Math.sin(x/34)*8);q.lineTo(512,256);q.fill();
    q.fillStyle='#f2cf85';q.beginPath();q.moveTo(0,256);for(let x=0;x<=512;x+=8)q.lineTo(x,238+Math.sin(x/34+.7)*6);q.lineTo(512,256);q.fill();
    let n=0;for(let i=0;i<10;i++)n+=mask>>i&1;
    q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';q.strokeStyle='#063247';
    const word=(t,size,col,y)=>{q.font='900 '+size+'px system-ui';q.lineWidth=10;q.strokeText(t,164,y,296);q.fillStyle=col;q.fillText(t,164,y,296)};
    word(info.word||(n+'/10'),76,'#ffe14d',58);info.rows.forEach((t,i)=>word(t,44,'#ffffff',132+i*56));
    for(let r=0,k=0;r<4;r++)for(let j=0;j<=r;j++,k++){q.beginPath();q.arc(420+(j-r/2)*48,182-r*44,19,0,7);
      q.fillStyle=mask>>k&1?'#ff5a3c':'#0b5f7c';q.fill();q.lineWidth=5;q.strokeStyle=mask>>k&1?'#fff':'#ffffff55';q.stroke()}
    gl.bindTexture(3553,tex);gl.texImage2D(3553,0,6408,6408,5121,face);gl.texParameteri(3553,10241,9729);gl.texParameteri(3553,10242,33071);gl.texParameteri(3553,10243,33071);
  }
  function gorillaBoard(clock,n,mask,info){
    if(info.party&&/STRIKE|SPARE|TURKEY/.test(info.cheerWord)&&info.party>wasParty)cheer=260;
    wasParty=info.party;if(cheer>0&&!info.waiting)cheer-=n;
    const x=5.1,y=3.35,z=END+.6,glad=cheer>0,nod=glad?Math.sin(cheer*.2)*.09:Math.sin(clock/80)*.015,
      blink=glad?(Math.sin(cheer*.33)>.6?.1:1):Math.sin(clock/47)>.975?.1:1;
    const gy=y+1.35;
    stand(GORILLA,x,gy-1.0+nod+(glad?Math.abs(Math.sin(cheer*.2))*.18:0),z-.3,2.7);
    // board: a driftwood frame held up by two surfboards
    paintBoard(mask,info);put(BOX,mul(T(x,y,z),S(3.6,1.8,.05)),[1,1,1],31);gl.bindTexture(3553,sandTex);
    for(const e of[-1,1]){const sx=x+e*2.05,col=e<0?[1,.36,.25]:[1,.76,.14];
      ell(sx,y-.45,z-.02,.34,2.05,.08,col,20,Z(-e*.05));ell(sx,y-.45,z+.05,.055,1.9,.03,WHITE,20,Z(-e*.05));
      rod([x-2.0,y+e*.96,z+.12],[x+2.0,y+e*.96,z+.12],.11,[.72,.52,.30],24);
      for(const d of[-1,1])lash(x+e*1.82,y+d*.96,z+.14,.15)}
    starfish(x-1.6,y-1.02,z+.3,.3,[1,.45,.22]);shellUp(x+1.55,y-.98,z+.28,.2);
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
    if(!A.lemurReady()&&k>30&&k<126){ // raccoon only if the lemur model failed to load
      const come=ease(k,30,54),go=ease(k,100,124),x=o+lerp(4.6,1.45,come-go),z=lerp(DECK_F-.1,DECK_B+.35,sweep);
      const sw=Math.sin((k-54)*.33),bob=Math.abs(Math.sin(k*.45))*.06,rx=x+sw*.5*(ease(k,44,56)-ease(k,96,104));
      stand(RACCOON,rx,bob,z+.1,2.25,sw*.09);
      // its striped tail does the sweeping
      for(let n=0;n<=18;n++){const t=n/18,r=.1+.09*Math.sin(Math.PI*Math.min(1,t*.9+.1));
        ell(rx-.2-t*2.1+sw*.7*t*t,.12+.45*(1-t)*(1-t)+bob,z-.35*Math.min(1,t*2),r,r,r,(n/3|0)%2?[.22,.2,.23]:[.56,.54,.57])}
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
      stand(set?MONKEY_UP:MONKEY_HOLD,x,y-.05,z,1.55,Math.sin(k*.2+who*2)*.07);
      if(!set)put(PINM,T(lerp(x,px,e*e),Math.max(0,y-.02+.1*(1-e)),z+.36),[1,1,1],21);
    }
  }

  // ---- the cat runs the coconut back, puts it down and runs home ----
  const CHUTE=-2.7,FAR=END+1.5,DROP=-10.2,CAT=1.55;
  let cat=null;
  function catRun(x,inc,coco){
    if(!inc)return;const t=inc.t;if(t<0)return;
    const home=t>=185,u=home?clamp((t-188)/90):clamp(t/150),z=home?lerp(DROP,FAR,u*u):lerp(FAR,DROP,u*(2-u));
    if(home&&u>=1)return;
    const run=home?clamp((t-188)/14):1-clamp((t-132)/20),crouch=Math.sin(Math.PI*clamp((t-150)/34)),
      give=clamp((t-150)/20),hold=1-clamp((t-168)/16),ph=t*.36,px=x+.5,bob=Math.abs(Math.cos(ph))*.11*run,
      yaw=Math.PI*ease(t,185,198); // turns round before heading home
    decal(px,z,0,.45-bob,.32,.35);
    cat=cat||window.CatRunner(gl);
    cat(mul(T(px,-.3+CAT*.5+bob,z),mul(RY(yaw),S(CAT,CAT,CAT))),ph,run,hold,crouch);
    if(home)return;
    // coconut: in the paws while running, then set down and rolled to the rack
    const a=.17*run+.55*crouch,dy=.14,dz=.27,hy=-.3+CAT*(.25+dy*Math.cos(a)-dz*Math.sin(a))+bob,hz=z+CAT*(.14+dy*Math.sin(a)+dz*Math.cos(a));
    const roll=clamp((t-170)/15);
    coco(lerp(px,x,give),lerp(hy,-.08,give),lerp(lerp(hz,-9.4,give),-8.31,roll),roll*5);
  }

  const lemur=k=>A.lemur(k,lerp(DECK_F+.25,DECK_B-.1,ease(k,54,98)));
  return{lemur,scenery,hut,gorillaBoard,pinsetter,catRun,burst,drawSand,heap,CHUTE,clear:()=>{grains=[]}};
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

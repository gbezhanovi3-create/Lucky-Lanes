// The third-person bowler on the classic lane. girl.glb is a still model (A-pose, no skeleton),
// so the skeleton, the weights and the throw are built here.
window.GirlBowler=(gl,main)=>{
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec2 u;uniform mat4 V;varying vec3 N;varying vec2 U;void main(){U=u;N=n;gl_Position=V*vec4(p,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;varying vec3 N;varying vec2 U;
  void main(){vec3 n=normalize(N);float d=max(dot(n,normalize(vec3(.25,.7,.65))),0.);
  vec3 rim=vec3(1.,.2,.7)*pow(max(-n.x,0.),3.)*.35+vec3(.15,.8,1.)*pow(max(n.x,0.),3.)*.35;
  rim*=clamp((length(N)-.6)*2.5,.15,1.);
  gl_FragColor=vec4(texture2D(t,U).rgb*(.62+.55*d)+rim,1.);}`));
  ['p','n','u'].forEach((a,i)=>gl.bindAttribLocation(pr,i,a));gl.linkProgram(pr);
  const uV=gl.getUniformLocation(pr,'V'),tex=gl.createTexture(),pb=gl.createBuffer(),nb=gl.createBuffer(),ub=gl.createBuffer();
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
    dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>mul(v,1/(Math.hypot(...v)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=(k,a,b)=>{const t=clamp((k-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  // rotation that carries direction a onto direction b
  const turn=(a,b)=>{a=unit(a);b=unit(b);const v=cross(a,b),c=Math.max(-.999,dot(a,b)),k=1/(1+c);
    return q=>add(add(mul(q,c),cross(v,q)),mul(v,dot(v,q)*k))};
  // joints in model space (she faces +z, so her right side is -x)
  const J=s=>({sh:[s*.093,.288,-.022],el:[s*.175,.155,-.022],tip:[s*.297,-.03,0],hip:[s*.056,-.015,0],kn:[s*.052,-.222,0],an:[s*.056,-.425,-.02]});
  // the hand in the proportions the grip was designed for, and back again
  const HW=[-.2686,.0145,.0128],HC=[-.2435,.0275,.031],toGrip=p=>p.map((v,i)=>HC[i]+(v-HW[i])*1.1),fromGrip=p=>p.map((v,i)=>HW[i]+(v-HC[i])/1.1);
  const R=J(-1),L=J(1);
  const segD=(p,a,b)=>{const d=sub(b,a),t=clamp(dot(sub(p,a),d)/dot(d,d));return[Math.hypot(...sub(p,add(a,mul(d,t)))),t]};
  let headV,P,UV,I,W,out,norm,weld,acc_n,verts,placed,lock,ready=false;
  function weigh(p){ // up to two bones per vertex: 0 body, 1/2 right arm, 3/4 left arm, 5/6 right leg, 7/8 left leg, 9/10 feet, 11/12 hands
    const[x,y,z]=p,s=x<0?-1:1,j=s<0?R:L,o=s<0?0:2,leg=s<0?0:2;
    // arms hang clear of the body in the A-pose, so distance to the arm bones is enough
    const[du,tu]=segD(p,j.sh,j.el),[df]=segD(p,j.el,add(j.tip,mul(sub(j.tip,j.el),.45))),ax=Math.abs(x);
    if(ax>.148&&y<.132){const t=segD(p,j.el,add(j.tip,mul(sub(j.tip,j.el),.45)))[1]*1.45;return[2+o,11+o/2,sm(t,.66,.86)]} // forearm into wrist and hand
    const line=y>.29?.082:y>.24?.098-(y-.24)*.32:.098-(.24-y)*.2;
    if(y<.33&&y>.11&&ax>line&&Math.min(du,df)<(y>.23?.062:.055)){
      if(tu<.5&&du<=df)return[0,1+o,1];
      return[1+o,2+o,sm(du-df,-.018,.018)];
    }
    // hips: the leg takes over gradually, and less so near the middle, so the shorts fold without notches
    if(y<-.4)return[6+leg,9+leg/2,sm(-y,.41,.44)];
    if(y<-.11)return[5+leg,6+leg,sm(-y,.195,.255)];
    if(y<.015){const k=sm(-y,-.015,.11);return[0,5+leg,mix(k*sm(ax,-.02,.05),k,sm(-y,.075,.11))]}
    return[0,0,0];
  }
  // the right hand: joint axis, the palm's facing, and the ball it grips. Lengths in model units.
  const AXIS=unit(sub(R.tip,R.el)),BR=.3/3.6;
  let G,GW,TW,ballAt,holeAt=[],PALM,ALONG;
  const spin=(p,a,o)=>{const q=sub(p,o),c=Math.cos(a),s=Math.sin(a);return add(o,add(add(mul(q,c),mul(cross(AXIS,q),s)),mul(AXIS,dot(AXIS,q)*(1-c))))};
  // bend the hand round the ball: middle finger, ring finger and thumb go into its three holes,
  // every other part of the hand is laid on the surface and can never pass through it
  function buildGrip(){
    const at=i=>toGrip([P[i*3],P[i*3+1],P[i*3+2]]),ids=[];
    for(let i=0;i<P.length/3;i++){const x=P[i*3],y=P[i*3+1];if(x<-.245&&y<.045&&(W[i][0]===2||W[i][1]===11))ids.push(i)}
    const isThumb=i=>at(i)[2]>.052&&at(i)[1]<.012,band=z=>z<.019?0:z<.0305?1:z<.042?2:3; // pinky, ring, middle, index
    const line=(set,top,bottom)=>{const pts=[];for(let y=top;y>bottom-.004;y-=.007){let n=0,sx=0,sz=0;for(const i of set){const c=at(i);if(Math.abs(c[1]-y)<.0055){n++;sx+=c[0];sz+=c[2]}}
      if(n)pts.push([sx/n,y,sz/n])}return pts};
    const near=(pts,p)=>{let best,d0=9,l=0;for(let s=0;s<pts.length-1;s++){const a=pts[s],b=pts[s+1],tx=b[0]-a[0],ty=b[1]-a[1],len=Math.hypot(tx,ty),
        k=clamp(((p[0]-a[0])*tx+(p[1]-a[1])*ty)/(len*len),s?0:-1,s<pts.length-2?1:1.6),dx=p[0]-a[0]-tx*k,dy=p[1]-a[1]-ty*k,d=Math.hypot(dx,dy);
      if(d<d0){d0=d;best={l:l+k*len,up:(-dx*ty+dy*tx)/len,z:a[2]+(b[2]-a[2])*clamp(k)}}l+=len}return best};
    const palm=line(ids.filter(i=>!isThumb(i)),.032,-.024),wrist=palm[0],knuckle=palm[palm.length-1];
    ALONG=unit([knuckle[0]-wrist[0],knuckle[1]-wrist[1],0]);PALM=[-ALONG[1],ALONG[0],0];
    const fingers=[0,1,2,3].map(f=>[...palm,...line(ids.filter(i=>!isThumb(i)&&at(i)[1]<-.026&&band(at(i)[2])===f),-.031,-.062)]);
    const thumbSet=ids.filter(isThumb),thumb=[near(palm,[-.245,.016,.05]),...line(thumbSet,.008,-.026)].map(p=>p.length?p:[-.243,.016,.05]);
    const len=pts=>pts.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0),palmLen=len(palm),thumbBase=near(palm,thumb[0]).l;
    const U0=.03,MID=.033;
    ballAt=add(add([wrist[0],wrist[1],MID],mul(ALONG,U0)),mul(PALM,.009+BR));
    const onBall=(u,w,h)=>{const t=add(mul(ALONG,u-U0),[0,0,w]),d=Math.hypot(...t),th=d/BR,dir=add(mul(PALM,-Math.cos(th)),mul(unit(t),Math.sin(th)));
      return add(ballAt,mul(dir,BR+h))};
    G=new Float32Array(P.length);GW=new Float32Array(P.length/3);TW=new Float32Array(P.length/3);
    for(let i=0;i<P.length/3;i++){const p=[P[i*3],P[i*3+1],P[i*3+2]];if(p[0]<0&&(W[i][0]===2||W[i][1]===11))TW[i]=sm(dot(sub(p,R.el),AXIS)/Math.hypot(...sub(R.tip,R.el)),.05,.72)}
    for(const i of ids){const p=at(i),low=p[1]<-.026,f=band(p[2]);
      const q=near(low?fingers[f]:palm,p),half=mix(.009,.0055,sm(q.l,palmLen-.012,palmLen+.008));
      let u=q.l,w=(p[2]-MID)*1.08,h=clamp(half-q.up,0,.02);
      if((f===1||f===2)&&low)h-=.024*sm((q.l-palmLen)/(len(fingers[f])-palmLen),.55,.8);
      // the thumb, eased into the palm so the web between them stays smooth
      const tk=sm(p[2],.044,.058)*sm(-p[1],-.024,-.004);
      if(tk){const t=near(thumb,p),k=t.l/len(thumb);u=mix(u,thumbBase+t.l,tk);w=mix(w,.02+.014*sm(k,0,.6)+(p[2]-t.z)*.8,tk);
        h=mix(h,clamp(.0065-t.up,0,.015)-.024*sm(k,.56,.8),tk)}
      const to=fromGrip(onBall(u,w,h));G[i*3]=to[0];G[i*3+1]=to[1];G[i*3+2]=to[2];GW[i]=sm(u,.004,.026)}
    const thumbTip=thumbBase+len(thumb)*.68,reach=f=>palmLen+(len(fingers[f])-palmLen)*.66;
    holeAt=[onBall(reach(1),(.0245-MID)*1.08,0),onBall(reach(2),(.036-MID)*1.08,0),onBall(thumbTip,.034,0)].map(fromGrip);ballAt=fromGrip(ballAt);
  }

  (async()=>{
    const r=await fetch('/girl.glb');if(!r.ok)return;
    const d=await r.arrayBuffer(),dv=new DataView(d),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(d,20,len))),bin=28+len;
    const prim=j.meshes[0].primitives[0];
    const acc=(i,w)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
      return new T(d.slice(bin+(v.byteOffset||0)+(a.byteOffset||0),bin+(v.byteOffset||0)+(a.byteOffset||0)+a.count*w*T.BYTES_PER_ELEMENT))};
    P=acc(prim.attributes.POSITION,3);UV=acc(prim.attributes.TEXCOORD_0,2);const all=acc(prim.indices,1);
    const seen=new Map();weld=[];for(let i=0;i<P.length/3;i++){const key=[0,1,2].map(c=>Math.round(P[i*3+c]*2000)).join();if(!seen.has(key))seen.set(key,i);weld.push(seen.get(key))}
    W=[];for(let i=0;i<P.length/3;i++)W.push(weigh([P[i*3],P[i*3+1],P[i*3+2]]));
    const head=[];for(let i=0;i<P.length/3;i++)head.push(P[i*3+1]>.35);
    I=Array.from(all);
    // the ringlets are the vertices painted from the strand patch of the texture
    lock=W.map(()=>false); // ponytail moves with the head
    // shoulders and armpits: spread the arm weight across neighbours, so nothing creases or tears there
    const nb=new Map();for(let t=0;t<I.length;t+=3)for(let c=0;c<3;c++){const a=weld[I[t+c]],b=weld[I[t+(c+1)%3]];if(!nb.has(a))nb.set(a,new Set());if(!nb.has(b))nb.set(b,new Set());nb.get(a).add(b);nb.get(b).add(a)}
    const free=[...nb.keys()].filter(i=>{const ax=Math.abs(P[i*3]),y=P[i*3+1];return ax>.065&&ax<.175&&y>.17&&y<.33&&!(W[i][0]>0&&W[i][1]>0)}); // the elbow keeps its own blend
    let k=W.map(([a,b,v])=>a===0&&b>=1&&b<5?v:a>=1&&a<5?1:0);
    for(let n=0;n<14;n++){const next=k.slice();for(const i of free){let t=0;for(const m of nb.get(i))t+=k[m];next[i]=(k[i]+t/nb.get(i).size)/2}k=next}
    const moved=new Set(free);for(let i=0;i<W.length;i++){const w=weld[i];if(moved.has(w))W[i]=k[w]>.001?[0,P[i*3]<0?1:3,k[w]]:[0,0,0]}
    buildGrip();
    headV=head;
    out=new Float32Array(I.length*3);norm=new Float32Array(I.length*3);
    const uv=new Float32Array(I.length*2);I.forEach((v,i)=>{uv[i*2]=UV[v*2];uv[i*2+1]=UV[v*2+1]});
    gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
    const v=j.bufferViews[j.images[0].bufferView],img=new Image();
    img.src=URL.createObjectURL(new Blob([new Uint8Array(d,bin+(v.byteOffset||0),v.byteLength)],{type:'image/png'}));
    await img.decode();
    const was=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D,was);ready=true;
  })().catch(e=>console.error('girl model',e));

  const SIZE=3.6; // her height in lane units
  const cache={};
  function paint(V,fresh){
    const was=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.useProgram(pr);gl.uniformMatrix4fv(uV,false,V);gl.bindTexture(gl.TEXTURE_2D,tex);
    [[pb,out,3],[nb,norm,3],[ub,null,2]].forEach(([buf,data,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);if(data&&fresh)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});
    gl.drawArrays(gl.TRIANGLES,0,I.length);
    gl.disableVertexAttribArray(2);gl.useProgram(main);gl.bindTexture(gl.TEXTURE_2D,was);
  }
  // wind: 48..1 while the arm swings, follow: 30..1 after the release.
  // want: the colour she should be holding (null: none). spot(c): where that ball sits on the return rack.
  const gait={phase:0,amp:0,dir:1,yaw:0},pos={x:null,z:0,vx:0,vz:0};
  let faceBack=false,waveT=0,carry=0,twist=0,grip=0,pull=0,left=0,leftV=0,last=0,held=null,trip=null;
  const rot=(a,p,o)=>{const c=Math.cos(a),s=Math.sin(a),y=p[1]-o[1],z=p[2]-o[2];return[p[0],o[1]+y*c+z*s,o[2]+z*c-y*s]};
  const lerp3=(a,b,t)=>unit([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]);
  function draw(V,{ballX,wind,follow,want=null,spot,instant=false,mood,k=0,time=0,now=0,oz=0,aim=false,draw:drawn=0}){
    const ms=performance.now(),dt=Math.min(.05,Math.max(.001,(ms-last)/1000)),fresh=ms-last>400;last=ms;
    const e=mood?mood.pose(time):null,home={x:(ballX-100)/40-.55,z:wind&&!faceBack?mix(2.25,1.3,sm(1-wind/48,0,1))+oz*wind/48:(follow&&!faceBack)||mood?1.3:2.25+oz};
    if(instant||mood||trip)faceBack=false;
    if(pos.x===null||fresh){pos.x=home.x;pos.z=home.z;pos.vx=pos.vz=0;gait.amp=0;trip=null}
    // the ball trip: put the old ball back in its own place, take the new one, walk back
    if(wind||follow||mood){trip=null;if(wind)held=want;else held=null}
    else if(want===null){held=null;trip=null}
    else if(instant){held=want;trip=null} // the computer or a remote rival already has its ball
    else if(!trip&&want!==held)trip={step:'walk',goal:held===null?'take':'put',c:held===null?want:held,t:0,back:{x:pos.x,z:pos.z}};
    let reach=0,target=home,ball=null;
    if(trip){
      if(trip.step==='walk'&&trip.goal==='take')trip.c=want;
      if(trip.goal!=='home'){ball=spot(trip.c);target={x:ball[0]-.95,z:ball[2]+.45}}
      const far=Math.hypot(target.x-pos.x,target.z-pos.z);
      if(trip.step==='walk'){if(far<.05){if(trip.goal==='home')trip=null;else{trip.step='down';trip.t=0}}}
      else{trip.t+=dt;
        if(trip.step==='down'){reach=sm(trip.t,0,.6);
          if(trip.t>=1.05){held=trip.goal==='take'?trip.c:null;trip.step='up';trip.t=0}}
        else{reach=1-sm(trip.t,0,.55);
          if(trip.t>=.55){trip.step='walk';trip.goal=held===want?'home':held===null?'take':'put';trip.c=held===null?want:held}}}
    }
    // her position glides after the target, so a jumpy joystick never shakes her
    {const dx=target.x-pos.x,dz=target.z-pos.z,d=Math.hypot(dx,dz);let vx=0,vz=0;
      if(trip){const v=trip.step==='walk'?Math.min(2.7,d*4.5+.25):0;if(d>.001){vx=dx/d*v;vz=dz/d*v}}
      else if(d>.003){const v=Math.min(2.8,d*7);vx=dx/d*v;vz=dz/d*v}
      const q=1-Math.exp(-dt*(trip?11:14));pos.vx+=(vx-pos.vx)*q;pos.vz+=(vz-pos.vz)*q;
      if(wind||follow){pos.x=home.x;pos.z=home.z}else{pos.x+=pos.vx*dt;pos.z+=pos.vz*dt}}
    const speed=Math.hypot(pos.vx,pos.vz),moving=!wind&&!follow&&!mood&&speed>.05;
    gait.amp+=((moving?Math.min(1,.5+speed*.35):0)-gait.amp)*(1-Math.exp(-dt*(moving?10:7)));
    if(gait.amp<.01&&!moving)gait.amp=0;
    // she turns the way she is going; coming back with the joystick she turns round, faces you and walks forward
    let yaw=0;
    if(trip&&trip.step!=='walk'&&ball)yaw=Math.atan2(-(ball[0]-pos.x),-(ball[2]-pos.z))+.35;
    else if(moving){const back=pos.vz>Math.abs(pos.vx)*.6&&!trip;gait.dir=1;yaw=Math.atan2(-pos.vx,-pos.vz);if(!trip){if(back)faceBack=true;else if(pos.vz<-.15)faceBack=false;if(!faceBack)yaw=clamp(yaw,-1.15,1.15)}}
    else if(faceBack)yaw=Math.PI; // she stays turned to you until you walk her forward again
    {let d=yaw-gait.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));gait.yaw+=d*(1-Math.exp(-dt*9))}
    if(gait.amp)gait.phase+=dt*clamp(speed*4,5.5,10)*gait.dir;
    // the arm with the ball follows the finger; the free arm swings forward with a little weight of its own
    if(!wind){const to=aim&&held!==null?drawn:0;pull+=(to-pull)*(1-Math.exp(-dt*10));if(Math.abs(to-pull)<.004)pull=to}
    {const to=held!==null&&((aim&&!wind)||(wind&&wind>19))?.45+.55*pull:0;leftV+=((to-left)*38-leftV*10.5)*dt;left+=leftV*dt;
      if(Math.abs(to-left)<.003&&Math.abs(leftV)<.01){left=to;leftV=0}}
    {const to=held!==null&&!mood?1:trip&&trip.step==='down'&&trip.goal==='take'?sm(trip.t,.55,.95):0; // fingers close once the hand rests on the ball
      grip+=(to-grip)*(1-Math.exp(-dt*(to>grip?18:8)));if(Math.abs(to-grip)<.01||fresh||mood)grip=to}
    {const to=trip&&held!==null&&trip.step!=='down'?1:0;carry+=(to-carry)*(1-Math.exp(-dt*5));if(Math.abs(to-carry)<.01||wind||follow||mood||fresh)carry=to}
    // one wrist angle for the whole time she handles a ball: on top of it when picking up, never turned during the throw
    {const to=!mood&&(held!==null||wind||follow||(trip&&trip.step==='down'))?1:0;twist+=(to-twist)*(1-Math.exp(-dt*(to?7:3)));if(Math.abs(to-twist)<.01||fresh)twist=to}
    if(wind)gait.yaw=faceBack?Math.PI:0;
    api.back=faceBack&&!trip&&Math.cos(gait.yaw)<-.9;
    api.hand=held;api.hasBall=held!==null;api.busy=!!trip;api.x=pos.x+.55;
    const key=wind||follow||mood||trip||faceBack||(grip>0&&grip<1)||gait.amp||(carry>0&&carry<1)||(twist>0&&twist<1)||pull||left||Math.abs(gait.yaw)>.01?null:pos.x.toFixed(3)+'|'+pos.z.toFixed(3)+'|'+held+'|'+Math.floor(now/4);
    if(key&&key===cache.key){paint(V,false);return cache.hand}

    let th=.04,el=.16,lean=0,stride=0;
    if(pull&&!wind){th=mix(.04,-1.75,pull);el=mix(.16,.06,pull);lean=.34*pull}
    if(wind){const q=1-wind/48,from=mix(.04,-1.75,pull),low=Math.min(-1.2,from);th=q<.55?mix(from,low,sm(q,0,.55)):mix(low,.7,sm(q,.55,1));el=.08;
      stride=sm(q,.25,.9);lean=mix(.34*pull,.42,sm(q,.2,.8))}
    else if(follow){const n=1-follow/30;th=mix(.7,2.1,sm(n,0,.55));th=mix(th,1,sm(n,.6,1));stride=1;lean=.42-.15*n}
    if(carry){th=mix(th,.12,carry);el=mix(el,1.35,carry)}
    if(reach){lean=1.15*reach} // a soft bend: the knees do the rest
    const A=gait.amp*(1-stride),sway=Math.sin(gait.phase),swing=.38*A*sway*gait.dir,breathe=Math.sin(ms/900)*.012;
    const armDir=(s,t,inward)=>unit([s*inward,-Math.cos(t),Math.sin(t)]);
    const limb=(j,s,d1,d2,flex)=>{const r1=turn(sub(j.el,j.sh),d1),elbow=add(j.sh,r1(sub(j.el,j.sh))),r2=turn(sub(j.tip,j.el),d2);
      const first=p=>add(j.sh,r1(sub(p,j.sh))),second=p=>add(elbow,r2(sub(p,j.el))),w=second(add(j.el,mul(sub(j.tip,j.el),.76)));
      return[first,second,p=>rot(flex,second(p),w)]};
    const arm=(j,s,t,bend,inward,fore,flex=0)=>limb(j,s,armDir(s,t,inward),armDir(s,t+bend,fore??inward*.6),flex);
    const legs=(j,t,knee,pitch)=>{const k2=rot(t,j.kn,j.hip),shin=p=>add(k2,sub(rot(t-knee,p,j.kn),j.kn)),an=shin(j.an);
      return[p=>rot(t,p,j.hip),shin,p=>add(an,sub(rot(pitch,p,j.an),j.an))]};
    // walk cycle: legs alternate, the knee bends while the leg comes through, the foot rolls heel to toe
    const leg=(j,sgn,off,lunge)=>{const ph=gait.phase+off,sw=Math.sin(ph),lift=Math.max(0,Math.cos(ph)*gait.dir);
      return legs(j,lunge[0]+.48*A*sw,lunge[1]+A*(.07+.95*lift),A*(.24*sw-.2*lift)*gait.dir-(sgn<0?.45*stride:0))};
    const lr=e?.legR||(reach?[1.05*reach,1.9*reach]:[-.6*stride+.16*pull,.35*stride+.3*pull]),
      lf=e?.legL||(reach?[.8*reach,1.55*reach]:[.75*stride+.3*pull,.95*stride+.36*pull]);
    const rl=leg(R,-1,0,lr),ll=leg(L,1,Math.PI,lf);
    let rd1=armDir(-1,th-swing*(held===null?1:.35),held===null?.15:.23),rd2=armDir(-1,th+el-swing*(held===null?1:.35)+.18*A,held===null?.08:.14),
      leftArm=arm(L,1,mix(.04,1.42,left)+(wind||follow?.35*stride:0)+swing*(1-clamp(left)),mix(.16,.22,left)+.18*A+.22*A*Math.max(0,-sway),mix(.15,.42,left)+(wind||follow?.45*stride:0),mix(.08,.3,left),breathe);
    const a=e?Math.PI*k+(e.spin||0):gait.yaw*(faceBack?1:1-stride),ca=Math.cos(a),sa=Math.sin(a),hop=(e?.hop||0)*k,side=(e?.sway||0)*k;
    const cl=Math.cos(lean),sl=Math.sin(lean),bend=(p,w)=>{if(!w)return p;const y=p[1],z=p[2];return[p[0],y*cl-z*sl,z*cl+y*sl]};
    const palmTurn=(dir,want)=>{const r=turn(sub(R.tip,R.el),dir),v1=r(PALM),v2=r(cross(AXIS,PALM));return Math.atan2(dot(want,v2),dot(want,v1))};
    const K=palmTurn(armDir(-1,.2,.15),[0,0,-1]); // palm back when hanging = palm down when reaching forward
    // bend down and put the hand exactly on the ball: two-bone reach towards its place on the rack
    if(reach&&ball){
      let floor=9;for(const[j,f]of[[R,rl],[L,ll]])for(const z of[-.05,.08])floor=Math.min(floor,f[2]([j.an[0],-.5,z])[1]);
      const X=(pos.x-ball[0])/SIZE,Z=(pos.z-ball[2])/SIZE,m=[ca*X-sa*Z,(ball[1]+.01)/SIZE+floor,sa*X+ca*Z],
        t=[m[0],m[1]*cl+m[2]*sl,m[2]*cl-m[1]*sl],l1=Math.hypot(...sub(R.el,R.sh)),l2=Math.hypot(...sub(ballAt,R.el)),pole=[-.7,0,-1];
      let goal=t,d1,d2;
      for(let it=0;it<14;it++){const v=sub(goal,R.sh),d=clamp(Math.hypot(...v),Math.abs(l1-l2)+.01,l1+l2-.002),n=unit(v),c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),
          perp=unit(sub(pole,mul(n,dot(pole,n))));
        d1=add(mul(n,c),mul(perp,Math.sqrt(1-c*c)));d2=unit(sub(mul(n,d),mul(d1,l1)));
        const arm=limb(R,-1,d1,d2,0),got=arm[1](spin(ballAt,K,R.el));
        goal=add(goal,mul(sub(t,got),.7))}
      rd1=lerp3(rd1,d1,reach);rd2=lerp3(rd2,d2,reach);
    }
    let rightArm=limb(R,-1,rd1,rd2,breathe);
    // facing you: every few seconds she waves with her free hand
    waveT=api.back&&!moving&&!wind&&!follow&&!aim?waveT+dt:0;
    {const c=waveT%5,w=sm(c,1.5,2)*(1-sm(c,3.4,3.9));if(w)leftArm=arm(L,1,mix(.04,1.1,w),mix(.16,1.7,w),mix(.15,.75,w),mix(.08,.5+.4*Math.sin(waveT*9),w))}
    if(e){stride=0;lean=(e.lean||0)*k;
      const pose=(j,s,a)=>arm(j,s,mix(.04,a[0],k),mix(.16,a[1],k),mix(.15,a[2],k),a[3]);
      rightArm=pose(R,-1,e.R);leftArm=pose(L,1,e.L)}
    const roll=e?0:K*twist,ballNow=spin(ballAt,roll,R.el);
    const T=[null,rightArm[0],rightArm[1],leftArm[0],leftArm[1],rl[0],rl[1],ll[0],ll[1],rl[2],ll[2],rightArm[2],leftArm[2]];
    const c2=Math.cos(lean),s2=Math.sin(lean),tilt=(p,w)=>{if(!w)return p;const y=p[1],z=p[2];return[p[0],y*c2-z*s2,z*c2+y*s2]};
    const hp=(e?.head||0)*k-.45*reach,hc=Math.cos(hp),hs=Math.sin(hp),NY=.35,NZ=-.025,
      neck=(y,z)=>Math.max(sm(y-Math.max(0,z)*.12,.328,.368),z<-.055?sm(y,.27,.3):0), // the chin belongs wholly to the head
      head=p=>{const w=neck(p[1],p[2]);if(!w||!hp)return p;const y=p[1]-NY,z=p[2]-NZ;return[p[0],mix(p[1],NY+y*hc-z*hs,w),mix(p[2],NZ+z*hc+y*hs,w)]};
    // every bone move is affine: turn each into twelve numbers once, then skin without allocating
    const mat=f=>{const o=f([0,0,0]),x=f([1,0,0]),y=f([0,1,0]),z=f([0,0,1]);return[x[0]-o[0],y[0]-o[0],z[0]-o[0],o[0],x[1]-o[1],y[1]-o[1],z[1]-o[1],o[1],x[2]-o[2],y[2]-o[2],z[2]-o[2],o[2]]};
    const M=T.map(f=>f&&mat(f)),Mt=mat(p=>tilt(p,1)),Mh=mat(p=>{const y=p[1]-NY,z=p[2]-NZ;return[p[0],NY+y*hc-z*hs,NZ+z*hc+y*hs]});
    const n=W.length,v=verts||(verts=new Float32Array(n*3)),w=placed||(placed=new Float32Array(n*3));
    const apply=(m,x,y,z,o,t)=>{o[0]=x+t*(m[0]*x+m[1]*y+m[2]*z+m[3]-x);o[1]=y+t*(m[4]*x+m[5]*y+m[6]*z+m[7]-y);o[2]=z+t*(m[8]*x+m[9]*y+m[10]*z+m[11]-z)};
    const q=[0,0,0],r=[0,0,0];let low=9;
    // ringlets hang: as she bends they keep falling towards the floor
    const hc2=Math.cos(-lean*.4),hs2=Math.sin(-lean*.4),piv=tilt([0,.41,-.03],1);
    for(let i=0;i<n;i++){let x=P[i*3],y=P[i*3+1],z=P[i*3+2];const[a0,b,kk]=W[i];
      if(reach&&y>-.13&&y<.05&&z<-.03&&Math.abs(x)<.14)z+=(-.03-z)*.5*reach*sm(y,-.13,-.07)*(1-sm(y,0,.05)); // seat stays in shape as she bends
      if(GW[i]&&grip){const t=GW[i]*grip;x+=(G[i*3]-x)*t;y+=(G[i*3+1]-y)*t;z+=(G[i*3+2]-z)*t}
      if(roll&&TW[i]){const s=spin([x,y,z],roll*TW[i],R.el);x=s[0];y=s[1];z=s[2]}
      q[0]=x;q[1]=y;q[2]=z;if(a0)apply(M[a0],x,y,z,q,1);else if(b>4)apply(Mt,x,y,z,q,sm(y,-.02,.08));
      if(kk){r[0]=x;r[1]=y;r[2]=z;if(b)apply(M[b],x,y,z,r,1);q[0]+=(r[0]-q[0])*kk;q[1]+=(r[1]-q[1])*kk;q[2]+=(r[2]-q[2])*kk}
      if(hp&&y>.27&&!a0)apply(Mh,q[0],q[1],q[2],q,neck(y,z));
      if((a0<5||a0>10)&&(b<5||b>10))apply(Mt,q[0],q[1],q[2],q,a0&&b?1:sm(y,-.02,.08)); // the arms lean as a whole, however low the hands hang
      if(lock[i]&&lean){const t=sm(.42-y,0,.11),dy=q[1]-piv[1],dz=q[2]-piv[2];q[1]+=t*(dy*hc2-dz*hs2-dy);q[2]+=t*(dz*hc2+dy*hs2-dz)}
      v[i*3]=q[0];v[i*3+1]=q[1];v[i*3+2]=q[2];if(q[1]<low)low=q[1]}
    // place her in the world: turned the way she walks, feet on the floor
    const gx=pos.x,gz=pos.z,world=p=>[gx+side-(ca*p[0]+sa*p[2])*SIZE,(p[1]-low)*SIZE+hop,gz-(ca*p[2]-sa*p[0])*SIZE];
    const face=(x,y,z)=>world(tilt(head([x,y,z]),1));
    api.face={x:gx,y:0,z:gz,eyes:[face(-.02,.43,.05),face(.018,.43,.05)],top:face(0,.5,0)};
    for(let i=0;i<n*3;i+=3){const X=v[i],Y=v[i+1],Z=v[i+2];w[i]=gx+side-(ca*X+sa*Z)*SIZE;w[i+1]=(Y-low)*SIZE+hop;w[i+2]=gz-(ca*Z-sa*X)*SIZE}
    // while she reacts, drop the triangles that the pose would pull into spikes
    const bad=i=>mood&&[[0,1],[1,2],[2,0]].some(([a,b])=>{const u=I[i+a]*3,t=I[i+b]*3,now=Math.hypot(w[u]-w[t],w[u+1]-w[t+1],w[u+2]-w[t+2]),was=Math.hypot(P[u]-P[t],P[u+1]-P[t+1],P[u+2]-P[t+2])*SIZE;return now>was*1.8+.1});
    // smooth normals in typed arrays
    const sum=acc_n||(acc_n=new Float32Array(n*3));sum.fill(0);
    for(let i=0;i<I.length;i+=3){const A=I[i]*3,B=I[i+1]*3,C=I[i+2]*3,ux=w[B]-w[A],uy=w[B+1]-w[A+1],uz=w[B+2]-w[A+2],vx=w[C]-w[A],vy=w[C+1]-w[A+1],vz=w[C+2]-w[A+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(let c=0;c<3;c++){const id=weld[I[i+c]]*3;sum[id]+=nx;sum[id+1]+=ny;sum[id+2]+=nz}}
    for(let i=0;i<n*3;i+=3){const id=weld[i/3]*3;if(id===i){const l=Math.sqrt(sum[id]*sum[id]+sum[id+1]*sum[id+1]+sum[id+2]*sum[id+2])||1;sum[id]/=l;sum[id+1]/=l;sum[id+2]/=l}}
    let off=false;
    for(let i=0;i<I.length;i++){if(i%3===0)off=bad(i);const id=weld[I[i]]*3,j=(off?I[i-i%3]:I[i])*3,o=i*3;
      out[o]=w[j];out[o+1]=w[j+1];out[o+2]=w[j+2];const s=headV[I[i]]?.6:1;norm[o]=sum[id]*s;norm[o+1]=sum[id+1]*s;norm[o+2]=sum[id+2]*s}
    paint(V,true);
    // where the ball sits in her right hand, and its three finger holes
    const inHand=p=>world(tilt(rightArm[1](spin(p,roll,R.el)),1));
    api.holes=holeAt.map(inHand);
    cache.key=key;return cache.hand=world(tilt(rightArm[1](ballNow),1));
  }
  const api={draw,back:false,keep:c=>{held=c;trip=null},holes:[],face:null,hand:null,busy:false,x:0,get ready(){return ready}};
  return api;
};

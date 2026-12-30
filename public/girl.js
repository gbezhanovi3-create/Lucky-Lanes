// The third-person bowlers on the classic lane: girl.glb, girl2.glb and boy.glb carry a skeleton and skin weights
// (16 bones); the walk, the ball pick-up, the throw and the reactions are posed here.
const BOWLERS={ // size: height in lane units; spread: how far the arms hang clear of the body
  girl:{model:'/girl.glb',size:3.6,spread:0,eye:[.018,.42,.062],
    joints:{sh:[.112,.262,-.018],el:[.16,.125,-.015],wr:[.218,.018,.01],tip:[.246,-.05,.025],hip:[.06,-.035,0],kn:[.069,-.227,0],an:[.08,-.434,-.022]}},
  girl2:{model:'/girl2.glb',size:3.6,spread:.02,eye:[.02,.415,.055],
    joints:{sh:[.1,.255,-.018],el:[.158,.14,-.015],wr:[.238,.022,.012],tip:[.272,-.055,.028],hip:[.048,-.035,0],kn:[.052,-.23,-.002],an:[.048,-.43,-.022]}},
  girl3:{model:'/girl3.glb',size:3.6,spread:.02,eye:[.019,.418,.062],
    joints:{sh:[.112,.26,-.018],el:[.197,.15,-.012],wr:[.288,.045,.01],tip:[.325,-.03,.022],hip:[.06,-.035,0],kn:[.066,-.228,0],an:[.083,-.433,-.018]}},
  boy:{model:'/boy.glb',size:3.78,spread:.11,eye:[.021,.42,.07],
    joints:{sh:[.122,.255,-.012],el:[.172,.135,.004],wr:[.228,.015,.035],tip:[.264,-.055,.065],hip:[.062,-.06,-.005],kn:[.069,-.24,-.008],an:[.078,-.432,-.043]}}};
window.GirlBowler=(gl,main,kind='girl')=>{
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec2 u;uniform mat4 V;varying vec3 N;varying vec2 U;varying float Y;void main(){U=u;N=n;Y=p.y;gl_Position=V*vec4(p,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;uniform vec3 shirt,hair;uniform float shade;varying vec3 N;varying vec2 U;varying float Y;
  void main(){if(shade>0.){gl_FragColor=vec4(.05,.02,.01,shade);return;}vec3 n=normalize(N);float d=max(dot(n,normalize(vec3(.25,.7,.65))),0.);
  vec3 c=texture2D(t,U).rgb;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);
  float l=dot(c,vec3(.3,.59,.11));
  if(dot(shirt,shirt)>0.&&c.g>c.r*1.12&&c.g>=c.b*.98)c=shirt*(l*2.2+.12);
  if(dot(hair,hair)>0.&&Y>2.85&&l<.36&&c.r>=c.b)c=hair*(l*2.4+.15);
  vec3 rim=vec3(1.,.2,.7)*pow(max(-n.x,0.),3.)*.22+vec3(.15,.8,1.)*pow(max(n.x,0.),3.)*.2;
  rim*=clamp((length(N)-.6)*2.5,.15,1.);
  gl_FragColor=vec4(c*(.66+.5*d)+rim,1.);}`));
  ['p','n','u'].forEach((a,i)=>gl.bindAttribLocation(pr,i,a));gl.linkProgram(pr);
  const uV=gl.getUniformLocation(pr,'V'),tex=gl.createTexture(),pb=gl.createBuffer(),nb=gl.createBuffer(),ub=gl.createBuffer(),ib=gl.createBuffer();
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
    dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>mul(v,1/(Math.hypot(...v)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=(k,a,b)=>{const t=clamp((k-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  // rotation that carries direction a onto direction b
  const turn=(a,b)=>{a=unit(a);b=unit(b);const v=cross(a,b),c=Math.max(-.999,dot(a,b)),k=1/(1+c);
    return q=>add(add(mul(q,c),cross(v,q)),mul(v,dot(v,q)*k))};
  // joints in model space (they face +z, so the right side is -x). Both characters share every movement;
  // only the measurements differ.
  const S=BOWLERS[kind];
  const J=s=>Object.fromEntries(Object.entries(S.joints).map(([n,[x,y,z]])=>[n,[s*x,y,z]]));
  const R=J(-1),L=J(1);
  // bone numbers used below, by the names in the file
  const BONE={hips:0,upperArmR:1,foreArmR:2,upperArmL:3,foreArmL:4,thighR:5,shinR:6,thighL:7,shinL:8,footR:9,footL:10,handR:11,handL:12,chest:13,head:14,hair:15};
  let P,UV,I,SJ,SW,GH,norm,weld,acc_n,verts,placed,count=0,ready=false;
  // the right hand: joint axis, the palm's facing, and the ball it grips. Lengths in model units.
  const AXIS=unit(sub(R.tip,R.el)),BR=.3/3.6;
  let G,GW,TW,ballAt,holeAt=[],PALM,ALONG;
  const spin=(p,a,o)=>{const q=sub(p,o),c=Math.cos(a),s=Math.sin(a);return add(o,add(add(mul(q,c),mul(cross(AXIS,q),s)),mul(AXIS,dot(AXIS,q)*(1-c))))};
  // wrap the hand round the ball: every point of it is laid on the surface (so it can never pass through),
  // and the thumb, middle and ring fingertips dip into the three holes
  function buildGrip(){
    const n=P.length/3,u0=.03,across=unit(sub([0,0,1],mul(AXIS,AXIS[2])));
    ALONG=unit(sub(R.tip,R.wr));PALM=unit(cross(ALONG,across));if(PALM[0]<0)PALM=mul(PALM,-1);
    ballAt=add(add(R.wr,mul(ALONG,u0)),mul(PALM,.009+BR));
    const onBall=(u,w,h)=>{const t=add(mul(ALONG,u-u0),mul(across,w)),d=Math.hypot(...t),th=d/BR,dir=add(mul(PALM,-Math.cos(th)),mul(unit(t),Math.sin(th)));
      return add(ballAt,mul(dir,BR+h))};
    const holes=[[.058,.004],[.056,-.012],[.028,.032]];
    G=new Float32Array(P.length);GW=new Float32Array(n);TW=new Float32Array(n);
    for(let i=0;i<n;i++){const p=[P[i*3],P[i*3+1],P[i*3+2]];let hand=0,fore=0;
      for(let c=0;c<4;c++){if(SJ[i*4+c]===11)hand+=SW[i*4+c];if(SJ[i*4+c]===2)fore+=SW[i*4+c]}
      if(hand+fore>.01)TW[i]=Math.min(1,hand+fore)*sm(dot(sub(p,R.el),AXIS)/Math.hypot(...sub(R.tip,R.el)),.05,.72);
      if(hand<.05)continue;
      const d=sub(p,R.wr),u=dot(d,ALONG),w=dot(d,across);let h=clamp(.009-dot(d,PALM),0,.022);
      for(const[hu,hw]of holes)h-=.012*(1-sm(Math.hypot(u-hu,w-hw),.004,.011));
      const to=onBall(u,w,h);G[i*3]=to[0];G[i*3+1]=to[1];G[i*3+2]=to[2];GW[i]=clamp(hand*1.2)*sm(u,.002,.028)}
    holeAt=holes.map(([u,w])=>onBall(u,w,0));
  }

  (async()=>{
    const r=await fetch(S.model);if(!r.ok)return;
    const d=await r.arrayBuffer(),dv=new DataView(d),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(d,20,len))),bin=28+len;
    const prim=j.meshes[0].primitives[0],A=prim.attributes;
    const acc=(i,w)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType],
      from=bin+(v.byteOffset||0)+(a.byteOffset||0);return new T(d.slice(from,from+a.count*w*T.BYTES_PER_ELEMENT))};
    P=acc(A.POSITION,3);UV=acc(A.TEXCOORD_0,2);I=new Uint16Array(acc(prim.indices,1));count=P.length/3;
    const ids=j.skins[0].joints.map(n=>BONE[j.nodes[n].name]??0);
    SJ=Uint8Array.from(acc(A.JOINTS_0,4),v=>ids[v]);SW=Float32Array.from(acc(A.WEIGHTS_0,4));
    const seen=new Map();weld=new Uint16Array(count);
    for(let i=0;i<count;i++){const key=[0,1,2].map(c=>Math.round(P[i*3+c]*4000)).join();if(!seen.has(key))seen.set(key,i);weld[i]=seen.get(key)}
    GH=new Float32Array(count);for(let i=0;i<count;i++){let t=0;for(let c=i*4;c<i*4+4;c++)if(SJ[c]>13)t+=SW[c];GH[i]=t>.4||P[i*3+1]>.35?.6:1} // a calmer rim on the face and hair
    buildGrip();
    norm=new Float32Array(count*3);
    gl.bindBuffer(gl.ARRAY_BUFFER,ub);gl.bufferData(gl.ARRAY_BUFFER,UV,gl.STATIC_DRAW);
    const bound=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bound);
    const v=j.bufferViews[j.images[0].bufferView],img=new Image();
    img.src=URL.createObjectURL(new Blob([new Uint8Array(d,bin+(v.byteOffset||0),v.byteLength)],{type:j.images[0].mimeType}));
    await img.decode();
    const was=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.bindTexture(gl.TEXTURE_2D,was);ready=true;
  })().catch(e=>console.error('bowler model',e));

  const SIZE=S.size;
  const cache={};
  function paint(V,fresh){
    const was=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.useProgram(pr);gl.uniformMatrix4fv(uV,false,V);gl.bindTexture(gl.TEXTURE_2D,tex);
    [[pb,placed,3],[nb,norm,3],[ub,null,2]].forEach(([buf,data,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);if(data&&fresh)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});
    const bound=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);
    // the shadow: the same posed body once more, pressed flat onto the floor away from the lamps
    const uS=gl.getUniformLocation(pr,'shade'),F=new Float32Array(16);
    // three faint copies a hair apart give the edge a soft falloff
    [[0,0,.2],[.03,.02,.11],[-.03,-.02,.11]].forEach(([dx,dz,alpha],k)=>{
      F.set(V);const y=.016+k*.001;
      for(let i=0;i<4;i++){F[4+i]=V[i]*.45-V[8+i]*.55+V[4+i]*.002;F[12+i]=V[i]*dx+V[4+i]*y+V[8+i]*dz+V[12+i]}
      gl.uniformMatrix4fv(uV,false,F);gl.uniform1f(uS,alpha);
      // depth first, then colour only the top layer, so overlapping limbs do not darken twice
      gl.colorMask(false,false,false,false);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);gl.colorMask(true,true,true,true);
      gl.enable(gl.BLEND);gl.blendFuncSeparate(770,771,0,1);gl.depthFunc(gl.EQUAL);
      gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);
      gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);
    });
    gl.uniform1f(uS,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bound);
    gl.disableVertexAttribArray(2);gl.useProgram(main);gl.bindTexture(gl.TEXTURE_2D,was);
  }
  // wind: 48..1 while the arm swings, follow: 30..1 after the release.
  // want: the colour she should be holding (null: none). spot(c): where that ball sits on the return rack.
  const gait={phase:0,amp:0,dir:1,yaw:0},pos={x:null,z:0,vx:0,vz:0};
  let heading=0,faceBack=false,waveT=0,still=0,hairX=0,hairZ=0,hairVX=0,hairVZ=0,carry=0,twist=0,grip=0,pull=0,left=0,leftV=0,last=0,held=null,trip=null;
  const rot=(a,p,o)=>{const c=Math.cos(a),s=Math.sin(a),y=p[1]-o[1],z=p[2]-o[2];return[p[0],o[1]+y*c+z*s,o[2]+z*c-y*s]};
  const lerp3=(a,b,t)=>unit([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]);
  function draw(V,{ballX,wind,follow,want=null,spot,instant=false,mood,k=0,time=0,now=0,oz=0,aim=false,draw:drawn=0,roam=null,joy=null,ready=false}){ // roam: {x,z} to stroll freely (the center's rooms)
    const ms=performance.now(),dt=Math.min(.05,Math.max(.001,(ms-last)/1000)),fresh=ms-last>400;last=ms;
    const e=mood?mood.pose(time):null,home=roam?{x:roam.x,z:roam.z}:{x:(ballX-100)/40-.55,z:wind&&!faceBack?mix(2.25,1.3,sm(1-wind/48,0,1))+oz*wind/48:(follow&&!faceBack)||mood?1.3:2.25+oz};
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
    // walking with the joystick she turns that way and stays so; after picking up a ball she faces the lane
    let yaw=0;gait.dir=1;
    if(trip&&trip.step!=='walk'&&ball){yaw=Math.atan2(-(ball[0]-pos.x),-(ball[2]-pos.z))+.35;heading=0}
    else if(roam){faceBack=false;yaw=moving?Math.atan2(-pos.vx,-pos.vz):gait.yaw}
    else if(trip){heading=0;
      if(moving){if(trip.goal==='home')gait.dir=pos.vz>.05?-1:1;else yaw=Math.atan2(-pos.vx,-pos.vz)}}
    else{
      if(wind||follow||mood||instant||fresh)heading=faceBack&&wind?Math.PI:0;
      else if(joy)heading=Math.atan2(-joy[0],-joy[1]);
      else if(ready&&!faceBack)heading=0; // aiming: turn back to the lane
      yaw=heading;faceBack=Math.cos(heading)<-.8}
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
    const key=wind||follow||mood||trip||faceBack||(grip>0&&grip<1)||gait.amp||(carry>0&&carry<1)||(twist>0&&twist<1)||pull||left||Math.abs(gait.yaw)>.01?null:pos.x.toFixed(3)+'|'+pos.z.toFixed(3)+'|'+held+'|'+Math.floor(now/2);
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
      const first=p=>add(j.sh,r1(sub(p,j.sh))),second=p=>add(elbow,r2(sub(p,j.el))),w=second(j.wr);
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
    let rd1=armDir(-1,th-swing*(held===null?1:.35),(held===null?.15:.23)+S.spread),rd2=armDir(-1,th+el-swing*(held===null?1:.35)+.18*A,(held===null?.08:.14)+S.spread*.6),
      leftArm=arm(L,1,mix(.04,1.42,left)+(wind||follow?.35*stride:0)+swing*(1-clamp(left)),mix(.16,.22,left)+.18*A+.22*A*Math.max(0,-sway),mix(.15,.42,left)+(wind||follow?.45*stride:0)+S.spread,mix(.08,.3,left)+S.spread*.6,breathe);
    const a=e?(roam?gait.yaw+Math.atan2(Math.sin(roam.face-gait.yaw),Math.cos(roam.face-gait.yaw))*k:Math.PI*k)+(e.spin||0):gait.yaw*(faceBack?1:1-stride),ca=Math.cos(a),sa=Math.sin(a),hop=(e?.hop||0)*k,side=(e?.sway||0)*k;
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
      const pose=(j,s,a)=>{const clear=S.spread*Math.max(0,Math.cos(a[0]));return arm(j,s,mix(.04,a[0],k),mix(.16,a[1],k),mix(.15,a[2]+clear,k),(a[3]??a[2]*.6)+clear*.6)};
      rightArm=pose(R,-1,e.R);leftArm=pose(L,1,e.L)}
    const roll=e?0:K*twist,ballNow=spin(ballAt,roll,R.el);
    const c2=Math.cos(lean),s2=Math.sin(lean),tilt=(p,w)=>{if(!w)return p;const y=p[1],z=p[2];return[p[0],y*c2-z*s2,z*c2+y*s2]};
    // standing still she is never frozen: she looks around now and then and shifts her weight
    still=!moving&&!wind&&!follow&&!e&&!trip&&!aim?still+dt:0;
    const calm=sm(still,.6,2),look=calm*.3*Math.sin(ms/1700)*sm(Math.sin(ms/4100),.1,.8),shift=calm*.006*Math.sin(ms/2100);
    const hp=(e?.head||0)*k-.45*reach+calm*.03*Math.sin(ms/2600),hc=Math.cos(hp),hs=Math.sin(hp),NY=.335,NZ=-.015,turned=look+(e?.look||0)*k,lc=Math.cos(turned),ls=Math.sin(turned),roll2=(e?.tilt||0)*k,rc=Math.cos(roll2),rs=Math.sin(roll2);
    const head=p=>{const y=p[1]-NY,z=p[2]-NZ,fz=z*hc+y*hs,up=y*hc-z*hs,x=p[0]*lc+fz*ls;return[x*rc-up*rs,NY+up*rc+x*rs,NZ+fz*lc-p[0]*ls]};
    // long hair swings behind her steps and keeps hanging down when she bends
    {const tz=clamp((faceBack?1:-1)*pos.vz*.05+speed*.04+(e?.hop||0)*k*.3,-.12,.22)+Math.sin(ms/1300)*.012,tx=clamp(pos.vx*.07,-.18,.18)-look*.15;
      hairVZ+=((tz-hairZ)*55-hairVZ*7)*dt;hairZ+=hairVZ*dt;hairVX+=((tx-hairX)*55-hairVX*7)*dt;hairX+=hairVX*dt;
      if(fresh){hairX=hairZ=hairVX=hairVZ=0}}
    const fall=hairZ-lean*.55-hp*.5,fc=Math.cos(fall),fs=Math.sin(fall),xc=Math.cos(hairX),xs=Math.sin(hairX),HY=.36,HZ=-.06,
      hair=p=>{const x=p[0],y=p[1]-HY,z=p[2]-HZ,y1=y*fc+z*fs,z1=z*fc-y*fs;return[x*xc-y1*xs,HY+y1*xc+x*xs,HZ+z1]};
    // every bone move is affine: turn each into twelve numbers once, then skin without allocating
    const mat=f=>{const o=f([0,0,0]),x=f([1,0,0]),y=f([0,1,0]),z=f([0,0,1]);return[x[0]-o[0],y[0]-o[0],z[0]-o[0],o[0],x[1]-o[1],y[1]-o[1],z[1]-o[1],o[1],x[2]-o[2],y[2]-o[2],z[2]-o[2],o[2]]};
    const lean1=f=>p=>tilt(f(p),1),same=p=>p;
    const M=[same,lean1(rightArm[0]),lean1(rightArm[1]),lean1(leftArm[0]),lean1(leftArm[1]),rl[0],rl[1],ll[0],ll[1],rl[2],ll[2],lean1(rightArm[2]),lean1(leftArm[2]),
      lean1(same),lean1(head),lean1(p=>head(hair(p)))].map(mat);
    const n=count,v=verts||(verts=new Float32Array(n*3)),w=placed||(placed=new Float32Array(n*3));
    let low=9;
    for(let i=0;i<n;i++){let x=P[i*3],y=P[i*3+1],z=P[i*3+2];
      if(GW[i]&&grip){const t=GW[i]*grip;x+=(G[i*3]-x)*t;y+=(G[i*3+1]-y)*t;z+=(G[i*3+2]-z)*t}
      if(roll&&TW[i]){const s=spin([x,y,z],roll*TW[i],R.el);x=s[0];y=s[1];z=s[2]}
      let X=0,Y=0,Z=0,trunk=0,chest=0;
      for(let c=i*4;c<i*4+4;c++){const t=SW[c];if(!t)continue;const b=SJ[c];
        if(b===0||b===13){trunk+=t;if(b)chest+=t;continue}
        const m=M[b];X+=t*(m[0]*x+m[1]*y+m[2]*z+m[3]);Y+=t*(m[4]*x+m[5]*y+m[6]*z+m[7]);Z+=t*(m[8]*x+m[9]*y+m[10]*z+m[11])}
      if(trunk){const a=lean*chest/trunk,cc=a?Math.cos(a):1,ss=a?Math.sin(a):0; // the waist bends by angle, so it never pinches
        X+=trunk*x;Y+=trunk*(y*cc-z*ss);Z+=trunk*(z*cc+y*ss)}
      // the hips sway, the feet stay planted
      X+=shift*sm(y,-.45,-.05);
      v[i*3]=X;v[i*3+1]=Y;v[i*3+2]=Z;if(Y<low)low=Y}
    // place her in the world: turned the way she walks, feet on the floor
    const gx=pos.x,gz=pos.z,world=p=>[gx+side-(ca*p[0]+sa*p[2])*SIZE,(p[1]-low)*SIZE+hop,gz-(ca*p[2]-sa*p[0])*SIZE];
    const face=(x,y,z)=>world(tilt(head([x,y,z]),1));
    api.face={x:gx,y:0,z:gz,eyes:[face(-S.eye[0],S.eye[1],S.eye[2]),face(...S.eye)],top:face(0,.5,0)};
    for(let i=0;i<n*3;i+=3){const X=v[i],Y=v[i+1],Z=v[i+2];w[i]=gx+side-(ca*X+sa*Z)*SIZE;w[i+1]=(Y-low)*SIZE+hop;w[i+2]=gz-(ca*Z-sa*X)*SIZE}
    // smooth normals in typed arrays
    const sum=acc_n||(acc_n=new Float32Array(n*3));sum.fill(0);
    for(let i=0;i<I.length;i+=3){const A=I[i]*3,B=I[i+1]*3,C=I[i+2]*3,ux=w[B]-w[A],uy=w[B+1]-w[A+1],uz=w[B+2]-w[A+2],vx=w[C]-w[A],vy=w[C+1]-w[A+1],vz=w[C+2]-w[A+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(let c=0;c<3;c++){const id=weld[I[i+c]]*3;sum[id]+=nx;sum[id+1]+=ny;sum[id+2]+=nz}}
    for(let i=0;i<n;i++){const id=weld[i]*3,s=GH[i]/(Math.sqrt(sum[id]*sum[id]+sum[id+1]*sum[id+1]+sum[id+2]*sum[id+2])||1);
      norm[i*3]=sum[id]*s;norm[i*3+1]=sum[id+1]*s;norm[i*3+2]=sum[id+2]*s}
    paint(V,true);
    // where the ball sits in her right hand, and its three finger holes
    const inHand=p=>world(tilt(rightArm[1](spin(p,roll,R.el)),1));
    api.holes=holeAt.map(inHand);
    cache.key=key;return cache.hand=world(tilt(rightArm[1](ballNow),1));
  }
  // the other character has bowled in between: start again from the spot, with empty hands
  const reset=()=>{held=null;trip=null;pos.x=null;carry=grip=twist=pull=left=leftV=waveT=still=heading=0;faceBack=false;last=0;cache.key=null};
  const api={draw,reset,dress:(s,h)=>{gl.useProgram(pr);gl.uniform3f(gl.getUniformLocation(pr,'shirt'),...s);gl.uniform3f(gl.getUniformLocation(pr,'hair'),...h);gl.useProgram(main)},back:false,keep:c=>{held=c;trip=null},holes:[],face:null,hand:null,busy:false,x:0,get ready(){return ready}};
  return api;
};

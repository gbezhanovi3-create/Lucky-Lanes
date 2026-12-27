// The third-person bowler on the classic lane. girl.glb is a still model (A-pose, no skeleton),
// so the skeleton, the weights and the throw are built here.
window.GirlBowler=(gl,main)=>{
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec2 u;uniform mat4 V;varying vec3 N;varying vec2 U;void main(){U=u;N=n;gl_Position=V*vec4(p,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;varying vec3 N;varying vec2 U;
  void main(){vec3 n=normalize(N);float d=max(dot(n,normalize(vec3(.25,.7,.65))),0.);
  vec3 rim=vec3(1.,.2,.7)*pow(max(-n.x,0.),3.)*.35+vec3(.15,.8,1.)*pow(max(n.x,0.),3.)*.35;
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
  const J=s=>({sh:[s*.088,.247,-.022],el:[s*.166,.14,-.022],tip:[s*.268,-.008,-.004],hip:[s*.058,0,0],kn:[s*.064,-.22,.0],an:[s*.074,-.43,-.02]});
  const R=J(-1),L=J(1);
  const segD=(p,a,b)=>{const d=sub(b,a),t=clamp(dot(sub(p,a),d)/dot(d,d));return[Math.hypot(...sub(p,add(a,mul(d,t)))),t]};
  let P,UV,I,W,out,norm,weld,acc_n,ready=false;
  function weigh(p){ // up to two bones per vertex: 0 body, 1/2 right arm, 3/4 left arm, 5/6 right leg, 7/8 left leg, 9/10 feet, 11/12 hands
    const[x,y,z]=p,s=x<0?-1:1,j=s<0?R:L,o=s<0?0:2,leg=s<0?0:2;
    // arms hang clear of the body in the A-pose, so distance to the arm bones is enough
    const[du,tu]=segD(p,j.sh,j.el),[df]=segD(p,j.el,add(j.tip,mul(sub(j.tip,j.el),.45))),ax=Math.abs(x);
    if(ax>.145&&y<.12){const t=segD(p,j.el,add(j.tip,mul(sub(j.tip,j.el),.45)))[1]*1.45;return[2+o,11+o/2,sm(t,.66,.86)]} // forearm into wrist and hand
    const line=y>.245?.074:y>.2?.096-(y-.2)*.49:.118-(y-.12)*.275;
    if(y<.29&&y>.1&&ax>line&&Math.min(du,df)<(y>.19?.06:.05)){
      if(tu<.5&&du<=df)return[0,1+o,1];
      return[1+o,2+o,sm(du-df,-.018,.018)];
    }
    // hips: the leg takes over gradually, and less so near the middle, so the shorts fold without notches
    if(y<-.4)return[6+leg,9+leg/2,sm(-y,.415,.445)];
    if(y<-.1)return[5+leg,6+leg,sm(-y,.19,.25)];
    if(y<.03){const k=sm(-y,-.03,.1);return[0,5+leg,mix(k*sm(ax,-.02,.05),k,sm(-y,.06,.1))]}
    return[0,0,0];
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
    I=Array.from(all);
    // shoulders and armpits: spread the arm weight across neighbours, so nothing creases or tears there
    const nb=new Map();for(let t=0;t<I.length;t+=3)for(let c=0;c<3;c++){const a=weld[I[t+c]],b=weld[I[t+(c+1)%3]];if(!nb.has(a))nb.set(a,new Set());if(!nb.has(b))nb.set(b,new Set());nb.get(a).add(b);nb.get(b).add(a)}
    const free=[...nb.keys()].filter(i=>{const ax=Math.abs(P[i*3]),y=P[i*3+1];return ax>.055&&ax<.165&&y>.09&&y<.29&&!(W[i][0]>0&&W[i][1]>0)}); // the elbow keeps its own blend
    let k=W.map(([a,b,v])=>a===0&&b>=1&&b<5?v:a>=1&&a<5?1:0);
    for(let n=0;n<14;n++){const next=k.slice();for(const i of free){let t=0;for(const m of nb.get(i))t+=k[m];next[i]=(k[i]+t/nb.get(i).size)/2}k=next}
    const moved=new Set(free);for(let i=0;i<W.length;i++){const w=weld[i];if(moved.has(w))W[i]=k[w]>.001?[0,P[i*3]<0?1:3,k[w]]:[0,0,0]}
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
  const cache={};let pickAt=null;
  function paint(V,fresh){
    const was=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.useProgram(pr);gl.uniformMatrix4fv(uV,false,V);gl.bindTexture(gl.TEXTURE_2D,tex);
    [[pb,out,3],[nb,norm,3],[ub,null,2]].forEach(([buf,data,n],i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);if(data&&fresh)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});
    gl.drawArrays(gl.TRIANGLES,0,I.length);
    gl.disableVertexAttribArray(2);gl.useProgram(main);gl.bindTexture(gl.TEXTURE_2D,was);
  }
  // wind: 48..1 while the arm swings, follow: 30..1 after the release
  const gait={phase:0,amp:0,fwd:1,side:0,x:null,z:0,at:0};
  let pull=0,back=0,pullAt=0;
  function draw(V,{ballX,wind,follow,holding,breath,mood,k=0,time=0,now=0,oz=0,aim=false,draw:drawn=0}){
    const ms=performance.now(),dt=Math.min(.1,(ms-pullAt)/1000);pullAt=ms;
    if(!wind){back=aim?drawn:0;pull+=(back-pull)*(1-Math.exp(-dt*12));if(Math.abs(back-pull)<.004||!holding)pull=holding?back:0}
    // a new turn: she walks to the ball return, bends and takes the ball
    if(holding&&!wind){if(pickAt===null)pickAt=now}else pickAt=null;
    const p=pickAt===null?1:clamp((now-pickAt)/120),go=p<1?sm(p,0,.35)-sm(p,.65,1):0,dip=p<1?sm(p,.25,.48)-sm(p,.52,.72):0;
    api.hasBall=p>=.5;
    const e=mood?mood.pose(time):null;
    // where she stands decides the walk: distance covered drives the steps
    {const home=(ballX-100)/40-.55,gx=home+(2.3-home)*go;let z=2.25;
      if(wind)z=mix(2.25,1.3,sm(1-wind/48,0,1));else if(follow||!holding)z=1.3;z+=(.1-z)*go;if(!mood&&!wind&&!follow)z+=oz;if(wind)z+=oz*wind/48;
      const t=(ms-gait.at)/1000;
      if(gait.x===null||t>.25){gait.x=gx;gait.z=z;gait.at=ms;gait.amp=0}
      else if(t>.004){const dx=-(gx-gait.x)/SIZE,dz=-(z-gait.z)/SIZE,d=Math.hypot(dx,dz);gait.x=gx;gait.z=z;gait.at=ms;
        const jump=d>.5,want=jump?0:clamp(d/t/.35),q=1-Math.exp(-t*9);gait.amp+=(want-gait.amp)*q;
        if(!jump&&d>.0005){gait.fwd+=(dz/d-gait.fwd)*q;gait.side+=(dx/d-gait.side)*q;gait.phase+=Math.min(d/.3*Math.PI,t*11)*(dz/d<-.5?-1:1)}
        if(gait.amp<.01)gait.amp=0}}
    const key=wind||follow||mood||p<1||gait.amp||pull?null:ballX+'|'+holding+'|'+oz+'|'+Math.floor(now/3);
    if(key&&key===cache.key){paint(V,false);return cache.hand}
    let th=0,el=.12,gz=2.25,lean=0,stride=0,ready2=holding&&!wind?1:0;
    const top=mix(.2,-1.75,pull); // the harder the pull, the higher the ball goes behind her
    if(ready2){th=mix(.2,top,sm(pull,0,.6));el=mix(1.5,.08,sm(pull,0,.45));if(pull>0){th=mix(.2,-1.75,pull);lean=.34*pull}}
    if(wind){const q=1-wind/48;
      const from=mix(.2,-1.75,pull),low=Math.min(-1.2,from);th=q<.55?mix(from,low,sm(q,0,.55)):mix(low,.6,sm(q,.55,1));el=mix(mix(1.5,.08,sm(pull,0,.45)),.12,sm(q,0,.3));
      gz=mix(2.25,1.3,sm(q,0,1));stride=sm(q,.25,.9);lean=mix(.34*pull,.42,sm(q,.2,.8))}
    else if(follow){const n=1-follow/30;th=mix(.6,2.1,sm(n,0,.55));th=mix(th,1,sm(n,.6,1));gz=1.3;stride=1;lean=.42-.15*n}
    else if(!holding){gz=1.3;th=.05}
    if(!mood)gz+=oz*(wind?wind/48:follow?0:1); // joystick: forward and back
    const armDir=(s,t,inward)=>[s*inward,-Math.cos(t),Math.sin(t)];
    const rot=(a,p,o)=>{const c=Math.cos(a),s=Math.sin(a),y=p[1]-o[1],z=p[2]-o[2];return[p[0],o[1]+y*c+z*s,o[2]+z*c-y*s]};
    const T=[null];
    const chain=(j,a,b,d1,d2)=>{const r1=turn(sub(j[b],j[a]),d1),a2=j[a],b2=add(a2,r1(sub(j[b],a2)));
      return{first:p=>add(a2,r1(sub(p,a2))),joint:b2,turn:d2}};
    const arm=(j,s,t,bend,inward,fore)=>{const u=chain(j,'sh','el',armDir(s,t,inward),null),r2=turn(sub(j.tip,j.el),armDir(s,t+bend,fore??(ready2?.3:.04)));
      const second=p=>add(u.joint,r2(sub(p,j.el))),wr=add(j.el,mul(sub(j.tip,j.el),.76)),w2=second(wr),
        flex=Math.sin(now*.045+s)*.07*(1-pull)-.35*pull*(s<0?1:0)+gait.amp*.18*Math.sin(gait.phase+(s<0?0:Math.PI)-.6);
      return[u.first,second,p=>rot(flex,second(p),w2)]};
    const walk=gait.amp*(1-stride)*Math.sin(gait.phase),swing=.42*walk*gait.fwd;
    let rightArm=arm(R,-1,th+(ready2?0:wind||follow?0:swing),el+(!ready2&&!wind&&!follow?.2*gait.amp:0),.14),
      leftArm=ready2?arm(L,1,mix(.3+swing*.2,1.15,pull),mix(1.35,.25,pull),mix(-.05,.55,pull)):arm(L,1,(wind||follow?.45*stride:.02)-swing,.25+.2*gait.amp,wind||follow?.75:.2);
    if(e){stride=0;lean=(e.lean||0)*k;gz=1.3;
      const pose=(j,s,a)=>arm(j,s,mix(.1,a[0],k),mix(.2,a[1],k),mix(.2,a[2],k),a[3]);
      rightArm=pose(R,-1,e.R);leftArm=pose(L,1,e.L)}
    if(dip){lean=1.15*dip;rightArm=arm(R,-1,mix(.2,.5,dip),mix(1.5,.1,dip),.25)}
    const legs=(j,t,knee,pitch,side=0)=>{const k2=rot(t,j.kn,j.hip),shin=p=>add(k2,sub(rot(t-knee,p,j.kn),j.kn)),an=shin(j.an),c=Math.cos(side),n=Math.sin(side),
      out=q=>{const x=q[0]-j.hip[0],y=q[1]-j.hip[1];return[j.hip[0]+x*c-y*n,j.hip[1]+x*n+y*c,q[2]]};
      return[p=>out(rot(t,p,j.hip)),p=>out(shin(p)),p=>out(add(an,sub(rot(pitch,p,j.an),j.an)))]};
    // walk cycle: legs alternate, the knee bends while the leg comes through, the foot rolls heel to toe
    const leg=(j,sgn,off,lunge)=>{const ph=gait.phase+off,sw=Math.sin(ph),lift=Math.max(0,Math.cos(ph)),A=gait.amp*(1-stride),f=gait.fwd,sd=gait.side*sgn;
      return legs(j,lunge[0]+.46*A*sw*f,lunge[1]+A*(.08+.85*lift*Math.abs(f)+.45*lift*Math.abs(gait.side)),A*f*(.22*sw-.18*lift)-(sgn<0?.45*stride:0),sgn*A*.2*Math.max(0,sw)*(sd>0?1:.35)*Math.abs(gait.side))};
    const lr=e?.legR||(dip?[.5*dip,dip]:[-.6*stride+.2*pull,.35*stride+.34*pull]),lf=e?.legL||(dip?[.5*dip,dip]:[.75*stride+.34*pull,.95*stride+.4*pull]);
    const rl=leg(R,-1,0,lr),ll=leg(L,1,Math.PI,lf);
    T.push(rightArm[0],rightArm[1],leftArm[0],leftArm[1],rl[0],rl[1],ll[0],ll[1],rl[2],ll[2],rightArm[2],leftArm[2]);
    const cl=Math.cos(lean),sl=Math.sin(lean),bend=(p,w)=>{if(!w)return p;const y=p[1],z=p[2];return[p[0],y*cl-z*sl,z*cl+y*sl]};
    const hp=(e?.head||0)*k,hc=Math.cos(hp),hs=Math.sin(hp),
      head=p=>{const w=sm(p[1],.27,.32);if(!w||!hp)return p;const y=p[1]-.3,z=p[2];return[p[0],mix(p[1],.3+y*hc-z*hs,w),mix(z,z*hc+y*hs,w)]};
    const at=(p,bone)=>bone?T[bone](p):p,upper=b=>b<5||b>10;
    const pos=[];let low=9;
    for(let i=0;i<W.length;i++){const p=[P[i*3],P[i*3+1],P[i*3+2]],[a,b,k]=W[i];
      let q=at(p,a);if(!a&&b>4)q=bend(q,sm(p[1],-.02,.08));if(k)q=add(mul(q,1-k),mul(at(p,b),k));
      if(upper(a)&&upper(b))q=bend(q,a&&b?1:sm(p[1],-.02,.08)); // the arms lean as a whole, however low the hands hang
      q=head(q);pos.push(q);if(q[1]<low)low=q[1]}
    // place her in the world: turned to face the pins, feet on the floor
    const home=(ballX-100)/40-.55,gx=home+(2.3-home)*go;gz+=(.1-gz)*go;const a=e?Math.PI*k+(e.spin||0):0,ca=Math.cos(a),sa=Math.sin(a),hop=(e?.hop||0)*k,sway=(e?.sway||0)*k,
      world=q=>[gx+sway-(ca*q[0]+sa*q[2])*SIZE,(q[1]-low)*SIZE+hop,gz-(ca*q[2]-sa*q[0])*SIZE];
    const face=(x,y,z)=>world(bend(head([x,y,z]),1));
    api.face={x:gx,y:0,z:gz,eyes:[face(-.026,.373,.054),face(.018,.373,.054)],top:face(-.004,.447,0)};
    const w=pos.map(world);
    // while she reacts, drop the triangles that the pose would pull into spikes
    const bad=i=>mood&&[[0,1],[1,2],[2,0]].some(([a,b])=>{const u=I[i+a],v=I[i+b],now=Math.hypot(...sub(w[u],w[v])),was=Math.hypot(P[u*3]-P[v*3],P[u*3+1]-P[v*3+1],P[u*3+2]-P[v*3+2])*SIZE;return now>was*1.8+.1});
    // smooth normals in typed arrays: the finer model has too many triangles to allocate per corner
    const sum=acc_n||(acc_n=new Float32Array(W.length*3));sum.fill(0);
    for(let i=0;i<I.length;i+=3){const A=w[I[i]],B=w[I[i+1]],C=w[I[i+2]],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      for(let c=0;c<3;c++){const id=weld[I[i+c]]*3;sum[id]+=nx;sum[id+1]+=ny;sum[id+2]+=nz}}
    let at3=0,off=false;
    for(let i=0;i<I.length;i++){if(i%3===0)off=bad(i);const id=weld[I[i]]*3,x=sum[id],y=sum[id+1],z=sum[id+2],l=Math.sqrt(x*x+y*y+z*z)||1,q=w[off?I[i-i%3]:I[i]],o=i*3;
      out[o]=q[0];out[o+1]=q[1];out[o+2]=q[2];norm[o]=x/l;norm[o+1]=y/l;norm[o+2]=z/l}
    paint(V,true);
    // where the ball sits in her right hand
    const hand=world(bend(rightArm[1](R.tip),1)),dir=unit(sub(hand,world(bend(rightArm[1](R.el),1))));
    cache.key=key;return cache.hand=add(hand,mul(dir,.2));
  }
  const api={draw,face:null,get ready(){return ready}};
  return api;
};

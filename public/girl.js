// The third-person bowler on the Neon city lane. girl.glb is a still model (hands on hips, no skeleton),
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
  const J=s=>({sh:[s*.092,.25,-.01],el:[s*.192,.14,-.015],tip:[s*.066,.068,.045],hip:[s*.058,0,0],kn:[s*.064,-.22,.005],an:[s*.072,-.43,-.01]});
  const R=J(-1),L=J(1);
  const segD=(p,a,b)=>{const d=sub(b,a),t=clamp(dot(sub(p,a),d)/dot(d,d));return[Math.hypot(...sub(p,add(a,mul(d,t)))),t]};
  let P,UV,I,W,out,norm,weld,ready=false;
  function weigh(p){ // up to two bones per vertex: 0 body, 1/2 right arm, 3/4 left arm, 5/6 right leg, 7/8 left leg
    const[x,y,z]=p,s=x<0?-1:1,j=s<0?R:L,o=s<0?0:2,leg=s<0?0:2;
    if(y<-.035){const k=sm(-y,.19,.25);return y>-.1?[0,5+leg,sm(-y,.035,.1)]:[5+leg,6+leg,k]}
    if(y>.29||y<.035)return[0,0,0];
    const[du,tu]=segD(p,j.sh,j.el),[df]=segD(p,j.el,j.tip),ax=Math.abs(x);
    const arm=y>.17?ax>.082:Math.min(du,df)<.05&&ax>.052&&!(ax<.075&&z<.01);
    if(!arm)return[0,0,0];
    if(y>.2&&tu<.35&&du<=df)return[0,1+o,sm(ax,.08,.11)];
    return[1+o,2+o,sm(du-df,-.018,.018)];
  }
  (async()=>{
    const r=await fetch('/girl.glb');if(!r.ok)return;
    const d=await r.arrayBuffer(),dv=new DataView(d),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(d,20,len))),bin=28+len;
    const prim=j.meshes[0].primitives[0];
    const acc=(i,w)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
      return new T(d.slice(bin+(v.byteOffset||0)+(a.byteOffset||0),bin+(v.byteOffset||0)+(a.byteOffset||0)+a.count*w*T.BYTES_PER_ELEMENT))};
    P=acc(prim.attributes.POSITION,3);UV=acc(prim.attributes.TEXCOORD_0,2);const all=acc(prim.indices,1);
    // a slightly trimmer, athletic waist
    for(let i=0;i<P.length;i+=3)if(Math.abs(P[i])<.09){const g=Math.exp(-(((P[i+1]-.09)/.045)**2));P[i]*=1-.08*g;P[i+2]*=1-.05*g}
    const seen=new Map();weld=[];for(let i=0;i<P.length/3;i++){const key=[0,1,2].map(c=>Math.round(P[i*3+c]*2000)).join();if(!seen.has(key))seen.set(key,i);weld.push(seen.get(key))}
    W=[];for(let i=0;i<P.length/3;i++)W.push(weigh([P[i*3],P[i*3+1],P[i*3+2]]));
    for(let i=0;i<W.length;i++){const y=P[i*3+1],[a,b,k]=W[i];if((k>.5?b:a)||y<-.02||y>.115)continue;W[i]=[0,0,0];
      const max=y<.04?.108-(y+.02)*.22:Math.max(.068,.095-(y-.04)*.4),x=Math.abs(P[i*3]);if(x>max)P[i*3]*=max/x}
    // the new shorts (appended to the model) stay on the hips
    for(let i=j.asset.extras?.body??W.length;i<W.length;i++)W[i]=[0,0,0];
    // triangles that glued her hands to her hips would stretch like gum once the arms move: leave them out
    const isArm=i=>{const[a,b,k]=W[i],n=k>.5?b:a;return n>0&&n<5};
    I=[];for(let i=0;i<all.length;i+=3){const t=[all[i],all[i+1],all[i+2]],n=t.filter(isArm).length;
      if(n&&n<3&&t.every(v=>P[v*3+1]<.17))continue;I.push(...t)}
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
  function draw(V,{ballX,wind,follow,holding,breath,mood,k=0,time=0,now=0,oz=0}){
    // a new turn: she walks to the ball return, bends and takes the ball
    if(holding&&!wind){if(pickAt===null)pickAt=now}else pickAt=null;
    const p=pickAt===null?1:clamp((now-pickAt)/120),go=p<1?sm(p,0,.35)-sm(p,.65,1):0,dip=p<1?sm(p,.25,.48)-sm(p,.52,.72):0;
    api.hasBall=p>=.5;
    const e=mood?mood.pose(time):null;
    const key=wind||follow||mood||p<1?null:ballX+'|'+holding+'|'+oz;
    if(key&&key===cache.key){paint(V,false);return cache.hand}
    let th=0,el=.12,gz=2.25,lean=0,stride=0,ready2=holding&&!wind?1:0;
    if(ready2){th=.2;el=1.5}
    if(wind){const q=1-wind/48;
      th=q<.55?mix(.2,-1.2,sm(q,0,.55)):mix(-1.2,.6,sm(q,.55,1));el=mix(ready2?1.5:.6,.12,sm(q,0,.3));
      gz=mix(2.25,1.3,sm(q,0,1));stride=sm(q,.25,.9);lean=.42*sm(q,.2,.8)}
    else if(follow){const n=1-follow/30;th=mix(.6,2.1,sm(n,0,.55));th=mix(th,1,sm(n,.6,1));gz=1.3;stride=1;lean=.42-.15*n}
    else if(!holding){gz=1.3;th=.05}
    if(!mood)gz+=oz*(wind?wind/48:follow?0:1); // joystick: forward and back
    const armDir=(s,t,inward)=>[s*inward,-Math.cos(t),Math.sin(t)];
    const T=[null];
    const chain=(j,a,b,d1,d2)=>{const r1=turn(sub(j[b],j[a]),d1),a2=j[a],b2=add(a2,r1(sub(j[b],a2)));
      return{first:p=>add(a2,r1(sub(p,a2))),joint:b2,turn:d2}};
    const arm=(j,s,t,bend,inward,fore)=>{const u=chain(j,'sh','el',armDir(s,t,inward),null),r2=turn(sub(j.tip,j.el),armDir(s,t+bend,fore??(ready2?.3:.04)));
      const second=p=>add(u.joint,r2(sub(p,j.el)));return[u.first,second]};
    let rightArm=arm(R,-1,th,el,.14),leftArm=ready2?arm(L,1,.3,1.35,-.05):arm(L,1,wind||follow?.45*stride:.02,.25,wind||follow?.75:.2);
    if(e){stride=0;lean=(e.lean||0)*k;gz=1.3;
      const pose=(j,s,a)=>arm(j,s,mix(.1,a[0],k),mix(.2,a[1],k),mix(.2,a[2],k),a[3]);
      rightArm=pose(R,-1,e.R);leftArm=pose(L,1,e.L)}
    if(dip){lean=1.15*dip;rightArm=arm(R,-1,mix(.2,.5,dip),mix(1.5,.1,dip),.25)}
    const legs=(j,t,knee)=>{const rot=(a,p,o)=>{const c=Math.cos(a),s=Math.sin(a),y=p[1]-o[1],z=p[2]-o[2];return[p[0],o[1]+y*c+z*s,o[2]+z*c-y*s]};
      const k2=rot(t,j.kn,j.hip);return[p=>rot(t,p,j.hip),p=>add(k2,sub(rot(t-knee,p,j.kn),j.kn))]};
    // left foot steps forward and takes the weight, the right one trails behind
    const step=go&&p!==.5?Math.sin(now*.3)*.35*(1-dip):0,rl=legs(R,...(e?.legR||(dip?[.5*dip,dip]:go?[step,Math.max(0,step)]:[-.6*stride,.35*stride]))),ll=legs(L,...(e?.legL||(dip?[.5*dip,dip]:go?[-step,Math.max(0,-step)]:[.75*stride,.95*stride])));
    T.push(...rightArm,...leftArm,...rl,...ll);
    const cl=Math.cos(lean),sl=Math.sin(lean),bend=(p,w)=>{if(!w)return p;const y=p[1],z=p[2];return[p[0],y*cl-z*sl,z*cl+y*sl]};
    const hp=(e?.head||0)*k,hc=Math.cos(hp),hs=Math.sin(hp),
      head=p=>{const w=sm(p[1],.27,.32);if(!w||!hp)return p;const y=p[1]-.3,z=p[2];return[p[0],mix(p[1],.3+y*hc-z*hs,w),mix(z,z*hc+y*hs,w)]};
    const at=(p,bone)=>bone?T[bone](p):p,upper=b=>b<5;
    const pos=[];let low=9;
    for(let i=0;i<W.length;i++){const p=[P[i*3],P[i*3+1],P[i*3+2]],[a,b,k]=W[i];
      let q=at(p,a);if(k)q=add(mul(q,1-k),mul(at(p,b),k));
      if(upper(a)&&upper(b))q=bend(q,sm(p[1],-.02,.08));
      q=head(q);pos.push(q);if(q[1]<low)low=q[1]}
    // place her in the world: turned to face the pins, feet on the floor
    const home=(ballX-100)/40-.55,gx=home+(2.3-home)*go;gz+=(.1-gz)*go;const a=e?Math.PI*k+(e.spin||0):0,ca=Math.cos(a),sa=Math.sin(a),hop=(e?.hop||0)*k,sway=(e?.sway||0)*k,
      world=q=>[gx+sway-(ca*q[0]+sa*q[2])*SIZE,(q[1]-low)*SIZE+hop,gz-(ca*q[2]-sa*q[0])*SIZE];
    const face=(x,y,z)=>world(bend(head([x,y,z]),1));
    api.face={x:gx,y:0,z:gz,eyes:[face(-.024,.395,.075),face(.04,.395,.075)],top:face(.008,.47,.02)};
    const w=pos.map(world);
    const sum=[];
    // while she reacts, drop the triangles that the pose would pull into spikes
    const bad=i=>mood&&[[0,1],[1,2],[2,0]].some(([a,b])=>{const u=I[i+a],v=I[i+b],now=Math.hypot(...sub(w[u],w[v])),was=Math.hypot(P[u*3]-P[v*3],P[u*3+1]-P[v*3+1],P[u*3+2]-P[v*3+2])*SIZE;return now>was*1.8+.1});
    for(let i=0;i<I.length;i+=3){const A=w[I[i]],n=cross(sub(w[I[i+1]],A),sub(w[I[i+2]],A));
      for(let c=0;c<3;c++){const id=weld[I[i+c]];sum[id]=sum[id]?add(sum[id],n):n}}
    I.forEach((v,i)=>{const n=unit(sum[weld[v]]),o=i*3;const at3=bad(i-i%3)?I[i-i%3]:v;
      for(let c=0;c<3;c++){out[o+c]=w[at3][c];norm[o+c]=n[c]}});
    paint(V,true);
    // where the ball sits in her right hand
    const hand=world(bend(rightArm[1](R.tip),1)),dir=unit(sub(hand,world(bend(rightArm[1](R.el),1))));
    cache.key=key;return cache.hand=add(hand,mul(dir,.2));
  }
  const api={draw,face:null,get ready(){return ready}};
  return api;
};

// The lemur sweeper: waits beside your lane, leaps in, sweeps the deadwood with its tail, leaps back.
window.LemurSweeper=(gl,main)=>{
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
  // the model file has no skeleton, so one is built here: body, head, 6 tail bones, 2 legs, 2 arms
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n,b;attribute vec2 u;uniform mat4 V,M,B[16];varying vec3 N;varying vec2 U;
  void main(){mat4 K=B[int(b.x)]*(1.-b.z)+B[int(b.y)]*b.z;U=u;N=mat3(M)*(mat3(K)*n);gl_Position=V*M*K*vec4(p,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;varying vec3 N;varying vec2 U;
  void main(){float d=max(dot(normalize(N),normalize(vec3(.25,.7,.65))),0.);gl_FragColor=vec4(texture2D(t,U).rgb*(.6+.6*d),1.);}`));
  ['p','n','u','b'].forEach((a,i)=>gl.bindAttribLocation(pr,i,a));gl.linkProgram(pr);
  // tail joints [y,z,x] from the base to the tip, in model space
  const TAIL=[[-.30,-.06,0],[-.27,-.22,0],[-.14,-.32,0],[.04,-.32,0],[.21,-.26,.01],[.36,-.21,.06],[.45,-.15,.15]].map(a=>[a[2],a[0],a[1]]);
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=(k,a,b)=>{const t=clamp((k-a)/(b-a));return t*t*(3-2*t)};
  // which two bones move a vertex, and how much the second one does
  function skin(x,y,z){
    const tail=(y>.27&&z<.12)||(y>0&&z<-.04)?1:Math.max(sm(-z,.07,.13),z<.04?sm(y,.17,.21):0);
    if(tail>0){
      let best=1e9,s=0,u=0;
      for(let i=0;i<6;i++){const a=TAIL[i],d=TAIL[i+1].map((v,e)=>v-a[e]),q=[x-a[0],y-a[1],z-a[2]],
        t=clamp((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])),r=Math.hypot(...q.map((v,e)=>v-d[e]*t));
        if(r<best){best=r;s=i;u=t}}
      if(tail<1)return[0,s+2,tail];
      if(u<.5)return[s+2,s?s+1:0,.5-u];
      return[s+2,s<5?s+3:s+2,u-.5];
    }
    if(y<-.23){ // legs: thigh, shin and foot, so the knees can bend
      const j=x<0?8:11;
      if(y>-.31)return[0,j,sm(-y,.23,.31)];
      if(y>-.41)return[j,j+1,sm(-y,.33,.39)];
      return[j+1,j+2,sm(-y,.43,.46)];
    }
    if(z>.09&&y<.06&&y>-.24)return[0,x<0?14:15,sm(z,.09,.17)];
    if(y>0&&z>0)return[0,1,sm(y,.02,.09)];
    return[0,0,0];
  }
  const U=k=>gl.getUniformLocation(pr,k),buf=gl.createBuffer(),tex=gl.createTexture();
  let count=0,ready=false;
  (async()=>{
    const r=await fetch('/lemuri.glb');if(!r.ok)return;
    const d=await r.arrayBuffer(),dv=new DataView(d),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(d,20,len))),bin=28+len;
    const view=i=>{const v=j.bufferViews[i];return{at:bin+(v.byteOffset||0),len:v.byteLength,stride:v.byteStride}};
    const read=i=>{const a=j.accessors[i],v=view(a.bufferView),c={SCALAR:1,VEC2:2,VEC3:3}[a.type],size=a.componentType===5123?2:4,out=[];
      for(let k=0;k<a.count;k++)for(let e=0;e<c;e++){const at=v.at+(a.byteOffset||0)+k*(v.stride||c*size)+e*size;
        out.push(a.componentType===5126?dv.getFloat32(at,true):size===2?dv.getUint16(at,true):dv.getUint32(at,true))}return out};
    const q=j.meshes[0].primitives[0],P=read(q.attributes.POSITION),UV=read(q.attributes.TEXCOORD_0),I=read(q.indices);
    let N=q.attributes.NORMAL!=null&&read(q.attributes.NORMAL);
    if(!N){N=P.map(()=>0);for(let i=0;i<I.length;i+=3){const[a,b,c]=[I[i]*3,I[i+1]*3,I[i+2]*3],x=[0,1,2].map(e=>P[b+e]-P[a+e]),y=[0,1,2].map(e=>P[c+e]-P[a+e]),
      f=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];for(const v of[a,b,c])for(let e=0;e<3;e++)N[v+e]+=f[e]}}
    const W=[];for(let i=0;i<P.length;i+=3)W.push(skin(P[i],P[i+1],P[i+2]));
    const data=new Float32Array(I.length*11);I.forEach((i,k)=>data.set([P[i*3],P[i*3+1],P[i*3+2],N[i*3],N[i*3+1],N[i*3+2],UV[i*2],UV[i*2+1],...W[i]],k*11));
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);count=I.length;
    const im=view(j.images[0].bufferView),img=await createImageBitmap(new Blob([new Uint8Array(d,im.at,im.len)],{type:j.images[0].mimeType}));
    const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);ready=true;
  })().catch(e=>console.warn('lemur',e));
  // a bone: turns (yaw, pitch) and stretches the part around pivot J, then puts that pivot at Q
  function bone(J,Q,pitch,yaw,axis,len=1,thick=1){
    const a=Math.cos(pitch),b=Math.sin(pitch),c=Math.cos(yaw),d=Math.sin(yaw),
      R=[[c,d*b,d*a],[0,a,-b],[-d,c*b,c*a]],
      A=[0,1,2].map(i=>[0,1,2].map(j=>(i===j?thick:0)+(axis?(len-thick)*axis[i]*axis[j]:0))),
      M=R.map(r=>[0,1,2].map(j=>r[0]*A[0][j]+r[1]*A[1][j]+r[2]*A[2][j])),
      t=M.map((r,i)=>Q[i]-r[0]*J[0]-r[1]*J[1]-r[2]*J[2]);
    return{R,m:[M[0][0],M[1][0],M[2][0],0, M[0][1],M[1][1],M[2][1],0, M[0][2],M[1][2],M[2][2],0, t[0],t[1],t[2],1]};
  }
  const SIZE=2.7,PERCH=[3.8,0,-22],FLOOR=[-.24,-.02,.02,.06,.22,.34],mix=(a,b,t)=>a+(b-a)*t,bump=(k,a,b,c)=>sm(k,a,b)*(1-sm(k,b,c));
  let lastK=0;
  return{
    get ready(){return ready},
    // k: 0 at rest, 1..200 while pins are set; V: camera matrix; dust(x,z,size) raises a puff
    draw(k,V,clock,dust){
      if(!ready)return;
      const go=sm(k,32,50),back=sm(k,110,126),on=go*(1-back),air=Math.sin(Math.PI*go)+Math.sin(Math.PI*back),
        crouch=bump(k,24,32,36)+bump(k,49,53,58)+bump(k,106,110,114)+.8*bump(k,54,61,69)+.8*bump(k,76,82,90)+.6*bump(k,70,73,76)+bump(k,125,129,135),
        sweep=sm(k,46,54)*(1-sm(k,107,111)),shaking=sm(k,92,95)*(1-sm(k,105,108)),st=window.lemurStroke(k),whip=st.push*sweep,hop=Math.sin(Math.PI*clamp((k-71)/9)),
        hip=window.lemurStroke(k+1.5).wag; // the hips lead and the tail follows
      // the tail: each bone swings a little after the one before it, side to side across the whole deck
      const len=1+.2*sweep,bones=[],tail=[];let Q=TAIL[0];
      for(let i=0;i<6;i++){
        const J=TAIL[i],d=TAIL[i+1].map((v,e)=>v-J[e]),l=Math.hypot(...d),rest=Math.atan2(d[1],-d[2]),
          pitch=(FLOOR[i]-rest)*sweep+(i>0?.2*i*shaking:0)+air*.09*i*(1-sweep),
          yaw=(-window.lemurStroke(k-i*.8).wag*(.07+.065*i)+Math.asin(d[0]/l))*sweep+(k?0:Math.sin(clock*.05-i*.6)*.05*i),
          b=bone(J,Q,pitch,yaw,d.map(v=>v/l),len,1+.3*sweep);
        bones.push(b.m);
        Q=Q.map((v,e)=>v+len*(b.R[e][0]*d[0]+b.R[e][1]*d[1]+b.R[e][2]*d[2]));tail.push(Q);
      }
      // knees: bent to take off, tucked in the air, soft on landing, small steps backwards while sweeping
      const bend=()=>.95*crouch+.9*Math.min(1,air+.6*hop)+.28*sweep+.2*sm(k,42,50)*(1-sm(k,106,112)),
        drop=.23*(1-Math.cos(bend()))*(1-Math.min(1,air));
      const leg=(x,a)=>{
        const hip=[x,-.25,.02],knee=[x,-.36,.04],ankle=[x,-.45,.04],
          move=(v,from,to,p)=>[to[0],to[1]+(v[1]-from[1])*Math.cos(p)-(v[2]-from[2])*Math.sin(p),to[2]+(v[1]-from[1])*Math.sin(p)+(v[2]-from[2])*Math.cos(p)],
          k2=move(knee,hip,hip,-a),a2=move(ankle,knee,k2,a);
        return[bone(hip,hip,-a,0).m,bone(knee,k2,a,0).m,bone(ankle,a2,0,0).m];
      };
      const s=SIZE,pos=[mix(PERCH[0],0,on)+hip*.18*sweep,air*2.2+hop*.5-drop*s+(k?0:Math.abs(Math.sin(clock*.04))*.03),mix(PERCH[2],st.z,on)],
        yaw=mix(-.45,0,on)-hip*.22*sweep,c=Math.cos(yaw)*s,n=Math.sin(yaw)*s; // on the deck he faces the bowler
      // on the deck he drops onto all fours: the trunk tips forward over the hips and the front paws reach the sand
      const four=sm(k,42,50)*(1-sm(k,106,112)),lean=1.05*four+.15*crouch,H=[0,-.25,0],
        tip=v=>{const y=v[1]-H[1],z=v[2]-H[2];return[v[0],H[1]+y*Math.cos(lean)-z*Math.sin(lean),H[2]+y*Math.sin(lean)+z*Math.cos(lean)]},
        look=sm(k,50,55)*(1-sm(k,58,64)), // a glance over the shoulder at the pins before the first swipe
        neck=[0,.03,.07],trunk=bone(H,H,lean,hip*.15*sweep).m,
        head=bone(neck,tip(neck),.3*crouch-.2*air+.2*lean,hip*.2*sweep+.85*look).m;
      const arm=(x,side)=>{
        const J=[x,.01,.08],Q=tip(J),reach=clamp((Q[1]+.44-drop)/.25,.6,1.4),step=.14*Math.max(0,side*hip)*sweep;
        return bone(J,Q,mix(-.9*air,1.45-step,four),0,[0,0,1],mix(1,reach,four)).m;
      };
      const all=[trunk,head,...bones,...leg(-.1,bend()),...leg(.1,bend()),arm(-.08,1),arm(.08,-1)];
      gl.useProgram(pr);gl.uniformMatrix4fv(U('V'),false,V);gl.uniformMatrix4fv(U('B[0]'),false,all.flat());
      gl.uniformMatrix4fv(U('M'),false,[c,0,-n,0, 0,s,0,0, n,0,c,0, pos[0],pos[1]+.5*s,pos[2],1]);
      gl.uniform1i(U('t'),1);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(2);gl.enableVertexAttribArray(3);
      [[0,3,0],[1,3,12],[2,2,24],[3,3,32]].forEach(([i,size,at])=>gl.vertexAttribPointer(i,size,gl.FLOAT,false,44,at));
      gl.drawArrays(gl.TRIANGLES,0,count);gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(3);gl.useProgram(main);
      // dust, once per game tick (not per screen frame)
      const t=Math.floor(k);
      window.lemurTip=sweep>.5?pos[0]+c*tail[5][0]+n*tail[5][2]:undefined; // where the tail really is
      if(dust&&t!==lastK){
        const crossed=a=>lastK<a&&t>=a;
        if(crossed(50)||crossed(126)||crossed(96)||crossed(101))dust(pos[0],pos[2],1.4);
        if(whip>.3&&t%2===0)for(const q of[tail[2],tail[3],tail[5]]){
          const x=pos[0]+c*q[0]+n*q[2],z=pos[2]-n*q[0]+c*q[2];
          if(Math.abs(x)<2.1)dust(x,z,.7+.5*whip);
        }
        lastK=t;
      }
    }
  };
};
// one timetable for the tail and the sand: wind up, swipe, small hop, swipe back
window.lemurStroke=k=>{
  const e=(a,b)=>{const t=Math.max(0,Math.min(1,(k-a)/(b-a)));return t*t*(3-2*t)},
    // slow wind-up, fast swipe that overshoots, soft settle, then a quick shake of the tail
    wag=e(52,61)-2.2*e(62,68)+.2*e(68,74)-.15*e(76,81)+2.35*e(82,88)-.2*e(88,93)-e(92,96)
      +(k>93&&k<107?.6*Math.sin((k-93)*.9)*(1-(k-93)/20):0),
    push=k>62&&k<70?Math.sin(Math.PI*(k-62)/8):k>82&&k<90?Math.sin(Math.PI*(k-82)/8):0;
  return{wag,push,z:-25.5};
};

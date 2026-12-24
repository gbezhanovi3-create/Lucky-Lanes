// The lemur sweeper: waits beside your lane, leaps in, sweeps the deadwood with its tail, leaps back.
window.LemurSweeper=(gl,main)=>{
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
  // no skeleton in the model, so the tail (everything behind the back) is bent here
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec2 u;uniform mat4 V,M;uniform float bend,swing,grow;varying vec3 N;varying vec2 U;
  void main(){vec3 o=vec3(0.,-.27,-.09),q=p-o,m=n;float w=smoothstep(.08,.22,-p.z),a=-bend*w,b=swing*w;
    mat3 X=mat3(1.,0.,0., 0.,cos(a),sin(a), 0.,-sin(a),cos(a)),Y=mat3(cos(b),0.,-sin(b), 0.,1.,0., sin(b),0.,cos(b));
    q=Y*X*q*(1.+grow*w);m=Y*X*m;U=u;N=mat3(M)*m;gl_Position=V*M*vec4(q+o,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;varying vec3 N;varying vec2 U;
  void main(){float d=max(dot(normalize(N),normalize(vec3(.25,.7,.65))),0.);gl_FragColor=vec4(texture2D(t,U).rgb*(.6+.6*d),1.);}`));
  ['p','n','u'].forEach((a,i)=>gl.bindAttribLocation(pr,i,a));gl.linkProgram(pr);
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
    const data=new Float32Array(I.length*8);I.forEach((i,k)=>data.set([P[i*3],P[i*3+1],P[i*3+2],N[i*3],N[i*3+1],N[i*3+2],UV[i*2],UV[i*2+1]],k*8));
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);count=I.length;
    const im=view(j.images[0].bufferView),img=await createImageBitmap(new Blob([new Uint8Array(d,im.at,im.len)],{type:j.images[0].mimeType}));
    const flip=gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);ready=true;
  })().catch(e=>console.warn('lemur',e));
  const SIZE=1.65,PERCH=[2.45,0,-26.7],ramp=(k,a,b)=>{const t=Math.max(0,Math.min(1,(k-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
  return{
    get ready(){return ready},
    // k: 0 at rest, 1..200 while pins are set; line: where the tail is sweeping; V: camera matrix
    draw(k,line,V,clock){
      if(!ready)return;
      const go=ramp(k,30,52),back=ramp(k,100,122),on=go*(1-back),air=Math.sin(Math.PI*go)+Math.sin(Math.PI*back),
        sweeping=ramp(k,44,54)*(1-ramp(k,98,103)),wave=Math.sin((k-54)*.33);
      const deck=[1.35+.3*wave*sweeping,0,Math.max(line,-31)+.15],pos=PERCH.map((v,i)=>mix(v,deck[i],on));
      pos[1]+=air*1.5+(k?0:Math.abs(Math.sin(clock*.04))*.03);
      const yaw=mix(-.6,Math.PI/2,on)+(go+back)*Math.PI*2+wave*.45*sweeping,s=SIZE,c=Math.cos(yaw)*s,n=Math.sin(yaw)*s;
      gl.useProgram(pr);gl.uniformMatrix4fv(U('V'),false,V);
      gl.uniformMatrix4fv(U('M'),false,[c,0,-n,0, 0,s,0,0, n,0,c,0, pos[0],pos[1]+.5*s,pos[2],1]);
      gl.uniform1f(U('grow'),.8*sweeping);gl.uniform1f(U('bend'),1.75*sweeping+.5*air);gl.uniform1f(U('swing'),wave*.8*sweeping+(k?0:Math.sin(clock*.05)*.18));
      gl.uniform1i(U('t'),1);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(2);
      [[0,3,0],[1,3,12],[2,2,24]].forEach(([i,size,at])=>gl.vertexAttribPointer(i,size,gl.FLOAT,false,32,at));
      gl.drawArrays(gl.TRIANGLES,0,count);gl.disableVertexAttribArray(2);gl.useProgram(main);
    }
  };
};

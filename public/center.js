// The center: a fun center you enter in the middle, with a different game on each side.
// The hall is a list of boxes and signs; the characters are the same bowlers as on the lanes.
(()=>{
const $=id=>document.getElementById(id),cv=$('c'),ov=$('o'),g2=ov.getContext('2d');
const gl=cv.getContext('webgl',{antialias:true});
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const CHARS=['girl','girl2','girl3','boy'],query=new URL(location.href).searchParams,asked=query.get('ch');
let ch=CHARS.includes(asked)?asked:CHARS.includes(store.get('center-ch'))?store.get('center-ch'):'boy';
let code=store.get('center-code')||'';
if(query.get('g')){code=query.get('g').toUpperCase().slice(0,8);store.set('center-code',code)} // came by a friend's link
const name=()=>store.get('name')||'სტუმარი';

// ---------- drawing ----------
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,c;attribute vec2 u;uniform mat4 V;varying vec3 C;varying vec2 U;void main(){C=c;U=u;gl_Position=V*vec4(p,1.);}`));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;uniform float T;varying vec3 C;varying vec2 U;
void main(){vec4 s=T>.5?texture2D(t,U):vec4(1.);if(s.a<.05)discard;gl_FragColor=vec4(C,1.)*s;}`));
['p','c','u'].forEach((a,i)=>gl.bindAttribLocation(pr,i,a));gl.linkProgram(pr);
const uV=gl.getUniformLocation(pr,'V'),uT=gl.getUniformLocation(pr,'T');
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function quad(out,pts,col,uv=[[0,0],[1,0],[1,1],[0,1]]){for(const i of[0,1,2,0,2,3])out.push(...pts[i],...col,...uv[i])}
// a box from its centre on the floor plan: x, bottom y, z, width, height, depth
function box(out,x,y,z,w,h,d,color,glow){
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h,k=hex(color),s=f=>glow?k:k.map(v=>v*f);
  quad(out,[[a,t,e],[b,t,e],[b,t,c],[a,t,c]],s(1.08));quad(out,[[a,y,e],[b,y,e],[b,t,e],[a,t,e]],s(.82));
  quad(out,[[a,y,c],[a,y,e],[a,t,e],[a,t,c]],s(.62));quad(out,[[b,y,e],[b,y,c],[b,t,c],[b,t,e]],s(.62));quad(out,[[b,y,c],[a,y,c],[a,t,c],[b,t,c]],s(.5));
}
function disc(out,x,y,z,r,color,n=24,up=true){const k=hex(color);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;
  const P=t=>up?[x+Math.cos(t)*r,y,z+Math.sin(t)*r]:[x+Math.cos(t)*r,y+Math.sin(t)*r,z];for(const p of[up?[x,y,z]:[x,y,z],P(a),P(b)])out.push(...p,...k,0,0)}}
const buffer=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return{b,n:data.length/8}};
function mesh(m,tex){
  gl.useProgram(pr);gl.uniformMatrix4fv(uV,false,VP);gl.uniform1f(uT,tex?1:0);if(tex)gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.b);[[0,3,0],[1,3,12],[2,2,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o)});
  gl.drawArrays(gl.TRIANGLES,0,m.n);
}
// a neon sign: text painted on a canvas, hung flat on a wall
function sign(text,x,y,z,w,color){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.textAlign='center';g.textBaseline='middle';g.font='bold 66px system-ui';let f=66;while(g.measureText(text).width>480)g.font=`bold ${f-=4}px system-ui`;
  g.shadowColor=color;g.shadowBlur=24;g.fillStyle=color;g.fillText(text,256,64);g.fillText(text,256,64);g.shadowBlur=0;g.fillStyle='#fff';g.globalAlpha=.75;g.fillText(text,256,64);
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return{t,x,y,z,w,h:w/4,m:{b:gl.createBuffer(),n:6}};
}
function turnSign(s){
  const dx=Math.cos(yaw)*s.w/2,dz=Math.sin(yaw)*s.w/2,h=s.h/2,out=[];
  quad(out,[[s.x-dx,s.y-h,s.z-dz],[s.x+dx,s.y-h,s.z+dz],[s.x+dx,s.y+h,s.z+dz],[s.x-dx,s.y+h,s.z-dz]],[1,1,1],[[0,1],[1,1],[1,0],[0,0]]);
  gl.bindBuffer(gl.ARRAY_BUFFER,s.m.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.DYNAMIC_DRAW);
}
// a picture to stretch over any shape
function texture(src){
  const t=gl.createTexture(),img=new Image();
  img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
  img.src=src;return t;
}

// ---------- the hall ----------
// you come in at the middle: the lanes ahead (-z), darts behind (+z), billiards on the right, the lounge and bar on the left
const X=14,BACK=-24,FRONT=14,FOUL=-9,LANES=17;
const ZONES={mid:{title:'Lucky Center',floor:['#2b2350','#332a5e'],trim:'#ff5fae'},
  bowl:{title:'ბოულინგის მოედანი',floor:['#222a4a','#28315a'],trim:'#ffd35a'},
  darts:{title:'დარტსის ცენტრი',floor:['#3d2a22','#48332a'],trim:'#ffb13b'},
  pool:{title:'ბილიარდის ზონა',floor:['#1d3a2e','#234536'],trim:'#46e0a0'},
  lounge:{title:'საკომუნიკაციო სალონი',floor:['#3a2450','#432a5c'],trim:'#7fe7ff'}};
const zoneAt=(x,z)=>ZONES[z<-6?'bowl':z>10?'darts':x>5?'pool':x<-5?'lounge':'mid'];
function build(){
  const o=[],signs=[],solids=[],spots=[],pictures=[],walls={back:[],front:[],left:[],right:[]},near=[];
  const end=FRONT+2,mid=(BACK+end)/2,len=end-BACK,wall='#241a46';
  for(let i=-X;i<X;i++)for(let j=BACK;j<end;j++)quad(o,[[i,0,j+1],[i+1,0,j+1],[i+1,0,j],[i,0,j]],hex(zoneAt(i+.5,j+.5).floor[(i+j)&1]));
  box(walls.back,0,0,BACK-.15,X*2+.6,9.5,.3,wall);box(walls.front,0,0,end+.15,X*2+.6,9.5,.3,wall);
  box(walls.left,-X-.15,0,mid,.3,9.5,len,wall);box(walls.right,X+.15,0,mid,.3,9.5,len,wall);
  for(const y of[.15,5.2]){box(walls.back,0,y,BACK+.02,X*2,.09,.05,ZONES.bowl.trim,1);box(walls.front,0,y,end-.02,X*2,.09,.05,ZONES.darts.trim,1);
    box(walls.left,-X+.02,y,mid,.05,.09,len,ZONES.lounge.trim,1);box(walls.right,X-.02,y,mid,.05,.09,len,ZONES.pool.trim,1)}
  const solid=(x,z,w,d)=>solids.push([x-w/2-.45,x+w/2+.45,z-d/2-.35,z+d/2+.35]);
  disc(o,0,.015,0,2.4,'#ff5fae',40);disc(o,0,.02,0,2.2,'#2b2350',40); // the middle of the center
  // bowling: the artwork of the computer game's lane, laid out 17 times
  const pitch=(X*2-1)/LANES,far=BACK+1.2,long=FOUL-far;
  const art=texture('/lane-classic.jpg'),adMid=texture('/lane-admid.webp'),adSide=texture('/lane-adside.webp');
  const floor=[],deck=[];
  for(let n=0;n<LANES;n++){const x=-X+.5+pitch*(n+.5),l=x-pitch/2,r=x+pitch/2;
    // the picture is in perspective: find, for each strip of floor, where it sits in the artwork (1040px grid)
    const at=k=>{const y=16+1/((1-k)/1024+k/179),z=FOUL-long*k;return{z,v:y/1040,a:(420-(y-190)*.571)/1040,b:(620+(y-190)*.579)/1040}};
    for(let i=0;i<24;i++){const p=at(i/24),q=at((i+1)/24);
      quad(floor,[[l,.03,p.z],[r,.03,p.z],[r,.03,q.z],[l,.03,q.z]],[1,1,1],[[p.a,p.v],[p.b,p.v],[q.b,q.v],[q.a,q.v]])}
    quad(deck,[[l,0,far],[r,0,far],[r,1.5,far],[l,1.5,far]],[1,1,1],[[405/1040,205/1040],[635/1040,205/1040],[635/1040,60/1040],[405/1040,60/1040]]);
    signs.push(sign('LANE '+(n+1),x,1.75,far+.1,pitch*1.05,'#ffd35a'));
    const mid=n===(LANES-1)/2,w=pitch*.96,h=w*(mid?120/272:62/196),ad=[];
    quad(ad,[[x-w/2,2.05,far],[x+w/2,2.05,far],[x+w/2,2.05+h,far],[x-w/2,2.05+h,far]],[1,1,1],[[0,1],[1,1],[1,0],[0,0]]);
    pictures.push({m:buffer(ad),t:mid?adMid:adSide});
  }
  pictures.push({m:buffer(floor),t:art},{m:buffer(deck),t:art});
  solids.push([-X,X,BACK-1,FOUL+.15]);
  signs.push(sign('🎳 ბოულინგი',0,4.6,BACK+1,8,'#ffd35a'));
  spots.push({x:0,z:FOUL+1.2,w:X,r:1.4,label:'🎳 ბოულინგის თამაში',run:bowl});
  // lounge and bar, on the left
  for(const[x,z,c]of[[-9,-1.5,'#c2367c'],[-9,6.5,'#3a67c9']]){
    disc(o,x,.02,z,1.9,'#1e1433');box(o,x,0,z,.25,.9,.25,'#444a66');disc(o,x,.95,z,.85,'#d9b26a');
    box(o,x-1.45,0,z,.6,.7,1.7,c);box(o,x-1.8,0,z,.2,1.5,1.7,c);box(o,x+1.45,0,z,.6,.7,1.7,c);box(o,x+1.8,0,z,.2,1.5,1.7,c);
    box(o,x+.2,.96,z,.16,.34,.16,'#7fe7ff',1);solid(x,z,3.8,1.7)}
  box(o,-12.6,0,2.5,1,1.5,3.6,'#4a2f6b');box(o,-12.6,1.5,2.5,1.2,.12,3.9,'#d9b26a');solid(-12.6,2.5,1.2,3.9);
  for(let i=0;i<7;i++)box(o,-12.7,1.62,1.1+i*.47,.18,.5,.18,['#ff5fae','#7fe7ff','#ffd35a','#8dff9a'][i%4],1);
  signs.push(sign('☕ ბარი',-11.6,3.4,2.5,2.6,'#7fe7ff'));
  // billiards on the right, well apart
  [[9,-3],[9,2.8],[9,8.6]].forEach(([x,z],i)=>{
    for(const dx of[-1.45,1.45])for(const dz of[-.7,.7])box(o,x+dx,0,z+dz,.3,.9,.3,'#4a2b16');
    box(o,x,.85,z,3.5,.4,2,'#6b3f1f');box(o,x,1.26,z,3.1,.02,1.6,'#17845a',1);
    for(const dx of[-1.5,0,1.5])for(const dz of[-.76,.76])disc(o,x+dx,1.29,z+dz,.13,'#050505');
    ['#fff6e0','#e8b923','#2255cc','#cc2b2b','#111111','#e07018'].forEach((c,k)=>box(o,x+[-.9,.5,.72,.72,.94,.94][k],1.28,z+[0,0,-.13,.13,-.26,0][k],.15,.15,.15,c,1));
    solid(x,z,3.5,2);spots.push({x,z,r:2.7,label:'🎱 ბილიარდის თამაში',game:'pool',key:'pool'+i})});
  signs.push(sign('🎱 ბილიარდი',12.5,4,2.8,4.4,'#46e0a0'));
  // darts, on the wall behind you
  [-5,0,5].forEach((x,i)=>{
    box(walls.front,x,.9,end-.1,2.1,2.6,.14,'#5a3a22');
    [[1,'#151515'],[.86,'#d8303a'],[.77,'#efe3c2'],[.56,'#1f8a4c'],[.47,'#151515'],[.17,'#1f8a4c'],[.07,'#d8303a']].forEach(([r,c],k)=>disc(walls.front,x,2.25,end-.19-k*.006,r,c,32,false));
    box(o,x,.02,end-3.4,1.6,.03,.14,'#ffb13b',1);
    spots.push({x,z:end-3.6,r:1.8,label:'🎯 დარტსის სროლა',game:'darts',key:'darts'+i})});
  near.push(sign('🎯 დარტსი',0,4.6,end-.25,6,'#ffb13b'));
  return{m:buffer(o),walls:Object.fromEntries(Object.entries(walls).map(([k,v])=>[k,buffer(v)])),signs,near,pictures,solids,spots};
}

// ---------- you, the others, the camera ----------
let hall=null;const room=()=>hall||(hall=build());
let VP=new Float32Array(16),eye=[0,6,9],fwd,right,up,th=1,tv=1;
const me={x:0,z:0,mood:null,moodAt:0,id:0},bodies={},others=new Map(),bubbles=new Map();
const bowler=(key,kind)=>{const id=key+kind;return bodies[id]||(bodies[id]=window.GirlBowler(gl,pr,kind))};
const shadow=(()=>{const o=[];disc(o,0,0,0,.6,'#000000',18);return o})();
let shadowBuf=gl.createBuffer();
function drawShadow(x,z){
  const d=shadow.slice();for(let i=0;i<d.length;i+=8){d[i]+=x;d[i+1]=.015;d[i+2]+=z}
  gl.bindBuffer(gl.ARRAY_BUFFER,shadowBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND);gl.blendColor(0,0,0,.35);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);mesh({b:shadowBuf,n:d.length/8});gl.disable(gl.BLEND);
}
// yaw: which way it looks, tilt: how high it looks down from, far: how far away it stands
let yaw=0,tilt=.42,dist=12.9;
function camera(){
  const asp=cv.width/cv.height;tv=Math.min(Math.tan(36*Math.PI/180),Math.max(Math.tan(25*Math.PI/180),Math.tan(27*Math.PI/180)/asp));th=tv*asp;
  const fx=Math.sin(yaw),fz=-Math.cos(yaw),at=[me.x+fx*2.2,.6,me.z+fz*2.2],flat=dist*Math.cos(tilt);
  eye=[at[0]-fx*flat,at[1]+dist*Math.sin(tilt),at[2]-fz*flat];
  const unit=v=>{const l=Math.hypot(...v);return v.map(a=>a/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  fwd=unit([at[0]-eye[0],at[1]-eye[1],at[2]-eye[2]]);right=unit(cr(fwd,[0,1,0]));up=cr(right,fwd);
  const n=.3,far=60,A=(far+n)/(n-far),B=2*far*n/(n-far),r=[right,up,fwd.map(v=>-v)],t=r.map(a=>-dot(a,eye));
  for(let c=0;c<3;c++){VP[c*4]=r[0][c]/th;VP[c*4+1]=r[1][c]/tv;VP[c*4+2]=A*r[2][c];VP[c*4+3]=-r[2][c]}
  VP[12]=t[0]/th;VP[13]=t[1]/tv;VP[14]=A*t[2]+B;VP[15]=-t[2];
}
function screen(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;
  return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)/2*ov.width,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2*ov.height]}

// ---------- walking ----------
const keys={},stick={x:0,y:0,id:null};let goal=null;
addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT')keys[e.key.toLowerCase()]=1});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
const st=$('stick'),knob=$('knob');
const lever=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/40,y=(e.clientY-r.top-r.height/2)/40;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;knob.style.transform=`translate(${x*34}px,${y*34}px)`};
const letGo=()=>{stick.id=null;stick.x=stick.y=0;knob.style.transform=''};
st.onpointerdown=e=>{stick.id=e.pointerId;st.setPointerCapture(e.pointerId);goal=null;lever(e)};
st.onpointermove=e=>{if(e.pointerId===stick.id)lever(e)};st.onpointerup=st.onpointercancel=letGo;
// on the hall itself: a tap walks there, a swipe turns the camera, two fingers bring it nearer or farther
const touches=new Map();let moved=0,spread=0;
const zoom=k=>dist=Math.max(7,Math.min(20,dist*k));
const apart=()=>{const[a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!touches.size)moved=0;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){spread=apart();moved=99}};
cv.onpointermove=e=>{
  const p=touches.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(touches.size===2){const d=apart();if(d>10&&spread>10)zoom(spread/d);spread=d;return}
  moved+=Math.hypot(dx,dy);if(touches.size===1&&moved>8){yaw-=dx*.008;tilt=Math.max(.2,Math.min(1.15,tilt+dy*.005))}};
cv.onpointerup=e=>{
  if(!touches.delete(e.pointerId)||touches.size||moved>8)return;
  const nx=e.clientX/innerWidth*2-1,ny=1-e.clientY/innerHeight*2,d=[0,1,2].map(i=>fwd[i]+right[i]*nx*th+up[i]*ny*tv);
  if(d[1]<-.02){const t=-eye[1]/d[1];goal={x:eye[0]+d[0]*t,z:eye[2]+d[2]*t}}};
cv.onpointercancel=e=>touches.delete(e.pointerId);
addEventListener('wheel',e=>{if(e.target===cv)zoom(e.deltaY>0?1.1:.9)},{passive:true});
const free=(x,z)=>Math.abs(x)<X-.6&&z>BACK+.7&&z<FRONT&&!room().solids.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
function walk(dt){
  let x=stick.x+((keys.d||keys.arrowright)?1:0)-((keys.a||keys.arrowleft)?1:0),z=stick.y+((keys.s||keys.arrowdown)?1:0)-((keys.w||keys.arrowup)?1:0);
  if(x||z){goal=null;const c=Math.cos(yaw),k=Math.sin(yaw);[x,z]=[x*c-z*k,x*k+z*c]} // the lever goes by what you see
  else if(goal){x=goal.x-me.x;z=goal.z-me.z;if(Math.hypot(x,z)<.1){goal=null;x=z=0}}
  const l=Math.hypot(x,z);if(l<.15)return;
  const step=Math.min(2.7*dt*Math.min(1,l<1&&!goal?l:1),goal?l:9),dx=x/l*step,dz=z/l*step;
  me.mood=null;
  let moved=false;if(free(me.x+dx,me.z)){me.x+=dx;moved=Math.abs(dx)>.004}if(free(me.x,me.z+dz)){me.z+=dz;moved=moved||Math.abs(dz)>.004}
  if(goal&&!moved)goal=null;
}

// ---------- moods ----------
const moodOf=p=>{if(!p.mood)return{};const time=(performance.now()-p.moodAt)/16.67;if(time>200){return{}}
  return{mood:p.mood,time,k:Math.min(1,time/18,(200-time)/18)}};
function feel(kind){const m=window.Emotions.pick(kind,null,ch);me.mood=m;me.mood.id=++me.id;me.moodAt=performance.now();goal=null}
$('joy').onclick=()=>feel('joy');$('sad').onclick=()=>feel('sad');

// ---------- the frame ----------
let last=performance.now(),near=null;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(document.querySelector('.game:not(.preview)'))return; // a table game covers the room
  const dpr=Math.min(2,devicePixelRatio||1),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
  if(cv.width!==w||cv.height!==h){cv.width=ov.width=w;cv.height=ov.height=h}
  walk(dt);camera();
  if(approach())return; // the game's own lane fills the screen
  const R=room();
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.clearColor(.04,.05,.11,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  mesh(R.m);
  const seen4={back:eye[2]>BACK,front:eye[2]<FRONT+2,left:eye[0]>-X,right:eye[0]<X};
  for(const k in R.walls)if(seen4[k])mesh(R.walls[k]);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);[...R.signs,...(seen4.front?R.near:[])].forEach(s=>{turnSign(s);mesh(s.m,s.t)});R.pictures.forEach(p=>mesh(p.m,p.t));gl.disable(gl.BLEND);
  const people=[{p:me,key:'me',ch,name:name(),id:myId}];
  for(const o of others.values()){ // glide towards where they were last heard from
    const dx=o.tx-o.x,dz=o.tz-o.z,d=Math.hypot(dx,dz),s=Math.min(d,2.8*dt);if(d>5){o.x=o.tx;o.z=o.tz}else if(d>.001){o.x+=dx/d*s;o.z+=dz/d*s}
    people.push({p:o,key:o.id,ch:o.ch,name:o.name,id:o.id})}
  const seen=people.filter(q=>q.key==='me'||[0,3.6].some(y=>{const s=screen(q.p.x,y,q.p.z);return s&&s[0]>-60&&s[0]<w+60&&s[1]>-60&&s[1]<h+60}));
  for(const q of seen){drawShadow(q.p.x,q.p.z);const b=bowler(q.key,q.ch);if(b.ready)b.draw(VP,{ballX:100,wind:0,follow:0,roam:{x:q.p.x,z:q.p.z,face:Math.PI-yaw},...moodOf(q.p)})}
  g2.clearRect(0,0,w,h);g2.textAlign='center';
  for(const q of seen){
    const s=screen(q.p.x,4.05,q.p.z);if(!s)continue;
    g2.font=`bold ${13*dpr}px system-ui`;g2.lineWidth=3*dpr;g2.strokeStyle='#000a';g2.fillStyle=q.key==='me'?'#ffd35a':'#fff';g2.strokeText(q.name,s[0],s[1]);g2.fillText(q.name,s[0],s[1]);
    const b=bubbles.get(q.id);if(!b||b.until<now)continue;
    const t=b.text.length>30?b.text.slice(0,29)+'…':b.text,tw=g2.measureText(t).width+18*dpr,y=s[1]-30*dpr,x=Math.max(tw/2,Math.min(w-tw/2,s[0]));
    g2.fillStyle='#fff';g2.beginPath();g2.roundRect(x-tw/2,y-16*dpr,tw,24*dpr,12*dpr);g2.fill();g2.fillStyle='#181530';g2.fillText(t,x,y);
  }
  $('title').textContent=zoneAt(me.x,me.z).title;
  near=R.spots.find(s=>(s.run!==bowl||friendLane||code)&&(s.w?Math.abs(me.x-s.x)<s.w&&Math.abs(me.z-s.z)<s.r:Math.hypot(me.x-s.x,me.z-s.z)<s.r))||null;
  $('act').hidden=!near||!!document.querySelector('.sheet');if(near){const w=near.run===bowl?friendLane:waiting.find(q=>q.key===near.key);$('act').textContent=w?`${near.label.slice(0,2)} შეუერთდი: ${w.name} გელოდება`:near.label}
}
// ---------- the lanes ----------
// The finished bowling game opens over the hall (you stay standing there for the others). With a friend,
// the first one makes a private room and its code travels through the hall to the second.
let lanes=null,myLane=null,friendLane=null;
// The game is loaded ahead and is what you see whenever you look towards the lanes, so they are the real ones
// from the start. Near the lanes a Play button appears; pressing it starts the game right there.
function approach(){
  if(friendLane||document.querySelector('.sheet'))return false;
  if(!lanes){if(!token)return false;openLanes('solo');lanes.classList.add('preview')}
  if(!lanes.classList.contains('preview'))return false;
  const show=!!lanes.dataset.ready&&Math.cos(yaw)>.7;
  lanes.classList.toggle('show',show);
  if(!show)return false;
  const left=me.z-(FOUL+.6);
  lanes.firstChild.contentWindow.postMessage({hallBack:Math.max(0,Math.min(5,left*5/8.4))},location.origin);
  near=me.z<FOUL+3?{run:()=>{lanes.className='game lanes';$('act').hidden=true}}:null;
  $('act').hidden=!near;if(near)$('act').textContent='▶ Play';
  return true;
}
function openLanes(mode,room=''){
  lanes?.remove();myLane=null;
  const f=el('iframe',{src:`/?hall=${mode}&ch=${ch}&room=${room}`,allow:'autoplay; web-share; clipboard-write'});
  lanes=el('div',{className:'game lanes'},f);document.body.append(lanes);
}
addEventListener('message',e=>{
  if(e.origin!==location.origin||!lanes||e.source!==lanes.firstChild.contentWindow||!e.data?.hall)return;
  if(e.data.hall==='room')myLane=e.data.code;
  if(e.data.hall==='ready')lanes.dataset.ready=1;
  if(e.data.hall==='close'){lanes.remove();lanes=myLane=null;me.z=Math.max(me.z,-1);if(e.data.error)note(e.data.error)}
});
function bowl(){
  if(friendLane)return openLanes('join',friendLane.lane);
  const pick=(text,run,cls='')=>el('button',{textContent:text,className:cls,onclick:()=>{document.querySelector('.sheet').remove();run()}});
  sheet(el('h3',{textContent:'🎳 ბოულინგი'}),
    pick('🌐 მეგობართან, სხვა ტელეფონიდან',()=>{if(!code)return invite();openLanes('create')},'big'),
    pick('🤖 კომპიუტერთან',()=>openLanes('solo')));
}

$('act').onclick=()=>{goal=null;letGo();if(!near)return;if(near.run)return near.run();
  const spot=near,game=window[spot.game==='pool'?'Pool':'Darts'];
  if(waiting.some(q=>q.key===spot.key))return online(spot,game); // a friend is already sitting there
  const pick=(text,run,cls='')=>el('button',{textContent:text,className:cls,onclick:()=>{document.querySelector('.sheet').remove();run()}});
  sheet(el('h3',{textContent:spot.game==='pool'?'🎱 ბილიარდი':'🎯 დარტსი'}),
    pick('🌐 მეგობართან, სხვა ტელეფონიდან',()=>online(spot,game),'big'),pick('🤖 კომპიუტერთან',()=>game.open(name())),pick('👥 ორნი ამ ტელეფონზე',()=>game.open(name(),null,false)))};

// ---------- a match with another phone ----------
let waiting=[];
function online(spot,game){
  let match=null,after=0,num=0,out=[],inbox=[],seat=0,started=false,closed=false;
  const net={send:m=>out.push({...m,n:++num}),take:()=>inbox.shift(),gone:false,
    close:()=>{closed=true;wait.remove();api('table',{token,code,key:spot.key,leave:true}).catch(()=>{})}};
  const info=el('p',{textContent:'მაგიდასთან ჯდები…'});
  const wait=sheet(el('h3',{textContent:'🌐 ველოდებით მეგობარს'}),info,el('button',{className:'big',textContent:'👥 მოიწვიე მეგობარი',onclick:invite}));
  wait.lastChild.onclick=()=>net.close(); // the sheet's own "close" button also leaves the table
  const c=code;
  (async function turn(){
    if(closed)return;
    try{
      const r=await api('table',{token,code:c,key:spot.key,match,after,send:out.slice(0,8)});
      if(closed)return;
      if(r.gone){net.gone=true;return}
      match=r.match;seat=r.seat;after=r.seq;out=out.filter(m=>m.n>r.ack);inbox.push(...r.msgs);
      info.textContent='სთხოვე მეგობარს, იმავე მაგიდასთან მოვიდეს და „შეუერთდი“ დააჭიროს.';
      if(!started&&r.names.length===2){started=true;wait.remove();document.querySelector('.sheet')?.remove();net.seat=seat;net.names=r.names;game.open(name(),net)}
    }catch(e){if(!started){net.close();note(e);return}}
    setTimeout(turn,300);
  })();
}

// ---------- inviting ----------
async function invite(){
  if(!code){code=Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v%31]).join('');store.set('center-code',code);others.clear();bubbles.clear();$('log').textContent='';seq=0}
  const url=location.origin+'/center.html?g='+code;
  try{if(navigator.share)return await navigator.share({title:'Lucky Lanes',text:'შემოდი ჩემთან გასართობ ცენტრში!',url})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);note('ბმული დაკოპირდა — გაუგზავნე მეგობარს')}catch{prompt('გაუგზავნე მეგობარს ეს ბმული:',url)}
}
$('inv').onclick=invite;

// ---------- sheets ----------
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const sheet=(...kids)=>{document.querySelector('.sheet')?.remove();const s=el('div',{className:'sheet'},...kids,el('button',{textContent:'დახურვა',onclick:()=>s.remove()}));document.body.append(s);return s};
$('home').onclick=()=>location.href='/';
$('who').onclick=()=>{
  const cards=el('div',{className:'cards'},...CHARS.map(c=>el('button',{className:c===ch?'on':'',onclick:()=>{ch=c;store.set('center-ch',c);me.mood=null;document.querySelector('.sheet').remove()}},el('img',{src:`/char-${c}.webp`,alt:c}))));
  const inp=el('input',{maxLength:8,placeholder:'ჯგუფის კოდი',value:code});
  sheet(el('h3',{textContent:'პერსონაჟი'}),cards,el('p',{textContent:'მეგობრების კოდი: ერთი და იგივე კოდით ერთმანეთს ნახავთ და მისწერთ. ცარიელი = საჯარო სალონი.'}),inp,
    el('button',{className:'big',textContent:'შენახვა',onclick:()=>{code=inp.value.trim().toUpperCase();store.set('center-code',code);others.clear();bubbles.clear();$('log').textContent='';seq=0;document.querySelector('.sheet').remove()}}));
};

// ---------- online: others on this floor, and talk ----------
let token=null,myId=0,seq=0,phrases=null;
const api=async(fn,d)=>{const r=await fetch('/api/'+fn,{method:'POST',body:JSON.stringify(d)}),j=await r.json();if(!r.ok)throw j.error;return j};
const say=d=>api('hallSay',{token,code,...d}).catch(e=>note(e));
function note(t){const d=el('div',{textContent:t});$('log').append(d);while($('log').children.length>5)$('log').firstChild.remove();setTimeout(()=>d.remove(),12000)}
$('send').onclick=()=>{const t=$('text').value.trim();if(t)say({text:t});$('text').value=''};
$('text').onkeydown=e=>{if(e.key==='Enter')$('send').click()};
async function poll(){
  try{
    if(!token){const r=await api('login',{name:name(),key:store.get('key')||''});token=r.token;myId=r.id}
    const c=code,m=me.mood&&performance.now()-me.moodAt<3300?{kind:me.mood.kind,name:me.mood.name,id:me.mood.id}:null;
    const r=await api('hall',{token,code:c,lane:myLane,x:me.x,z:me.z,ch,mood:m,after:seq});
    if(c===code){
      $('say').hidden=!r.private;waiting=r.waiting;friendLane=r.private&&r.people.find(p=>p.lane)||null;
      if(!phrases){phrases=r.phrases;$('phr').append(...phrases.map((t,i)=>el('button',{textContent:t,onclick:()=>say({phrase:i})})))}
      const seen=new Set();
      for(const p of r.people){seen.add(p.id);let o=others.get(p.id);
        if(!o){o={id:p.id,x:p.x,z:p.z,moodId:0};others.set(p.id,o)}
        Object.assign(o,{name:p.name,ch:p.ch,tx:p.x,tz:p.z});
        if(!p.mood)o.mood=null;else if(p.mood.id!==o.moodId){o.moodId=p.mood.id;o.mood=window.Emotions.pick(p.mood.kind,p.mood.name,p.ch);o.moodAt=performance.now()}}
      for(const id of others.keys())if(!seen.has(id))others.delete(id);
      for(const q of r.chat){note(q.name+': '+q.text);bubbles.set(q.by,{text:q.text,until:performance.now()+5000})}
      seq=r.seq;
    }
  }catch(e){if(/sign in/.test(e))token=null}
  setTimeout(poll,300);
}
// you come in by the front, a step aside from whoever came before
me.x=-1+Math.random()*2;me.z=-.5+Math.random();
requestAnimationFrame(frame);
// every visit starts by choosing your character (and a name, the first time), then you stand in the middle
{
  const inp=el('input',{maxLength:12,placeholder:'შენი სახელი',value:store.get('name')||''});
  const cards=el('div',{className:'cards'},...CHARS.map(c=>el('button',{className:c===ch?'on':'',onclick:e=>{ch=c;store.set('center-ch',c);for(const b of cards.children)b.classList.toggle('on',b===e.currentTarget)}},el('img',{src:`/char-${c}.webp`,alt:c}))));
  const s=sheet(el('h3',{textContent:'მოგესალმებით!'}),inp,cards,el('button',{className:'big',textContent:'შესვლა',onclick:()=>{const v=inp.value.trim();if(!v)return inp.focus();store.set('name',v);s.remove();poll()}}));
  s.lastChild.remove();
}
window.center={me,view:(a,b,c)=>{yaw=a;tilt=b??tilt;dist=c??dist},get yaw(){return yaw},stop:()=>{goal=null},others};
})();

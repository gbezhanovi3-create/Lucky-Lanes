// Real 3D lane (plain WebGL). Keeps game rules, input, hand and scoreboard from index.html.
(()=>{
const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:true});if(!gl)return;
const C=$('c');C.parentNode.insertBefore(cv,C);cv.style.cssText='position:absolute;border-radius:14px;pointer-events:none';
C.style.position='relative';C.style.zIndex=1;$('balls').style.zIndex=2;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
gl.attachShader(pr,sh(35633,`attribute vec3 p,n;uniform mat4 V,M;varying vec3 N,L,W;void main(){L=p;vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M)*n;gl_Position=V*w;}`));
gl.attachShader(pr,sh(35632,`precision mediump float;uniform vec3 c,E;uniform int m;varying vec3 N,L,W;
void main(){vec3 n=normalize(N),b=c,v=normalize(E-W),l=normalize(vec3(.3,1.,.4));float s=.15,q=40.;
if(m==1){float i=floor(W.x*19.);b*=.86+.2*fract(sin(i*91.7)*437.)+.04*sin(W.z*3.+i*7.+sin(W.x*60.));s=.5;q=90.;b+=vec3(.16)*pow(max(0.,sin(W.x*1.21+1.57)),30.)*smoothstep(-1.,-6.,W.z);}
if(m==2){if(abs(L.y-.70)<.018||abs(L.y-.76)<.018)b=vec3(.75,.03,.07);s=.6;}
if(m==4){b=mix(b*.65,b*1.3+.22,smoothstep(.2,.95,sin(L.x*7.+sin(L.y*6.)*3.+L.z*5.)));if(abs(dot(L,vec3(.62,.5,.6)))<.07)b=vec3(1.,.8,.25);s=1.;q=70.;}
float d=.5+.55*max(dot(n,l),0.);vec3 o=m==3?b:b*d+s*pow(max(dot(n,normalize(l+v)),0.),q);
gl_FragColor=vec4(mix(o,vec3(.03,.02,.07),smoothstep(22.,38.,length(E-W))),1.);}`));
gl.linkProgram(pr);gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
const U=k=>gl.getUniformLocation(pr,k),uV=U('V'),uM=U('M'),uc=U('c'),um=U('m'),uE=U('E'),ap=gl.getAttribLocation(pr,'p'),an=gl.getAttribLocation(pr,'n');
gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(an);
function mesh(a){const b=gl.createBuffer();gl.bindBuffer(34962,b);gl.bufferData(34962,new Float32Array(a),35044);return{b,n:a.length/6}}
function lathe(pts,seg=20){const a=[],v=(i,j)=>{const[r,y]=pts[i],A=pts[Math.max(0,i-1)],B=pts[Math.min(pts.length-1,i+1)],dr=B[0]-A[0],dy=B[1]-A[1],h=Math.hypot(dr,dy)||1,t=j/seg*6.2832,c=Math.cos(t),s=Math.sin(t);a.push(r*c,y,r*s,c*dy/h,-dr/h,s*dy/h)};
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<seg;j++){v(i,j);v(i+1,j);v(i+1,j+1);v(i,j);v(i+1,j+1);v(i,j+1)}return mesh(a)}
const PINM=lathe([[0,0],[.1,0],[.15,.08],[.19,.22],[.19,.34],[.15,.46],[.09,.6],[.066,.72],[.07,.8],[.1,.88],[.1,.94],[.07,.99],[0,1]]),
 BALL=lathe(Array.from({length:13},(_,i)=>{const t=i/12*Math.PI;return[Math.sin(t),-Math.cos(t)]})),
 CYL=lathe([[0,-.5],[1,-.5],[1,.5],[0,.5]],14),
 BOX=mesh([0,1,2].flatMap(k=>[-1,1].flatMap(s=>[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].flatMap(([u,w])=>{const p=[0,0,0],n=[0,0,0];p[k]=s/2;p[(k+1)%3]=u/2;p[(k+2)%3]=w/2;n[k]=s;return[...p,...n]}))));
const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],S=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
function R(x,z,t){const c=Math.cos(t),s=Math.sin(t),k=1-c;return[x*x*k+c,z*s,x*z*k,0,-z*s,c,x*s,0,x*z*k,-x*s,z*z*k+c,0,0,0,0,1]}
function put(me,M,c,m=0){gl.bindBuffer(34962,me.b);gl.vertexAttribPointer(ap,3,5126,false,24,0);gl.vertexAttribPointer(an,3,5126,false,24,12);gl.uniformMatrix4fv(uM,false,M);gl.uniform3fv(uc,c);gl.uniform1i(um,m);gl.drawArrays(4,0,me.n)}
const box=(x,y,z,w,h,d,c,m)=>put(BOX,mul(T(x,y,z),S(w,h,d)),c,m);
const K3=1/40,wx=x=>(x-100)*K3,EXTRA=4,wz=y=>(y-350)*K3-EXTRA*Math.max(0,Math.min(1,(350-y)/270)),END=wz(-92);
const SPOTS=rack().slice(1),hex=c=>c.map(v=>v/255);
const body=(i,up=true)=>({x:SPOTS[i][0],y:SPOTS[i][1],vx:0,vy:0,t:0,w:0,dx:0,dy:-1,h:0,vh:0,p:0,hit:false,gone:!up});
function hitPin(b,vx,vy){const v=Math.hypot(vx,vy)||.3;b.hit=true;b.dx=vx/v+(Math.random()-.5)*.5;b.dy=vy/v+(Math.random()-.5)*.5;b.w=.02+v*.03;b.vh=v>1.5?(v-1.5)*.011*(.5+Math.random()):0}
function step(b,n){
  if(!b.hit)return;
  b.w+=(.011*Math.sin(b.t)+.001)*n;b.t+=b.w*n;
  if(b.h>0||b.vh>0){b.h+=b.vh*n;b.vh-=.006*n;if(b.h<=0){b.h=0;b.vh=0}}
  else if(b.t>1.571){b.t=1.571;b.w=b.w>.07?-b.w*.3:0}
  if(b.y<-95){b.p+=.004*n;b.h-=b.p*n}
}
function drawPin(o,b,lift=0){
  if(b.gone||b.h<-1.6)return;
  const l=Math.hypot(b.dx,b.dy)||1,half=.4,cy=half*Math.abs(Math.cos(b.t))+.17*Math.abs(Math.sin(b.t));
  put(PINM,mul(T(o+wx(b.x),cy+b.h+lift,wz(b.y)),mul(R(b.dy/l,-b.dx/l,b.t),T(0,-half,0))),[.96,.94,.9],2);
}
// Pinsetter cycle: guard down, lift standing pins, sweep deadwood, set pins back, lift.
const seq=(k,a,b)=>ramp(k,a,b);
function machine(o,k,keep,pins){
  const tab=k<100?seq(k,20,42)-seq(k,48,70):seq(k,118,142)-seq(k,150,172);
  const up=1.45*(1-tab),guard=seq(k,0,18)-seq(k,176,198),rake=seq(k,72,98)-seq(k,102,118);
  const sy=2.3-2.02*guard,sz=wz(62)+(wz(-110)-wz(62))*rake;
  {const y=1.14+up;box(o,y,wz(-14),3.5,.14,2.6,[.45,.48,.56]);box(o,y+.09,wz(-14),3.2,.06,2.3,[.2,.22,.28]);
    SPOTS.forEach(s=>put(CYL,mul(T(o+wx(s[0]),y-.14,wz(s[1])),S(.13,.16,.13)),[.1,.1,.13]));
    for(const d of[-1.2,1.2])put(CYL,mul(T(o+d,y+1.3,wz(-14)),S(.07,2.4,.07)),[.75,.77,.83])}
  const a=k*.25,lamp=Math.sin(k*.4)>0?[1,.7,.1]:[.3,.18,.02];
  for(const d of[-2,2]){box(o+d,2.9,wz(-14),.14,.16,3.4,[.55,.58,.66]);box(o+d,2.9,wz(62),.16,.16,.16,lamp,3);
    for(const z of[-1.1,1.1]){const M=T(o+d*.93,2.75,wz(-14)+z);for(const r of[0,1.05,2.1])put(BOX,mul(M,mul(R(1,0,a+r),S(.05,.5,.06))),[.95,.75,.15])}}
  {const y=1.14+up,grip=k>=44&&k<142?.1:.15;
    for(const z of[-1.25,1.25])box(o,y+.14,wz(-14)+z,3.6,.1,.1,[.95,.72,.1]);
    SPOTS.forEach((q,i)=>{for(const e of[-1,1])box(o+wx(q[0])+e*grip,y-.27,wz(q[1]),.035,.16,.06,[.8,.82,.88]);
      put(CYL,mul(T(o+wx(q[0]),y+.02,wz(q[1])),S(.05,.2,.05)),i%2?[.9,.2,.25]:[.2,.5,.95])})}
  {for(let i=0;i<20;i++)box(o-1.9+i*.2,sy-.21,sz,.1,.09,.09,i%2?[.08,.08,.09]:[.95,.75,.1]);box(o,sy,sz,4,.36,.14,[.75,.08,.1]);box(o,sy+.19,sz,4,.04,.16,[.8,.8,.85]);
    for(const d of[-1.95,1.95])box(o+d,(sy+2.9)/2,sz,.09,2.9-sy,.09,[.6,.63,.7])}
  const hz=wz(-14)+1.5;box(o,2.95,hz,4.15,.9,.1,[.13,.11,.24]);box(o,2.51,hz+.06,4.15,.05,.03,[.2,.75,1],3);box(o,3.38,hz+.06,4.15,.05,.03,[1,.35,.65],3);
  for(let i=-2;i<3;i++)box(o+i*.22,2.72,hz+.07,.08,.08,.02,k>0&&(k>>3)%5===i+2?[.3,1,.4]:[.08,.2,.1],3);
  pins.forEach((b,i)=>{
    const full=!keep||!keep.length,stays=!full&&keep.includes(i);
    if(k<100){
      if(stays){const e=seq(k,28,44),h=body(i);b.x+=(h.x-b.x)*e;b.y+=(h.y-b.y)*e;b.t*=1-e;b.h*=1-e;if(k>=44)Object.assign(b,h);drawPin(o,b,k>=48?up:0);return}
      if(k>=72&&wz(b.y)>sz-.2&&rake>0){b.y=Math.min(b.y,(sz+EXTRA)/K3+350-8);b.hit=true}
      drawPin(o,b)
    }else{Object.assign(b,body(i,full||keep.includes(i)));drawPin(o,b,k<142?up+1.5*(1-seq(k,100,118)):0)}
  });
}
const shuffled=()=>[0,1,2,3,4,5].map(c=>[Math.random(),c]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]),myRack=shuffled();
// ball return machine: lit track, spinning lift wheel, hood
const hue=h=>[0,4.2,2.1].map(d=>.55+.45*Math.cos(h+d));
function returner(o,t,col,rack=myRack){const x=o-2.5,chrome=[.78,.8,.86],shell=[.16,.17,.22],
  col3=c=>COLORS[c]?hex(COLORS[c]):[.17,.37,.78],
  rod=(px,y,z,r,l,c,ax=1,az=0)=>put(CYL,mul(T(px,y,z),mul(R(ax,az,1.5708),S(r,l,r))),c,4),
  ball=(y,z,c,a)=>put(BALL,mul(T(x,y,z),mul(R(1,0,a),S(.21,.21,.21))),c,4);
  for(const d of[-.13,.13]){rod(x+d,.5,-4.65,.035,2.1,chrome);rod(x+d,.12,(END-6.4)/2,.025,-6.4-END,chrome);
    for(const z of[-5.3,-4.4,-3.65])box(x+d,.25,z,.05,.5,.05,[.35,.37,.45])}
  box(x,.04,-4.65,.5,.08,2.2,shell);rod(x,.55,-3.55,.07,.5,[.08,.08,.1],0,1);
  box(x,.35,-6.15,.62,.7,.9,shell);rod(x,.7,-6.15,.45,.62,shell,0,1);
  for(const d of[-.32,.32]){rod(x+d,.7,-6.15,.3,.03,chrome,0,1);for(const r of[0,1.05,2.1])put(BOX,mul(T(x+d*1.08,.7,-6.15),mul(R(1,0,(t>90&&t<140?t*.22:0)+r),S(.02,.5,.05))),shell)}
  rod(x,.68,-5.71,.25,.06,chrome);rod(x,.68,-5.69,.2,.06,[.01,.01,.02]);
  for(let i=0;i<3;i++)ball(.69,-3.82-i*.43,col3(rack[i]),i);
  if(t>0){const c=col3(col);
    if(t<100)ball(.3,END+(-6.3-END)*t/100,c,t*.4);
    else if(t>=120){const q=Math.min(1,(t-120)/60),e=q*q,bump=t>180&&t<200?Math.sin((t-180)/20*3.14)*.05:0;
      ball(.69,-5.62+.51*e-bump,c,e*5)}}}
// neighbouring lanes: same collision physics as the server
function newLane(o){const l={o,rack:shuffled(),pins:SPOTS.map((_,i)=>body(i)),wait:Math.random()*240};newBall(l);return l}
function newBall(l){l.col=((l.col??(Math.random()*6|0))+1+(Math.random()*5|0))%6;l.rt=l.col;const v=3.6+Math.random()*3.4,a=(Math.random()-.5)*.09;l.b={x:100+Math.random()*50-25,y:350,vx:Math.sin(a)*v,vy:-Math.cos(a)*v,r:13,m:4};l.t=0;l.k=null;l.loud=false}
function collide(p,q){let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),o=(p.r||7)+(q.r||7)-d;if(o<=0||!d)return false;dx/=d;dy/=d;
  p.x-=dx*o/2;p.y-=dy*o/2;q.x+=dx*o/2;q.y+=dy*o/2;const v=(p.vx-q.vx)*dx+(p.vy-q.vy)*dy;if(v<=0)return false;
  const a=p.m||1,b=q.m||1,j=1.85*v/(1/a+1/b);p.vx-=j*dx/a;p.vy-=j*dy/a;q.vx+=j*dx/b;q.vy+=j*dy/b;
  for(const n of[p,q])if(!n.r&&!n.hit)hitPin(n,n.vx,n.vy);return true}
const NBS=[newLane(-5.2),newLane(5.2)];
neighbourTick=function(){
  if($('game').hidden)return;
  for(const l of NBS){
    if(l.wait>0){l.wait--;continue}
    const b=l.b,live=l.pins.filter(p=>!p.gone);l.t++;
    for(let s=0;s<3;s++){for(const o of[b,...live]){o.x+=o.vx/3;o.y+=o.vy/3}
      if(b.y>-95)live.forEach(p=>{if(collide(b,p)&&!l.loud){l.loud=true;crash(Math.sign(l.o)*.8,6,Math.hypot(b.vx,b.vy)/6)}});
      live.forEach((p,i)=>live.slice(i+1).forEach(q=>collide(p,q)))}
    live.forEach(p=>{p.vx*=.96;p.vy*=.96;if(p.x<8||p.x>192){p.x=p.x<8?8:192;p.vx*=-.5}p.y=Math.max(-120,p.y);step(p,1)});
    if(l.k===null&&b.y<-95&&l.t>150)l.k=0;
    else if(l.k!==null&&++l.k>=200){const left=l.keep;l.second=!l.second&&left.length>0;l.pins=SPOTS.map((_,i)=>body(i,!l.second||left.includes(i)));newBall(l);l.wait=60+Math.random()*240}
    else if(l.k===100)l.pins.forEach(p=>{if(p.hit)p.gone=true});
    if(l.k===0)l.keep=l.second?[]:l.pins.map((p,i)=>i).filter(i=>!l.pins[i].gone&&!l.pins[i].hit);
  }
};
let mine=SPOTS.map((_,i)=>body(i)),last=0,fallT=0,roll=0,camZ=0,keep=null;
function drawBall(o,x,y,col,fall,spin){
  const r=.31,over=y<-92;let h=r,z=wz(y);
  if(over){z=Math.max(wz(-128),END-Math.min(fall,30)*.045);h=r-.0045*fall*fall}
  if(x<18||x>182){x=x<100?9:191;h-=.14}
  if(h<-2)return;
  const c=COLORS[col]?hex(COLORS[col]):[.17,.37,.78],M=mul(T(o+wx(x),h,z),R(1,0,-spin));
  put(BALL,mul(M,S(r,r,r)),c,4);
  for(const[a,b]of[[-.2,.95],[.2,.95],[0,.7]])put(BALL,mul(M,mul(T(a*r,b*r*.93,(1-b)*r*1.5),S(.04,.04,.04))),[.02,.02,.03],3);
}
let V,pk=0,cheered=false;
// synthesised sound and music (no audio files needed)
const live=()=>sound&&ac&&ac.state==='running';
function tone(f,d,v=.1,type='sine',at=0,to=f){if(!live())return;const t=ac.currentTime+at,q=ac.createOscillator(),a=ac.createGain();q.type=type;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);q.connect(a).connect(ac.destination);q.start(t);q.stop(t+d)}
const oldCrash=crash;crash=(pan,n,pw=1,own=false)=>{oldCrash(pan,n,pw,own);if(!own)return;for(let i=0;i<4+n;i++){const at=i<3?i*.012:Math.random()*.5,f=700+Math.random()*1700;tone(f,.05,.12,'square',at,f*.45);tone(f*.4,.14,.1,'triangle',at)}};
const oldThud=thud;thud=k=>{oldThud(k);if(k==='gutter'){tone(300,.3,.15,'sawtooth',.1,200);tone(200,.6,.15,'sawtooth',.4,90)}};
function cues(a,k){const at=n=>a<n&&k>=n;
  if(at(2)||at(176))tone(90,.45,.2,'square',0,150);
  if(at(20)||at(118))tone(140,.8,.08,'sawtooth',0,260);
  if(at(44)||at(142)){tone(900,.07,.15,'square',0,200);tone(120,.2,.3,'triangle')}
  if(at(72)||at(102))tone(70,.9,.18,'sawtooth',0,120)}
function fanfare(big){(big?[523,659,784,1047,784,1047]:[392,523]).forEach((f,i)=>tone(f,.25,.14,'square',i*.11))}
let rl;function rumble(on){if(!live()){return}if(!rl){const q=ac.createOscillator(),lp=ac.createBiquadFilter(),a=ac.createGain();q.type='sawtooth';q.frequency.value=48;lp.frequency.value=180;a.gain.value=0;q.connect(lp).connect(a).connect(ac.destination);q.start();rl=a}rl.gain.setTargetAtTime(on?.35:0,ac.currentTime,.08)}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
let music=true,beat=0;const mb=document.createElement('button');mb.textContent='Music: On';$('snd').after(mb);
mb.onclick=()=>{music=!music;mb.textContent='Music: '+(music?'On':'Off')};
setInterval(()=>{if(!music||$('game').hidden||!live())return;const b=beat++%32,root=[110,87,131,98][b>>3];
  if(b%2===0)tone(root,.22,.09,'triangle');else tone(6000,.03,.012,'square');
  if(b%4===0)tone(130,.14,.16,'sine',0,45);
  tone(root*[4,5,6,8,6,5,4,6][b%8],.18,.025,'square')},250);
P=(x,y)=>{const X=wx(x),Y=.3,Z=wz(y),w=V[3]*X+V[7]*Y+V[11]*Z+V[15];return[100+100*(V[0]*X+V[4]*Y+V[8]*Z+V[12])/w,190-190*(V[1]*X+V[5]*Y+V[9]*Z+V[13])/w,3.4/w]};
draw=function(){
  const n=Math.min(4,clock-last);last=clock;
  Object.assign(cv.style,{left:C.offsetLeft+'px',top:C.offsetTop+'px',width:C.clientWidth+'px',height:C.clientHeight+'px'});
  if(cv.width!==C.width||cv.height!==C.height){cv.width=C.width;cv.height=C.height;gl.viewport(0,0,cv.width,cv.height)}
  const rolling=(frames||pending)&&!wind,by=shown[0][1];
  if(!sound||$('game').hidden)rumble(false);
  camZ+=((rolling?-(5+EXTRA)*Math.min(1,Math.max(0,(350-by)/340)):hold?-(3.5+EXTRA):0)-camZ)*.05;
  const E=[0,3.3,3+camZ],t=-.33,c=Math.cos(t),s=Math.sin(t),f=1.48,
   proj=[f*1.9,0,0,0,0,f,0,0,0,0,-1.004,-1,0,0,-.2,0],view=mul([1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1],T(-E[0],-E[1],-E[2]));
  V=mul(proj,view);gl.uniformMatrix4fv(uV,false,V);gl.uniform3fv(uE,E);gl.clearColor(.04,.02,.1,1);gl.clear(16640);
  const len=4-END,mid=(4+END)/2;
  for(let i=-2;i<3;i++){const o=i*5.2;
    box(o,-.25,mid,4.1,.5,len,[.82,.58,.31],1);
    for(const e of[-1,1]){box(o+e*2.27,-.33,mid-.8,.44,.3,len+1.6,[.09,.1,.14]);box(o+e*2.55,-.08,mid,.14,.3,len,[.35,.2,.12]);box(o+e*2.06,.005,mid,.03,.02,len,[.2,.75,1],3);box(o+e*2.55,.6,END-1,.14,1.8,2,[.12,.1,.2])}
    for(let j=-3;j<4;j++)box(o+j*.5,.004,-4.6+Math.abs(j)*.25,.09,.008,.34,[.25,.12,.04],3);
    box(o,-2.2,END-1,4.8,.1,2,[.02,.02,.03],3);box(o,-.4,END-2,5,3.6,.1,[.14,.03,.07]);
    box(o,2.7,END+.2,5.1,1.5,.2,[.1,.07,.2]);box(o,1.96,END+.32,5.1,.07,.02,i%2?[1,.35,.65]:[.2,.75,1],3);
    if(Math.abs(i)>1)SPOTS.forEach((_,k)=>drawPin(o,body(k)));
  }
  for(const o of[-5.2,0,5.2]){
    for(let j=0;j<16;j++){const z=3-j*len/16,on=(j+(clock>>(party?2:4)))%4<1;for(const e of[-1,1])box(o+e*2.27,-.16,z,.1,.03,.4,on?hue(j*.4+clock*.03):[.12,.1,.25],3)}
    for(const y of[1.99,3.4])box(o,y,END+.34,4.9,.05,.02,hue(clock*.04+o+y),3);
    for(const d of[-2.45,2.45])box(o+d,1.2,END+.34,.05,2.4,.02,hue(clock*.04+d),3);
  }
  box(0,6,END-2.2,30,6,.1,[.09,.06,.18],3);
  for(const l of NBS){
    machine(l.o,l.k||0,l.keep||[],l.pins);
    returner(l.o,l.k===null?0:l.k-20,l.rt,l.rack);
    if(l.wait<=0){const y=l.b.y;if(y<-92)l.f=(l.f||0)+n;else l.f=0;drawBall(l.o,l.b.x,y,l.col,l.f,(350-y)*K3/.31)}
  }
  // your lane
  if(hold){
    if(keep===null)keep=state?.players.find(p=>p.id===state.turn)?.standing||[];
    const k=200-hold;cues(pk,k);pk=k;machine(0,k,keep,mine);
  }else{
    keep=null;pk=0;machine(0,0,[],[]);
    mine.forEach((b,i)=>{const o=shown[i+1];
      if(!frames){Object.assign(b,body(i,o[0]>-500));return}
      if(o[0]<=-500){b.gone=true;return}
      const vx=o[0]-b.x,vy=o[1]-b.y;b.x=o[0];b.y=o[1];
      if(o[2]&&!b.hit)hitPin(b,vx*2,vy*2);
      step(b,n);drawPin(0,b)});
    if(!frames)mine.forEach(b=>drawPin(0,b));
  }
  const[bx,y]=shown[0];
  fallT=y<-92?fallT+n:0;
  if(!wind&&!hold&&(!held()||pending)&&bx>-500){roll=(350-y)*K3/.31;drawBall(0,bx,y,ballColor(who()),fallT,roll);}
  returner(0,ret?ret.t:0,ret?ret.col:0);rumble(rolling&&y>-92);
  if(party&&!cheered)fanfare(/STRIKE|TURKEY|SPARE/.test(word));cheered=party>0;
  // overlay: aim arrows, hand, scoreboard, celebration
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,C.width,C.height);g.setTransform(K,0,0,K,0,0);
  if(phase==='ang')aimArrows();
  swing();
  g.save();g.translate(0,20);g.scale(1,.9);g.translate(0,-20);board();g.restore();
  g.lineWidth=1.5;g.strokeStyle=g.shadowColor=`hsl(${clock*3%360},100%,65%)`;g.shadowBlur=12;g.strokeRect(2,21,196,61);g.shadowBlur=0;
  if(party)bits.forEach(b=>{g.fillStyle=b.c;g.fillRect(b.x,b.y,3,5)});
};
})();

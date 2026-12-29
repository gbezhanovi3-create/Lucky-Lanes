// Real 3D lane (plain WebGL). Keeps game rules, input, hand and scoreboard from index.html.
let ballScreen=null; // where your rolling ball is on screen: [x, y, radius]
(()=>{
const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:true,stencil:true});if(!gl)return;
const C=$('c');C.parentNode.insertBefore(cv,C);cv.style.cssText='position:absolute;border-radius:14px;pointer-events:none';
C.style.position='relative';C.style.zIndex=1;$('balls').style.zIndex=2;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pr=gl.createProgram();
gl.attachShader(pr,sh(35633,`attribute vec3 p,n;uniform mat4 V,M;uniform float sway,tm;uniform vec2 poke;varying vec3 N,L,W;void main(){L=p;vec3 q=p;q.z+=sway*sin(p.x*2.3+tm)*clamp((2.2-p.y)/2.8,0.,1.);float dx=p.x-poke.x,dent=poke.y*exp(-dx*dx*1.8)*clamp((2.2-p.y)/2.2,0.,1.);q.z-=dent;q.x+=sway*.7*sin(p.x*2.3+tm)*clamp((2.2-p.y)/2.8,0.,1.)-dx*dent*.9;vec4 w=M*vec4(q,1.);vec3 nn=n;nn.x-=8.*dx*dent;W=w.xyz;N=mat3(M)*nn;gl_Position=V*w;}`));
gl.attachShader(pr,sh(35632,`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float END_Z,LEN_Z,cl;uniform vec3 c,E,fg;uniform int m;uniform float al,refl,imp,tw;uniform sampler2D tx;varying vec3 N,L,W;
float hash(float n){return fract(sin(n)*43758.5453);}
// what a polished surface mirrors: dark hall above, a row of ceiling lamps, warm wood below
vec3 env(vec3 r){
  vec3 e=mix(vec3(.035,.035,.05),vec3(.2,.19,.21),smoothstep(-.1,.9,r.y));
  e=mix(e,vec3(.36,.22,.1),smoothstep(0.,-.55,r.y));
  float strip=smoothstep(.82,.98,cos(r.x*9.))*smoothstep(.45,.75,r.y);
  e+=vec3(1.,.93,.8)*strip*1.1;
  e+=vec3(1.,.95,.86)*smoothstep(.93,.995,dot(r,normalize(vec3(-.3,.75,.6))))*1.6;
  return e;}
void main(){if(m==32){vec4 t=texture2D(tx,vec2(L.x+.5,.5-L.y));if(t.a<.04)discard;gl_FragColor=t;return;}
vec3 n=normalize(N);if(refl>.5)n.y=-n.y;
vec3 b=c,v=normalize(E-W),l=normalize(vec3(.3,1.,.4));float s=.15,q=40.;
float lx=mod(W.x+3.1,6.2)-3.1,gloss=0.;
// spotlight over the pin deck: a warm pool of light, a little stronger at the moment of impact
float spot=exp(-lx*lx*.22-pow((W.z-END_Z-2.05)*.36,2.)),lit=1.17+spot*(.4+.22*imp)-.12*imp*(1.-spot);
vec3 o;float a=al;
if(m==31){o=texture2D(tx,vec2(L.x+.5,.5-L.y)).rgb;}else if(m==1){
  b=texture2D(tx,vec2(lx/4.1+.5,(W.z-END_Z)/LEN_Z)).rgb;
  float ex=abs(lx);b*=1.-.35*smoothstep(1.86,2.05,ex);
  float ndv=max(v.y,0.),fr=.045+.955*pow(1.-ndv,4.);
  vec3 r=reflect(-v,n);vec3 h=W+r*(3.2/max(r.y,.08));
  float hx=mod(h.x+3.1,6.2)-3.1;
  // long soft lamp streaks, broken up by the grain
  float grain=.82+.36*texture2D(tx,vec2(lx/4.1+.5,(W.z-END_Z)/LEN_Z*3.)).g;
  float lamp=(exp(-hx*hx*14.)+.35*exp(-pow(abs(hx)-1.25,2.)*22.))*(.45+.55*pow(.5+.5*cos(h.z*.9),3.));
  float oil=(1.-smoothstep(.9,1.9,ex));
  o=b*(.93)*lit+vec3(1.,.91,.74)*lamp*grain*(.07+fr*.75)*(.55+.45*oil);
  o=mix(o,env(r),fr*.22);
  o+=vec3(1.,.9,.72)*spot*.07*(1.+imp);
  if(cl>.5)o=mix(b*1.16+vec3(.018,.015,.01),env(r),fr*.12);
}else if(m==2||m==5){
  float band=max(1.-smoothstep(.011,.015,abs(L.y-.645)),1.-smoothstep(.011,.015,abs(L.y-.697)));
  b=mix(vec3(.93,.91,.86),vec3(.66,.012,.035),band);
  if(m==5){float k=sin(L.x*90.+L.y*23.)*sin(L.z*70.-L.y*41.)*sin(L.y*17.+L.x*31.);b*=1.-.09*smoothstep(.62,.9,k);}
  b*=1.-.06*smoothstep(.93,1.,hash(floor(L.y*160.)+floor(atan(L.z,L.x)*40.)*7.));
  float ndv=max(dot(n,v),0.),fr=.045+.955*pow(1.-ndv,5.);
  vec3 key=normalize(vec3(-.2,.8,.55)),r=reflect(-v,n);
  float dif=max(dot(n,key)*.65+.35,0.);
  o=b*(.2+.74*dif)*mix(.62,1.,smoothstep(0.,.3,L.y))*(.82+.24*spot+.2*imp*spot);
  o+=b*vec3(.34,.2,.08)*max(-n.y*.6+.4-L.y*.5,0.);          // bounce light from the wood
  o=mix(o,env(r),clamp(fr*.8+.055,0.,.75));                   // clear lacquer coat
  o+=vec3(1.,.97,.92)*(.85*pow(max(dot(n,normalize(key+v)),0.),220.)+.16*pow(max(dot(n,normalize(key+v)),0.),24.));
  o+=vec3(1.,.9,.75)*.4*pow(max(dot(n,normalize(vec3(.7,.45,.5)+v)),0.),120.);
}else if(m>=20&&m<=26){ // beach materials: warm daylight, no lacquer
  vec3 sun=normalize(vec3(-.35,.85,.5));float dif=max(dot(n,sun),0.);
  if(m==25){ // clear tropical sky: pale at the sea, deep blue above, a few round clouds
    o=mix(vec3(.80,.95,.98),vec3(.25,.68,.93),smoothstep(0.,4.5,W.y));o=mix(o,vec3(.04,.36,.78),smoothstep(4.5,13.,W.y));
    vec2 p=vec2(W.x*.42+tw*.03,W.y*1.05);float cl=0.,amp=.55;
    for(int i=0;i<4;i++){vec2 g=floor(p),f=fract(p);f=f*f*(3.-2.*f);float h=g.x+g.y*57.;
      cl+=amp*mix(mix(hash(h),hash(h+1.),f.x),mix(hash(h+57.),hash(h+58.),f.x),f.y);p*=2.1;amp*=.5;}
    o=mix(o,vec3(1.,.99,.97),smoothstep(.52,.76,cl)*smoothstep(1.2,3.5,W.y));
    gl_FragColor=vec4(o,1.);return;}
  if(m==23){ // ocean: deep to lagoon green, rolling foam and sun sparkle
    float w=sin(W.z*1.25+tw*1.3+sin(W.x*.8)*1.6),w2=sin(W.z*3.1-tw*2.+W.x*1.7);
    o=mix(vec3(.01,.30,.60),vec3(.02,.60,.72),smoothstep(-18.,-9.,W.x));o=mix(o,vec3(.38,.88,.78),smoothstep(-9.,-4.8,W.x));
    o+=.04*w2;o=mix(o,vec3(.96,1.,1.),smoothstep(.93,.995,w)*smoothstep(-.3,.6,w2));
    o+=smoothstep(.985,1.,sin(W.x*7.+tw*2.)*sin(W.z*5.-tw*3.))*.45;
  }else if(m==26){ // sand: the lane carries the painted texture
    b=c;
    if(abs(W.x)<2.06&&n.y>.5){b=texture2D(tx,vec2(W.x/4.1+.5,(W.z-END_Z)/LEN_Z)).rgb;}
    else{b*=1.+.09*(hash(floor(W.x*22.)+floor(W.z*22.)*57.)-.5)+.05*sin(W.x*2.3+sin(W.z*1.1)*2.);}
    o=b*(.99+.06*spot+.1*imp*spot);
  }else if(m==21){ // packed sand: the pins and heaps
    vec3 k=floor(L*46.);float h=fract(sin(dot(k,vec3(12.9,78.2,37.7)))*437.5);
    b=vec3(.93,.77,.50)*(.88+.24*h)*(1.-.07*smoothstep(.6,1.,sin(L.y*38.+sin(L.x*19.)*2.)));
    o=b*(.52+.62*dif)*mix(.7,1.,smoothstep(0.,.25,L.y))+vec3(.12,.08,.04)*pow(1.-max(dot(n,v),0.),3.);
  }else if(m==22){ // coconut: brown husk fibres with a painted ring in the ball's colour
    float f=sin(atan(L.z,L.y)*34.+sin(L.x*14.)*2.5),f2=sin(atan(L.x,L.z)*61.+L.y*23.);
    b=mix(vec3(.24,.12,.045),vec3(.55,.34,.15),.5+.3*f+.2*f2);
    b=mix(b,c,1.-smoothstep(.055,.085,abs(L.x-.52)));
    o=b*(.42+.7*dif)+vec3(.45,.28,.12)*pow(1.-max(dot(n,v),0.),3.);
  }else{ // matte cartoon (20) and wood or bamboo with grain (24)
    b=c;
    if(m==24){float g1=sin((W.x+W.y)*47.+sin(W.z*5.)*2.);b*=1.+.09*g1+.1*(hash(floor(W.z*9.)+floor(W.x*30.)*7.)-.5);}
    o=b*(.56+.58*dif)+b*.22*pow(1.-max(dot(n,v),0.),2.)+vec3(.20,.17,.10)*pow(1.-max(dot(n,v),0.),3.);
  }
}else if(m==9){ // brushed stainless steel
  float brush=hash(floor(W.x*240.)+floor(W.y*240.)*13.)-.5,
    run=hash(floor(W.x*90.)*3.+floor(W.z*1.3))-.5;
  vec3 nn=normalize(n+vec3(brush*.12,0.,0.)),r=reflect(-v,nn);
  float up=clamp(nn.y,0.,1.),side=nn.x*(lx<0.?-1.:1.);
  o=mix(vec3(.05,.055,.065),vec3(.36,.375,.4),pow(up,1.6))+env(r)*.28;
  o+=vec3(.95,.96,1.)*pow(max(dot(nn,normalize(vec3(.35,.9,.25)+v)),0.),38.)*.6;
  o+=vec3(1.,.9,.72)*pow(.5+.5*cos(W.z*1.8),10.)*up*.2+vec3(.3,.17,.07)*max(side,0.)*.5;
  o*=(1.+brush*.2+run*.08)*lit;
}else if(m==-1){ // velvet curtain
  float ndv=abs(dot(n,v)),dif=max(dot(n,normalize(vec3(.45,.55,.7))),0.);
  o=c*(.18+1.05*dif*dif)+c*1.8*pow(1.-ndv,2.5);
  o*=(.35+.65*smoothstep(-.5,.55,L.y))*(1.-.45*smoothstep(1.35,2.2,L.y))*(.7+.55*spot+.3*imp*spot);
  o*=1.+.08*(hash(floor(W.x*90.)+floor(W.y*90.)*57.)-.5);
}else if(m==-3){ // satin masking panel, washed from below by its own downlight
  float low=exp(-(W.y-2.9)*2.6);
  o=c*(.75+.25*max(dot(n,l),0.))+vec3(.16,.12,.075)*low*(.55+.45*exp(-lx*lx*.45));
  o*=1.+.05*(hash(floor(W.x*70.)+floor(W.y*70.)*31.)-.5);
}else{
  if(m==4){b=mix(b*.65,b*1.3+.22,smoothstep(.2,.95,sin(L.x*7.+sin(L.y*6.)*3.+L.z*5.)));if(abs(dot(L,vec3(.62,.5,.6)))<.07)b=vec3(1.,.8,.25);s=1.;q=70.;}
  vec3 em=vec3(0.);
if(m>=10){float a=sin(L.x*5.+sin(L.y*7.+L.z*3.)*1.6),w=sin(L.z*6.+sin(L.x*8.+L.y*4.)*1.8),rim=pow(1.-max(dot(n,v),0.),2.5);vec3 rc;s=.8;q=60.;
if(m==10){b=mix(vec3(.16,.02,.36),vec3(.02,.22,.75),.5+.5*a);em=vec3(.2,.8,1.)*smoothstep(.09,0.,abs(a+w))+vec3(1.)*step(.985,sin(L.x*31.)*sin(L.y*37.)*sin(L.z*29.)*.5+.52);rc=vec3(.2,.9,1.);}
else if(m==11){b=vec3(.11,.05,.04)*(1.+.5*w);em=mix(vec3(1.,.18,0.),vec3(1.,.75,.1),.5+.5*w)*smoothstep(.22,0.,abs(a+w*.6));rc=vec3(1.,.35,0.);}
else if(m==12){float t=sin(atan(L.z,L.x)*3.+L.y*11.+a);b=mix(vec3(0.,.16,.07),vec3(0.,.65,.3),.5+.5*t);em=vec3(.55,1.,.1)*smoothstep(.9,1.,t);rc=vec3(.3,1.,.3);}
else if(m==13){b=mix(vec3(.85,.32,0.),vec3(1.,.72,.1),.5+.5*a);float r=length(L.xy-vec2(0.,.05));float u=(1.-smoothstep(.05,.08,abs(r-.36)))*step(-.18,L.y)*step(0.,L.z);em=vec3(1.,.9,.45)*(u+.25*max(w,0.));rc=vec3(1.,.65,.1);}
else if(m==14){b=vec3(.025,.02,.04);vec3 f=abs(fract(L*3.5)-.5);float c=max(step(f.x,.04)*step(.1,a),step(f.y,.04)*step(.1,w));em=vec3(.65,.15,1.)*c;rc=vec3(.55,.1,1.);s=1.2;q=110.;}
else{vec3 k=floor(L*5.);float h=fract(sin(dot(k,vec3(12.9,78.2,37.7)))*437.5);b=mix(vec3(.55,0.,.35),vec3(1.,.3,.75),h);em=vec3(.7,.9,1.)*step(.82,h)*.7;rc=vec3(.2,.95,1.);s=1.4;q=30.;}
em+=rc*rim*.9;if(cl>.5)em=vec3(0.);}
  float d=.5+.55*max(dot(n,l),0.);o=m==3?b:b*d+s*pow(max(dot(n,normalize(l+v)),0.),q);
  o+=em;
  if(m==7){float d=length(L.xz);o=c;a=al*smoothstep(.7,.8,d)*(1.-smoothstep(.9,1.,d));}
  if(m==6){o=vec3(.07,.03,.008);a=al*(1.-smoothstep(.2,1.,length(L.xz)));}
  if(m==8){o=c;a=al*(.25+.75*L.y);} // neon: glows by itself
}
if(refl>.5)a*=clamp(1.+W.y*.8,0.,1.)*(.55+1.6*pow(1.-max(v.y,0.),3.));
if(cl<.5&&m!=31)o=o*1.22+vec3(.022,.018,.026);
gl_FragColor=vec4(mix(o,fg,smoothstep(55.,90.,length(E-W))),a);}`));
gl.linkProgram(pr);gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
const U=k=>gl.getUniformLocation(pr,k),uRefl=U('refl'),uImp=U('imp'),uSway=U('sway'),uPoke=U('poke'),uTm=U('tm'),uV=U('V'),uM=U('M'),uc=U('c'),um=U('m'),uE=U('E'),ap=gl.getAttribLocation(pr,'p'),an=gl.getAttribLocation(pr,'n');
gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(an);
function mesh(a){const b=gl.createBuffer();gl.bindBuffer(34962,b);gl.bufferData(34962,new Float32Array(a),35044);return{b,n:a.length/6}}
function lathe(pts,seg=20){const a=[],v=(i,j)=>{const[r,y]=pts[i],A=pts[Math.max(0,i-1)],B=pts[Math.min(pts.length-1,i+1)],dr=B[0]-A[0],dy=B[1]-A[1],h=Math.hypot(dr,dy)||1,t=j/seg*6.2832,c=Math.cos(t),s=Math.sin(t);a.push(r*c,y,r*s,c*dy/h,-dr/h,s*dy/h)};
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<seg;j++){v(i,j);v(i+1,j);v(i+1,j+1);v(i,j);v(i+1,j+1);v(i,j+1)}return mesh(a)}
// tournament contour: [height, radius] in inches of a 15" pin, smoothed (Catmull-Rom)
const PIN_IN=[[0,1.02],[.75,1.41],[2.25,1.96],[3.375,2.26],[4.5,2.38],[5.875,2.26],[7.25,1.83],[8.625,1.28],[10,.9],[10.875,.93],[11.75,1.08],[12.625,1.23],[13.5,1.27],[14.25,1.08],[14.75,.66],[15,0]];
const PINP=[[0,0]];
PIN_IN.slice(0,-1).forEach((b,i)=>{const a=PIN_IN[Math.max(0,i-1)],c=PIN_IN[i+1],d=PIN_IN[Math.min(PIN_IN.length-1,i+2)];
  for(const t of[0,.33,.67]){const f=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);PINP.push([f(1)*1.07/15,f(0)/15])}});
PINP.push([0,1]);
const PINM=lathe(PINP,28),DISC=lathe([[0,0],[1,0]],24),
 BALL=lathe(Array.from({length:13},(_,i)=>{const t=i/12*Math.PI;return[Math.sin(t),-Math.cos(t)]})),
 CYL=lathe([[0,-.5],[1,-.5],[1,.5],[0,.5]],14),
 BOX=mesh([0,1,2].flatMap(k=>[-1,1].flatMap(s=>[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].flatMap(([u,w])=>{const p=[0,0,0],n=[0,0,0];p[k]=s/2;p[(k+1)%3]=u/2;p[(k+2)%3]=w/2;n[k]=s;return[...p,...n]}))));
const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],S=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
function R(x,z,t){const c=Math.cos(t),s=Math.sin(t),k=1-c;return[x*x*k+c,z*s,x*z*k,0,-z*s,c,x*s,0,x*z*k,-x*s,z*z*k+c,0,0,0,0,1]}
const beach=()=>themeId==='beach';
// beach: a clear skip button (a tap anywhere does the same)
function skipPill(g){g.fillStyle='#000a';g.beginPath();g.roundRect?g.roundRect(64,303,72,24,12):g.rect(64,303,72,24);g.fill();g.fillStyle='#fff';g.font='700 11px system-ui';g.fillText('SKIP ⏭',100,316)}
function put(me,M,c,m=0){if(beach()&&m>=10&&m<=16)m=22; /* every ball is a coconut here */gl.bindBuffer(34962,me.b);gl.vertexAttribPointer(ap,3,5126,false,24,0);gl.vertexAttribPointer(an,3,5126,false,24,12);gl.uniformMatrix4fv(uM,false,M);gl.uniform3fv(uc,c);gl.uniform1i(um,m);gl.drawArrays(4,0,me.n)}
const box=(x,y,z,w,h,d,c,m)=>put(BOX,mul(T(x,y,z),S(w,h,d)),c,m);
// the hall behind the neighbouring lanes, seen in the side shot: wall, signs, sofas, tables, people, lamps
function lounge(side){
  const M=lounge.m||(lounge.m={torso:lathe([[0,0],[.82,.02],[.7,.3],[.86,.6],[1,.82],[.78,.95],[.35,1],[0,1]],14),
    limb:lathe([[0,0],[1,0],[.68,1],[0,1]],10),shade:lathe([[1,0],[.86,.3],[.22,1],[0,1]],18)});
  const neon=themeId!=='classic',cheer=!!emoteWait&&/STRIKE|TURKEY/.test(word),t=clock,S_=Math.sin,Y0=-.25,
    wall=neon?[.1,.06,.21]:[.3,.16,.08],trim=neon?[.1,.9,1]:[.95,.72,.3],pink=neon?[1,.25,.75]:[.85,.2,.15],
    felt=neon?[.05,.52,.68]:[.05,.45,.22],wood=[.36,.19,.08],dark=[.12,.07,.05],brass=[.85,.66,.25],cue=[.9,.74,.45],
    ball=(x,y,z,a,b,c,col)=>put(BALL,mul(T(side*x,y,z),S(a,b,c)),col),
    cyl=(x,y,z,r,h,col)=>put(CYL,mul(T(side*x,y,z),S(r,h,r)),col),
    // a rounded, tapering rod between two points (dx is the distance from the lanes)
    rod=(p,q,r,col,caps=true)=>{const a=[side*p[0],p[1],p[2]],b=[side*q[0],q[1],q[2]],v=b.map((n,i)=>n-a[i]),len=Math.hypot(...v)||1,u=v.map(n=>n/len),
      s=Math.abs(u[1])<.99?[u[2],0,-u[0]]:[1,0,0],l=Math.hypot(...s),x=s.map(n=>n/l),z=[x[1]*u[2]-x[2]*u[1],x[2]*u[0]-x[0]*u[2],x[0]*u[1]-x[1]*u[0]];
      put(M.limb,[x[0]*r,x[1]*r,x[2]*r,0,v[0],v[1],v[2],0,z[0]*r,z[1]*r,z[2]*r,0,...a,1],col);
      if(caps){put(BALL,mul(T(...a),S(r,r,r)),col);put(BALL,mul(T(...b),S(r*.68,r*.68,r*.68)),col)}};
  const SHIRT=[[.2,.5,.95],[.95,.75,.15],[.9,.28,.42],[.18,.72,.52],[.66,.3,.82],[.92,.92,.95],[.95,.45,.1]],
    SKIN=[[.95,.73,.58],[.72,.5,.36],[.86,.62,.46]],HAIR=[[.18,.09,.05],[.05,.04,.04],[.66,.4,.13],[.4,.13,.06]];
  // one person: n picks the colours; yaw 0 faces away from the lanes, PI faces the camera
  const person=(n,x,z,yaw,o={})=>{const c=Math.cos(yaw),s=S_(yaw),lean=o.lean||0,step=o.step||0,jump=cheer?Math.abs(S_(t*.2+n))*.22:0,y=Y0+jump,
      _s=shade(x,z,.55,.55),W=(f,h,w)=>[x+f*c-w*s,y+h,z+f*s+w*c],shirt=SHIRT[n%7],skin=SKIN[n%3],hair=HAIR[n%4],pants=n%2?[.13,.18,.34]:[.2,.2,.24];
    for(const r of[-1,1]){const g=step*r,knee=W(g*.3+.04,.56+Math.max(0,g)*.08,r*.13),foot=W(g*.62,.1+Math.max(0,g)*.14,r*.15);
      rod(W(0,1.02,r*.11),knee,.12,pants);rod(knee,foot,.09,pants);
      const toe=W(g*.62+.09,.07+Math.max(0,g)*.14,r*.15);ball(toe[0],toe[1],toe[2],.14,.08,.11,[.93,.93,.95])}
    const hip=W(0,.98,0),neck=W(lean,1.66-lean*.25,0),v=[side*(neck[0]-hip[0]),neck[1]-hip[1],neck[2]-hip[2]],len=Math.hypot(...v),u=v.map(q=>q/len),
      wx=[-side*s,0,c],d=[wx[1]*u[2]-wx[2]*u[1],wx[2]*u[0]-wx[0]*u[2],wx[0]*u[1]-wx[1]*u[0]];
    put(M.torso,[d[0]*.17,d[1]*.17,d[2]*.17,0,v[0],v[1],v[2],0,wx[0]*.27,wx[1]*.27,wx[2]*.27,0,side*hip[0],hip[1],hip[2],1],shirt);
    const head=W(lean*1.25,1.93-lean*.3,0),at=(f,h,w)=>[head[0]+f*c-w*s,head[1]+h,head[2]+f*s+w*c];
    rod(neck,head,.075,skin,false);ball(...head,.19,.22,.19,skin);ball(...at(-.05,.07,0),.21,.2,.21,hair);
    if(n%3===1)ball(...at(-.17,-.08,0),.13,.26,.19,hair); // longer hair
    for(const r of[-1,1]){ball(...at(.175,.02,r*.07),.028,.034,.028,[.07,.04,.04]);ball(...at(-.01,0,r*.19),.035,.055,.035,skin)}
    ball(...at(.19,-.04,0),.035,.04,.035,skin);ball(...at(.165,-.105,0),.03,.018,.05,[.65,.22,.22]);
    const hands=cheer?[[.1,2.3,-.55],[.1,2.3,.55]]:o.hands||[[.05+step*.3,.98,-.4],[.05-step*.3,.98,.4]];
    hands.forEach(([f,h,w],i)=>{const r=i?1:-1,sh=W(lean,1.55-lean*.25,r*.28),ha=W(f,h,w),
        el=[(sh[0]+ha[0])/2-.1*c,(sh[1]+ha[1])/2-.08,(sh[2]+ha[2])/2+.12*r*c];
      rod(sh,el,.09,shirt);rod(el,ha,.065,skin);ball(...ha,.075,.075,.075,skin)});
    return W};
  // floor and back wall with glowing arches
  box(side*17.5,-.36,-22,17,.2,68,neon?[.085,.05,.17]:[.2,.07,.07]);
  for(let z=-26;z<=10;z+=2.4)rod([9.4,-.25,z],[25.6,-.25,z],.025,neon?[.35,.1,.6]:[.36,.14,.1],false);
  box(side*26,4.5,-22,.4,10,68,wall);
  for(let i=0;i<8;i++){const z=7-i*4.4,c=i%2?trim:pink,pts=Array.from({length:9},(_,k)=>{const a=k/8*Math.PI;return[25.7,2.6+S_(a)*1.5,z+Math.cos(a)*1.5]});
    pts.slice(1).forEach((p,k)=>rod(pts[k],p,.09,c));rod([25.7,.4,z-1.5],pts[8],.09,c);rod([25.7,.4,z+1.5],pts[0],.09,c);
    ball(25.6,2.5,z,.1,.7,.7,[.05,.05,.12]);ball(25.45,2.3,z-.2,.14,.42,.27,[.96,.96,.96]);ball(25.45,2.9,z-.2,.12,.22,.15,[.96,.96,.96]);
    ball(25.4,2.68,z-.2,.14,.06,.17,[.9,.1,.1]);ball(25.45,2.2,z+.38,.2,.33,.33,i%2?[1,.8,.15]:[.25,.85,1])}
  const shade=(x,z,rx,rz)=>glow(BALL,mul(T(side*x,Y0+.012,z),S(rx,.008,rz)),[0,0,0],0,.42); // soft floor shadow
  // billiard tables with a player making a shot while a friend waits
  const COL=[[1,.8,.1],[.85,.08,.08],[.1,.2,.8],[.07,.07,.07],[1,.45,.05],[.5,.1,.6]];
  for(let i=0;i<4;i++){const x=12.6,z=2-i*6.2,H=.78,_s=shade(12.6,z,1.25,2),p=((t+i*67)%220)/220,
      aim=p<.55?S_(p*60)*.14:p<.62?.14-(p-.55)*6:-.28,go=Math.max(0,Math.min(1,(p-.6)/.18)),hit=Math.max(0,Math.min(1,(p-.73)/.22));
    for(const a of[-.62,.62])for(const b of[-1.35,1.35]){rod([x+a,Y0,z+b],[x+a,H-.15,z+b],.14,wood);ball(x+a,H+.1,z+b,.15,.15,.15,brass)}
    box(side*x,H-.04,z,1.5,.24,2.9,dark);box(side*x,H+.1,z,1.42,.05,2.82,felt);
    for(const a of[-.78,.78])rod([x+a,H+.13,z-1.45],[x+a,H+.13,z+1.45],.1,wood,true);
    for(const b of[-1.48,1.48])rod([x-.78,H+.13,z+b],[x+.78,H+.13,z+b],.1,wood,true);
    const bx=z+.75-go*1.35;ball(x,H+.21,go<1?bx:z-.6+hit*.15,.085,.085,.085,[.96,.96,.96]);
    if(hit<1)ball(x-hit*.66,H+.21,z-.72-hit*.6,.085,.085,.085,COL[i%6]);
    for(let k=0;k<5;k++)ball(x+[-.45,.35,.5,-.2,.15][k],H+.2,z+[-.1,.3,-1,1.1,-.35][k],.08,.08,.08,COL[(i+k+1)%6]);
    person(i*2+1,x,z+1.95,-Math.PI/2,{lean:.5,hands:[[.72+aim,1.2,-.1],[1.18+aim*.2,1.2,.08]]});
    rod([x+.1,H+.42,z+2.25-aim],[x,H+.24,z+.86-aim],.028,cue);
    const W=person(i*2+2,x+1.5,z-1.5,Math.PI,{hands:[[.3,1.25+S_(t*.04+i)*.05,-.25],[.15,.98,.4]]});
    rod(W(.34,.05,-.27),W(.3,2.15,-.25),.026,cue);
    rod([x,6,z-.8],[x,3.35,z-.8],.015,[.3,.3,.34],false);rod([x,6,z+.8],[x,3.35,z+.8],.015,[.3,.3,.34],false);
    for(const b of[-.8,.8]){put(M.shade,mul(T(side*x,2.95,z+b),S(.48,.42,.48)),neon?pink:[.1,.42,.24]);ball(x,2.98,z+b,.2,.1,.2,[1,.96,.75])}}
  // entertainment centre toward the pin end: arcade cabinets, air hockey, a dance floor, darts
  const glowC=[[1,.25,.75],[.15,.9,1],[1,.8,.15],[.35,1,.4]],blink=k=>glowC[(k+(t>>4))%4];
  for(let i=0;i<7;i++){const z=-19-i*3.3,x=19.2,c=glowC[i%4];shade(x,z,.8,.9);
    for(const w of[-.45,0,.45]){rod([x,Y0,z+w],[x,1.35,z+w],.27,[.1,.08,.2]);rod([x+.1,1.35,z+w],[x+.2,2.45,z+w],.25,[.1,.08,.2])}
    rod([x-.3,1.22,z-.6],[x-.3,1.22,z+.6],.13,c);rod([x-.1,2.62,z-.6],[x-.1,2.62,z+.6],.17,blink(i));
    for(let k=0;k<3;k++)rod([x-.16,1.65+k*.22,z-.45],[x-.12,1.65+k*.22,z+.45],.09,blink(i+k));
    ball(x-.5,1.43,z-.2,.07,.12,.07,[.9,.1,.1]);for(const w of[.1,.3])ball(x-.5,1.37,z+w,.06,.05,.06,c);
    if(i%2===0)person(i+2,18.05,z,0,{hands:[[.55,1.3+S_(t*.3+i)*.05,-.2],[.55,1.3-S_(t*.27+i)*.05,.2]]})}
  for(let i=0;i<2;i++){const z=-20-i*7.5,x=13.2,H=.75,pz=Math.sin(t*.075+i*2)*1.15,px=Math.sin(t*.11+i)*.45;shade(x,z,1.1,1.8);
    for(const a of[-.6,.6])for(const b of[-1.2,1.2])rod([x+a,Y0,z+b],[x+a,H,z+b],.13,[.15,.3,.75]);
    box(side*x,H,z,1.4,.2,2.8,[.16,.2,.5]);box(side*x,H+.11,z,1.22,.03,2.62,[.85,.95,1]);
    for(const a of[-.68,.68])rod([x+a,H+.14,z-1.38],[x+a,H+.14,z+1.38],.09,glowC[i]);
    for(const b of[-1.38,1.38])rod([x-.68,H+.14,z+b],[x+.68,H+.14,z+b],.09,glowC[i]);
    ball(x+px,H+.16,z+pz,.11,.035,.11,[1,.3,.1]);
    for(const e of[-1,1]){const reach=[x+px*.7,H+.24,z+e*1.05];ball(...reach,.15,.09,.15,e<0?[.9,.1,.1]:[.1,.3,.9]);
      person(i*2+(e>0),x+px*.5,z+e*1.95,-e*Math.PI/2,{lean:.3,hands:[[.85,H+.3,px*.3*e],[.1,1,.38]]})}}
  for(let i=0;i<12;i++)for(let k=0;k<3;k++)ball(14.6+k*1.1,Y0+.02,-33-i*1.05,.5,.012,.48,glowC[(i+k*2+(t>>5))%4]);
  for(let i=0;i<4;i++){const z=-34.5-i*2.8,a=t*.16+i*1.7;
    person(i+1,15.3+(i%2)*1.4,z+S_(a*.5)*.4,Math.PI+S_(a*.3)*.8,{step:S_(a)*.22,hands:[[.25,1.5+S_(a)*.7,-.55],[.25,1.5-S_(a)*.7,.55]]})}
  rod([16,6.5,-38],[16,4.6,-38],.02,[.4,.4,.45],false);ball(16,4.3,-38,.45,.45,.45,[.85,.9,1]);
  for(let k=0;k<14;k++){const a=k*.45+t*.04;ball(16+Math.cos(a)*.43,4.3+S_(k*2.1)*.25,-38+S_(a)*.43,.07,.07,.07,blink(k))}
  for(let i=0;i<4;i++){const z=-31-i*4.6;[[.75,[.08,.08,.08]],[.55,[.95,.9,.8]],[.36,[.85,.1,.1]],[.18,[.1,.6,.2]],[.07,[1,.8,.1]]].forEach(([r,c],k)=>ball(25.6-k*.04,2.7,z,.06,r,r,c))}
  // people strolling across the hall, in both directions
  for(let i=0;i<4;i++){const dir=i%2?1:-1,z=((t*.022*dir+i*9.3)%34+34)%34-25,a=t*.13+i;
    person(i+3,16.2+(i%2)*1.1,z,dir*Math.PI/2,{step:S_(a)*.55})}
  // the bar: counter, shelves of bottles, a bartender and guests on stools
  rod([21.4,.95,-27],[21.4,.95,9],.16,brass);for(let z=-26;z<=8;z+=.55)rod([21.55,Y0,z],[21.55,.9,z],.2,z%1.1>-.5?wood:dark,false);
  for(const h of[1.5,2.25]){rod([25.3,h,-27],[25.3,h,9],.06,brass,false);
    for(let z=-24;z<=6;z+=.7){const c=COL[Math.abs(Math.round(z*3+h*5))%6];cyl(25.2,h+.25,z,.11,.36,c);cyl(25.2,h+.52,z,.04,.2,c)}}
  for(let i=0;i<4;i++){const z=4-i*7.5;person(i+5,23,z+S_(t*.012+i*2)*1.6,Math.PI,{hands:[[.45,1.25+S_(t*.09+i)*.08,-.2],[.45,1.2,.2]]})}
  for(let i=0;i<7;i++){const z=5.5-i*4.3,sip=Math.max(0,S_(t*.03+i*1.9));cyl(20.6,.35,z,.07,1.1,[.6,.6,.66]);cyl(20.6,.93,z,.36,.14,pink);
    if(i%2===0){person(i,20.55,z,0,{hands:[[.55,1.15+sip*.6,-.15],[.5,1.15,.3]]});cyl(21.1,1.2+sip*.6,z-.15,.07,.2,[1,.6,.15])}}
  // potted plants
  for(const[x,z]of[[15,-1.1],[15,-7.3],[15,-13.5],[15,-19.7],[19,-4],[19,-12.6],[19,4.4]]){
    shade(x,z,.75,.75);rod([x,Y0,z],[x,.45,z],.24,[.75,.36,.2]);cyl(x,.46,z,.34,.1,[.85,.48,.26]);
    for(let n=0;n<10;n++){const a=n*2.4,r=.25+(n%3)*.17,top=[x+Math.cos(a)*r,1+(n%4)*.27+S_(t*.02+n)*.03,z+S_(a)*r];
      rod([x,.45,z],top,.028,[.13,.38,.11],false);ball(...top,.17,.09,.27,n%2?[.1,.52,.18]:[.2,.7,.25])}}
}
const K3=1/40;let EXTRA=20;const wx=x=>(x-100)*K3,wz=y=>(y-350)*K3-EXTRA*Math.max(0,Math.min(1,(350-y)/322));let END=wz(-92);
const SPOTS=rack().slice(1),hex=c=>c.map(v=>v/255);
const body=(i,up=true)=>({x:SPOTS[i][0],y:SPOTS[i][1],vx:0,vy:0,t:0,w:0,dx:0,dy:-1,h:0,vh:0,p:0,r:i*2.4,rv:0,rs:0,ox:0,oz:0,yr:0,mark:null,hit:false,gone:!up,back:0,bv:0,drop:0,ht:0,crumbled:false,swept:false,mound:null});
// where a pin is drawn: no part of it may pass the side walls, and it may have slid back towards the pit
function pinPos(b){
  const a=Math.sin(b.t)*b.dx/(Math.hypot(b.dx,b.dy)||1),lim=2.44-.18;
  const x=Math.max(-lim-Math.min(-.4*a,.6*a),Math.min(lim-Math.max(-.4*a,.6*a),wx(b.x)+b.ox));
  return{x,z:Math.max(END-(classic()?.45:.6),wz(b.y)+b.oz-b.back),low:(Math.abs(x)>2.1?Math.min(.12,b.back*.4):0)+b.drop};
}
// faint outline marking the place of a pin that is still standing
const ring=(o,i)=>glow(DISC,mul(T(o+wx(SPOTS[i][0]),.006,wz(SPOTS[i][1])),S(.21,1,.21)),[1,.97,.85],7,.75);
function hitPin(b,vx,vy){const v=Math.hypot(vx,vy)||.3,R=()=>Math.random()-.5;b.hit=true;
  b.dx=vx/v+R()*.45;b.dy=Math.min(.1,vy/v+R()*.45);b.w=.014+Math.min(v,12)*.024+Math.random()*.012;b.rv=R()*(.1+v*.045);b.yr=(Math.random()<.5?-1:1)*(.07+Math.random()*.1);
  b.vh=v>1.2?Math.min(.085,(v-1.2)*.011*(.55+Math.random())):0}
function step(b,n){
  if(!b.hit||n<=0)return;
  b.ht+=n;
  const flat=1.5708;
  if(b.h>0||b.vh>0){ // in the air: tumbles freely under gravity
    b.t+=b.w*n;b.h+=b.vh*n;b.vh-=.0055*n;
    if(b.h<=0){b.h=0;b.w*=.55;b.rv*=.7;b.vh=b.vh<-.028?-b.vh*.34:0}
  }else if(b.t>flat+.35){ // came down mid-tumble: rolls on until it lies flat
    const to=Math.round((b.t-flat)/Math.PI)*Math.PI+flat;b.t+=(to-b.t)*Math.min(1,.16*n);b.w=0;
  }else{ // topples on its base: slow at first, then faster, with small dying bounces
    b.w+=(.0105*Math.sin(b.t)+.0012)*n;b.t+=b.w*n;
    if(b.t>flat){b.t=flat;b.w=b.w>.045?-b.w*.3:0}
  }
  const px=wx(b.x),pz=wz(b.y)-b.back;
  // a pin lying on its side rolls: it keeps the sideways speed, coasts, curves and rebounds off the walls
  if(b.px!==undefined&&b.h<=0&&Math.abs(Math.sin(b.t))>.9){
    const l=Math.hypot(b.dx,b.dy)||1,ux=-b.dy/l,uz=b.dx/l,mx=px-b.px,mz=pz-b.pz,move=mx*ux+mz*uz;
    let coast=0;
    if(Math.hypot(mx,mz)>.004*n)b.rs+=(Math.max(-.06,Math.min(.06,move/n))-b.rs)*Math.min(1,.25*n); // still being pushed
    else{b.rs*=Math.pow(.978,n);coast=b.rs*n;b.ox+=ux*coast;b.oz+=uz*coast;
      if(Math.abs(wx(b.x)+b.ox)>2.05&&(wx(b.x)+b.ox)*ux*b.rs>0)b.rs*=-.45;
      // thick belly, thin neck: it rolls in an arc
      const a=-coast*1.1,c=Math.cos(a),s=Math.sin(a),x=b.dx;b.dx=x*c-b.dy*s;b.dy=x*s+b.dy*c}
    b.r+=(move+coast)/.17}
  b.px=px;b.pz=pz;
  // spin about its own axis and pivot on the deck, both dying out
  const d=Math.pow(.962,n),c=Math.cos(b.yr*n),q=Math.sin(b.yr*n),dx=b.dx;
  b.r+=b.rv*n+b.yr*n*.6;b.rv*=d;b.dx=dx*c-b.dy*q;b.dy=Math.min(.2,dx*q+b.dy*c);b.yr*=Math.pow(.976,n);
  if(!b.mark&&Math.abs(Math.sin(b.t))>.99&&b.h<=0&&b.y>-92)b.mark={x:b.x,y:b.y,a:Math.atan2(b.dy,b.dx)+.5};
  if(b.y<(classic()?-92:-95)){b.p+=(classic()?.006:.004)*n;b.h-=b.p*n;if(classic())b.t+=.04*n}
  // a fallen pin that reaches the side channel slides back along the wall and drops into the pit
  else if(b.h<=0&&Math.abs(wx(b.x))>1.95&&Math.abs(Math.sin(b.t))>.8){
    b.bv=Math.min(.09,b.bv+.0025*n);b.back+=b.bv*n;
    if(wz(b.y)-b.back<END){b.drop+=b.bv*n;if(b.drop>1.6)b.gone=true}
  }
}
// keeps fallen pins from passing through each other (visual only, the score is the server's)
function separate(list){
  if(!classic())return;
  const seg=list.filter(b=>!b.gone&&b.h>-.3).map(b=>{const q=pinPos(b),l=Math.hypot(b.dx,b.dy)||1,s=Math.sin(b.t),c=Math.cos(b.t);
    return{b,p:[-2,-1,0,1,2].map(k=>[q.x+s*b.dx/l*k*.15,.4*Math.abs(c)+.13*Math.abs(s)+b.h+c*k*.15,q.z+s*b.dy/l*k*.15])}});
  for(let i=0;i<seg.length;i++)for(let j=i+1;j<seg.length;j++){
    const A=seg[i],B=seg[j];if(!A.b.hit&&!B.b.hit)continue;
    let d=.25,dx=0,dz=0;
    for(const u of A.p)for(const v of B.p){const m=Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]);if(m<d){d=m;dx=v[0]-u[0];dz=v[2]-u[2]}}
    if(d>=.25)continue;
    const l=Math.hypot(dx,dz)||1,push=(.25-d)*.5/(A.b.hit&&B.b.hit?2:1);
    if(A.b.hit){A.b.ox-=dx/l*push;A.b.oz-=dz/l*push}
    if(B.b.hit){B.b.ox+=dx/l*push;B.b.oz+=dz/l*push}
  }
}
// paint chips and wood flecks knocked off at the moment of contact
let chips=[];
function chip(b,vx,vy){const R=()=>Math.random()-.5,v=Math.min(10,Math.hypot(vx,vy)),x=wx(b.x),z=wz(b.y),num=low?4:11;
  if(beach()){BX.burst(x,.1,z,16,.07,.06,vx*.003,vy*.003);return}
  for(let k=0;k<num&&chips.length<140;k++){const pick=Math.random();
    chips.push({x:x+R()*.2,y:.2+Math.random()*.45,z:z+R()*.2,vx:R()*.07+vx*.004,vy:.018+Math.random()*(.035+v*.004),vz:R()*.07+vy*.004,
      a:Math.random()*6,va:R()*.7,life:50+Math.random()*60,w:.012+Math.random()*.03,
      c:pick<.6?[.95,.93,.87]:pick<.75?[.7,.05,.07]:[.72,.52,.28]})}}
function chipsDraw(n){
  for(const p of chips){p.life-=n;p.x+=p.vx*n;p.y+=p.vy*n;p.z+=p.vz*n;p.vy-=.0045*n;p.a+=p.va*n;
    if(p.y<.008&&Math.abs(p.x)<2.05&&p.z>END){p.y=.008;p.vy=p.vy<-.02?-p.vy*.35:0;const d=Math.pow(.86,n);p.vx*=d;p.vz*=d;p.va*=d}
    const s=p.w*Math.min(1,p.life/18);
    if(s>0&&p.y>-1)put(BOX,mul(T(p.x,p.y,p.z),mul(R(.6,.8,p.a),S(s,s*.28,s*.65))),p.c,0)}
  chips=chips.filter(p=>p.life>0&&p.y>-1);
}
window.replayRack=()=>{mine=SPOTS.map((_,i)=>body(i));chips=[]};
const RY=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]};
function pinM(o,b,lift){
  const l=Math.hypot(b.dx,b.dy)||1,c=Math.cos(b.t),sn=Math.abs(Math.sin(b.t)),cy=Math.max(...PINP.map(([r,y])=>r*sn-(y-.4)*c));
  const q=pinPos(b);
  return mul(T(o+q.x,cy+b.h+lift-q.low,q.z),mul(R(b.dy/l,-b.dx/l,b.t),mul(RY(b.r),T(0,-.4,0))));
}
function decal(x,z,a,w,d,al){
  gl.enable(3042);gl.blendFuncSeparate(770,771,0,1);gl.depthMask(false);gl.uniform1f(uAl,al);
  put(DISC,mul(T(x,.004,z),mul(RY(-a),S(w,1,d))),[0,0,0],6);
  gl.uniform1f(uAl,1);gl.depthMask(true);gl.disable(3042);
}
// ---- your lane's rack: state, 10-bit standing mask (bit 0 = headpin) and hooks ----
const CONE=lathe([[1,0],[.16,1]],20);
const rackApi=window.LaneRack={state:'IDLE_READY',mask:1023,onRackStart:null,onPinMaskChange:null,onRackReady:null};
function rackSet(state,mask){
  const was=rackApi.state,old=rackApi.mask;rackApi.state=state;rackApi.mask=mask;
  if(mask!==old)rackApi.onPinMaskChange?.(mask,old);
  if(state===was)return;
  if(state==='RACKING')rackApi.onRackStart?.(mask);
  if(state==='IDLE_READY')rackApi.onRackReady?.(mask);
}
function glow(me,M,c,m,al){
  gl.enable(3042);gl.blendFuncSeparate(770,771,0,1);gl.depthMask(false);gl.uniform1f(uAl,al);put(me,M,c,m);
  gl.uniform1f(uAl,1);gl.depthMask(true);gl.disable(3042);
}
function rackHud(){
  const {state,mask}=rackApi,on=i=>mask>>i&1;let n=0;for(let i=0;i<10;i++)n+=on(i);
  g.save();g.textAlign='center';g.textBaseline='middle';
  g.save();g.translate(133,71);g.scale(57/484,22/180);g.translate(-14,-46);
  g.strokeStyle='#2fe6ff';g.lineWidth=9;g.strokeRect(14,46,484,180);
  // bright colours with a dark outline, so the count and pins read clearly over the sign
  g.textBaseline='alphabetic';g.lineJoin='round';g.strokeStyle='#05020f';
  const word=(t,font,col,y,w)=>{g.font=font;g.lineWidth=12;g.strokeText(t,150,y);g.fillStyle=col;g.fillText(t,150,y)};
  word(n===10||!n||state==='ROLLING'?'PINS':'SPARE','900 48px sans-serif','#ffffff',116);
  word(n===10||!n?n+'/10':n+' LEFT','900 72px sans-serif','#39ff5e',190);
  for(let r=0,k=0;r<4;r++)for(let j=0;j<=r;j++,k++){g.beginPath();g.arc(372+(j-r/2)*46,188-r*37,16,0,7);
    g.strokeStyle='#05020f';g.lineWidth=11;g.stroke();
    if(on(k)){g.fillStyle='#ff2b2b';g.fill()}else{g.fillStyle='#05020f';g.fill();g.strokeStyle='#ffffff99';g.lineWidth=3;g.stroke()}}
  g.restore();
  if(state==='RACKING'&&!classic()){g.fillStyle='#100c28ee';g.fillRect(48,88,104,13);g.fillStyle='#2cf';g.fillRect(48,88,104,1);g.fillStyle='#f5a';g.fillRect(48,100,104,1);
    g.fillStyle='#fff';g.font='bold 6px sans-serif';g.fillText('SETTING PINS / RACKING',100,94.8,100)}
  g.restore();
}
const AD_RIGHT=Object.assign(new Image(),{src:'data:image/webp;base64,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'});
// banners fixed to each lane's masking panel, so the camera moves past them like any other object
const ADS={};
function adTex(key,paint){
  let t=ADS[key.slice(0,4)];
  if(t&&t.key===key){gl.bindTexture(3553,t.tex);return}
  if(!t){t=ADS[key.slice(0,4)]={tex:gl.createTexture()};}
  t.key=key;const c=document.createElement('canvas');c.width=512;c.height=256;const q=c.getContext('2d');
  const bg=q.createLinearGradient(0,0,0,256);bg.addColorStop(0,'#2a1748');bg.addColorStop(1,'#55204f');q.fillStyle=bg;q.fillRect(0,0,512,256);paint(q);
  gl.bindTexture(3553,t.tex);gl.texImage2D(3553,0,6408,6408,5121,c);gl.texParameteri(3553,10241,9729);gl.texParameteri(3553,10242,33071);gl.texParameteri(3553,10243,33071);
}
function banners(){
  if(!(AD_MID.complete&&AD_SIDE.complete&&AD_RIGHT.complete&&AD_MID.naturalWidth&&AD_SIDE.naturalWidth))return;
  for(let i=-2;i<3;i++){
    if(!i)adTex('mid_',q=>q.drawImage(AD_MID,0,20,512,226));
    else if(i===1)adTex('right',q=>q.drawImage(AD_RIGHT,8,32,496,188)); // trophy sign
    else adTex('side',q=>q.drawImage(AD_SIDE,0,55,512,162));
    put(BOX,mul(T(i*6.2,MASK_Y+1.45,MASK_Z+.08),S(5.9,2.9,.02)),[1,1,1],31);
  }
  gl.bindTexture(3553,laneTex);
}
// hanging lane-number boards: from the bowler they hide the pinsetter's claws, and pass overhead on the way in
const SIGNS={};
function signs(){
  const n=window.laneNo?.()||2;
  for(let i=-2;i<3;i++){
    const no=n+i;let t=SIGNS[no];
    if(t)gl.bindTexture(3553,t);else{t=SIGNS[no]=gl.createTexture();const c=document.createElement('canvas');c.width=768;c.height=224;const q=c.getContext('2d');
      const grad=(stops)=>{const g=q.createLinearGradient(0,0,0,224);stops.forEach((v,k)=>g.addColorStop(k/(stops.length-1),v));return g},
        panel=(m,r,fill)=>{q.fillStyle=fill;q.beginPath();q.roundRect?q.roundRect(m,m,768-2*m,224-2*m,r):q.rect(m,m,768-2*m,224-2*m);q.fill()};
      q.fillStyle='#14081f';q.fillRect(0,0,768,224);
      panel(4,34,grad(['#fff3b0','#d99a1e','#8a5a08','#f7cf5a']));panel(20,24,'#3a0d24');
      panel(46,14,grad(['#ffe08a','#a86f10']));panel(52,10,grad(['#3b1a6e','#160a33','#2a0f52']));
      for(let x=36;x<=732;x+=58)for(const y of[33,191]){q.fillStyle='#ffb84055';q.beginPath();q.arc(x,y,13,0,7);q.fill();q.fillStyle='#fff8dc';q.beginPath();q.arc(x,y,7,0,7);q.fill()}
      for(const x of[33,735])for(const y of[84,140]){q.fillStyle='#fff8dc';q.beginPath();q.arc(x,y,7,0,7);q.fill()}
      q.textAlign='center';q.textBaseline='middle';q.font='900 116px Bungee,system-ui';q.lineWidth=12;q.strokeStyle='#0b0420';q.strokeText('LANE '+no,384,116,500);
      q.fillStyle=grad(['#fff','#fff','#ffe9a0','#ffb82e','#fff']);q.fillText('LANE '+no,384,116,500);
      q.fillStyle='#ffd966';q.font='44px system-ui';for(const x of[96,672])q.fillText('\u2605',x,114);
      gl.bindTexture(3553,t);gl.texImage2D(3553,0,6408,6408,5121,c);gl.texParameteri(3553,10241,9729);gl.texParameteri(3553,10242,33071);gl.texParameteri(3553,10243,33071)}
    const x=i*5.33,z=3-(3-MASK_Z+.4)*.86;
    put(BOX,mul(T(x,2.61,z),S(3.25,.95,.04)),[1,1,1],31);
    for(const d of[-1.2,1.2])box(x+d,4.1,z,.035,2.2,.035,[.75,.6,.25],9);
  }
  gl.bindTexture(3553,laneTex);
}
function bannerLamps(){
  for(const o of[-6.2,6.2])for(const d of[-1.7,1.7]){
    box(o+d,MASK_Y+2.9,MASK_Z+.25,.22,.12,.3,[.08,.08,.1],0);box(o+d,MASK_Y+2.83,MASK_Z+.3,.14,.03,.14,[1,.9,.7],8);
    for(const[w,h,al]of[[.45,.7,.9],[.85,1.1,.6]])glow(DISC,mul(T(o+d,MASK_Y+2.75-h,MASK_Z+.11),mul(R(1,0,Math.PI/2),S(w,1,h))),[1,.9,.66],8,al);
  }
}
function drawPin(o,b,lift=0){
  b.up=lift;
  if(beach()&&b.crumbled){if(b.mound&&!b.swept)BX.heap(o,b.mound);return}
  if(b.gone||b.h<-1.6)return;
  // on the beach a knocked pin falls for a moment and then breaks into sand
  if(beach()&&b.hit&&b.ht>24&&lift===0){const q=pinPos(b);b.crumbled=true;b.mound={x:q.x,z:Math.max(END+.25,q.z)};BX.burst(o+q.x,.02,q.z,34,.055,.075);return}
  if(b.mark&&!beach())decal(o+wx(b.mark.x),wz(b.mark.y),b.mark.a,.3,.028,.45);
  const up=Math.max(0,b.h+lift),fade=classic()&&!b.hit?ramp(-up,-3.2,-2.5):Math.max(0,1-up*1.6);
  if(fade&&b.y>-92&&!b.back){const flat=Math.abs(Math.sin(b.t)),a=Math.atan2(b.dy,b.dx),q=pinPos(b),x=o+q.x,z=q.z;
    decal(x,z,a,.27+flat*.3,.27-flat*.05,.48*fade); // soft shadow
    if(flat<.3){decal(x-.03,z-.17,1.45,.34,.16,.34*fade);decal(x,z,0,.135,.135,.72*fade);}} // cast by the spotlight, plus contact
  put(PINM,pinM(o,b,lift),[1,1,1],beach()?21:b.hit?5:2);
}
// ---- pinsetter: always in view under the masking panel; it only moves while it works ----
const seq=(k,a,b)=>ramp(k,a,b),ease=(k,a,b)=>{const t=ramp(k,a,b);return t*t*(3-2*t)};
let MASK_Z=wz(-14)+1.5;const MASK_Y=2.9; // the panel's front face and lower edge
const LIFT=1.45,HOIST=2.3,NECK=.66;
const STEEL=[.6,.63,.68],DARK=[.05,.05,.065],ROPE=[.78,.8,.84],YELLOW=[.95,.68,.08];
// a straight round bar, cable or link between two points
function bar(a,b,r,c,m=9){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(l<1e-4)return;
  const x=dx/l,y=dy/l,z=dz/l,h=Math.hypot(x,z),tilt=h>1e-4?R(z/h,-x/h,Math.acos(Math.max(-1,Math.min(1,y)))):S(1,1,1);
  put(CYL,mul(T((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),mul(tilt,S(r,l,r))),c,m);
}
// grooved pulley facing the player; its spokes show it turning
function pulley(x,y,z,r,a){
  const face=(rad,d,c,m)=>put(CYL,mul(T(x,y,z),mul(R(1,0,Math.PI/2),S(rad,d,rad))),c,m);
  face(r,.05,DARK,3);face(r*.78,.065,STEEL,9);
  for(const k of[0,1,2])put(BOX,mul(T(x,y,z+.036),mul(R(0,1,a+k*1.047),S(r*1.45,.014,.006))),DARK,3);
  face(r*.2,.085,YELLOW,3);
}
// rope from the carriage down to a claw; grip 0 = fingers open, 1 = closed round the neck of the pin
function claw(x,z,h,top,grip){
  const hub=h+.41,open=1-grip;
  bar([x,top,z],[x,hub,z],.016,ROPE,3);
  box(x,hub,z,.17,.065,.1,STEEL,9);box(x,hub+.045,z,.065,.04,.065,YELLOW,3);
  for(const e of[-1,1]){
    const p=(r,y)=>[x+e*r,y,z],a=p(.055,hub),b=p(.135+.06*open,h+.27),c=p(.13+.065*open,h+.04),d=p(.062+.11*open,h-.01);
    bar(a,b,.022,STEEL);bar(b,c,.022,STEEL);bar(c,d,.027,YELLOW,3);
  }
}
// k runs 0..200 while pins are being set and is 0 at rest
// Cycle: guard down, lift standing pins, sweep deadwood, set pins back, everything parks again.
function machine(o,k,keep,pins){
  const run=k>0&&pins.length>0;if(!run)k=0;
  const full=!keep||!keep.length;
  const guard=ease(k,0,18)-ease(k,176,198),rake=ease(k,72,98)-ease(k,102,118);
  // l = how high the claws' load hangs above the deck; at rest they wait right at the top
  let l=LIFT;
  if(run){
    if(full)l=k<100?LIFT+HOIST*ease(k,16,64) // the empty claws go up out of sight to be loaded
      :k<166?(LIFT+HOIST)*(1-ease(k,108,158)) // and bring the whole rack down from there
      :LIFT*ease(k,166,192);
    else l=LIFT*(1-(k<100?ease(k,16,42)-ease(k,46,74):ease(k,116,144)-ease(k,154,180)));
  }
  const cy=l>LIFT?2.65+l-LIFT:2.65-.55*(1-l/LIFT),BEAM=MASK_Y-.07,front=MASK_Z+.16,back=wz(-84);
  const spool=Math.min(l,LIFT+.5);
  const release=full?160:146; // when the claws let go of the pins
  const sy=2.7-2.42*guard,sz=wz(62)+(wz(-110)-wz(62))*rake; // sweep bar
  // ---- fixed frame: two posts, the top beam and a rail down each side ----
  for(const e of[-1,1]){
    const x=o+e*2.42;
    box(x,MASK_Y/2,front,.13,MASK_Y,.13,DARK,0);box(x,MASK_Y/2,front+.07,.05,MASK_Y,.012,STEEL,9);
    for(let j=0;j<4;j++)box(x,.12+j*.11,front+.08,.135,.05,.012,j%2?DARK:YELLOW,3);
    box(x,.03,front,.26,.06,.22,STEEL,9);
    box(o+e*2.14,BEAM,(front+back)/2,.07,.07,front-back,STEEL,9);
    box(o+e*2.28,BEAM,front,.3,.09,.09,DARK,0);
  }
  box(o,BEAM,front-.1,4.9,.09,.1,DARK,0);box(o,BEAM+.052,front-.1,4.9,.016,.11,STEEL,9);
  // winch: motor, shaft and pulleys that turn as rope pays out
  const spin=((LIFT-spool)*.6+run*guard*.3)/.12;
  box(o,BEAM-.015,front,.46,.17,.12,[.16,.17,.2],0);
  box(o+.15,BEAM,front+.066,.055,.055,.012,run?(k%16<8?[1,.62,.05]:[.45,.25,.02]):[.1,.85,.35],3);
  bar([o-1.55,BEAM,front-.02],[o+1.55,BEAM,front-.02],.028,STEEL);
  for(const x of[-1.5,-.55,.55,1.5])pulley(o+x,BEAM,front+.03,.115,x<0?spin:-spin);
  // ---- carriage: hangs on four ropes and carries one claw over every spot ----
  const rows=[0,1,2,3].map(r=>wz(SPOTS[r*(r+1)/2][1])),z0=rows[0],z3=rows[3];
  for(const e of[-1,1]){
    bar([o+e*1.5,BEAM,front-.02],[o+e*1.5,cy,z0],.014,ROPE,3);
    bar([o+e*.55,BEAM,front-.02],[o+e*.55,cy,z3],.012,ROPE,3);
    box(o+e*1.5,cy,(z0+z3)/2,.09,.075,z0-z3+.16,STEEL,9);
    for(const z of[z0,z3])box(o+e*1.5,cy+.055,z,.13,.07,.11,YELLOW,3);
  }
  rows.forEach(z=>box(o,cy,z,3.0,.05,.055,[.2,.22,.27],0));
  SPOTS.forEach((sp,i)=>{
    const stays=!full&&keep.includes(i),set=full||stays,x=o+wx(sp[0]),z=wz(sp[1]);
    let grip=0;
    if(run){
      const b=pins[i];
      if(k<100){
        if(stays){
          const e=seq(k,26,42),h=body(i);b.x+=(h.x-b.x)*e;b.y+=(h.y-b.y)*e;b.t*=1-e;b.h*=1-e;if(k>=42)Object.assign(b,h);
          grip=ease(k,41,47);drawPin(o,b,k>=46?l:0);
        }else{
          if(k<72)b.sw=null;
          else if(!b.gone&&(b.sw||wz(b.y)>sz-.2&&rake>0&&k<=100)){ // a pin moves only once the bar touches it
            const s=b.sw||(b.sw={k,t:b.t,r:b.r,x:b.x,h:b.h,d:(b.x<100?-1:1)*(.3+Math.random()*.7),spin:(Math.random()-.5)*.5}),n=k-s.k;
            b.hit=true;b.y=Math.min(b.y,(sz+EXTRA)/K3+350-8);
            const flat=Math.round((s.t-1.571)/Math.PI)*Math.PI+1.571;
            b.x=Math.max(8,Math.min(192,s.x+s.d*Math.min(n,18)));b.t=s.t+(flat-s.t)*Math.min(1,n/6);b.r=s.r+s.spin*Math.min(n,20);
            b.h=s.h+Math.max(0,.045*n-.004*n*n); // hops off the bar
            if(b.y<-92)b.h=-(k-s.k)*.08; // over the edge into the pit
          }
          drawPin(o,b);
        }
      }else{
        Object.assign(b,body(i,set));
        if(set)grip=1-ease(k,release,release+7);
        drawPin(o,b,k<release?l:0);
      }
    }
    claw(x,z,NECK+l,cy,grip);
  });
  // ---- sweep: a padded bar on two ropes, run along the side rails by its trolleys ----
  box(o,sy,sz,3.96,.19,.09,DARK,0);box(o,sy-.11,sz,3.9,.045,.12,[.02,.02,.025],0);
  box(o,sy+.015,sz+.05,3.8,.05,.012,YELLOW,3);
  bar([o-2.06,sy+.11,sz],[o+2.06,sy+.11,sz],.045,STEEL);
  for(const e of[-1,1]){
    const x=o+e*2.04;
    box(x,sy,sz,.11,.3,.17,STEEL,9);
    const rz=Math.max(back,Math.min(front,sz));
    box(o+e*2.14,BEAM,rz,.16,.14,.24,YELLOW,3);pulley(x,BEAM-.11,rz,.07,(e*(sz+sy))/.07);
    bar([x,BEAM-.11,rz],[x,sy+.12,sz],.016,ROPE,3);
    bar([o+e*2.3,BEAM-.05,front],[x+e*.06,sy,sz],.026,STEEL); // stay arm from the post
  }
}
// ---- the back of the lane: pit, velvet curtain, side kickbacks and the masking panel ----
const CURTAIN=(()=>{const a=[],N=150,W=6.22,z=x=>Math.sin(x*13)*.085+Math.sin(x*29+1.7)*.018+Math.sin(x*4.7)*.05,
  v=(x,y)=>{const dz=(z(x+.002)-z(x-.002))/.004,h=Math.hypot(dz,1);a.push(x,y,z(x),-dz/h,0,1/h)};
  for(let i=0;i<N;i++){const x=-W/2+i*W/N,x2=x+W/N;v(x,-.6);v(x2,-.6);v(x2,3.15);v(x,-.6);v(x2,3.15);v(x,3.15)}return mesh(a)})();
const GUTTER=(()=>{const a=[],N=14,v=(j,z)=>{const t=j/N*Math.PI,c=Math.cos(t),s=Math.sin(t),nx=c/.3,ny=s/.21,h=Math.hypot(nx,ny);a.push(-.3*c,-.21*s,z,nx/h,ny/h,0)};
  for(let j=0;j<N;j++){v(j,-.5);v(j+1,-.5);v(j+1,.5);v(j,-.5);v(j+1,.5);v(j,.5)}return mesh(a)})();
let curT=-1,curX=0; // time since a hard ball flew off the back, and where
function backWall(o,i){
  const velvet=themeId==='classic'?[.56,.07,.11]:TH.wall.map(v=>Math.min(1,v*1.25));
  box(o,-1.25,END-.9,6,.1,1.9,[.012,.01,.012],3); // pit floor
  gl.uniform1f(uSway,(impact&&!low?.07*Math.exp(-impact.t/26)*Math.sin(impact.t*.22):0)+(!i&&curT>=9?.24*Math.exp(-(curT-9)/32)*Math.sin((curT-9)*.3):0));
  if(!i&&curT>=9){const t=curT-14;gl.uniform2f(uPoke,curX,t<0?.13*(curT-9):Math.max(-.12,.65*Math.exp(-t/24)*Math.cos(t*.22)))}
  put(CURTAIN,T(o,0,END-1.25),velvet,-1);gl.uniform1f(uSway,0);gl.uniform2f(uPoke,0,0);
  for(const d of[-2.6,2.6]){ // kickback plates give the pit its depth
    box(o+d,.42,(END-1.25+MASK_Z)/2,.012,1.55,MASK_Z-END+1.25,[.17,.115,.085],0);
    box(o+d,.3,(END-1.25+MASK_Z)/2,.016,.05,MASK_Z-END+1.25,[.34,.36,.39],9);
    box(o+d,1.21,(END-1.25+MASK_Z)/2,.018,.035,MASK_Z-END+1.25,[.45,.47,.5],9);
    box(o+d,.42,MASK_Z+.02,.018,1.58,.05,[.45,.47,.5],9);
  }
  box(o,MASK_Y+.75,MASK_Z,6.2,1.5,.1,TH.wall.map(v=>v*.75+.018),-3);
  box(o,MASK_Y+.75,MASK_Z+.07,2.3,1.2,.03,TH.wall.map(v=>v*.95+.035),-3); // raised centre plate
  for(const d of[-1.72,1.72])box(o+d,MASK_Y+.75,MASK_Z+.055,.014,1.5,.01,[.02,.018,.025],3); // panel joints
  box(o,MASK_Y+.015,MASK_Z+.06,6.2,.045,.03,[.55,.57,.6],9);
  box(o,MASK_Y-.015,MASK_Z-.01,5.7,.02,.07,TH.trim?TH.trim[(i+2)%2]:[1,.86,.62],3); // hidden downlight
}
const shuffled=()=>[0,1,2,3,4,5].map(c=>[Math.random(),c]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]),myRack=shuffled();
// lane surface: painted once, then reused every frame
let LEN=4-END;const uAl=U('al');gl.uniform1f(uAl,1);
function laneTexture(){
  const W=512,H=2048,HD=low||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096?1:2,c=document.createElement('canvas');c.width=W*HD;c.height=H*HD;const q=c.getContext('2d');q.scale(HD,HD);
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const X=x=>(x/4.1+.5)*W,Z=z=>(z-END)/LEN*H,bw=W/39,deck=Z(wz(62));
  q.lineCap='round';
  // one board at a time: tone, flowing grain, figure and end joints
  const board=(i,y0,y1,maple)=>{const x=i*bw,tone=rnd();
    q.save();q.beginPath();q.rect(x,y0,bw+.5,y1-y0);q.clip();
    q.fillStyle=maple?`hsl(${32+tone*5},${50+rnd()*10}%,${57+tone*11}%)`:`hsl(${27+tone*6},${52+rnd()*10}%,${47+tone*10}%)`;q.fillRect(x,y0,bw+1,y1-y0);
    const sh=q.createLinearGradient(x,0,x+bw,0);sh.addColorStop(0,'#3a1c060f');sh.addColorStop(.5,'#fff0c814');sh.addColorStop(1,'#3a1c0612');q.fillStyle=sh;q.fillRect(x,y0,bw,y1-y0);
    const ph=rnd()*9,fq=.004+rnd()*.008,amp=.4+rnd()*(maple?1.2:2.4),lines=maple?11:17;
    for(let k=0;k<lines;k++){const gx=x+(k+rnd())*bw/lines,light=rnd()<.28;
      q.strokeStyle=light?`rgba(255,228,178,${.08+rnd()*.14})`:`rgba(${maple?'132,76,30':'104,50,14'},${.07+rnd()*(maple?.17:.27)})`;q.lineWidth=.25+rnd()*(maple?.7:1.1);
      q.beginPath();for(let y=y0;y<=y1+14;y+=14){const px=gx+Math.sin(y*fq+ph)*amp+Math.sin(y*fq*3.7+k)*.35;y===y0?q.moveTo(px,y):q.lineTo(px,y)}q.stroke()}
    if(!maple&&rnd()<.55){const cy=y0+rnd()*(y1-y0),cx=x+bw*(.3+rnd()*.4); // flame figure in the pine
      for(let k=1;k<7;k++){q.strokeStyle=`rgba(112,54,16,${.26-k*.028})`;q.lineWidth=.8;q.beginPath();q.moveTo(cx-k*1.1,cy+k*34);q.quadraticCurveTo(cx,cy-k*30,cx+k*1.1,cy+k*34);q.stroke()}}
    q.restore()};
  for(let i=0;i<39;i++){
    let y=0;while(y<deck){const y1=Math.min(deck,y+420+rnd()*640),maple=y1>Z(-6)||i<9||i>29;board(i,y,y1,maple);q.fillStyle='#3e1f0866';q.fillRect(i*bw,y1-.8,bw,.9);y=y1}
    board(i,deck,H,true);
    q.fillStyle='#45210750';q.fillRect(i*bw,0,.65,H);q.fillStyle='#fff0c826';q.fillRect(i*bw+.65,0,.5,H)}
  q.fillStyle='#3b1b0c70';q.fillRect(0,deck,W,1.2);
  // scuffs on the pin deck
  for(let k=0;k<220;k++){const x=X((rnd()-.5)*3.6),y=Z(wz(28)+.5-rnd()*3);q.strokeStyle=`rgba(45,28,20,${.05+rnd()*.16})`;q.lineWidth=.5+rnd()*1.6;q.beginPath();q.moveTo(x,y);q.lineTo(x+(rnd()-.5)*14,y-rnd()*26);q.stroke()}
  const inlay=(draw)=>{q.save();q.translate(0,1.5);q.fillStyle='#ffe8b866';draw();q.restore();q.fillStyle='#3b1b0ce0';draw()};
  for(let j=-3;j<4;j++){const x=X(j*.5),z=-4.6+Math.abs(j)*.25;inlay(()=>{q.beginPath();q.moveTo(x,Z(z-.34));q.lineTo(x+7,Z(z+.14));q.lineTo(x-7,Z(z+.14));q.fill()})}
  const dot=(x,z,r)=>inlay(()=>{q.beginPath();q.ellipse(X(x),Z(z),r,r*1.5,0,0,7);q.fill()});
  for(let j=-2;j<3;j++){dot(j*.6,.45,5);dot(j*.6,-2,3.5)}
  inlay(()=>q.fillRect(0,Z(-.55),W,7));
  // wear through the lacquer: fine pores, and the ball track polished down the middle boards
  for(let k=0;k<7000;k++){q.fillStyle=rnd()<.45?'#fff4d814':'#3a1c0616';q.fillRect(rnd()*W,rnd()*H,.5,.6+rnd()*3.5)}
  for(const x of[-.55,.55]){const gr=q.createLinearGradient(X(x-.35),0,X(x+.35),0);gr.addColorStop(0,'#3a1c0600');gr.addColorStop(.5,'#3a1c0614');gr.addColorStop(1,'#3a1c0600');q.fillStyle=gr;q.fillRect(X(x-.35),0,X(x+.35)-X(x-.35),Z(-3))}
  return c;
}
const laneTex=gl.createTexture();{gl.bindTexture(3553,laneTex);gl.texImage2D(3553,0,6408,6408,5121,laneTexture());gl.generateMipmap(3553);
  gl.texParameteri(3553,10241,9987);gl.texParameteri(3553,10242,33071);gl.texParameteri(3553,10243,33071);
  const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(3553,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
// lane themes: wood tint, fog, sky, back wall, neon trim and falling particles
const THEMES={
  classic:{fog:[.1,.08,.17],sky:[.13,.09,.25],wall:[.23,.17,.4],trim:null},
  winter:{tint:['#cfe8ff',.38],fog:[.05,.09,.18],sky:[.06,.11,.22],wall:[.07,.13,.27],trim:[[1,.2,.25],[.2,.9,.45]],flake:'#ffffff'},
  space:{tint:['#0c0838',.78],fog:[.008,.005,.03],sky:[.008,.005,.03],wall:[.015,.01,.05],trim:[[.6,.3,1],[.2,.9,1]],flake:'#cfd8ff'},
  city:{tint:['#35085a',.68],fog:[.09,.02,.1],sky:[.13,.03,.14],wall:[.16,.04,.17],trim:[[1,.2,.7],[.15,1,.95]]}};
THEMES.beach={fog:[.66,.84,.89],sky:[.45,.73,.90],wall:[.45,.3,.14],trim:null};
let themeId='classic',TH=THEMES.classic;
// the classic lane is longer than the others
function relayout(v){const c=v==='classic';EXTRA=c?38:20;END=wz(-92);MASK_Z=wz(-14)+1.5;LEN=4-END;
  gl.uniform1f(U('END_Z'),END);gl.uniform1f(U('LEN_Z'),LEN);gl.uniform1f(U('cl'),c?1:0)}
const classic=()=>themeId==='classic';
function applyTheme(){
  const v=$('theme').value;if(v===themeId||!THEMES[v])return;themeId=v;TH=THEMES[v];relayout(v);
  $('game').classList.toggle('beach',v==='beach');handCache={};BX.clear();chips=[];
  const c=laneTexture(),q=c.getContext('2d'),W=512,H=2048;
  let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const X=x=>(x/4.1+.5)*W,Z=z=>(z-END)/LEN*H;
  // each theme paints its own surface over the wood
  const base=(cols,al)=>{const gr=q.createLinearGradient(0,0,W,0);cols.forEach((k,i)=>gr.addColorStop(i/(cols.length-1),k));q.globalAlpha=al;q.fillStyle=gr;q.fillRect(0,0,W,H);q.globalAlpha=1};
  const blob=(x,y,r,col)=>{const gr=q.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,col.slice(0,7)+'00');q.fillStyle=gr;q.fillRect(x-r,y-r,r*2,r*2)};
  const star=(x,y,r,col,arms)=>{q.strokeStyle=col;q.lineWidth=Math.max(1,r/6);q.beginPath();for(let i=0;i<arms;i++){const t=i*Math.PI/arms,dx=Math.cos(t)*r,dy=Math.sin(t)*r;q.moveTo(x-dx,y-dy);q.lineTo(x+dx,y+dy)}q.stroke()};
  const neon=(pts,col,w)=>{q.save();q.strokeStyle=col;q.shadowColor=col;q.shadowBlur=18;q.lineWidth=w;q.beginPath();pts.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.stroke();q.restore()};
  // aim marks are drawn again so they stay visible on the new surface
  const marks=col=>{for(let j=-3;j<4;j++){const x=X(j*.5),z=-4.6+Math.abs(j)*.25;neon([[x,Z(z-.34)],[x+8,Z(z+.14)],[x-8,Z(z+.14)],[x,Z(z-.34)]],col,3)}neon([[0,Z(-.55)],[W,Z(-.55)]],col,5)};
  if(v==='winter'){
    base(['#1d5f9e','#8fd3f4','#d8f4ff','#8fd3f4','#1d5f9e'],.93);
    for(let i=0;i<70;i++){let x=rnd()*W,y=rnd()*H;const pts=[[x,y]];for(let k=0;k<4;k++)pts.push([x+=rnd()*60-30,y+=rnd()*90]);q.strokeStyle='#ffffff66';q.lineWidth=1;q.beginPath();pts.forEach(([a,b])=>q.lineTo(a,b));q.stroke()}
    for(let i=0;i<46;i++)star(rnd()*W,rnd()*H,7+rnd()*16,'#ffffffdd',3);
    marks('#c8102e');
  }
  if(v==='space'){
    base(['#02010a','#0b0830','#02010a'],1);
    for(let i=0;i<34;i++)blob(rnd()*W,rnd()*H,60+rnd()*170,['#7b2ff766','#1e90ff55','#ff2d9555'][i%3]);
    for(let i=0;i<1500;i++){q.fillStyle=rnd()<.8?'#ffffff':'#8fe8ff';q.fillRect(rnd()*W,rnd()*H,1+rnd()*2,2+rnd()*4)}
    for(let i=0;i<30;i++)star(rnd()*W,rnd()*H,6+rnd()*10,'#ffffff',2);
    marks('#5ce1ff');
  }
  if(v==='city'){
    base(['#14041f','#2a0a45','#14041f'],1);
    for(let i=0;i<=8;i++)neon([[i*W/8,0],[i*W/8,H]],'#b41cff88',2);
    for(let y=0;y<H;y+=96)neon([[0,y],[W,y]],'#b41cff88',2);
    for(const x of[14,W-14])neon([[x,0],[x,H]],'#00f0ff',8);
    marks('#ff2fb0');
  }
  if(v==='beach'){
    base(['#c99a57','#edca88','#f4d799','#edca88','#c99a57'],1);
    for(let i=0;i<150;i++)blob(rnd()*W,rnd()*H,20+rnd()*60,i%2?'#fff0c440':'#a7773a30');
    // rake lines near the edges and the wet-looking track of older throws
    for(const x0 of[.055,.1,.9,.945,.33,.67]){const soft=x0>.2&&x0<.8;for(const[dx,col]of[[0,soft?'#9a6a3030':'#9a6a3070'],[5,soft?'#fff3cc40':'#fff3cc90']]){
      q.strokeStyle=col;q.lineWidth=soft?9:4;q.beginPath();for(let y=0;y<=H;y+=24){const x=x0*W+dx+Math.sin(y*.011+x0*30)*7;y?q.lineTo(x,y):q.moveTo(x,y)}q.stroke()}}
    for(let i=0;i<7000;i++){q.fillStyle=rnd()<.5?'#fff6da66':'#8a5c2a44';q.fillRect(rnd()*W,rnd()*H,1+rnd(),1+rnd()*1.5)}
    marks('#7a4a1cbb');
  }
  gl.bindTexture(3553,laneTex);gl.texImage2D(3553,0,6408,6408,5121,c);gl.generateMipmap(3553);
}
function decor(o,i){ // scenery on the masking panel above each lane
  const z=MASK_Z+.14;
  if(themeId==='winter')for(const d of[-1.9,1.9]){
    for(let k=0;k<3;k++)put(CONE,mul(T(o+d,2.99+k*.36,z),S(.55-k*.13,.55,.2)),[.05,.45,.22],3);
    glow(DISC,mul(T(o+d,4.16,z+.1),mul(R(1,0,Math.PI/2),S(.17,1,.17))),[1,.85,.2],7,.9);
    for(let k=0;k<5;k++)box(o+d+Math.sin(k*2.4)*(.38-k*.06),3.04+k*.2,z+.22,.07,.07,.02,hue(k*1.7+Math.floor(clock/20)),3)}
  if(themeId==='space'){
    for(let k=0;k<14;k++)box(o-2.4+(k*1.37%4.8),2.99+(k*.83%1.2),z-.1,.045,.045,.02,[.8,.85,1],3);
    const x=o+(i%2?1.7:-1.7),p=i%2?[1,.55,.25]:[.3,.7,1];
    for(const[r,a]of[[.42,1],[.6,.35]])glow(DISC,mul(T(x,3.56,z+(1-a)*.1),mul(R(1,0,Math.PI/2),S(r,1,a<1?r*.22:r))),p,7,a)}
  if(themeId==='city')for(let k=0;k<9;k++){const h=.45+(k*5+i*3+20)%7*.14,x=o-2.2+k*.55;
    box(x,2.99+h/2,z,.42,h,.05,[.05,.02,.1],3);
    for(let y=.12;y<h-.08;y+=.2)box(x+((k+y*10)%2<1?-.09:.09),2.99+y,z+.04,.08,.06,.02,k%3?[1,.8,.35]:[.25,.95,1],3)}
}
function weather(){ // snow drifts down, stars twinkle
  if(!TH.flake||low)return;
  g.fillStyle=TH.flake;
  for(let i=0;i<36;i++){const snow=themeId==='winter',x=(i*53.7+(snow?Math.sin(clock/40+i)*6:0)+200)%200,y=snow?(i*91.3+clock*(.25+i%3*.12))%330:50+i*37.1%110;
    g.globalAlpha=snow?.8:.25+.6*Math.abs(Math.sin(clock/30+i));g.beginPath();g.arc(x,y,snow?.8+i%3*.4:.6,0,7);g.fill()}
  g.globalAlpha=1;
}
const floors=()=>{for(let i=-2;i<3;i++)box(i*6.2,-.25,(4+END)/2,4,.5,LEN,[.82,.58,.31],1)};
const lemur=window.LemurSweeper(gl,pr);
gl.uniform1f(U('END_Z'),END);gl.uniform1f(U('LEN_Z'),LEN);
const BX=window.BeachMap({lemur:(k,dust)=>lemur.draw(k,V,clock,dust),gl,glow,main:pr,cam:()=>V,put,box,bar,mesh,decal,BALL,CYL,CONE,DISC,BOX,PINM,GUTTER,mul,T,S,R,RY,wx,wz,END,SPOTS,body,drawPin,pinPos,ease,sandTex:laneTex,get low(){return low}});
// mirror image of pins, balls and the lit edge of the masking panel, clipped to the wood
function reflections(mineBall){
  gl.enable(2960);gl.stencilFunc(519,1,255);gl.stencilOp(7680,7680,7681);floors();
  gl.clear(256);gl.stencilFunc(514,1,255);gl.stencilOp(7680,7680,7680);
  gl.enable(3042);gl.blendFuncSeparate(770,771,0,1);gl.uniform1f(uRefl,1);
  const M1=S(1,-1,1),ball=(x,y,z,c)=>put(BALL,mul(T(x,-.31,z),S(.31,.31,.31)),c,4);
  gl.uniform1f(uAl,.2);
  for(let i=-1;i<2;i++)box(i*6.2,.015-MASK_Y,MASK_Z,5.7,.04,.07,TH.trim?TH.trim[(i+2)%2]:[1,.86,.62],3);
  // two slightly shifted copies soften the image, as worn lacquer does
  for(const dx of low?[0]:[-.014,.014]){
    gl.depthMask(false);gl.uniform1f(uAl,low?.26:.155);
    const flip=(o,b)=>{if(b.gone||b.h<-.1||Math.abs(Math.sin(b.t))>.8)return;put(PINM,mul(M1,pinM(o+dx,b,classic()?b.up||0:0)),[1,1,1],b.hit?5:2)};
    if(!hold||classic()&&hold<=100)mine.forEach(b=>flip(0,b));
    for(const l of NBS){if(l.k===null||classic()&&(!l.k||l.k>100))l.pins.forEach(b=>flip(l.o,b));if(l.wait<=0&&l.b.y>-92)ball(l.o+wx(l.b.x)+dx,0,wz(l.b.y),hex(COLORS[l.col]||[45,95,200]))}
    if(mineBall)ball(wx(mineBall[0])+dx,0,wz(mineBall[1]),hex(mineBall[2]||[45,95,200]));
  }
  gl.depthMask(true);gl.disable(3042);gl.disable(2960);gl.uniform1f(uAl,1);gl.uniform1f(uRefl,0);
  gl.clear(256);gl.colorMask(false,false,false,false);floors();gl.colorMask(true,true,true,true);
}
// ball return machine: lit track, spinning lift wheel, hood
const hue=h=>[0,4.2,2.1].map(d=>.55+.45*Math.cos(h+d));
// x: where the machine stands; out: colours that are away (in a hand or on the lane); inc: the ball on its way back
const PARK={};
function returner(x,out,inc,key){const t=inc?inc.t:0,chrome=[.8,.83,.9],dark=[.07,.07,.13],shell=[.2,.13,.42],cyan=[.25,.9,1],pink=[1,.25,.7],
  col3=c=>COLORS[c]?hex(COLORS[c]):[.17,.37,.78],
  rod=(px,y,z,r,l,c,m=4,ax=1,az=0)=>put(CYL,mul(T(px,y,z),mul(R(ax,az,1.5708),S(r,l,r))),c,m),
  ball=(y,z,c,a,r=.22)=>put(BALL,mul(T(x,y,z),mul(R(1,0,a),S(r,r,r))),col3(c),10+c);
  const bch=beach();
  if(!bch){
  // open track from the pit: the whole return trip stays in view, so the ball grows as it gets nearer
  const far=-9.6-END,mid=(END-9.6)/2;
  for(const d of[-.15,.15])rod(x+d,.14,mid,.03,far,chrome);
  box(x,.03,mid,.4,.04,far,dark);box(x,.06,mid,.05,.02,far,cyan,8);
  for(let z=-12;z>END;z-=2.5)box(x,.1,z,.42,.04,.08,shell);
  // machine: plinth with neon trim, rounded glossy hood, chrome hoops and a glowing mouth
  box(x,.16,-9,.95,.32,1.5,dark);for(const d of[-.48,.48])box(x+d,.29,-9,.02,.04,1.5,d<0?pink:cyan,8);
  box(x,.05,-9,.98,.03,1.62,pink,8);
  rod(x,.55,-9,.45,1.15,shell);
  put(BALL,mul(T(x,.55,-9.57),S(.45,.45,.28)),shell,4);
  for(const z of[-9.5,-9,-8.46])rod(x,.55,z,.47,.07,chrome);
  rod(x,.55,-8.41,.38,.04,t>130&&t<175?pink:cyan,8);rod(x,.55,-8.385,.32,.04,[.01,.01,.02],8);
  // hand dryer on top
  rod(x,1.05,-9,.17,.14,chrome,4,0,0);rod(x,1.13,-9,.12,.03,cyan,8,0,0);
  // rack for all six balls
  for(const d of[-.17,.17]){rod(x+d,.4,-6.9,.04,3,chrome);
    for(const z of[-7.9,-6.6,-5.55]){box(x+d,.2,z,.05,.4,.05,chrome);box(x+d,.02,z,.13,.04,.13,dark)}}
  box(x,.2,-6.9,.3,.03,2.95,shell);box(x,.225,-6.9,.05,.02,2.95,cyan,8);
  rod(x,.55,-5.36,.08,.5,dark,4,0,1);rod(x,.55,-5.29,.025,.44,pink,8,0,1);
  }
  // the row starts in the colour buttons' order; a ball that is picked up leaves its own gap behind
  const st=PARK[key]||(PARK[key]={order:[5,4,3,2,1,0],z:[],v:[],wait:[],flash:0}),slot=i=>-5.62-i*.45,c0=inc?inc.col:-1;
  const fast=classic(),HIT=fast?138:185;
  if(inc&&t>=HIT&&!inc.hit){inc.hit=true; // impact: the returned ball joins at the back and shoves the row into the gap
    const gap=st.order.indexOf(c0);st.order.splice(gap,1);st.order.push(c0);st.z[c0]=-8.31;st.v[c0]=fast?.05:0;st.wait[c0]=fast?0:12;
    for(let k=gap;k<5;k++){st.wait[st.order[k]]=fast?0:(4-k)*9;st.v[st.order[k]]=.035}
    st.flash=fast?0:10;tone(520,.07,.2,'triangle',0,190);tone(880,.05,.1,'square',.05,300);tone(130,.2,.2,'sine',.08,60)}
  st.order.forEach((c,i)=>{const to=slot(i);
    if(out.includes(c)||(c===c0&&t<(bch?222:HIT))){delete st.z[c];return} // away: its place stays empty
    if(st.z[c]===undefined){st.z[c]=to;st.v[c]=0;st.wait[c]=0}
    if(st.wait[c]>0)st.wait[c]--;
    else{st.v[c]=(st.v[c]+(to-st.z[c])*.014)*.88;st.z[c]+=st.v[c];
      if(st.z[c]>to){st.z[c]=to;st.v[c]*=-.35}} // little bounce off the ball in front
    ball(bch?-.08:.6,st.z[c],c,st.z[c]*4.5)});
  const from=fast?130:160;
  if(!bch&&inc&&t>=from&&t<HIT&&!out.includes(c0)){const q=(t-from)/(HIT-from),e=fast?q:q*q;ball(.6,-8.75+.44*e,c0,e*5)} // rolls out, gathering speed
  if(st.flash>0){st.flash--;const r=.03+(10-st.flash)*.012;
    for(let k=0;k<6;k++)put(BALL,mul(T(x+Math.cos(k*1.05)*r*2.6,.66+Math.sin(k*1.05)*r*2.2,-8.08),S(.025,.025,.025)),[1,.92,.55],8)}
  if(bch){ // the cat holds it until it is set down at the end of the row
    BX.catRun(x,inc,(bx,y,z,a)=>put(BALL,mul(T(bx,y,z),mul(R(1,0,a),S(.2,.2,.2))),col3(c0),10+c0));return}
  if(inc&&t>0&&t<130)ball(.36,END+(-9.7-END)*t/130,inc.col,t*.35); // steady speed, so perspective does the growing
}
// neighbouring lanes: same collision physics as the server
function newLane(o){const l={o,rack:shuffled(),shelf:[0,1,2,3,4,5],sz:[],back:null,pins:SPOTS.map((_,i)=>body(i)),wait:Math.random()*240};newBall(l);return l}
function newBall(l){l.col=((l.col??(Math.random()*6|0))+1+(Math.random()*5|0))%6;l.rt=l.col;const v=3.6+Math.random()*3.4,a=(Math.random()-.5)*.09;l.b={x:100+Math.random()*50-25,y:350,vx:Math.sin(a)*v,vy:-Math.cos(a)*v,r:13,m:4};l.pace=.45+Math.random()*.55;l.t=0;l.out=0;l.k=null;l.loud=false} // every throw has its own speed
function collide(p,q){let dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),o=(p.m?p.r:7)+(q.m?q.r:7)-d;if(o<=0||!d)return false;dx/=d;dy/=d;
  p.x-=dx*o/2;p.y-=dy*o/2;q.x+=dx*o/2;q.y+=dy*o/2;const v=(p.vx-q.vx)*dx+(p.vy-q.vy)*dy;if(v<=0)return false;
  const a=p.m||1,b=q.m||1,j=1.85*v/(1/a+1/b);p.vx-=j*dx/a;p.vy-=j*dy/a;q.vx+=j*dx/b;q.vy+=j*dy/b;
  for(const n of[p,q])if(!n.m&&!n.hit)hitPin(n,n.vx,n.vy);return true}
// each neighbour has a return of its own beside ours: track from the pit, hood and shelf
const BACK_END=190,HOOD_Z=-13.4,OUT_Z=-12.6,SHELF=1.16;
function neighbourReturn(l){
  const x=Math.sign(l.o)*3.7,chrome=[.8,.83,.9],dark=[.07,.07,.13],shell=[.2,.13,.42],pink=[1,.25,.7],cyan=[.25,.9,1];
  const ball=(y,z,c,a)=>put(BALL,mul(T(x,y,z),mul(R(1,0,a),S(.2,.2,.2))),COLORS[c]?hex(COLORS[c]):[.17,.37,.78],10+c);
  const end=-9.6,mid=(END+end)/2;
  for(const d of[-.1,.1])box(x+d,.14,mid,.035,.035,end-END,chrome,9);
  box(x,.05,mid,.28,.04,end-END,dark,0);
  // a lift tower raises the ball to a high shelf, so it shows over our own ball return
  box(x,.62,HOOD_Z,.5,1.24,.6,shell,0);box(x,1.27,HOOD_Z,.54,.05,.64,pink,8);
  box(x,SHELF,HOOD_Z+.31,.38,.4,.02,[.01,.01,.02],3);box(x,SHELF+.22,HOOD_Z+.32,.4,.035,.02,cyan,8);
  const top=SHELF-.2,from=HOOD_Z+.3,long=end-from,centre=(end+from)/2;
  for(const d of[-.1,.1])box(x+d,top,centre,.035,.035,long,chrome,9);
  box(x,top-.04,centre,.26,.03,long,shell,0);box(x,top-.065,centre,.05,.02,long,cyan,8);
  for(const z of[HOOD_Z+1.4,end-.1])box(x,top/2,z,.06,top,.06,chrome,9);
  box(x,SHELF,end,.34,.2,.06,pink,8); // end stop
  const slot=i=>end-.25-i*.42;
  l.shelf.forEach((c,i)=>{const to=slot(i);l.sz[c]=l.sz[c]===undefined?to:l.sz[c]+Math.max(-.07,Math.min(.07,to-l.sz[c]));ball(SHELF,l.sz[c],c,l.sz[c]*5)});
  const r=l.back;
  if(r&&r.t>=0){if(r.t<120){const z=END+(HOOD_Z-.3-END)*r.t/120;ball(.36,z,r.c,z*5)} // rolls home in its own colour
    else if(r.t>=(classic()?122:160)){const s0=classic()?122:160,q=Math.min(1,(r.t-s0)/(BACK_END-160)),z=from+(OUT_Z-from)*q;ball(SHELF,z,r.c,z*5)}}
}
const NBS=[newLane(-6.2),newLane(6.2)];
const bowlers={},bowler=c=>bowlers[c]||=window.GirlBowler(gl,pr,c); // each character is loaded when first needed
const charOf=p=>p?.ch||(p?.g==='f'?'girl':'boy');
let girl=bowler('boy'),shownBy=null,third=0,girlX=100;
let BT=null,BT_K=0,heldNow=0;const BT_END=250,mix1=(a,b,t)=>a+(b-a)*t;
window.backThrow=()=>{if(!BT&&girl.back)BT={t0:performance.now(),col:heldNow,from:[girl.x,.8,3]}};
// the room behind you: a first version, to be filled later
// ---------- free walking: the same scene, no new window ----------
const WALK={on:false,x:0,z:1.5,yaw:0,jx:0,jy:0,t:0};
const walkUi=(()=>{
  const el=(css,text,tag='div')=>{const e=document.createElement(tag);e.style.cssText=css;e.textContent=text||'';return e};
  const btn=el('position:fixed;right:10px;top:62px;z-index:8;width:auto;margin:0;padding:10px 14px;border-radius:14px;border:1px solid #7fe7ff;background:#161b36e6;color:#fff;font-size:14px','🚶 სიარული','button');
  const pad=el('position:fixed;inset:56px 0 0;z-index:7;display:none;touch-action:none');
  const stick=el('position:absolute;left:18px;bottom:40px;width:110px;height:110px;border-radius:50%;background:#ffffff18;border:2px solid #ffffff55;touch-action:none');
  const knob=el('position:absolute;left:32px;top:32px;width:46px;height:46px;border-radius:50%;background:#ffffffbb;pointer-events:none');
  stick.append(knob);pad.append(stick);$('game').append(pad,btn);
  const move=(x,y)=>{WALK.jx=x;WALK.jy=y;knob.style.transform=`translate(${x*32}px,${y*32}px)`};
  stick.onpointerdown=stick.onpointermove=e=>{e.stopPropagation();if(e.type==='pointerdown')stick.setPointerCapture(e.pointerId);if(!stick.hasPointerCapture(e.pointerId))return;
    const r=stick.getBoundingClientRect(),x=(e.clientX-r.left-55)/40,y=(e.clientY-r.top-55)/40,d=Math.max(1,Math.hypot(x,y));move(x/d,y/d)};
  stick.onpointerup=stick.onpointercancel=()=>move(0,0);
  let last=null; // dragging anywhere else turns the view
  pad.onpointerdown=e=>{last=e.clientX;pad.setPointerCapture(e.pointerId)};
  pad.onpointermove=e=>{if(last!==null){WALK.yaw+=(last-e.clientX)*.008;last=e.clientX}};
  pad.onpointerup=pad.onpointercancel=()=>last=null;
  btn.onclick=()=>{WALK.on=!WALK.on;Object.assign(WALK,{x:0,z:1.5,yaw:0,t:0});move(0,0);
    pad.style.display=WALK.on?'block':'none';btn.textContent=WALK.on?'🎳 თამაშზე დაბრუნება':'🚶 სიარული';$('c').style.opacity=$('balls').style.opacity=WALK.on?0:1};
  return{btn};
})();
// ---------- darts at the boards: against the computer, or a friend on another phone ----------
const dartsUi=(()=>{
  const el=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css;e.textContent=text||'';return e};
  document.head.append(el('style','','.game{position:fixed;inset:0;background:#0d1020;z-index:20;display:flex;flex-direction:column;align-items:center;padding:8px;gap:6px}.game canvas{touch-action:none;max-width:100%;flex:1;min-height:0;object-fit:contain}.game .row{display:flex;gap:8px;align-items:center;justify-content:space-between;width:100%;max-width:480px}.game button{width:auto;margin:0}'));
  const box_=el('div','position:fixed;left:50%;transform:translateX(-50%);bottom:170px;z-index:9;display:none;flex-direction:column;gap:8px;width:250px;text-align:center');
  const css='margin:0;padding:12px;border-radius:14px;border:1px solid #ffb13b;background:#161b36f2;color:#fff;font-size:15px';
  const solo=el('button',css,'🎯 დარტსი კომპიუტერთან'),pal=el('button',css,'🌐 დარტსი მეგობართან'),info=el('div','color:#ffd35a');
  box_.append(solo,pal,info);$('game').append(box_);
  let waiting=null;
  const label=()=>{pal.textContent=waiting?'✖ გაუქმება':'🌐 დარტსი მეგობართან';if(!waiting)info.textContent=''};
  const load=run=>{if(window.Darts)return run();const t=document.createElement('script');t.src='/darts.js';t.onload=run;t.onerror=()=>info.textContent='darts.js ვერ ჩაიტვირთა';document.head.append(t)};
  const myName=()=>state?.players.find(p=>p.id===me)?.name||'მე';
  solo.onclick=()=>{waiting?.close();load(()=>Darts.open(myName()))};
  pal.onclick=()=>{
    if(waiting){waiting.close();return}
    const code=(prompt('დარტსის კოდი: შენ და მეგობარმა ერთი და იგივე ჩაწერეთ (მაგ. 1234)')||'').trim();if(!code)return;
    let match=null,after=0,num=0,out=[],inbox=[],started=false,closed=false;
    const net={send:m=>out.push({...m,n:++num}),take:()=>inbox.shift(),gone:false,
      close:()=>{closed=true;waiting=null;label();api('table',{code,key:'darts0',leave:true}).catch(()=>{})}};
    waiting=net;label();info.textContent='ველოდებით მეგობარს… კოდი: '+code;
    (async function turn(){
      if(closed)return;
      try{
        const r=await api('table',{code,key:'darts0',match,after,send:out.slice(0,8)});
        if(closed)return;
        if(r.gone){net.gone=true;return}
        match=r.match;after=r.seq;out=out.filter(m=>m.n>r.ack);inbox.push(...r.msgs);
        if(!started&&r.names.length===2){started=true;net.seat=r.seat;net.names=r.names;waiting=null;label();load(()=>Darts.open(myName(),net))}
      }catch(e){if(!started){net.close();info.textContent=String(e);return}}
      setTimeout(turn,300);
    })();
  };
  return{show:on=>{box_.style.display=on?'flex':'none'}};
})();
function walkStep(){
  const now=performance.now(),dt=Math.min(.05,(now-(WALK.t||now))/1000);WALK.t=now;
  const fx=Math.sin(WALK.yaw),fz=-Math.cos(WALK.yaw),go=-WALK.jy*4*dt,side=WALK.jx*4*dt;
  WALK.x=Math.max(-9,Math.min(9,WALK.x+fx*go-fz*side));WALK.z=Math.max(1,Math.min(19,WALK.z+fz*go+fx*side));
}
// the room behind the player, with the darts boards on its far wall
function dartsRoom(){
  box(0,-.14,12.5,20,.22,17,[.2,.1,.32],0);box(0,3,21,20,6,.3,[.17,.11,.34],0);
  for(const x of[-10,10])box(x,3,12.5,.3,6,17,[.13,.09,.27],0);
  for(const x of[-5,0,5]){box(x,2.3,20.8,2.4,2.8,.1,[.35,.23,.13],0);
    [[1,[.08,.08,.08]],[.86,[.85,.19,.23]],[.76,[.94,.89,.76]],[.55,[.12,.54,.3]],[.46,[.08,.08,.08]],[.16,[.12,.54,.3]],[.07,[.85,.19,.23]]]
      .forEach(([r,c],k)=>put(CYL,mul(T(x,2.3,20.72-k*.012),mul(R(1,0,Math.PI/2),S(r,.02,r))),c,3));
    box(x,.01,17,1.8,.03,.14,[1,.7,.2],3)}
}
function backRoom(t){
  const Z=14,hit=Math.max(0,t-130),C=[[1,.25,.4],[.2,.8,1],[1,.8,.15],[.45,.9,.35],[.75,.4,1]];
  box(0,-.14,13,20,.22,16,[.2,.1,.32],0);box(0,3,21,20,6,.3,[.17,.11,.34],0);
  for(const x of[-10,10])box(x,3,13,.3,6,16,[.13,.09,.27],0);
  for(let i=0;i<9;i++){box(-8+i*2,4.6+.25*Math.sin(clock*.05+i),20.8,.9,.16,.08,C[i%5],3);box(-9.8,1.2,6+i*1.6,.06,.12,.9,C[(i+2)%5],3);box(9.8,1.2,6+i*1.6,.06,.12,.9,C[(i+2)%5],3)}
  // a tower of coloured blocks that flies apart
  for(let r=0,n=0;r<4;r++)for(let i=0;i<4-r;i++,n++){const x0=(i-(3-r)/2)*.72,y0=.3+r*.6,q=hit/60,
      x=x0*(1+q*4),y=Math.max(.3,y0+q*(3.5+n%3)-q*q*5),z=Z+q*(2+n%4*.7);
    put(BOX,mul(T(x,y,z),mul(R(.6,.8,q*(n%2?5:-4)),S(.6,.55,.6))),C[n%5],0)}
  // balloons that float up when the tower goes
  for(let i=0;i<14;i++){const x=(i-6.5)*.95,y=1+((i*37)%7)*.18+Math.sin(clock*.04+i)*.12+hit*.025*(1+i%3*.4),z=17+(i%3)*.7;
    put(BALL,mul(T(x,y,z),S(.32,.4,.32)),C[i%5],3);box(x,y-.7,z,.015,.6,.015,[.8,.8,.85],0)}
  if(hit)for(let i=0;i<60;i++){const a=i*2.4,q=hit/90,x=Math.cos(a)*q*(1+i%5),y=1.5+q*(2+i%4)-q*q*3,z=Z+Math.sin(a)*q*3;
    if(y>0)box(x,y,z,.09,.09,.02,C[i%5],3)}
  if(BT&&t>=60){const k=Math.min(1,(t-60)/70),f=BT.from;
    put(BALL,mul(T(mix1(f[0],0,k),Math.max(.3,f[1]*(1-k*4)),mix1(f[2],Z,k)+Math.min(3,hit*.05)),S(.3,.3,.3)),[.2,.45,.9],10)}
}
const PUSH=6.3; // how far the return machine is drawn towards the pins
// where a ball rests on the classic rack, so she can reach for that very one
const rackSpot=(c,mine)=>{const i=(PARK[mine?'me':'them']?.order||[5,4,3,2,1,0]).indexOf(c);return[mine?3.1:-3.1,.6,-5.62-Math.max(0,i)*.45+PUSH]};
relayout('classic');{const c=laneTexture();gl.bindTexture(3553,laneTex);gl.texImage2D(3553,0,6408,6408,5121,c);gl.generateMipmap(3553)}
neighbourTick=function(){
  if($('game').hidden||beach())return;
  for(const l of NBS){
    if(l.back&&++l.back.t>=BACK_END){l.shelf.push(l.back.c);l.sz[l.back.c]=OUT_Z;l.back=null} // it has rolled onto the shelf
    if(l.wait>0){l.wait--;continue}
    if(!l.t){const i=l.shelf.indexOf(l.col);if(i>=0)l.shelf.splice(i,1);l.sent=false} // the bowler picks it up
    const b=l.b,live=l.pins.filter(p=>!p.gone);l.t++;
    for(let s=0;s<3;s++){for(const o of[b,...live]){o.x+=o.vx*l.pace/3;o.y+=o.vy*l.pace/3}
      if(b.y>-95)live.forEach(p=>{if(collide(b,p)&&!l.loud){l.loud=true;crash(Math.sign(l.o)*.8,6,Math.hypot(b.vx,b.vy)/6)}});
      live.forEach((p,i)=>live.slice(i+1).forEach(q=>collide(p,q)))}
    separate(live);
    live.forEach(p=>{const d=Math.pow(.96,l.pace);p.vx*=d;p.vy*=d;if(p.vy>0)p.vy*=-.35;if(p.x<8||p.x>192){p.x=p.x<8?8:192;p.vx*=-.5}p.y=Math.max(-120,p.y);step(p,1)});
    if(!l.sent&&b.y<-95){l.sent=true;l.back={c:l.col,t:-90}} // into the pit: 1.5 s to fall out of sight, then the trip back
    if(l.k===null&&b.y<-95&&++l.out>100)l.k=0; // let the pins finish falling before the sweep
    else if(l.k!==null&&++l.k>=200){const left=l.keep;l.second=!l.second&&left.length>0;l.pins=SPOTS.map((_,i)=>body(i,!l.second||left.includes(i)));newBall(l);l.wait=240+Math.random()*360}
    else if(l.k===100)l.pins.forEach(p=>{if(p.hit)p.gone=true});
    if(l.k===0)l.keep=l.second?[]:l.pins.map((p,i)=>i).filter(i=>!l.pins[i].gone&&!l.pins[i].hit);
  }
};
const calm=matchMedia('(prefers-reduced-motion: reduce)');
let mine=SPOTS.map((_,i)=>body(i)),last=0,fallT=0,roll=0,camZ=0,keep=null,leanX=0,shake=0,landed=false;
const gutE={};
function drawBall(o,x,y,col,fall,spin,rest){
  const r=.31,over=y<-92;let h=r,z=wz(y);
  // the ball leaves the hand in the air, drops onto the lane and takes one small bounce
  const q=(350-y)/70;if(rest){}else if(q<1)h+=(o===0&&window.girlOn?.7:1.3)*(1-q*q);else if(q<1.6)h+=.22*Math.sin((q-1)/.6*Math.PI);
  spin=(wz(350)-z)/r;
  if(!over&&x>=18&&x<=182)decal(o+wx(x),z,0,.38,.38,.6); // shadow
  if(over){z=Math.max(wz(-128),END-Math.min(fall,30)*.045);h=r-.0045*fall*fall}
  if(over&&o===0&&curT>=0){z=END-(curT<14?curT*.085:1.19-Math.min(.35,(curT-14)*.02));h=Math.max(-.89,r-.0018*fall*fall)}
  // slide over the edge and down into the side canal a little at a time
  const inGut=x<20||x>180;gutE[o]=inGut?Math.min(1,(gutE[o]||0)+.05):0;
  if(inGut){const e=gutE[o]*gutE[o]*(3-2*gutE[o]),chan=x<100?8.6:191.4;x+=(chan-x)*e}
  // past the lane edge (2.0 from the middle) the ball rolls over the edge and sinks until it sits inside the gutter
  const past=Math.min(r,Math.abs(wx(x))-2);if(past>0)h+=Math.max(.115,Math.sqrt(r*r-past*past))-r;
  if(h<-2)return;
  if(o===0&&!rest&&!over){const X=wx(x),at=Y=>{const w=V[3]*X+V[7]*Y+V[11]*z+V[15];return[100+100*(V[0]*X+V[4]*Y+V[8]*z+V[12])/w,190-190*(V[1]*X+V[5]*Y+V[9]*z+V[13])/w]},c0=at(h),top=at(h+r);
    ballScreen=[c0[0],c0[1],Math.hypot(top[0]-c0[0],top[1]-c0[1])]}
  const c=COLORS[col]?hex(COLORS[col]):[.17,.37,.78],hk=o===0&&!rest?hookNow():0,M=mul(T(o+wx(x),h,z),mul(RY(clock*.2*hk),R(.94,.34,-spin))); // tilted axis = hook spin
  put(BALL,mul(M,S(r,r,r)),c,10+(col||0));
  for(const[a,b]of[[-.2,.95],[.2,.95],[0,.7]])put(BALL,mul(M,mul(T(a*r,b*r*.93,(1-b)*r*1.5),S(.04,.04,.04))),[.02,.02,.03],3);
}
let V,pk=0,cheered=false,chase=0;
// synthesised sound and music (no audio files needed)
const live=()=>sound&&ac&&ac.state==='running';
const reacting=()=>!!window.girlMood&&emoteWait>0;window.dramaQuiet=()=>dramaOn()||reacting();
// neon lane reactions: a big bang for a strike, a slow sad tune for a gutter ball
window.moodSound=kind=>{
  if(kind==='joy'){tone(130,.9,.55,'sine',0,28);tone(90,.5,.35,'square',0,30);noiseSound(1.1,1800,.9,0,(d,n)=>{for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-5*i/n)});
    [523,659,784,1047,784,1047].forEach((f,i)=>{tone(f,.28,.13,'square',.35+i*.13);tone(f/2,.28,.09,'triangle',.35+i*.13)})}
  else[[440,.55],[415,.55],[392,.55],[330,1.3]].forEach(([f,len],i)=>{const at=.15+i*.55;tone(f,len,.16,'triangle',at,i<3?f*.985:f*.9);tone(f/2,len,.08,'sine',at)})};window.tone=(...a)=>tone(...a);
// suspense cue: quickening heartbeat, rising strings and a drum roll that cuts out
window.suspense=s=>{
  if(!live())return;window.suspenseStop();const own=ac.createGain();own.connect(out());bus=own;
  for(let t=0,gap=.55;t<s-.3;t+=gap,gap=Math.max(.24,gap*.86)){tone(70,.16,.6,'sine',t,38);tone(62,.14,.4,'sine',t+.13,34)}
  if(live())for(const f of[220,233,440]){const t=ac.currentTime,q=ac.createOscillator(),a=ac.createGain();q.type='sawtooth';
    q.frequency.setValueAtTime(f,t);q.frequency.linearRampToValueAtTime(f*1.5,t+s);a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(.06,t+s*.9);a.gain.linearRampToValueAtTime(0,t+s);q.connect(a).connect(own);q.start(t);q.stop(t+s)}
  for(let t=s*.45;t<s-.15;t+=.055)tone(180,.05,.03+.1*(t/s)**3,'triangle',t,90);
  cue=own;bus=null;
};
let cue=null;
function tone(f,d,v=.1,type='sine',at=0,to=f){if(!live())return;const t=ac.currentTime+at,q=ac.createOscillator(),a=ac.createGain();q.type=type;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);q.connect(a).connect(bus||out());q.start(t);q.stop(t+d)}
let bus=null; // the suspense cue has its own volume, so a skip can silence it
window.suspenseStop=()=>{cue?.disconnect();cue=null};
const oldCrash=crash;crash=(pan,n,pw=1,own=false)=>{if(!own){oldCrash(pan,n,pw,own);return}
  const k=hardness();if(k){tone(75,.55,.5*k,'triangle',0,32);tone(150,.18,.22*k,'square',0,55)}
  noiseSound(1.5,7500,Math.min(.9,.55+pw*.2),pan,(d,len)=>{const sr=ac.sampleRate;
    const clack=(t,f,v,k)=>{const at=t*sr|0;for(let i=0;i<sr*k*6&&at+i<len;i++){const s=i/sr,e=Math.exp(-s/k);
      d[at+i]+=v*e*(Math.sin(6.283*f*s)*.6+Math.sin(6.283*f*2.76*s)*.3*Math.exp(-s/(k*.4))+(Math.random()*2-1)*.7*Math.exp(-s/.004))}};
    clack(0,95,.9,.09);clack(0,620,.7,.035); // ball meets the head pin
    const hits=6+n*4;for(let i=0;i<hits;i++){const t=.015+Math.random()**1.7*(.35+n*.07);clack(t,480+Math.random()*900,.5*(1-t*.7),.02+Math.random()*.025)}
    for(let i=0;i<n;i++)clack(.45+Math.random()*.7,330+Math.random()*300,.14,.03); // pins settling in the pit
    let max=1;for(let i=0;i<len;i++)max=Math.max(max,Math.abs(d[i]));for(let i=0;i<len;i++)d[i]/=max});
};
// rolling rumble: looped low noise that fades by itself if frames stop coming
let rum=null;
function rumble(on,x,y){
  if(!live()||(!on&&!rum))return;
  if(!rum){const sr=ac.sampleRate,buf=ac.createBuffer(1,sr*2,sr),d=buf.getChannelData(0);let v=0;
    for(let i=0;i<d.length;i++){v=(v+(Math.random()*2-1)*.06)*.985;d[i]=v*(1+.4*Math.sin(6.283*7*i/sr))} // 7 thumps a second: finger holes turning
    const src=ac.createBufferSource(),lp=ac.createBiquadFilter(),vol=ac.createGain(),pan=ac.createStereoPanner();
    src.buffer=buf;src.loop=true;vol.gain.value=0;src.connect(lp).connect(vol).connect(pan).connect(out());src.start();rum={lp,vol,pan}}
  const t=ac.currentTime,gut=x<18||x>182,near=Math.max(0,Math.min(1,(350-y)/400)),g_=rum.vol.gain;
  g_.cancelScheduledValues(t);g_.setTargetAtTime(on?((gut?1:.7)-.25*near)*(1+1.1*hardness()):0,t,.04);g_.setTargetAtTime(0,t+.2,.05);
  rum.lp.frequency.setTargetAtTime(gut?900:380-150*near,t,.05);
  rum.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,(x-100)/110)),t,.05);
}
const oldThud=thud;thud=k=>{oldThud(k);if(k==='gutter'){tone(300,.3,.15,'sawtooth',.1,200);tone(200,.6,.15,'sawtooth',.4,90)}};
function cues(a,k){const at=n=>a<n&&k>=n;
  if(beach()){ // broom swishes, sand thuds and monkey chatter
    if(at(56)||at(68)||at(80)||at(92))noiseSound(.22,2600,.22,0,(d,n)=>{for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)**2});
    if(at(102)||at(130)||at(160))[0,.09,.18].forEach((t,i)=>tone(620+i*90,.08,.09,'triangle',t,1100+i*80));
    if(at(136)||at(160))tone(150,.12,.18,'sine',0,60);
    return}
  if(at(2)||at(176))tone(90,.45,.2,'square',0,150);
  if(at(20)||at(118))tone(140,.8,.08,'sawtooth',0,260);
  if(at(44)||at(142)){tone(900,.07,.15,'square',0,200);tone(120,.2,.3,'triangle')}
  if(at(72)||at(102))tone(70,.9,.18,'sawtooth',0,120)}
function fanfare(big){(big?[523,659,784,1047,784,1047]:[392,523]).forEach((f,i)=>tone(f,.25,.14,'square',i*.11))}
// fun effects, all made in code; the Sound button mutes them
const notes=(list,gap,d=.22,v=.14,type='square',at=0)=>list.forEach((f,i)=>tone(f,d,v,type,at+i*gap));
const cheer=(len,v)=>noiseSound(len,2600,v,0,(d,n)=>{let p=0;for(let i=0;i<n;i++){const w=Math.random()*2-1,env=Math.min(1,i/(n*.15))*(1-i/n);d[i]=((w-p)*.5+(Math.random()<.002?w*3:0))*env;p=w}}); // crowd and claps
const whoosh=()=>{noiseSound(.45,1400,.5,0,(d,n)=>{for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)**2});tone(420,.35,.08,'sine',0,110);tone(110,.18,.25,'sine',.32,50)};
function party_(w){
  if(classic()&&window.girlOn&&/STRIKE|TURKEY|GUTTER/.test(w)&&!/WINS|FINAL|DRAW/.test(w))return;
  if(/WINS|FINAL|DRAW/.test(w)){const lost=/WINS/.test(w)&&state?.over&&!state.local&&state.over.scores[0].id!==me;
    if(lost){notes([392,370,349],.28,.3,.14,'sawtooth');tone(330,.9,.14,'sawtooth',.84,247)}
    else{notes([523,523,523,659,784,659,784,1047],.13,.24);notes([262,330,392,523],.26,.4,.1,'triangle');cheer(3,.55)}}
  else if(/TURKEY/.test(w)){notes([523,659,784,1047,1319,1568],.08);[0,.16,.32].forEach(t=>tone(600,.12,.16,'sawtooth',.6+t,300));cheer(2.5,.5)}
  else if(/STRIKE/.test(w)){tone(200,.4,.2,'sawtooth',0,1600);notes([784,988,1175,1568],.1,.25,.14,'square',.35);cheer(2,.45)}
  else if(/SPARE/.test(w)){notes([659,880,1109],.11,.3,.16,'triangle');notes([1319,1760],.09,.18,.08,'sine',.35);cheer(1.2,.3)}
  else if(/GUTTER/.test(w)){tone(311,.3,.14,'triangle',.2,294);tone(262,.8,.14,'triangle',.5,165)}}
let threw=false,turnWas=null;
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
// music: plays the MP3 files in public/music; without any, the built-in beat plays. Mute is per player.
let music=true,beat=0,songs=[],song=0;try{music=localStorage.getItem('music')!=='off'}catch{}
const track=new Audio();track.volume=.45;
const mb=document.createElement('button'),nb=document.createElement('button');nb.textContent='Next song';nb.hidden=true;$('snd').after(mb,nb);
const label=()=>mb.textContent='Music: '+(music?'On':'Off');label();
const sync=()=>{if(!songs.length)return;if(music&&!reacting()&&!$('game').hidden&&!document.hidden){if(track.paused)track.play().catch(()=>{})}else track.pause()};
const play=i=>{song=(i+songs.length)%songs.length;track.src='/music/'+encodeURIComponent(songs[song]);sync()};
setInterval(()=>{dramaOn()||reacting()?track.pause():sync()},100);
track.onended=()=>play(song+1);nb.onclick=()=>play(song+1);
mb.onclick=()=>{music=!music;label();try{localStorage.setItem('music',music?'on':'off')}catch{}sync()};
fetch('/music/list').then(r=>r.ok?r.json():[]).then(l=>{if(Array.isArray(l)&&l.length){songs=l;nb.hidden=l.length<2;play(Math.random()*l.length|0)}}).catch(()=>{});
setInterval(sync,500);document.addEventListener('visibilitychange',sync);
// built-in tune: warm chords (C G Am F), soft bass and a light melody with room to breathe
const soft=(f,d,v,type='sine',att=.02,at=0)=>{if(!live())return;const t=ac.currentTime+at,q=ac.createOscillator(),a=ac.createGain();q.type=type;q.frequency.value=f;a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+att);a.gain.exponentialRampToValueAtTime(.0001,t+d);q.connect(a).connect(out());q.start(t);q.stop(t+d+.05)};
const CHORDS=[[262,330,392],[247,294,392],[262,330,440],[262,349,440]],BASS=[65.4,98,110,87.3],
  TUNE=[[659,0,784,0,880,784,659,0, 587,0,0,659,587,0,0,0, 523,0,659,0,880,0,784,0, 698,659,0,587,523,0,0,0],
        [0,0,0,0,1047,0,880,0, 0,0,0,0,784,0,587,0, 0,0,0,0,880,0,659,0, 0,0,698,0,784,0,0,0]];
setInterval(()=>{if(songs.length||!music||$('game').hidden||!live())return;if(window.dramaQuiet?.())return;const b=beat++%128,bar=b>>3&3,step=b%8,m=TUNE[b>>5&1][b%32];
  if(step===0)CHORDS[bar].forEach(f=>soft(f,2.1,.018,'triangle',.5));
  if(step===0||step===3||step===4)soft(BASS[bar]*2,.4,.06);
  if(step===0||step===4)tone(110,.12,.07,'sine',0,50);
  if(step%2)soft(5200,.04,.004,'triangle',.005);
  if(m){soft(m,.6,.035);soft(m,.5,.01,'sine',.02,.25)} // note and a quiet echo
},250);
P=(x,y)=>{const X=wx(x),Y=.3,Z=wz(y),w=V[3]*X+V[7]*Y+V[11]*Z+V[15];return[100+100*(V[0]*X+V[4]*Y+V[8]*Z+V[12])/w,190-190*(V[1]*X+V[5]*Y+V[9]*Z+V[13])/w,3.4/w]};
// hard throws only (power above 1.15, about 65% on the speed bar): motion blur, louder roll, heavier hit
const throwPower=()=>frames?state?.pw||1:pending&&launch?launch.v/6:state?.pw||1;
const hardness=()=>{const pw=throwPower();return pw>1.15?.55+.45*clamp01((pw-1.15)/.25):0};
let blur=0,blurLast=null,blurSlope=0;
const proj3=(X,Y,Z)=>{const w=V[3]*X+V[7]*Y+V[11]*Z+V[15];return[100+100*(V[0]*X+V[4]*Y+V[8]*Z+V[12])/w,190-190*(V[1]*X+V[5]*Y+V[9]*Z+V[13])/w,w]};
// faint copies of the ball's own picture along the path it has just covered, like a fast object on camera
function motionBlur(rolling){
  const[x,y]=shown[0],k=rolling?hardness():0;
  if(!k){blur=0;blurLast=null;return}
  blur+=((!impact&&x>=20&&x<=180&&y>30?k*clamp01((y-30)/80):0)-blur)*.2;
  if(!ballScreen||blur<.03){blurLast=null;return}
  const r=.31,q=(350-y)/70,h=r+(q<1?1.3*(1-q*q):q<1.6?.22*Math.sin((q-1)/.6*Math.PI):0),bx=wx(x),bz=wz(y);
  if(blurLast){const dz=bz-blurLast[1];if(dz<-.005)blurSlope+=(Math.max(-.6,Math.min(.6,(bx-blurLast[0])/dz))-blurSlope)*.2}else blurSlope=0;
  blurLast=[bx,bz];
  const[X,Y,R]=ballScreen,now=proj3(bx,h,bz),n=low?14:44,len=2.8*blur,K_=cv.width/200;
  g.save();
  for(let i=n;i>0;i--){ // farthest and faintest first
    const u=len*i/n,p=proj3(bx+blurSlope*u,h,bz+u);if(p[2]<1)continue;
    const size=R*(now[2]/p[2])*(1-.3*i/n),px=X+p[0]-now[0],py=Y+p[1]-now[1];
    g.save();g.globalAlpha=(low?.4:.24)*blur*Math.pow(1-(i-1)/n,1.1);g.beginPath();g.arc(px,py,size,0,7);g.clip();
    g.drawImage(cv,(X-R*.93)*K_,(Y-R*.93)*K_,R*1.86*K_,R*1.86*K_,px-size,py-size,size*2,size*2);g.restore();
  }
  // the ball itself stays sharp
  const hole=g.createRadialGradient(X,Y,R*.8,X,Y,R*1.05);hole.addColorStop(0,'#000');hole.addColorStop(1,'#0000');
  g.globalCompositeOperation='destination-out';g.globalAlpha=1;g.fillStyle=hole;g.beginPath();g.arc(X,Y,R*1.05,0,7);g.fill();
  g.restore();
}
// her reaction effects, in screen space
function moodFx(mood,face,t){
  const at=p=>{const w=V[3]*p[0]+V[7]*p[1]+V[11]*p[2]+V[15];return[100+100*(V[0]*p[0]+V[4]*p[1]+V[8]*p[2]+V[12])/w,190-190*(V[1]*p[0]+V[5]*p[1]+V[9]*p[2]+V[13])/w]};
  const[a,b]=face.eyes.map(at).sort((p,q)=>p[0]-q[0]);
  Emotions.draw(g,mood,a,b,t);
}
draw=function(){
  const n=Math.min(4,clock-last);last=clock;ballScreen=null;
  Object.assign(cv.style,{left:C.offsetLeft+'px',top:C.offsetTop+'px',width:C.clientWidth+'px',height:C.clientHeight+'px'});
  if(cv.width!==C.width||cv.height!==C.height){cv.width=C.width;cv.height=C.height;gl.viewport(0,0,cv.width,cv.height)}
  const rolling=(frames||pending)&&!wind,by=shown[0][1];
  // the camera follows the ball in and stops close to the pins
  const CLOSE=EXTRA+6;
  camZ+=((rolling?Math.max(-CLOSE,Math.min(0,wz(by)+2.3)):hold?(hold<199?-CLOSE+3.6:-CLOSE+.6):0)-camZ)*(rolling?(by<120?.16:.11):.05);
  // chase camera: while the ball rolls, drop low behind it and lean toward its side
  chase+=((rolling&&shown[0][0]>-500||hold?1:0)-chase)*.06;
  const near=ramp(-camZ,17,CLOSE);
  shake*=Math.pow(.88,n);
  const jolt=impact&&!impact.strike&&!calm.matches?Math.exp(-impact.t/13)*impact.pw:0;
  gl.uniform1f(U('tw'),clock*.03);gl.uniform1f(uImp,impact?Math.exp(-impact.t/34):0);gl.uniform1f(uTm,clock*.05);
  // side lean only while the ball is on the lane; it holds still once the ball reaches the pins
  if(!rolling&&!hold)leanX=0;else if(rolling&&by>80&&shown[0][0]>-500)leanX=wx(Math.max(20,Math.min(180,shown[0][0])));
  // the ball landing gives the view a short bump
  if(!rolling)landed=false;else if(!landed&&by<280){landed=true;shake=1;tone(80,.25,.25,'triangle',0,40)}
  const E=[leanX*.35*chase*(1-Math.abs(hookNow())*(1-near))*(1-.6*near)+Math.sin((impact?impact.t:0)*2.3)*.075*jolt,3.3-1.6*chase+.12*near+Math.sin(clock*1.9)*.07*shake+Math.sin((impact?impact.t:0)*3.1+1)*.06*jolt,3+camZ],t=-.33+.08*chase+.008*near+Math.sin((impact?impact.t:0)*2.7)*.006*jolt,c=Math.cos(t),s=Math.sin(t),f=cine()?1.48:(1.48-.2*chase)*(1-near)+1.24*near+.08*slowK,
   proj=[f*1.9,0,0,0,0,f,0,0,0,0,-1.005,-1,0,0,-.601,0],view=mul([1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1],T(-E[0],-E[1],-E[2]));
  // separate shots: follow the ball home, then watch it fill the gap from the side
  let look=view;
  if(dramaOn()){ // glide in on the last standing pin, then back out
    const k=Math.max(0,Math.min(1,drama.t/30,(DRAMA-drama.t)/25)),e=k*k*(3-2*k),px=wx(drama.x),pz=wz(drama.y),mix=(a,b)=>a+(b-a)*e;
    const from=[E[0],E[1]+6*Math.sin(t),E[2]-6*Math.cos(t)],to=[px,.45,pz].map((v,i)=>mix(from[i],v)),eye=[px*.7,1.15,pz+2-.7*drama.t/DRAMA].map((v,i)=>mix(E[i],v));
    const unit=v=>{const d=Math.hypot(...v)||1;return v.map(a=>a/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const fw=unit(to.map((a,i)=>a-eye[i])),rt=unit(cross(fw,[0,1,0])),up=cross(rt,fw);
    eye.forEach((a,i)=>E[i]=a);look=[rt[0],up[0],-fw[0],0,rt[1],up[1],-fw[1],0,rt[2],up[2],-fw[2],0,-dot(rt,eye),-dot(up,eye),dot(fw,eye),1]}
  else if(beach()&&hold){ // the lemur's cleaning is watched from a little to the left, then the view comes back
    const k=200-hold,e=ramp(k,22,44)*(1-ramp(k,124,144));
    if(e>0){const mix=(a,b)=>a+(b-a)*e,from=[E[0],E[1]+6*Math.sin(t),E[2]-6*Math.cos(t)],to=[1,.9,-25.4].map((v,i)=>mix(from[i],v)),eye=[-5,4,-17].map((v,i)=>mix(E[i],v));
      const unit=v=>{const d=Math.hypot(...v)||1;return v.map(a=>a/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
      const fw=unit(to.map((a,i)=>a-eye[i])),rt=unit(cross(fw,[0,1,0])),up=cross(rt,fw);
      eye.forEach((a,i)=>E[i]=a);look=[rt[0],up[0],-fw[0],0,rt[1],up[1],-fw[1],0,rt[2],up[2],-fw[2],0,-dot(rt,eye),-dot(up,eye),dot(fw,eye),1]}}
  if(cine()){const side=beach()||!ret.mine?-1:1,x=side*(beach()?-BX.CHUTE:3.1),fill=ret.t>=(beach()?150:classic()?124:150);
    const bz=END+(-9.7-END)*Math.min(130,Math.max(0,ret.t))/130;
    const view2=beach()?BX.shot(ret):null;
    const eye=view2?view2.eye:fill?[x-side*(5.7-.5*ramp(ret.t,185,270)+(beach()?1.2:0)),beach()?2.6:2.1,beach()?-6.2:-6.9]:[x-side*(beach()?2.1:1.5),2.7,-5.2],to=view2?view2.to:fill?[x,.45,beach()?-7.8:-7]:[x,.4,Math.min(-9,bz)];
    if(!view2&&fill){const k=ramp(ret.t,150,270);eye[2]+=4.2-1.6*k;eye[1]+=1.1;to[2]-=.9} // angled, drifting view: the hall's depth shows
    const unit=v=>{const d=Math.hypot(...v)||1;return v.map(a=>a/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const fw=unit(to.map((a,i)=>a-eye[i])),rt=unit(cross(fw,[0,1,0])),up=cross(rt,fw);
    eye.forEach((a,i)=>E[i]=a);look=[rt[0],up[0],-fw[0],0,rt[1],up[1],-fw[1],0,rt[2],up[2],-fw[2],0,-dot(rt,eye),-dot(up,eye),dot(fw,eye),1]}
  // the classic lane is played from behind the bowler; once the ball is away the camera goes after it
  // the character that player chose; the one who threw stays until the reaction and the pin setting are over
  if(frames)shownBy=state?.by;else if(!(pending||wind||follow||emoteWait||hold||BT))shownBy=state?.turn;
  state?.players.forEach(p=>bowler(charOf(p))); // ready before their turn comes
  {const p=state?.players.find(p=>p.id===shownBy),next=p?bowler(charOf(p)):girl;
    if(next!==girl){girl=next;girl.reset()}}
  const withGirl=classic()&&girl.ready;window.girlOn=withGirl;
  third+=((withGirl&&!hold&&(!rolling||by>285)?1:0)-third)*.07;
  if(third>.001&&look===view){const gx=girl.ready?girl.x*.8:wx(girlX);E[0]+=(gx*.55-E[0])*third;E[1]+=1.5*third;E[2]+=(5.9-camZ)*third;
    look=mul([1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1],T(-E[0],-E[1],-E[2]))}
  // classic lane: after a strike or a gutter ball the camera closes in on the bowler's face
  // throwing behind you: its own little animation, and the camera swings round to see it
  const bt=BT?(performance.now()-BT.t0)/16.7:0;if(BT&&(bt>BT_END||!withGirl)){if(BT.col!==null)girl.keep(BT.col);BT=null}
  BT_K+=((BT?1:0)-BT_K)*.08;
  if(BT_K>.002){const a=BT_K*Math.PI,k=BT_K*BT_K*(3-2*BT_K),gz=girl.face?girl.face.z:2.3,
      eye=[girl.x*.6+1.3*k-Math.sin(a)*5.5,3.1,gz+Math.cos(a)*5.5],cy=Math.cos(a),sy=Math.sin(a);
    eye.forEach((v,i)=>E[i]=mix1(E[i],v,k));
    look=mul([1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1],mul([cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1],T(-E[0],-E[1],-E[2])))}
  const mood=withGirl&&emoteWait>0?window.girlMood:null,mk=mood?ramp(180-emoteWait,0,40):0;
  if(mood)third=1;
  if(mood){const shot=Emotions.camera(mood,180-emoteWait,f,girl.face?girl.face.x:wx(girlX),girl.face?girl.face.z:1.3),to=shot.to,eye=shot.eye;
    const unit=v=>{const d=Math.hypot(...v)||1;return v.map(a=>a/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const fw=unit(to.map((a,i)=>a-eye[i])),rt=unit(cross(fw,[0,1,0])),up=cross(rt,fw);
    eye.forEach((a,i)=>E[i]=a);look=[rt[0],up[0],-fw[0],0,rt[1],up[1],-fw[1],0,rt[2],up[2],-fw[2],0,-dot(rt,eye),-dot(up,eye),dot(fw,eye),1]}
  walkUi.btn.style.display=classic()?'':'none';
  dartsUi.show(WALK.on&&WALK.z>12);
  if(WALK.on){walkStep();const cy=Math.cos(WALK.yaw),sy=Math.sin(WALK.yaw);
    E[0]=WALK.x-sy*5.5;E[1]=3.1;E[2]=WALK.z+cy*5.5;
    look=mul([1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1],mul([cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1],T(-E[0],-E[1],-E[2])))}
  V=mul(proj,look);gl.uniformMatrix4fv(uV,false,V);gl.uniform3fv(uE,E);applyTheme();gl.uniform3fv(U('fg'),TH.fog);gl.clearColor(...TH.sky,1);gl.clear(17664);
  {const[x0,y0]=shown[0];if(!low&&!beach())reflections(!wind&&!hold&&(frames||pending||!held()&&!away()&&!bare())&&x0>18&&x0<182&&y0>-92?[x0,y0,COLORS[ballColor(who())]]:null)}
  const len=4-END,mid=(4+END)/2,steel=[.5,.52,.55],bch=beach();
  if(bch){ // one lane on the sand, with its own scenery
    BX.scenery(clock);box(0,-.27,mid,4,.5,len,[.86,.69,.43],26);BX.hut(clock);
    let m=0;for(let i=0;i<10;i++)if(rackApi.mask>>i&1)m|=1<<i;
    const N=state?.rounds||10,rows=(state?.players||[]).slice(0,2).map(u=>u.name.slice(0,9)+'  '+(totals(u.rolls||[],N).map(t=>t[1]).filter(Number).pop()||0));
    BX.gorillaBoard(clock,n,m,{rows,party,cheerWord:word,waiting:!!emoteWait||!!hold||cine(),word:party&&/STRIKE|SPARE|TURKEY/.test(word)?word:''});
  }else floors();
  if(classic()&&girl.ready){gl.uniformMatrix4fv(uV,false,mul(V,T(0,-.004,6)));floors();gl.uniformMatrix4fv(uV,false,V)} // floor behind the bowler
  if(cine()&&!beach())lounge(ret.mine?1:-1);
  for(let i=-2;i<3&&!bch;i++){const o=i*6.2;
    for(const e of[-1,1]){
      put(GUTTER,mul(T(o+e*2.29,0,mid-.22),S(1,1,len+.44)),steel,9); // trough runs a touch past END, so it looks level with the deck from the bowler
      box(o+e*1.99,-.004,mid,.02,.016,len,steel,9);box(o+e*2.585,-.004,mid,.02,.016,len,steel,9);
      box(o+e*3.1,-.11,mid,1.03,.22,len,[.085,.055,.042],0);
      if(TH.trim)box(o+e*1.985,.006,mid,.024,.012,len,TH.trim[(e+1)/2],3);
    }
    backWall(o,i);decor(o,i);
    if(classic())for(const e of[-1,1]){box(o+e*2.29,-.04,4.1,.64,.1,12.6,[.46,.29,.15],0);box(o+e*2.29,.012,-2.2,.64,.006,.07,[.75,.77,.8],9)}
    if(Math.abs(i)>1){SPOTS.forEach((_,k)=>{ring(o,k);drawPin(o,body(k))});machine(o,0,[],[])}
  }
  if(party&&!bch)for(const o of[-6.2,0,6.2])for(let j=0;j<16;j++){const z=3-j*len/16;if((j+(clock>>2))%4<1)for(const e of[-1,1])box(o+e*2.6,.045,z,.06,.012,.4,hue(j*.4+clock*.03),3)}
  if(!bch)box(0,6,END-2.2,cine()?18:30,12,.1,TH.wall,3);
  for(const l of bch?[]:NBS){
    {const dz=classic()&&girl.ready&&!cine()?13:4.4;gl.uniformMatrix4fv(uV,false,mul(V,T(0,0,dz)));neighbourReturn(l);gl.uniformMatrix4fv(uV,false,V)}
    machine(l.o,l.k||0,l.keep||[],l.pins);
    l.pins.forEach((p,i)=>{if(!p.gone&&!p.hit)ring(l.o,i)});
    if(!l.k)l.pins.forEach(p=>{if(!p.gone)drawPin(l.o,p)});
    if(l.wait<=0){const y=l.b.y;if(y<-92)l.f=(l.f||0)+n;else l.f=0;drawBall(l.o,l.b.x,y,l.col,l.f,(350-y)*K3/.31)}
  }
  // your lane
  if(hold){
    if(keep===null)keep=state?.players.find(p=>p.id===state.turn)?.standing||[];
    const k=200-hold;cues(pk,k);pk=k;
    let m=0;for(let i=0;i<10;i++)if(!keep.length||keep.includes(i))m|=1<<i;
    rackSet(k<100?'SWEEP':k<172?'RACKING':'IDLE_READY',m);
    if(k<44){mine.forEach(b=>step(b,n));separate(mine)}
    for(let i=0;i<10;i++)if((k<100?keep.includes(i):m>>i&1))ring(0,i);
    if(!k)mine.forEach((b,i)=>{const d=drama?.t,A=dramaOn()&&i===drama.i?.22*Math.sin(d*.11)*(1-d/150):0;
      drawPin(0,A?{...b,t:A,dx:Math.cos(d*.03),dy:Math.sin(d*.03)}:b)});
    (bch?BX.pinsetter:machine)(0,k,keep,k?mine:[]);
  }else{
    keep=null;pk=0;if(!bch)machine(0,0,[],[]);
    mine.forEach((b,i)=>{const o=shown[i+1];
      if(!frames){Object.assign(b,body(i,o[0]>-500));return}
      if(o[0]<=-500){b.gone=true;return}
      const vx=o[0]-b.x,vy=o[1]-b.y;b.x=o[0];b.y=o[1];
      if(o[2]&&!b.hit){const punch=1+.75*hardness();hitPin(b,vx*2*punch,vy*2*punch);chip(b,vx*punch,vy*punch)}
      step(b,n*(dramaOn()?.12:1));
      // a pin that stays up still shivers from the blow
      let rock=0,dir=i*2.1;
      if(dramaOn()&&i===drama.i&&!b.hit){const d=drama.t,left=1-d/DRAMA;
        if(classic()){ // rocks on the edge of its base, faster as it settles (or wider if it is about to go)
          rock=(drama.falls?.11+.16*d/DRAMA:.26*left*left)*Math.sin(d*.09+d*d*(drama.falls?-.00008:.00022));dir+=d*.008}
        else rock=.27*Math.sin(d*.1)*(.6+.4*Math.cos(d*.043))*Math.min(1,(DRAMA-d)/30)}
      else if(!classic()&&impact&&!b.hit)rock=.05*Math.exp(-impact.t/22)*Math.sin(impact.t*.6);
      drawPin(0,rock?{...b,t:rock,dx:Math.cos(dir),dy:Math.sin(dir),ox:classic()?Math.cos(dir)*Math.sin(rock)*.3:b.ox,oz:classic()?Math.sin(dir)*Math.sin(rock)*.3:b.oz}:b)});
    if(frames)separate(mine);
    if(!frames)mine.forEach(b=>drawPin(0,b));
    let m=0;mine.forEach((b,i)=>{if(!b.gone&&!b.hit)m|=1<<i;
    });
    for(let i=0;i<10;i++)if(m>>i&1)ring(0,i);
    rackSet(frames?'ROLLING':'IDLE_READY',m);
  }
  if(!bch)banners();
  if(classic()){bannerLamps();signs();
    // lamps down both sides of every lane, each with a soft pool of light on the floor
    for(const x of[-15.5,-9.3,-3.1,3.1,9.3,15.5])for(let z=3;z>END;z-=4.5){
      box(x,.035,z,.09,.05,1.1,[1,.86,.58],3);glow(DISC,mul(T(x,.02,z),S(.75,1,1.6)),[1,.86,.6],8,.32)}
  }
  if(bch)BX.lemur(hold?200-hold:0); // beach only: at rest beside the lane, sweeping while pins are set
  chipsDraw(n);if(bch)BX.drawSand(n);
  let inHand=false;window.girlHas=window.girlBusy=false;
  if(withGirl&&(mood||!cine()&&!dramaOn()&&!(rolling&&camZ<-1.2)&&!hold)){ // hidden once the camera has gone past her
    const want=wind>0?col:!frames&&!pending&&!hold&&!state?.over&&!away()&&!bare()&&who()?ballColor(who())||0:null;
    if(wind||want!==null||!frames&&!pending&&!hold)girlX=shown[0][0]>-500?shown[0][0]:100;
    const mine=state?.turn===me;
    const gw=BT?(bt<48?48-bt:0):wind,gf=BT?(bt>=48&&bt<78?78-bt:0):follow;
    const hand=girl.draw(V,WALK.on?{ballX:100,wind:0,follow:0,roam:{x:WALK.x,z:WALK.z,face:Math.PI-WALK.yaw}}:{ballX:girlX,wind:gw,follow:gw?0:gf,want:BT?(bt<48?BT.col:null):want,spot:c=>rackSpot(c,mine),instant:!mine,aim:phase==='ang'&&!!drag?.aiming,draw:drag?(drag.p||0)*(1-.3*Math.min(1,(drag.up||0)/.2)):0,mood,k:mk,time:180-emoteWait,now:clock,oz:window.girlZ||0});
    inHand=want!==null;
    window.girlBusy=girl.busy||!!BT;window.girlHas=girl.hasBall&&!girl.busy;
    window.girlBack=girl.back&&mine;if(!BT)heldNow=want;else if(bt<48)BT.from=[...hand];
    if(girl.hasBall&&!WALK.on){const id=girl.hand;
      put(BALL,mul(T(...hand),S(.3,.3,.3)),COLORS[id]?hex(COLORS[id]):[.17,.37,.78],10+(id||0));
      for(const h of girl.holes)put(BALL,mul(T(...hand.map((v,i)=>v+(h[i]-v)*.89)),S(.036,.036,.036)),[.015,.015,.02],3);
      const w=V[3]*hand[0]+V[7]*hand[1]+V[11]*hand[2]+V[15];
      window.heldBall=[100+100*(V[0]*hand[0]+V[4]*hand[1]+V[8]*hand[2]+V[12])/w,190-190*(V[1]*hand[0]+V[5]*hand[1]+V[9]*hand[2]+V[13])/w,190*Math.abs(V[5])*.3/w]}
    else window.heldBall=null
    if(!$('unlock').hidden)placeUnlock();
  }
  if(classic()&&WALK.on)dartsRoom();else if(classic()&&BT_K>.002)backRoom(BT?bt:0);
  const[bx,y]=shown[0];
  fallT=y<-92?fallT+n:0;
  if(curT>=0){curT+=n;if(curT>110||(rolling&&y>0))curT=-1}
  else if(rolling&&fallT&&bx>=20&&bx<=180&&hardness()){curT=0;curX=wx(bx);tone(60,.4,.3,'sine',.15,30)}
  if(!inHand&&!wind&&!hold&&(frames||pending||!held()&&!away()&&!bare())&&bx>-500){if(!(bch&&rolling&&y<-68))drawBall(0,bx,y,ballColor(who()),fallT,roll,!rolling);
    if(bch&&rolling&&y>-92)BX.trail(wx(bx),y);}
  if(bch){ // the moment the coconut reaches the end it flies off, in the same shot
    const[bx,y]=shown[0],fl=window.coconutFlight;
    if(rolling&&y>0)fl.reset();else if(rolling&&y<-68&&bx>-500)fl.launch(Math.max(-1.6,Math.min(1.6,wx(bx))),wz(y),state?.pw);
    else if(!rolling&&!ret)fl.reset()}
  {const thrower=frames?state?.by:pending?me:!hold&&!state?.over&&!away()&&!bare()?state?.turn:null,
    rival=state?.players.find(p=>p.id===state.turn&&p.id!==me)||state?.players.find(p=>p.id!==me);
  // the colour buttons follow my rack: newest returned ball first (left)
  if(PARK.me)[...$('balls').children].forEach((b,c)=>{const n=String(5-PARK.me.order.indexOf(c));if(b.style.order!==n)b.style.order=n});
  // mine stands on the right, the opponent's on the left
  const owner=ret?!!ret.mine:!thrower||thrower===me; // the beach has one chute, on the left
  for(const[x,mine]of bch?[[BX.CHUTE,owner]]:[[3.1,true],[-3.1,false]]){const u=mine?{id:me}:rival,out=[];
    if(classic()&&girl.ready&&!frames&&!pending){if(girl.hand!==null&&(state?.turn===me)===mine)out.push(girl.hand)}
    else if(u&&thrower&&(thrower===me)===mine)out.push(ballColor(u)||0);
    const near=classic()&&girl.ready&&!cine();if(near)gl.uniformMatrix4fv(uV,false,mul(V,T(0,0,PUSH)));
    returner(x,out,ret&&!!ret.mine===mine?ret:null,mine?'me':'them');if(near)gl.uniformMatrix4fv(uV,false,V)}}
  if(party&&!cheered)party_(word);cheered=party>0;
  if(rolling&&!threw)whoosh();threw=!!rolling;
  rumble(!!rolling&&!dramaOn()&&!impact&&shown[0][0]>-500&&shown[0][1]>-92,shown[0][0],shown[0][1]);
  if(state&&!frames&&!hold&&state.turn!==turnWas){turnWas=state.turn;if(turnWas===me&&!state.over)notes([880,1175],.12,.2,.1,'sine')} // your turn
  // overlay: aim arrows, hand, scoreboard, celebration
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,C.width,C.height);g.setTransform(K,0,0,K,0,0);
  if(mood&&mk>.8&&girl.face)moodFx(mood,girl.face,180-emoteWait);
  if(cine()){ // cinema frame only: no hand or scoreboard over the shot
    const fill=ret.t>=(classic()?124:150),cut=Math.max(0,1-(ret.t-(fill&&!beach()?(classic()?124:150):0))/14);
    if(cut){g.globalAlpha=cut;g.fillStyle='#05030c';g.fillRect(0,0,200,380);g.globalAlpha=1}
    g.fillStyle='#05030ce6';g.fillRect(0,0,200,48);g.fillRect(0,332,200,48);
    g.font='900 12px Bungee,system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#bae6fd';
    if(!classic())g.fillText((beach()?ret.t>=200:fill)?'BACK IN THE RACK':'BALL RETURN',100,30);drawParty();if(skippable()){g.font='600 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffc';beach()?skipPill(g):g.fillText('TAP TO SKIP ›',100,356)}return}
  if(!bch)weather();
  if(skippable()){g.font='600 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffc';beach()?skipPill(g):g.fillText('TAP TO SKIP ›',100,356)}
  if(phase==='ang')aimArrows();
  motionBlur(!!rolling);
  swing();
  if(!dramaOn()){g.save();g.translate(0,11);g.scale(1,.7);g.translate(0,-20);board();g.restore();}
  if(!bch)rackHud();
  if(dramaOn()){ // dark edges that beat with the heart, and cinema bars
    const k=Math.min(1,drama.t/20,(DRAMA-drama.t)/20),beat=Math.pow(Math.max(0,Math.sin(drama.t*(.16+.1*drama.t/DRAMA))),6),
      v=g.createRadialGradient(100,210,60-12*beat,100,210,230);
    v.addColorStop(0,'#0000');v.addColorStop(1,`rgba(${90*beat|0},0,8,${.9*k})`);g.fillStyle=v;g.fillRect(0,0,200,380);
    g.fillStyle='#000';g.fillRect(0,0,200,40*k);g.fillRect(0,380-40*k,200,40*k);
    g.fillStyle='#ffffff26';g.strokeStyle='#fffc';g.lineWidth=1;g.beginPath();g.roundRect(56,346,88,22,11);g.fill();g.stroke();
    g.fillStyle='#fff';g.font='700 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('TAP TO SKIP ›',100,357);
  }
  if(!dramaOn()){g.lineWidth=bch?2.4:1.5;g.strokeStyle=g.shadowColor=bch?'#d9a948':`hsl(${clock*3%360},100%,65%)`;g.shadowBlur=bch?3:12;g.strokeRect(2,11,196,48);g.shadowBlur=0}
  drawParty();
};
})();

// neon lane: a joystick that walks the bowler. Left/right moves the throwing spot, up/down only moves her.
{const pad=document.createElement('div'),knob=document.createElement('div');let jx=0,jy=0,id=null;
  pad.id='stick';pad.setAttribute('aria-label','Move');
  pad.style.cssText='position:fixed;width:92px;height:92px;border-radius:50%;background:#0d0a2488;border:2px solid #00f0ffaa;touch-action:none;z-index:4;display:none';
  knob.style.cssText='position:absolute;left:25px;top:25px;width:38px;height:38px;border-radius:50%;background:#ff3fc8cc;border:2px solid #fff';
  pad.append(knob);document.body.append(pad);
  const move=e=>{const r=pad.getBoundingClientRect();let X=(e.clientX-r.left-46)/32,Y=(e.clientY-r.top-46)/32;const d=Math.max(1,Math.hypot(X,Y));jx=X/d;jy=Y/d;knob.style.transform=`translate(${jx*26}px,${jy*26}px)`};
  const stop=()=>{id=null;jx=jy=0;knob.style.transform=''};
  pad.onpointerdown=e=>{e.preventDefault();e.stopPropagation();id=e.pointerId;try{pad.setPointerCapture(id)}catch{}
    if(phase==='idle'){phase='pos';t=0;hold=party=0;reset();drop=0}
    if(phase==='pos')window.manual=true;
    move(e)};
  pad.onpointermove=e=>{if(e.pointerId===id)move(e)};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=stop;
  // anything laid over the lane (a menu, the shop, the lane picker) hides the stick
  const covered=()=>{const c=$('c').getBoundingClientRect(),was=pad.style.display;pad.style.display='none';
    const top=document.elementFromPoint(c.left+56,c.bottom-144);pad.style.display=was;return !!top&&top!==$('c')};
  setInterval(()=>{
    const on=!cine()&&!$('game').hidden&&$('theme').value==='classic'&&!!window.girlOn&&!!canAct()&&!state?.picking&&!wind&&!hold&&!emoteWait&&!!window.girlHas&&!drag&&!covered();
    pad.style.display=on?'block':'none';
    if(frames||pending||hold){window.manual=false}
    if(state?.over||$('game').hidden)window.girlZ=0;
    if(!on){stop();return}
    const c=$('c').getBoundingClientRect();pad.style.left=c.left+10+'px';pad.style.top=c.bottom-190+'px';
    if(id===null)return;
    window.girlZ=Math.max(-.9,Math.min(1.1,(window.girlZ||0)+jy*.025));
    if(Math.abs(jx)>.04&&phase==='pos'){window.manual=true;x=Math.max(35,Math.min(165,x+jx*1.1));shown[0]=[x,350,0]}
  },16);
}

// Extras: Georgian language, computer levels, two players on one phone, coin shop, tutorial, ball trails.
let botLevel='medium';
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
async function ensureLogin(){
  if(token)return;
  const access=await window.googleToken?.();
  const u=await api('login',{name:$('name').value,key:store.get('key'),access});token=u.token;me=u.id;store.set('key',u.key);
}
// ---------- language ----------
const lang=store.get('lang')||(navigator.language?.startsWith('ka')?'ka':'en');
const KA={'Your name':'შენი სახელი','Choose your character':'აირჩიე პერსონაჟი','Second player name':'მეორე მოთამაშის სახელი','♂ Male':'♂ კაცი','♀ Female':'♀ ქალი','Light':'ღია','Medium':'საშუალო','Tan':'შავგვრემანი','Dark':'მუქი',
'Right hand':'მარჯვენა','Left hand':'მარცხენა','Glove':'ხელით','Ball only':'მხოლოდ ბურთი','10 rounds':'10 რაუნდი','5 rounds':'5 რაუნდი','1 round (quick game)':'1 რაუნდი (სწრაფი)',
'Play with computer':'კომპიუტერთან თამაში','Play with friends':'მეგობრებთან თამაში','Two players, one phone':'ორი ერთ ტელეფონზე','Start':'დაწყება','Create private room':'ოთახის შექმნა','Play with anyone':'ვინმესთან თამაში','Room code':'ოთახის კოდი','Join':'შესვლა',
'Computer level':'კომპიუტერის დონე','Easy':'მარტივი','Normal':'საშუალო','Hard':'რთული','Shop':'მაღაზია','How to play':'როგორ ვითამაშო','Close':'დახურვა','Buy':'ყიდვა','Use':'არჩევა','In use':'არჩეულია',
'Gold sparks':'ოქროს ნაპერწკლები','Ice mist':'ყინულის ორთქლი','Neon light':'ნეონის ნათება','Fire trail':'ცეცხლის კვალი','No trail':'კვალის გარეშე','Next':'შემდეგი','Got it':'გასაგებია',
'Aim':'დამიზნება','Tap the lane, then tap again to lock the ball.':'შეეხე ბილიკს, მერე კიდევ ერთხელ, რომ ბურთი დაფიქსირდეს.','Throw':'სროლა','Pull your finger down, then push up fast.':'ჩამოსწიე თითი ქვემოთ და სწრაფად აასრიალე ზემოთ.','Hook':'დატრიალება','Curve your finger as you push up: the ball hooks the way the curve ends.':'აასრიალებისას თითი რკალად მოხარე: ბურთი იქით მოუხვევს, საითაც რკალის ბოლოა.','Coins':'მონეტები','Finish games to earn coins and buy ball trails.':'დაასრულე თამაშები, დააგროვე მონეტები და იყიდე ბურთის კვალი.',
'‹ Menu':'‹ მენიუ','Room:':'ოთახი:','Invite':'მოწვევა','Chat':'ჩატი','Stats':'სტატისტიკა','Players':'მოთამაშეები','Last throws':'ბოლო სროლები','Top players':'საუკეთესოები','Change lane':'ბილიკის შეცვლა','Sound: On':'ხმა: ჩართ.','Sound: Off':'ხმა: გამორთ.','Music: On':'მუსიკა: ჩართ.','Music: Off':'მუსიკა: გამორთ.','Next song':'შემდეგი სიმღერა',
'Choose the lane':'აირჩიე ბილიკი','Tap a lane to start':'შეეხე ბილიკს დასაწყებად','‹ Back to menu':'‹ მენიუში დაბრუნება','Classic':'კლასიკური','New Year':'საახალწლო','Space':'კოსმოსი','Neon city':'ნეონის ქალაქი',
'↺ Change position':'↺ პოზიციის შეცვლა','Waiting':'მოლოდინი','Rolling…':'ბურთი გორავს…','Game over':'თამაში დასრულდა','Your ball is coming back…':'ბურთი ბრუნდება…','Tap a ball to pick it up':'აიღე ბურთი','Pick a colour, then tap the lane':'აირჩიე ფერი და შეეხე ბილიკს','Tap to lock the ball':'შეეხე ბურთის დასაფიქსირებლად','Pull back, push up and curve your finger to hook':'ჩამოსწიე, აასრიალე და მოსახვევად თითი რკალად მოხარე',
'Play again':'თავიდან თამაში','Exit to main menu':'მთავარ მენიუში','You win! 🏆':'შენ მოიგე! 🏆','It’s a draw! 🤝':'ფრეა! 🤝','Waiting for friend…':'ველოდებით მეგობარს…','Connecting…':'იტვირთება…','Not enough coins.':'მონეტები არ გყოფნის.','No room with that code.':'ასეთი ოთახი არ არის.','That room is full.':'ოთახი სავსეა.','Computer':'კომპიუტერი',
'● LIVE':'● LIVE','LANE 7':'ბილიკი 7','ROLLING…':'გორავს…','TAP TO SKIP ›':'გამოტოვება ›','SETTING PINS / RACKING':'კეგლები ეწყობა','BALL RETURN':'ბურთის დაბრუნება','BACK IN THE RACK':'თაროზე დაბრუნდა',
'STRIKE!':'სტრაიკი!','SPARE!':'სფეარი!','SUPER SPARE!':'სუპერ სფეარი!','TURKEY!':'სამი სტრაიკი!','GUTTER…':'ღარში…','GUTTER':'ღარში','WOW!':'ვაუ!','AMAZING!':'საოცარია!','OOPS…':'უი…','OH NO…':'ვაიმე…',
'Pull ':'მოქაჩვა ','SUPERNOVA BLAST x2':'სუპერნოვა','LIGHTNING BOOST':'ელვის აჩქარება','INFERNO BLAST x2':'ინფერნო','MAGMA SHOCKWAVE':'მაგმის ტალღა','VORTEX MAGNET':'მაგნიტი','EMERALD SURGE x2':'ზურმუხტის ძალა','LUCKY JACKPOT x3':'იღბლიანი ჯეკპოტი','SOLAR FLARE':'მზის ანთება','PHANTOM CURVE':'ფანტომი','SHADOW PIERCE':'ჩრდილი','LASER RICOCHET':'ლაზერი','NEON CHAIN x2':'ნეონის ჯაჭვი'};
const RULES=[[/^(.*) is getting ready…$/,'$1 ემზადება…'],[/^(.*) is choosing…$/,'$1 ირჩევს…'],[/^(.*) wins! 🏆$/,'$1 იგებს! 🏆'],[/^(.*) wants to play again$/,'$1 თავიდან თამაშს ითხოვს'],[/^Lane: (.*)$/,(m,a)=>'ბილიკი: '+(KA[a]||a)],[/^Chat \((\d+)\)$/,'ჩატი ($1)'],[/^Graphics: (High|Low)(.*)$/,(m,a,b)=>'გრაფიკა: '+(a==='High'?'მაღალი':'დაბალი')+b],
[/^(.*) \(you\)(.*)$/,'$1 (შენ)$2'],[/^(.*): (\d+) pins$/,'$1: $2 კეგლი'],[/^(.*) · 🍀 (\d+) coins$/,'$1 · 🍀 $2 მონეტა'],[/^PINS: (.*) READY$/,'კეგლი: $1'],[/^SPARE: (\d+) LEFT$/,'დარჩა: $1'],[/^(.*)WINS (\d+)$/,'$1იგებს $2'],[/^FINAL (\d+)$/,'შედეგი $1'],[/^DRAW (\d+)$/,'ფრე $1'],[/^(↶|↷) Hook (.*)Speed (.*)$/,'$1 დატრიალება $2სიჩქარე $3'],[/^Speed (.*)$/,'სიჩქარე $1'],[/^Pull (.*)$/,'მოქაჩვა $1']];
function tr(s){
  if(lang!=='ka'||typeof s!=='string'||!s)return s;
  const key=s.trim();if(Object.hasOwn(KA,s))return KA[s];if(Object.hasOwn(KA,key))return s.replace(key,KA[key]);
  for(const[re,to]of RULES)if(re.test(s))return s.replace(re,to);
  return s;
}
if(lang==='ka'){
  for(const k of['fillText','strokeText','measureText']){const old=CanvasRenderingContext2D.prototype[k];CanvasRenderingContext2D.prototype[k]=function(s,...r){return old.call(this,tr(s),...r)}}
  const walk=n=>{
    if(n.nodeType===3){if(n.parentElement?.closest('script,style,#chatlog'))return;const v=tr(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;return}
    if(n.nodeType!==1)return;if(n.placeholder)n.placeholder=tr(n.placeholder);n.childNodes.forEach(walk)};
  new MutationObserver(list=>list.forEach(m=>m.type==='characterData'?walk(m.target):m.addedNodes.forEach(walk))).observe(document.body,{subtree:true,childList:true,characterData:true});
  queueMicrotask(()=>walk(document.body));
}
// ---------- lobby ----------
const el=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
document.head.append(el('style',{textContent:`
.xrow{display:flex;gap:6px;margin-top:10px}.xrow button{flex:1;margin:0;background:#242b47;color:#fff;border:1px solid #4a5478;border-radius:12px}
#lobby #local{background:#178f7a;box-shadow:0 5px 0 #0d5a4c}#levels small{align-self:center;color:#aab3d4;padding:0 4px}
.sheet{position:fixed;inset:0;z-index:60;background:#0a0d1ef2;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center}
.sheet>*{width:min(320px,100%)}.sheet button{margin:0;background:#242b47;color:#fff;border:1px solid #4a5478;border-radius:12px;padding:11px}
.sheet .item{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#161b36;border-radius:12px;padding:8px 12px}.sheet .main{background:#e8347c;border-color:#e8347c;font-weight:700}`}));
const lobby=$('lobby');
lobby.prepend(el('div',{className:'xrow'},el('button',{id:'langbtn',type:'button',textContent:lang==='ka'?'English':'ქართული',onclick:()=>{store.set('lang',lang==='ka'?'en':'ka');location.reload()}})));
const levels=el('div',{className:'chips',id:'levels'},el('small',{textContent:'Computer level'}));
for(const[v,label]of[['easy','Easy'],['medium','Normal'],['hard','Hard']]){
  const b=el('button',{type:'button',textContent:label,onclick:()=>{botLevel=v;store.set('level',v);mark()}});b.dataset.v=v;levels.append(b)}
const mark=()=>levels.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===botLevel));
botLevel=store.get('level')||'medium';mark();$('solo').before(levels);
const name2=el('input',{id:'name2',maxLength:12,placeholder:'Second player name'});
const two=el('div',{id:'two',hidden:true},name2,el('button',{className:'big',id:'startlocal',type:'button',textContent:'Start',onclick:()=>enter({local:true,name2:name2.value,key2:friendKey(name2.value)})}));
const localBtn=el('button',{className:'big',id:'local',type:'button',textContent:'Two players, one phone',onclick:()=>two.hidden=!two.hidden});
$('online').after(localBtn,two);
two.after(el('div',{className:'xrow'},el('button',{id:'shopbtn',type:'button',textContent:'Shop',onclick:()=>openShop()}),el('button',{id:'helpbtn',type:'button',textContent:'How to play',onclick:()=>tutorial()})));
if(lang==='ka')document.head.append(el('style',{textContent:'#game>.row:first-child{font-size:13px;gap:4px}#game>.row:first-child button{font-size:12px;padding:6px 7px;white-space:nowrap}#game>.row:first-child span{white-space:nowrap}'}));
// ---------- the center: one hall with the lounge, billiards and darts ----------
two.after(el('button',{className:'big',id:'centerbtn',type:'button',textContent:lang==='ka'?'🛗 გასართობი ცენტრი':'🛗 Fun center',
  onclick:()=>location.href='/center.html?ch='+window.myChar()}));
// ---------- characters ----------
const hallMode=parent!==window&&new URLSearchParams(location.search).get('hall'); // opened from inside the center
// tapping Male or Female opens that choice's characters, each with a photo
const CHARS={m:['boy'],f:['girl','girl2','girl3']},chosen={};
for(const g in CHARS){const v=store.get('char-'+g);chosen[g]=CHARS[g].includes(v)?v:CHARS[g][0]}
window.myChar=()=>chosen[$('gender').value];
const genderChips=[...$('gender').previousElementSibling.children]; // in the order of the options: m, f
const faces=genderChips.map((b,i)=>{const img=el('img',{alt:''});img.style.cssText='width:28px;height:28px;border-radius:50%;object-fit:cover;object-position:50% 0;vertical-align:middle;margin-right:6px';
  b.prepend(img);b.addEventListener('click',()=>pickChar([...$('gender').options][i].value));return img});
const showFaces=()=>faces.forEach((img,i)=>img.src='/char-'+chosen[[...$('gender').options][i].value]+'.webp');
showFaces();
function pickChar(g){
  document.querySelector('#chars')?.remove();
  const sheet=el('div',{className:'sheet',id:'chars',onclick:e=>{if(e.target===sheet)sheet.remove()}},el('h3',{textContent:'Choose your character'}));
  const row=el('div',{});row.style.cssText='display:flex;gap:10px;justify-content:center;width:min(420px,100%)';
  for(const c of CHARS[g]){
    const b=el('button',{type:'button',onclick:()=>{chosen[g]=c;store.set('char-'+g,c);showFaces();sheet.remove()}},el('img',{src:'/char-'+c+'.webp',alt:c}));
    b.style.cssText='flex:1;max-width:200px;padding:4px;border:3px solid '+(chosen[g]===c?'#35c8ff':'#363f63')+';border-radius:16px;overflow:hidden';
    b.firstChild.style.cssText='width:100%;display:block;border-radius:11px';b.setAttribute('aria-pressed',chosen[g]===c);row.append(b)}
  sheet.append(row,el('button',{type:'button',textContent:'Close',onclick:()=>sheet.remove()}));
  document.body.append(sheet);
}
// ---------- shop ----------
const ITEMS=[['','No trail'],['gold','Gold sparks'],['ice','Ice mist'],['rainbow','Neon light'],['fire','Fire trail']];
// everyone who has played on this phone has their own saved wallet
const friends=()=>{try{return JSON.parse(store.get('friends'))||{}}catch{return{}}};
function friendKey(name){const f=friends(),n=name.trim().slice(0,12)||'Player 2';if(!Object.hasOwn(f,n)){f[n]=crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));store.set('friends',JSON.stringify(f))}return f[n]}
async function openShop(player=''){
  let w,as={};
  try{await ensureLogin();
    if(player)as={token:(await api('login',{name:player,key:friends()[player]})).token};
    w=await api('shop',{...as})}catch{return}
  document.querySelector('#shop')?.remove();
  const sheet=el('div',{className:'sheet',id:'shop'},el('h3',{textContent:'Shop'}));
  const names=Object.keys(friends());
  if(names.length){const tabs=el('div',{id:'who'});tabs.style.cssText='display:flex;gap:6px;justify-content:center;flex-wrap:wrap';
    for(const n of['',...names]){const t=el('button',{type:'button',textContent:n||$('name').value||'Me',onclick:()=>openShop(n)});if(n===player)t.style.borderColor='#ffd24a';tabs.append(t)}sheet.append(tabs)}
  sheet.append(el('div',{textContent:'🪙 '+w.coins}));
  const note=el('div',{id:'shopnote'});note.style.color='#ffd24a';
  for(const[id,label]of ITEMS){
    const has=!id||w.owned.includes(id),on=w.trail===id;
    const b=el('button',{type:'button',disabled:on,onclick:async()=>{try{await api('shop',{...as,...(has?{equip:id}:{buy:id})});openShop(player)}catch(e){note.textContent=e}}});
    b.dataset.item=id;b.append(el('span',{textContent:on?'In use':has?'Use':'Buy'}),has?'':' · 🪙 '+w.prices[id]);
    sheet.append(el('div',{className:'item'},el('span',{textContent:label}),b));
  }
  const T=(ka,en)=>lang==='ka'?ka:en;
  if(w.daily)sheet.append(el('button',{type:'button',className:'main',textContent:T('🎁 დღის ბონუსი','🎁 Daily bonus'),onclick:async()=>{try{await api('shop',{...as,daily:true});openShop(player)}catch(e){note.textContent=e}}}));
  sheet.append(el('h3',{textContent:T('მიღწევები','Achievements')}));
  for(const[id,ka,en,c]of[['strike','პირველი სტრაიკი','First strike',10],['turkey','სამი სტრაიკი ზედიზედ','Three strikes in a row',30],['hard','რთული კომპიუტერის დამარცხება','Beat the hard computer',50],['games10','10 თამაში','Play 10 games',40]])
    sheet.append(el('div',{className:'item'},el('span',{textContent:T(ka,en)}),el('span',{textContent:w.ach.includes(id)?'✅':'🪙 '+c})));
  sheet.style.overflowY='auto';
  sheet.append(note,el('button',{type:'button',className:'main',textContent:'Close',onclick:()=>sheet.remove()}));
  document.body.append(sheet);
}
// ---------- daily gift: pops up as soon as the game opens ----------
async function dailyPopup(){
  if(hallMode)return;
  let w;try{await ensureLogin();w=await api('shop',{})}catch{return}
  if(hallMode||!w.daily||document.querySelector('#daily'))return;
  const T=(ka,en)=>lang==='ka'?ka:en,now=Math.min(w.streak,6),gift=d=>10+2*(d-1);
  const days=el('div',{});days.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:6px';
  for(let d=1;d<=6;d++){const c=el('div',{},el('div',{textContent:T('დღე ','Day ')+d+(d===6?'+':'')}),el('b',{textContent:d<now?'✅':'🪙 '+gift(d)}));
    c.style.cssText='background:#161b36;border-radius:12px;padding:10px 4px;border:2px solid '+(d===now?'#ffd24a':'transparent');days.append(c)}
  const note=el('div',{});note.style.color='#ffd24a';
  const take=el('button',{type:'button',className:'main',textContent:T('აღება · ','Claim · ')+'🪙 '+gift(now),onclick:async()=>{
    take.disabled=true;
    try{const r=await api('shop',{daily:true});take.textContent='✅ 🪙 '+r.coins;setTimeout(()=>sheet.remove(),900)}
    catch(e){take.disabled=false;note.textContent=e}}});
  const sheet=el('div',{className:'sheet',id:'daily'},el('h3',{textContent:T('🎁 დღის საჩუქარი','🎁 Daily gift')}),days,take,note,
    el('button',{type:'button',textContent:T('მოგვიანებით','Later'),onclick:()=>sheet.remove()}));
  document.body.append(sheet);
}
addEventListener('load',dailyPopup);
// ---------- tutorial ----------
const STEPS=[['👆','Aim','Tap the lane, then tap again to lock the ball.'],['🎳','Throw','Pull your finger down, then push up fast.'],['↷','Hook','Curve your finger as you push up: the ball hooks the way the curve ends.'],['🪙','Coins','Finish games to earn coins and buy ball trails.']];
function tutorial(i=0){
  document.querySelector('#tut')?.remove();store.set('tut','1');
  const[icon,title,text]=STEPS[i],last=i===STEPS.length-1;
  const sheet=el('div',{className:'sheet',id:'tut'},el('div',{textContent:icon}),el('h3',{textContent:title}),el('p',{textContent:text}),el('div',{textContent:(i+1)+' / '+STEPS.length}),
    el('button',{type:'button',className:'main',textContent:last?'Got it':'Next',onclick:()=>last?sheet.remove():tutorial(i+1)}));
  sheet.firstChild.style.fontSize='56px';document.body.append(sheet);
}
// ---------- two players on one phone: the phone belongs to whoever's turn it is ----------
const picks={};
setInterval(()=>{
  if(!state?.local||state.over||frames||pending||hold||ret||emoteWait||me===state.turn)return;
  picks[me]=col;me=state.turn;col=picks[me]??1;empty=false;handCache={};
  [...$('balls').children].forEach((b,n)=>b.setAttribute('aria-pressed',n===col));render();
},60);
// ---------- bought trails: light on the lane plus sparks, mist or flames ----------
const STYLE={'':null,gold:{core:'255,236,160',glow:'255,170,20'},ice:{core:'235,252,255',glow:'90,190,255'},rainbow:{core:'255,255,255',glow:null},fire:{core:'255,230,150',glow:'255,80,0'}};
const sprites={};
function sprite(rgb){
  if(!sprites[rgb]){const c=el('canvas',{width:64,height:64}),q=c.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,`rgba(${rgb},1)`);r.addColorStop(.35,`rgba(${rgb},.45)`);r.addColorStop(1,`rgba(${rgb},0)`);q.fillStyle=r;q.fillRect(0,0,64,64);sprites[rgb]=c}
  return sprites[rgb];
}
const blob=(rgb,x,y,r,a)=>{g.globalAlpha=Math.max(0,Math.min(1,a));g.drawImage(sprite(rgb),x-r,y-r,r*2,r*2)};
let lanePath=[],bits2=[],kind='',was=0;
const R2=()=>Math.random()-.5;
const plain=draw;
draw=function(){
  plain();
  const moving=(frames||pending)&&!wind,[x,y]=shown[0],steps=Math.min(4,clock-was);was=clock;
  if(moving)kind=who()?.trail||'';
  if(!STYLE[kind]){lanePath=[];bits2=[];return} // no bought trail: nothing extra around the ball
  if(moving&&x>-500&&y>-92){
    lanePath.push({x,y,t:clock});
    const[X,Y,s]=P(x,y),z=Math.min(1.6,Math.max(.8,s));
    for(let i=0;i<(kind?(low?1:3):0);i++){
      const b={x:X+R2()*14*z,y:Y-Math.random()*16*z,vx:R2()*.5,vy:0,s:z,t:0,kind};
      if(kind==='gold'){b.vx=R2()*2.4;b.vy=-Math.random()*1.8;b.g=.09;b.life=30}
      if(kind==='ice'){b.vy=-.08;b.life=55;b.g=0}
      if(kind==='rainbow'){b.vy=-.2;b.life=30;b.g=0;b.h=clock*5+i*25}
      if(kind==='fire'){b.vy=-.5-Math.random();b.life=26;b.g=-.02}
      bits2.push(b);
    }
  }
  lanePath=lanePath.filter(p=>clock-p.t<70);
  if(!lanePath.length&&!bits2.length){spotlight(moving);return}
  const st=STYLE[kind];
  g.save();g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round';
  for(let i=1;i<lanePath.length;i++){ // the light stays on the lane, so the curve of a hook is easy to follow
    const a=lanePath[i-1],b=lanePath[i],[X1,Y1]=P(a.x,a.y),[X2,Y2,s]=P(b.x,b.y),k=1-(clock-b.t)/70,w=Math.min(1.2,Math.max(.8,s)),s1=P(a.x,a.y)[2];
    if(!(s>0&&s<2.5&&s1>0&&s1<2.5))continue; // points beside the camera would project as huge beams
    const glow=st.glow?`rgb(${st.glow})`:`hsl(${(b.t*7)%360},100%,55%)`;
    for(const[width,color,al]of[[13,glow,.12],[6,glow,.3],[1.8,`rgb(${st.core})`,.8]]){g.globalAlpha=al*k;g.strokeStyle=color;g.lineWidth=width*w*(.35+.65*k);g.beginPath();g.moveTo(X1,Y1);g.lineTo(X2,Y2);g.stroke()}
  }
  bits2.forEach(b=>{
    for(let i=0;i<steps;i++){b.t++;b.vy+=b.g;b.x+=b.vx;b.y+=b.vy}
    const k=Math.max(0,1-b.t/b.life);
    if(b.kind==='gold'){g.globalAlpha=k;g.strokeStyle='#ffd45a';g.lineWidth=.9*b.s*k+.3;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*3,b.y-b.vy*3);g.stroke();blob('255,190,40',b.x,b.y,3.5*b.s,k*.8)}
    if(b.kind==='ice'){blob('170,220,255',b.x,b.y,(5+b.t*.28)*b.s,k*.22);if(b.t%9<3)blob('255,255,255',b.x+R2()*6,b.y+R2()*6,1.6*b.s,k)}
    if(b.kind==='rainbow'){const c=['255,60,90','255,170,30','80,255,110','40,190,255','180,80,255'][Math.floor(b.h/72)%5];blob(c,b.x,b.y,4*b.s,k*.7)}
    if(b.kind==='fire')blob(k>.65?'255,225,120':k>.3?'255,110,10':'150,30,10',b.x,b.y,(4+6*k)*b.s,k*.85);
  });
  bits2=bits2.filter(b=>b.t<b.life);
  g.restore();
  spotlight(moving);
};
// fade every effect out from under the rolling ball, so the real ball shows as it is
function spotlight(moving){
  if(!moving||!ballScreen)return;
  const[X,Y,r]=ballScreen,h=g.createRadialGradient(X,Y,r,X,Y,r*1.3);h.addColorStop(0,'#000');h.addColorStop(1,'#0000');
  g.save();g.globalCompositeOperation='destination-out';g.fillStyle=h;g.beginPath();g.arc(X,Y,r*1.3,0,7);g.fill();g.restore();
}
addEventListener('message',e=>{if(hallMode&&e.origin===location.origin&&e.source===parent&&Number.isFinite(e.data?.hallBack))window.hallBack=e.data.hallBack});
// ---------- opened from the center: straight onto the lanes, and back to the hall from the Menu button ----------
if(hallMode){
  const q=new URLSearchParams(location.search),ch=q.get('ch'),tell=d=>parent.postMessage(d,location.origin);
  const hide=document.head.appendChild(el('style',{textContent:'#lobby{visibility:hidden}'}));
  addEventListener('load',async()=>{
    const g=ch==='boy'?'m':'f';$('gender').value=g;if(CHARS[g].includes(ch))chosen[g]=ch;
    try{
      await enter(hallMode==='join'?{code:q.get('room')}:hallMode==='solo'?{bot:true}:{});
      $('back').addEventListener('click',()=>tell({hall:'close'}));
      // from the center the classic lane opens at once, without the lane picker
      if(hallMode==='solo'){let tries=0;const pick=setInterval(()=>{if(state?.picking){clearInterval(pick);api('pick',{theme:'classic'}).then(()=>setTimeout(()=>tell({hall:'ready'}),600)).catch(()=>{})}else if(++tries>50)clearInterval(pick)},200)}
      if(hallMode==='create'){const wait=setInterval(()=>{if(state?.code){clearInterval(wait);tell({hall:'room',code:state.code})}},300)}
      hide.remove();
    }catch(e){tell({hall:'close',error:String(e.message||e)})}
  });
}

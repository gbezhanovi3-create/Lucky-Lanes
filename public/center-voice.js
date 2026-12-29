// Voice talk on a floor. Phones connect to each other directly (WebRTC). Nothing is recorded.
(()=>{
const{T,post,say,people,hidden,chat,chatBtn}=Center;
let stream=null,rtc=null,micOn=false,starting=false;
const peers=new Map(); // id -> {pc, audio}
const micBtn=el('button',{type:'button'}),offBtn=el('button',{type:'button',textContent:T('✕ ხმა','✕ Voice'),hidden:true,onclick:()=>stop()});
const names=el('div',{className:'cquick'});
chatBtn.after(micBtn,offBtn);chat.querySelector('form').before(names);
const inside=el('button',{type:'button',onclick:()=>micBtn.click()});names.before(inside);
function label(){
  const s=!stream?T('🎙️ ხმა','🎙️ Voice'):micOn?T('🎙️ ჩართულია','🎙️ Mic on'):T('🔇 დადუმებული','🔇 Muted');
  micBtn.textContent=inside.textContent=s;offBtn.hidden=!stream;
  micBtn.style.background=stream&&micOn?'#178f7a':'';
}
micBtn.onclick=async()=>{
  if(stream){micOn=!micOn;stream.getAudioTracks().forEach(t=>t.enabled=micOn);label();return}
  if(starting)return;starting=true;
  try{
    if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw T('ამ ბრაუზერში ხმა არ მუშაობს (საჭიროა https)','Voice needs https and a newer browser');
    try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
    catch{throw T('მიკროფონის ნებართვა არ არის','Microphone permission was not given')}
    if(Center.root.hidden){stop();return}
    micOn=true;label();await join();
  }catch(e){stop();say(e)}
  finally{starting=false}
};
// enter the floor's voice group: the newcomer calls everyone already in it
async function join(){
  const r=await post('cVoice',{on:true});rtc=r.rtc;
  for(const id of r.peers){
    const pc=link(id);
    await pc.setLocalDescription(await pc.createOffer());await send(id,pc);
  }
  list();
}
function link(id){
  drop(id);
  const pc=new RTCPeerConnection(rtc),audio=new Audio(),p={pc,audio};peers.set(id,p);
  audio.autoplay=true;audio.muted=hidden.has(id);
  stream.getTracks().forEach(t=>pc.addTrack(t,stream));
  pc.ontrack=e=>{audio.srcObject=e.streams[0];audio.play().catch(()=>{})};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')say((people.get(id)?.name||'')+T(' — ხმა ვერ დაუკავშირდა',' — voice could not connect'))};
  return pc;
}
// send the whole description once the network addresses are in it
async function send(to,pc){
  if(pc.iceGatheringState!=='complete')await new Promise(ok=>{const done=()=>{if(pc.iceGatheringState==='complete')ok()};pc.addEventListener('icegatheringstatechange',done);setTimeout(ok,2500)});
  if(pc.signalingState==='closed')return;
  await post('cSignal',{to,type:pc.localDescription.type,sdp:pc.localDescription.sdp});
}
async function signal({from,type,sdp}){
  try{
    if(!stream)return;
    if(type==='offer'){
      if(!rtc)return;
      const pc=link(from);await pc.setRemoteDescription({type,sdp});
      await pc.setLocalDescription(await pc.createAnswer());await send(from,pc);
    }else await peers.get(from)?.pc.setRemoteDescription({type,sdp});
  }catch(e){console.warn('voice',e)}
}
function drop(id){const p=peers.get(id);if(!p)return;p.pc.close();p.audio.srcObject=null;peers.delete(id)}
function list(){
  names.replaceChildren(...[...people.values()].filter(p=>p.id!==Center.me&&(p.voice||hidden.has(p.id))).map(p=>{
    const off=hidden.has(p.id);
    return el('button',{type:'button',textContent:(off?'🔇 ':'🔊 ')+p.name,onclick:()=>{off?hidden.delete(p.id):hidden.add(p.id);const a=peers.get(p.id)?.audio;if(a)a.muted=!off;list()}})}));
}
const reset=()=>[...peers.keys()].forEach(drop);
function stop(){
  const was=stream;reset();stream?.getTracks().forEach(t=>t.stop());stream=null;micOn=false;label();
  if(was&&!Center.root.hidden)post('cVoice',{on:false}).catch(()=>{});
}
label();
Center.voice={signal,drop,list,reset,stop,
  ready(){list();if(stream)join().catch(e=>{stop();say(e)})}, // after a lift ride, rejoin on the new floor
  debug:()=>[...peers.values()].map(p=>p.pc)};
})();

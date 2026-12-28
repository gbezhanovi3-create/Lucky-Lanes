// Sign in with Google (through Supabase), so coins and best score follow the player to any phone.
(()=>{
  const T=(ka,en)=>lang==='ka'?ka:en;
  const btn=el('button',{id:'google',type:'button',hidden:true});
  $('lobby').append(el('div',{className:'xrow'},btn));
  async function start(){
    const c=await(await fetch('/config')).json();
    if(!c.url)return null;
    await new Promise((ok,no)=>document.head.append(el('script',{src:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',onload:ok,onerror:no})));
    const sb=supabase.createClient(c.url,c.key);
    const{data}=await sb.auth.getSession();
    btn.hidden=false;
    if(data.session){
      btn.textContent=T('✅ შესული ხარ · გამოსვლა','✅ Signed in · Sign out');
      btn.onclick=async()=>{await sb.auth.signOut();location.reload()};
    }else{
      btn.textContent=T('Google-ით შესვლა (ქულები შეინახება)','Sign in with Google (save progress)');
      btn.onclick=()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}});
    }
    return sb;
  }
  const ready=start().catch(()=>null);
  // the game never waits more than a few seconds for this
  window.googleToken=async()=>{
    const sb=await Promise.race([ready,new Promise(ok=>setTimeout(()=>ok(null),5000))]);
    return sb?(await sb.auth.getSession()).data.session?.access_token:undefined;
  };
})();

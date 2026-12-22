(() => {
 const files=new Set(["media29/m1.png","media29/m2.jpg"]);
 const cache=new Map();
 async function read(key,low=false){
   const response=await fetch(new URL(key,document.baseURI),{credentials:'omit',priority:low?'low':'auto'});
   if(!response.ok)throw Error('image');
   const bytes=new Uint8Array(await response.arrayBuffer());
   let raw='';
   for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
   return btoa(raw);
 }
 /* AMM42 START */
 const variants42={"media29/m1.png":{"next":"media29/m2.jpg","small":"gallery42/cb669a99d73840c0c7bb4a7696861b799d051e55-475-1.webp","large":"gallery42/cb669a99d73840c0c7bb4a7696861b799d051e55-475-1.webp"},"media29/m2.jpg":{"next":"","small":"","large":""}},seen42=new Set(),cache42=new Map();
 let timer42;
 function choose42(key){
  const m=variants42[key];
  if(!m||seen42.has(key))return key;
  return ((window.innerWidth<=760||navigator.connection?.saveData)?m.small:m.large)||key
 }
 function load42(path,low=false){
  if(cache42.has(path))return cache42.get(path);
  const job=read(path,low).catch(()=>{if(cache42.get(path)===job)cache42.delete(path);return ''});
  cache42.set(path,job);
  while(cache42.size>5)cache42.delete(cache42.keys().next().value);
  return job
 }
 window.ammThumbRead=async key=>{
  if(!files.has(key))return '';
  const path=choose42(key);seen42.add(key);
  let result=await load42(path);
  if(!result&&path!==key)result=await load42(key);
  if(!result&&path===key&&variants42[key]){
   const m=variants42[key],alt=m.large||m.small;
   if(alt)result=await load42(alt)
  }
  const next=variants42[key]?.next;
  clearTimeout(timer42);
  if(result&&next&&files.has(next))timer42=setTimeout(()=>{
   const n=navigator.connection;
   if(document.hidden||n?.saveData||['slow-2g','2g','3g'].includes(n?.effectiveType))return;
   const path=choose42(next);
   if(path!==next&&!cache42.has(path))load42(path,true)
  },700);
  return result
 };
 /* AMM42 END */
})();
(() => {
  /* AMM43 · Audio */
  const tracks=new Map();
  let serial=0;
  const alive=p=>tracks.get(p.id)===p;
  function emit(p){
    if(!alive(p))return;
    const a=p.a;
    p.cb(JSON.stringify({state:p.state,names:p.names||[],idx:p.index||0,detail:p.detail||'',time:a?.currentTime||0,length:Number.isFinite(a?.duration)?a.duration:0}))
  }
  const synth=window.speechSynthesis;
  const locale=s=>s.toLowerCase().split(/[-_]/)[0];
  const key=p=>'amm.voice.v1.'+locale(p.lang);
  function preferred(p){try{return localStorage.getItem(key(p))}catch{return null}}
  function warm(){try{synth?.getVoices()}catch{}}
  if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:1500});else setTimeout(warm,500);
  function cancelWait(p){
    clearTimeout(p.timer);
    if(p.listener)synth?.removeEventListener('voiceschanged',p.listener);
    p.listener=null
  }
  function stop(p){
    ++p.turn;cancelWait(p);
    if(p.a)p.a.pause();
    if(p.speech){p.speech.onend=p.speech.onerror=null;p.speech=null;synth.cancel()}
  }
  function fail(p,detail=''){p.state='error';p.detail=detail;emit(p)}
  function speak(p,voice){
    const parts=p.text.trim().split(/\s+/u),chunks=[];
    let chunk='';
    for(const word of parts){
      if(chunk&&(chunk.length+word.length>=155||(/[.!?…]$/u.test(chunk)&&chunk.length>45))){chunks.push(chunk);chunk=''}
      chunk+=(chunk?' ':'')+word
    }
    if(chunk)chunks.push(chunk);
    let i=0;const turn=p.turn;
    function next(){
      if(!alive(p)||turn!==p.turn)return;
      if(i===chunks.length){p.speech=null;p.state='ended';emit(p);return}
      try{
        const u=p.speech=new SpeechSynthesisUtterance(chunks[i++]);
        u.voice=voice;u.lang=voice.lang;u.rate=p.rate;
        u.onend=()=>{if(p.speech===u)next()};
        u.onerror=e=>{if(p.speech===u){p.speech=null;fail(p,e.error||'speech-error')}};
        p.state='playing';if(synth.paused)synth.resume();synth.speak(u);emit(p)
      }catch(e){p.speech=null;fail(p,e.name)}
    }
    next()
  }
  function discover(p,play){
    cancelWait(p);
    if(!synth)return fail(p,'speech-unavailable');
    const turn=p.turn;
    function ready(timeout){
      if(!alive(p)||turn!==p.turn)return;
      try{
        const list=synth.getVoices().filter(v=>v.localService&&locale(v.lang)===locale(p.lang));
        if(!list.length&&!timeout)return;
        cancelWait(p);p.names=list.map(v=>v.name);
        const name=p.selected||preferred(p);
        p.index=Math.max(0,p.names.indexOf(name));p.selected=p.names[p.index];
        if(!list.length){p.state='novoice';p.detail='no-local-voice';emit(p);return}
        p.detail='';if(play)speak(p,list[p.index]);else{p.state='ready';emit(p)}
      }catch(e){cancelWait(p);fail(p,e.name)}
    }
    p.listener=()=>ready(false);synth.addEventListener('voiceschanged',p.listener);
    p.timer=setTimeout(()=>ready(true),3000);ready(false)
  }
  function release(p){
    const a=p.a;p.a=null;
    if(a){a.pause();a.removeAttribute('src');a.load()}
  }
  function playAudio(p){
    if(!p.a||p.a.error){
      release(p);
      const a=p.a=new Audio();a.preload='none';
      const update=()=>{if(p.a===a&&alive(p))emit(p)};
      a.onloadedmetadata=a.ontimeupdate=a.ondurationchange=update;
      a.onplaying=()=>{if(p.a===a&&!a.paused){p.state='playing';update()}};
      a.onpause=()=>{if(p.a===a&&a.paused&&!a.ended&&!a.error){p.state='paused';update()}};
      a.onended=()=>{if(p.a===a){p.state='ended';update()}};
      a.onerror=()=>{if(p.a===a)fail(p)};
      a.src=p.url
    }
    const a=p.a,turn=p.turn;
    if(a.ended)a.currentTime=0;
    a.playbackRate=p.rate;
    p.state='playing';
    const result=a.play();
    result?.catch(()=>{if(p.a===a&&turn===p.turn)fail(p)})
  }
  window.amm12open=(url,text,lang,cb)=>{
    const p={id:++serial,cb,url,text,lang,state:'ready',rate:1,turn:0};
    tracks.set(p.id,p);
    setTimeout(()=>{
      if(!alive(p)||p.turn)return;
      if(!url)discover(p,false);
      else{if(/^https:\/\/drive\.google\.com\//i.test(url))p.state='missing';emit(p)}
    },0);
    return p.id
  };
  window.amm12cmd=(id,op,v)=>{
    const p=tracks.get(id);if(!p)return;
    try{
      if(op==='dispose'){tracks.delete(id);stop(p);release(p);return}
      if(op==='voice'&&p.names?.[v]){
        stop(p);p.index=v;p.selected=p.names[v];p.state='ready';p.detail='';
        try{localStorage.setItem(key(p),p.selected)}catch{}
      }
      if(op==='seek'&&p.a&&Number.isFinite(v))p.a.currentTime=v;
      if(op==='rate'){p.rate=v;if(p.a)p.a.playbackRate=v}
      if(op==='pause'){stop(p);p.state=p.url?'paused':'ready'}
      if(op==='play'){
        if(p.state==='missing')return;
        for(const x of tracks.values())if(x!==p&&(x.state==='playing'||x.state==='loading')){
          stop(x);x.state=x.url?'paused':'ready';emit(x)
        }
        stop(p);p.detail='';
        if(p.url)playAudio(p);else{p.state='loading';discover(p,true)}
      }
      emit(p)
    }catch(e){fail(p,e.name)}
  };
})();

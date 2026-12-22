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
  const tracks=new Map();
  let serial=0;
  const emit=p=>{if(tracks.get(p.id)===p)p.cb(JSON.stringify({state:p.state,names:p.names||[],idx:p.index||0,detail:p.detail||'',time:p.a?.currentTime||0,length:p.a?.duration||0}))};
  const langOf=s=>s.toLowerCase().split(/[-_]/)[0];
  const preferenceKey=p=>'amm.voice.v1.'+langOf(p.lang);
  function savedVoice(p){
    try{return localStorage.getItem(preferenceKey(p))}catch{return null}
  }
  function voices(p){
    return (window.speechSynthesis?.getVoices()||[]).filter(v=>v.localService&&langOf(v.lang)===langOf(p.lang));
  }
  function cancelWait(p){
    clearTimeout(p.timer);
    if(p.listener)window.speechSynthesis?.removeEventListener('voiceschanged',p.listener);
    p.listener=null;
  }
  function discover(p,play){
    cancelWait(p);
    if(!window.speechSynthesis){p.state='error';p.detail='speech-unavailable';emit(p);return}
    function ready(timeout){
      if(tracks.get(p.id)!==p)return;
      const list=voices(p);
      if(!list.length&&!timeout)return;
      cancelWait(p);
      p.names=list.map(v=>v.name);
      p.index=Math.max(0,list.findIndex(v=>v.name===(p.selected||savedVoice(p))));
      p.selected=p.names[p.index];
      if(!list.length){p.state='novoice';p.detail='no-local-voice';emit(p);return}
      p.detail='';
      if(play)read(p,list[p.index]);else{p.state='ready';emit(p)}
    }
    p.listener=()=>ready(false);
    window.speechSynthesis.addEventListener('voiceschanged',p.listener);
    p.timer=setTimeout(()=>ready(true),3000);
    ready(false);
  }
  function read(p,voice){
    stop(p);
    const chunks=p.text.trim().match(/.{1,150}(?:\s+|$)|.{1,150}/gu)||[];
    let i=0;
    function next(){
      if(tracks.get(p.id)!==p)return;
      if(i>=chunks.length){p.speech=null;p.state='ended';emit(p);return}
      try{
        const u=p.speech=new SpeechSynthesisUtterance(chunks[i++]);
        u.voice=voice;u.lang=voice.lang;u.rate=p.rate;
        u.onend=()=>{if(p.speech===u)next()};
        u.onerror=e=>{if(p.speech===u){p.state='error';p.detail=e.error||'speech-error';p.speech=null;emit(p)}};
        p.state='playing';
        if(window.speechSynthesis.paused)window.speechSynthesis.resume();
        window.speechSynthesis.speak(u);
      }catch(e){p.state='error';p.detail=e.name}
      emit(p);
    }
    next();
  }
  function stop(p){
    cancelWait(p);
    if(p.a)p.a.pause();
    if(p.speech){p.speech.onend=p.speech.onerror=null;speechSynthesis.cancel();p.speech=null}
  }
  window.amm12open=(url,text,lang,cb)=>{
    const p={id:++serial,cb,url,text,lang,state:'loading',rate:1};
    tracks.set(p.id,p);
    (async()=>{
      if(!url){setTimeout(()=>{if(tracks.has(p.id))discover(p,false)},0);return}
      let src=url;
      if(/^https:\/\/drive\.google\.com\//.test(url)){
        const raw=await window.ammThumbRead('audio12:'+url);
        if(!raw){p.state='missing';emit(p);return}
        src='data:audio/mpeg;base64,'+raw;
      }
      if(tracks.get(p.id)!==p)return;
      const a=p.a=new Audio();
      for(const [event,state] of Object.entries({loadedmetadata:'ready',playing:'playing',pause:'paused',ended:'ended',error:'error'})){
        a.addEventListener(event,()=>{p.state=state;emit(p)});
      }
      a.ontimeupdate=()=>emit(p);a.preload='metadata';a.src=src;
    })().catch(()=>{p.state='error';emit(p)});
    return p.id;
  };
  window.amm12cmd=(id,op,v)=>{
    const p=tracks.get(id);if(!p)return;
    if(op==='dispose'){tracks.delete(id);stop(p);if(p.a){p.a.removeAttribute('src');p.a.load()}return}
    try{
      if(op==='voice'&&p.names?.[v]){stop(p);p.selected=p.names[v];p.index=v;
        try{localStorage.setItem(preferenceKey(p),p.selected)}catch{console.warn('AMM: voz solo disponible en esta sesión.')}p.state='ready';p.detail=''}
      if(op==='seek'&&p.a)p.a.currentTime=v;
      if(op==='rate'){p.rate=v;if(p.a)p.a.playbackRate=v}
      if(op==='pause'){if(p.a)p.a.pause();else{stop(p);p.state='ready'}}
      if(op==='play'){
        for(const x of tracks.values())if(x!==p&&x.state==='playing'){stop(x);x.state='ready';emit(x)}
        if(p.a){p.a.playbackRate=p.rate;p.a.play().catch(()=>{p.state='error';emit(p)})}
        else if(!p.url){
          p.state='loading';p.detail='';discover(p,true);
        }
      }
    }catch(e){p.state='error';p.detail=e.name}
    emit(p);
  };
})();

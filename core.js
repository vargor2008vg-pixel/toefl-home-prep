/* TOEFL Home Prep — core: storage, target scores, item picking, speech, timers, double-click translation, my words. */
'use strict';
const $=s=>document.querySelector(s);
const $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const todayKey=()=>dkey(new Date());
const fmtDate=k=>{const [y,m,d]=k.split('-');return d+'.'+m+'.'+y};
const wordsIn=t=>(String(t).trim().match(/[A-Za-z][A-Za-z'’-]*/g)||[]).length;

/* ---------- storage ---------- */
const store={get(k,d){try{const v=localStorage.getItem('thp_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem('thp_'+k,JSON.stringify(v));return true}catch(e){return false}}};
let toastT;function toast(m,ms){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms||2400)}

/* ---------- theme follows system; a manual override can be stored ---------- */
(()=>{const t=store.get('theme','auto');if(t!=='auto')document.documentElement.setAttribute('data-theme',t)})();

/* ---------- difficulty = target exam score per section (as in the original TOEFL Coach) ----------
   Real attempts give "сейчас"; the target band (1–6, step 0.5) of each section decides the item pool and conditions:
   до 3.0 — база, 3.5–4.0 — «Модуль 1», 4.5 — смесь модулей, 5.0+ — сложный «Модуль 2», как в адаптивном экзамене.
   pool: item levels (0 easiest … 3 hardest); rate: speech speed; plays: audio plays in practice; time: practice timer multiplier */
const SECS=['R','L','W','S'];
const overall=(r,l,s,w)=>Math.round((r+l+s+w)/4*2)/2;
let settings=store.get('settings',null)||{targets:{R:4.5,L:4.5,W:4.5,S:5},diff:'auto'};
if(!settings.targets)settings.targets={R:4.5,L:4.5,W:4.5,S:5};if(!settings.diff)settings.diff='auto';if(!settings.attempts)settings.attempts=[];
/* official results are entered by the user (stored in settings → synced with the account): {date:'YYYY-MM-DD',R,L,S,W} */
const attemptsList=()=>(settings.attempts||[]).slice().sort((a,b)=>a.date<b.date?-1:1);
const saveSettings=()=>store.set('settings',settings);
const targetOverall=()=>overall(settings.targets.R,settings.targets.L,settings.targets.S,settings.targets.W);
const TIERS=[
 {max:3,  name:'база',            pool:[0,1],rate:.85,plays:2,time:1.5, hints:true, words:{email:80, disc:80}, distractor:false,int:60},
 {max:4,  name:'Модуль 1',        pool:[1],  rate:.92,plays:1,time:1.15,hints:true, words:{email:100,disc:100},distractor:true, int:45},
 {max:4.5,name:'смесь модулей',   pool:[1,2],rate:.97,plays:1,time:1,   hints:true, words:{email:120,disc:110},distractor:true, int:45},
 {max:6,  name:'Модуль 2 · сложные',pool:[2,3],rate:1.05,plays:1,time:.85,hints:false,words:{email:140,disc:130},distractor:true,int:45}];
const DIFF_POOL={base:[0,1],mix:[1,2],hard:[2,3]};
function tierFor(sec){const t=settings.targets[sec]||4.5;const T=Object.assign({},TIERS.find(x=>t<=x.max)||TIERS[3]);T.target=t;T.sec=sec;if(DIFF_POOL[settings.diff])T.pool=DIFF_POOL[settings.diff];return T}
let curSec='R'; /* section of the task on screen — set by practice and by the mock exam */
const LV=()=>tierFor(curSec);
function drawLevelPicker(){const p=$('#lvlpick');if(!p)return;p.innerHTML=`<a href="#home" id="goalchip" title="Цели по секциям" style="text-decoration:none;color:inherit;padding:5px 11px;font-weight:600;font-size:.85rem">🎯 Цель ${targetOverall().toFixed(1)}</a>`;
  $('#goalchip').onclick=e=>{if(document.body.classList.contains('exam')){e.preventDefault();return}if(location.hash==='#home'||!location.hash){e.preventDefault();const g=$('#goals');if(g)g.scrollIntoView({behavior:'smooth'})}else setTimeout(()=>{const g=$('#goals');if(g)g.scrollIntoView({behavior:'smooth'})},50)}}

/* ---------- item banks & no-repeat picking ---------- */
const BANK={ctw:CTW,rdl:RDL,pas:PAS,lcr:LCR,conv:CONV,ann:ANN,talk:TALK,bas:BAS,email:EMAILS,disc:DISC,lr:LR,int:INTERVIEW};
const itemLv=it=>it.lv==null?null:it.lv;
function poolIdx(type,lvls){const arr=BANK[type];let idx=arr.map((_,i)=>i).filter(i=>{const l=itemLv(arr[i]);return l==null||lvls.includes(l)});if(!idx.length)idx=arr.map((_,i)=>i);return idx}
/* picks an unseen item from the pool (seen list is global per type); `avoid` = indices already used in this exam */
function pickItem(type,lvls,avoid){avoid=avoid||[];const idx=poolIdx(type,lvls||LV().pool).filter(i=>!avoid.includes(i));const all=idx.length?idx:poolIdx(type,lvls||LV().pool);
  const seen=store.get('seen_'+type,[]);let fresh=all.filter(i=>!seen.includes(i));if(!fresh.length){store.set('seen_'+type,seen.filter(i=>!all.includes(i)));fresh=all}
  const i=fresh[Math.floor(Math.random()*fresh.length)];const s=store.get('seen_'+type,[]);s.push(i);store.set('seen_'+type,s);return i}
function leftInPool(type){const all=poolIdx(type,LV().pool);const seen=store.get('seen_'+type,[]);return {left:all.filter(i=>!seen.includes(i)).length,total:all.length}}

/* ---------- results ---------- */
const TYPE_SEC={ctw:'R',rdl:'R',pas:'R',lcr:'L',conv:'L',ann:'L',talk:'L',bas:'W',email:'W',disc:'W',lr:'S',int:'S'};
const SEC_NAME={R:'Reading',L:'Listening',W:'Writing',S:'Speaking'};
const TYPE_NAME={ctw:'Complete the Words',rdl:'Read in Daily Life',pas:'Read an Academic Passage',lcr:'Listen and Choose a Response',conv:'Listen to a Conversation',ann:'Listen to an Announcement',talk:'Listen to an Academic Talk',bas:'Build a Sentence',email:'Write an Email',disc:'Write for an Academic Discussion',lr:'Listen and Repeat',int:'Take an Interview'};
function recResult(type,ok,max){if(!max)return;const s=store.get('stats',{});const r=s[type]=s[type]||{ok:0,max:0,n:0,hist:[]};r.ok+=ok;r.max+=max;r.n++;r.hist.push([todayKey(),settings.targets[TYPE_SEC[type]],ok,max]);if(r.hist.length>60)r.hist.shift();store.set('stats',s);
  const days=store.get('days',{});days[todayKey()]=(days[todayKey()]||0)+1;store.set('days',days)}
function secAcc(sec){const s=store.get('stats',{});let ok=0,max=0,n=0;Object.keys(s).forEach(t=>{if(TYPE_SEC[t]===sec){s[t].hist.slice(-15).forEach(h=>{ok+=h[2];max+=h[3];n++})}});return max?{p:ok/max,n}:null}
function streak(){const d=store.get('days',{});const x=new Date();if(!d[dkey(x)])x.setDate(x.getDate()-1);let n=0;while(d[dkey(x)]){n++;x.setDate(x.getDate()-1)}return n}

/* ---------- speech (browser TTS) ---------- */
const MALE=/Daniel|Alex|Fred|Aaron|Arthur|Tom|Rishi|Guy|Davis|Andrew|Brian|Christopher|Eric|Ralph|Reed|Gordon|Oliver|Evan|Nathan|Male/i;
const FEMALE=/Samantha|Ava|Allison|Susan|Victoria|Karen|Moira|Tessa|Aria|Jenny|Zira|Nicky|Serena|Kate|Martha|Catherine|Zoe|Joelle|Female|Google US English/i;
function voiceFor(g){try{const vs=speechSynthesis.getVoices().filter(v=>/^en[-_]/i.test(v.lang));const re=g==='M'?MALE:FEMALE;
  const pref=vs.filter(v=>/US|GB|AU|CA/i.test(v.lang));return pref.find(v=>re.test(v.name))||vs.find(v=>re.test(v.name))||pref[0]||vs[0]||null}catch(e){return null}}
try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{}}catch(e){}
const splitSent=t=>(String(t).match(/[^.!?]+[.!?]*["'’)]?\s*/g)||[t]).map(s=>s.trim()).filter(Boolean);
let speakToken=0;
/* parts: [[gender,text],…]; resolves when finished (or immediately if TTS is unavailable) */
function speakSeq(parts,rate){return new Promise(res=>{const my=++speakToken;try{speechSynthesis.cancel();const q=[];parts.forEach(([g,t])=>splitSent(t).forEach(s=>q.push([g,s])));
  if(!q.length)return res();let i=0;const next=()=>{if(my!==speakToken)return res();if(i>=q.length)return res();const [g,s]=q[i++];const u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=rate||LV().rate;const v=voiceFor(g);if(v)u.voice=v;else if(g==='M')u.pitch=.8;
    u.onend=next;u.onerror=next;speechSynthesis.speak(u)};next()}catch(e){toast('Озвучка недоступна в этом браузере');res()}})}
const speak=(t,g,rate)=>speakSeq([[g||'W',t]],rate);
function stopSpeech(){speakToken++;try{speechSynthesis.cancel()}catch(e){}}
function beep(){try{const C=window.AudioContext||window.webkitAudioContext;const c=new C();const o=c.createOscillator();const g=c.createGain();o.frequency.value=880;g.gain.value=.07;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.2);setTimeout(()=>c.close&&c.close(),500)}catch(e){}}

/* ---------- timers (all stopped on navigation) ---------- */
const timers=new Set();
function countdown(sec,el,onEnd){let t=Math.max(0,Math.round(sec));const draw=()=>{if(el){el.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');el.classList.toggle('low',t<=Math.min(30,sec*.15))}};draw();
  const h={id:setInterval(()=>{t--;draw();if(t<=0){h.stop();onEnd&&onEnd()}},1000),left:()=>t,stop(){clearInterval(h.id);timers.delete(h)}};timers.add(h);return h}
function stopAllTimers(){timers.forEach(h=>clearInterval(h.id));timers.clear()}

/* ---------- microphone: recording + optional speech recognition ---------- */
const SRec=window.SpeechRecognition||window.webkitSpeechRecognition;let srBroken=false;
let micStream=null;
async function getMic(){if(micStream&&micStream.active)return micStream;micStream=await navigator.mediaDevices.getUserMedia({audio:true});return micStream}
function releaseMic(){if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}}
/* starts recording; returns {stop():Promise<{url,blob,sec}>} or null when unsupported */
async function startRecording(){if(!navigator.mediaDevices||!window.MediaRecorder)return null;const s=await getMic();
  const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
  const r=mime?new MediaRecorder(s,{mimeType:mime}):new MediaRecorder(s);const chunks=[];const t0=Date.now();r.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};r.start();
  return {stop:()=>new Promise(res=>{if(r.state==='inactive')return res(null);r.onstop=()=>{const blob=new Blob(chunks,{type:r.mimeType||'audio/webm'});res({blob,url:URL.createObjectURL(blob),sec:Math.round((Date.now()-t0)/1000)})};r.stop()})}}
/* one-shot recognition; onResult(alternatives[]) / onError(code) */
function recognize(onResult,onError){if(!SRec||srBroken){onError('unsupported');return null}let r;try{r=new SRec()}catch(e){onError('unsupported');return null}
  r.lang='en-US';r.interimResults=false;r.maxAlternatives=3;let done=false;
  r.onresult=e=>{done=true;onResult([...e.results[0]].map(a=>a.transcript))};
  r.onerror=e=>{if(done)return;done=true;if(['network','service-not-allowed','language-not-supported'].includes(e.error))srBroken=true;onError(e.error||'error')};
  r.onend=()=>{if(!done){done=true;onError('no-speech')}};try{r.start()}catch(e){onError('busy')}return r}
const normTok=w=>w.toLowerCase().replace(/[’]/g,"'").replace(/[^a-z0-9'\-]/g,'');
function wordDiff(target,said){const words=target.split(/\s+/);const a=words.map(normTok);const b=said.split(/\s+/).map(normTok).filter(Boolean);const m=a.length,n=b.length;
  const L=[...Array(m+1)].map(()=>new Array(n+1).fill(0));for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)L[i][j]=a[i]&&a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const hit=new Array(m).fill(false);let i=0,j=0;while(i<m&&j<n){if(a[i]&&a[i]===b[j]){hit[i]=true;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++}
  const real=a.filter(Boolean).length;const got=hit.filter(Boolean).length;
  return {ratio:real?got/real:0,html:words.map((w,k)=>hit[k]||!a[k]?esc(w):`<s style="color:var(--bad)">${esc(w)}</s>`).join(' ')}}

/* =========================================================
   DOUBLE-CLICK TRANSLATION
   Any text inside an element with class "en" can be translated:
   double-click (or double-tap on a phone) a word, or select a phrase.
   Offline dictionary first (dict.js), online MyMemory as fallback.
   ========================================================= */
let translateLocked=false; /* true during the mock exam: the real test has no dictionary */
const trCache=store.get('trcache',{});
async function translateOnline(text){const k=text.toLowerCase();if(trCache[k])return trCache[k];const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),8000);
  try{const r=await fetch('https://api.mymemory.translated.net/get?langpair=en|ru&q='+encodeURIComponent(text),{signal:ctl.signal});const j=await r.json();const t=j&&j.responseData&&j.responseData.translatedText;
    if(!t||/MYMEMORY WARNING|QUERY LENGTH|INVALID/i.test(t))throw new Error('bad');trCache[k]=t;const keys=Object.keys(trCache);if(keys.length>400)delete trCache[keys[0]];store.set('trcache',trCache);return t}finally{clearTimeout(tm)}}
const gtLink=t=>'https://translate.google.com/?sl=en&tl=ru&text='+encodeURIComponent(t);
const myWords=()=>store.get('words',[]);
const baseForm=raw=>{const r=lookupRu(raw);return r?r.w:String(raw).toLowerCase().replace(/[’']s$/,'').replace(/[^a-z'\-]/g,'')};
function sentenceAround(node,word){let el=node&&(node.nodeType===3?node.parentElement:node);el=el&&el.closest('p,li,.q,.post,.passage,.en,div');const text=el?el.textContent:'';
  const s=splitSent(text).find(x=>new RegExp('\\b'+word.replace(/[^A-Za-z'’-]/g,'')+'\\b','i').test(x));return s?s.trim().slice(0,300):''}
function closePop(){$('#pop').hidden=true;$('#pop').innerHTML='';$('#phrasebtn').hidden=true}
function placePop(p,rect){const pw=p.offsetWidth||340;p.style.left=Math.max(12,Math.min(rect.left+rect.width/2-pw/2,innerWidth-pw-12))+'px';
  const ph=p.offsetHeight;const below=rect.bottom+10;p.style.top=(below+ph<innerHeight-12?below:Math.max(12,rect.top-ph-10))+'px'}
function showTranslation(raw,rect,ctx,isPhrase){
  if(translateLocked){toast('Во время пробного экзамена перевод отключён — как на настоящем TOEFL');return}
  const p=$('#pop');const word=isPhrase?raw:raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g,'');if(!word)return;
  const r=isPhrase?null:lookupRu(word);const base=isPhrase?word:(r?r.w:baseForm(word));const saved=!isPhrase&&myWords().some(x=>x.w===base);
  p.innerHTML=`<div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><div><div class="w">${esc(isPhrase?'Фраза':base)} ${!isPhrase&&typeof guessCefr==='function'?(g=>cefrBadge(g.c,g.g))(guessCefr(base)):''}</div>${!isPhrase&&base.toLowerCase()!==word.toLowerCase()?`<div class="tiny muted">в тексте: ${esc(word)}</div>`:''}${isPhrase?`<div class="small muted" style="font-style:italic">${esc(word)}</div>`:''}</div>
    <div class="row" style="flex-wrap:nowrap;gap:4px"><button id="pSay" aria-label="Произнести">🔊</button><button id="pX" aria-label="Закрыть">✕</button></div></div>
    <div class="ru" id="pRu">${r?esc(r.ru):'<span class="muted">Ищу перевод…</span>'}</div>
    ${isPhrase?'':`<div class="row"><button id="pAdd" class="${saved?'':'pri'}">${saved?'✓ В моих словах':'★ В мои слова'}</button><select id="pFold" aria-label="Папка" style="padding:5px 8px;font-size:.85rem">${typeof folderOptions==='function'?folderOptions(store.get('lastFolder','')):''}</select>${ctx?'<button id="pSent">Перевести предложение</button>':''}</div><div id="pSentOut" class="small" hidden></div>`}`;
  p.hidden=false;placePop(p,rect);
  $('#pX').onclick=closePop;$('#pSay').onclick=()=>speak(isPhrase?word:base,'W',.9);
  if(!r)translateOnline(word).then(t=>{const e=$('#pRu');if(e)e.textContent=t;placePop(p,rect)}).catch(()=>{const e=$('#pRu');if(e)e.innerHTML=`${isPhrase?'Онлайн-перевод недоступен.':'Нет во встроенном словаре, а онлайн-перевод недоступен.'} <a href="${gtLink(word)}" target="_blank" rel="noopener">Открыть в Google Переводчике</a>`});
  const add=$('#pAdd');if(add)add.onclick=()=>{let m=myWords();if(m.some(x=>x.w===base)){m=m.filter(x=>x.w!==base);store.set('words',m);add.textContent='★ В мои слова';add.classList.add('pri');toast('Убрано из «Моих слов»');return}
    const ru=($('#pRu').textContent||'').replace(/^Ищу перевод…$/,'').replace(/^Нет во встроенном.*$|^Онлайн-перевод недоступен.*$/,'').trim();
    const fsel=$('#pFold');const fid=fsel&&fsel.value!=='__new'?fsel.value:'';if(fsel)store.set('lastFolder',fid);const bk=typeof wordBank==='function'?wordBank().find(x=>x.w.toLowerCase()===base.toLowerCase()):null;const gc=typeof guessCefr==='function'?guessCefr(base):{c:'',g:true};
    m.push({w:base,ru,ctx,cefr:gc.c,cefrGuess:gc.g,ex:bk?bk.ex:'',src:'task',folder:fid,added:todayKey(),box:0,due:0});store.set('words',m);add.textContent='✓ В моих словах';add.classList.remove('pri');toast('«'+base+'» добавлено в «Мои слова»')};
  const pf=$('#pFold');if(pf&&typeof bindFolderSelect==='function')bindFolderSelect(pf,id=>{const m=myWords();const x=m.find(z=>z.w===base);if(x){x.folder=id;store.set('words',m);toast('Папка: '+(folderName(id)||'без папки'))}});
  const ps=$('#pSent');if(ps)ps.onclick=async()=>{const o=$('#pSentOut');o.hidden=false;o.innerHTML=`<i>${esc(ctx)}</i><br><span class="muted">Перевожу…</span>`;placePop(p,rect);
    try{const t=await translateOnline(ctx);o.innerHTML=`<i>${esc(ctx)}</i><br>${esc(t)}`}catch(e){o.innerHTML=`<i>${esc(ctx)}</i><br>Онлайн-перевод недоступен. <a href="${gtLink(ctx)}" target="_blank" rel="noopener">Google Переводчик</a>`}placePop(p,rect)};
}
const isEditable=t=>t&&t.closest&&t.closest('input,textarea,select,button,[contenteditable]');
/* desktop: double-click selects a word → translate it */
document.addEventListener('dblclick',e=>{if(isEditable(e.target)||!e.target.closest||!e.target.closest('.en'))return;const sel=getSelection();const w=(sel.toString()||'').trim();
  if(!/^[A-Za-z][A-Za-z'’-]*$/.test(w))return;const rect=sel.rangeCount?sel.getRangeAt(0).getBoundingClientRect():e.target.getBoundingClientRect();showTranslation(w,rect,sentenceAround(sel.anchorNode,w),false)});
/* phrase: select several words with the mouse → floating button */
document.addEventListener('mouseup',e=>{if(e.target.closest&&(e.target.closest('#pop')||e.target.closest('#phrasebtn')))return;setTimeout(()=>{const sel=getSelection();const t=(sel.toString()||'').trim();const b=$('#phrasebtn');
  if(!t||!/\s/.test(t)||t.length>400||!sel.anchorNode||!(sel.anchorNode.parentElement&&sel.anchorNode.parentElement.closest('.en'))){b.hidden=true;return}
  const rect=sel.getRangeAt(0).getBoundingClientRect();b.hidden=false;b.style.left=Math.max(8,Math.min(rect.left,innerWidth-200))+'px';b.style.top=Math.max(8,rect.top-44)+'px';b.onclick=()=>{b.hidden=true;showTranslation(t,rect,'',true)}},10)});
/* phone: double-tap a word */
let lastTap={t:0,x:0,y:0};
function wordAtPoint(x,y){let node,off;if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);if(!r)return null;node=r.startContainer;off=r.startOffset}
  else if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(!p)return null;node=p.offsetNode;off=p.offset}else return null;
  if(!node||node.nodeType!==3)return null;const s=node.data;let a=off,b=off;const isW=c=>/[A-Za-z'’-]/.test(c);while(a>0&&isW(s[a-1]))a--;while(b<s.length&&isW(s[b]))b++;
  const w=s.slice(a,b).replace(/^['’-]+|['’-]+$/g,'');if(!/[A-Za-z]/.test(w))return null;const rg=document.createRange();rg.setStart(node,a);rg.setEnd(node,b);return {w,rect:rg.getBoundingClientRect(),node}}
document.addEventListener('touchend',e=>{if(isEditable(e.target)||!e.target.closest||!e.target.closest('.en')||e.changedTouches.length!==1)return;const t=e.changedTouches[0];const now=Date.now();
  if(now-lastTap.t<330&&Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y)<30){e.preventDefault();lastTap.t=0;const r=wordAtPoint(t.clientX,t.clientY);if(r)showTranslation(r.w,r.rect,sentenceAround(r.node,r.w),false)}
  else lastTap={t:now,x:t.clientX,y:t.clientY}},{passive:false});
document.addEventListener('click',e=>{const p=$('#pop');if(!p.hidden&&!e.target.closest('#pop'))closePop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop()});
addEventListener('scroll',()=>{if(!$('#pop').hidden)closePop()},{passive:true});

/* ---------- score bands (ориентир) ---------- */
const round05=x=>Math.max(1,Math.min(6,Math.round(x*2)/2));
const cefrOf=b=>b>=6?'C2':b>=5?'C1':b>=4?'B2':b>=3?'B1':b>=2?'A2':'A1';
/* adaptive sections: upper module raises the ceiling, lower module caps the band */
const bandRL=(p,upper)=>upper?round05(3+3*p):Math.min(4.5,round05(1+3.5*p));
const bandFrac=f=>round05(1+5*f);

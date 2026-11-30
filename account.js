/* TOEFL Home Prep — accounts (Supabase Auth over plain REST, no CDN) and progress sync.
   Progress = every localStorage key "thp_*" except auth/sync/cache. It is saved to table public.progress (one row per user). */
'use strict';
const SB=(typeof SUPABASE_URL==='string'&&SUPABASE_URL)?SUPABASE_URL.replace(/\/+$/,''):'';
const SBKEY=typeof SUPABASE_ANON_KEY==='string'?SUPABASE_ANON_KEY:'';
const accountsOn=()=>!!(SB&&SBKEY);
const NOSYNC=new Set(['auth','sync','trcache']);
const getAuth=()=>store.get('auth',null);
const setAuth=a=>store.set('auth',a);
const ERR_RU={'Invalid login credentials':'Неверная почта или пароль','Email not confirmed':'Почта не подтверждена — откройте письмо от Supabase и нажмите ссылку','User already registered':'Такой пользователь уже зарегистрирован — войдите','Password should be at least 6 characters':'Пароль должен быть не короче 6 символов','Unable to validate email address: invalid format':'Неверный формат почты','Email rate limit exceeded':'Слишком много писем подряд — попробуйте через час','Failed to fetch':'Нет связи с сервером аккаунтов'};
const errRu=m=>{m=String(m||'Ошибка');for(const k in ERR_RU)if(m.includes(k))return ERR_RU[k];return m};
async function sbFetch(path,opt){opt=opt||{};const a=getAuth();const h={'apikey':SBKEY,'Content-Type':'application/json'};if(opt.auth!==false&&a&&a.access_token)h.Authorization='Bearer '+a.access_token;Object.assign(h,opt.headers||{});
  let r;try{r=await fetch(SB+path,{method:opt.method||'GET',headers:h,body:opt.body?JSON.stringify(opt.body):undefined})}catch(e){throw new Error('Failed to fetch')}
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(!r.ok)throw new Error((j&&(j.msg||j.error_description||j.message||j.error))||('HTTP '+r.status));return j}
function saveSession(j){if(!j||!j.access_token)return null;const a={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+((j.expires_in||3600)-60)*1000,email:(j.user&&j.user.email)||'',uid:(j.user&&j.user.id)||''};setAuth(a);drawAccountChip();return a}
async function freshAuth(){let a=getAuth();if(!a)return null;if(Date.now()<a.expires_at)return a;
  try{const j=await sbFetch('/auth/v1/token?grant_type=refresh_token',{method:'POST',auth:false,body:{refresh_token:a.refresh_token}});return saveSession(j)}catch(e){if(/refresh|token|invalid/i.test(e.message)){setAuth(null);drawAccountChip()}return null}}
async function signUp(email,password){const j=await sbFetch('/auth/v1/signup',{method:'POST',auth:false,body:{email,password}});if(j&&j.access_token){saveSession(j);return 'in'}return 'confirm'}
async function signIn(email,password){const j=await sbFetch('/auth/v1/token?grant_type=password',{method:'POST',auth:false,body:{email,password}});saveSession(j);await syncNow('login')}
async function signOut(wipe){const a=getAuth();try{if(a)await sbFetch('/auth/v1/logout',{method:'POST'})}catch(e){}setAuth(null);store.set('sync',null);
  if(wipe){Object.keys(localStorage).filter(k=>k.startsWith('thp_')).forEach(k=>localStorage.removeItem(k))}drawAccountChip()}
async function recoverPassword(email){await sbFetch('/auth/v1/recover',{method:'POST',auth:false,body:{email}})}
async function setNewPassword(password){await freshAuth();await sbFetch('/auth/v1/user',{method:'PUT',body:{password}})}

/* ---------- local snapshot / apply / merge ---------- */
function localSnapshot(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||!k.startsWith('thp_'))continue;const s=k.slice(4);if(NOSYNC.has(s))continue;o[s]=localStorage.getItem(k)}return o}
const hasProgress=o=>['words','stats','mocks','texts'].some(k=>o[k]&&o[k]!=='[]'&&o[k]!=='{}');
function applySnapshot(o){Object.keys(localStorage).filter(k=>k.startsWith('thp_')&&!NOSYNC.has(k.slice(4))).forEach(k=>localStorage.removeItem(k));Object.entries(o||{}).forEach(([k,v])=>{if(!NOSYNC.has(k)&&typeof v==='string')localStorage.setItem('thp_'+k,v)});
  settings=store.get('settings',null)||settings;if(!settings.targets)settings.targets={R:4.5,L:4.5,W:4.5,S:5};}
const P=(s,d)=>{try{return s==null?d:JSON.parse(s)}catch(e){return d}};
/* union-style merge so nothing learned on either device is lost */
function mergeSnapshots(L,R){const out=Object.assign({},R,L);const both=k=>L[k]!=null&&R[k]!=null;
  if(both('words')){const m=new Map();P(R.words,[]).concat(P(L.words,[])).forEach(w=>{const k=w.w.toLowerCase();const o=m.get(k);if(!o||(w.reps||0)>(o.reps||0))m.set(k,w)});out.words=JSON.stringify([...m.values()])}
  if(both('mocks')){const m=new Map();P(R.mocks,[]).concat(P(L.mocks,[])).forEach(x=>m.set(x.date+'|'+x.total+'|'+x.R+x.L+x.W+x.S,x));out.mocks=JSON.stringify([...m.values()].sort((a,b)=>a.date<b.date?-1:1))}
  if(both('texts')){const m=new Map();P(R.texts,[]).concat(P(L.texts,[])).forEach(x=>m.set(x.date+'|'+(x.text||'').slice(0,40),x));out.texts=JSON.stringify([...m.values()])}
  if(both('days')){const a=P(R.days,{}),b=P(L.days,{});Object.keys(b).forEach(k=>a[k]=Math.max(a[k]||0,b[k]));out.days=JSON.stringify(a)}
  if(both('stats')){const a=P(R.stats,{}),b=P(L.stats,{});Object.keys(b).forEach(k=>{if(!a[k]||(b[k].n||0)>(a[k].n||0))a[k]=b[k]});out.stats=JSON.stringify(a)}
  if(both('folders')){const m=new Map();P(R.folders,[]).concat(P(L.folders,[])).forEach(f=>m.set(f.id,f));out.folders=JSON.stringify([...m.values()])}
  if(both('vintro')){const a=P(R.vintro,{}),b=P(L.vintro,{});Object.keys(b).forEach(k=>{a[k]=[...new Set((a[k]||[]).concat(b[k]))]});out.vintro=JSON.stringify(a)}
  Object.keys(L).filter(k=>k.startsWith('seen_')&&R[k]!=null).forEach(k=>{out[k]=JSON.stringify([...new Set(P(R[k],[]).concat(P(L[k],[])))])});
  if(both('settings')){const a=P(R.settings,{}),b=P(L.settings,{});const s=Object.assign({},a,b);const at=new Map();(a.attempts||[]).concat(b.attempts||[]).forEach(x=>at.set(x.date,x));s.attempts=[...at.values()].sort((x,y)=>x.date<y.date?-1:1);out.settings=JSON.stringify(s)}
  return out}

/* ---------- sync ---------- */
let syncBusy=false,syncTimer=null;
const syncInfo=()=>store.get('sync',null)||{};
async function pullRemote(){const a=await freshAuth();if(!a)return null;const r=await sbFetch('/rest/v1/progress?select=data,updated_at&user_id=eq.'+encodeURIComponent(a.uid));return r&&r[0]?r[0]:null}
async function pushRemote(snap){const a=await freshAuth();if(!a)return;const now=new Date().toISOString();
  await sbFetch('/rest/v1/progress',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{user_id:a.uid,data:snap,updated_at:now}});store.set('sync',{last:now,dirty:false})}
/* mode: 'login' | 'auto' | 'manual' | 'pull' (replace local) | 'push' (replace server) */
async function syncNow(mode){if(!accountsOn()||!getAuth()||syncBusy)return;syncBusy=true;setSyncStatus('⟳ синхронизация…');
  try{const local=localSnapshot();const rem=await pullRemote();const info=syncInfo();
    if(mode==='push'){await pushRemote(local)}
    else if(mode==='pull'){if(rem){applySnapshot(rem.data);store.set('sync',{last:rem.updated_at,dirty:false});refreshUI()}}
    else if(!rem){await pushRemote(local)}
    else if(!hasProgress(local)){applySnapshot(rem.data);store.set('sync',{last:rem.updated_at,dirty:false});refreshUI()}
    else if(rem.updated_at!==info.last||info.dirty||mode==='login'){const merged=mergeSnapshots(local,rem.data||{});applySnapshot(merged);await pushRemote(merged);refreshUI()}
    setSyncStatus('✓ сохранено в аккаунте')}
  catch(e){setSyncStatus('⚠ '+errRu(e.message))}finally{syncBusy=false}}
function refreshUI(){try{drawLevelPicker();drawAccountChip();if(!(typeof EX!=='undefined'&&EX&&EX.phase==='run'))render()}catch(e){}}
function setSyncStatus(t){const el=document.getElementById('syncst');if(el)el.textContent=t}
/* every local save marks progress as changed and schedules an upload */
(()=>{const orig=store.set;store.set=function(k,v){const ok=orig.call(store,k,v);if(!NOSYNC.has(k)&&accountsOn()&&getAuth()){const s=store.get('sync',null)||{};if(!s.dirty){s.dirty=true;orig.call(store,'sync',s)}clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow('auto'),4000)}return ok}})();
addEventListener('pagehide',()=>{if(accountsOn()&&getAuth()&&(syncInfo().dirty)){try{const a=getAuth();fetch(SB+'/rest/v1/progress',{method:'POST',keepalive:true,headers:{apikey:SBKEY,Authorization:'Bearer '+a.access_token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({user_id:a.uid,data:localSnapshot(),updated_at:new Date().toISOString()})})}catch(e){}}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&accountsOn()&&getAuth())syncNow('auto')});

/* links from Supabase emails come back as #access_token=…&type=signup|recovery */
(()=>{const h=location.hash;if(!/access_token=/.test(h))return;const q=new URLSearchParams(h.slice(1));const j={access_token:q.get('access_token'),refresh_token:q.get('refresh_token'),expires_in:+q.get('expires_in')||3600,user:{}};
  try{const p=JSON.parse(atob(j.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));j.user={id:p.sub,email:p.email}}catch(e){}
  saveSession(j);store.set('authNext',q.get('type')==='recovery'?'recovery':'confirmed');history.replaceState(null,'',location.pathname+location.search+'#account')})();

function drawAccountChip(){const c=document.getElementById('acct');if(!c)return;const a=getAuth();c.textContent=a?'👤 '+(a.email||'Аккаунт').split('@')[0]:'Войти';c.title=a?a.email:'Вход и регистрация'}

/* =========================================================
   ACCOUNT PAGE
   ========================================================= */
function account(){
  if(!accountsOn()){app.innerHTML=`<section class="card"><h1>Аккаунт</h1><p>Аккаунты пока не подключены: в файле <code>config.js</code> не заполнены адрес и ключ проекта Supabase.</p><p class="small muted">Сайт полностью работает и без аккаунта — прогресс хранится в этом браузере.</p></section>`;return}
  const a=getAuth();const next=store.get('authNext','');if(next)store.set('authNext','');
  if(a){const s=syncInfo();
    app.innerHTML=`<section class="card"><h1>Аккаунт</h1>${next==='confirmed'?'<div class="fb ok">Почта подтверждена, вы вошли.</div>':''}
      <p>Вы вошли как <b>${esc(a.email)}</b>.</p><p class="small">Прогресс (карточки, папки, цели, результаты, статистика, пробные экзамены) сохраняется в аккаунте автоматически и подтягивается на любом устройстве после входа.</p>
      <p class="small"><span id="syncst">${s.last?'✓ последнее сохранение: '+new Date(s.last).toLocaleString('ru-RU'):'ещё не синхронизировано'}</span></p>
      <div class="row"><button class="pri" id="sy">Синхронизировать сейчас</button><button id="lo">Выйти</button></div>
      ${next==='recovery'?`<div class="card"><h3>Новый пароль</h3><input type="password" id="np" placeholder="Новый пароль (от 6 символов)" autocomplete="new-password"><button class="pri" id="npb">Сохранить пароль</button><span class="small" id="npm"></span></div>`:''}
      <details><summary>Дополнительно</summary><div class="col" style="margin-top:8px"><button id="pl">Заменить прогресс в этом браузере данными из аккаунта</button><button id="ps">Заменить прогресс в аккаунте данными из этого браузера</button><button id="lw">Выйти и стереть прогресс с этого устройства</button></div></details></section>`;
    $('#sy').onclick=()=>syncNow('manual');$('#lo').onclick=async()=>{await signOut(false);account()};
    $('#pl').onclick=()=>{if(confirm('Прогресс в этом браузере будет заменён данными из аккаунта. Продолжить?'))syncNow('pull')};
    $('#ps').onclick=()=>{if(confirm('Прогресс в аккаунте будет заменён данными из этого браузера. Продолжить?'))syncNow('push')};
    $('#lw').onclick=async()=>{if(confirm('Выйти и удалить весь прогресс с этого устройства? В аккаунте он сохранится.')){await syncNow('auto');await signOut(true);location.hash='#home';location.reload()}};
    const npb=$('#npb');if(npb)npb.onclick=async()=>{const p=$('#np').value;try{await setNewPassword(p);$('#npm').textContent='✓ Пароль изменён'}catch(e){$('#npm').textContent=errRu(e.message)}};
    syncNow('auto');return}
  let mode=store.get('authMode','in');
  const draw=()=>{app.innerHTML=`<section class="card" style="max-width:460px;margin:0 auto;width:100%"><h1>${mode==='in'?'Вход':mode==='up'?'Регистрация':'Восстановление пароля'}</h1>
    <p class="small muted">${mode==='up'?'Аккаунт сохраняет прогресс и открывает его на любом устройстве. После регистрации может прийти письмо для подтверждения почты.':mode==='in'?'Войдите, чтобы прогресс сохранялся в аккаунте.':'Пришлём на почту ссылку для смены пароля.'}</p>
    <form id="af" class="col"><input type="email" id="em" placeholder="Электронная почта" autocomplete="email" required>
      ${mode==='rec'?'':`<input type="password" id="pw" placeholder="Пароль (от 6 символов)" autocomplete="${mode==='up'?'new-password':'current-password'}" minlength="6" required>`}
      <button class="pri big" type="submit">${mode==='in'?'Войти':mode==='up'?'Зарегистрироваться':'Отправить ссылку'}</button><div id="am" class="small"></div></form>
    <div class="row small">${mode!=='in'?'<a href="#account" data-m="in">Уже есть аккаунт? Войти</a>':'<a href="#account" data-m="up">Нет аккаунта? Регистрация</a> · <a href="#account" data-m="rec">Забыли пароль?</a>'}</div>
    <p class="tiny muted">Прогресс, накопленный в этом браузере до входа, не потеряется — он объединится с аккаунтом.</p></section>`;
    $$('[data-m]').forEach(l=>l.onclick=e=>{e.preventDefault();mode=l.dataset.m;store.set('authMode',mode);draw()});
    $('#af').onsubmit=async e=>{e.preventDefault();const em=$('#em').value.trim(),pw=$('#pw')?$('#pw').value:'';const m=$('#am');const b=e.target.querySelector('button');b.disabled=true;m.textContent='…';
      try{if(mode==='in'){await signIn(em,pw);account()}else if(mode==='up'){const r=await signUp(em,pw);if(r==='in'){await syncNow('login');account()}else m.innerHTML='<div class="fb ok">Готово! Мы отправили письмо на '+esc(em)+'. Откройте его и нажмите ссылку подтверждения — после этого вы войдёте автоматически.</div>'}
        else{await recoverPassword(em);m.innerHTML='<div class="fb ok">Если такой аккаунт есть, письмо со ссылкой уже отправлено.</div>'}}
      catch(err){m.innerHTML='<div class="fb bad">'+esc(errRu(err.message))+'</div>'}finally{b.disabled=false}}};
  draw()}

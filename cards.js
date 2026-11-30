/* TOEFL Home Prep — vocabulary cards: daily new words by level, spaced repetition, folders, manual adding,
   critical question/instruction words. Cards live in store 'words': {w,ru,ex,ctx,cefr,src,folder,where,added,box,due,lapses} */
'use strict';
const INTV=[0,1,2,4,8,16,32]; /* days per box; box ≥ 4 counts as learned */
const saveCards=c=>store.set('words',c);
const folders=()=>store.get('folders',[]);
function addFolder(name){name=String(name||'').trim();if(!name)return null;const f=folders();const ex=f.find(x=>x.name.toLowerCase()===name.toLowerCase());if(ex)return ex.id;const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);f.push({id,name});store.set('folders',f);return id}
const folderName=id=>(folders().find(f=>f.id===id)||{}).name||'';
const folderOptions=sel=>`<option value="">Без папки</option>${folders().map(f=>`<option value="${f.id}" ${f.id===sel?'selected':''}>${esc(f.name)}</option>`).join('')}<option value="__new">+ Новая папка…</option>`;
function bindFolderSelect(sel,onPick){sel.onchange=()=>{if(sel.value!=='__new'){store.set('lastFolder',sel.value);onPick(sel.value);return}const n=prompt('Название новой папки');const id=addFolder(n);sel.innerHTML=folderOptions(id||'');if(id){store.set('lastFolder',id);onPick(id)}}}
const cefrBadge=(c,g)=>c?`<span class="cefr c${c}" title="${g?'уровень оценён автоматически — можно поменять в «Все карточки»':'уровень'} ${c} ≈ балл TOEFL ${CEFR_BAND[c]||''}">${g?'≈':''}${c} · ${CEFR_BAND[c]||''}</span>`:'<span class="cefr" title="уровень не указан">?</span>';
/* level for any word: bank / critical list exactly; otherwise an estimate (≈): short words from the built-in dictionary → B1, other dictionary words → B2, rare words → C1 */
function guessCefr(w){const k=String(w).toLowerCase().trim();const b=wordBank().find(x=>x.w.toLowerCase()===k);if(b)return {c:b.cefr,g:false};const cr=critAll().find(x=>x.w.toLowerCase()===k);if(cr)return {c:cr.cefr,g:false};
  const single=!/\s/.test(k);const r=single?lookupRu(k):null;if(!single)return {c:'B2',g:true};if(r)return {c:k.length<=6?'B1':'B2',g:true};return {c:'C1',g:true}}

/* ---------- word bank (base VOCAB + BANKW) with CEFR and frequency in exam-format texts ---------- */
const C1_BASE=new Set('adjacent analogous arid coherent coincide commodity constrain contaminate contend converge deplete deteriorate exploit facilitate feasible fluctuate foster hypothesis incentive infer inhabit intensify irrigation mitigate notable plausible precede predominantly prevalent prolonged remnant resilient scarce sediment sustain terrain thrive undermine viable cohesion conversely optimize renowned degradation depletion captivate curate excavate evoke innate mandatory complimentary civic ambiguous allocate advocate accumulate artifact attribute (to) assert bias compensate derive distinct exceed fragment implement outweigh perceive phenomenon prominent prompt reinforce speculate subsequent substantial trait undergo'.split(' ').concat(['attribute (to)']));
let _bank=null;
function wordBank(){if(_bank)return _bank;const seen=new Set();const out=[];
  VOCAB.forEach(([w,ru,ex,tag])=>{const k=w.toLowerCase();if(seen.has(k))return;seen.add(k);const cefr=tag==='campus'||tag==='email'?'B1':tag==='write'||tag==='disc'?'B2':C1_BASE.has(w)?'C1':'B2';out.push({w,ru,ex,cefr,tag})});
  BANKW.forEach(([w,ru,ex,cefr,tag])=>{const k=w.toLowerCase();if(seen.has(k))return;seen.add(k);out.push({w,ru,ex,cefr,tag})});
  /* frequency: how often the word family occurs in all practice texts of the site (they follow the ETS format) */
  const parts=[];CTW.forEach(x=>parts.push(x.p));[RDL,PAS].forEach(a=>a.forEach(x=>{parts.push(x.text);x.qs.forEach(q=>parts.push(q.q,...q.o))}));CONV.forEach(x=>{x.lines.forEach(l=>parts.push(l[1]));x.qs.forEach(q=>parts.push(q.q,...q.o))});
  [ANN,TALK].forEach(a=>a.forEach(x=>{parts.push(x.text);x.qs.forEach(q=>parts.push(q.q,...q.o))}));LCR.forEach(x=>parts.push(x.s,...x.o));LR.forEach(x=>parts.push(...x.s));INTERVIEW.forEach(x=>parts.push(...x.q));EMAILS.forEach(x=>parts.push(x.sit,...x.g));DISC.forEach(x=>parts.push(x.prof,x.a[1],x.b[1]));BAS.forEach(x=>parts.push(x.c,x.a.replace(/[|*]/g,' ')));
  const text=' '+parts.join(' ').toLowerCase().replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ')+' ';const cnt={};text.split(' ').forEach(t=>{if(t)cnt[t]=(cnt[t]||0)+1});
  out.forEach(b=>{const base=b.w.toLowerCase().replace(/\s*\(.*\)|…|\.\.\./g,'').trim();if(base.includes(' ')){b.freq=(text.split(' '+base+' ').length-1);return}
    let f=0;if(base.length<=4){[base,base+'s',base+'es',base+'d',base+'ed',base+'ing'].forEach(t=>f+=cnt[t]||0)}
    else{const stem=base.replace(/e$/,'');for(const t in cnt){if(t===base||(t.startsWith(stem)&&t.length<=base.length+4&&/^(s|es|d|ed|ing|ion|ions|ly|al|ive|ment|ments|er|ers|ity|y|ies|ied)?$/.test(t.slice(stem.length).replace(/^e/,''))))f+=cnt[t]}}b.freq=f});
  _bank=out;return out}
const vocabLevel=()=>{const t=targetOverall();return t<=3.5?'B1':t<=4.5?'B2':'C1'};
const LVL_ORDER={B1:['B1','B2','C1'],B2:['B2','B1','C1'],C1:['C1','B2','B1']};
const critAll=()=>CRIT.flatMap(g=>g.items.map(([w,ru,where,cefr])=>({w,ru,where,cefr,group:g.id,gtitle:g.title,sec:g.sec})));

/* ---------- daily new words: 10–15 per day = up to 4 critical + bank words of the needed level ---------- */
function introduceToday(){const k=todayKey();const intro=store.get('vintro',{});if(intro[k])return intro[k];
  const n=+settings.vocabDaily||12;const cards=myWords();const have=new Set(cards.map(c=>c.w.toLowerCase()));const picked=[];
  const crit=critAll().filter(c=>!have.has(c.w.toLowerCase())).slice(0,Math.min(4,Math.round(n/3)));
  const fid=crit.length?addFolder('★ Критически важные'):null;
  crit.forEach(c=>{cards.push({w:c.w,ru:c.ru,ex:'',where:c.where,cefr:c.cefr,src:'crit',folder:fid,added:k,box:0,due:0});picked.push(c.w)});
  const order=LVL_ORDER[vocabLevel()];const bank=wordBank().filter(b=>!have.has(b.w.toLowerCase())).sort((a,b)=>order.indexOf(a.cefr)-order.indexOf(b.cefr)||b.freq-a.freq);
  const bf=addFolder('Слова экзамена');
  bank.slice(0,n-crit.length).forEach(b=>{cards.push({w:b.w,ru:b.ru,ex:b.ex,cefr:b.cefr,src:'bank',folder:bf,added:k,box:0,due:0});picked.push(b.w)});
  saveCards(cards);intro[k]=picked;const keys=Object.keys(intro).sort();while(keys.length>60)delete intro[keys.shift()];store.set('vintro',intro);return picked}
const isDue=c=>!c.due||c.due<=Date.now();
const dueCards=()=>myWords().filter(isDue);
function dailyCounts(){const k=todayKey();const intro=store.get('vintro',{})[k];const n=intro?intro.length:(+settings.vocabDaily||12);const due=myWords().filter(c=>isDue(c)&&c.added!==k).length;return {n,due,done:store.get('wrev','')===k}}

/* ---------- flashcard session ---------- */
function rateCard(w,g){const c=myWords();const x=c.find(z=>z.w===w);if(!x)return;
  if(g===0){x.box=0;x.lapses=(x.lapses||0)+1;x.due=Date.now()+10*60000}else if(g===1){x.box=Math.max(1,x.box||0);x.due=Date.now()+INTV[x.box]*864e5-36e5}else{x.box=Math.min(INTV.length-1,(x.box||0)+1);x.due=Date.now()+INTV[x.box]*864e5-36e5}
  x.reps=(x.reps||0)+1;saveCards(c)}
/* ---------- "learned" checkmark: a manual mark wins; otherwise a card counts as learned at box ≥ 4 ---------- */
const isLearned=c=>c.learned===true||(c.learned!==false&&(c.box||0)>=4);
const learnedList=()=>myWords().filter(isLearned);
/* marks / unmarks a word; a word that is not a card yet (bank, critical list) becomes one */
function setLearned(w,on,extra){const c=myWords();let x=c.find(z=>z.w.toLowerCase()===String(w).toLowerCase());
  if(!x){if(!on)return;x=Object.assign({w,added:todayKey(),box:0,due:0},extra||{});c.push(x)}
  x.learned=!!on;if(on){x.box=Math.max(x.box||0,4);x.due=Date.now()+INTV[x.box]*864e5-36e5}else{x.box=0;x.due=0}
  saveCards(c)}
const lcheck=(w,on)=>`<label class="lchk" title="Отметить как выученное"><input type="checkbox" data-lw="${esc(w)}" ${on?'checked':''}><span>выучено</span></label>`;
/* extra(w) → fields for a new card when a non-card word is checked */
function bindLearnChecks(root,extra,after){$$('input[data-lw]',root).forEach(cb=>cb.onchange=()=>{setLearned(cb.dataset.lw,cb.checked,extra?extra(cb.dataset.lw):null);
  toast(cb.checked?'«'+cb.dataset.lw+'» — выучено ✓':'«'+cb.dataset.lw+'» вернулось в повторение');after&&after()})}

/* ---------- knowledge test: only learned words ---------- */
const normAns=s=>String(s||'').toLowerCase().replace(/\(.*?\)|…|\.\.\./g,' ').replace(/[^a-z' -]/g,' ').replace(/\s+/g,' ').trim();
const canType=x=>{const v=normAns(x.w.split('/')[0]);return v&&v.split(' ').length<=3&&!!x.ru};
function quizDistractors(x,n){const pool=[...new Set(myWords().filter(z=>z.w!==x.w&&z.ru&&z.ru!==x.ru).map(z=>z.ru).concat(wordBank().filter(b=>b.w!==x.w&&b.ru!==x.ru).map(b=>b.ru)))];
  const same=pool.filter(r=>myWords().concat(wordBank()).some(z=>z.ru===r&&z.cefr===x.cefr));return shuffle(same.length>=n?same:pool).slice(0,n)}
function quiz(el,list,opt){opt=opt||{};const title=opt.title||'Проверка выученных слов';
  if(!list.length){el.innerHTML=`<section class="card"><h2>${esc(title)}</h2><p>Выученных слов пока нет.</p><p class="small muted">Поставьте галочку «выучено» у слов в «Все карточки», «Слова экзамена», «Критически важные» или на обороте карточки. Слова, которые вы трижды подряд отметили «Знаю» в карточках, тоже считаются выученными.</p></section>`;return}
  let mode=store.get('quizMode','mix'),size=store.get('quizSize',20);
  const start=()=>{el.innerHTML=`<section class="card"><h2>${esc(title)}</h2><p class="small">Выученных слов: <b>${list.length}</b>. Ошибка снимает галочку «выучено» — слово вернётся в ежедневное повторение.</p>
    <div class="col"><span class="small muted">Формат</span><div class="subnav">${[['mix','Смешанно'],['choice','Выбрать перевод'],['type','Написать по-английски']].map(([k,n])=>`<button data-m="${k}" class="${k===mode?'on':''}">${n}</button>`).join('')}</div>
    <span class="small muted">Сколько слов</span><div class="subnav">${[10,20,50,0].map(n=>`<button data-n="${n}" class="${n===size?'on':''}">${n?n:'Все ('+list.length+')'}</button>`).join('')}</div></div>
    ${(()=>{const h=store.get('quizzes',[]).slice(-1)[0];return h?`<p class="tiny muted">Прошлая проверка: ${fmtDate(h.date)} — ${h.ok} из ${h.n}</p>`:''})()}
    <div class="row"><button class="pri big" id="qgo">Начать проверку</button></div></section>`;
    $$('[data-m]',el).forEach(b=>b.onclick=()=>{mode=b.dataset.m;store.set('quizMode',mode);start()});$$('[data-n]',el).forEach(b=>b.onclick=()=>{size=+b.dataset.n;store.set('quizSize',size);start()});
    $('#qgo').onclick=run};
  const run=()=>{const items=shuffle(list).slice(0,size||list.length);let i=0,ok=0;const wrong=[];
    const step=()=>{if(!el.isConnected)return;if(i>=items.length)return finish();const x=myWords().find(z=>z.w===items[i].w)||items[i];
      let kind=mode==='mix'?(Math.random()<.5?'choice':'type'):mode;if(kind==='type'&&!canType(x))kind='choice';if(kind==='choice'&&!x.ru)kind=canType(x)?'type':'skip';if(kind==='skip'){i++;return step()}
      const head=`<div class="row between"><span class="small muted">${i+1} / ${items.length} · верно ${ok}</span>${cefrBadge(x.cefr,x.cefrGuess)}</div><div class="meter"><i style="width:${i/items.length*100}%;background:var(--accent)"></i></div>`;
      const done=(right,shown)=>{if(right)ok++;else{wrong.push(x);setLearned(x.w,false)}
        el.querySelector('#qfb').innerHTML=`<div class="fb ${right?'ok':'bad'}">${right?'Верно!':'Неверно. Правильно: '+shown}</div>${right?'':'<p class="tiny muted">Слово вернулось в повторение.</p>'}<div class="row" style="justify-content:flex-end"><button class="pri" id="qnext">${i+1<items.length?'Дальше →':'Итог'}</button></div>`;
        const n=$('#qnext');n.focus();n.onclick=()=>{i++;step()}};
      if(kind==='choice'){const opts=shuffle([x.ru].concat(quizDistractors(x,3)));
        el.innerHTML=`<section class="card">${head}<p class="small muted">Выберите перевод</p><div class="fw en" style="font-size:1.7rem;font-weight:800">${esc(x.w)}</div><div class="col" id="qopts">${opts.map((o,k)=>`<button class="opt" data-k="${k}"><b>${k+1}</b>&nbsp; ${esc(o)}</button>`).join('')}</div><div id="qfb"></div></section>`;
        $$('#qopts .opt',el).forEach(b=>b.onclick=()=>{if(b.disabled)return;const pick=opts[+b.dataset.k];$$('#qopts .opt',el).forEach((y,k)=>{y.disabled=true;if(opts[k]===x.ru)y.classList.add('ok')});if(pick!==x.ru)b.classList.add('bad');done(pick===x.ru,esc(x.ru))})}
      else{el.innerHTML=`<section class="card">${head}<p class="small muted">Напишите по-английски</p><div style="font-size:1.35rem;font-weight:700">${esc(x.ru)}</div>${x.where?`<p class="tiny muted">${esc(x.where)}</p>`:''}
        <div class="row"><input type="text" id="qin" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:12rem" placeholder="английское слово"><button class="pri" id="qchk">Проверить</button></div><div id="qfb"></div></section>`;
        const inp=$('#qin');inp.focus();const chk=()=>{if(inp.readOnly)return;inp.readOnly=true;$('#qchk').disabled=true;const a=normAns(inp.value);const variants=x.w.split('/').map(normAns).concat(normAns(x.w));const right=!!a&&variants.some(v=>v===a||v.replace(/^to /,'')===a);done(right,'<span class="en">'+esc(x.w)+'</span>')};
        $('#qchk').onclick=chk;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();chk()}}}};
    const finish=()=>{const n=items.length;const h=store.get('quizzes',[]);h.push({date:todayKey(),n,ok});while(h.length>50)h.shift();store.set('quizzes',h);
      el.innerHTML=`<section class="card"><h2>Результат: ${ok} из ${n}</h2><div class="meter"><i style="width:${n?ok/n*100:0}%;background:var(--${ok/n>=.85?'ok':'L'})"></i></div>
        <p class="small">${ok===n?'Все выученные слова на месте!':'Ошибки сняли галочку «выучено» — эти слова вернулись в ежедневное повторение.'}</p>
        ${wrong.length?`<div class="tw"><table><tbody>${wrong.map(x=>`<tr><td><b class="en">${esc(x.w)}</b> ${cefrBadge(x.cefr,x.cefrGuess)}</td><td>${esc(x.ru||'')}</td></tr>`).join('')}</tbody></table></div>`:''}
        <div class="row"><button class="pri" id="qagain">Новая проверка</button>${wrong.length?'<button id="qwrong">Повторить ошибки карточками</button>':''}</div></section>`;
      $('#qagain').onclick=()=>{list=learnedFrom(opt);start()};const qw=$('#qwrong');if(qw)qw.onclick=()=>study(el,wrong.map(x=>myWords().find(z=>z.w===x.w)||x),{title:'Ошибки проверки'})};
    step()};
  /* 1–4 keys for choices, Enter for next */
  const key=e=>{if(!el.isConnected){document.removeEventListener('keydown',key);return}if(e.target.closest&&e.target.closest('input,textarea,select'))return;const o=$$('#qopts .opt:not(:disabled)',el);
    if(o.length&&['1','2','3','4'].includes(e.key)){const b=o[+e.key-1];if(b)b.click()}else if(e.key==='Enter'){const n=$('#qnext');if(n){e.preventDefault();n.click()}}};
  document.addEventListener('keydown',key);start()}
const learnedFrom=opt=>learnedList().filter(x=>!opt||opt.folder==null||(x.folder||'')===opt.folder);
function study(el,list,opt){opt=opt||{};let deck=shuffle(list.map(c=>c.w));let i=0,open=false;let dir=store.get('cardDir','en');const total=deck.length;let known=0;
  el.innerHTML=`<div class="row between"><b>${esc(opt.title||'Карточки')}</b><div class="subnav"><button data-dir="en" class="${dir==='en'?'on':''}">EN → RU</button><button data-dir="ru" class="${dir==='ru'?'on':''}">RU → EN</button></div></div>
    <div class="card flash" id="fc" tabindex="0" aria-live="polite"></div><div class="row" id="fbtn" style="justify-content:center"></div><p class="tiny muted" style="text-align:center">Пробел — перевернуть · 1 не помню · 2 трудно · 3 знаю</p>`;
  const fc=el.querySelector('#fc'),fb=el.querySelector('#fbtn');
  $$('[data-dir]',el).forEach(b=>b.onclick=()=>{dir=b.dataset.dir;store.set('cardDir',dir);$$('[data-dir]',el).forEach(x=>x.classList.toggle('on',x===b));open=false;draw()});
  const draw=()=>{if(!el.isConnected)return;if(i>=deck.length){fc.innerHTML=`<span class="fw">${total?'Готово!':'Нечего повторять'}</span><span class="muted small">${total?`Карточек: ${total} · с первого раза: ${known}`:'Новые карточки появятся по расписанию повторений.'}</span>`;fb.innerHTML='';opt.onFinish&&opt.onFinish();return}
    const x=myWords().find(z=>z.w===deck[i]);if(!x){i++;return draw()}
    const front=dir==='en'?`<span class="fw en">${esc(x.w)}</span>`:`<span class="fw" style="font-size:1.35rem">${esc(x.ru||'— без перевода —')}</span>`;
    fc.innerHTML=open?`<span class="small muted">${i+1} / ${deck.length} ${cefrBadge(x.cefr,x.cefrGuess)}</span><span class="fw en">${esc(x.w)}</span><span style="font-size:1.12rem">${esc(x.ru||'— перевод не сохранён —')}</span>${x.ex?`<span class="small en muted"><i>${esc(x.ex)}</i></span>`:''}${x.ctx?`<span class="small en muted"><i>${esc(x.ctx)}</i></span>`:''}${x.where?`<span class="small muted">Где встречается: ${esc(x.where)}</span>`:''}
        <span class="row small" style="justify-content:center"><label class="muted">Папка</label><select id="cf">${folderOptions(x.folder||'')}</select>${lcheck(x.w,isLearned(x))}</span>`
      :`<span class="small muted">${i+1} / ${deck.length} ${cefrBadge(x.cefr,x.cefrGuess)}</span>${front}<span class="small muted">вспомните ${dir==='en'?'перевод':'английское слово'} и нажмите</span>`;
    fb.innerHTML=open?'<button data-g="0">1 · Не помню</button><button data-g="1">2 · Трудно</button><button class="pri" data-g="2">3 · Знаю</button>':'<button data-say>🔊</button><button class="pri" data-open>Показать</button>';
    bindLearnChecks(fc);const cf=fc.querySelector('#cf');if(cf)bindFolderSelect(cf,id=>{const c=myWords();const y=c.find(z=>z.w===x.w);if(y){y.folder=id;saveCards(c);toast(id?'В папке «'+folderName(id)+'»':'Убрано из папки')}});
    const o=fb.querySelector('[data-open]');if(o)o.onclick=()=>{open=true;draw()};const s=fb.querySelector('[data-say]');if(s)s.onclick=()=>speak(x.w.replace(/…/g,''),'W',.9);
    $$('[data-g]',fb).forEach(b=>b.onclick=()=>{const g=+b.dataset.g;rateCard(x.w,g);if(g===0)deck.push(x.w);else if(g===2&&!(x.lapses>0))known++;i++;open=false;draw()})};
  fc.onclick=e=>{if(e.target.closest('select,button'))return;if(!open&&i<deck.length){open=true;draw()}};
  const key=e=>{if(!el.isConnected){document.removeEventListener('keydown',key);return}if(e.target.closest&&e.target.closest('input,textarea,select'))return;
    if(e.key===' '&&!open&&i<deck.length){e.preventDefault();open=true;draw()}else if(open&&['1','2','3'].includes(e.key)){const b=fb.querySelector(`[data-g="${+e.key-1}"]`);if(b)b.click()}};
  document.addEventListener('keydown',key);draw()}

/* ---------- manual add form (words page and practice) ---------- */
function addWordForm(box,opts){opts=opts||{};box.innerHTML=`<div class="col" style="gap:8px"><div class="row"><input type="text" id="aw" placeholder="Английское слово или фраза" style="flex:1;min-width:12rem" value="${esc(opts.w||'')}"><button id="atr">🌐 Перевести</button></div>
  <input type="text" id="ar" placeholder="Перевод"><input type="text" id="ax" placeholder="Пример или предложение из задания (необязательно)" value="${esc(opts.ctx||'')}">
  <div class="row"><label class="small">Уровень</label><select id="alv"><option value="">авто</option><option>B1</option><option>B2</option><option>C1</option></select><label class="small">Папка</label><select id="af">${folderOptions(store.get('lastFolder',''))}</select><button class="pri" id="aok">Добавить в карточки</button><span class="small muted" id="amsg"></span></div></div>`;
  const w=box.querySelector('#aw'),r=box.querySelector('#ar'),f=box.querySelector('#af');bindFolderSelect(f,()=>{});
  const fill=async()=>{const v=w.value.trim();if(!v)return;const l=lookupRu(v);if(l){r.value=l.ru;return}box.querySelector('#amsg').textContent='Перевожу…';try{r.value=await translateOnline(v);box.querySelector('#amsg').textContent=''}catch(e){box.querySelector('#amsg').textContent='Онлайн-перевод недоступен — впишите сами'}};
  box.querySelector('#atr').onclick=fill;w.onblur=()=>{if(!r.value)fill()};
  box.querySelector('#aok').onclick=()=>{const v=w.value.trim();if(!v){w.focus();return}const c=myWords();if(c.some(x=>x.w.toLowerCase()===v.toLowerCase())){box.querySelector('#amsg').textContent='Такое слово уже есть в карточках';return}
    const b=wordBank().find(x=>x.w.toLowerCase()===v.toLowerCase());const pick=box.querySelector('#alv').value;const gc=guessCefr(v);c.push({w:v,ru:r.value.trim()||(b?b.ru:''),ex:box.querySelector('#ax').value.trim()||(b?b.ex:''),cefr:pick||gc.c,cefrGuess:!pick&&gc.g,src:'manual',folder:f.value==='__new'?'':f.value,added:todayKey(),box:0,due:0});saveCards(c);
    toast('«'+v+'» добавлено в карточки');w.value='';r.value='';box.querySelector('#ax').value='';w.focus();opts.onAdd&&opts.onAdd()}}

/* =========================================================
   WORDS PAGE: #words/today | crit | bank | folders | all
   ========================================================= */
function words(arg){const tab=['today','crit','bank','folders','all','quiz'].includes(arg)?arg:'today';
  const c=myWords();const learned=c.filter(isLearned).length;
  app.innerHTML=`<section class="col"><h1>Словарь и карточки</h1><p class="muted">Каждый день — ${+settings.vocabDaily||12} новых слов уровня вашей цели (сейчас ${vocabLevel()} ≈ балл ${CEFR_BAND[vocabLevel()]}) и повторение по интервалам. Карточек: ${c.length} · выучено: ${learned}.</p>
    <div class="subnav">${[['today','Сегодня'],['crit','★ Критически важные'],['bank','Слова экзамена'],['folders','Папки'],['all','Все карточки и добавление'],['quiz','✓ Проверить выученные ('+learned+')']].map(([k,n])=>`<a class="btn ${k===tab?'pri':''}" href="#words/${k}" style="padding:7px 12px;font-size:.88rem">${n}</a>`).join('')}</div></section><div id="wbody" class="col" style="gap:16px"></div>`;
  ({today:wToday,crit:wCrit,bank:wBank,folders:wFolders,all:wAll,quiz:el=>quiz(el,learnedList())})[tab]($('#wbody'))}
function wToday(el){const picked=introduceToday();const k=todayKey();const c=myWords();const newC=c.filter(x=>picked.includes(x.w));const rev=c.filter(x=>isDue(x)&&!picked.includes(x.w));
  el.innerHTML=`<section class="card"><div class="row between"><h2>Карточки на сегодня</h2><label class="small row" style="gap:6px">Новых в день <select id="vd">${[10,12,15].map(n=>`<option ${n==(+settings.vocabDaily||12)?'selected':''}>${n}</option>`).join('')}</select></label></div>
    <p class="small">Новых: <b>${newC.length}</b> (из них критически важных: ${newC.filter(x=>x.src==='crit').length}) · на повтор: <b>${rev.length}</b>${store.get('wrev','')===k?' · <span style="color:var(--ok)">✓ сегодня уже пройдено</span>':''}</p>
    <div class="row" style="flex-wrap:wrap;gap:6px">${newC.map(x=>`<span class="wchip"><b class="en">${esc(x.w)}</b> ${cefrBadge(x.cefr,x.cefrGuess)}</span>`).join('')}</div>
    <div id="deck"></div></section>
    <p class="small muted">Слова подбираются под общую цель (${targetOverall().toFixed(1)}): до 3.5 — B1, 4–4.5 — B2, 5+ — C1; сначала те, что чаще встречаются в текстах формата экзамена. Каждый день добавляются и 3–4 «критически важных» слова из формулировок вопросов.</p>`;
  $('#vd').onchange=e=>{settings.vocabDaily=+e.target.value;saveSettings();toast('С завтрашнего дня — '+e.target.value+' новых слов')};
  const list=newC.concat(rev.filter(x=>!newC.includes(x)));study($('#deck'),list,{title:'Новые и повтор',onFinish:()=>{if(list.length)store.set('wrev',todayKey())}})}
function wCrit(el){const have=new Set(myWords().map(x=>x.w.toLowerCase()));
  el.innerHTML=`<div class="callout"><b>Зачем эти слова</b><span class="small">Это язык самих вопросов и инструкций. Тема текстов меняется, а формулировки «What can be inferred…», «The author mentions X in order to…», «closest in meaning to» повторяются в каждом тесте. Если не узнавать их мгновенно, теряется время и смысл вопроса. Учите наизусть: кнопка «Учить группу» кладёт её в отдельную папку карточек.</span></div>
  ${CRIT.map(g=>`<section class="card"><div class="row between"><span class="tag ${g.sec==='G'?'':g.sec}" style="${g.sec==='G'?'color:var(--accent)':''}">${CRIT_SEC[g.sec]}</span><div class="row"><button data-learn="${g.id}">Учить группу карточками</button></div></div>
    <h2>${esc(g.title)}</h2><p class="small muted">Где: ${esc(g.where)}</p>
    <div class="tw"><table><thead><tr><th>Английский</th><th>Перевод</th><th>Где встречается</th><th>Уровень</th><th></th></tr></thead><tbody>${g.items.map(([w,ru,where,cf])=>{const card=myWords().find(z=>z.w.toLowerCase()===w.toLowerCase());return `<tr><td class="en"><b>${esc(w)}</b>${card&&!isLearned(card)?' <span class="tiny" style="color:var(--ok)">в карточках</span>':''}</td><td>${esc(ru)}</td><td class="small muted en">${esc(where)}</td><td>${cefrBadge(cf)}</td><td>${lcheck(w,!!card&&isLearned(card))}</td></tr>`}).join('')}</tbody></table></div></section>`).join('')}
  <div class="row"><button class="pri" id="learnAll">Все критически важные — в карточки</button></div>`;
  const learn=ids=>{const c=myWords();const have=new Set(c.map(x=>x.w.toLowerCase()));let n=0;CRIT.filter(g=>ids.includes(g.id)).forEach(g=>{const fid=addFolder('★ '+g.title);g.items.forEach(([w,ru,where,cf])=>{if(have.has(w.toLowerCase())){const x=c.find(z=>z.w.toLowerCase()===w.toLowerCase());if(x&&x.src==='crit')x.folder=fid;return}c.push({w,ru,where,cefr:cf,src:'crit',folder:fid,added:todayKey(),box:0,due:0});n++})});saveCards(c);return n};
  $$('[data-learn]',el).forEach(b=>b.onclick=()=>{const n=learn([b.dataset.learn]);const g=CRIT.find(x=>x.id===b.dataset.learn);toast(n?`Добавлено ${n} карточек в папку «★ ${g.title}»`:'Эта группа уже в карточках');const fid=addFolder('★ '+g.title);location.hash='#words/folders';setTimeout(()=>openFolder(fid),60)});
  $('#learnAll').onclick=()=>{const n=learn(CRIT.map(g=>g.id));toast('Добавлено '+n+' карточек');words('crit')};
  bindLearnChecks(el,w=>{const it=critAll().find(z=>z.w===w)||{};return {ru:it.ru,where:it.where,cefr:it.cefr,src:'crit',folder:addFolder('★ '+(it.gtitle||'Критически важные'))}})}
function wBank(el){const B=wordBank();const have=new Set(myWords().map(x=>x.w.toLowerCase()));let lv=store.get('bankLv',vocabLevel());
  const draw=()=>{const list=B.filter(b=>lv==='all'||b.cefr===lv).sort((a,b)=>b.freq-a.freq);
    el.innerHTML=`<section class="card"><h2>Слова экзамена</h2><p class="small muted">${B.length} слов: академическая лексика (семейства Academic Word List) и темы, которые ETS называет для TOEFL 2026 — биология, науки о Земле, история, бизнес, жизнь кампуса. «В заданиях» — сколько раз слово (с формами) встречается в текстах и вопросах этого сайта, составленных по формату экзамена.</p>
      <div class="subnav">${['B1','B2','C1','all'].map(l=>`<button data-l="${l}" class="${l===lv?'on':''}">${l==='all'?'Все':l+' · балл '+CEFR_BAND[l]} (${l==='all'?B.length:B.filter(b=>b.cefr===l).length})</button>`).join('')}</div>
      <div class="tw"><table><thead><tr><th>Слово</th><th>Перевод</th><th class="n">В заданиях</th><th></th></tr></thead><tbody>${list.map(b=>`<tr><td><b class="en">${esc(b.w)}</b> ${cefrBadge(b.cefr)}<br><span class="tiny muted en">${esc(b.ex||'')}</span></td><td>${esc(b.ru)}</td><td class="n">${b.freq||'—'}</td><td class="row" style="gap:6px;flex-wrap:nowrap">${have.has(b.w.toLowerCase())?'<span class="tiny" style="color:var(--ok)" title="в карточках">✓</span>':`<button data-add="${esc(b.w)}" style="padding:4px 9px" title="в карточки">＋</button>`}${(c=>lcheck(b.w,!!c&&isLearned(c)))(myWords().find(z=>z.w.toLowerCase()===b.w.toLowerCase()))}</td></tr>`).join('')}</tbody></table></div></section>`;
    $$('[data-l]',el).forEach(b=>b.onclick=()=>{lv=b.dataset.l;store.set('bankLv',lv);draw()});
    bindLearnChecks(el,w=>{const b=B.find(z=>z.w===w)||{};return {ru:b.ru,ex:b.ex,cefr:b.cefr,src:'bank',folder:addFolder('Слова экзамена')}},()=>{have.clear();myWords().forEach(x=>have.add(x.w.toLowerCase()))});
    $$('[data-add]',el).forEach(btn=>btn.onclick=()=>{const b=B.find(x=>x.w===btn.dataset.add);const c=myWords();c.push({w:b.w,ru:b.ru,ex:b.ex,cefr:b.cefr,src:'bank',folder:store.get('lastFolder','')||addFolder('Слова экзамена'),added:todayKey(),box:0,due:0});saveCards(c);have.add(b.w.toLowerCase());btn.outerHTML='<span class="tiny" style="color:var(--ok)">✓</span>';toast('«'+b.w+'» в карточках')})};draw()}
function openFolder(id){const el=$('#wbody');if(!el)return;const list=myWords().filter(x=>(x.folder||'')===id);el.innerHTML=`<section class="card"><a href="#words/folders" class="small">← Все папки</a><div id="deck"></div></section>`;study($('#deck'),list,{title:(id?folderName(id):'Без папки')+' · все карточки папки'})}
function wFolders(el){const c=myWords();const draw=()=>{const f=folders();const rows=[{id:'',name:'Без папки'}].concat(f).map(x=>{const cs=c.filter(z=>(z.folder||'')===x.id);if(!x.id&&!cs.length)return '';
    return `<div class="dtask"><div class="col" style="gap:2px;flex:1"><b>${esc(x.name)}</b><span class="small muted">${cs.length} карт. · выучено ${cs.filter(isLearned).length} · к повтору ${cs.filter(isDue).length}</span></div><button data-open="${x.id}" class="pri">Учить</button>${cs.some(isLearned)?`<button data-quiz="${x.id}">Проверить выученные</button>`:''}${x.id?`<button data-ren="${x.id}">Переименовать</button><button data-del="${x.id}">Удалить</button>`:''}</div>`}).join('');
    el.innerHTML=`<section class="card"><h2>Папки</h2><p class="small muted">Раскладывайте карточки по папкам и повторяйте папку отдельно: «Учить» показывает все карточки папки, не дожидаясь расписания. Папку можно выбрать на обороте карточки, в списке «Все карточки» и при добавлении слова.</p><div class="col" style="gap:0">${rows||'<p class="small muted">Пока нет карточек.</p>'}</div>
      <div class="row"><input type="text" id="fn" placeholder="Например: Биология, Слова из лекций" style="flex:1;min-width:12rem"><button id="fadd">Создать папку</button></div></section>`;
    $$('[data-open]',el).forEach(b=>b.onclick=()=>openFolder(b.dataset.open));
    $$('[data-quiz]',el).forEach(b=>b.onclick=()=>{const id=b.dataset.quiz;el.innerHTML='<a href="#words/folders" class="small">← Все папки</a><div id="qbox"></div>';quiz($('#qbox'),learnedFrom({folder:id}),{title:'Проверка: '+(id?folderName(id):'Без папки'),folder:id})});
    $$('[data-ren]',el).forEach(b=>b.onclick=()=>{const n=prompt('Новое название',folderName(b.dataset.ren));if(n&&n.trim()){const f=folders();f.find(x=>x.id===b.dataset.ren).name=n.trim();store.set('folders',f);draw()}});
    $$('[data-del]',el).forEach(b=>b.onclick=()=>{if(!confirm('Удалить папку? Карточки останутся «без папки».'))return;store.set('folders',folders().filter(x=>x.id!==b.dataset.del));const cc=myWords();cc.forEach(x=>{if(x.folder===b.dataset.del)x.folder=''});saveCards(cc);c.splice(0,c.length,...cc);draw()});
    const mk=()=>{if(addFolder($('#fn').value)){toast('Папка создана');draw()}};$('#fadd').onclick=mk;$('#fn').onkeydown=e=>{if(e.key==='Enter')mk()}};draw()}
function wAll(el){let ff=store.get('allFolder','*'),q='',lf=store.get('allLearned','*');
  el.innerHTML=`<section class="card"><h2>Добавить слово вручную</h2><div id="addf"></div><p class="tiny muted">Ещё быстрее: в любом задании дважды щёлкните по слову → «★ В мои слова», или нажмите «＋ Слово в карточки» на странице тренировки.</p></section>
    <section class="card"><div class="row between"><h2>Все карточки</h2><div class="row"><input type="text" id="qs" placeholder="Поиск" style="width:10rem"><select id="lf"><option value="*">Все</option><option value="1">Только выученные</option><option value="0">Не выученные</option></select><select id="ff"><option value="*">Все папки</option>${folderOptions(ff==='*'?'':ff).replace('<option value="__new">+ Новая папка…</option>','')}</select></div></div><div id="lst" class="tw"></div></section>`;
  if(ff!=='*')$('#ff').value=ff;$('#lf').value=lf;
  const draw=()=>{const c=myWords();const list=c.map((x,i)=>[x,i]).filter(([x])=>(ff==='*'||(x.folder||'')===ff)&&(lf==='*'||(lf==='1')===isLearned(x))&&(!q||x.w.toLowerCase().includes(q)||(x.ru||'').toLowerCase().includes(q))).reverse();
    $('#lst').innerHTML=list.length?`<table><tbody>${list.map(([x,i])=>`<tr><td><b class="en">${esc(x.w)}</b> ${cefrBadge(x.cefr,x.cefrGuess)} <select data-lv="${i}" aria-label="уровень" style="padding:2px 4px;font-size:.75rem">${['B1','B2','C1'].map(l=>`<option ${l===x.cefr?'selected':''}>${l}</option>`).join('')}</select><br><span class="tiny muted">${x.src==='crit'?'★ критически важное':x.src==='bank'?'слово экзамена':x.src==='manual'?'добавлено вручную':'из задания'} · ${isLearned(x)?'выучено':'коробка '+(x.box||0)}</span><br>${lcheck(x.w,isLearned(x))}</td>
      <td><input type="text" data-ru="${i}" value="${esc(x.ru||'')}" placeholder="перевод" style="width:12rem"></td><td><select data-f="${i}">${folderOptions(x.folder||'')}</select></td><td><button data-d="${i}" aria-label="Удалить">✕</button></td></tr>`).join('')}</tbody></table>`:'<p class="small muted">Нет карточек.</p>';
    $$('[data-lv]').forEach(s=>s.onchange=()=>{const cc=myWords();cc[+s.dataset.lv].cefr=s.value;cc[+s.dataset.lv].cefrGuess=false;saveCards(cc);draw()});
    $$('[data-ru]').forEach(inp=>inp.onchange=()=>{const cc=myWords();cc[+inp.dataset.ru].ru=inp.value;saveCards(cc)});
    $$('[data-f]').forEach(s=>bindFolderSelect(s,id=>{const cc=myWords();cc[+s.dataset.f].folder=id;saveCards(cc);toast(id?'Перемещено в «'+folderName(id)+'»':'Без папки')}));
    $$('[data-d]').forEach(b=>b.onclick=()=>{const cc=myWords();cc.splice(+b.dataset.d,1);saveCards(cc);draw()});
    bindLearnChecks($('#lst'),null,draw)};
  addWordForm($('#addf'),{onAdd:draw});$('#ff').onchange=e=>{ff=e.target.value;store.set('allFolder',ff);draw()};$('#lf').onchange=e=>{lf=e.target.value;store.set('allLearned',lf);draw()};$('#qs').oninput=e=>{q=e.target.value.toLowerCase().trim();draw()};draw()}

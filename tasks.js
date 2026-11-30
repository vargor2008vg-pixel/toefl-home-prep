/* TOEFL Home Prep — task runners. Every runner: run(el, item, ctx)
   ctx = {exam:boolean, onDone(result)}; result = {ok, max, ...}
   practice mode: instant feedback, hints depend on level; exam mode: no feedback, "Next" only. */
'use strict';
const RUN={};
const head=(type,right)=>`<div class="row between"><span class="tag ${TYPE_SEC[type]}">${TYPE_NAME[type]}</span><span class="row small muted">${right||''}</span></div>`;
const lvlNote=()=>`<span class="tiny muted">цель ${SEC_NAME[LV().sec]} ${LV().target.toFixed(1)} · ${LV().name}</span>`;

/* ---------- shared: multiple-choice questions ---------- */
function qsHTML(qs,start){return qs.map((q,qi)=>`<div class="q" data-q="${qi}"><b class="en">${(start||0)+qi+1}. ${esc(q.q)}</b>${q.o.map((o,oi)=>`<button class="opt" data-o="${oi}"><b>${'ABCD'[oi]}</b>&nbsp; ${esc(o)}</button>`).join('')}</div>`).join('')}
/* practice: answer locks + colours; exam: selectable until Next. Returns {score(), answered()} */
function bindMCQ(root,qs,exam,onAll){const ans=new Array(qs.length).fill(null);let n=0;
  $$('.q',root).forEach(b=>{const qi=+b.dataset.q;const q=qs[qi];$$('.opt',b).forEach(o=>o.onclick=()=>{
    if(exam){$$('.opt',b).forEach(x=>x.classList.remove('sel'));o.classList.add('sel');if(ans[qi]==null)n++;ans[qi]=+o.dataset.o;if(onAll&&n===qs.length)onAll(score());return}
    if(ans[qi]!=null)return;ans[qi]=+o.dataset.o;n++;$$('.opt',b).forEach((x,j)=>{x.disabled=true;if(j===q.a)x.classList.add('ok')});if(ans[qi]!==q.a)o.classList.add('bad');if(n===qs.length&&onAll)onAll(score())})});
  const score=()=>ans.reduce((s,a,i)=>s+(a===qs[i].a?1:0),0);return {score,answered:()=>n}}
function nextBtn(label){return `<div class="row" style="justify-content:flex-end"><button class="pri big" data-next>${label||'Далее →'}</button></div>`}
function practiceTimer(el,sec,label){const t=el.querySelector('[data-timer]');if(!t)return null;return countdown(sec*LV().time,t,()=>{t.textContent=label||'время вышло';toast('Время вышло — на экзамене вы бы уже перешли дальше')})}

/* ---------- Reading: Complete the Words ---------- */
function ctwHTML(p,hints){let gaps=0,alt=0;return splitSent(p).map((s,si)=>s.split(/(\s+)/).map(tok=>{const m=tok.match(/^([A-Za-z]+)([^A-Za-z]*)$/);
  if(!m)return esc(tok);const w=m[1];if(si===0||gaps>=10||w.length<2)return esc(tok);alt++;if(alt%2)return esc(tok);gaps++;const keep=Math.floor(w.length/2);const miss=w.slice(keep);
  return `<span class="gw">${esc(w.slice(0,keep))}<span class="gap" data-a="${esc(miss.toLowerCase())}" data-w="${esc(w)}">${[...miss].map(()=>`<input maxlength="1" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="буква">`).join('')}</span>${hints?`<sup>${miss.length}</sup>`:''}</span>${esc(m[2])}`}).join('')).join(' ')}
RUN.ctw=(el,it,ctx)=>{
  el.innerHTML=`${ctx.exam?'':head('ctw',`${lvlNote()} <span class="timer" data-timer></span>`)}
  <p class="small muted">Fill in the missing letters in the paragraph. ${ctx.exam?'':'Половина каждого второго слова скрыта: <i>people → peo___</i>. Одна клетка — одна буква.'}</p>
  <p class="en ctw">${ctwHTML(it.p,!ctx.exam&&LV().hints)}</p><div data-fb></div>${ctx.exam?nextBtn():'<div class="row"><button class="pri" data-check>Проверить</button></div>'}`;
  const ins=$$('.ctw input',el);ins.forEach((i,k)=>{i.addEventListener('input',()=>{i.value=i.value.replace(/[^A-Za-z]/g,'').slice(-1);if(i.value&&ins[k+1])ins[k+1].focus()});
    i.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!i.value&&ins[k-1]){e.preventDefault();ins[k-1].value='';ins[k-1].focus()}else if(e.key==='ArrowLeft'&&ins[k-1])ins[k-1].focus();else if(e.key==='ArrowRight'&&ins[k+1])ins[k+1].focus()})});
  const grade=reveal=>{let ok=0;const wrong=[];$$('.gap',el).forEach(g=>{const lt=$$('input',g);const u=lt.map(x=>x.value.toLowerCase()).join('');const r=u===g.dataset.a;if(r)ok++;else wrong.push([g.dataset.w,u]);
      if(reveal)lt.forEach((x,k)=>{x.readOnly=true;if(!r)x.value=g.dataset.a[k];x.classList.add(r?'ok':'bad')})});return {ok,wrong}};
  if(ctx.exam){el.querySelector('[data-next]').onclick=()=>ctx.onDone({ok:grade(false).ok,max:10});return}
  const tm=practiceTimer(el,180);
  el.querySelector('[data-check]').onclick=e=>{e.target.disabled=true;tm&&tm.stop();const g=grade(true);
    el.querySelector('[data-fb]').innerHTML=`<div class="fb ${g.ok>=8?'ok':'bad'}">Верно ${g.ok} из 10</div>${g.wrong.length?`<p class="small">Правильно: ${g.wrong.map(([w,u])=>`<b>${esc(w)}</b>${u?` <span class="muted">(у вас «${esc(u)}»)</span>`:''}`).join(', ')}</p>`:''}
      <p class="tiny muted">Двойной клик по любому слову абзаца — перевод.</p>`;ctx.onDone({ok:g.ok,max:10})};
};

/* ---------- Reading: Daily Life & Academic Passage ---------- */
function readingRun(type){return (el,it,ctx)=>{
  const words=wordsIn(it.text);const sec=type==='pas'?420:Math.max(90,it.qs.length*60);
  el.innerHTML=`${ctx.exam?'':head(type,`${lvlNote()} <span class="timer" data-timer></span>`)}
  ${type==='pas'?`<h3 class="en">${esc(it.title)}</h3>`:`<p class="small muted en">${esc(it.title)}</p>`}
  <div class="passage en">${esc(it.text)}</div>
  ${!ctx.exam&&LV().hints?`<p class="tiny muted">${words} слов · ${it.qs.length} вопр. · Двойной клик по слову — перевод. ${type==='pas'?'Сначала прочитайте вопрос, потом ищите ответ в нужном абзаце.':'Обращайте внимание на цель текста и детали (даты, время, условия).'}</p>`:''}
  <div data-qs>${qsHTML(it.qs)}</div><div data-fb></div>${ctx.exam?nextBtn():''}`;
  if(ctx.exam){const m=bindMCQ(el,it.qs,true);el.querySelector('[data-next]').onclick=()=>ctx.onDone({ok:m.score(),max:it.qs.length});return}
  const tm=practiceTimer(el,sec);
  bindMCQ(el,it.qs,false,s=>{tm&&tm.stop();el.querySelector('[data-fb]').innerHTML=`<div class="fb ${s===it.qs.length?'ok':'bad'}">Верно ${s} из ${it.qs.length}</div>`;ctx.onDone({ok:s,max:it.qs.length})})}}
RUN.rdl=readingRun('rdl');RUN.pas=readingRun('pas');

/* ---------- Listening: shared player ---------- */
function speakerHTML(icon,label){return `<div class="speaker" data-spk><div class="av">${icon}</div><div class="col" style="gap:2px"><b class="en">${label}</b><span class="small muted" data-st>Нажмите «Слушать».</span></div></div>`}
/* plays `parts`; enforces play limit; calls onEnd after the first full play */
function player(el,parts,maxPlays,onFirstEnd,autostart){let plays=0;const btn=el.querySelector('[data-play]');const spk=el.querySelector('[data-spk]');const st=el.querySelector('[data-st]');let first=true;
  const go=async()=>{if(plays>=maxPlays)return;plays++;btn.disabled=true;spk.classList.add('talking');st.textContent='Звучит запись…';await speakSeq(parts);if(!el.isConnected)return;spk.classList.remove('talking');
    const left=maxPlays-plays;st.textContent=left>0?`Можно прослушать ещё ${left} раз`:'Запись больше не повторяется';btn.disabled=left<=0;btn.textContent=left>0?'↻ Прослушать ещё раз':'▶ Слушать';if(first){first=false;onFirstEnd&&onFirstEnd()}};
  btn.onclick=go;if(autostart)setTimeout(()=>{if(el.isConnected&&plays===0)go()},700)}
const WHO={M:'Man',W:'Woman'};
function listenRun(type){return (el,it,ctx)=>{
  const parts=type==='conv'?it.lines:[[it.g||'W',it.text]];
  const label=type==='conv'?`Listen to a conversation ${esc(it.ctx)}.`:type==='ann'?`Listen to an announcement ${esc(it.ctx)}.`:`Listen to an academic talk ${esc(it.ctx)}.`;
  const icon=type==='conv'?'👥':type==='ann'?'📢':'🎓';const plays=ctx.exam?1:LV().plays;
  el.innerHTML=`${ctx.exam?'':head(type,lvlNote())}${speakerHTML(icon,label)}
  <div class="row"><button class="pri" data-play>▶ Слушать</button>${!ctx.exam&&LV().hints&&type==='talk'?'<span class="small muted">Делайте пометки: тема → примеры → вывод. Вопросы появятся после записи.</span>':''}</div>
  <div data-qs hidden>${qsHTML(it.qs)}</div><div data-fb></div>
  <details data-tr hidden><summary>Текст записи (двойной клик — перевод)</summary><div class="passage en" style="margin-top:8px">${type==='conv'?it.lines.map(([g,t])=>`<b>${WHO[g]}:</b> ${esc(t)}`).join('\n'):esc(it.text)}</div></details>
  ${ctx.exam?nextBtn():''}`;
  const show=()=>{el.querySelector('[data-qs]').hidden=false};
  player(el,parts,plays,show,ctx.exam);
  if(ctx.exam){const m=bindMCQ(el,it.qs,true);el.querySelector('[data-next]').onclick=()=>{stopSpeech();ctx.onDone({ok:m.score(),max:it.qs.length})};return}
  bindMCQ(el,it.qs,false,s=>{el.querySelector('[data-fb]').innerHTML=`<div class="fb ${s===it.qs.length?'ok':'bad'}">Верно ${s} из ${it.qs.length}</div>`;el.querySelector('[data-tr]').hidden=false;ctx.onDone({ok:s,max:it.qs.length})})}}
RUN.conv=listenRun('conv');RUN.ann=listenRun('ann');RUN.talk=listenRun('talk');

/* ---------- Listening: Choose a Response ---------- */
RUN.lcr=(el,it,ctx)=>{const g=Math.random()<.5?'M':'W';const plays=ctx.exam?1:LV().plays;
  el.innerHTML=`${ctx.exam?'':head('lcr',lvlNote())}${speakerHTML(g==='M'?'🧑':'👩','Choose the best response.')}
  <div class="row"><button class="pri" data-play>▶ Слушать</button></div><div data-qs hidden>${qsHTML([{q:'Choose the best response.',o:it.o,a:it.a}]).replace('1. Choose the best response.','')}</div>
  <div data-fb></div><p data-tr hidden class="en"><b>${WHO[g]}:</b> ${esc(it.s)}</p>${ctx.exam?nextBtn():''}`;
  player(el,[[g,it.s]],plays,()=>{el.querySelector('[data-qs]').hidden=false},ctx.exam);
  const qs=[{o:it.o,a:it.a}];
  if(ctx.exam){const m=bindMCQ(el,qs,true);el.querySelector('[data-next]').onclick=()=>{stopSpeech();ctx.onDone({ok:m.score(),max:1})};return}
  bindMCQ(el,qs,false,s=>{el.querySelector('[data-fb]').innerHTML=`<div class="fb ${s?'ok':'bad'}">${s?'Верно':'Неверно'}</div>${LV().hints&&!s?'<p class="small muted">Ловушки: похожие по звучанию слова и ответ не на тот вопрос (when → where). Верный ответ часто косвенный.</p>':''}`;el.querySelector('[data-tr]').hidden=false;ctx.onDone({ok:s,max:1})})};

/* ---------- Writing: Build a Sentence ---------- */
RUN.bas=(el,it,ctx)=>{
  const slots=it.a.split('|').map(ch=>({t:ch.replace(/^\*/,''),fixed:ch.startsWith('*')}));const mov=slots.filter(s=>!s.fixed).map(s=>s.t);
  const lower=t=>/^I\b/.test(t)?t:t.charAt(0).toLowerCase()+t.slice(1);
  let chips=mov.map(t=>({t,show:(!slots[0].fixed&&t===slots[0].t)?lower(t):t}));if(LV().distractor||ctx.exam)chips.push({t:it.x,show:it.x});chips=shuffle(chips);let picked=[],done=false;
  el.innerHTML=`${ctx.exam?'':head('bas',lvlNote())}<p class="small muted">Move the words in the boxes to create a grammatical sentence.${!ctx.exam&&LV().hints?' Нажмите на блок — он встанет в первую пустую ячейку; нажмите на ячейку — блок вернётся.'+(LV().distractor?' Одно слово лишнее.':''):''}</p>
  <p class="en"><b>${esc(it.c)}</b></p><div class="slots en" data-line></div><div class="chips" data-pool></div><div data-fb></div>${ctx.exam?nextBtn():'<div class="row"><button class="pri" data-check>Проверить</button></div>'}`;
  const line=el.querySelector('[data-line]'),pool=el.querySelector('[data-pool]');
  const draw=()=>{let k=0;line.innerHTML=slots.map(s=>{if(s.fixed)return `<span class="fixed">${esc(s.t)}</span>`;const j=k++;const c=picked[j];return c==null?`<button class="slot empty" data-j="${j}">____</button>`:`<button class="slot" data-j="${j}">${esc(chips[c].show)}</button>`}).join('')+`<span class="fixed">${it.p}</span>`;
    pool.innerHTML=chips.map((c,i)=>picked.includes(i)?'':`<button class="chip" data-i="${i}">${esc(c.show)}</button>`).join('');
    $$('.slot',line).forEach(b=>b.onclick=()=>{if(done)return;const j=+b.dataset.j;if(picked[j]!=null){picked.splice(j,1);draw()}});
    $$('.chip',pool).forEach(b=>b.onclick=()=>{if(done||picked.length>=mov.length)return;picked.push(+b.dataset.i);draw()})};draw();
  const ok=()=>picked.length===mov.length&&picked.every((c,j)=>chips[c].t===mov[j])?1:0;
  if(ctx.exam){el.querySelector('[data-next]').onclick=()=>ctx.onDone({ok:ok(),max:1});return}
  el.querySelector('[data-check]').onclick=e=>{done=true;e.target.disabled=true;const r=ok();const full=slots.map(s=>s.t).join(' ')+it.p;
    el.querySelector('[data-fb]').innerHTML=`<div class="fb ${r?'ok':'bad'}">${r?'Верно!':'Правильно: '+esc(full)}</div>${!r&&LV().hints?'<p class="small muted">Частая ошибка: в косвенном вопросе (Do you know / Can you tell me…) порядок слов прямой: <i>where the office <b>is</b></i>, а не <i>where is the office</i>.</p>':''}`;ctx.onDone({ok:r,max:1})}};

/* ---------- Writing: Email & Academic Discussion ---------- */
const LINKERS=['however','therefore','for example','for instance','in addition','moreover','furthermore','as a result','on the other hand','although','even though','while','whereas','because','since','consequently','in contrast','first','second','finally','overall','in my opinion','from my perspective','personally','unfortunately','would it be possible','could you','instead','admittedly','such as','that is why','not only','as well as','otherwise','in fact','i believe','i think'];
function analyzeWriting(kind,text,names){const t=text.trim();const n=wordsIn(t);const low=' '+t.toLowerCase().replace(/\s+/g,' ')+' ';
  const sents=t.split(/[.!?]+(?:\s+|$)/).filter(s=>/[A-Za-z]/.test(s));const avg=sents.length?Math.round(n/sents.length):0;const paras=t.split(/\n+/).filter(p=>p.trim()).length;
  const linkers=LINKERS.filter(l=>new RegExp('(^|[^a-z])'+l.replace(/ /g,'\\s+')+'([^a-z]|$)').test(low));const target=LV().words[kind];const C=[];const add=(ok,txt)=>C.push([ok,txt]);
  add(n>=target,`Объём: <b>${n}</b> слов (ориентир для цели ${LV().target.toFixed(1)} — ${target}+)`);
  let est=0;est+=n>=target?2:n>=target*.7?1.5:n>=target*.4?1:n>=15?.5:0;
  if(kind==='email'){const gr=/^(dear|hi|hello|good (morning|afternoon|evening))\b/i.test(t),cl=/(regards|sincerely|best wishes|thank you|thanks|yours)/i.test(t.slice(-220)),q=/\?|would it be possible|could you|i was wondering|please let me know/i.test(t);
    add(gr,'Приветствие (Dear …, / Hello …,)');add(cl,'Вежливое завершение и подпись');add(q,'Есть вопрос или просьба');add(paras>=3,`Абзацев: ${paras} (лучше по абзацу на каждый пункт)`);
    est+=(gr&&cl?1:gr||cl?.5:0)+(q?.5:0)+(paras>=3?.5:0)}
  else{const op=/(i think|i believe|in my opinion|from my perspective|personally|i agree|i disagree|in my view|i would argue)/i.test(t.slice(0,300));const ex=/(for example|for instance|such as|in my country|when i was|last year|a study|research shows)/i.test(t);const nm=(names||[]).filter(x=>low.includes(x.toLowerCase()));
    add(op,'Позиция высказана в начале');add(nm.length>0,nm.length?'Ссылка на участника обсуждения: '+nm.join(', '):'Нет ссылки на студентов из обсуждения');add(ex,'Есть конкретный пример');est+=(op?1:0)+(ex?.5:0)+(nm.length?.5:0)}
  add(linkers.length>=3,`Связки (${linkers.length}): ${linkers.slice(0,8).join(', ')||'нет'}`);add(avg>=9&&avg<=28,`Средняя длина предложения: ${avg} слов`);
  est+=(linkers.length>=3?.5:linkers.length?.25:0)+(avg>=9&&avg<=28?.5:0);if(n<15)est=Math.min(est,1);est=Math.max(0,Math.min(5,Math.round(est)));
  return {n,est,html:`<ul class="list small" style="list-style:none;padding-left:0">${C.map(([g,x])=>`<li>${g?'<span style="color:var(--ok)">✓</span>':'<span style="color:var(--bad)">✗</span>'} ${x}</li>`).join('')}</ul>`}}
const RUBRIC_W={email:['Нет ответа или не по заданию','Почти не выполнено: очень мало текста, смысл трудно понять','Выполнено частично: пункты пропущены или ошибки мешают пониманию','В целом выполнено, но один пункт слабый или заметные ошибки','Все пункты выполнены, ясно и вежливо; ошибки есть, но не мешают','Все три пункта раскрыты, ясно, уместный тон, уверенный язык; лишь мелкие опечатки'],
  disc:['Нет ответа или не по теме','Очень мало связи с темой, язык сильно ограничен','Идея есть, но почти не развита; ошибки мешают','Вклад есть, объяснение частичное, заметные ошибки','Релевантный и понятный вклад, развитие немного неровное','Релевантный, хорошо развитый вклад с примерами; разнообразная грамматика и точная лексика']};
function rubricHTML(rows,sel){return `<div class="rubric" data-rub>${[0,1,2,3,4,5].map(s=>`<button data-s="${s}" aria-pressed="${s===sel}" title="${esc(rows[s])}"><b>${s}</b></button>`).join('')}</div><p class="small" data-rubtxt>${sel!=null?'<b>'+sel+':</b> '+esc(rows[sel]):''}</p>`}
function bindRubric(root,rows,onPick){$$('[data-rub] button',root).forEach(b=>b.onclick=()=>{$$('[data-rub] button',root).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));const s=+b.dataset.s;root.querySelector('[data-rubtxt]').innerHTML='<b>'+s+':</b> '+esc(rows[s]);onPick(s)})}
const aiPrompt=(kind,task,text)=>`You are a TOEFL iBT (2026 format) writing rater. Score my "${kind==='email'?'Write an Email':'Write for an Academic Discussion'}" response on the official 0–5 scale and estimate my Writing band (1–6).\n\nTASK:\n${task}\n\nMY RESPONSE:\n${text}\n\nGive: 1) the score with reasons, 2) every grammar/word-order error with a correction, 3) 5 vocabulary upgrades, 4) a corrected score-5 version that keeps my ideas. Explain in Russian.`;
function writeRun(kind){return (el,it,ctx)=>{
  const mins=kind==='email'?7:10;const sec=ctx.exam?mins*60:mins*60*LV().time;const names=kind==='disc'?[it.a[0],it.b[0]]:[];
  const task=kind==='email'?`${it.sit}\nWrite an email to ${it.to}. In your email, do the following:\n- ${it.g.join('\n- ')}`:`Your professor is teaching a class on ${it.cls}.\nProfessor: ${it.prof}\n${it.a[0]}: ${it.a[1]}\n${it.b[0]}: ${it.b[1]}`;
  const prompt=kind==='email'?`<p class="small muted">You will read some information and use the information to write an email. You will have ${mins} minutes to write the email.</p>
    <div class="passage en">${esc(it.sit)}\n\n<b>Write an email to ${esc(it.to)}. In your email, do the following:</b>\n${it.g.map(x=>'• '+esc(x)).join('\n')}\n\nWrite as much as you can and in complete sentences.</div>`
   :`<p class="small muted">A professor has posted a question and students have responded. Make a contribution to the discussion. You will have ${mins} minutes to write.</p>
    <div class="col en"><p class="small">Your professor is teaching a class on <b>${esc(it.cls)}</b>. Write a post responding to the professor's question. Express and support your opinion; make a contribution in your own words. An effective response will contain at least 100 words.</p>
    <div class="post"><b>🎓 Professor</b><span>${esc(it.prof)}</span></div><div class="post"><b>👤 ${esc(it.a[0])}</b><span>${esc(it.a[1])}</span></div><div class="post"><b>👤 ${esc(it.b[0])}</b><span>${esc(it.b[1])}</span></div></div>`;
  el.innerHTML=`${ctx.exam?'':head(kind,`${lvlNote()}`)}${prompt}
  <div class="row between"><span class="timer" data-timer>${Math.floor(sec/60)}:${String(Math.round(sec%60)).padStart(2,'0')}</span><span class="wc" data-wc>0 words</span></div>
  ${kind==='email'?`<p class="small"><b>To:</b> ${esc(it.to)}</p>`:''}
  <textarea data-txt spellcheck="false" autocorrect="off" autocapitalize="sentences" placeholder="${ctx.exam?'':'Нажмите «Начать» — пойдёт таймер. Проверки орфографии нет, как на экзамене.'}" ${ctx.exam?'':'disabled'}></textarea>
  <div class="row between">${ctx.exam?'':'<button class="pri" data-start>Начать</button>'}<span></span><button class="${ctx.exam?'pri big':''}" data-submit ${ctx.exam?'':'disabled'}>${ctx.exam?'Далее →':'Сдать'}</button></div><div data-an></div>
  ${!ctx.exam&&LV().hints?`<details class="card"><summary>Структура на 5 баллов</summary><pre class="small en" style="white-space:pre-wrap;margin:0">${kind==='email'?'Dear [Name],\n\nI am writing to [purpose]…\n\n[Goal 1] …  For example, …\n[Goal 2] Unfortunately, … As a result, …\n[Goal 3] Could you please let me know whether …? Would it be possible to …?\n\nThank you for your time. I look forward to hearing from you.\n\nBest regards,\n[Name]':'In my view, [clear position].\n\nWhile [Student A] makes a fair point that …, I believe [new reason that nobody mentioned].\n\nFor instance, [specific example]. As a result, …\n\nAdmittedly, [short concession]. Overall, [restate why your view matters].'}</pre></details>`:''}`;
  const ta=el.querySelector('[data-txt]');const wc=el.querySelector('[data-wc]');let tm=null,submitted=false;
  ta.oninput=()=>{const n=wordsIn(ta.value);wc.textContent=n+' words'};
  const finish=auto=>{if(submitted)return;submitted=true;tm&&tm.stop();ta.readOnly=true;const text=ta.value.trim();const a=analyzeWriting(kind,text,names);
    if(ctx.exam){ctx.onDone({ok:a.est,max:5,text,est:a.est,kind,task});return}
    const an=el.querySelector('[data-an]');an.innerHTML=`<div class="card">${auto?'<div class="fb bad">Время вышло — текст сдан автоматически, как на экзамене.</div>':''}<h3>Автопроверка формы</h3>${a.html}
      <h3>Оценка по шкале 0–5</h3><p class="small muted">На экзамене текст оценивает ИИ ETS по официальным критериям. Здесь ориентир по форме — <b>${a.est}</b>; выберите итоговую оценку честно по описанию:</p>${rubricHTML(RUBRIC_W[kind],a.est)}
      <div class="row"><button data-copy>Скопировать промпт для проверки ИИ</button><button class="pri" data-ok>Сохранить оценку</button></div></div>`;
    let pickS=a.est;bindRubric(an,RUBRIC_W[kind],s=>pickS=s);
    an.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(aiPrompt(kind,task,text));toast('Скопировано — вставьте в Claude или ChatGPT')}catch(e){toast('Не удалось скопировать')}};
    an.querySelector('[data-ok]').onclick=e=>{e.target.disabled=true;const h=store.get('texts',[]);h.push({kind,date:todayKey(),task,text,words:a.n,score:pickS,target:LV().target});while(h.length>80)h.shift();store.set('texts',h);ctx.onDone({ok:pickS,max:5})}};
  const start=()=>{ta.disabled=false;ta.focus();el.querySelector('[data-submit]').disabled=false;const s=el.querySelector('[data-start]');if(s)s.remove();tm=countdown(sec,el.querySelector('[data-timer]'),()=>finish(true))};
  el.querySelector('[data-submit]').onclick=()=>finish(false);
  if(ctx.exam)start();else el.querySelector('[data-start]').onclick=start}}
RUN.email=writeRun('email');RUN.disc=writeRun('disc');

/* ---------- Speaking: Listen and Repeat (7 sentences) ---------- */
const RUBRIC_LR=['Не повторено','Отдельные слова','Около половины, смысл искажён','Основное повторено, есть пропуски','1–2 мелкие ошибки, всё понятно','Дословно и понятно'];
const lrScore=r=>r>=.97?5:r>=.85?4:r>=.7?3:r>=.45?2:r>.15?1:0;
RUN.lr=(el,it,ctx)=>{let j=0;const scores=[];const useSR=!!SRec&&!srBroken;
  const step=()=>{if(!el.isConnected)return;if(j>=it.s.length){const ok=scores.reduce((a,b)=>a+b,0);
      if(ctx.exam)return ctx.onDone({ok,max:35});el.innerHTML=`${head('lr',lvlNote())}<div class="fb ${ok>=28?'ok':'bad'}">Набор «${esc(it.t)}»: ${ok} из 35</div><p class="small muted">30+ — уровень 5 в этом задании. Чаще всего теряют артикли, предлоги и окончания.</p>`;return ctx.onDone({ok,max:35})}
    const s=it.s[j];const win=Math.round((4+wordsIn(s)*.55)*(ctx.exam?1:LV().time));
    el.innerHTML=`${ctx.exam?'':head('lr',lvlNote())}<p class="small en">${esc(it.set)} <b>Repeat only once.</b></p>${speakerHTML(it.g==='M'?'🧑‍🏫':'👩‍🏫',`Sentence ${j+1} of ${it.s.length}`)}
      <div class="row"><button class="pri" data-play>▶ Слушать</button><span class="timer" data-timer hidden></span><span class="small" data-rec></span></div><div data-out></div>`;
    const out=el.querySelector('[data-out]'),tEl=el.querySelector('[data-timer]'),recEl=el.querySelector('[data-rec]');
    const rateSelf=()=>{out.innerHTML=`<p class="small">Как вы повторили? ${ctx.exam?'':`<span class="en muted">«${esc(s)}»</span>`}</p><div class="rubric">${[5,4,3,2,1,0].map(v=>`<button data-v="${v}" title="${RUBRIC_LR[v]}"><b>${v}</b></button>`).join('')}</div><p class="tiny muted">5 — дословно, 4 — 1–2 мелкие ошибки, 3 — основное, 2 — половина, 1 — отдельные слова, 0 — не смогла.</p>`;
      $$('[data-v]',out).forEach(b=>b.onclick=()=>{scores.push(+b.dataset.v);j++;step()})};
    const afterAudio=()=>{beep();tEl.hidden=false;let rec=null,gotRes=false;
      if(useSR&&!srBroken){recEl.innerHTML='<span class="recdot"></span> говорите';rec=recognize(alts=>{gotRes=true;let best=null;alts.forEach(t=>{const d=wordDiff(s,t);if(!best||d.ratio>best.ratio)best={...d,t}});const sc=lrScore(best.ratio);
          if(ctx.exam){scores.push(sc);j++;setTimeout(step,400);return}
          out.innerHTML=`<div class="fb ${sc>=4?'ok':'bad'}">Совпадение ${Math.round(best.ratio*100)}% → ${sc}/5</div><p class="en">${best.html}</p><p class="small muted">Вы сказали: «${esc(best.t)}». Зачёркнуто — пропущено или искажено.</p><div class="row"><button class="pri" data-n>Дальше →</button><button data-self>Распознало неверно — оценю сама</button></div>`;
          out.querySelector('[data-n]').onclick=()=>{scores.push(sc);j++;step()};out.querySelector('[data-self]').onclick=rateSelf},
        err=>{if(gotRes)return;recEl.textContent='';if(err==='no-speech'&&ctx.exam){scores.push(0);j++;setTimeout(step,300);return}
          if(err!=='no-speech'&&err!=='aborted')toast('Распознавание речи недоступно — оцените себя сами');rateSelf()})}
      else recEl.textContent='Повторите вслух';
      countdown(win,tEl,()=>{recEl.textContent='';if(rec){try{rec.stop()}catch(e){}}else rateSelf()})};
    player(el,[[it.g,s]],ctx.exam?1:LV().plays,afterAudio,ctx.exam||j>0)};
  step()};

/* ---------- Speaking: Take an Interview (4 questions, 45 s) ---------- */
const RUBRIC_INT=['Нет ответа','Очень коротко, трудно понять','Ограниченный ответ, мало развития, частые паузы','Ответ по теме, но развитие слабое, заметные ошибки','Понятный развёрнутый ответ с причиной; мелкие ошибки','Полный связный ответ: мнение, причина, пример; естественная речь, богатая лексика'];
RUN.int=(el,it,ctx)=>{let q=0;const recs=[];const ans=ctx.exam?45:LV().int;
  const step=async()=>{if(!el.isConnected)return;if(q>=4){releaseMic();if(ctx.exam)return ctx.onDone({ok:null,max:20,recs,topic:it.t});
      el.innerHTML=`${head('int',lvlNote())}<h3>Оцените свои ответы</h3><p class="small muted">На экзамене ответы оценивает ИИ ETS (0–5 за каждый). Прослушайте запись и выберите оценку по описанию.</p><div class="col" data-rl></div><button class="pri" data-ok>Сохранить</button>`;
      const box=el.querySelector('[data-rl]');const sc=recs.map(()=>3);
      recs.forEach((r,i)=>{const d=document.createElement('div');d.className='card';d.innerHTML=`<p class="small en"><b>${i+1}.</b> ${esc(r.q)}</p>${r.url?`<audio controls src="${r.url}" style="width:100%"></audio>`:'<p class="tiny muted">Запись недоступна — оцените по памяти.</p>'}${rubricHTML(RUBRIC_INT,3)}`;box.appendChild(d);bindRubric(d,RUBRIC_INT,s=>sc[i]=s)});
      el.querySelector('[data-ok]').onclick=e=>{e.target.disabled=true;ctx.onDone({ok:sc.reduce((a,b)=>a+b,0),max:20})};return}
    const intro=q===0?`Thank you for speaking with me today. I'm conducting a study about ${it.about}. I'd like to ask you some questions. `:q===3?'Thank you. Here is my last question. ':'Great. ';
    el.innerHTML=`${ctx.exam?'':head('int',lvlNote())}${q===0?`<p class="small en">You have agreed to take part in a research study about ${esc(it.about)}. A researcher will ask you some questions. No time for preparation will be provided.</p>`:''}
      ${speakerHTML('🎙️',`Interviewer · question ${q+1} of 4`)}
      <div class="row"><button class="pri" data-play>▶ Слушать вопрос</button><span class="timer" data-timer hidden></span><span class="small" data-rec></span>${!ctx.exam&&LV().hints?'<button data-showq>Показать текст вопроса</button>':''}</div>
      <p class="en" data-qt hidden>${esc(it.q[q])}</p><div data-out></div>
      ${!ctx.exam&&LV().hints?'<p class="tiny muted">45 секунд: прямой ответ → причина → конкретный пример → вывод. В вопросах 3–4 обязательно объясните «почему».</p>':''}`;
    const sq=el.querySelector('[data-showq]');if(sq)sq.onclick=()=>{el.querySelector('[data-qt]').hidden=false;sq.remove()};
    const tEl=el.querySelector('[data-timer]'),recEl=el.querySelector('[data-rec]'),out=el.querySelector('[data-out]');
    player(el,[['W',intro+it.q[q]]],1,async()=>{beep();tEl.hidden=false;let r=null;
      try{r=await startRecording();recEl.innerHTML=r?'<span class="recdot"></span> идёт запись':'Говорите вслух (запись не поддерживается)'}catch(e){recEl.textContent='Нет доступа к микрофону — говорите вслух'}
      out.innerHTML='<button data-stop>■ Закончить ответ</button>';let fin=false;
      const end=async()=>{if(fin)return;fin=true;tm.stop();recEl.textContent='';const res=r?await r.stop():null;recs.push({q:it.q[q],url:res&&res.url,sec:res&&res.sec});q++;
        out.innerHTML='';if(ctx.exam)setTimeout(step,600);else{out.innerHTML=`${res&&res.url?`<audio controls src="${res.url}" style="width:100%"></audio>`:''}<button class="pri" data-n>${q<4?'Следующий вопрос →':'К оценке ответов →'}</button>`;out.querySelector('[data-n]').onclick=step}};
      const tm=countdown(ans,tEl,end);out.querySelector('[data-stop]').onclick=end},ctx.exam)};
  step()};

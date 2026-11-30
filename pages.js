/* TOEFL Home Prep — pages & router */
'use strict';
const app=$('#app');
const SEC_TYPES={R:['ctw','rdl','pas'],L:['lcr','conv','ann','talk'],W:['bas','email','disc'],S:['lr','int']};
const examDate=()=>store.get('examDate','');
const daysLeft=()=>{const d=examDate();if(!d)return null;return Math.round((new Date(d+'T00:00:00')-new Date(todayKey()+'T00:00:00'))/864e5)};
const SOURCES=[['ETS: TOEFL iBT Test Specifications 2026 (PDF)','https://www.ets.org/content/dam/ets-org/pdfs/toefl/toefl-ibt-test-specifications-2026.pdf'],
 ['ETS: TOEFL iBT Practice Test 1 — бесплатный официальный (PDF)','https://www.ets.org/pdfs/toefl/toefl-ibt-full-length-practice-test-1.pdf'],
 ['ETS: TOEFL Home Edition — правила','https://www.ets.org/toefl/test-takers/ibt/about/testing-options/at-home.html'],
 ['ETS: день экзамена дома','https://www.ets.org/toefl/test-takers/ibt/test-day/at-home-test-day.html'],
 ['ETS: бесплатные пробные тесты','https://www.ets.org/toefl/test-takers/ibt/prepare/practice-tests.html'],
 ['ETS: шкала 1–6','https://www.ets.org/toefl/institutions/blog/why-1-to-6-score-scale.html']];

/* =========================================================
   DAILY TASKS + TRAINING PLAN (home page)
   ========================================================= */
const WDN=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
function dayTasksHTML(){const k=todayKey();const P=planFor(k);const rows=[];let done=0,total=0;
  if(P.mock){const ok=mockDoneOn(k);total++;if(ok)done++;rows.push(`<div class="dtask${ok?' done':''}"><span class="ck">${ok?'✓':''}</span><div class="col" style="gap:2px;flex:1"><b>Пробный экзамен · ${P.mock==='full'?'полный (~85 мин)':'короткий (~40 мин)'}</b><span class="small muted">по расписанию фазы «${P.phase.name}» · в то же время суток, что и настоящий экзамен</span></div><a class="btn ${ok?'':'pri'}" href="#mock/${P.mock}">${ok?'Ещё раз':'Начать'}</a></div>`)}
  P.tasks.forEach(t=>{const d=Math.min(doneOn(t.type,k),t.n);const ok=d>=t.n;total++;if(ok)done++;
    rows.push(`<div class="dtask${ok?' done':''}"><span class="ck">${ok?'✓':''}</span><div class="col" style="gap:2px;flex:1"><b>${TYPE_NAME[t.type]}${t.n>1?' × '+t.n:''}</b><span class="small muted"><span class="pill ${t.sec}">${SEC_NAME[t.sec]}</span> · ~${t.min} мин · сделано ${d} из ${t.n}</span></div><a class="btn ${ok?'':'pri'}" href="#practice/${t.type}">${ok?'Ещё раз':d?'Продолжить':'Начать'}</a></div>`)});
  {const dc=dailyCounts();total++;if(dc.done)done++;rows.push(`<div class="dtask${dc.done?' done':''}"><span class="ck">${dc.done?'✓':''}</span><div class="col" style="gap:2px;flex:1"><b>Карточки: ${dc.n} новых слов${dc.due?' + '+dc.due+' на повтор':''}</b><span class="small muted"><span class="pill" style="color:var(--accent)">Словарь</span> · уровень ${vocabLevel()} · ~${Math.max(8,Math.round((dc.n+dc.due)*.6))} мин</span></div><a class="btn ${dc.done?'':'pri'}" href="#words/today">${dc.done?'Ещё раз':'Учить'}</a></div>`)}
  const next=P.mock&&!mockDoneOn(k)?'#mock/'+P.mock:(P.tasks.find(t=>doneOn(t.type,k)<t.n)||{}).type;
  return `<section class="card" id="daytasks"><div class="row between"><h2>Задания дня</h2><span class="small muted">${new Date().toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'})} · ~${P.minutes} мин</span></div>
    <div class="meter"><i style="width:${total?done/total*100:0}%;background:var(--accent)"></i></div>
    <p class="small muted">Сделано ${done} из ${total}. Задание отмечается само, когда вы выполните его в «Тренировке». Фаза: <b>${P.phase.name}</b>${P.dl!=null&&P.dl>=0?' · до экзамена '+P.dl+' дн.':''}.</p>
    <div class="col" style="gap:0">${rows.join('')}</div>
    ${next?`<a class="btn pri big" href="${next.startsWith('#')?next:'#practice/'+next}">▶ ${done?'Продолжить':'Начать'} с первого невыполненного</a>`:'<div class="fb ok">Все задания дня выполнены. Отличная работа!</div>'}</section>`}
function planCardHTML(){const k=todayKey();const P=planFor(k);const A=P.analysis;const fmt=x=>(x>0?'+':'')+x.toFixed(1);
  const at=attemptsList();const cur=at[at.length-1];const curT=cur?overall(cur.R,cur.L,cur.S,cur.W):null;const low=A.slice().sort((x,y)=>x.cur-y.cur)[0];
  const week=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);const kk=dkey(d);const q=planFor(kk);
    return `<tr><td>${WDN[q.wd]} ${d.getDate()}.${String(d.getMonth()+1).padStart(2,'0')}${i===0?' <span class="tiny muted">сегодня</span>':''}</td><td>${q.mock?`<b>Пробный ${q.mock==='full'?'полный':'короткий'}</b>${q.tasks.length?' + ':''}`:''}${q.tasks.map(t=>`<span class="${t.sec}">●</span> ${TYPE_NAME[t.type].replace(/^(Listen to an?|Listen and|Read an?|Read in|Write for an|Write an|Take an)\s/,'')}${t.n>1?' ×'+t.n:''}`).join(', ')}</td><td class="n">~${q.minutes}</td></tr>`}).join('');
  return `<section class="card" id="plan"><div class="row between"><h2>План подготовки</h2><label class="small row" style="gap:6px">Минут в день <select id="pmin">${[30,45,60,90,120].map(m=>`<option ${m==(+settings.minutes||60)?'selected':''}>${m}</option>`).join('')}</select></label></div>
    <div class="callout"><b>Фаза: ${P.phase.name}</b><span class="small">${P.phase.note}</span></div>
    ${at.length?`<p class="small">Отправная точка — ваши официальные результаты: ${at.map(a=>`${fmtDate(a.date)} — ${overall(a.R,a.L,a.S,a.W).toFixed(1)} (R ${a.R.toFixed(1)} · L ${a.L.toFixed(1)} · S ${a.S.toFixed(1)} · W ${a.W.toFixed(1)})`).join('; ')}. Итог — среднее четырёх секций, поэтому самый дешёвый рост — в самой низкой секции: +2 балла в ${SEC_NAME[low.s]} дают +0.5 к итогу. Цель сейчас: <b>${targetOverall().toFixed(1)}</b> (было ${curT.toFixed(1)}).</p>`:`<div class="callout warn"><b>Введите свои результаты TOEFL</b><span class="small">План точнее, когда знает ваши реальные баллы по секциям. Добавьте их в блоке «Мои результаты TOEFL» ниже — пока план считает от 3.5 во всех секциях.</span></div>`}
    <div class="tw"><table><thead><tr><th>Секция</th><th class="n">Март → Июнь</th><th class="n">Лучший</th><th class="n">Цель</th><th class="n">Разрыв</th><th>Почему такой вес</th><th class="n">Время в день</th></tr></thead><tbody>
    ${A.slice().sort((x,y)=>y.w-x.w).map(a=>`<tr><td><span class="${a.s}">●</span> <b>${SEC_NAME[a.s]}</b></td><td class="n">${a.prev.toFixed(1)} → ${a.cur.toFixed(1)}</td><td class="n">${a.best.toFixed(1)}</td><td class="n">${a.target.toFixed(1)}</td><td class="n">${fmt(a.target-a.cur)}</td><td class="small muted">${a.why.join('; ')}</td><td class="n"><b>${Math.round(a.share*100)}%</b><br><span class="tiny muted">~${a.min} мин</span></td></tr>`).join('')}</tbody></table></div>
    <details><summary>Что именно тренируем в каждой секции</summary><ul class="list small" style="margin-top:8px">${A.slice().sort((x,y)=>y.w-x.w).map(a=>`<li><b class="${a.s}">${SEC_NAME[a.s]}.</b> ${WHY_SEC[a.s]}</li>`).join('')}</ul></details>
    <details><summary>Как считается</summary><ul class="list small" style="margin-top:8px"><li>Вес секции = (цель − последний балл + 0.25 на поддержку) × тренд (падение ×1.2, застой ×1.1, рост ×0.9) × 0.6, если цель уже достигалась раньше × поправка по точности в тренировках (85%+ → ×0.7, ниже 60% → ×1.25).</li><li>Минуты дня делятся пропорционально весам. В каждой секции есть ежедневное базовое задание и сменяющиеся по дням дополнительные, чтобы все 12 типов регулярно повторялись.</li><li>Фазы по дате экзамена: «Фундамент» (больше 6 недель или дата не указана) — короткий пробный по субботам; «Интенсив» (2–6 недель) — пробный каждую субботу, через раз полный; «Симуляция» (последние 2 недели) — полный в субботу и короткий в среду; накануне — отдых.</li><li>План пересчитывается сам, когда вы меняете цели, дату экзамена, минуты в день или когда меняется точность в тренировках.</li></ul></details>
    <h3>Неделя вперёд</h3><div class="tw"><table><tbody>${week}</tbody></table></div></section>`}

/* =========================================================
   HOME
   ========================================================= */
function home(){
  const ready=SECS.filter(s=>{const a=secAcc(s);return a&&a.n>=20&&a.p>=.85&&settings.targets[s]<6});const dl=daysLeft();const mocks=store.get('mocks',[]);const last=mocks[mocks.length-1];const st=streak();const wc=myWords().length;
  app.innerHTML=`
  <section class="card hero">
    <span class="tag" style="color:var(--accent);align-self:flex-start">TOEFL iBT · Home Edition · формат 2026</span>
    <h1>Подготовка к TOEFL дома</h1>
    <p class="muted">Все 4 секции и 12 типов заданий, как в официальном экзамене с 21 января 2026: Reading, Listening, Writing, Speaking. Задания оригинальные, составлены по спецификации ETS. Тренируйтесь по отдельным заданиям или пройдите пробный экзамен с таймингом и правилами домашнего формата.</p>
    <div class="row"><a class="btn pri big" href="#mock">▶ Пробный экзамен</a><a class="btn big" href="#practice">Тренировка по заданиям</a></div>
    <p class="small"><b>Перевод:</b> дважды щёлкните по любому английскому слову (на телефоне — дважды коснитесь) — появится перевод и кнопка «В мои слова». Можно выделить фразу мышью.</p>
  </section>
  ${dayTasksHTML()}
  ${planCardHTML()}
  ${ready.length?`<div class="callout"><b>Пора поднять планку</b><p class="small">Точность 85%+ за последние 20 ответов: ${ready.map(s=>SEC_NAME[s]).join(', ')}. Поднимите цель на 0.5 — тренажёры начнут давать больше заданий уровня «Модуль 2».</p><div class="row">${ready.map(s=>`<button data-up="${s}">${SEC_NAME[s]} → ${(settings.targets[s]+.5).toFixed(1)}</button>`).join('')}</div></div>`:''}
  <section class="card" id="results"><div class="row between"><h2>Мои результаты TOEFL</h2><span class="small muted">из отчёта ETS (My Scores)</span></div>
    ${attemptsList().length?`<div class="tw"><table><thead><tr><th>Дата</th><th class="n">Reading</th><th class="n">Listening</th><th class="n">Speaking</th><th class="n">Writing</th><th class="n">Итог</th><th></th></tr></thead><tbody>${attemptsList().map(a=>`<tr><td>${fmtDate(a.date)}</td><td class="n">${a.R.toFixed(1)}</td><td class="n">${a.L.toFixed(1)}</td><td class="n">${a.S.toFixed(1)}</td><td class="n">${a.W.toFixed(1)}</td><td class="n"><b>${overall(a.R,a.L,a.S,a.W).toFixed(1)}</b> ${cefrOf(overall(a.R,a.L,a.S,a.W))}</td><td><button data-rdel="${a.date}" aria-label="Удалить">✕</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Пока нет результатов. Добавьте баллы из отчёта ETS — от них считаются «сейчас», план и приоритеты секций.</p>'}
    <div class="row"><input type="date" id="rdate" aria-label="Дата теста">${['R','L','S','W'].map(s=>`<label class="small row" style="gap:4px"><span class="${s}">${s}</span><select id="r${s}">${[1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6].map(v=>`<option ${v===3.5?'selected':''}>${v.toFixed(1)}</option>`).join('')}</select></label>`).join('')}<button id="radd">Добавить результат</button></div></section>
  <section class="card" id="goals"><div class="row between"><h2>Цели по секциям</h2><button id="upAll">Поднять все на 0.5</button></div>
    <div class="grid4" id="tg"></div>
    <p class="small muted">Цель влияет на сложность: до 4.0 — задания «Модуль 1», 4.5 — смесь, 5.0+ — в первую очередь сложные задания «Модуль 2», как в адаптивном экзамене.</p>
    <div class="row"><label for="diff" class="small">Сложность заданий</label><select id="diff">
      <option value="auto" ${settings.diff==='auto'?'selected':''}>Авто (по цели)</option><option value="base" ${settings.diff==='base'?'selected':''}>Только база</option>
      <option value="mix" ${settings.diff==='mix'?'selected':''}>Смешанно</option><option value="hard" ${settings.diff==='hard'?'selected':''}>Только сложные</option></select>
    <label for="exam" class="small">Дата экзамена</label><input type="date" id="exam" value="${examDate()}"></div>
    <p class="small muted">Прогресс хранится только в этом браузере на этом устройстве.</p>
  </section>
  <div class="grid">
    <div class="card"><span class="small muted">До экзамена</span><span class="big-num">${dl==null?'—':dl<0?'прошёл':dl}</span><span class="small muted">дата — в блоке «Цели по секциям»</span></div>
    <div class="card"><span class="small muted">Дней подряд</span><span class="big-num">${st}</span><span class="small muted">дни с хотя бы одним заданием</span></div>
    <a class="card tile" href="#words"><span class="small muted">Мои слова</span><span class="big-num">${wc}</span><span class="small muted">сохранены двойным кликом</span></a>
    <a class="card tile" href="#mock"><span class="small muted">Последний пробный</span><span class="big-num">${last?last.total.toFixed(1):'—'}</span><span class="small muted">${last?fmtDate(last.date)+' · '+cefrOf(last.total):'ещё не проходили'}</span></a>
  </div>
  <section class="col"><h2>Секции</h2><div class="grid">${['R','L','W','S'].map(s=>{const a=secAcc(s);return `<a class="card tile" href="#practice/${SEC_TYPES[s][0]}">
    <span class="row between"><span class="tag ${s}">${SEC_NAME[s]}</span><span class="small muted">${a?Math.round(a.p*100)+'%':'—'}</span></span>
    <span class="small">${SEC_TYPES[s].map(t=>TYPE_NAME[t]).join(' · ')}</span>
    <div class="meter"><i style="width:${a?a.p*100:0}%;background:var(--${s})"></i></div></a>`}).join('')}</div>
    <p class="small muted">Процент — средняя точность по последним заданиям секции (для Writing и Speaking — ваши оценки по шкале 0–5).</p></section>
  ${mocks.length?`<section class="card"><h2>История пробных экзаменов</h2><div class="tw"><table><thead><tr><th>Дата</th><th class="n">Цель</th><th class="n">R</th><th class="n">L</th><th class="n">W</th><th class="n">S</th><th class="n">Итог</th></tr></thead><tbody>
    ${mocks.slice(-8).reverse().map(m=>`<tr><td>${fmtDate(m.date)}${m.short?' <span class="tiny muted">(короткий)</span>':''}</td><td class="n">${m.goal!=null?m.goal.toFixed(1):'—'}</td><td class="n">${m.R.toFixed(1)}</td><td class="n">${m.L.toFixed(1)}</td><td class="n">${m.W.toFixed(1)}</td><td class="n">${m.S.toFixed(1)}</td><td class="n"><b>${m.total.toFixed(1)}</b> ${cefrOf(m.total)}</td></tr>`).join('')}</tbody></table></div></section>`:''}`;
  const now=attemptsList().slice(-1)[0]||{};const tg=$('#tg');SECS.forEach(s=>{tg.insertAdjacentHTML('beforeend',`<div class="tgt"><span class="pill ${s}" style="align-self:flex-start">${SEC_NAME[s]}</span><div class="row"><button data-d="${s}" data-v="-0.5" aria-label="Понизить цель">−</button><b class="big" style="font-size:1.5rem">${settings.targets[s].toFixed(1)}</b><button data-d="${s}" data-v="0.5" aria-label="Повысить цель">+</button></div><span class="small muted">сейчас ${now[s]!=null?now[s].toFixed(1):'—'}</span></div>`)});
  const upd=()=>{saveSettings();drawLevelPicker();home()};
  tg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const s=b.dataset.d;settings.targets[s]=Math.min(6,Math.max(1,settings.targets[s]+ +b.dataset.v));upd()});
  app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const s=b.dataset.up;settings.targets[s]=Math.min(6,settings.targets[s]+.5);upd()});
  $('#upAll').onclick=()=>{SECS.forEach(s=>settings.targets[s]=Math.min(6,settings.targets[s]+.5));upd()};
  $('#diff').onchange=e=>{settings.diff=e.target.value;saveSettings();home()};
  $('#pmin').onchange=e=>{settings.minutes=+e.target.value;saveSettings();home()};
  $('#exam').onchange=e=>{store.set('examDate',e.target.value);home()};
  $('#radd').onclick=()=>{const d=$('#rdate').value;if(!d){toast('Укажите дату теста');return}const a=(settings.attempts||[]).filter(x=>x.date!==d);a.push({date:d,R:+$('#rR').value,L:+$('#rL').value,S:+$('#rS').value,W:+$('#rW').value});settings.attempts=a;saveSettings();toast('Результат добавлен');home()};
  $$('[data-rdel]').forEach(b=>b.onclick=()=>{if(!confirm('Удалить этот результат?'))return;settings.attempts=(settings.attempts||[]).filter(x=>x.date!==b.dataset.rdel);saveSettings();home()});
}

/* =========================================================
   PRACTICE
   ========================================================= */
function practice(arg){
  const type=BANK[arg]?arg:store.get('ptype','ctw');store.set('ptype',type);const sec=TYPE_SEC[type];
  app.innerHTML=`<section class="col"><h1>Тренировка</h1>
    <div class="subnav">${['R','L','W','S'].map(s=>`<button data-s="${s}" class="${s===sec?'on':''}">${SEC_NAME[s]}</button>`).join('')}</div>
    <div class="subnav">${SEC_TYPES[sec].map(t=>`<button data-t="${t}" class="${t===type?'on':''}">${TYPE_NAME[t]}</button>`).join('')}</div>
    <p class="small muted">${TASK_INFO[type]}</p>
    <div class="row"><button id="addw" style="padding:6px 12px;font-size:.86rem">＋ Слово в карточки</button><span class="tiny muted">или дважды щёлкните по слову в задании</span></div><div class="card" id="addbox" hidden></div></section>
  <section class="card" id="task"></section><div id="after"></div>`;
  $$('[data-s]').forEach(b=>b.onclick=()=>location.hash='#practice/'+SEC_TYPES[b.dataset.s][0]);
  $$('[data-t]').forEach(b=>b.onclick=()=>location.hash='#practice/'+b.dataset.t);
  $('#addw').onclick=()=>{const bx=$('#addbox');bx.hidden=!bx.hidden;if(!bx.hidden){const sel=(getSelection().toString()||'').trim();addWordForm(bx,{w:/^[A-Za-z][A-Za-z '’-]{0,40}$/.test(sel)?sel:'',onAdd:()=>{}});bx.querySelector('#aw').focus()}};
  const run=()=>{stopSpeech();stopAllTimers();closePop();curSec=sec;const i=pickItem(type);const it=BANK[type][i];const {left,total}=leftInPool(type);$('#after').innerHTML='';
    RUN[type]($('#task'),it,{exam:false,onDone:res=>{recResult(type,res.ok,res.max);
      const pt=planFor(todayKey()).tasks.find(x=>x.type===type);const dn=doneOn(type,todayKey());
      $('#after').innerHTML=`${pt?`<div class="callout"><span class="small"><b>Задание дня:</b> ${TYPE_NAME[type]} — сделано ${Math.min(dn,pt.n)} из ${pt.n}${dn>=pt.n?' ✓ выполнено':''}. <a href="#home">← К заданиям дня</a></span></div>`:''}<div class="row between"><span class="small muted">Новых заданий этого типа для цели ${SEC_NAME[sec]} ${settings.targets[sec].toFixed(1)}: ${left} из ${total}</span><button class="pri big" id="again">Следующее задание →</button></div>`;
      $('#again').onclick=()=>{run();window.scrollTo({top:0,behavior:'smooth'})}}})};
  run();
}
const TASK_INFO={
  ctw:'Reading. Абзац 70–90 слов: первое предложение целое, дальше у каждого второго слова скрыта вторая половина. 10 пропусков. Проверяет словарь, окончания и части речи.',
  rdl:'Reading. Короткий бытовой текст (объявление, письмо, пост, реклама) и 2–3 вопроса: цель текста, деталь, вывод.',
  pas:'Reading. Академический текст до ~280 слов в 3 абзацах и 5 вопросов: главная идея, слово в контексте, деталь, EXCEPT, «зачем автор упоминает», вывод.',
  lcr:'Listening. Одна реплика и 4 варианта ответа. Запись звучит один раз. Правильный ответ часто косвенный; ловушки — похожие по звучанию слова.',
  conv:'Listening. Короткий диалог двух людей (бытовой или в кампусе) и 2 вопроса.',
  ann:'Listening. Объявление в аудитории или кампусе и 2 вопроса: цель, детали, «зачем упомянуто».',
  talk:'Listening. Мини-лекция до ~250 слов и 4 вопроса: тема, детали, «зачем лектор упоминает…», вывод.',
  bas:'Writing. Соберите грамматически правильное предложение из блоков. Часть слов уже на месте, иногда есть лишнее слово. 1 балл за полностью верное предложение.',
  email:'Writing. 7 минут на письмо по ситуации с тремя пунктами. Оценка 0–5: выполнены ли все пункты, ясность, уместный тон, язык.',
  disc:'Writing. 10 минут на пост в учебном обсуждении: позиция, причины, пример, связь с ответами студентов. Обычно 100+ слов. Оценка 0–5.',
  lr:'Speaking. 7 фраз от коротких к длинным: прослушать один раз и сразу повторить дословно. Каждая фраза оценивается 0–5. Если браузер умеет распознавать речь, сайт сам сравнит ваш повтор с оригиналом.',
  int:'Speaking. Онлайн-интервью для исследования: 4 вопроса без подготовки, по 45 секунд на ответ. От личного вопроса к мнению об общественной проблеме. Каждый ответ 0–5.'};

/* =========================================================
   MOCK EXAM — Home Edition simulation
   ========================================================= */
let EX=null; /* running exam state */
const HOME_CHECK=[
 ['Комната','Отдельная тихая комната, двери закрыты, окна занавешены, никто не войдёт до конца теста.'],
 ['Стол','Стол полностью пуст; есть стул и твёрдая рабочая поверхность. Дверь в комнату видна в камеру.'],
 ['Компьютер','Один экран (ноутбук или ПК), подключён к сети питания. Все программы, кроме теста, закрыты; Grammarly, проверка орфографии, Zoom и удалённый доступ выключены.'],
 ['Камера и звук','Веб-камера и микрофон работают. Звук — через динамики: наушники и гарнитуры запрещены.'],
 ['Второй телефон','Телефон для второй камеры настроен (если требуется). Остальные телефоны выключены и лежат позади вас.'],
 ['Заметки','Только маркерная доска ИЛИ чистый лист в прозрачном файле, стираемый маркер и салфетка. Готовые записи запрещены.'],
 ['Документ и внешний вид','Паспорт под рукой. Уши и лицо видны, маски запрещены, украшения и часы сняты (можно обручальное кольцо).'],
 ['Правила','Всё время в кадре, руки видны, не вставать, не говорить вслух (кроме Speaking), перерывов нет, не отводить взгляд от экрана.']];
function mockPlan(short){
  return {short,sections:[
   {sec:'R',name:'Reading',adaptive:true,mods:[{min:short?9:18,types:short?['ctw','rdl','pas']:['ctw','ctw','rdl','rdl','pas']},{min:short?5:9,types:short?['ctw','rdl']:['ctw','rdl','rdl','pas']}],
    rules:'Тексты остаются на экране. Внутри модуля можно отвечать в любом порядке на реальном тесте; здесь — по порядку. После модуля 1 вернуться к нему нельзя. Сложность модуля 2 зависит от результата модуля 1.'},
   {sec:'L',name:'Listening',adaptive:true,mods:[{min:short?8:18,types:short?['lcr','lcr','lcr','lcr','conv','talk']:['lcr','lcr','lcr','lcr','lcr','lcr','lcr','lcr','conv','conv','ann','talk']},{min:short?5:11,types:short?['lcr','lcr','lcr','lcr','ann']:['lcr','lcr','lcr','lcr','lcr','lcr','lcr','lcr','conv','ann','talk']}],
    rules:'Каждая запись звучит ОДИН раз. Вопросы появляются после записи. Вернуться к предыдущим вопросам нельзя. Делайте короткие пометки на доске.'},
   {sec:'W',name:'Writing',mods:[{min:short?3:6,types:Array(short?5:10).fill('bas'),label:'Build a Sentence'},{min:7,types:['email'],label:'Write an Email',own:true},...(short?[]:[{min:10,types:['disc'],label:'Academic Discussion',own:true}])],
    rules:'Build a Sentence, затем письмо (7 мин) и пост в обсуждении (10 мин). Проверки орфографии нет. Время каждого задания идёт отдельно.'},
   {sec:'S',name:'Speaking',mods:[{min:0,types:['lr'],label:'Listen and Repeat',own:true},{min:0,types:['int'],label:'Take an Interview',own:true}],
    rules:'Без подготовки. В Listen and Repeat повторяйте фразу сразу после сигнала. В интервью — 45 секунд на ответ, говорите до конца времени. Здесь можно говорить вслух.'}]}}
function exitExam(){EX=null;document.body.classList.remove('exam');translateLocked=false;stopAllTimers();stopSpeech();releaseMic();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function onVis(){if(EX&&EX.strict&&document.hidden){EX.viol.push('Уход со вкладки');toast('⚠ На настоящем экзамене уход со вкладки или взгляд в сторону — нарушение')}}
document.addEventListener('visibilitychange',onVis);
document.addEventListener('fullscreenchange',()=>{if(EX&&EX.strict&&!document.fullscreenElement&&EX.phase==='run'){EX.viol.push('Выход из полноэкранного режима');toast('⚠ Вышли из полноэкранного режима — зафиксировано как нарушение')}});
addEventListener('beforeunload',e=>{if(EX&&EX.phase==='run'){e.preventDefault();e.returnValue=''}});

function mock(arg){
  if(EX&&EX.phase==='run')return examScreen();
  if(EX&&EX.phase==='rate')return rateScreen();
  if(EX&&EX.phase==='done')return resultScreen();
  app.innerHTML=`<section class="col"><h1>Пробный экзамен</h1><p class="muted">Симуляция TOEFL iBT Home Edition: те же секции в том же порядке, адаптивные модули Reading и Listening, тайминг по спецификации ETS 2026, без перевода и подсказок. Ваши цели: <b>R ${settings.targets.R.toFixed(1)} · L ${settings.targets.L.toFixed(1)} · W ${settings.targets.W.toFixed(1)} · S ${settings.targets.S.toFixed(1)}</b> — от цели секции зависит сложность её первого модуля (меняются на главной).</p></section>
  <div class="grid3">
    <button class="card lvlcard" data-v="full" aria-pressed="${arg!=='short'}"><b>Полный · ~85 мин</b><span class="small muted">Reading 18 + 9 мин · Listening 18 + 11 мин · Writing 23 мин · Speaking ~8 мин. Как настоящий тест.</span></button>
    <button class="card lvlcard" data-v="short" aria-pressed="${arg==='short'}"><b>Короткий · ~40 мин</b><span class="small muted">По 1–2 задания каждого типа, те же правила. Удобно для проверки формы в будний день.</span></button>
  </div>
  <label class="check card" style="flex-direction:row"><input type="checkbox" id="strict" checked><span><b>Строгий режим</b><br><span class="small muted">Полноэкранный режим; уход со вкладки и выход из полного экрана фиксируются как нарушения — дома на экзамене за это аннулируют результат.</span></span></label>
  <div class="callout warn"><b>Перед началом</b><span class="small">Подготовьте маркерную доску или лист в прозрачном файле. Включите звук на динамиках (не в наушниках). Перерывов не будет. На Speaking понадобится микрофон.</span></div>
  <div class="row"><button class="pri big" id="go">Перейти к проверке рабочего места →</button></div>`;
  let variant=arg==='short'?'short':'full';$$('[data-v]').forEach(b=>b.onclick=()=>{variant=b.dataset.v;$$('[data-v]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
  $('#go').onclick=()=>checkScreen(variant,$('#strict').checked);
}
function checkScreen(variant,strict){
  app.innerHTML=`<section class="col"><span class="tag" style="color:var(--accent);align-self:flex-start">Шаг 1 из 2 · Проверка перед входом</span><h1>Рабочее место</h1>
    <p class="muted">Так проктор проверяет вас на настоящем Home Edition: сканирование комнаты камерой (стены, углы, пол под столом, вся поверхность стола), документ, вторая камера. Отметьте, что всё готово.</p></section>
  <section class="card">${HOME_CHECK.map(([h,t],i)=>`<label class="check"><input type="checkbox" data-c="${i}"><span><b>${h}.</b> <span class="small">${t}</span></span></label>`).join('')}</section>
  <section class="card"><h3>Проверка звука и микрофона</h3><div class="row"><button id="spk">🔊 Проверить звук</button><button id="mic">🎤 Проверить микрофон</button><span class="small" id="micst"></span></div></section>
  <div class="row"><button class="pri big" id="start" disabled>Начать экзамен</button><button id="skip">Пропустить проверку</button><a class="btn" href="#home">Отмена</a></div>`;
  const upd=()=>{$('#start').disabled=$$('[data-c]').some(c=>!c.checked)};$$('[data-c]').forEach(c=>c.onchange=upd);
  $('#spk').onclick=()=>speak('This is a sound check. If you can hear this clearly, your speakers are working.','W',1);
  $('#mic').onclick=async()=>{const st=$('#micst');try{const s=await getMic();const C=window.AudioContext||window.webkitAudioContext;const c=new C();const an=c.createAnalyser();c.createMediaStreamSource(s).connect(an);const d=new Uint8Array(an.fftSize);let peak=0;st.textContent='Скажите что-нибудь…';
    const t0=Date.now();const loop=()=>{an.getByteTimeDomainData(d);for(const v of d)peak=Math.max(peak,Math.abs(v-128));if(Date.now()-t0<3000)requestAnimationFrame(loop);else{c.close();st.textContent=peak>12?'✓ Микрофон работает':'Сигнал очень слабый — проверьте микрофон'}};loop()}
    catch(e){st.textContent='Нет доступа к микрофону — разрешите его в настройках браузера'}};
  const begin=()=>{EX={plan:mockPlan(variant==='short'),strict,viol:[],used:{},res:{R:[],L:[],W:[],S:[]},route:{},si:0,mi:0,ti:0,phase:'run',stage:'intro',date:todayKey(),goal:targetOverall(),targets:Object.assign({},settings.targets)};
    document.body.classList.add('exam');translateLocked=true;closePop();if(strict&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});examScreen()};
  $('#start').onclick=begin;$('#skip').onclick=begin;
}
function secNow(){return EX.plan.sections[EX.si]}
function examHeader(title,sub){return `<div class="examhead"><div class="col" style="gap:0"><b>${title}</b><span class="tiny" style="opacity:.75">${sub||''}</span></div><div class="row"><span class="timer" id="xtimer"></span><button id="xquit" style="padding:5px 10px;font-size:.8rem">Выйти</button></div></div>`}
function bindQuit(){$('#xquit').onclick=()=>{if(confirm('Выйти из пробного экзамена? Результаты не сохранятся.')){exitExam();location.hash='#mock';render()}}}
function examScreen(){
  stopAllTimers();stopSpeech();const S=secNow();if(!S){EX.phase='rate';return rateScreen()}
  if(EX.stage==='intro'){
    app.innerHTML=`${examHeader(S.name+' Section','Секция '+(EX.si+1)+' из 4')}
    <section class="card"><span class="tag ${S.sec}" style="align-self:flex-start">${S.name}</span><h2>${S.name} Section</h2>
      <p class="small">${S.rules}</p>
      <p class="small muted">${S.mods.map((m,i)=>`${m.label||('Модуль '+(i+1))}: ${m.types.length} ${m.own?'задание':'заданий'}${m.min?' · '+m.min+' мин':''}`).join(' · ')}</p>
      <div class="row"><button class="pri big" id="sgo">Начать секцию →</button></div></section>`;bindQuit();$('#sgo').onclick=()=>{EX.stage='mod';EX.mi=0;EX.ti=0;startModule()};return}
}
/* module 1 = pool of the section's target; module 2 goes one step up or down */
function modPool(S,mi){const m1=tierFor(S.sec).pool;if(!S.adaptive||mi===0)return m1;const hi=Math.max(...m1),lo=Math.min(...m1);
  return EX.route[S.sec]==='up'?[...new Set([hi,Math.min(3,hi+1)])]:[...new Set([Math.max(0,lo-1),lo])]}
function startModule(){const S=secNow();const M=S.mods[EX.mi];EX.modRes=[];EX.modEnd=false;
  /* adaptive routing after module 1 */
  if(S.adaptive&&EX.mi===1){const r=EX.res[S.sec];const ok=r.reduce((a,x)=>a+x.ok,0),mx=r.reduce((a,x)=>a+x.max,0);EX.route[S.sec]=mx&&ok/mx>=.6?'up':'low'}
  EX.modTimer=null;runTask()}
function runTask(){
  stopSpeech();stopAllTimers();const S=secNow();const M=S.mods[EX.mi];
  if(EX.ti>=M.types.length){nextModule();return}
  curSec=S.sec;const type=M.types[EX.ti];const used=EX.used[type]=EX.used[type]||[];const i=pickItem(type,modPool(S,EX.mi),used);used.push(i);const it=BANK[type][i];
  const modName=S.adaptive?`Модуль ${EX.mi+1}${EX.mi===1?(EX.route[S.sec]==='up'?' · верхний':' · нижний'):''}`:(M.label||'');
  app.innerHTML=`${examHeader(S.name+' · '+modName,`${TYPE_NAME[type]} · ${EX.ti+1} из ${M.types.length}`)}<section class="card" id="xtask"></section>`;bindQuit();
  if(M.min&&!M.own){if(!EX.modTimer){EX.modTimer={end:Date.now()+M.min*60000}}const left=Math.max(1,Math.round((EX.modTimer.end-Date.now())/1000));countdown(left,$('#xtimer'),()=>timeUp(M))}
  else if(M.own&&type!=='lr'&&type!=='int'){/* writing tasks run their own visible timer inside the task */$('#xtimer').textContent=''}
  else $('#xtimer').textContent='';
  RUN[type]($('#xtask'),it,{exam:true,onDone:res=>{if(!EX)return;EX.res[S.sec].push({type,...res});EX.ti++;if(!EX.halt)runTask()}});
  if(type==='email'||type==='disc'){const inner=$('#xtask [data-timer]');if(inner){inner.style.display='none';const obs=new MutationObserver(()=>{$('#xtimer').textContent=inner.textContent;$('#xtimer').classList.toggle('low',inner.classList.contains('low'))});obs.observe(inner,{childList:true,characterData:true,subtree:true,attributes:true})}}
  window.scrollTo(0,0);
}
function timeUp(M){/* current answers are submitted, remaining items of the module count as unanswered */const S=secNow();toast('Время модуля вышло');stopAllTimers();
  EX.halt=true;const cur=$('#xtask [data-next]');if(cur)cur.click();EX.halt=false;
  for(let k=EX.ti;k<M.types.length;k++){const t=M.types[k];EX.res[S.sec].push({type:t,ok:0,max:t==='ctw'?10:t==='rdl'?2:t==='pas'?5:t==='conv'||t==='ann'?2:t==='talk'?4:1,skipped:true})}
  EX.ti=M.types.length;nextModule()}
function nextModule(){stopAllTimers();const S=secNow();EX.mi++;EX.ti=0;EX.modTimer=null;
  if(EX.mi<S.mods.length){if(S.adaptive){app.innerHTML=`${examHeader(S.name,'Модуль 1 завершён')}<section class="card"><h2>Модуль 1 завершён</h2><p class="small">Вернуться к модулю 1 нельзя. Следующий модуль подобран по вашему результату.</p><div class="row"><button class="pri big" id="mgo">Начать модуль 2 →</button></div></section>`;bindQuit();$('#mgo').onclick=startModule}else startModule();return}
  EX.si++;EX.stage='intro';EX.mi=0;
  if(EX.si<EX.plan.sections.length){app.innerHTML=`${examHeader(S.name+' завершена','Перерывов в Home Edition нет')}<section class="card"><h2>Секция ${S.name} завершена</h2><p class="small muted">На домашнем экзамене перерывов нет — сразу переходите к следующей секции.</p><div class="row"><button class="pri big" id="ngo">Дальше →</button></div></section>`;bindQuit();$('#ngo').onclick=examScreen}
  else{EX.phase='rate';rateScreen()}}
/* after the test: rate writing and speaking (on the real test they are AI-scored) */
function rateScreen(){stopAllTimers();translateLocked=false;document.body.classList.remove('exam');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  const W=EX.res.W.filter(r=>r.kind);const I=EX.res.S.find(r=>r.type==='int');
  app.innerHTML=`<section class="col"><span class="tag" style="color:var(--accent);align-self:flex-start">Шаг 2 из 2 · Оценка письма и речи</span><h1>Тест завершён</h1>
    <div class="callout"><b>Как на настоящем экзамене:</b><span class="small">сотрите доску (или лист в файле) и покажите её проктору с обеих сторон. Reading и Listening оцениваются сразу; Writing и Speaking на TOEFL оценивает ИИ ETS. Здесь оцените их по описанию шкалы — для письма уже выставлен ориентир по форме.</span></div></section>
  <div class="col" id="rw"></div><div class="col" id="rs"></div><div class="row"><button class="pri big" id="fin">Показать результат →</button></div>`;
  W.forEach((r,k)=>{const d=document.createElement('section');d.className='card';d.innerHTML=`<span class="tag W" style="align-self:flex-start">${TYPE_NAME[r.kind]}</span><details><summary>Задание</summary><p class="small en" style="white-space:pre-wrap">${esc(r.task)}</p></details><div class="passage en">${esc(r.text)||'<i>пусто</i>'}</div><p class="small muted">${wordsIn(r.text)} слов · ориентир по форме: ${r.est}</p>${rubricHTML(RUBRIC_W[r.kind],r.est)}`;$('#rw').appendChild(d);bindRubric(d,RUBRIC_W[r.kind],s=>r.ok=s)});
  if(I){I.ok=0;const sc=I.recs.map(()=>3);I.ok=sc.reduce((a,b)=>a+b,0);const d=document.createElement('section');d.className='card';d.innerHTML=`<span class="tag S" style="align-self:flex-start">Take an Interview · ${esc(I.topic)}</span>`;
    I.recs.forEach((r,i)=>{const b=document.createElement('div');b.className='col';b.innerHTML=`<p class="small en"><b>${i+1}.</b> ${esc(r.q)}</p>${r.url?`<audio controls src="${r.url}" style="width:100%"></audio>`:'<p class="tiny muted">Запись недоступна — оцените по памяти.</p>'}${rubricHTML(RUBRIC_INT,3)}`;d.appendChild(b);bindRubric(b,RUBRIC_INT,s=>{sc[i]=s;I.ok=sc.reduce((a,x)=>a+x,0)})});$('#rs').appendChild(d)}
  $('#fin').onclick=()=>{EX.phase='done';resultScreen()}}
function resultScreen(){
  const sum=a=>a.reduce((s,x)=>s+(x.ok||0),0),mx=a=>a.reduce((s,x)=>s+x.max,0);const R=EX.res;
  const pR=mx(R.R)?sum(R.R)/mx(R.R):0,pL=mx(R.L)?sum(R.L)/mx(R.L):0;
  const bR=bandRL(pR,EX.route.R==='up'),bL=bandRL(pL,EX.route.L==='up');
  const bas=R.W.filter(x=>x.type==='bas');const wr=R.W.filter(x=>x.kind);const basF=bas.length?sum(bas)/bas.length:0;const wF=(basF*10+sum(wr))/(10+5*wr.length);const bW=bandFrac(wF);
  const bS=bandFrac(mx(R.S)?sum(R.S)/mx(R.S):0);const total=round05((bR+bL+bW+bS)/4);
  if(!EX.saved){EX.saved=true;const m=store.get('mocks',[]);m.push({date:EX.date,goal:EX.goal,short:EX.plan.short,R:bR,L:bL,W:bW,S:bS,total});store.set('mocks',m);
    [['R',R.R],['L',R.L],['W',R.W],['S',R.S]].forEach(([s,a])=>a.forEach(x=>recResult(x.type,x.ok||0,x.max)))}
  const row=(s,b,detail)=>`<div class="card"><span class="tag ${s}">${SEC_NAME[s]}</span><span class="big-num">${b.toFixed(1)}</span><span class="small muted">${cefrOf(b)} · ${detail}</span></div>`;
  app.innerHTML=`<section class="col"><h1>Результат пробного экзамена</h1><p class="muted">${fmtDate(EX.date)} · цель ${EX.goal.toFixed(1)} (R ${EX.targets.R} · L ${EX.targets.L} · W ${EX.targets.W} · S ${EX.targets.S}) · ${EX.plan.short?'короткий':'полный'} вариант</p></section>
  <div class="score6">${row('R',bR,`${sum(R.R)}/${mx(R.R)} · модуль 2: ${EX.route.R==='up'?'верхний':'нижний'}`)}${row('L',bL,`${sum(R.L)}/${mx(R.L)} · модуль 2: ${EX.route.L==='up'?'верхний':'нижний'}`)}${row('W',bW,`BAS ${sum(bas)}/${bas.length}${wr.map(x=>' · '+(x.kind==='email'?'Email ':'Disc ')+x.ok+'/5').join('')}`)}${row('S',bS,`${sum(R.S)}/${mx(R.S)}`)}
    <div class="card" style="border:2px solid var(--accent)"><span class="small muted">Итог</span><span class="big-num">${total.toFixed(1)}</span><span class="small"><b>${cefrOf(total)}</b></span></div></div>
  <section class="card"><h3>Как считается</h3><ul class="list small"><li>Итог — среднее четырёх секций, округлённое до 0.5 (так считает ETS).</li><li>Reading и Listening: доля верных ответов с учётом модуля 2 — верхний модуль поднимает потолок до 6, нижний ограничивает примерно 4.5.</li><li>Writing: Build a Sentence (по 1 баллу) + письма по шкале 0–5. Speaking: Listen and Repeat (7 × 0–5) + интервью (4 × 0–5).</li><li>Перевод баллов в шкалу 1–6 здесь приблизительный — официальной таблицы пересчёта ETS не публикует. Для точной оценки раз в 2–3 недели проходите бесплатный официальный тест ETS.</li></ul></section>
  ${EX.strict?`<section class="card"><h3>Правила домашнего формата</h3>${EX.viol.length?`<div class="fb bad">Нарушений: ${EX.viol.length} (${[...new Set(EX.viol)].join(', ')}). На настоящем экзамене за это могут аннулировать результат.</div>`:'<div class="fb ok">Нарушений не зафиксировано.</div>'}</section>`:''}
  <section class="card"><h3>Разбор по заданиям</h3><div class="tw"><table><thead><tr><th>Задание</th><th class="n">Баллы</th></tr></thead><tbody>${['R','L','W','S'].map(s=>{const by={};R[s].forEach(x=>{const k=x.type;by[k]=by[k]||[0,0];by[k][0]+=x.ok||0;by[k][1]+=x.max});return Object.entries(by).map(([k,[o,m]])=>`<tr><td><span class="${s}">●</span> ${TYPE_NAME[k]}</td><td class="n">${o}/${m}</td></tr>`).join('')}).join('')}</tbody></table></div></section>
  <div class="row"><button class="pri" id="again">Новый пробный экзамен</button><a class="btn" href="#practice">К тренировке</a></div>`;
  $('#again').onclick=()=>{exitExam();mock()};
  EX.phase='done';
}

/* =========================================================
   ABOUT THE EXAM
   ========================================================= */
function exam(){
  app.innerHTML=`<section class="col"><h1>TOEFL iBT Home Edition: формат, правила, критерии</h1><p class="muted">По официальным материалам ETS: спецификация теста 2026, бесплатный Practice Test 1, страницы о домашнем формате. Новый формат действует с 21 января 2026.</p></section>
  <div class="grid">
    <div class="card"><span class="small muted">Время теста</span><span class="big-num">1:23–1:29</span><span class="small muted">плюс вход: проверка документа, комнаты и техники</span></div>
    <div class="card"><span class="small muted">Шкала</span><span class="big-num">1–6</span><span class="small muted">шаг 0.5; итог — среднее 4 секций; связана с CEFR</span></div>
    <div class="card"><span class="small muted">Адаптивность</span><span class="big-num">R, L</span><span class="small muted">модуль 1 → верхний или нижний модуль 2</span></div>
    <div class="card"><span class="small muted">Проверка письма и речи</span><span class="big-num">ИИ</span><span class="small muted">ИИ ETS по критериям, под контролем людей</span></div>
  </div>
  <section class="card"><h2>Структура</h2><div class="tw"><table><thead><tr><th>Секция</th><th>Задания</th><th class="n">Вопросов</th><th class="n">Время</th></tr></thead><tbody>
    <tr><td><span class="R">●</span> <b>Reading</b></td><td>Complete the Words (~30) · Read in Daily Life (5–15) · Read an Academic Passage (5–15)</td><td class="n">до 50</td><td class="n">18–21 + 9 мин</td></tr>
    <tr><td><span class="L">●</span> <b>Listening</b></td><td>Choose a Response (15–19) · Conversation (~10) · Announcement (6–10) · Academic Talk (8–16)</td><td class="n">до 47</td><td class="n">18 + 7/11 мин</td></tr>
    <tr><td><span class="W">●</span> <b>Writing</b></td><td>Build a Sentence (10) · Write an Email (1, 7 мин) · Academic Discussion (1, 10 мин)</td><td class="n">12</td><td class="n">23 мин</td></tr>
    <tr><td><span class="S">●</span> <b>Speaking</b></td><td>Listen and Repeat (7) · Take an Interview (4)</td><td class="n">11</td><td class="n">~8 мин</td></tr></tbody></table></div>
    <ul class="list small"><li><b>Reading и Listening</b> — двухэтапные адаптивные: сначала модуль-маршрутизатор, затем нижний или верхний модуль. Верхний модуль открывает высокие баллы.</li>
    <li><b>Reading:</b> тексты видны всё время; внутри модуля можно вернуться к предыдущим вопросам, к модулю 1 после перехода — нельзя.</li>
    <li><b>Listening:</b> каждая запись звучит один раз, вернуться к прошлым вопросам нельзя. Голоса — американский/канадский, британский, австралийский английский.</li>
    <li><b>Writing и Speaking</b> — линейные, у всех одинаковый набор заданий. На Speaking подготовки нет, часы показывают время на ответ.</li>
    <li>Неоцениваемых вопросов в новом формате нет. Reading и Listening показывают неофициально сразу после теста — можно сообщить или отменить результат.</li></ul></section>
  <section class="card"><h2>Как оценивается</h2><div class="tw"><table><thead><tr><th>Задание</th><th>Баллы</th><th>На что смотрят</th></tr></thead><tbody>
    <tr><td>Reading, Listening, Build a Sentence</td><td>1 за вопрос</td><td>Только верный ответ; штрафа за ошибку нет — не оставляйте пустых</td></tr>
    <tr><td>Write an Email</td><td>0–5</td><td>Все три пункта выполнены, ясность и организация, уместный тон, контроль языка</td></tr>
    <tr><td>Academic Discussion</td><td>0–5</td><td>Релевантный вклад в обсуждение, развитие и аргументы, разнообразная грамматика и точная лексика</td></tr>
    <tr><td>Listen and Repeat</td><td>0–5 за фразу</td><td>Точность повтора и понятность: пропуски и замены слов снижают балл</td></tr>
    <tr><td>Take an Interview</td><td>0–5 за ответ</td><td>Полнота и связность, развитие мысли, беглость, лексика и грамматика, произношение</td></tr></tbody></table></div>
    <div class="tw"><table><thead><tr><th>Балл</th><th>CEFR</th><th>Что обычно означает</th></tr></thead><tbody>
    <tr><td>6</td><td>C2</td><td>Свободное владение на уровне образованного носителя</td></tr><tr><td>5</td><td>C1</td><td>Сильный результат; многие вузы требуют 5+</td></tr><tr><td>4</td><td>B2</td><td>Самостоятельное владение, частый минимум для бакалавриата</td></tr><tr><td>3</td><td>B1</td><td>Средний уровень</td></tr><tr><td>2</td><td>A2</td><td>Элементарный</td></tr><tr><td>1</td><td>A1</td><td>Начальный</td></tr></tbody></table></div>
    <p class="small muted">Половинные баллы лежат между уровнями. Первые годы вместе с баллом 1–6 сообщается и сопоставимый балл по старой шкале 0–120. Результат действителен 2 года.</p></section>
  <section class="card"><h2>Правила Home Edition</h2><div class="grid3">
    <div class="col"><h3>🏠 Комната</h3><ul class="list small"><li>Отдельная тихая комната, двери закрыты, окна занавешены</li><li>Стол полностью пуст; стул и твёрдая поверхность</li><li>Дверь в комнату видна в камеру</li><li>Никто не может войти во время теста</li></ul></div>
    <div class="col"><h3>💻 Компьютер</h3><ul class="list small"><li>Ноутбук или ПК, один экран, от сети</li><li>Только окно TOEFL Test App; закрыть остальное</li><li>Отключить Zoom, Teams, TeamViewer, Grammarly, проверку орфографии, удалённый доступ</li><li>Наушники и гарнитуры запрещены — звук через динамики</li><li>Телефон — как вторая камера (если требуется); другие телефоны выключены и позади</li></ul></div>
    <div class="col"><h3>📝 Заметки и вещи</h3><ul class="list small"><li>Только маркерная доска ИЛИ чистый лист в прозрачном файле + стираемый маркер</li><li>В конце стереть и показать проктору с обеих сторон</li><li>Паспорт; лицо и уши видны, маски запрещены</li><li>Снять украшения и часы (можно обручальное кольцо, религиозный головной убор при видимых ушах)</li></ul></div>
    <div class="col"><h3>🚫 Нельзя</h3><ul class="list small"><li>Перерывы</li><li>Говорить вслух или читать вслух (кроме Speaking)</li><li>Отводить взгляд от экрана, выходить из кадра</li><li>Общаться с кем-либо, кроме проктора</li><li>Пользоваться записями, учебниками, умными часами</li></ul><p class="small muted">Нарушение — аннулирование результата без возврата денег.</p></div>
    <div class="col"><h3>✅ Вход</h3><ol class="list small"><li>Заранее подтвердить личность (приложение Entrust IDVaaS, если требуется)</li><li>Запустить тест из письма или My TOEFL Home → откроется TOEFL Test App</li><li>Виртуальная комната ожидания, подключение второй камеры</li><li>Проверка документа и безопасности</li><li>Сканирование комнаты: стены, углы, под столом, весь стол</li><li>Финальная проверка техники с проктором — таймер стартует после неё</li></ol></div>
    <div class="col"><h3>🛠 Если что-то сломалось</h3><ul class="list small"><li>Позовите проктора голосом или жестом, напишите в чат</li><li>При обрыве связи вы переподключитесь автоматически; если нет — пройдите вход заново</li><li>Заранее отключите другие устройства, которые грузят интернет</li></ul></div></div></section>
  <section class="card"><h2>Чек-лист к дню экзамена</h2><div id="dcl"></div></section>
  <section class="card"><h2>Источники</h2><ul class="list small">${SOURCES.map(([n,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul>
    <p class="small muted">Задания на этом сайте оригинальные, составлены по описаниям ETS. Тексты официальных тестов ETS защищены авторским правом и здесь не воспроизводятся.</p></section>`;
  const items=['Записаться на тест и подтвердить личность','Проверить компьютер в ETS Equipment Check','Установить TOEFL Test App и пройти проверку','Настроить телефон как вторую камеру','Подготовить доску или лист в прозрачном файле и маркер','Пройти полный пробный экзамен в том же месте и в то же время суток','Убрать со стола всё лишнее, проверить свет и дверь в кадре','Отключить Grammarly, проверку орфографии и программы удалённого доступа','Положить рядом паспорт','Предупредить домашних, чтобы никто не входил'];
  const done=store.get('daycheck',{});$('#dcl').innerHTML=items.map((t,i)=>`<label class="check"><input type="checkbox" data-i="${i}" ${done[i]?'checked':''}><span class="small">${t}</span></label>`).join('');
  $$('#dcl input').forEach(c=>c.onchange=()=>{const d=store.get('daycheck',{});d[c.dataset.i]=c.checked;store.set('daycheck',d)});
}

/* =========================================================
   ROUTER
   ========================================================= */
const routes={home,practice,mock,exam,words,account};
let lastHash=location.hash;
function render(){const [r,arg]=(location.hash||'#home').slice(1).split('/');
  if(EX&&EX.phase==='run'&&r!=='mock'){if(!confirm('Идёт пробный экзамен. Выйти? Результаты не сохранятся.')){history.replaceState(null,'',lastHash||'#mock');return}exitExam()}
  lastHash=location.hash;stopAllTimers();stopSpeech();closePop();if(!(EX&&EX.phase==='run'))releaseMic();
  const fn=routes[r]||home;$$('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.r===(routes[r]?r:'home')));app.innerHTML='';fn(arg);window.scrollTo(0,0)}
addEventListener('hashchange',render);
/* keyboard: 1–4 / A–D answer the first open question */
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||isEditable(e.target)||e.target.closest&&e.target.closest('input,textarea'))return;const k=(e.key||'').toLowerCase();let n='1234'.indexOf(k);if(n<0)n='abcd'.indexOf(k);if(n<0||!k)return;
  const qs=$$('#app .q').filter(q=>q.offsetParent&&!q.closest('[hidden]')&&$$('.opt',q).some(o=>!o.disabled)&&!q.querySelector('.opt.sel'));if(!qs.length)return;const o=$$('.opt',qs[0])[n];if(o&&!o.disabled){e.preventDefault();o.click()}});
drawLevelPicker();drawAccountChip();render();if(accountsOn()&&getAuth())setTimeout(()=>syncNow('auto'),400);

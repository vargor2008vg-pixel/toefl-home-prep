/* TOEFL Home Prep — training plan.
   Inputs: the official results the user entered (settings.attempts), target band per section, practice accuracy, exam date, minutes per day.
   1) Priority of a section = (target − latest score + 0.25 maintenance) × trend × "skill already shown" × practice accuracy.
   2) Daily minutes are split by priority; each section gets a daily core task and rotating extra tasks so all 12 types recur.
   3) Phase by days to the exam decides mock-exam days (Saturday rhythm, more often near the exam, light days just before). */
'use strict';
const UNIT={ctw:{min:3,u:'абзац'},rdl:{min:3,u:'текст'},pas:{min:7,u:'текст'},lcr:{min:1,u:'реплик'},conv:{min:2,u:'диалог'},ann:{min:2,u:'объявл.'},talk:{min:5,u:'лекция'},
  bas:{min:1,u:'предлож.'},email:{min:10,u:'письмо'},disc:{min:12,u:'пост'},lr:{min:4,u:'набор'},int:{min:5,u:'интервью'}};
/* core = every day; extras rotate by day so each task type returns regularly */
const PLAN_SET={
  R:{core:[['ctw',1]],extra:[[['rdl',2]],[['pas',1]],[['ctw',1]],[['pas',1]],[['rdl',2]]]},
  L:{core:[['lcr',5]],extra:[[['talk',1]],[['conv',2]],[['ann',2]],[['talk',1]],[['conv',1],['ann',1]]]},
  W:{core:[['bas',10]],extra:[[['email',1]],[['disc',1]],[['email',1]],[['disc',1]]]},
  S:{core:[['lr',1]],extra:[[['int',1]],[['lr',1]],[['int',1]]]}};
const WHY_SEC={
  W:'Build a Sentence — 10 баллов из 20 в секции, проверяется автоматически и растёт быстрее всего: блок каждый день. Письмо и пост — строго на таймере 7/10 минут, с объёмом 120+ и всеми пунктами задания.',
  L:'Каждый день 5 реплик Choose a Response (ловушки косвенных ответов и похожих по звучанию слов) и одна длинная запись с пометками на доске.',
  S:'Listen and Repeat каждый день (точность мелких слов: артикли, предлоги, окончания), интервью через день — полные 45 секунд: мнение → причина → пример.',
  R:'Абзац Complete the Words каждый день (окончания и словарь), по очереди короткие тексты и академический текст с вопросами на вывод и «зачем автор упоминает».'};
function sectionAnalysis(){const at=attemptsList();const known=at.length>0;const BASE={R:3.5,L:3.5,S:3.5,W:3.5};const cur=known?at[at.length-1]:BASE,prev=at.length>1?at[at.length-2]:cur;
  return SECS.map(s=>{const best=known?Math.max(...at.map(a=>a[s])):cur[s];const target=settings.targets[s];const gap=Math.max(0,target-cur[s]);const trend=cur[s]-prev[s];let f=1;const why=[];
    if(!known)why.push('результат не введён — считаю от 3.5');
    else if(at.length<2)why.push('один результат: '+cur[s].toFixed(1));
    else if(trend<0){f*=1.2;why.push('падение '+prev[s].toFixed(1)+' → '+cur[s].toFixed(1))}else if(trend===0){f*=1.1;why.push('застой на '+cur[s].toFixed(1))}else{f*=.9;why.push('рост '+prev[s].toFixed(1)+' → '+cur[s].toFixed(1))}
    if(best>=target&&gap>0){f*=.6;why.push('цель уже достигалась ('+best.toFixed(1)+')')}
    const a=secAcc(s);if(a&&a.n>=8){if(a.p>=.85){f*=.7;why.push('точность в тренировках '+Math.round(a.p*100)+'%')}else if(a.p<.6){f*=1.25;why.push('точность в тренировках '+Math.round(a.p*100)+'%')}}
    return {s,cur:cur[s],prev:prev[s],best,target,gap,trend,f,w:(gap+.25)*f,why}})}
const dayIndex=k=>Math.floor(new Date(k+'T12:00:00').getTime()/864e5);
function daysLeftFrom(k){const d=store.get('examDate','');if(!d)return null;return Math.round((new Date(d+'T00:00:00')-new Date(k+'T00:00:00'))/864e5)}
function phaseFor(dl){if(dl==null)return {id:'base',name:'Фундамент',note:'Дата экзамена не указана — план без финишной прямой. Укажите дату в «Целях по секциям», и план перестроится.'};
  if(dl<0)return {id:'after',name:'Экзамен прошёл',note:'Обновите дату следующего экзамена.'};
  if(dl<=1)return {id:'rest',name:'Отдых',note:'Накануне экзамена — только лёгкая разминка. Проверьте технику, комнату и документы.'};
  if(dl<=14)return {id:'sim',name:'Симуляция',note:'Последние две недели: пробные экзамены в то же время суток, что и настоящий, разбор ошибок, без нового материала.'};
  if(dl<=42)return {id:'int',name:'Интенсив',note:'Скорость и сложность: всё на таймере, раз в неделю пробный экзамен, через неделю — полный.'};
  return {id:'base',name:'Фундамент',note:'Техника заданий и слабые места: ежедневные короткие блоки, по субботам короткий пробный экзамен.'}}
/* plan for a given date key: {phase, minutes, tasks:[{type,n,min,sec}], mock:null|'short'|'full', light} */
function planFor(k){const di=dayIndex(k);const wd=(new Date(k+'T12:00:00').getDay()+6)%7;const dl=daysLeftFrom(k);const ph=phaseFor(dl);const budget=+settings.minutes||60;
  let mock=null;if(ph.id==='base'&&wd===5)mock='short';if(ph.id==='int'&&wd===5)mock=Math.floor(di/7)%2?'full':'short';if(ph.id==='sim'&&(wd===5||wd===2))mock=wd===5?'full':'short';
  const A=sectionAnalysis();const tot=A.reduce((x,a)=>x+a.w,0);let day=budget;if(mock==='full')day=0;else if(mock==='short')day=Math.max(15,budget-40);if(ph.id==='rest')day=Math.min(20,budget);
  const tasks=[];
  A.forEach(a=>{const P=PLAN_SET[a.s];let mins=day*a.w/tot;a.share=a.w/tot;a.min=Math.round(budget*a.share);
    if(mock==='full')return;let used=0;const add=(t,n)=>{const ex=tasks.find(x=>x.type===t);if(ex){ex.n+=n;ex.min+=UNIT[t].min*n}else tasks.push({type:t,n,min:UNIT[t].min*n,sec:a.s});used+=UNIT[t].min*n};
    if(ph.id==='rest'){if(a.s==='W')add('bas',5);if(a.s==='S')add('lr',1);return}
    P.core.forEach(([t,n])=>{const nn=mins<UNIT[t].min*n&&t==='bas'?Math.max(5,Math.round(mins)):n;add(t,nn)});
    for(let j=0;j<P.extra.length&&used+2<mins;j++){const ch=P.extra[(di+j)%P.extra.length];const m=ch.reduce((x,[t,n])=>x+UNIT[t].min*n,0);if(used+m<=mins+3||j===0)ch.forEach(([t,n])=>add(t,n));else break}}); /* the first rotating extra always fits, so long tasks (Academic Passage) still come up */
  const order=['bas','email','disc','lcr','talk','conv','ann','lr','int','ctw','rdl','pas'];tasks.sort((x,y)=>order.indexOf(x.type)-order.indexOf(y.type));
  return {k,wd,dl,phase:ph,mock,tasks,analysis:A,budget,minutes:tasks.reduce((x,t)=>x+t.min,0)+(mock==='full'?85:mock==='short'?40:0)}}
/* how many units of a type were finished on a date (from practice stats) */
function doneOn(type,k){const s=store.get('stats',{})[type];if(!s)return 0;return s.hist.filter(h=>h[0]===k).length}
const mockDoneOn=k=>store.get('mocks',[]).some(m=>m.date===k);

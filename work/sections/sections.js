// ---------- разделы «Экзамены», «Лица», «Карта» ----------
// Данные: EXAMS — настоящие экзамены (вопрос и варианты как на экзамене, перевод и пояснение — свои),
// PEOPLE — государственные деятели, MAPG — контур острова и районы, PLACES — места с координатами на этой карте.
// Отметки хранятся рядом с карточками, в S.c, и так же уходят в аккаунт: «p:…» — лица, «m:…» — места, «x:…» — итоги экзаменов.
// Ступень b растёт на 1 с каждым верным ответом и падает до 1 после ошибки; «выучено» — 2 верных подряд.
PEOPLE.forEach(p=>{ p.key='p:'+p.id; }); PLACES.forEach(p=>{ p.key='m:'+p.id; });
function itemSt(id){ return S.c[id]||{b:0,due:0}; }
function itemLevel(id){ const b=itemSt(id).b||0; return b>=2?2:b>0?1:0; } // 2 — выучено, 1 — учу, 0 — новое
function itemRate(id,ok){
  const now=Date.now(), s=Object.assign({b:0,due:0},itemSt(id));
  if(ok) s.b=Math.min((s.b||0)+1,MAXB); else { s.b=1; s.m=(s.m||0)+1; s.lm=now; }
  s.due=ok?dueFrom(now,s.b):now; put(id,s);
}
// Карточка, связанная с вопросом, после ошибки возвращается в «Вспомнить» — как после ошибки в «Верно или нет».
const BYQ={}; CARDS.forEach(c=>{ BYQ[c.q]=c; });
function cardMiss(q){ const c=BYQ[q]; if(c) put(c.id,Object.assign({},st(c),{b:1,due:Date.now(),lm:Date.now()})); }
// Подборка на тренировку: сначала то, что пора повторить, потом новое, потом остальное от слабого к сильному.
// Подобрать можно всегда: пустой очереди «на сегодня» не бывает.
function pickItems(pool,n){
  const now=Date.now(), due=[], fresh=[], rest=[];
  pool.forEach(x=>{ const s=itemSt(x.key); (s.b>0?(s.due<=now?due:rest):fresh).push(x); });
  rest.sort((a,b)=>itemSt(a.key).b-itemSt(b.key).b||itemSt(a.key).due-itemSt(b.key).due);
  return shuffle(due).concat(shuffle(fresh),rest).slice(0,n);
}
function levelCounts(list){ const n=[0,0,0]; list.forEach(x=>n[itemLevel(x.key)]++); return n; }
function statHtml(n,t){ return '<div class="stat"><b>'+n+'</b><span>'+t+'</span></div>'; }
function lvlDot(key){ return '<span class="lv lv'+itemLevel(key)+'" aria-hidden="true"></span>'; }
const LVL=['новое','учу','выучено'];

// ---------- карта: рисунок ----------
// Координаты мест уже пересчитаны в систему viewBox карты. marks — пронумерованные точки (вопросы «какой номер на карте»),
// area — подсвеченный район, dots — все места с цветом по выученности, sel — выбранное место.
// Оккупированная часть заштрихована, буферная зона ООН — серая полоса, линия раздела — красный пунктир.
let mapN=0;
function mapSvg(o){
  o=o||{}; const hid='occh'+(++mapN);
  let h='<svg class="cymap" viewBox="'+MAPG.viewBox+'" role="img" aria-label="'+esc(o.label||'Карта Кипра')+'">';
  h+='<defs><pattern id="'+hid+'" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" class="hatch"/></pattern></defs>';
  h+='<path class="sea" d="M-2000 -2000H4000V4000H-2000Z"/>';
  MAPG.districts.forEach(d=>{ h+='<path class="dist'+(o.area===d.id?' hl':'')+'" d="'+d.d+'"/>'; });
  if(MAPG.occ) h+='<path class="occ" fill="url(#'+hid+')" d="'+MAPG.occ+'"/>';
  if(MAPG.bz) h+='<path class="bz" d="'+MAPG.bz+'"/>';
  (MAPG.bases||[]).forEach(b=>{ h+='<path class="base'+(o.area===b.id?' hl':'')+'" d="'+b.d+'"/>'; });
  if(MAPG.line) h+='<path class="gline" d="'+MAPG.line+'"/>';
  h+='<path class="coast" d="'+MAPG.outline+'"/>';
  if(o.names) MAPG.districts.forEach(d=>{ h+='<text class="dname" x="'+d.labelX+'" y="'+d.labelY+'">'+esc(d.el.replace(/^Επαρχία /,''))+'</text>'; });
  if(o.dots) PLACES.forEach(p=>{ if(p.area) return;
    h+='<circle class="dot lv'+itemLevel(p.key)+(o.sel===p.id?' sel':'')+'" data-p="'+esc(p.id)+'" cx="'+p.x+'" cy="'+p.y+'" r="'+(o.sel===p.id?14:8)+'"/>'; });
  if(o.pin){ h+='<circle class="pin-ring" cx="'+o.pin.x+'" cy="'+o.pin.y+'" r="34"/><circle class="pin" cx="'+o.pin.x+'" cy="'+o.pin.y+'" r="14"/>'; }
  (o.marks||[]).forEach((m,i)=>{
    const cls='mark'+(m.ok?' ok':'')+(m.bad?' bad':'');
    h+='<g class="'+cls+'"><circle cx="'+m.x+'" cy="'+m.y+'" r="30"/><text x="'+m.x+'" y="'+(m.y+12)+'">'+esc(m.t)+'</text></g>';
  });
  return h+'</svg>';
}
const PBYID={}; PLACES.forEach(p=>{ PBYID[p.id]=p; });
const DBYID={}; MAPG.districts.forEach(d=>{ DBYID[d.id]=d; });
function distName(id){ const d=DBYID[id]; return d?d.ru:''; }

// ---------- раздел «Экзамены» ----------
// Вопрос и варианты — как на экзамене; перевод вопроса — по кнопке, как в Hallouminati; ответы и разбор — после сдачи.
// Начатый экзамен переживает перезагрузку страницы: состояние лежит в этом браузере 6 часов.
const XKEY='cyprus-exam-run.v1', XTTL=6*3600e3, XTIME=45*60e3, XPASS=15, XPR=13;
let xrun=null, xtick=0, xshow=false;
function xSave(){ try{ if(xrun) localStorage.setItem(XKEY,JSON.stringify(xrun)); else localStorage.removeItem(XKEY); }catch(e){} }
function xExam(id){ return EXAMS.find(e=>e.id===id); }
function xResult(id){ return S.c['x:'+id]||null; }
function renderExams(){
  if(xrun){ $('xHome').hidden=true; $('xStage').hidden=false; xDraw(); return; }
  $('xHome').hidden=false; $('xStage').hidden=true; $('xDone').hidden=true;
  $('xTimer').checked=S.o.xt!==false; $('xInstant').checked=!!S.o.xi;
  $('xList').innerHTML=EXAMS.map(e=>{
    const r=xResult(e.id);
    const res=r&&r.n?('лучший '+r.best+' из 25, последний '+r.last+' · '+new Date(r.t).toLocaleDateString('ru-RU',{day:'numeric',month:'short'})):'ещё не решал';
    const cls=r&&r.n?(r.best>=XPASS?' pass':r.best>=XPR?' mid':' fail'):'';
    return '<button class="xrow'+cls+'" data-x="'+e.id+'"><span class="xt">'+esc(e.title)+'</span><span class="xr">'+res+'</span></button>';
  }).join('');
}
$('xList').addEventListener('click',e=>{ const b=e.target.closest('[data-x]'); if(b) xStart(b.dataset.x); });
$('xTimer').addEventListener('change',e=>{ S.o.xt=e.target.checked; save(); });
$('xInstant').addEventListener('change',e=>{ S.o.xi=e.target.checked; save(); });
function xStart(id){
  xrun={id,i:0,ans:Array(25).fill(-1),t0:Date.now(),timer:S.o.xt!==false,instant:!!S.o.xi,seen:[]};
  xshow=false; xSave(); $('xHome').hidden=true; $('xStage').hidden=false; xDraw(); keepTop($('xStage'));
}
function xLeft(){ return Math.max(0,XTIME-(Date.now()-xrun.t0)); }
function xClock(){
  if(!xrun||!xrun.timer){ $('xClock').textContent=''; return; }
  const ms=xLeft(), m=Math.floor(ms/60e3), s=Math.floor(ms/1e3)%60;
  $('xClock').textContent=m+':'+String(s).padStart(2,'0');
  $('xClock').classList.toggle('warn',ms<5*60e3);
  if(ms<=0) xFinish(true);
}
function xDraw(){
  const e=xExam(xrun.id), it=e.items[xrun.i], a=xrun.ans[xrun.i], judged=xrun.instant&&a>=0;
  $('xLeft').textContent=e.title+' · вопрос '+(xrun.i+1)+' из 25';
  $('xDots').innerHTML=e.items.map((_,k)=>{
    const an=xrun.ans[k]>=0, ok=xrun.instant&&an&&xrun.ans[k]===e.items[k].a;
    return '<button class="xd'+(k===xrun.i?' cur':'')+(an?(xrun.instant?(ok?' ok':' bad'):' an'):'')+'" data-k="'+k+'" aria-label="Вопрос '+(k+1)+'">'+(k+1)+'</button>';
  }).join('');
  $('xQ').textContent=it.q;
  $('xTrBtn').textContent=xshow?'Скрыть перевод':'Перевод вопроса'; $('xTr').hidden=!xshow; $('xTr').textContent=it.r||'';
  $('xMap').hidden=!it.map; $('xMap').innerHTML=it.map?mapSvg({marks:it.map.pts.map((p,k)=>({x:p.x,y:p.y,t:it.o[k].replace(/^το /,''),ok:judged&&k===it.a,bad:judged&&k===a&&a!==it.a})),label:'Карта к вопросу'}):'';
  $('xOpts').innerHTML=it.o.map((t,k)=>{
    let cls='xo'; if(k===a) cls+=' sel'; if(judged){ if(k===it.a) cls+=' ok'; else if(k===a) cls+=' bad'; }
    return '<button class="'+cls+'" data-o="'+k+'" lang="el"'+(judged?' disabled':'')+'>'+esc(t)+(judged&&it.ro?'<span class="xro">'+esc(it.ro[k])+'</span>':'')+'</button>';
  }).join('');
  $('xWhy').hidden=!judged; $('xWhy').innerHTML=judged?xWhyHtml(it,a):'';
  $('xPrev').disabled=xrun.i===0;
  const last=xrun.i===24;
  $('xNext').textContent=last?'Сдать':(a>=0?'Дальше':'Пропустить');
  $('xNext').classList.toggle('primary',last||a>=0);
  $('xNote').hidden=!softArmed;
  xClock(); clearInterval(xtick); if(xrun.timer) xtick=setInterval(xClock,1000);
}
function xWhyHtml(it,a){
  const ok=a===it.a;
  return '<div class="verdict '+(ok?'good':'miss')+'">'+(ok?'Верно.':'Неверно. Правильно: <span lang="el">'+esc(it.o[it.a])+'</span>')+'</div>'+
    (it.r?'<div class="xwr">'+esc(it.r)+'</div>':'')+(it.e?'<div class="xwe">'+esc(it.e)+'</div>':'');
}
$('xDots').addEventListener('click',e=>{ const b=e.target.closest('[data-k]'); if(!b||!xrun) return; softArmed=''; xrun.i=+b.dataset.k; xshow=false; xSave(); xDraw(); });
$('xOpts').addEventListener('click',e=>{
  const b=e.target.closest('[data-o]'); if(!b||!xrun||b.disabled) return;
  softArmed=''; xrun.ans[xrun.i]=+b.dataset.o; xSave(); xDraw();
});
$('xTrBtn').addEventListener('click',()=>{ xshow=!xshow; xDraw(); });
$('xPrev').addEventListener('click',()=>{ if(xrun&&xrun.i>0){ softArmed=''; xrun.i--; xshow=false; xSave(); xDraw(); } });
$('xNext').addEventListener('click',()=>{
  if(!xrun) return;
  if(xrun.i===24){ const left=xrun.ans.filter(x=>x<0).length; if(left&&!confirmSoft('Без ответа '+left+' '+plural(left,'вопрос','вопроса','вопросов')+'. Сдать всё равно? Нажми «Сдать» ещё раз.')) return; xFinish(false); return; }
  softArmed=''; xrun.i++; xshow=false; xSave(); xDraw(); keepTop($('xStage'));
});
// Подтверждение без системного окна: первое нажатие показывает предупреждение, второе подтверждает.
let softArmed='';
function confirmSoft(msg){ if(softArmed===msg){ softArmed=''; return true; } softArmed=msg; $('xNote').textContent=msg; $('xNote').hidden=false; return false; }
$('xStop').addEventListener('click',()=>{ if(!xrun) return; if(!confirmSoft('Закончить без сдачи? Ответы этого экзамена не сохранятся. Нажми «Выйти» ещё раз.')) return; xQuit(); });
function xQuit(){ clearInterval(xtick); xrun=null; softArmed=''; xSave(); $('xNote').hidden=true; renderExams(); }
function xFinish(byTime){
  clearInterval(xtick);
  const e=xExam(xrun.id), ans=xrun.ans, score=e.items.filter((it,k)=>ans[k]===it.a).length;
  const r=Object.assign({b:0,due:0,n:0,best:0},xResult(e.id)||{});
  r.n++; r.last=score; r.best=Math.max(r.best||0,score); r.t=Date.now(); put('x:'+e.id,r);
  e.items.forEach((it,k)=>{ if(ans[k]!==it.a) (it.cards||[]).forEach(cardMiss); });
  save();
  const done={id:e.id,ans,score,byTime}; xrun=null; xSave(); $('xNote').hidden=true;
  xShowDone(done);
}
function xShowDone(d){
  const e=xExam(d.id), wrong=e.items.filter((it,k)=>d.ans[k]!==it.a).length;
  $('xHome').hidden=true; $('xStage').hidden=true; $('xDone').hidden=false;
  const pct=Math.round(d.score*4), verdict=d.score>=XPASS?'хватает на гражданство (нужно 60%, это 15 из 25)':d.score>=XPR?'хватает на ПМЖ (50%), для гражданства нужно 15 из 25':'меньше 50%: экзамен не сдан';
  $('xScore').innerHTML='<b>'+d.score+' из 25</b> · '+pct+'% — '+verdict+(d.byTime?'<br>Время вышло: неотвеченные считаются ошибками.':'')+
    (wrong?'<br>Карточки к ошибкам вернутся в ближайший подход «Вспомнить».':'');
  xOnlyWrong=wrong>0; $('xOnlyWrong').checked=xOnlyWrong; xDone=d; xDrawReview();
  keepTop($('xDone'));
}
let xDone=null, xOnlyWrong=true;
function xDrawReview(){
  const e=xExam(xDone.id);
  $('xReview').innerHTML=e.items.map((it,k)=>{
    const a=xDone.ans[k], ok=a===it.a; if(xOnlyWrong&&ok) return '';
    return '<div class="xrv'+(ok?' ok':' bad')+'"><div class="xrq"><span class="xn">'+(k+1)+'</span><span lang="el">'+esc(it.q)+'</span></div>'+
      (it.map?mapSvg({marks:it.map.pts.map((p,j)=>({x:p.x,y:p.y,t:it.o[j].replace(/^το /,''),ok:j===it.a,bad:j===a&&!ok}))}):'')+
      '<div class="xra">'+(a<0?'<span class="xmiss">без ответа</span>':'<span class="'+(ok?'xok':'xbad')+'" lang="el">'+esc(it.o[a])+'</span>')+
      (ok?'':' → <span class="xok" lang="el">'+esc(it.o[it.a])+'</span>')+'</div>'+
      (it.r?'<div class="xwr">'+esc(it.r)+'</div>':'')+(it.e?'<div class="xwe">'+esc(it.e)+'</div>':'')+'</div>';
  }).join('')||'<div class="empty">Ошибок нет</div>';
}
$('xOnlyWrong').addEventListener('change',e=>{ xOnlyWrong=e.target.checked; xDrawReview(); });
$('xAgain').addEventListener('click',()=>{ if(xDone) xStart(xDone.id); });
$('xBack').addEventListener('click',()=>{ xDone=null; renderExams(); });
function xRestore(){
  let j=null; try{ j=JSON.parse(localStorage.getItem(XKEY)||'null'); }catch(e){}
  if(!j||!xExam(j.id)||Date.now()-j.t0>XTTL){ try{ localStorage.removeItem(XKEY); }catch(e){} return; }
  xrun=j; if(xrun.timer&&xLeft()<=0) xFinish(true);
}

// ---------- раздел «Лица» ----------
// Тренировка — 10 вопросов «должность → кто» и «человек → какая должность»; ложные варианты — из той же группы.
let pq=null, pDetail=false;
function pPool(g){ return PEOPLE.filter(p=>!g||p.g===g); }
function renderPeople(){
  if(pq){ $('pHome').hidden=true; $('pStage').hidden=false; return; }
  $('pHome').hidden=false; $('pStage').hidden=true;
  pDetail=!!S.o.pd; $('pBrief').setAttribute('aria-pressed',String(!pDetail)); $('pFull').setAttribute('aria-pressed',String(pDetail));
  const n=levelCounts(PEOPLE);
  $('pStats').innerHTML=statHtml(n[2]+' из '+PEOPLE.length,'выучено')+statHtml(n[1],'учу')+statHtml(n[0],'новые');
  const groups=[]; PEOPLE.forEach(p=>{ if(groups.indexOf(p.g)<0) groups.push(p.g); });
  $('pList').innerHTML=groups.map(g=>{
    const ps=pPool(g), k=levelCounts(ps)[2];
    return '<div class="pg"><div class="pgh"><h2>'+esc(g)+' · '+k+'/'+ps.length+'</h2><button class="small" data-pg="'+esc(g)+'">Учить</button></div>'+
      ps.map(p=>'<div class="prow'+(pDetail?' pdet':'')+'">'+lvlDot(p.key)+'<div class="pm"><div class="pn" lang="el">'+esc(p.name)+'</div>'+
        '<div class="pr">'+esc(p.ru)+(p.since?' <span class="psince">'+esc(p.since)+'</span>':'')+'</div>'+
        (pDetail?'<div class="pt" lang="el">'+esc(p.role)+'</div>'+(p.z?'<div class="zz"><span class="zz-h">Зацепка</span>'+esc(p.z)+'</div>':''):'')+'</div></div>').join('')+'</div>';
  }).join('');
}
$('pBrief').addEventListener('click',()=>{ S.o.pd=false; save(); renderPeople(); });
$('pFull').addEventListener('click',()=>{ S.o.pd=true; save(); renderPeople(); });
$('pStart').addEventListener('click',()=>pStartQuiz(''));
$('pList').addEventListener('click',e=>{ const b=e.target.closest('[data-pg]'); if(b) pStartQuiz(b.dataset.pg); });
function pStartQuiz(g){
  const items=pickItems(pPool(g),10); if(!items.length) return;
  pq={g,list:items.map(p=>({p,dir:Math.random()<0.6?'role':'name'})),i:0,ok:0,miss:[]};
  $('pHome').hidden=true; $('pStage').hidden=false; pDraw(); keepTop($('pStage'));
}
function pLures(p,dir){
  const same=shuffle(PEOPLE.filter(o=>o!==p&&o.g===p.g)), other=shuffle(PEOPLE.filter(o=>o!==p&&o.g!==p.g));
  const val=o=>dir==='role'?o.name:o.role, seen=new Set([val(p)]), out=[];
  same.concat(other).forEach(o=>{ if(out.length<3&&!seen.has(val(o))){ seen.add(val(o)); out.push(o); } });
  return out;
}
function pDraw(){
  const q=pq.list[pq.i], p=q.p;
  if(!q.opts) q.opts=shuffle([p].concat(pLures(p,q.dir)));
  $('pLeft').textContent=(pq.g||'Все лица')+' · вопрос '+(pq.i+1)+' из '+pq.list.length+' · верно '+pq.ok;
  $('pAsk').textContent=q.dir==='role'?'Кто сейчас на этой должности?':'Какая у него (у неё) должность?';
  $('pCue').textContent=q.dir==='role'?p.role:p.name;
  $('pOpts').innerHTML=q.opts.map((o,k)=>{
    let cls='xo'; if(q.ans!=null){ if(o===p) cls+=' ok'; else if(k===q.ans) cls+=' bad'; }
    return '<button class="'+cls+'" data-o="'+k+'" lang="el"'+(q.ans!=null?' disabled':'')+'>'+esc(q.dir==='role'?o.name:o.role)+(q.ans!=null?'<span class="xro">'+esc(q.dir==='role'?o.ru:o.name)+'</span>':'')+'</button>';
  }).join('');
  const done=q.ans!=null;
  $('pWhy').hidden=!done;
  if(done) $('pWhy').innerHTML='<div class="verdict '+(q.opts[q.ans]===p?'good':'miss')+'">'+(q.opts[q.ans]===p?'Верно.':'Неверно.')+'</div>'+
    '<div class="pn" lang="el">'+esc(p.name)+'</div><div class="pr">'+esc(p.ru)+' · <span lang="el">'+esc(p.role)+'</span></div>'+(p.z?'<div class="zz"><span class="zz-h">Зацепка</span>'+esc(p.z)+'</div>':'');
  $('pNext').hidden=!done; $('pNext').textContent=pq.i===pq.list.length-1?'Итог':'Дальше';
  if(done) $('pNext').focus({preventScroll:true});
}
$('pOpts').addEventListener('click',e=>{
  const b=e.target.closest('[data-o]'); if(!b||!pq) return; const q=pq.list[pq.i]; if(q.ans!=null) return;
  q.ans=+b.dataset.o; const ok=q.opts[q.ans]===q.p; if(ok) pq.ok++; else { pq.miss.push(q.p); if(q.p.card) cardMiss(q.p.card); }
  itemRate(q.p.key,ok); save(); pDraw();
});
$('pNext').addEventListener('click',()=>{
  if(!pq) return;
  if(pq.i<pq.list.length-1){ pq.i++; pDraw(); keepTop($('pStage')); return; }
  const r=pq; pq=null; renderPeople();
  $('pNote').textContent='Тренировка: '+r.ok+' из '+r.list.length+(r.miss.length?'. Ошибки: '+r.miss.map(p=>p.name).join(', ')+'.':', без ошибок.'); $('pNote').hidden=false;
});
$('pStop').addEventListener('click',()=>{ pq=null; renderPeople(); });

// ---------- раздел «Карта» ----------
// Два вида вопросов: «какое место отмечено» (4 названия) и, как на экзамене, «какой номер на карте показывает X» (4 точки).
const MGROUPS=[
  ['Деление острова',[['district','Районы'],['region','Области'],['base','Британские базы'],['military','Военные объекты']]],
  ['Города и сёла',[['city','Города'],['town','Посёлки'],['village','Деревни']]],
  ['Природа',[['mountain','Горы и вершины'],['cape','Мысы и полуострова'],['bay','Заливы'],['river','Реки'],['lake','Озёра'],['dam','Плотины'],['beach','Пляжи и побережье'],['forest','Леса, ущелья, водопады']]],
  ['История и вера',[['ancient','Древние города и раскопки'],['castle','Замки и стены'],['church','Церкви'],['monastery','Монастыри'],['mosque','Мечети'],['museum','Музеи'],['landmark','Здания и памятники']]],
  ['Дороги и границы',[['port','Аэропорты и порты'],['crossing','Пункты пересечения']]]
];
let mq=null, mSel='', mOpen={};
function mCats(gi){ return MGROUPS[gi][1].map(c=>c[0]); }
function renderMap(){
  if(mq){ $('mHome').hidden=true; $('mStage').hidden=false; return; }
  $('mHome').hidden=false; $('mStage').hidden=true;
  const n=levelCounts(PLACES), pct=Math.round(n[2]*100/PLACES.length);
  $('mStats').innerHTML=statHtml(pct+'%','выучено, '+n[2]+' из '+PLACES.length)+statHtml(n[1],'учу')+statHtml(n[0],'новые');
  mDrawOverview();
  $('mList').innerHTML=MGROUPS.map((g,gi)=>{
    const ps=PLACES.filter(p=>mCats(gi).indexOf(p.cat)>=0), k=levelCounts(ps)[2];
    return '<div class="pg"><div class="pgh"><h2>'+esc(g[0])+' · '+k+'/'+ps.length+'</h2><button class="small" data-mg="'+gi+'">Учить</button></div>'+
      g[1].map(c=>{ const cs=PLACES.filter(p=>p.cat===c[0]); if(!cs.length) return '';
        return '<div class="mcat"><button class="mch" data-mc="'+c[0]+'" aria-expanded="'+(!!mOpen[c[0]])+'"><span>'+esc(c[1])+'</span><span class="mcn">'+levelCounts(cs)[2]+'/'+cs.length+'</span></button>'+
          (mOpen[c[0]]?'<div class="mplist">'+cs.map(p=>'<button class="mp'+(mSel===p.id?' sel':'')+'" data-mp="'+esc(p.id)+'">'+lvlDot(p.key)+'<span lang="el">'+esc(p.el)+'</span><span class="mpru">'+esc(p.ru)+'</span></button>').join('')+'</div>':'')+'</div>';
      }).join('')+'</div>';
  }).join('');
}
function mDrawOverview(){
  const p=PBYID[mSel];
  $('mMap').innerHTML=mapSvg({dots:true,names:true,sel:mSel,area:p&&p.area||'',label:'Карта Кипра с местами из раздела'});
  $('mInfo').innerHTML=p?'<span lang="el"><b>'+esc(p.el)+'</b></span> · '+esc(p.ru)+(p.cat!=='district'&&p.district?' · '+esc(distName(p.district)):'')+' · '+LVL[itemLevel(p.key)]:'Нажми на точку на карте или на место в списке.';
}
$('mMap').addEventListener('click',e=>{ const d=e.target.closest('[data-p]'); if(!d) return; mSel=d.dataset.p; mDrawOverview(); });
$('mList').addEventListener('click',e=>{
  const g=e.target.closest('[data-mg]'); if(g){ mStartQuiz(+g.dataset.mg); return; }
  const c=e.target.closest('[data-mc]'); if(c){ mOpen[c.dataset.mc]=!mOpen[c.dataset.mc]; renderMap(); return; }
  const p=e.target.closest('[data-mp]'); if(p){ mSel=p.dataset.mp; renderMap(); $('mMap').scrollIntoView({block:'nearest'}); }
});
$('mStart').addEventListener('click',()=>mStartQuiz(-1));
function mStartQuiz(gi){
  const pool=gi<0?PLACES:PLACES.filter(p=>mCats(gi).indexOf(p.cat)>=0);
  const items=pickItems(pool,10); if(!items.length) return;
  mq={gi,list:items.map(p=>({p,dir:p.area||Math.random()<0.55?'which':'where'})),i:0,ok:0,miss:[]};
  $('mHome').hidden=true; $('mStage').hidden=false; mDraw(); keepTop($('mStage'));
}
// Ложные варианты — из той же категории, по возможности из других районов, чтобы не путать соседние точки.
function mLures(p){
  const same=PLACES.filter(o=>o!==p&&o.cat===p.cat&&o.el!==p.el);
  const far=shuffle(same.filter(o=>Math.hypot(o.x-p.x,o.y-p.y)>60)), near=shuffle(same.filter(o=>Math.hypot(o.x-p.x,o.y-p.y)<=60));
  const out=far.concat(near).slice(0,3);
  if(out.length<3){ const sg=MGROUPS.find(g=>g[1].some(c=>c[0]===p.cat)), cats=sg?sg[1].map(c=>c[0]):[];
    shuffle(PLACES.filter(o=>o!==p&&cats.indexOf(o.cat)>=0&&out.indexOf(o)<0&&Math.hypot(o.x-p.x,o.y-p.y)>60)).forEach(o=>{ if(out.length<3) out.push(o); }); }
  return out;
}
function mDraw(){
  const q=mq.list[mq.i], p=q.p, done=q.ans!=null;
  if(!q.opts) q.opts=shuffle([p].concat(mLures(p)));
  $('mLeft').textContent=(mq.gi<0?'Все места':MGROUPS[mq.gi][0])+' · вопрос '+(mq.i+1)+' из '+mq.list.length+' · верно '+mq.ok;
  const area=!!p.area;
  if(q.dir==='which'){
    $('mAsk').textContent=area?'Ποια περιοχή είναι επισημασμένη;':'Ποιο μέρος δείχνει το σημείο στον χάρτη;';
    $('mAskRu').textContent=area?'Какая область выделена?':'Какое место отмечено точкой?';
    $('mQMap').innerHTML=mapSvg({area:p.area||'',pin:area?null:p,label:'Карта с отмеченным местом'});
    $('mOpts').innerHTML=q.opts.map((o,k)=>{ let cls='xo'; if(done){ if(o===p) cls+=' ok'; else if(k===q.ans) cls+=' bad'; }
      return '<button class="'+cls+'" data-o="'+k+'" lang="el"'+(done?' disabled':'')+'>'+esc(o.el)+(done?'<span class="xro">'+esc(o.ru)+'</span>':'')+'</button>'; }).join('');
  } else {
    $('mAsk').textContent='Ποιος αριθμός στον χάρτη δείχνει: '+p.el+';';
    $('mAskRu').textContent='Какой номер на карте показывает: '+p.ru+'?';
    $('mQMap').innerHTML=mapSvg({marks:q.opts.map((o,k)=>({x:o.x,y:o.y,t:String(k+1),ok:done&&o===p,bad:done&&k===q.ans&&o!==p})),label:'Карта с пронумерованными точками'});
    $('mOpts').innerHTML=q.opts.map((o,k)=>{ let cls='xo'; if(done){ if(o===p) cls+=' ok'; else if(k===q.ans) cls+=' bad'; }
      return '<button class="'+cls+'" data-o="'+k+'"'+(done?' disabled':'')+'>το '+(k+1)+(done?'<span class="xro" lang="el">'+esc(o.el)+' — '+esc(o.ru)+'</span>':'')+'</button>'; }).join('');
  }
  $('mWhy').hidden=!done;
  if(done) $('mWhy').innerHTML='<div class="verdict '+(q.opts[q.ans]===p?'good':'miss')+'">'+(q.opts[q.ans]===p?'Верно.':'Неверно.')+'</div>'+
    '<div><b lang="el">'+esc(p.el)+'</b> — '+esc(p.ru)+(p.cat!=='district'&&p.district?', '+esc(distName(p.district)):'')+'</div>';
  $('mNext').hidden=!done; $('mNext').textContent=mq.i===mq.list.length-1?'Итог':'Дальше';
  if(done) $('mNext').focus({preventScroll:true});
}
$('mOpts').addEventListener('click',e=>{
  const b=e.target.closest('[data-o]'); if(!b||!mq) return; const q=mq.list[mq.i]; if(q.ans!=null) return;
  q.ans=+b.dataset.o; const ok=q.opts[q.ans]===q.p; if(ok) mq.ok++; else mq.miss.push(q.p);
  if(!ok) (q.p.cards||[]).forEach(cardMiss);
  itemRate(q.p.key,ok); save(); mDraw();
});
$('mNext').addEventListener('click',()=>{
  if(!mq) return;
  if(mq.i<mq.list.length-1){ mq.i++; mDraw(); keepTop($('mStage')); return; }
  const r=mq; mq=null; renderMap();
  $('mNote').textContent='Тренировка: '+r.ok+' из '+r.list.length+(r.miss.length?'. Ошибки: '+r.miss.map(p=>p.el).join(', ')+'.':', без ошибок.'); $('mNote').hidden=false;
});
$('mStop').addEventListener('click',()=>{ mq=null; renderMap(); });

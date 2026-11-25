// Другие формулировки вопроса и ответа: «или: …» под ключом (сразу) и под ответом.
// Данные — поля карточки aq (как ещё спрашивают) и aa (как ещё записывают ответ): [[греческий, русское пояснение, метка?], …].
// Запуск: node patch_alt.js файл1 файл2 … — каждый файл правится на месте, каждая замена должна найтись ровно один раз.
const fs = require('fs');
const pairs = [
  // Комментарий к формату данных.
  ['// g — группа однотипных ответов (из неё берутся ложные варианты), w — готовые ложные варианты.',
   '// g — группа однотипных ответов (из неё берутся ложные варианты), w — готовые ложные варианты.\n' +
   '// aq — другие формулировки вопроса, aa — другие формулировки ответа: [греческий текст, русское пояснение, метка-источник].'],
  // Разметка: «Вспомнить».
  ['<div class="cue" id="fCue" lang="el"></div>',
   '<div class="cue" id="fCue" lang="el"></div>\n      <div class="alt" id="fAltQ" hidden></div>'],
  ['<div class="a-ru" id="fR"></div>',
   '<div class="a-ru" id="fR"></div><div class="alt" id="fAltA" hidden></div>'],
  // Разметка: «Верно или нет».
  ['<div class="cue" id="cCue" lang="el"></div>',
   '<div class="cue" id="cCue" lang="el"></div>\n      <div class="alt" id="cAltQ" hidden></div>'],
  ['<div class="a-ru" id="cR"></div>',
   '<div class="a-ru" id="cR"></div><div class="alt" id="cAltA" hidden></div>'],
  // Стили.
  ['.full-ru{',
   '/* Другие формулировки: строки «или: …»; пояснение по-русски у вопроса — после ответа (класс open у блока aq). */\n' +
   '.alt{display:flex;flex-direction:column;gap:3px;font-size:15px;line-height:1.35;overflow-wrap:anywhere}\n' +
   '.alt-l{color:var(--fg)}\n' +
   '.alt-h{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700;margin-right:6px}\n' +
   '.alt-ru{color:var(--muted);font-size:14px}\n' +
   '.alt-src{display:inline-block;font-size:11px;font-weight:600;border-radius:6px;padding:0 6px;margin-left:6px;background:var(--surface2);color:var(--muted);vertical-align:1px}\n' +
   '.alt.aq .alt-ru{display:none} .alt.aq.open .alt-ru{display:inline}\n' +
   '.card .alt{font-size:14px}\n' +
   '.full-ru{'],
  // Функции показа.
  ['function fillFull(p,c){',
   "// Другие формулировки: вопрос (aq) — под ключом сразу, без перевода до ответа; ответ (aa) — под ответом.\n" +
   "function altHtml(list){ return (list||[]).map(x=>'<div class=\"alt-l\"><span class=\"alt-h\">или</span><span lang=\"el\">'+esc(x[0])+'</span>'+(x[1]?'<span class=\"alt-ru\"> — '+esc(x[1])+'</span>':'')+(x[2]?'<span class=\"alt-src\">'+esc(x[2])+'</span>':'')+'</div>').join(''); }\n" +
   "function fillAlt(p,c,open){\n" +
   "  const q=$(p+'AltQ'), a=$(p+'AltA'), hq=!!(c.aq&&c.aq.length), ha=!!(c.aa&&c.aa.length);\n" +
   "  q.innerHTML=altHtml(c.aq); q.hidden=!hq; q.className='alt aq'+(open?' open':'');\n" +
   "  a.innerHTML=altHtml(c.aa); a.hidden=!ha;\n" +
   "}\n" +
   "function altOpen(p){ const q=$(p+'AltQ'); if(!q.hidden) q.className='alt aq open'; }\n" +
   'function fillFull(p,c){'],
  // «Вспомнить»: показ карточки и ответ.
  ["$('fCue').textContent=cueText(c); preFq('f',c,!cur.study);",
   "$('fCue').textContent=cueText(c); preFq('f',c,!cur.study); fillAlt('f',c,cur.study);"],
  ["function reveal(){ if(!cur||cur.study||!$('fAns').hidden) return; preFq('f',null);",
   "function reveal(){ if(!cur||cur.study||!$('fAns').hidden) return; preFq('f',null); altOpen('f');"],
  // «Верно или нет».
  ["$('cCue').textContent=cueText(c); $('cShown').textContent=ccur.shown; preFq('c',c,true);",
   "$('cCue').textContent=cueText(c); $('cShown').textContent=ccur.shown; preFq('c',c,true); fillAlt('c',c,false);"],
  ["preFq('c',null); $('cAns').hidden=false;",
   "preFq('c',null); altOpen('c'); $('cAns').hidden=false;"],
  // «Список»: формулировки видны сразу, с переводом; поиск их тоже находит.
  ["(it.q+' '+it.a+' '+it.r+' '+(it.fq||'')",
   "(it.q+' '+it.a+' '+it.r+' '+altText(it)+' '+(it.fq||'')"],
  ["esc(it.q)+' '+tags(it)+'</div>'+",
   "esc(it.q)+' '+tags(it)+'</div>'+(it.aq&&it.aq.length?'<div class=\"alt aq open\">'+altHtml(it.aq)+'</div>':'')+"],
  ["<div class=\"a-ru\">'+esc(it.r)+'</div>'+zHtml(it)",
   "<div class=\"a-ru\">'+esc(it.r)+'</div>'+(it.aa&&it.aa.length?'<div class=\"alt\">'+altHtml(it.aa)+'</div>':'')+zHtml(it)"],
  ['function renderList(){',
   "function altText(it){ return (it.aq||[]).concat(it.aa||[]).map(x=>x.join(' ')).join(' '); }\nfunction renderList(){"],
  // «Как учить».
  ['Для одной карточки есть кнопка «Полный вопрос по-гречески» под ключом',
   'Строки «или» под ключом и под ответом — другие формулировки того же вопроса и ответа: вторые названия, полные формы сокращений, формулировки с экзаменов. Для одной карточки есть кнопка «Полный вопрос по-гречески» под ключом'],
];
for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('function fillAlt(')) { console.log('уже есть: ' + f); continue; }
  for (const [a, b] of pairs) {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error(f + ': найдено ' + n + ' × ' + a.slice(0, 70));
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, s);
  console.log('ок: ' + f);
}

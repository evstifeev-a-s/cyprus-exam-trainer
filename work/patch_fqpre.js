// Кнопка «Полный вопрос по-гречески» до ответа: в «Вспомнить» и в «Верно или нет».
// Запуск: node patch_fqpre.js файл1 файл2 … — каждый файл правится на месте, каждая замена должна найтись ровно один раз.
const fs = require('fs');
const pairs = [
  ['id="fCue" lang="el"></div>',
   'id="fCue" lang="el"></div>\n      <button class="lnk" id="fFqBtn" hidden aria-expanded="false">Полный вопрос по-гречески</button><div class="fqpre" id="fFqPre" lang="el" hidden></div>'],
  ['id="cShown" lang="el"></div>',
   'id="cShown" lang="el"></div>\n      <button class="lnk" id="cFqBtn" hidden aria-expanded="false">Полный вопрос по-гречески</button><div class="fqpre" id="cFqPre" lang="el" hidden></div>'],
  ['.full-ru{',
   '/* Полный вопрос до ответа: открывается кнопкой под ключом, только греческий текст. */\n.fqpre{font-weight:600;font-size:17px;line-height:1.35;padding:10px 12px;background:var(--surface2);border-radius:10px;overflow-wrap:anywhere}\n.full-ru{'],
  ["$('fCue').textContent=cueText(c);",
   "$('fCue').textContent=cueText(c); preFq('f',c,!cur.study);"],
  ["function reveal(){ if(!cur||cur.study||!$('fAns').hidden) return; $('fAns').hidden=false;",
   "function reveal(){ if(!cur||cur.study||!$('fAns').hidden) return; preFq('f',null); $('fAns').hidden=false;"],
  ["$('cCue').textContent=cueText(c); $('cShown').textContent=ccur.shown;",
   "$('cCue').textContent=cueText(c); $('cShown').textContent=ccur.shown; preFq('c',c,true);"],
  ["$('cAns').hidden=false; $('cActAnswer').hidden=true;",
   "preFq('c',null); $('cAns').hidden=false; $('cActAnswer').hidden=true;"],
  ['function fillFull(p,c){',
   "// Полный вопрос по-гречески до ответа (p: 'f' — «Вспомнить», 'c' — «Верно или нет»): кнопка под ключом,\n" +
   "// открывает вопрос только у этой карточки. Перевод вопроса — после ответа, в «Вопрос полностью».\n" +
   "// Нет кнопки, если вопрос и так целиком (галочка «вопрос целиком»), если карточка показана с ответом или полного вопроса нет.\n" +
   "function preFq(p,c,on){\n" +
   "  const can=!!(c&&on&&c.fq&&!examCue(c)), b=$(p+'FqBtn'), x=$(p+'FqPre');\n" +
   "  b.hidden=!can; x.hidden=true; x.textContent=can?c.fq:'';\n" +
   "  b.dataset.l=c&&c.word?'Пример по-гречески':'Полный вопрос по-гречески'; b.dataset.h=c&&c.word?'Скрыть пример':'Скрыть полный вопрос';\n" +
   "  b.textContent=b.dataset.l; b.setAttribute('aria-expanded','false');\n" +
   "}\n" +
   "// Нажатие на кнопку и на сам текст не открывает ответ (нажатие на карточку в «Вспомнить» его открывает).\n" +
   "['f','c'].forEach(p=>{\n" +
   "  $(p+'FqBtn').addEventListener('click',e=>{ e.stopPropagation(); const b=$(p+'FqBtn'), x=$(p+'FqPre'); x.hidden=!x.hidden; b.textContent=x.hidden?b.dataset.l:b.dataset.h; b.setAttribute('aria-expanded',String(!x.hidden)); });\n" +
   "  $(p+'FqPre').addEventListener('click',e=>e.stopPropagation());\n" +
   "});\n" +
   'function fillFull(p,c){'],
  ['Включай её, когда карточки уже знакомы, — в последние дни.</li>',
   'Включай её, когда карточки уже знакомы, — в последние дни. Для одной карточки есть кнопка «Полный вопрос по-гречески» под ключом: она показывает весь вопрос до ответа, а перевод вопроса — после ответа.</li>'],
];
for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes("function preFq(")) { console.log('уже есть: ' + f); continue; }
  for (const [a, b] of pairs) {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error(f + ': найдено ' + n + ' × ' + a.slice(0, 60));
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, s);
  console.log('ок: ' + f);
}

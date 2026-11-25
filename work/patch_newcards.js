// Новые карточки по темам ноября 2026 (verify/cards.json): дописываются в конец подходящих разделов DATA.
// Номер карточки в verify/cards.json → раздел и пометки (p:1 — главная, v:true — сверить, n:1 — добавлено в ноябре).
// Запуск: node patch_newcards.js файл1 файл2 … — повторный запуск ничего не меняет.
const fs = require('fs');
const NEW = JSON.parse(fs.readFileSync(__dirname + '/verify/cards.json', 'utf8'));
const SEC = {
  'Места: деревни, регионы, раздел острова': [0, 1, 2, 3],
  'Актуальные новости 2026': [4, 5, 6, 7],
  'Культура, традиции, религия': [8, 9, 10, 11, 12],
  'ЕС, экономика, налоги': [13, 14, 15, 16, 17],
  'География': [18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 37, 38, 39, 40, 41],
  'Праздники и календарь': [28, 29, 30, 31],
  'Быт, службы, цифры': [32, 33, 34, 35, 36, 43],
};
const MAIN = new Set([0, 4, 8, 13, 15, 16, 17, 18, 23, 25, 28, 29, 30, 32, 33, 34, 35, 37, 38, 40]);
const VAR = new Set([4, 7]);
// 42 («οικόπεδο 12») не нужна: это уже строка «или» у карточки «Афродиты».
const lit = c => '{' + ['q', 'a', 'r', 'z', 'fq', 'fr'].filter(k => c[k]).map(k => k + ':' + JSON.stringify(c[k])).join(', ') +
  (c.w && c.w.length ? ', w:' + JSON.stringify(c.w) : '') + (VAR.has(c.i) ? ', v:true' : '') + (MAIN.has(c.i) ? ', p:1' : '') + ', n:1}';
for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('{q:' + JSON.stringify(NEW[0].q) + ',')) { console.log('уже есть: ' + f); continue; }
  let n = 0;
  for (const [title, ids] of Object.entries(SEC)) {
    const h = '{title:' + JSON.stringify(title) + ',';
    const a = s.indexOf(h); if (a < 0 || s.indexOf(h, a + 1) >= 0) throw new Error(f + ': раздел ' + title);
    const end = s.indexOf('\n]}', a); if (end < 0) throw new Error(f + ': конец раздела ' + title);
    const add = ids.map(i => lit(Object.assign({ i }, NEW[i]))).join(',\n');
    s = s.slice(0, end) + ',\n' + add + s.slice(end); n += ids.length;
  }
  fs.writeFileSync(f, s);
  console.log('ок: ' + f + ', карточек +' + n);
}

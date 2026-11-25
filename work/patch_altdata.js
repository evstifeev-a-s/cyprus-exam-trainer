// Вписывает другие формулировки (alt/alt.json) в карточки: поля aq и aa в строке карточки внутри DATA.
// Карточка находится по порядку (номер i) и сверяется по q. Запуск: node patch_altdata.js файл1 файл2 …
const fs = require('fs');
const alt = JSON.parse(fs.readFileSync(__dirname + '/alt/alt.json', 'utf8'));
for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, 'utf8');
  if (/^\{q:.*, aq:\[/m.test(s) || /^\{q:.*, aa:\[/m.test(s)) { console.log('уже есть: ' + f); continue; }
  const a = s.indexOf('const DATA = ['), b = s.indexOf('\n];', a);
  const lines = s.slice(a, b).split('\n');
  const items = []; lines.forEach((l, k) => { if (l.startsWith('{q:')) items.push(k); });
  if (items.length !== 490) throw new Error(f + ': карточек ' + items.length);
  let n = 0;
  for (const [i, x] of Object.entries(alt)) {
    const k = items[+i], l = lines[k];
    if (!l.startsWith('{q:' + JSON.stringify(x.q) + ',')) throw new Error(f + ': карточка ' + i + ' не совпала: ' + l.slice(0, 80));
    const end = l.endsWith('},') ? l.length - 2 : l.endsWith('}') ? l.length - 1 : -1;
    if (end < 0) throw new Error(f + ': конец строки ' + i);
    const add = (x.aq.length ? ', aq:' + JSON.stringify(x.aq) : '') + (x.aa.length ? ', aa:' + JSON.stringify(x.aa) : '');
    lines[k] = l.slice(0, end) + add + l.slice(end); n++;
  }
  s = s.slice(0, a) + lines.join('\n') + s.slice(b);
  fs.writeFileSync(f, s);
  console.log('ок: ' + f + ', карточек ' + n);
}

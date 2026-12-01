// DISY nomination result (members' vote of 28.11.2026): update the answer of the "who seeks the DISY nomination" card
// and add a card "DISY candidate for 2028" right after it. Card ids follow q, so q stays unchanged and progress is kept.
// Data: work/verify/cards.json (index 4 — updated card, index 44 — new card). Usage: node patch_disy.js page1 page2 …
const fs = require('fs');
const C = JSON.parse(fs.readFileSync(__dirname + '/verify/cards.json', 'utf8'));
const upd = C[4], add = C[44];
if (upd.q !== 'διεκδικεί το χρίσμα του ΔΗΣΥ (Προεδρικές)' || add.q !== 'ο υποψήφιος του ΔΗΣΥ για τις Προεδρικές 2028') throw new Error('verify/cards.json: unexpected order');
const OLD_A = 'Αβέρωφ Νεοφύτου (και Γιώργος Παμπορίδης)';
const OLD_R = 'кто добивается выдвижения от ДИСИ в президенты 2028 → Аверофф Неофиту (второй претендент — Йоргос Пампоридис)';
const lit = c => '{' + ['q', 'a', 'r', 'z', 'fq', 'fr'].filter(k => c[k]).map(k => k + ':' + JSON.stringify(c[k])).join(', ') +
  ', w:' + JSON.stringify(c.w) + ', v:true, p:1, n:1}';
for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, 'utf8');
  if (s.includes('{q:' + JSON.stringify(add.q) + ',')) { console.log('already applied: ' + f); continue; }
  const start = '{q:' + JSON.stringify(upd.q) + ',';
  const i = s.indexOf(start); if (i < 0 || s.indexOf(start, i + 1) >= 0) throw new Error(f + ': card not found once');
  const end = s.indexOf('\n', i), line = s.slice(i, end);
  const pa = 'a:' + JSON.stringify(OLD_A) + ', r:' + JSON.stringify(OLD_R);
  if (line.split(pa).length !== 2) throw new Error(f + ': old answer not found');
  const nl = line.replace(pa, () => 'a:' + JSON.stringify(upd.a) + ', r:' + JSON.stringify(upd.r));
  const sep = nl.endsWith(',') ? '' : ',';
  s = s.slice(0, i) + nl + sep + '\n' + lit(add) + (sep ? '' : ',') + s.slice(end);
  fs.writeFileSync(f, s);
  console.log('ok: ' + f);
}

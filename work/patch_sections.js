// Встраивает разделы «Экзамены», «Лица», «Карта» (код — sections/*, данные — exams/, people/, map/) в готовые страницы.
// Блоки между метками «sections:start/end» при повторном запуске заменяются; разовые правки (вкладки, VIEWS, show) делаются один раз.
// Запуск: node patch_sections.js файл1 файл2 …
const fs = require('fs'), D = process.env.SECT_DIR || __dirname, rd = p => fs.readFileSync(D + '/' + p, 'utf8'), js = p => JSON.parse(rd(p));
const cards = js('alt/cards.json');
const cardQ = i => { if (!cards[i]) throw new Error('нет карточки ' + i); return cards[i].q; };

// ---- данные ----
const mapg = js('map/cyprus-map.json');
const places = js('map/places.json');
const PLACES = places.map(p => {
  const o = { id: p.id, el: p.el, ru: p.ru, cat: p.cat, district: p.district || '', x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
  if (p.cat === 'district') o.area = p.district || p.id;
  if (p.cat === 'base') o.area = { 'Βάση Ακρωτηρίου': 'akrotiri', 'Βάση Δεκέλειας': 'dhekelia' }[p.el] || '';
  if (o.area === '') delete o.area;
  const cs = (p.cards || []).map(cardQ); if (cs.length) o.cards = cs;
  return o;
});
const byEl = {}; PLACES.forEach(p => { byEl[p.el] = p; });
// Поля вокруг острова: метки у мысов (Арнаутис, Андреас) не должны обрезаться краем.
const vb = mapg.viewBox.split(/\s+/).map(Number), PAD = 40;
const MAPG = { viewBox: [vb[0] - PAD, vb[1] - PAD, vb[2] + 2 * PAD, vb[3] + 2 * PAD].join(' '), outline: mapg.outline, line: mapg.line || '', occ: mapg.occupied || '', bz: mapg.bufferZone || '',
  districts: mapg.districts.map(d => ({ id: d.id, el: d.el, ru: d.ru, d: d.d, labelX: d.labelX, labelY: d.labelY })),
  bases: (mapg.bases || []).map(b => ({ id: b.id, d: b.d })) };
const exams = js('exams/exams-ru.json');
// Вопросы экзаменов, которые покрывают новые карточки ноября 2026 (номера в verify/cards.json): ошибка возвращает и их.
const newCards = js('verify/cards.json');
const NEWLINK = { '2026-11-1': { 1: [40], 4: [0], 13: [4], 19: [8], 22: [34], 23: [13] },
  '2026-11-2': { 0: [18], 1: [38], 2: [37], 3: [23], 21: [28], 23: [32] },
  '2026-07-1': { 18: [43, 35] }, '2026-03': { 24: [32, 33] }, '2025-07': { 6: [38], 23: [35] } };
const EXAMS = exams.map(e => ({ id: e.id, title: e.title, items: e.items.map((it, k) => {
  if (!(it.a >= 0 && it.a < 4) || it.o.length !== 4) throw new Error(e.id + ' вопрос ' + (k + 1) + ': нет ключа ответа');
  const o = { q: it.q, o: it.o, a: it.a, r: it.r || '', ro: it.ro || null, e: it.e || '' };
  const cs = (it.cards || []).map(cardQ).concat(((NEWLINK[e.id] || {})[k] || []).map(i => newCards[i].q)); if (cs.length) o.cards = cs;
  if (it.map) o.map = { pts: it.map.pts.map(n => { const p = byEl[n]; if (!p) throw new Error('нет места на карте: ' + n); return { x: p.x, y: p.y }; }) };
  return o;
}) }));
EXAMS.forEach(e => { if (e.items.length !== 25) throw new Error(e.id + ': вопросов ' + e.items.length); });
const PEOPLE = js('people/people.json').map(p => { const o = Object.assign({}, p); if (p.card != null) o.card = cardQ(p.card); else delete o.card; return o; });
const data = '// Данные разделов собраны из work/exams, work/people, work/map скриптом patch_sections.js.\n' +
  'const EXAMS=' + JSON.stringify(EXAMS) + ';\nconst PEOPLE=' + JSON.stringify(PEOPLE) + ';\nconst MAPG=' + JSON.stringify(MAPG) + ';\nconst PLACES=' + JSON.stringify(PLACES) + ';\n';

const blocks = {
  css: ['/* sections:start */', '/* sections:end */', rd('sections/sections.css')],
  html: ['<!-- sections:start -->', '<!-- sections:end -->', rd('sections/sections.html')],
  js: ['// sections:start', '// sections:end', data + rd('sections/sections.js')],
};
// CSS встаёт после последнего правила страницы (в странице claude.ai «</style>» встречается дважды).
const CSS_AFTER = '@media (prefers-reduced-motion:no-preference){ button:active{transform:scale(.98)} }\n';
const anchors = { css: CSS_AFTER, html: '<section id="v-how"', js: '// ---------- сохранение в аккаунте ----------' };
const once = [
  ['    <button id="tab-train" data-view="train" aria-pressed="true">Вспомнить</button>\n    <button id="tab-check" data-view="check" aria-pressed="false">Верно или нет</button>\n    <button id="tab-list" data-view="list" aria-pressed="false">Список</button>\n    <button id="tab-links" data-view="links" aria-pressed="false">Связки</button>\n    <button id="tab-words" data-view="words" aria-pressed="false">Слова</button>\n    <button id="tab-how" data-view="how" aria-pressed="false">Как учить</button>',
   '    <button id="tab-train" data-view="train" aria-pressed="true">Вспомнить</button>\n    <button id="tab-check" data-view="check" aria-pressed="false">Верно или нет</button>\n    <button id="tab-exams" data-view="exams" aria-pressed="false">Экзамены</button>\n    <button id="tab-people" data-view="people" aria-pressed="false">Лица</button>\n    <button id="tab-map" data-view="map" aria-pressed="false">Карта</button>\n    <button id="tab-list" data-view="list" aria-pressed="false">Список</button>\n    <button id="tab-links" data-view="links" aria-pressed="false">Связки</button>\n    <button id="tab-words" data-view="words" aria-pressed="false">Слова</button>\n    <button id="tab-how" data-view="how" aria-pressed="false">Как учить</button>'],
  ["const VIEWS=['train','check','list','links','words','how'];", "const VIEWS=['train','check','exams','people','map','list','links','words','how'];"],
  ["  if(view==='words') renderWords();\n", "  if(view==='words') renderWords();\n  if(view==='exams') renderExams();\n  if(view==='people') renderPeople();\n  if(view==='map') renderMap();\n"],
  ['restoreSess();\nstartSync();', 'restoreSess();\nxRestore();\nstartSync();'],
  ['<p class="src">Карточки сверены 17 ноября 2026',
   '<h3>Экзамены, лица, карта</h3>\n<p>«Экзамены» — шесть последних настоящих экзаменов (ноябрь 2026, оба варианта; июль 2026, оба; март 2026; июль 2025) в том виде, как их собрал Hallouminati: вопрос и варианты дословно, перевод и пояснения — свои, ключ ответов перепроверен по карточкам и официальным источникам. «Лица» — кто на главных постах в ноябре 2026, с зацепками. «Карта» — места, которые встречаются в вопросах о географии, с тренировкой «какое место отмечено» и «какой номер на карте».</p>\n<p class="src">' + (mapg.attribution || 'Карта: открытые данные') + '. Районы — geoBoundaries (CC BY 4.0), буферная зона и базы — OpenStreetMap (ODbL). Координаты мест — Wikipedia/Wikidata и OpenStreetMap. Оккупированная часть на карте заштрихована.</p>\n<p class="src">Карточки сверены 17 ноября 2026'],
];
for (const f of process.argv.slice(2)) {
  let s = fs.readFileSync(f, 'utf8');
  for (const [a, b] of once) {
    if (s.includes(b)) continue;
    const n = s.split(a).length - 1; if (n !== 1) throw new Error(f + ': найдено ' + n + ' × ' + a.slice(0, 60));
    s = s.replace(a, () => b);
  }
  for (const k of Object.keys(blocks)) {
    const [st, en, body] = blocks[k], block = st + '\n' + body + '\n' + en + '\n';
    const i = s.indexOf(st), j = s.indexOf(en);
    if (i >= 0 && j > i) s = s.slice(0, i) + block + s.slice(j + en.length + 1);
    else { const n = s.split(anchors[k]).length - 1; if (n !== 1) throw new Error(f + ': якорь ' + k + ' найден ' + n + ' раз'); s = s.replace(anchors[k], () => k === 'css' ? anchors[k] + block : block + anchors[k]); }
  }
  fs.writeFileSync(f, s);
  console.log('ок: ' + f + ' · экзаменов ' + EXAMS.length + ', лиц ' + PEOPLE.length + ', мест ' + PLACES.length + ', размер ' + Math.round(s.length / 1024) + ' КБ');
}

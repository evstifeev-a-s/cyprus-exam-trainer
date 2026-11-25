// Проверка строк «или» (другие формулировки) на готовой странице: скрипт берётся из HTML, страница — заглушка.
// Запуск: node test_alt.js файл.html
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const store = {}, nowRef = { t: new Date(2026, 10, 21, 14, 0).getTime() };
const els = {}, mk = id => ({ id, hidden: false, textContent: '', innerHTML: '', value: '', checked: false, disabled: false, dataset: {}, className: '', open: false, _h: {}, _a: {},
  addEventListener(t, f) { this._h[t] = f; }, setAttribute(k, v) { this._a[k] = v; }, getAttribute(k) { return this._a[k]; }, focus() {}, scrollIntoView() {}, getBoundingClientRect() { return { top: 0 }; },
  querySelector() { return mk('q'); }, querySelectorAll() { return []; }, closest() { return null; }, classList: { toggle() {}, contains() { return false; } } });
const doc = { getElementById: id => els[id] || (els[id] = mk(id)), querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' };
const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const R = Date; function FD(...a) { return a.length ? new R(...a) : new R(nowRef.t); } FD.now = () => nowRef.t; FD.UTC = R.UTC;
const api = new Function('document', 'window', 'localStorage', 'Date', src +
  ';return {CARDS,S,st,get cur(){return cur},get ccur(){return ccur},setQ(v){Q=v},setCQ(v){CQ=v;cscore={ok:0,n:0,total:v.length,miss:new Set()}},nextCard,nextCheck,setSess(v){sess=v}};')(doc, { scrollTo() {}, addEventListener() {} }, ls, FD);
const $ = id => els[id], out = [], ok = (name, v) => out.push((v ? 'ок   ' : 'СБОЙ ') + name);
const byQ = q => api.CARDS.find(c => c.q === q);
const withAq = api.CARDS.filter(c => c.aq && c.aq.length), withAa = api.CARDS.filter(c => c.aa && c.aa.length);
out.push('карточек с aq: ' + withAq.length + ', с aa: ' + withAa.length);
// Олимп: aq ноябрьская формулировка, aa Χιονίστρα.
const c1 = byQ('η ψηλότερη βουνοκορυφή');
api.setSess({ title: '', done: 0, total: 2, miss: new Set() });
api.setQ([{ c: c1, study: false, fresh: false, need: 1, clean: true }, { c: byQ('η τουρκική επιχείρηση (όνομα)'), study: false, fresh: false, need: 1, clean: true }]);
api.nextCard();
ok('под ключом видны строки «или»', !$('fAltQ').hidden && $('fAltQ').innerHTML.includes('Η υψηλότερη κορυφή της οροσειράς του Τροόδους'));
ok('перевод под ключом скрыт до ответа (класс без open)', $('fAltQ').className === 'alt aq');
ok('метка «ноябрь 2026» есть', $('fAltQ').innerHTML.includes('ноябрь 2026'));
ok('ответ не подсказан под ключом', !$('fAltQ').innerHTML.includes('Όλυμπος'));
ok('другие формулировки ответа в ответе', !$('fAltA').hidden && $('fAltA').innerHTML.includes('Χιονίστρα'));
ok('ответ скрыт до нажатия', $('fAns').hidden);
$('revealBtn')._h.click();
ok('после ответа перевод под ключом открыт', $('fAltQ').className === 'alt aq open');
$('actRate')._h.click({ target: { closest: () => ({ dataset: { rate: '2' } }) } });
ok('у карточки без формулировок блоки скрыты', $('fAltQ').hidden && $('fAltA').hidden);
// Показ новой карточки (с ответом сразу): перевод открыт.
api.setQ([{ c: c1, study: true, fresh: true, need: 2, clean: true }]); api.nextCard();
ok('новая карточка: перевод под ключом открыт сразу', $('fAltQ').className === 'alt aq open');
// «Верно или нет».
const c2 = byQ('η τουρκική εισβολή');
api.setCQ([c2]); api.nextCheck();
ok('«Верно или нет»: строки под ключом видны', !$('cAltQ').hidden && $('cAltQ').innerHTML.includes('Η εισβολή της Τουρκίας'));
ok('«Верно или нет»: утверждение — основной ответ или ложный вариант', [c2.a].concat(c2.w || []).includes($('cShown').textContent));
$('cActAnswer')._h.click({ target: { closest: () => ({ dataset: { say: '1' } }) } });
ok('«Верно или нет»: после ответа перевод открыт', $('cAltQ').className === 'alt aq open');
// «Список»: поиск по другой формулировке.
$('search').value = 'Χιονίστρα'; $('list').innerHTML = '';
const show = new Function('x', 'return x')(null);
// renderList вызывается из обработчика поиска.
$('search')._h.input();
ok('«Список»: поиск находит по другой формулировке', $('list').innerHTML.includes('η ψηλότερη βουνοκορυφή') && $('list').innerHTML.includes('alt-l'));
// Ни одна строка под ключом не содержит ответ своей карточки целиком.
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const leak = withAq.filter(c => c.aq.some(e => norm(e[0]).includes(norm(c.a.replace(/\(.*?\)/g, '').trim()))));
ok('ответ не стоит целиком ни в одной строке под ключом' + (leak.length ? ': ' + leak.map(c => c.q).join('; ') : ''), !leak.length);
console.log(out.join('\n'));

// Проверка кнопки полного вопроса на готовой странице: скрипт берётся из HTML, страница — заглушка.
// Запуск: node test_fqpre.js файл.html
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const store = {}, nowRef = { t: new Date(2026, 10, 20, 22, 30).getTime() };
const els = {}, mk = id => ({ id, hidden: false, textContent: '', innerHTML: '', value: '', checked: false, disabled: false, dataset: {}, className: '', open: false, _h: {}, _a: {},
  addEventListener(t, f) { this._h[t] = f; }, setAttribute(k, v) { this._a[k] = v; }, getAttribute(k) { return this._a[k]; }, focus() {}, scrollIntoView() {}, getBoundingClientRect() { return { top: 0 }; },
  querySelector() { return mk('q'); }, querySelectorAll() { return []; }, closest() { return null; }, classList: { toggle() {}, contains() { return false; } } });
const doc = { getElementById: id => els[id] || (els[id] = mk(id)), querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' };
const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const R = Date; function FD(...a) { return a.length ? new R(...a) : new R(nowRef.t); } FD.now = () => nowRef.t; FD.UTC = R.UTC;
const api = new Function('document', 'window', 'localStorage', 'Date', src + ';return {CARDS,S,st,get cur(){return cur},get ccur(){return ccur},startPick,save};')(doc, { scrollTo() {}, addEventListener() {} }, ls, FD);
const $ = id => els[id], ev = { stopPropagation() {} }, out = [];
// «Вспомнить»: подход по главным, первые показы — с ответом (кнопки нет), дальше проверки (кнопка есть).
api.startPick('main');
out.push('показ с ответом: кнопка скрыта ' + $('fFqBtn').hidden);
let n = 0; while (api.cur && api.cur.study && n < 100) { $('studyNext')._h.click(); n++; }
const c = api.cur.c;
out.push('проверка «' + c.q + '»: кнопка видна ' + !$('fFqBtn').hidden + ', текст «' + $('fFqBtn').textContent + '», вопрос скрыт ' + $('fFqPre').hidden);
$('fFqBtn')._h.click(ev);
out.push('после нажатия: вопрос виден ' + !$('fFqPre').hidden + ', совпадает с полным ' + ($('fFqPre').textContent === c.fq) + ', ответ всё ещё скрыт ' + $('fAns').hidden + ', кнопка «' + $('fFqBtn').textContent + '»');
$('revealBtn')._h.click();
out.push('после ответа: кнопка скрыта ' + $('fFqBtn').hidden + ', блок скрыт ' + $('fFqPre').hidden + ', ответ виден ' + !$('fAns').hidden);
$('actRate')._h.click({ target: { closest: () => ({ dataset: { rate: '2' } }) } });
out.push('следующая карточка: блок свёрнут ' + $('fFqPre').hidden);
// Галочка «вопрос целиком»: кнопки нет.
api.S.o.fq = true; while (api.cur && api.cur.study) $('studyNext')._h.click();
$('trainStop')._h.click(); api.startPick('main'); while (api.cur && api.cur.study) $('studyNext')._h.click();
out.push('с галочкой «вопрос целиком»: кнопка скрыта ' + $('fFqBtn').hidden);
api.S.o.fq = false; $('trainStop')._h.click();
// «Верно или нет».
$('checkStart')._h.click();
const cc = api.ccur.c;
out.push('«Верно или нет»: кнопка видна ' + !$('cFqBtn').hidden + (cc.fq ? '' : ' (у карточки нет полного вопроса)'));
$('cFqBtn')._h.click(ev);
out.push('после нажатия: вопрос виден ' + !$('cFqPre').hidden + ', ответ скрыт ' + $('cAns').hidden);
$('cActAnswer')._h.click({ target: { closest: () => ({ dataset: { say: '1' } }) } });
out.push('после ответа: кнопка скрыта ' + $('cFqBtn').hidden + ', блок скрыт ' + $('cFqPre').hidden);
console.log(out.join('\n'));

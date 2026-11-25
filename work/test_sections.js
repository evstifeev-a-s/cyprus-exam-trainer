// Проверка разделов «Экзамены», «Лица», «Карта» без браузера: скрипт берётся из HTML, страница — заглушка.
// Запуск: node test_sections.js файл.html
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
const store = {}, nowRef = { t: new Date(2026, 10, 22, 10, 0).getTime() };
const els = {}, mk = id => ({ id, hidden: false, textContent: '', innerHTML: '', value: '', checked: false, disabled: false, dataset: {}, className: '', open: false, _h: {}, _a: {},
  addEventListener(t, f) { this._h[t] = f; }, setAttribute(k, v) { this._a[k] = v; }, getAttribute(k) { return this._a[k]; }, focus() {}, scrollIntoView() {}, getBoundingClientRect() { return { top: 0 }; },
  querySelector() { return mk('q'); }, querySelectorAll() { return []; }, closest() { return null; }, classList: { toggle() {}, contains() { return false; }, add() {}, remove() {} } });
const doc = { getElementById: id => els[id] || (els[id] = mk(id)), querySelectorAll: () => [], addEventListener() {}, visibilityState: 'visible' };
const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const R = Date; function FD(...a) { return a.length ? new R(...a) : new R(nowRef.t); } FD.now = () => nowRef.t; FD.UTC = R.UTC;
const noop = () => 0;
const api = new Function('document', 'window', 'localStorage', 'Date', 'setInterval', 'clearInterval', src +
  ';return {CARDS,S,st,EXAMS,PEOPLE,PLACES,show,xStart,get xrun(){return xrun},get pq(){return pq},get mq(){return mq},BYQ,itemLevel};')(doc, { scrollTo() {}, addEventListener() {} }, ls, FD, noop, noop);
const $ = id => els[id], out = [], ok = (name, v) => out.push((v ? 'ок   ' : 'СБОЙ ') + name);
const tgt = (attr, val) => ({ target: { closest: sel => (sel.indexOf(attr) >= 0 ? { dataset: { [attr.replace('data-', '')]: String(val) }, disabled: false } : null) } });
// Ссылки на карточки: каждая находит свою карточку.
const refs = []; api.EXAMS.forEach(e => e.items.forEach(it => (it.cards || []).forEach(q => refs.push(q))));
api.PEOPLE.forEach(p => { if (p.card) refs.push(p.card); }); api.PLACES.forEach(p => (p.cards || []).forEach(q => refs.push(q)));
const lost = refs.filter(q => !api.BYQ[q]);
ok('ссылок на карточки ' + refs.length + ', без карточки ' + lost.length + (lost.length ? ': ' + lost.slice(0, 3).join('; ') : ''), !lost.length);
ok('ключ ответа у всех 150 вопросов', api.EXAMS.every(e => e.items.length === 25 && e.items.every(it => it.a >= 0 && it.a < 4 && it.r && it.e)));
// Экзамены
api.show('exams');
ok('список из 6 экзаменов', ($('xList').innerHTML.match(/data-x=/g) || []).length === 6);
const ex = api.EXAMS[0];
api.xStart(ex.id);
ok('экзамен начат, вопрос 1 на экране', $('xQ').textContent === ex.items[0].q && !$('xStage').hidden);
ok('ответ до выбора не подсвечен', !$('xOpts').innerHTML.includes(' ok"'));
$('xTrBtn')._h.click(); ok('перевод вопроса по кнопке', !$('xTr').hidden && $('xTr').textContent === ex.items[0].r);
const wrongK = [0, 5, 9];
for (let k = 0; k < 25; k++) {
  const it = ex.items[k], pickA = wrongK.includes(k) ? (it.a + 1) % 4 : it.a;
  $('xOpts')._h.click(tgt('data-o', pickA));
  if (k === 2) ok('вопрос с картой рисует 4 точки', !$('xMap').hidden && ($('xMap').innerHTML.match(/class="mark/g) || []).length === 4);
  $('xNext')._h.click();
}
ok('после сдачи — итог 22 из 25', $('xScore').innerHTML.includes('22 из 25') && !$('xDone').hidden);
ok('результат записан', api.S.c['x:' + ex.id] && api.S.c['x:' + ex.id].best === 22);
const missQ = (ex.items[0].cards || [])[0];
ok('карточка к ошибке вернулась в «Вспомнить»', !missQ || (api.st(api.BYQ[missQ]).due <= nowRef.t && api.st(api.BYQ[missQ]).b === 1));
ok('разбор показывает только 3 ошибки', ($('xReview').innerHTML.match(/class="xrv/g) || []).length === 3);
$('xBack')._h.click(); ok('в списке виден результат', $('xList').innerHTML.includes('лучший 22 из 25'));
// Незаконченный экзамен переживает перезагрузку (состояние в localStorage), выход без сдачи — двумя нажатиями.
api.xStart(api.EXAMS[1].id); $('xOpts')._h.click(tgt('data-o', 1));
ok('начатый экзамен сохранён', JSON.parse(store['cyprus-exam-run.v1']).ans[0] === 1);
$('xStop')._h.click(); ok('первое «Выйти» только предупреждает', !!api.xrun && !$('xNote').hidden);
$('xStop')._h.click(); ok('второе «Выйти» закрывает', !api.xrun && !('cyprus-exam-run.v1' in store));
// Лица
api.show('people');
ok('лица: группы и «Учить»', ($('pList').innerHTML.match(/data-pg=/g) || []).length >= 6);
$('pStart')._h.click();
let right = 0;
for (let i = 0; i < 10; i++) {
  const q = api.pq.list[i]; const k = q.opts.indexOf(q.p);
  const ok_ = q.opts.length === 4 && new Set(q.opts.map(o => q.dir === 'role' ? o.name : o.role)).size === 4;
  if (!ok_) out.push('СБОЙ варианты не уникальны: ' + q.p.name);
  $('pOpts')._h.click(tgt('data-o', i === 3 ? (k + 1) % 4 : k)); if (i !== 3) right++;
  $('pNext')._h.click();
}
ok('лица: итог 9 из 10', $('pNote').textContent.startsWith('Тренировка: 9 из 10'));
ok('лица: выученность растёт', api.PEOPLE.filter(p => api.itemLevel(p.key) > 0).length === 10);
// Карта
api.show('map');
ok('карта: обзор нарисован', $('mMap').innerHTML.includes('<svg') && $('mMap').innerHTML.includes('class="dot'));
$('mList')._h.click({ target: { closest: s => s === '[data-mc]' ? { dataset: { mc: api.PLACES[0].cat } } : null } });
ok('карта: категория раскрывается', $('mList').innerHTML.includes('data-mp='));
$('mStart')._h.click();
const mn = api.mq.list.length;
for (let i = 0; i < mn; i++) {
  const q = api.mq.list[i];
  if (i === 0) ok('карта: вопрос с картой и 4 вариантами', $('mQMap').innerHTML.includes('<svg') && q.opts.length === 4);
  $('mOpts')._h.click(tgt('data-o', q.opts.indexOf(q.p)));
  $('mNext')._h.click();
}
ok('карта: итог без ошибок', $('mNote').textContent.includes('без ошибок'));
console.log(out.join('\n'));

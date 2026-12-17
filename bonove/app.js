{
const $ = id => document.getElementById(id), uid = () => crypto.randomUUID();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eur = c => (c / 100).toLocaleString('bg-BG', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
const day = d => realDate(d) ? d.split('-').reverse().join('.') : 'без дата';
const now = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const inClaude = !!(window.claude && window.claude.use);

/* ---------- storage: IndexedDB in this browser only ---------- */
const mem = { kids: new Map(), items: new Map(), files: new Map(), meta: new Map() };
let idb = null, storageOk = true;
const openDb = () => new Promise((ok, no) => {
  const r = indexedDB.open('bonove', 1);
  r.onupgradeneeded = () => Object.keys(mem).forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
// ops: [store, 'put'|'delete'|'clear', value]; all of them happen or none
function write(ops) {
  if (demo) return Promise.resolve();
  if (!idb) { ops.forEach(([s, op, v]) => op === 'put' ? mem[s].set(v.id, v) : op === 'delete' ? mem[s].delete(v) : mem[s].clear()); return Promise.resolve(); }
  return new Promise((ok, no) => {
    const t = idb.transaction([...new Set(ops.map(o => o[0]))], 'readwrite');
    t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error);
    ops.forEach(([s, op, v]) => op === 'clear' ? t.objectStore(s).clear() : t.objectStore(s)[op](v));
  });
}
const read = (store, key) => !idb ? Promise.resolve(key ? mem[store].get(key) : [...mem[store].values()]) : new Promise((ok, no) => {
  const o = idb.transaction(store).objectStore(store), r = key ? o.get(key) : o.getAll();
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});

/* ---------- state ---------- */
let demo = false, kids = [], items = [], meta = { id: 'app' }, filter = 'all', busy = false;
let year = Math.max(RULES.firstYear, new Date().getFullYear());
const DEMO_DAY = '2027-03-20', today = () => demo ? DEMO_DAY : now(), incomeAll = () => { const i = (meta.income || {})[year]; return !i ? null : i.me ? i : { me: i, who: 'me' }; }, // version 2 kept one parent only
  incomeNow = () => { const i = incomeAll(); return i ? (i.who === 'other' && i.other) || i.me : null; };
const MONTHS = ['януари', 'февруари', 'март', 'април', 'май', 'юни', 'юли', 'август', 'септември', 'октомври', 'ноември', 'декември'];

const DEMO = {
  kids: [{ id: 'm', name: 'Мария', born: 2016 }, { id: 'k', name: 'Калоян', born: 2019 }],
  items: [
    ['m', 'sport', 8000, '2027-01-05', 'Плувен клуб (пример)', 'Месечна такса плуване', 1, 1, 1, '', 'swim'],
    ['m', 'sport', 8000, '2027-02-05', 'Плувен клуб (пример)', 'Месечна такса плуване', 1, 1, 1, '', 'swim'],
    ['m', 'education', 62000, '2027-02-11', 'Езикова школа (пример)', 'Курс по английски', 1, 1, 1],
    ['k', 'health', 14500, '2027-02-04', 'Логопедичен кабинет (пример)', 'Пет занимания', 1, 1, 1],
    ['k', 'culture', 18000, '2027-01-28', 'Читалище (пример)', 'Школа по пиано', 1, 0, 1],
    ['m', 'health', 9000, '2027-01-19', 'Дентален кабинет (пример)', 'Преглед и пломба', 0, 0, 1],
    ['k', 'sport', 26000, '2027-03-15', 'Ски школа (пример)', 'Лагер с нощувки и храна', 1, 1, 1, 'lump']
  ].map(([kid, cat, cents, paid, seller, what, d, n, p, mixed = '', series = ''], i) => ({ id: 'd' + i, kid, cat, cents, paid, seller, what, docKept: !!d, childNamed: !!n, payerNamed: !!n, payKept: !!p, docPaper: !!d, payPaper: !!p, mixed, series, monthly: !!series }))
};

/* ---------- drawing ---------- */
const LABEL = { all: 'Всички', ready: 'Готови', missing: 'Липсва нещо', no: 'Не се признават' }, ONE = { ready: 'Готов', missing: 'Липсва нещо', no: 'Не се признава' };
function render() {
  const s = summarize(items, kids, year, today(), incomeNow());
  const last = Math.max(RULES.firstYear, new Date().getFullYear(), ...items.map(x => +String(x.paid).slice(0, 4) || 0).filter(y => y < 2100));
  $('year').innerHTML = Array.from({ length: last - RULES.firstYear + 1 }, (_, i) => `<option>${RULES.firstYear + i}</option>`).join('');
  $('year').value = year;
  $('saved').innerHTML = (s.room === null && s.tax ? '<small>до</small>' : '') + eur(s.tax);
  $('income').textContent = s.room === null ? 'Кой родител да го ползва?' : incomeAll()?.other ? (incomeAll().who === 'other' ? 'Ползва го другият родител. Промени' : 'Ползвате го вие. Промени') : 'Промени дохода'; $('income').hidden = !s.children;
  $('savedNote').textContent = !s.children ? 'Добавете дете, за да започне сметката.' : s.room === 0 ? 'При този доход няма данък, от който да се приспадне. Сравнете с другия родител.'
    : (s.waiting ? `по-малко данък дотук. Още ${eur(s.waiting)} чакат документ.` : 'по-малко данък с готовите документи.') + (s.room !== null && s.ready + s.missing > s.room && s.room < s.cap ? ` При този доход най-много ${eur(Math.round(s.room * s.rate / 100))}.` : '');
  $('pTitle').textContent = `Облекчение за ${year} г.`;
  $('pLines').innerHTML = Object.entries(CATS).map(([k, n]) => `<div><dt>${n}</dt><dd>${eur(s.cats[k] || 0)}</dd></div>`).join('') + `<div class="tot"><dt>Готови разходи</dt><dd>${eur(s.ready)}</dd></div>`;
  $('bar').firstElementChild.style.width = (s.cap ? s.used / s.cap * 100 : 0) + '%';
  $('pCap').textContent = s.cap ? (s.ready >= s.cap ? `Стигнахте тавана от ${eur(s.cap)}.` : `До тавана от ${eur(s.cap)} остават ${eur(s.cap - s.ready)}.`) : 'Таванът зависи от броя на децата.';

  const due = missingMonths(items, year, today());
  $('due').hidden = !due.length;
  $('dueList').innerHTML = due.slice(0, 12).map(({ last: x, month }) => `<li><span><b>${MONTHS[+month.slice(5) - 1]}</b>: ${esc(x.what || x.seller)}, ${esc(kids.find(k => k.id === x.kid)?.name || 'без дете')}</span><span class="row"><button data-repeat="${esc(x.id)}" data-month="${month}">Добави</button><button class="plain" data-skip="${esc(x.id)}" data-month="${month}">Нямаше такса</button></span></li>`).join('');

  const mine = items.map(x => ({ x, r: evaluate(x, kids, today()) })).filter(o => o.r.year === year || !o.r.year || (o.r.year < RULES.firstYear && year === RULES.firstYear));
  const count = k => k === 'all' ? mine.length : mine.filter(o => o.r.state === k).length;
  $('chips').innerHTML = Object.entries(LABEL).map(([k, n]) => `<button id="chip-${k}" data-f="${k}" aria-pressed="${filter === k}">${n} ${count(k)}</button>`).join('');
  const q = $('q').value.trim().toLowerCase(), kidName = id => kids.find(k => k.id === id)?.name || 'Без дете';
  const shown = mine.filter(o => filter === 'all' || o.r.state === filter).filter(o => !q || [o.x.seller, o.x.what, o.x.number, kidName(o.x.kid), CATS[o.x.cat]].join(' ').toLowerCase().includes(q)).sort((a, b) => String(b.x.paid).localeCompare(String(a.x.paid)));
  $('items').innerHTML = shown.map(({ x, r }) => `<li><div class="sum">${eur(x.cents || 0)}<span>${day(x.paid)}</span></div><div><h3>${esc(x.what || x.seller || 'Без описание')}</h3><span class="small">${esc([kidName(x.kid), CATS[x.cat], x.what && x.seller].filter(Boolean).join(', '))}</span>${
    r.state === 'ready' ? '<p class="ok">Готов за декларацията</p>' : r.state === 'no' ? `<ul class="no">${r.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : `<ul>${r.fix.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul>`
  }</div><div class="act"><button data-edit="${esc(x.id)}" aria-label="Отвори ${esc(x.what || x.seller)}">Отвори</button><button class="plain" data-repeat="${esc(x.id)}" aria-label="Повтори ${esc(x.what || x.seller)}">Повтори</button>${r.state === 'missing' && r.fix.some(f => ['name', 'payer', 'doc'].includes(f.code)) ? `<button class="plain" data-ask="${esc(x.id)}">Копирай молба до доставчика</button>` : ''}</div></li>`).join('');
  $('empty').hidden = shown.length > 0; $('items').hidden = !shown.length;
  $('empty').innerHTML = mine.length ? '<p>Няма разходи по този филтър.</p>' : '<h3>Още няма разходи за тази година</h3><ol><li>Добавете децата си по-долу.</li><li>Натиснете „Добави разход“ и снимайте документа.</li><li>Проверете разчетеното и запазете.</li></ol>';

  $('kids').innerHTML = kids.map(k => `<li><span><b>${esc(k.name)}</b>, ${k.born} г.</span><button class="plain" data-kid="${esc(k.id)}" aria-label="Премахни ${esc(k.name)}">Премахни</button></li>`).join('') || '<li class="small">Няма добавени деца.</li>';
  $('lastBackup').textContent = demo ? '' : meta.backup ? `Последно копие: ${day(meta.backup)}.` : items.length ? 'Още нямате резервно копие.' : '';
  drawPlan();
  note();
}
function note() {
  const since = meta.since || 0;
  const [text, btn, act] = demo ? ['Това са примерни данни, за да видите как работи. Нищо не се записва.', 'Започни със своите', startOwn]
    : !storageOk ? ['Браузърът не позволява записване. Данните ще изчезнат, щом затворите страницата.', 'Свали копие', backup]
    : since >= 5 ? [`Имате ${since} промени без резервно копие.`, 'Свали копие', backup]
    : now() < `${RULES.firstYear}-01-01` ? ['Облекчението важи за плащания от 1 януари 2027 г. Дотогава може да разгледате и да добавите децата.', 'Виж пример', startDemo] : [];
  $('note').hidden = !text; $('noteText').textContent = text || ''; $('noteBtn').textContent = btn || ''; $('noteBtn').onclick = act || null;
}
let toastT; function toast(text, undo) {
  const t = $('toast'), b = t.lastElementChild; t.firstElementChild.textContent = text; b.hidden = !undo; t.hidden = false;
  b.onclick = () => { t.hidden = true; undo(); }; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, undo ? 9000 : 5000);
}
const failed = e => { console.error(e); toast(e?.name === 'QuotaExceededError' ? 'Няма място в браузъра. Свалете копие и освободете памет.' : 'Записването не успя. Опитайте отново.'); };
async function save(ops, changed = 1) { const m = { ...meta, started: true, since: (meta.since || 0) + changed }; await write([...ops, ['meta', 'put', m]]); if (!demo) meta = m; }

/* ---------- demo and first start ---------- */
function startDemo() { demo = true; meta = { id: 'app' }; year = RULES.firstYear; filter = 'all'; kids = structuredClone(DEMO.kids); items = structuredClone(DEMO.items); render(); scrollTo(0, 0); }
async function load() { kids = await read('kids'); items = await read('items'); meta = (await read('meta', 'app')) || { id: 'app' }; }
async function startOwn() {
  demo = false; filter = 'all';
  try { await load(); await save([], 0); } catch (e) { failed(e); }
  render(); if (!kids.length) { $('kidName').scrollIntoView({ block: 'center' }); $('kidName').focus({ preventScroll: true }); }
}

/* ---------- children ---------- */
const Y = new Date().getFullYear();
$('kidBorn').innerHTML = Array.from({ length: 21 }, (_, i) => `<option>${Y + 1 - i}</option>`).join(''); $('kidBorn').value = Y - 8;
$('kidForm').onsubmit = async e => {
  e.preventDefault(); const name = $('kidName').value.trim(); if (!name) return $('kidName').focus();
  if (demo) await startOwn();
  const k = { id: uid(), name, born: +$('kidBorn').value };
  try { await save([['kids', 'put', k]]); kids.push(k); $('kidName').value = ''; render(); } catch (x) { failed(x); }
};
$('kids').onclick = async e => {
  const id = e.target.dataset.kid, k = kids.find(k => k.id === id); if (!k) return;
  try { await save([['kids', 'delete', id]]); kids = kids.filter(x => x !== k); render();
    toast(`${k.name} е премахнато от списъка.`, async () => { await save([['kids', 'put', k]]).catch(failed); kids.push(k); render(); }); } catch (x) { failed(x); }
};

/* ---------- expense form ---------- */
const TEXT = ['seller', 'what', 'number', 'eik', 'paid', 'issued', 'cat', 'kid', 'mixed'], BOOL = ['monthly', 'childNamed', 'payerNamed', 'refunded', 'related', 'outside', 'docPaper', 'payPaper'];
let editing = null, att = {}, urls = [], job = 0, extra = {}, soft = new Set(); // soft: filled by the app, so a QR code may correct it
const readForm = () => Object.fromEntries([...TEXT.map(k => [k, $(k).value.trim()]), ...BOOL.map(k => [k, $(k).checked]), ['amount', $('amount').value], ['extra', extra]]);
const fillForm = v => { TEXT.forEach(k => $(k).value = v[k] || ''); BOOL.forEach(k => $(k).checked = !!v[k]); $('amount').value = v.amount ?? (v.cents ? (v.cents / 100).toFixed(2).replace('.', ',') : ''); };
const drop = s => { if (att[s]?.fiscal && att[s].fiscal === extra.fiscal) extra.fiscal = ''; delete att[s]; };
function drawSlots() {
  urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
  for (const s of ['doc', 'pay']) {
    const f = att[s], box = $(s + 'View'); box.textContent = ''; $(s + 'Btn').textContent = f ? 'Смени' : 'Снимай или избери'; if (!f) continue;
    if (f.type.startsWith('image/')) { const i = new Image(); i.alt = 'Снимка: ' + f.name; i.src = URL.createObjectURL(new Blob([f.buf], { type: f.type })); urls.push(i.src); box.append(i); }
    else { const p = document.createElement('p'); p.className = 'name'; p.textContent = f.name; box.append(p); }
    const r = document.createElement('div'); r.className = 'row'; r.style.marginBottom = '8px';
    for (const [t, fn] of [['Виж', () => show(f)], ['Махни', () => { drop(s); drawSlots(); }]]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = fn; r.append(b); }
    box.append(r);
  }
}
async function openForm(x, draft) {
  editing = x || null; att = {}; soft = new Set();
  extra = draft?.extra || { series: x?.series || '', skips: x?.skips || [], fiscal: x?.fiscal || '' }; job++; $('err').textContent = $('read').textContent = '';
  $('fTitle').textContent = x ? 'Редакция на разход' : 'Нов разход'; $('del').hidden = !x;
  $('kid').innerHTML = (kids.length === 1 ? '' : '<option value="">Изберете</option>') + kids.map(k => `<option value="${esc(k.id)}">${esc(k.name)}</option>`).join('');
  $('cat').innerHTML = '<option value="">Изберете</option>' + Object.entries(CATS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  fillForm(draft || x || {}); if (!x && !draft && kids.length === 1) $('kid').value = kids[0].id;
  if (x) for (const s of ['doc', 'pay']) if (x[s + 'File']) { const f = await read('files', x[s + 'File']).catch(() => null); if (f) att[s] = f; }
  drawSlots(); if (!$('dlg').open) $('dlg').showModal(); $('form').parentElement.scrollTop = 0;
}
const close = () => { job++; $('dlg').close(); editing = null; att = {}; drawSlots(); };
$('add').onclick = async () => { if (demo) await startOwn(); if (!kids.length) { $('kidName').scrollIntoView({ block: 'center' }); $('kidName').focus({ preventScroll: true }); return toast('Първо добавете дете.'); } openForm(); };
$('cancel').onclick = close; $('dlg').addEventListener('cancel', e => { e.preventDefault(); close(); });

async function shrink(file) {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2000 / Math.max(b.width, b.height));
  const c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); return { blob, canvas: c };
}
for (const s of ['doc', 'pay']) {
  $(s + 'Btn').onclick = () => $(s + 'File').click();
  $(s + 'File').onchange = async e => {
    const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const me = job, name = file.name || 'документ';
    if (file.type === 'application/pdf') {
      if (file.size > 15e6) return $('read').textContent = 'Файлът е над 15 MB. Изберете по-малък.';
      const buf = await file.arrayBuffer(); if (me !== job) return;
      drop(s); att[s] = { id: uid(), type: file.type, name, buf }; drawSlots(); $('read').textContent = 'PDF файлът е добавен. Попълнете полетата на ръка.'; return;
    }
    let im; try { im = await shrink(file); } catch { return $('read').textContent = 'Този формат не се отваря тук. Изберете JPG, PNG или PDF.'; }
    const buf = await im.blob.arrayBuffer(); if (me !== job) return;
    drop(s); const f = att[s] = { id: uid(), type: 'image/jpeg', name, buf }; drawSlots();
    let qr = null;
    $('read').textContent = 'Търся QR код...';
    try { qr = parseQr(await scanQr(im.canvas)); } catch (x) { console.error(x); }
    if (me !== job || att[s] !== f) return;
    if (qr) { f.fiscal = qr.fiscal; suggest(qr, s, qr); }
    try {
      const text = await recognize(im.canvas, p => { if (me === job) $('read').textContent = p; });
      if (me !== job || att[s] !== f) return;
      const r = parseReceipt(text, kids); if (qr) { r.cents = qr.cents; r.date = qr.date; }
      suggest(r, s, qr);
    } catch (x) { console.error(x); if (me === job && !qr) $('read').textContent = 'Снимката е добавена, но не се разчете. Попълнете полетата на ръка.'; }
  };
}
for (const k of ['amount', 'paid']) $(k).addEventListener('input', () => soft.delete(k));
function suggest(r, slot, qr) {
  const got = [], put = (id, v, n) => {
    if (!v) return;
    const sure = qr && (id === 'amount' || id === 'paid');
    if (!$(id).value || (sure && soft.has(id) && $(id).value !== v)) { $(id).value = v; got.push(n); if (!sure) soft.add(id); }
    if (sure) soft.delete(id);
  };
  put('amount', r.cents && (r.cents / 100).toFixed(2).replace('.', ','), 'сума');
  put('paid', r.date, 'дата'); put('seller', r.seller, 'доставчик'); put('eik', r.eik, 'ЕИК'); put('cat', r.cat, 'вид');
  if (slot === 'doc') { put('number', r.number, 'номер'); if (r.kid) { put('kid', r.kid, 'дете'); if ($('kid').value === r.kid && !$('childNamed').checked) { $('childNamed').checked = true; got.push('име на детето в документа'); } } }
  if (qr) {
    extra.fiscal = qr.fiscal;
    const twin = items.find(i => i.fiscal === qr.fiscal && i.id !== editing?.id), c = toCents($('amount').value);
    $('read').textContent = twin ? `Този бон вече е записан: ${twin.what || twin.seller}, ${eur(twin.cents)}. Не го броете два пъти.`
      : c !== qr.cents ? `QR кодът показва ${eur(qr.cents)}, а въведената сума е друга. Проверете коя е вярна.`
      : `QR кодът е прочетен: ${eur(qr.cents)}, ${day(qr.date)}. Ако бонът включва и друго, оставете само сумата за детето.`;
    return;
  }
  $('read').textContent = r.cents && toCents($('amount').value) !== r.cents ? `На снимката прочетох ${eur(r.cents)}, а въведената сума е друга. Проверете коя е вярна.`
    : got.length ? `Разчетено: ${got.join(', ')}. Сверете с документа.` : 'Не разчетох нови данни. Попълнете полетата на ръка.';
}

/* QR codes: try the photo at a few sizes, small codes need a large one and blurred codes a small one */
async function scanQr(canvas) {
  if (!window.jsQR) await script('ocr/jsQR.js');
  for (const side of [2000, 1200, 700]) {
    const k = Math.min(1, side / Math.max(canvas.width, canvas.height)); if (k === 1 && side !== 2000 && Math.max(canvas.width, canvas.height) < side) continue;
    const c = document.createElement('canvas'); c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(canvas, 0, 0, c.width, c.height);
    const r = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
    if (r) return r.data;
    await new Promise(r => setTimeout(r)); // let the screen breathe
  }
  return null;
}

/* text recognition runs on the device, from files served with the page */
let engine; const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.append(s); });
let onOcr = () => {}, queue = Promise.resolve();
const at = p => new URL(p, document.baseURI).href;
function recognize(canvas, say) {
  const run = async () => {
    onOcr = m => say(m.status === 'recognizing text' ? `Разчитам снимката: ${Math.round(m.progress * 100)}%` : 'Подготвям разчитането. Първият път отнема повече.');
    onOcr({});
    engine ||= (async () => {
      if (!window.Tesseract) await script('ocr/tesseract.min.js'); if (!window.BUL_DATA) await script('ocr/bul.js');
      const raw = atob(window.BUL_DATA), data = Uint8Array.from(raw, c => c.charCodeAt(0));
      return Tesseract.createWorker([{ code: 'bul', data }], 1, { workerPath: at('ocr/worker.min.js'), corePath: at('ocr/tesseract-core-simd-lstm.wasm.js'), cacheMethod: 'none', logger: m => onOcr(m), errorHandler: e => console.error(e) });
    })().catch(e => { engine = null; throw e; });
    const w = await engine; return (await w.recognize(canvas)).data.text;
  };
  // a stalled engine must not leave the person waiting
  const limit = new Promise((_, no) => setTimeout(() => no(new Error('ocr timeout')), 120000));
  return queue = queue.catch(() => {}).then(() => Promise.race([run(), limit]));
}

$('form').onsubmit = async e => {
  e.preventDefault(); if (busy) return;
  const v = readForm(), cents = toCents(v.amount);
  const bad = !cents ? ['amount', 'Въведете сума, например 80,00.'] : !v.kid ? ['kid', 'Изберете дете.'] : !v.cat ? ['cat', 'Изберете вид.'] : !realDate(v.paid) ? ['paid', 'Въведете датата на плащане.'] : null;
  if (bad) { $('err').textContent = bad[1]; $(bad[0]).focus(); return; }
  delete v.amount; delete v.extra;
  const old = editing, x = { ...v, ...extra, id: old?.id || uid(), cents, docFile: att.doc?.id || '', payFile: att.pay?.id || '', docKept: !!att.doc || v.docPaper, payKept: !!att.pay || v.payPaper };
  const dup = items.find(i => i.id !== x.id && ((x.fiscal && i.fiscal === x.fiscal) || (i.cents === cents && i.paid === x.paid && i.kid === x.kid && i.number === x.number && i.seller === x.seller)));
  const ops = [['items', 'put', x]];
  for (const s of ['doc', 'pay']) { if (att[s]) ops.push(['files', 'put', att[s]]); if (old?.[s + 'File'] && old[s + 'File'] !== x[s + 'File']) ops.push(['files', 'delete', old[s + 'File']]); }
  busy = true;
  try { await save(ops); items = items.filter(i => i.id !== x.id).concat(x); year = Math.max(RULES.firstYear, +x.paid.slice(0, 4)); filter = 'all'; close(); render(); toast(dup ? 'Записано. Има друг разход със същия бон или същата сума и дата. Проверете дали не е повторен.' : 'Записано.'); navigator.storage?.persist?.().catch(() => {}); }
  catch (er) { failed(er); } finally { busy = false; }
};
$('del').onclick = async () => {
  const x = editing, files = Object.values(att); if (!x) return;
  try { await save([['items', 'delete', x.id], ...files.map(f => ['files', 'delete', f.id])]); items = items.filter(i => i !== x); close(); render();
    toast('Разходът е изтрит.', async () => { try { await save([['items', 'put', x], ...files.map(f => ['files', 'put', f])]); items.push(x); render(); } catch (e) { failed(e); } }); } catch (e) { failed(e); }
};
// A copy keeps what stays the same each month and leaves out the papers, the date and the confirmation.
async function repeat(id, month) {
  if (demo) return toast('Това е пример. Започнете със своите данни, за да добавяте разходи.');
  const x = items.find(i => i.id === id); if (!x) return;
  const series = x.series || x.id;
  await openForm(null, { kid: x.kid, cat: x.cat, seller: x.seller, what: x.what, eik: x.eik, mixed: x.mixed, refunded: x.refunded, related: x.related, outside: x.outside, monthly: x.monthly, cents: x.cents, extra: { series, skips: [], fiscal: '' } });
  soft.add('amount');
  $('read').textContent = `${month ? `За ${MONTHS[+month.slice(5) - 1]}. ` : ''}Данните са от предишния разход. Добавете новите документи и датата на плащане.`;
}
$('dueList').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.repeat) return repeat(b.dataset.repeat, b.dataset.month);
  if (demo) return toast('Това е пример. Нищо не се записва.');
  const x = items.find(i => i.id === b.dataset.skip), y = { ...x, skips: [...(x.skips || []), b.dataset.month] };
  try { await save([['items', 'put', y]]); items = items.map(i => i === x ? y : i); render();
    toast('Няма да напомням за този месец.', async () => { try { await save([['items', 'put', x]]); items = items.map(i => i === y ? x : i); render(); } catch (er) { failed(er); } }); } catch (er) { failed(er); }
};

/* ---------- income, and which parent should claim ---------- */
for (const p of ['inc', 'oth']) $(p + 'Months').innerHTML = Array.from({ length: 12 }, (_, i) => `<option>${12 - i}</option>`).join('');
let whoPicked = false;
const readParent = (p, who) => ({ mode: $(p + 'Mode').value, cents: toCents($(p + 'Amount').value), months: +$(p + 'Months').value, basic: $('incBasic').value === who });
const fillParent = (p, i) => { $(p + 'Mode').value = i?.mode || 'salary'; $(p + 'Amount').value = i ? (i.cents / 100).toFixed(2).replace('.', ',') : ''; $(p + 'Months').value = i?.months || 12; };
const known = i => i.cents === null ? null : i;
function incPreview() {
  const two = $('incTwo').checked, s = summarize(items, kids, year, today());
  for (const p of ['inc', 'oth']) { const salary = $(p + 'Mode').value === 'salary'; $(p + 'MonthsL').hidden = !salary; $(p + 'AmountL').classList.toggle('wide', !salary); }
  $('othBox').hidden = !two;
  const c = compareParents(known(readParent('inc', 'me')), two ? known(readParent('oth', 'other')) : null, s.children, year);
  $('incBars').hidden = $('whoL').hidden = !c.best;
  if (c.best) {
    if (!whoPicked) $('incWho').value = c.best === 'other' ? 'other' : 'me';
    const top = Math.max(c.me, c.other, 1);
    $('incBars').innerHTML = [['Аз', c.me], ['Другият', c.other]].map(([n, v]) => `<div><span>${n}</span><i style="width:${v / top * 100}%"></i><span>до ${eur(v)}</span></div>`).join('');
    $('incOut').textContent = { me: `По-изгодно е вие да ползвате новото облекчение, с до ${eur(c.me - c.other)} повече.`, other: `По-изгодно е другият родител да ползва новото облекчение, с до ${eur(c.other - c.me)} повече.`, same: 'За новото облекчение няма разлика кой от вас ще го ползва.', none: 'При тези доходи никой от двамата няма данък, от който да се приспадне.' }[c.best];
  } else $('incOut').textContent = c.me === null ? '' : c.me ? `С този доход новото облекчение може да намали данъка ви с до ${eur(c.me)} за ${year} г.` : 'С този доход данъкът ви вече е нула. Сравнете с другия родител, може той да има полза.';
}
$('incForm').oninput = e => { if (e.target.id === 'incWho') whoPicked = true; incPreview(); };
$('income').onclick = () => {
  const i = incomeAll(); fillParent('inc', i?.me); fillParent('oth', i?.other);
  $('incTwo').checked = !!i?.other; $('incBasic').value = !i ? 'me' : i.me.basic ? 'me' : i.other?.basic || i.basicOther ? 'other' : 'none';
  whoPicked = !!i?.other; $('incWho').value = i?.who || 'me';
  $('incClear').hidden = !i; incPreview(); $('incDlg').showModal();
};
async function setIncome(v) {
  const m = { ...meta, income: { ...meta.income, [year]: v } };
  try { if (!demo) await write([['meta', 'put', m]]); meta = m; $('incDlg').close(); render(); } catch (e) { failed(e); }
}
$('incForm').onsubmit = e => {
  e.preventDefault(); const me = readParent('inc', 'me'), other = $('incTwo').checked ? readParent('oth', 'other') : null;
  for (const [v, id] of [[me, 'incAmount'], [other, 'othAmount']]) if (v && v.cents === null) { $('incOut').textContent = 'Въведете сума, например 1500. Ако няма доход, въведете 0.'; return $(id).focus(); }
  setIncome({ me, other, who: other ? $('incWho').value : 'me', basicOther: $('incBasic').value === 'other' });
};

/* ---------- two-minute calculator, the first screen for a new visitor ---------- */
$('qMonths').innerHTML = Array.from({ length: 12 }, (_, i) => `<option>${12 - i}</option>`).join(''); $('qMonths').value = 10;
const Q = ['qKids', 'qBasic', 'qMe', 'qOther', 'qSpend', 'qMonths'], calcYear = Math.max(RULES.firstYear, new Date().getFullYear());
const pay = id => { const v = $(id).value.trim(); return v ? toCents(v) : null; };
function drawCalc() {
  const e = quickEstimate({ children: +$('qKids').value, me: pay('qMe'), other: pay('qOther'), basic: $('qBasic').value, spend: (pay('qSpend') || 0) * +$('qMonths').value }, calcYear);
  const bad = ['qMe', 'qOther', 'qSpend'].find(i => $(i).value.trim() && pay(i) === null);
  for (const i of ['qMe', 'qOther', 'qSpend']) $(i).setAttribute('aria-invalid', i === bad);
  const none = bad || !pay('qSpend');
  $('qSum').innerHTML = none ? '? €' : (e.who ? '' : '<small>до</small>') + eur(e.tax);
  $('qWho').textContent = bad ? 'Едно от числата не се разчита. Въведете го така: 1500 или 80,50.' : none ? 'Въведете колко плащате на месец за децата.' : !e.who ? 'Въведете заплата, за да видите дали ще ползвате цялата сума.'
    : e.limit === 'notax' ? (e.me !== null && e.other !== null ? 'При тези заплати няма данък, от който да се приспадне.' : 'При тази заплата няма данък, от който да се приспадне.')
    : e.who === 'same' ? 'Няма разлика кой от двамата ще го ползва.' : e.me !== null && e.other !== null ? (e.who === 'me' ? `По-изгодно е вие да го ползвате. Другият родител би спестил ${eur(e.other)}.` : `По-изгодно е другият родител да го ползва. Вие бихте спестили ${eur(e.me)}.`)
    : e.who === 'me' ? 'Толкова може да спестите вие.' : 'Толкова може да спести другият родител.';
  $('qWhy').textContent = none ? '' : { notax: e.me !== null && e.other !== null ? 'Основното облекчение за деца вече покрива данъка.' : 'Въведете и заплатата на другия родител, може той да има полза.', tax: 'Сумата е ограничена от данъка, който дължите.', cap: `Стигате тавана от ${eur(e.cap)} разходи за годината.`, spend: `Има място за още ${eur(e.left)} разходи до края на годината.` }[e.limit];
  $('qStart').textContent = meta.started ? 'Към моите бонове' : 'Започни да събираш бонове';
}
function view(calc) { document.body.classList.toggle('calc', calc); if (calc) drawCalc(); else render(); scrollTo(0, 0); }
$('qForm').oninput = drawCalc; $('qForm').onsubmit = e => e.preventDefault();
$('toCalc').onclick = () => { if (demo) { demo = false; load().catch(() => {}).then(() => view(true)); } else view(true); };
$('qDemo').onclick = () => { document.body.classList.remove('calc'); startDemo(); };
$('qStart').onclick = async () => {
  const was = meta.started, me = pay('qMe'), other = pay('qOther'), b = $('qBasic').value, one = (cents, who) => ({ mode: 'salary', cents, months: 12, basic: b === who });
  document.body.classList.remove('calc');
  if (was) return view(false);
  year = calcYear; await startOwn();
  if (me !== null && !incomeAll()) { // carry the answers over so nobody types them twice
    const e = quickEstimate({ children: +$('qKids').value, me, other, basic: b, spend: 1e9 }, calcYear);
    await setIncome({ me: one(me, 'me'), other: other === null ? null : one(other, 'other'), who: other !== null && e.who === 'other' ? 'other' : 'me', basicOther: b === 'other' });
  }
  toast('Добавете децата си, после снимайте първия бон.');
};
$('askCopy').onclick = async () => { try { await navigator.clipboard.writeText($('askText').textContent); toast('Съобщението е копирано. Допълнете двете имена.'); } catch { toast('Маркирайте текста и го копирайте ръчно.'); } };
addEventListener('hashchange', () => { if (location.hash === '#calc') $('toCalc').onclick(); });

/* ---------- steps to the claim ---------- */
function drawPlan() {
  const done = (meta.plan || {})[year] || [], late = items.filter(x => { const r = evaluate(x, kids, today()); return r.year === year && r.state === 'missing'; }).length;
  const i = incomeAll(), who = i?.other ? (i.who === 'other' ? ' Според избора ви това е другият родител.' : ' Според избора ви това сте вие.') : '';
  $('planT').textContent = `Стъпки до облекчението за ${year} г.`;
  $('steps').innerHTML = claimPlan(year).map(p => `<li class="${done.includes(p.id) ? 'done' : ''}"><label><input type="checkbox" id="step-${p.id}" data-step="${p.id}"${done.includes(p.id) ? ' checked' : ''}><span><i>${day(p.date)}</i><b>${p.title}</b>${p.text}${p.id === 'pik' ? who : ''}${p.id === 'docs' && late ? `<em>${late === 1 ? 'На 1 разход му липсва нещо.' : `На ${late} разхода им липсва нещо.`}</em>` : ''}</span></label></li>`).join('');
}
$('steps').onchange = async e => {
  const id = e.target.dataset.step; if (!id) return;
  const old = (meta.plan || {})[year] || [], m = { ...meta, plan: { ...meta.plan, [year]: e.target.checked ? [...old, id] : old.filter(x => x !== id) } };
  try { if (!demo) await write([['meta', 'put', m]]); meta = m; } catch (x) { failed(x); } render(); $('step-' + id).focus();
};
$('ics').onclick = async () => {
  const done = (meta.plan || {})[year] || [], left = claimPlan(year).filter(p => !done.includes(p.id) && p.date >= now());
  if (!left.length) return toast('Няма предстоящи стъпки за тази година.');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  if (await download(`bonove-srokove-${year}.ics`, new Blob([toIcs(left.map(p => ({ ...p, uid: `${p.id}-${year}@bonove`, title: 'Бонове: ' + p.title })), stamp)], { type: 'text/calendar' }))) toast('Отворете сваления файл, за да добавите напомнянията.');
};
$('incCancel').onclick = () => $('incDlg').close(); $('incClear').onclick = () => setIncome(null);

$('items').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.repeat) return repeat(b.dataset.repeat);
  if (b.dataset.edit) return openForm(items.find(i => i.id === b.dataset.edit));
  const x = items.find(i => i.id === b.dataset.ask); if (!x) return; const k = kids.find(k => k.id === x.kid);
  const msg = `Здравейте, моля да ми издадете фактура или друг документ за ${x.what ? `„${x.what}“` : 'услугата'}, платена на ${day(x.paid)}, ${eur(x.cents)}. Нужно ми е за данъчното облекчение за детско развитие (чл. 22ж от ЗДДФЛ), затова в документа трябва да пишат видът на услугата, вашите данни, името на детето${k ? ` (${k.name} ________)` : ''} и името на родителя, който плаща (________). Благодаря!`;
  try { await navigator.clipboard.writeText(msg); toast('Съобщението е копирано. Поставете го в имейл или чат и допълнете имената.'); } catch { toast('Браузърът не позволи копиране.'); }
};
$('chips').onclick = e => { if (e.target.dataset.f) { filter = e.target.dataset.f; render(); $('chip-' + filter).focus(); } };
$('q').oninput = render; $('payerL').hidden = !RULES.needPayerName; $('year').onchange = e => { year = +e.target.value; render(); };

/* ---------- files out and in ---------- */
let viewUrl, viewed;
function show(f) { if (!f.type.startsWith('image/')) return download(f.name, new Blob([f.buf], { type: f.type })); viewed = f; viewUrl && URL.revokeObjectURL(viewUrl); $('viewImg').src = viewUrl = URL.createObjectURL(new Blob([f.buf], { type: f.type })); $('view').showModal(); }
$('viewClose').onclick = () => $('view').close(); $('viewSave').onclick = () => download(viewed.name.replace(/\.\w+$/, '') + '.jpg', new Blob([viewed.buf]));
async function download(filename, data) {
  if (inClaude) {
    const d = await window.claude.use('downloads'); if (!d) { toast('Тук свалянето не е достъпно.'); return false; }
    try { await d.save({ filename, data }); return true; } catch (e) { if (e.code !== 'declined') toast('Файлът не се свали. Опитайте отново.'); return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
$('zip').onclick = async () => {
  if (busy) return; busy = true;
  try {
    const list = items.filter(x => String(x.paid).startsWith(year + '-')).sort((a, b) => a.paid.localeCompare(b.paid)); if (!list.length) return toast('Няма разходи за тази година.');
    const rows = [['№', 'Платено на', 'Дата на документа', 'Номер', 'Доставчик', 'ЕИК', 'Дете', 'Вид', 'За какво', 'Сума, EUR', 'Статус', 'Бележки', 'Файлове', 'Фискална памет и номер на бон']], files = [];
    for (const [i, x] of list.entries()) {
      const n = String(i + 1).padStart(3, '0'), r = evaluate(x, kids, today()), names = [];
      for (const [s, t] of [['doc', 'документ'], ['pay', 'плащане']]) { const f = x[s + 'File'] && await read('files', x[s + 'File']); if (f) { const name = `документи/${n}-${t}.${f.type === 'application/pdf' ? 'pdf' : 'jpg'}`; names.push(name); files.push({ name, data: new Uint8Array(f.buf) }); } else if (x[s + 'Paper']) names.push(t + ' на хартия'); }
      rows.push([i + 1, day(x.paid), x.issued ? day(x.issued) : day(x.paid), x.number, x.seller, x.eik, kids.find(k => k.id === x.kid)?.name, CATS[x.cat], x.what, (x.cents / 100).toFixed(2).replace('.', ','), ONE[r.state], [...r.why, ...r.fix.map(f => f.text)].join(' '), names.join(', '), x.fiscal]);
    }
    const s = summarize(items, kids, year, today(), incomeNow()), e2 = c => (c / 100).toFixed(2).replace('.', ',');
    rows.push([], ['', '', '', '', 'Готови разходи', '', '', '', '', e2(s.ready)], ['', '', '', '', s.room === null ? 'Признати до тавана' : 'Признати до тавана и дохода', '', '', '', '', e2(s.used)], ['', '', '', '', s.room === null ? 'Намаление на данъка, най-много' : 'Намаление на данъка, приблизително', '', '', '', '', e2(s.tax)]);
    files.unshift({ name: 'опис.csv', data: new TextEncoder().encode(toCsv(rows)) });
    await download(`${demo ? 'primer' : 'bonove'}-${year}.zip`, new Blob(zip(files), { type: 'application/zip' }));
  } catch (e) { console.error(e); toast('Архивът не се създаде. Опитайте отново.'); } finally { busy = false; }
};
const b64 = buf => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.onerror = no; r.readAsDataURL(new Blob([buf])); });
async function backup() {
  if (demo) return toast('Примерните данни не се записват в копие.');
  try {
    const parts = [`{"app":"bonove","v":1,"kids":${JSON.stringify(kids)},"items":${JSON.stringify(items)},"files":[`];
    let first = true; for (const f of await read('files')) { parts.push((first ? '' : ',') + JSON.stringify({ id: f.id, type: f.type, name: f.name, b64: await b64(f.buf) })); first = false; }
    parts.push(']}');
    if (await download(`bonove-kopie-${now()}.json`, new Blob(parts, { type: 'application/json' }))) { const m = { ...meta, since: 0, backup: now() }; await write([['meta', 'put', m]]); meta = m; render(); }
  } catch (e) { console.error(e); toast('Копието не се създаде. Опитайте отново.'); }
}
$('backup').onclick = backup; $('restore').onclick = () => $('restoreFile').click();
$('restoreFile').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  let d; try { d = JSON.parse(await file.text()); if (d.app !== 'bonove' || d.v !== 1 || ![d.kids, d.items, d.files].every(Array.isArray)) throw 0; } catch { return toast('Това не е копие от приложението.'); }
  try {
    const str = (v, n = 120) => String(v ?? '').slice(0, n);
    const K = d.kids.map(k => ({ id: str(k.id), name: str(k.name, 40), born: +k.born || 2016 }));
    const I = d.items.map(x => ({ id: str(x.id), ...Object.fromEntries([...TEXT, 'docFile', 'payFile', 'series', 'fiscal'].map(k => [k, str(x[k])])), ...Object.fromEntries([...BOOL, 'docKept', 'payKept'].map(k => [k, x[k] === true])), cents: Number.isInteger(x.cents) ? x.cents : 0, skips: Array.isArray(x.skips) ? x.skips.filter(m => /^20\d\d-\d\d$/.test(m)) : [] }));
    const F = d.files.map(f => ({ id: str(f.id), type: f.type === 'application/pdf' ? f.type : 'image/jpeg', name: str(f.name), buf: Uint8Array.from(atob(f.b64), c => c.charCodeAt(0)).buffer }));
    if (demo) { demo = false; await load(); }
    // adds to what is here; the same record is replaced, never doubled
    await save([...K.map(k => ['kids', 'put', k]), ...I.map(x => ['items', 'put', x]), ...F.map(f => ['files', 'put', f])], 0);
    await load(); render(); toast(`Възстановени са ${I.length} разхода.`);
  } catch (x) { failed(x); }
};
let sure; $('wipe').onclick = async () => {
  if (demo) return toast('Примерните данни не се записват.');
  if (!sure) { $('wipe').textContent = 'Натиснете пак, за да изтриете всичко'; sure = setTimeout(() => { sure = 0; $('wipe').textContent = 'Изтрий всичко'; }, 5000); return; }
  clearTimeout(sure); sure = 0; $('wipe').textContent = 'Изтрий всичко';
  try { await write(Object.keys(mem).map(s => [s, 'clear'])); kids = []; items = []; meta = { id: 'app' }; render(); toast('Всички данни са изтрити от този браузър.'); } catch (e) { failed(e); }
};

/* ---------- start ---------- */
async function start(hot) {
  try { idb = await openDb(); await load(); } catch (e) { console.warn(e); idb = null; storageOk = false; }
  if (hot?.q) Q.forEach((id, i) => $(id).value = hot.q[i]);
  const back = hot?.q && !hot.calc; // the page was updated while open
  if (back && !meta.started) { document.body.classList.remove('calc'); startDemo(); } else view(back ? false : hot?.q ? true : !meta.started || location.hash === '#calc');
  if (hot?.draft && !demo) openForm(items.find(i => i.id === hot.id), hot.draft);
}
drawCalc();
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ q: Q.map(i => $(i).value), calc: document.body.classList.contains('calc'), ...($('dlg').open ? { draft: readForm(), id: editing?.id } : {}) }));
hot?.ready ? hot.ready(start) : start(hot?.data);
if (!inClaude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

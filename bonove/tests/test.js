// node --test tests/test.js
const test = require('node:test'), eq = require('node:assert').deepStrictEqual;
const { evaluate, summarize, childCounts, roomFor, missingMonths, compareParents, quickEstimate, claimPlan } = require('../rules.js');
const { toCents, validEik, parseReceipt, parseQr } = require('../parse.js');
const { csvCell, zip, toIcs } = require('../pack.js');
const kids = [{ id: 'a', name: 'Мария', born: 2016 }, { id: 'b', name: 'Калоян', born: 2019 }];
const ok = { kid: 'a', cents: 10000, cat: 'sport', paid: '2027-02-01', seller: 'Клуб', docKept: true, childNamed: true, payerNamed: true, payKept: true };
const st = (o, k = kids) => evaluate({ ...ok, ...o }, k, '2027-12-31').state;

test('complete expense is ready', () => eq(st({}), 'ready'));
test('missing papers can be fixed', () => { for (const k of ['docKept', 'childNamed', 'payerNamed', 'payKept']) eq(st({ [k]: false }), 'missing'); });
test('excluded expenses', () => { for (const o of [{ refunded: true }, { related: true }, { outside: true }, { mixed: 'lump' }, { paid: '2026-12-30' }, { issued: '2026-12-30' }]) eq(st(o), 'no'); });
test('itemised mixed service is fine', () => eq(st({ mixed: 'split' }), 'ready'));
test('future or impossible date', () => { eq(st({ paid: '2028-01-05' }), 'missing'); eq(st({ paid: '2027-02-30' }), 'missing'); });
test('age limits', () => { eq(childCounts({ born: 2009 }, 2027), true); eq(childCounts({ born: 2008 }, 2027), false); eq(childCounts({ born: 2028 }, 2027), false); });
test('caps by number of children', () => {
  const big = [{ ...ok, cents: 900000 }], k = n => Array.from({ length: n }, (_, i) => ({ id: i ? 'x' + i : 'a', name: 'x', born: 2016 }));
  eq([1, 2, 3, 4].map(n => summarize(big, k(n), 2027).tax), [20000, 40000, 60000, 60000]);
});
test('published example: 1 920 euro gives 192 euro', () => eq(summarize([{ ...ok, cents: 96000 }, { ...ok, kid: 'b', cents: 96000 }], kids, 2027).tax, 19200));
test('waiting money', () => { const s = summarize([ok, { ...ok, payKept: false }], kids, 2027); eq([s.tax, s.waiting], [1000, 1000]); });
test('amounts', () => eq(['12,50', '1 234,50', '1.234,50', '80', '7.5', 'abc', '-5', '12,505'].map(toCents), [1250, 123450, 123450, 8000, 750, null, null, null]));
test('company number', () => { eq(validEik('131468980'), true); eq(validEik('131468981'), false); });
test('fiscal receipt', () => {
  const r = parseReceipt('"СПОРТЕН КЛУБ ПРИМЕР" ЕООД\nЕИК 131468980\nТренировка 80,00\nОБЩА СУМА EUR 80,00\nВ БРОЙ EUR 100,00\nРЕСТО 20,00\n05.02.2027 17:45', kids);
  eq([r.cents, r.date, r.eik, r.cat], [8000, '2027-02-05', '131468980', 'sport']);
});
test('invoice with the child named', () => {
  const r = parseReceipt('ФАКТУРА № 0000000123\nДата: 3.3.2027\nДоставчик: Езикова школа ООД\nКурс по английски, Мария Иванова\nВсичко: 150,00 евро', kids);
  eq([r.cents, r.date, r.number, r.kid, r.cat, r.seller], [15000, '2027-03-03', '0000000123', 'a', 'education', 'Езикова школа ООД']);
});
test('euro wins over leva', () => eq(parseReceipt('ОБЩА СУМА ЛВ 156,47\nОБЩА СУМА EUR 80,00').cents, 8000));
test('csv formulas are neutralised', () => { eq(csvCell('=1+1'), "'=1+1"); eq(csvCell('a;b'), '"a;b"'); });
test('zip opens', () => {
  const fs = require('fs'), p = require('os').tmpdir() + '/bonove-test.zip';
  fs.writeFileSync(p, Buffer.concat(zip([{ name: 'опис.csv', data: Buffer.from('здравей') }, { name: 'b/1.txt', data: Buffer.from('x') }]).map(u => Buffer.from(u))));
  const out = require('child_process').execFileSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(),z.namelist(),z.read("опис.csv").decode())', p], { env: { PYTHONIOENCODING: 'utf8', PATH: process.env.PATH } }).toString().trim();
  eq(out, "None ['опис.csv', 'b/1.txt'] здравей");
});

const pay = (cents, o) => ({ mode: 'salary', cents, months: 12, basic: true, ...o });
test('minimum wage, two children: basic relief already removes the tax', () => { eq(roomFor(pay(66000), 2, 2027), 0); eq(summarize([ok], kids, 2027, null, pay(66000)).tax, 0); });
test('same parent without the basic relief', () => eq(roomFor(pay(66000, { basic: false }), 2, 2027), (66000 - 9095) * 12));
test('contributions stop at the ceiling', () => eq(roomFor(pay(300000, { basic: false }), 1, 2027), (300000 - 33072) * 12));
test('income between zero and the cap limits the relief', () => eq(summarize([{ ...ok, cents: 300000 }], kids, 2027, null, { mode: 'base', cents: 1150000, basic: true }).tax, 15000));
test('unknown income stays unknown', () => eq([roomFor(null, 2, 2027), summarize([ok], kids, 2027).room], [null, null]));
test('receipt QR', () => {
  eq(parseQr('02345678*0012345*2027-02-05*17:45:10*80.00'), { fiscal: '02345678-0012345', date: '2027-02-05', cents: 8000 });
  for (const s of ['https://example.bg', '02345678*1*2027-02-31*10:00:00*5.00', '02345678*1*2027-02-05*10:00:00*0.00', '']) eq(parseQr(s), null);
});
test('missing months', () => {
  const p = (id, paid, o) => ({ id, series: 's', monthly: true, paid, ...o }), mm = (l, t) => missingMonths(l, 2027, t).map(x => x.month);
  const l = [p('1', '2027-01-05'), p('2', '2027-03-06')];
  eq(mm(l, '2027-04-05'), ['2027-02']); eq(mm(l, '2027-04-06'), ['2027-02', '2027-04']);
  eq(mm([l[0], { ...l[1], skips: ['2027-02'] }], '2027-04-06'), ['2027-04']);
  eq(mm([l[0], { ...l[1], monthly: false }], '2027-12-31'), []); eq(mm([p('3', '2027-01-31')], '2027-02-28'), []);
});

test('which parent should claim', () => {
  const c = (a, b, n = 2) => compareParents(a, b, n, 2027);
  eq(c(pay(66000), pay(150000, { basic: false })), { me: 0, other: 40000, best: 'other' });
  eq(c(pay(300000), pay(300000, { basic: false })).best, 'same'); eq(c(pay(150000), null).best, null);
  eq(c(pay(66000), { mode: 'base', cents: 0, basic: false }).best, 'none');
});
test('claim plan is ordered and ends before 30 April', () => { const d = claimPlan(2027).map(s => s.date); eq(d, [...d].sort()); eq(d.at(-1) < '2028-04-30', true); });
test('calendar file', () => {
  const s = toIcs([{ uid: 'a@b', date: '2027-12-31', title: 'Здравей, свят; тест', text: 'Много дълъг текст на кирилица '.repeat(6) }], '20270101T000000Z');
  eq(s.split('\r\n').every(l => Buffer.byteLength(l) <= 75), true); eq(s.includes('DTEND;VALUE=DATE:20280101'), true);
  eq(s.includes('SUMMARY:Здравей\\, свят\\; тест'), true); eq(s.replace(/\r\n /g, '').includes('кирилица Много'), true);
});

test('two-minute estimate', () => {
  const q = o => { const r = quickEstimate({ children: 1, me: null, other: null, basic: 'me', spend: 96000, ...o }, 2027); return [r.tax, r.who, r.limit]; };
  eq(q({}), [9600, null, 'spend']); eq(q({ me: 150000 }), [9600, 'me', 'spend']); eq(q({ me: 150000, spend: 500000 }), [20000, 'me', 'cap']);
  eq(q({ children: 2, me: 66000 }), [0, 'me', 'notax']); eq(q({ children: 2, me: 66000, other: 150000 }), [9600, 'other', 'spend']);
  eq(q({ children: 2, me: 150000, other: 150000 }), [9600, 'same', 'spend']); eq(q({ children: 2, me: 102000 }), [5533, 'me', 'tax']);
});

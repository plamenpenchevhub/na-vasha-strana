/* Правилата на чл. 22ж ЗДДФЛ. Единственото място, което се променя при нов закон.
   The tax rules. This is the only file to edit when the law changes.
   Money is always in whole cents. */
const RULES = {
  checked: '17.12.2026',
  firstYear: 2027,
  byYear: {
    // from this year on, until a newer entry is added
    2027: {
      rate: 10,
      caps: [0, 200000, 400000, 600000],    // чл. 22ж; index = number of children, 3 = three or more
      basic: [0, 500000, 1000000, 1500000], // чл. 22в, the basic child relief, used before чл. 22ж
      payroll: 1378,                        // employee contributions, hundredths of a percent
      payrollMax: 240000                    // monthly income on which contributions are paid
    }
  },
  adultAge: 18,
  needPayerName: true // the document must also name the paying parent; set to false if НАП says otherwise
};

const CATS = { health: 'Здраве', education: 'Образование', culture: 'Култура', sport: 'Спорт' };

function ruleFor(year) {
  const y = Object.keys(RULES.byYear).map(Number).filter(k => k <= year).sort((a, b) => b - a)[0];
  return y ? RULES.byYear[y] : null;
}

// A child counts if born by the end of the year and turning 18 in that year at the earliest.
function childCounts(kid, year) {
  return kid.born <= year && year - kid.born <= RULES.adultAge;
}

function realDate(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
}

/* state: 'ready'   every document is there
          'missing' can still be fixed, see fix[]
          'no'      does not count, see why[] */
function evaluate(x, kids, today) {
  const fix = [], why = [];
  const kid = kids.find(k => k.id === x.kid);
  const year = realDate(x.paid) ? +x.paid.slice(0, 4) : 0;

  if (!kid) fix.push({ code: 'kid', text: 'Изберете за кое дете е разходът.' });
  if (!(x.cents > 0)) fix.push({ code: 'cents', text: 'Въведете сумата.' });
  if (!CATS[x.cat]) fix.push({ code: 'cat', text: 'Изберете вид дейност.' });
  if (!year) fix.push({ code: 'paid', text: 'Въведете датата на плащане.' });
  if (!x.seller) fix.push({ code: 'seller', text: 'Въведете кой е издал документа.' });

  if (year && year < RULES.firstYear) why.push(`Платено е преди 1 януари ${RULES.firstYear} г.`);
  if (year && today && x.paid > today) fix.push({ code: 'future', text: 'Датата на плащане е в бъдещето. Проверете я.' });
  if (year && realDate(x.issued) && +x.issued.slice(0, 4) !== year) why.push('Покупката и плащането са в различни години.');
  if (kid && year && !childCounts(kid, year)) why.push(kid.born > year ? 'Детето е родено след годината на разхода.' : 'Детето е навършило 18 преди тази година.');
  if (x.refunded) why.push('Сумата е платена или възстановена от друг, например работодател, фонд или бюджет.');
  if (x.related) why.push('Доставчикът е свързано с вас лице.');
  if (x.outside) why.push('Доставчикът е извън ЕС и ЕИП.');
  if (x.mixed === 'lump') why.push('Услугата включва и друго, а частта за детето не е посочена отделно.');

  if (!x.docKept) fix.push({ code: 'doc', text: 'Липсва фактура или друг документ за услугата.' });
  if (!x.childNamed) fix.push({ code: 'name', text: 'В документа трябва да пише името на детето.' });
  if (RULES.needPayerName && !x.payerNamed) fix.push({ code: 'payer', text: 'В документа трябва да пише и името на родителя, който плаща.' });
  if (!x.payKept) fix.push({ code: 'pay', text: 'Липсва доказателство за плащане: касов бон, разписка или банков документ.' });

  return { state: why.length ? 'no' : fix.length ? 'missing' : 'ready', fix, why, year };
}

/* Income left to reduce after the basic child relief, or null if the person has not said.
   income: { mode: 'salary' | 'base', cents, months, basic } */
function roomFor(income, children, year) {
  const r = ruleFor(year);
  if (!r || !income || !(income.cents >= 0)) return null;
  const base = income.mode === 'base' ? income.cents
    : (income.cents - Math.round(Math.min(income.cents, r.payrollMax) * r.payroll / 10000)) * income.months;
  return Math.max(0, base - (income.basic ? r.basic[Math.min(children, r.basic.length - 1)] : 0));
}

/* Only one parent may claim. Returns the most each could save and who saves more.
   best: 'me' | 'other' | 'same' | 'none' */
function compareParents(me, other, children, year) {
  const r = ruleFor(year), cap = r ? r.caps[Math.min(children, r.caps.length - 1)] : 0;
  const most = i => { const room = roomFor(i, children, year); return room === null ? null : Math.round(Math.min(room, cap) * r.rate / 100); };
  const a = most(me), b = most(other);
  return { me: a, other: b, best: a === null || b === null ? null : !a && !b ? 'none' : a === b ? 'same' : a > b ? 'me' : 'other' };
}

/* The two-minute estimate. q: { children, me, other, basic: 'me'|'other'|'none', spend }, money in cents,
   me and other are gross monthly salaries for 12 months or null. limit says what holds the result down. */
function quickEstimate(q, year) {
  const r = ruleFor(year), cap = r.caps[Math.min(q.children, r.caps.length - 1)];
  const one = (cents, who) => {
    if (cents === null) return null;
    const room = roomFor({ mode: 'salary', cents, months: 12, basic: q.basic === who }, q.children, year);
    return { room, tax: Math.round(Math.min(q.spend, cap, room) * r.rate / 100) };
  };
  const me = one(q.me, 'me'), other = one(q.other, 'other');
  const who = me && other ? (me.tax === other.tax ? 'same' : me.tax > other.tax ? 'me' : 'other') : me ? 'me' : other ? 'other' : null;
  const pick = who === 'other' ? other : me, room = pick ? pick.room : Infinity;
  const limit = room === 0 ? 'notax' : room < Math.min(q.spend, cap) ? 'tax' : q.spend >= cap ? 'cap' : 'spend';
  return { me: me && me.tax, other: other && other.tax, who, cap, limit, tax: pick ? pick.tax : Math.round(Math.min(q.spend, cap) * r.rate / 100), left: Math.max(0, Math.min(cap, room) - q.spend) };
}

/* Steps for claiming the expenses of `year`, which happens in the next calendar year. */
function claimPlan(year) {
  const n = year + 1;
  return [
    { id: 'pik', date: `${year}-11-01`, title: 'Извадете ПИК от НАП', text: 'Безплатен код за вход в портала на НАП. Трябва на родителя, който ще ползва облекчението.' },
    { id: 'docs', date: `${year}-12-01`, title: 'Съберете липсващите документи', text: `Плащанията трябва да са до 31 декември ${year} г. Поискайте документ с името на детето и на родителя, който плаща.` },
    { id: 'form', date: `${n}-01-15`, title: 'Проверете новия образец и правилата', text: 'Вижте в nra.bg приложението за облекчението и сверете условията с тези тук.' },
    { id: 'debts', date: `${n}-02-15`, title: 'Проверете за просрочени задължения', text: 'Родителят, който ползва облекчението, не бива да има просрочени задължения към държавата.' },
    { id: 'file', date: `${n}-03-05`, title: 'Подайте декларацията', text: 'През март НАП обичайно пуска предварително попълнена декларация. Свалете архива оттук и опишете документите в приложението.' },
    { id: 'last', date: `${n}-04-20`, title: 'Последна проверка', text: `Обичайният краен срок е 30 април ${n} г. Запазете входящия номер и документите.` }
  ];
}

/* Months without a payment in a monthly series. A series starts with its first payment and
   asks about a month once the usual day has passed. Returns [{ last, month: 'YYYY-MM' }]. */
function missingMonths(items, year, today) {
  const series = {}, out = [];
  for (const x of items) if (realDate(x.paid) && +x.paid.slice(0, 4) === year) (series[x.series || x.id] ||= []).push(x);
  for (const list of Object.values(series)) {
    list.sort((a, b) => a.paid.localeCompare(b.paid));
    const last = list[list.length - 1];
    if (!last.monthly || !today || today < `${year}-01-01`) continue;
    const have = new Set(list.flatMap(x => [x.paid.slice(0, 7), ...(x.skips || [])]));
    for (let m = +list[0].paid.slice(5, 7); m <= 12; m++) {
      const month = `${year}-${String(m).padStart(2, '0')}`;
      if (`${month}-${last.paid.slice(8)}` > today) break;
      if (!have.has(month)) out.push({ last, month });
    }
  }
  return out;
}

function summarize(items, kids, year, today, income) {
  const rule = ruleFor(year);
  const children = kids.filter(k => childCounts(k, year)).length;
  const cap = rule ? rule.caps[Math.min(children, rule.caps.length - 1)] : 0;
  const sum = { ready: 0, missing: 0, no: 0 }, cats = {};
  for (const x of items) {
    const r = evaluate(x, kids, today);
    if (r.year !== year) continue;
    sum[r.state] += x.cents || 0;
    if (r.state === 'ready') cats[x.cat] = (cats[x.cat] || 0) + x.cents;
  }
  const room = roomFor(income, children, year), limit = room === null ? cap : Math.min(cap, room);
  const used = Math.min(sum.ready, limit);
  const tax = c => Math.round(c * (rule ? rule.rate : 0) / 100);
  return { ...sum, cats, children, cap, used, tax: tax(used), maxTax: tax(cap), room,
    waiting: tax(Math.min(sum.ready + sum.missing, limit)) - tax(used), rate: rule ? rule.rate : 0 };
}

if (typeof module !== 'undefined') module.exports = { RULES, CATS, ruleFor, childCounts, realDate, evaluate, roomFor, compareParents, quickEstimate, claimPlan, missingMonths, summarize };

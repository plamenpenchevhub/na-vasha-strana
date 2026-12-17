/* Превръща разчетения от снимката текст в предложения за полетата.
   Turns recognised text into suggestions. It never decides anything: the person confirms. */

function toCents(s) {
  s = String(s).replace(/[\s\u00a0€]/g, '').replace(/(евро|eur|лв\.?)$/i, '');
  if (/^\d{1,3}([.,]\d{3})+[.,]\d{2}$/.test(s)) s = s.replace(/[.,](?=\d{3}[.,])/g, ''); // 1.234,50
  if (!/^\d{1,7}([.,]\d{1,2})?$/.test(s)) return null;
  const [a, b = ''] = s.split(/[.,]/);
  return +a * 100 + +b.padEnd(2, '0');
}

// Control digit of a 9-digit ЕИК. Catches most misread digits.
function validEik(s) {
  if (!/^\d{9}$/.test(s)) return false;
  const d = [...s].map(Number), w = k => d.slice(0, 8).reduce((t, n, i) => t + n * (i + k), 0) % 11;
  let c = w(1);
  if (c === 10) c = w(3) % 10;
  return c === d[8];
}

const WORDS = {
  sport: /спорт|футбол|плув|басейн|гимнасти|танц|карате|тенис|волейбол|баскетбол|трениров|фитнес/i,
  health: /аптек|лекар|медиц|дентал|стомат|зъб|клиник|логопед|психолог|рехабилит|физиотерап|преглед|ясла|болниц/i,
  culture: /музик|пиано|рисуван|театр|балет|читалищ|изкуств|музей|художеств/i,
  education: /урок|курс|школа|училищ|образоват|обучен|учебн|език|математик|книж|детска градина/i
};

function parseReceipt(text, kidNames = []) {
  const lines = String(text).split(/\r?\n/).map(s => s.trim()).filter(Boolean), out = {};
  const money = /\d{1,3}(?:[ .,]\d{3})*\s?[.,]\s?\d{2}(?!\d)|\d+[.,]\d{2}(?!\d)/g;

  // amount: the most trustworthy labelled line wins; a line in leva is ignored
  const rank = l => /в\s*брой|ресто|ддс\s*\d|данъчна основа|отстъпка|курс/i.test(l) ? 0
    : /обща\s*сума|сума\s*за\s*плащане|за\s*плащане|всичко/i.test(l) ? 3 : /тотал|total|сума|общо/i.test(l) ? 2 : /eur|евро|€/i.test(l) ? 1 : 0;
  let best = 0;
  lines.forEach((l, i) => {
    let r = rank(l); if (!r || (/лв|bgn/i.test(l) && !/eur|евро|€/i.test(l))) return;
    let m = l.match(money);
    if (!m && lines[i + 1] && !/[а-я]{4}/i.test(lines[i + 1])) m = lines[i + 1].match(money);
    const c = m && toCents(m[m.length - 1].replace(/\s/g, ''));
    if (c && r > best) { best = r; out.cents = c; }
  });

  const d = /(?<!\d)([0-3]?\d)\s?[.\/-]\s?([01]?\d)\s?[.\/-]\s?(20\d\d)(?!\d)/.exec(text);
  if (d) {
    const iso = `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`, t = new Date(+d[3], d[2] - 1, +d[1]);
    if (t.getMonth() === d[2] - 1 && t.getDate() === +d[1]) out.date = iso;
  }

  for (const m of text.matchAll(/(?<!\d)\d{9}(?!\d)/g)) if (validEik(m[0])) { out.eik = m[0]; break; }

  const firm = lines.find(l => /(?:^|[\s"“”„,])(?:ЕООД|ООД|ЕАД|АД|ЕТ|СНЦ|ДЗЗД|СД)(?=$|[\s"“”.,])/.test(l));
  if (firm) out.seller = firm.replace(/^(доставчик|изпълнител|продавач|издател)\s*:?\s*/i, '').replace(/^[^\p{L}\d"„“]+/u, '').slice(0, 80);

  const n = /(?:фактура|разписка|документ)[^\d\n]{0,25}(\d{4,10})/i.exec(text);
  if (n) out.number = n[1];

  for (const c in WORDS) if (WORDS[c].test(text)) { out.cat = c; break; }

  const low = ' ' + text.toLowerCase().replace(/[^\p{L}]+/gu, ' ') + ' ';
  const hit = kidNames.filter(k => k.name.trim().length > 2 && low.includes(' ' + k.name.trim().toLowerCase().split(/\s+/)[0] + ' '));
  if (hit.length === 1) out.kid = hit[0].id;
  return out;
}

/* QR кодът на касовия бон, Наредба Н-18:
   фискална памет*номер на бон*ГГГГ-ММ-ДД*ЧЧ:ММ:СС*обща сума */
function parseQr(s) {
  const m = /^\s*([A-Z0-9]{6,10})\*(\d{1,10})\*(20\d\d)-(\d\d)-(\d\d)\*(\d\d:\d\d(?::\d\d)?)\*(\d{1,7}[.,]\d{2})\s*$/i.exec(s || '');
  if (!m) return null;
  const t = new Date(+m[3], m[4] - 1, +m[5]), cents = toCents(m[7]);
  if (t.getMonth() !== m[4] - 1 || t.getDate() !== +m[5] || !cents) return null;
  return { fiscal: `${m[1].toUpperCase()}-${m[2]}`, date: `${m[3]}-${m[4]}-${m[5]}`, cents };
}

if (typeof module !== 'undefined') module.exports = { toCents, validEik, parseReceipt, parseQr };

// node --test polaga/tests/test.js
const test = require('node:test'), eq = require('node:assert').deepStrictEqual;
const { check, SRC, D } = require('../rules.js');
const P = (rel, age, pen = '', inc = '', dis = 0) => ({ rel, age, pen, inc, dis });
const run = (p, f = {}, T = 20261217) => Object.fromEntries((check({ p, f, bld: '400' }, T) || []).map(x => [x.id, x]));
const st = (id, ...a) => run(...a)[id]?.st;
const me = pen => [P('self', 74, pen, 0)], fam = [P('self', 36, '', 900), P('spouse', 38, '', 700), P('child', 9), P('child', 2)];

test('empty form gives no result', () => eq(check({ p: [P('self', '')], f: {}, bld: '400' }, 20261217), null));
test('heating: lone pensioner limit is about 805 euro', () => eq([805, 806, 2000].map(x => st('heat', me(x))), ['yes', 'maybe', 'no']));
test('heating: an obstacle lowers yes to maybe', () => eq(st('heat', me(460), { b1: true }), 'maybe'));
test('heating: application window', () => { eq(run(me(400), {}, 20270715).heat.dl, 'до 31 октомври 2027 г.'); eq(run(me(400)).heat.dl.includes('31 октомври 2027'), true); });
test('decimal comma', () => eq(st('heat', me('460,50')), 'yes'));
test('child benefit for two children', () => eq([run(fam).kids.st, run(fam).kids.amt], ['yes', '56,25 € на месец']));
test('child benefit: 80% band and cut-off', () => { const k = inc => run([P('self', 36, '', inc), P('child', 9)]).kids; eq([k(830).amt, k(900).amt, k(1100).st], ['25,57 € на месец', '20,46 € на месец', 'no']); });
test('tax relief needs a working parent', () => { eq(run(fam, { work: true }).tax.amt, 'до 613,55 € годишно'); eq(run(fam).tax, undefined); });
test('tax relief deadline moves to the annual return', () => eq(run(fam, { work: true }, 20270110).tax.dl.includes('30 април 2027'), true));
test('inflation check disappears after 23 December', () => eq([20261223, 20261224].map(T => !!run(me(400), { heat: true }, T).check), [true, false]));
test('disability support', () => eq([50, 71, 91].map(d => run([P('self', 50, 300, 0, d)]).dis.amt), ['27,34 € на месец', '58,59 € на месец', 'от 97,66 € до 222,66 € на месец']));
test('energy poverty: certain, possible, unlikely', () => eq([390, 460, 805].map(x => st('poor', me(x))), ['yes', 'maybe', 'no']));
test('every result has a source and a deadline', () => { for (const x of Object.values(run(fam, { work: true, preg: true, unins: true, dev: true }))) eq([!!SRC[x.src], !!x.dl], [true, true]); });
test('dates are in order', () => eq(D.map(d => d[0]), D.map(d => d[0]).sort((a, b) => a - b)));

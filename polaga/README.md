# Полага ли ми се?

A free checker for people in Bulgaria. They enter who lives in the home and the incomes, and see which benefits and tax reliefs they may be missing, how much, by when and where to apply. The interface is in Bulgarian.

No server, account, tracking or outside request. Nothing entered is stored or sent. This is not a state website, and its result is a guide, not a decision.

## Run it on your computer

    python3 -m http.server 8000

Open http://localhost:8000. Any static host works. The folder is self-contained, so it can also be moved to a repository of its own.

## Files

| File | Purpose |
|---|---|
| `rules.js` | Amounts, limits, questions, sources and dates. Edit this when the law changes |
| `app.js` | Form, results, letter, copy and print |
| `index.html` | Page, styles and illustration |
| `tests/test.js` | Run with `node --test tests/test.js` |
| `fonts/` | Sofia Sans and Sofia Sans Extra Condensed (SIL Open Font License 1.1) |

## Before you share it with the public

1. Ask a social worker to confirm the heating calculation for families. The code adds up each member's income limit and compares it with the family's counted income. The official pages do not spell that step out.
2. Energy poverty is a rough answer (certain, possible, unlikely). The conversion coefficient the state uses is not printed in the regulation. Also confirm that offices already accept these applications.
3. The letter asks for information and forms. It does not replace the official application form.
4. Add your contact details.

## Keeping it up to date

Rules were checked on 17 December 2026. The sources are listed in `SRC` in `rules.js`.

- **January:** the poverty line becomes 443 euro, which changes disability support, the assistance base and other amounts. `check()` already uses 443 euro for energy poverty from 1 January 2027. The other amounts, some of them written in the texts inside `check()`, must be changed by hand.
- **July:** new heating amount and pension coefficient (`heat`, `coef`), and new dates in `D`. From 1 July 2027 the page warns visitors that its figures may be old.
- Update `CHECKED` in `rules.js` after each check. The home page shows it too.

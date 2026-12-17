# На ваша страна

Free tools that help people in Bulgaria find money and rights they are entitled to. The site is in Bulgarian.

Site: https://plamenpenchevhub.github.io/na-vasha-strana/ (works once GitHub Pages is turned on: Settings > Pages > Deploy from a branch > `main`, `/ (root)`)

No server, account, tracking or outside request. This is not a state website.

| Folder | What it is |
|---|---|
| `index.html`, `site.js` | Home page: situations, tools, dates |
| `polaga/` | **Полага ли ми се?** Benefits and tax relief checker |
| `tok/` | **Колко ми гълта токът?** Electricity cost by appliance and the biggest savings. Prices, appliances and the maths are in `tok/rules.js`; update the prices each 1 July |
| `bonove/` | **Бонове за детето.** Receipt keeper for the child development tax relief from 2027 |

Each tool folder has its own README with sources, limits and what to check before relying on it.

## Run it on your computer

    python3 -m http.server 8000

Open http://localhost:8000.

## Tests

    node --test polaga/tests/test.js bonove/tests/test.js tok/tests/test.js

## Add a tool

1. Put it in its own folder with an `index.html` that works from a relative path.
2. Add a card under `#tools` in `index.html`, and link it from the situations it helps with under `#help`.
3. Give it sources, a "last checked" date and tests.

## Keep it correct

- Benefit amounts, limits, dates and the "last checked" day are in `polaga/rules.js`. The home page reads dates and the day from there.
- The situation texts in `index.html` repeat a few numbers (466 euro, 3.715, about 805 euro, the July to October window). Change them when the rules change: in January and July.
- `bonove/` is a copy of https://github.com/plamenpenchevhub/bonove with a link back to the home page and its own offline cache name. Make changes here, and change `V` in `bonove/sw.js` on every release.
- If the site moves to its own domain, update the address in `index.html`, `404.html` and here.

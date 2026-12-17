# Бонове за детето

A free receipt keeper for Bulgarian parents. It collects documents for the child development tax relief (чл. 22ж ЗДДФЛ, from 1 January 2027), shows what is missing, and estimates the tax saved. The interface is in Bulgarian.

There is no server, account, tracking or outside request. Photos and data stay in the parent's browser, and receipts are read on the device.

New visitors start with a two-minute calculator: how much they could save, which parent should claim, and a message to send to the club or school. People who already keep receipts go straight to them. A link ending in `#calc` always opens the calculator, which is handy for clubs and schools to share.

## Run it on your computer

    python3 -m http.server 8000

Open http://localhost:8000. Opening index.html directly from the folder will not work fully.

## Put it online

Any static host with HTTPS works. With GitHub Pages: create a repository, upload everything in this folder, then choose Settings > Pages > Deploy from a branch > main. HTTPS is needed for offline use and for "Add to Home Screen".

Tell parents to add it to their Home Screen and to download a backup. Safari can delete a website's data after about a week without a visit, unless the site is on the Home Screen.

## What each file does

| File | Purpose |
|---|---|
| `rules.js` | Tax limits, basic child relief, payroll contributions, monthly reminders, parent comparison, quick estimate, yearly steps. Edit this when the law changes |
| `parse.js` | Reads the receipt QR code, and finds amount, date, company number and child in the recognised text |
| `pack.js` | Makes the yearly ZIP, the CSV list and the calendar file |
| `app.js` | Screens, storage, backup |
| `index.html` | Page, styles, and the rules text shown to parents |
| `sw.js` | Offline copy. Change `V` on every release or people keep the old version |
| `tests/test.js` | Run with `node --test tests/test.js` |
| `ocr/`, `fonts/` | Third-party files, see below |

## Before you share it with the public

1. Ask НАП or an accountant to confirm the rules below. They were taken on 17.12.2026 from published summaries of the adopted law (ДВ, бр. 110 от 2026 г.), not from the law's own text.
   - Is a fiscal receipt enough on its own? Sources disagree. The app asks for a document and proof of payment.
   - Which names must the document show? Two news reports say both the child and the paying parent, unless the document is a fiscal receipt. The app asks for both names every time. To drop the parent's name, set `needPayerName: false` in `rules.js` and correct the text in `index.html`.
   - News reports say only one parent may claim and the relief cannot be split. The comparison assumes this.
   - How is a partly refunded expense treated? The app excludes the whole expense.
   - Overdue public debts may block the relief. The app does not check this.
   - Income check: it assumes a job contract, 13.78% employee contributions on up to 2 400 euro a month, and that the basic child relief is used first. Other reliefs are not included. Check `payroll`, `payrollMax` and `basic` every year.
2. Try it with 10 to 15 parents and their real receipts. Text and QR reading were tested only on generated images. Crumpled or faded receipts will read worse.
3. Add your contact details and a short privacy notice.

A year rule stays in force until you add a newer one to `byYear` in `rules.js`. The text in `index.html` must be changed separately.

## Details worth knowing

- Receipt QR format comes from Наредба Н-18: memory number, receipt number, date, time, total. The first two are saved to catch a receipt entered twice. A refund receipt has the same format and cannot be told apart.
- The parent's income is kept only in the browser. It is not in the backup or the yearly archive, but the archive does show the estimated tax saving.
- The parent comparison does not count any unused part of the basic child relief that the other parent could take over.
- Dates in the yearly steps are suggestions, set in `claimPlan` in `rules.js`. Check them against НАП each year.
- Ticked steps and income are not in the backup.
- Backups from earlier versions can still be restored. Older expenses will ask for the parent's name.

## Third-party files

- tesseract.js 6.0.1 and tesseract.js-core (Apache 2.0). `ocr/worker.min.js` has one change: `t.data` became `t.code` where language names are joined, to fix a bug when language data is passed in directly. Repeat it if you update the library.
- Bulgarian language data from the Tesseract project (Apache 2.0)
- jsQR 1.4.0 (Apache 2.0)
- Sofia Sans (SIL Open Font License 1.1)

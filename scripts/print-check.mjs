// Prove the print layout. For every example × theme × sheet: render the sheet,
// print it to PDF in Chromium, and require the expected page count. Then the
// same for single labels with bleed, and the alignment test page of every sheet.
//
// Fit rule. Each example names the sheet it was written for. On that sheet, on
// any sheet with labels at least as big, on round lids (which show the name,
// net amount and date only) and on single labels, every label must fit, with
// information text at least MIN_PT and the small decoration words (the maker
// name above the product, the word "Net" in a stamp) at least MIN_DECOR_PT.
// On a sheet with smaller labels the text may not fit; then the engine must
// say so (data-fit="overflow", and a note on screen that does not print).
//
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderSheet, renderSingle, renderTest, MIN_PT, MIN_DECOR_PT } from '../skills/label-md/scripts/lib/render.mjs';
import { validate, csvToVariants } from '../skills/label-md/scripts/lib/validate.mjs';
import { SHEETS, SHEET_IDS, DEFAULT_SHEET, parseSize } from '../skills/label-md/scripts/lib/sheets.mjs';
import { THEME_IDS } from '../skills/label-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

const SINGLE_SIZES = ['90x55', 'round-60'];
const area = (s) => s.w * s.h;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
let flagged = 0;

async function check(name, html, expected, { labels = true, mustFit = true } = {}) {
  const file = path.join(outDir, `${name}.html`);
  writeFileSync(file, html);
  await openCard(page, file);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const r = await page.evaluate(() => {
    let min = Infinity;
    let decor = Infinity;
    for (const e of document.querySelectorAll('.lb-safe *')) {
      if (!e.offsetParent || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const pt = parseFloat(getComputedStyle(e).fontSize) * 0.75;
      if (e.closest('.lb-brand') || e.closest('.lb-net .lb-k')) decor = Math.min(decor, pt);
      else min = Math.min(min, pt);
    }
    return {
      fit: document.documentElement.dataset.fit,
      note: !!document.querySelector('.fit-note'),
      min: Math.round(min * 10) / 10,
      decor: Math.round(decor * 10) / 10,
    };
  });
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const sized = !labels || (r.min >= MIN_PT && r.decor >= MIN_DECOR_PT);
  let ok;
  let tag = '';
  if (r.fit === 'ok') ok = pages === expected && sized;
  else if (!mustFit) {
    // Too much text for a small label is allowed, as long as the user is told.
    ok = pages === expected && r.note;
    tag = ' (labels smaller than the example was written for; overflow flagged)';
    flagged++;
  } else ok = false;
  total++;
  if (!ok) failures++;
  const sizes = labels ? `, text ${r.min} pt, decoration ${r.decor} pt` : '';
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages}/${expected} page${expected === 1 ? '' : 's'}, fit=${r.fit}${sizes}${tag}`);
}

for (const file of examples) {
  const base = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const csv = path.join(root, 'examples', `${base}.csv`);
  if (existsSync(csv)) doc.variants = csvToVariants(readFileSync(csv, 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const own = SHEETS[doc.sheet || DEFAULT_SHEET];
  for (const theme of THEME_IDS) {
    for (const sheet of SHEET_IDS) {
      const s = SHEETS[sheet];
      const info = {};
      const html = renderSheet(doc, { theme, sheet, info });
      await check(`${base}-${theme}-${sheet}`, html, info.pages, { mustFit: s.shape === 'round' || area(s) >= area(own) - 1 });
    }
    for (const size of SINGLE_SIZES) {
      const info = {};
      const html = renderSingle(doc, { theme, size: parseSize(size), info });
      await check(`${base}-${theme}-single-${size}`, html, info.pages);
    }
  }
}
for (const sheet of SHEET_IDS) await check(`test-page-${sheet}`, renderTest(sheet), 1, { labels: false });

await browser.close();
console.log(
  failures
    ? `${failures} of ${total} layouts failed`
    : `all ${total} layouts print on the expected pages; ${total - flagged} fit with text at least ${MIN_PT} pt, ${flagged} on smaller labels flag the overflow (PDFs in ${path.relative(root, outDir) || outDir})`,
);
process.exit(failures ? 1 : 0);

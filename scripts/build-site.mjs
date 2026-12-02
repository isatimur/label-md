// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme, on the example's own sheet
//   site/examples/test-page-l7160.html     the alignment test page
//   site/shots/<theme>.jpg                 one label of the theme's showcase example, large
//   site/shots/sheet.jpg                   a whole sheet (the hero)
//   site/shots/round.jpg                   a few round lids
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSheet, renderPreview, renderTest } from '../skills/label-md/scripts/lib/render.mjs';
import { validate, csvToVariants } from '../skills/label-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/label-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/label-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

function load(file) {
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const csv = path.join(root, 'examples', file.replace(/\.json$/, '.csv'));
  if (existsSync(csv)) doc.variants = csvToVariants(readFileSync(csv, 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  return doc;
}

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const docs = Object.fromEntries(examples.map((f) => [path.basename(f, '.json'), load(f)]));
const pages = [];
for (const [name, doc] of Object.entries(docs)) {
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderSheet(doc, { theme }));
    pages.push({ out, name, theme });
  }
}
const testPage = path.join(exDir, 'test-page-l7160.html');
writeFileSync(testPage, renderTest('l7160'));
pages.push({ out: testPage });
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 2 });
  const tmp = path.join(root, '.cache', 'site');
  mkdirSync(tmp, { recursive: true });
  const shoot = async (html, name, selector, opts = {}) => {
    const file = path.join(tmp, `${name}.html`);
    writeFileSync(file, html);
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${name}: the text does not fit`);
    await (await page.$(selector)).screenshot({ path: path.join(shotDir, `${name}.jpg`), type: 'jpeg', quality: 88, ...opts });
    console.log(`shot site/shots/${name}.jpg`);
  };
  // Each theme shows the example it was made for.
  const showcase = Object.entries(docs).map(([name, doc]) => ({ name, doc })).filter((x) => x.doc.theme);
  for (const theme of THEME_IDS) {
    const pick = showcase.find((x) => x.doc.theme === theme) || showcase[0];
    await shoot(renderPreview(pick.doc, { themes: [theme], sheet: pick.doc.sheet }), theme, '.preview-stage');
  }
  await shoot(renderSheet(docs.jam, { theme: 'kraft', sheet: 'l7160' }), 'sheet', '.page');
  // Round lids: crop to the first row of labels.
  const roundFile = path.join(tmp, 'round.html');
  writeFileSync(roundFile, renderSheet(docs.honey, { theme: 'botanical', sheet: 'round-40', count: 4 }));
  await openCard(page, roundFile);
  const box = await page.evaluate(() => {
    const r = [...document.querySelectorAll('.lb')].map((l) => l.getBoundingClientRect());
    const x = Math.min(...r.map((b) => b.left)) - 12;
    const y = Math.min(...r.map((b) => b.top)) - 12;
    return { x, y, width: Math.max(...r.map((b) => b.right)) + 12 - x, height: Math.max(...r.map((b) => b.bottom)) + 12 - y };
  });
  await page.screenshot({ path: path.join(shotDir, 'round.jpg'), type: 'jpeg', quality: 88, clip: box });
  console.log('shot site/shots/round.jpg');
  await browser.close();
}

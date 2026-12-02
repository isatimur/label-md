// Engine tests: validation, CSV, sheet geometry, layout plan, rendering,
// direction, bilingual labels, claims, and schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, csvToVariants, LIMITS, REQUIRED } from '../skills/label-md/scripts/lib/validate.mjs';
import { renderSheet, renderSingle, renderTest, renderPreview, plan, expand, parseNudge, layoutFor } from '../skills/label-md/scripts/lib/render.mjs';
import { textDir, langDir, esc, markAllergens, parseCsv, wordsFor } from '../skills/label-md/scripts/lib/text.mjs';
import { SHEETS, SHEET_IDS, perSheet, slot, gaps, parseSize, BLEED } from '../skills/label-md/scripts/lib/sheets.mjs';
import { THEMES, THEME_IDS } from '../skills/label-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => {
  const doc = JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
  const csv = path.join(root, 'examples', f.replace(/\.json$/, '.csv'));
  if (fs.existsSync(csv)) doc.variants = csvToVariants(fs.readFileSync(csv, 'utf8'));
  return doc;
};
const base = { product: 'Plum Jam', net: '340 g', maker: { name: 'Test Kitchen', address: '1 Test Road' } };
const count = (html, re) => (html.match(re) || []).length;

test('there are at least five examples, every one valid, one bilingual', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
  assert.ok(examples.some((f) => load(f).translation?.lang === 'pt'), 'one EN/PT example');
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({}).errors.join(), /"product" is required/);
  assert.match(validate({ product: '  ' }).errors.join(), /"product" is required/);
  assert.match(validate({ ...base, title: 'x' }).errors.join(), /unknown field "title"/);
  assert.match(validate({ ...base, product: 'x'.repeat(61) }).errors.join(), /61 characters; the limit is 60/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, sheet: 'l9999' }).errors.join(), /"sheet" is "l9999"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, net: 5 }).errors.join(), /"net" must be text/);
  assert.match(validate({ ...base, color: 'red' }).errors.join(), /hex colour/);
  assert.match(validate({ ...base, allergens: 'milk' }).errors.join(), /must be a list/);
  assert.match(validate({ ...base, maker: { name: 'x', phone: '1' } }).errors.join(), /unknown field "maker.phone"/);
  assert.match(validate({ ...base, translation: { product: 'Doce' } }).errors.join(), /"translation.lang" is required/);
  assert.match(validate({ ...base, variants: [{ count: -1 }] }).errors.join(), /variants\[0\].count/);
  assert.match(validate({ ...base, variants: [{ sheet: 'l7160' }] }).errors.join(), /unknown field "variants\[0\].sheet"/);
  assert.match(validate({ ...base, details: [{ label: 'Wax' }] }).errors.join(), /details\[0\]/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate warns when the maker is missing or the text makes a legal claim', () => {
  assert.match(validate({ product: 'Jam' }).warnings.join(), /maker.name/);
  assert.match(validate({ ...base, description: 'Organic plums' }).warnings.join(), /"Organic".*legal claim/);
  assert.match(validate({ ...base, variants: [{ variant: 'Vegan' }] }).warnings.join(), /variants\[0\].variant/);
  assert.deepEqual(validate({ ...base, claims: ['Organic'] }).warnings, [], 'a claim the user puts in "claims" is theirs');
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, net: '🍯'.repeat(24) }).errors, []);
  assert.equal(validate({ ...base, net: '🍯'.repeat(25) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/label-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/label-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/label-md.schema.json to skills/label-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.sheet.enum, SHEET_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  for (const [k, max] of Object.entries(LIMITS)) {
    const p = schema.properties[k];
    assert.equal(p.maxLength ?? schema.$defs[p.$ref?.split('/').pop()]?.maxLength, max, k);
  }
});

test('CSV: quotes, lists, counts, and clear errors', () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi"""\r\n\n'), [['a', 'b'], ['x, y', 'say "hi"']]);
  const v = csvToVariants('Product,Allergens,Count\nChilli,mustard; celery,7\nMild,,');
  assert.deepEqual(v, [{ product: 'Chilli', allergens: ['mustard', 'celery'], count: 7 }, { product: 'Mild' }]);
  assert.throws(() => csvToVariants('product,price\nA,1'), /unknown column "price"/);
  assert.throws(() => csvToVariants('product,count\nA,many'), /row 2: count "many"/);
  assert.throws(() => csvToVariants('product'), /header row and at least one data row/);
  assert.throws(() => parseCsv('a\n"open'), /never closed/);
});

test('sheets: every grid adds up to its page, with even margins', () => {
  for (const id of SHEET_IDS) {
    const s = SHEETS[id];
    const right = s.page.w - (s.left + (s.cols - 1) * s.pitchX + s.w);
    const bottom = s.page.h - (s.top + (s.rows - 1) * s.pitchY + s.h);
    assert.ok(right >= -0.01 && bottom >= -0.01, `${id}: labels run off the page`);
    assert.ok(Math.abs(right - s.left) < 0.05, `${id}: left ${s.left} vs right ${right.toFixed(2)}`);
    assert.ok(Math.abs(bottom - s.top) < 0.05, `${id}: top ${s.top} vs bottom ${bottom.toFixed(2)}`);
    const g = gaps(s);
    assert.ok(g.x >= 0 && g.y >= 0, `${id}: negative gap`);
    assert.match(s.note, /\d/, `${id}: note`);
  }
  // Published sizes.
  assert.deepEqual([SHEETS.l7160.w, SHEETS.l7160.h, perSheet(SHEETS.l7160)], [63.5, 38.1, 21]);
  assert.deepEqual([SHEETS.l7163.w, SHEETS.l7163.h, perSheet(SHEETS.l7163)], [99.1, 38.1, 14]);
  assert.deepEqual([SHEETS['5160'].w.toFixed(3), SHEETS['5160'].h, perSheet(SHEETS['5160'])], ['66.675', 25.4, 30]);
  assert.equal(perSheet(SHEETS['round-40']), 24);
  assert.equal(SHEETS['5160'].page.label, 'US Letter');
  assert.deepEqual(slot(SHEETS.l7160, 4), { x: 7.21 + 66.04, y: 15.15 + 38.1, col: 1, row: 1 });
});

test('parseSize and parseNudge', () => {
  assert.deepEqual(parseSize('90x55'), { w: 90, h: 55, shape: 'rect' });
  const inch = parseSize('3x2in');
  assert.deepEqual([inch.w.toFixed(2), inch.h.toFixed(2), inch.shape], ['76.20', '50.80', 'rect']);
  assert.deepEqual(parseSize('round-50'), { w: 50, h: 50, shape: 'round' });
  assert.deepEqual(parseSize('50round'), { w: 50, h: 50, shape: 'round' });
  assert.equal(parseSize('5x5'), null);
  assert.equal(parseSize('big'), null);
  assert.deepEqual(parseNudge('0.5,-1'), { x: 0.5, y: -1 });
  assert.deepEqual(parseNudge(''), { x: 0, y: 0 });
  assert.throws(() => parseNudge('12,0'), /within 10 mm/);
  assert.throws(() => parseNudge('left'), /two numbers/);
});

test('plan: fill one sheet by default, counts, start offset, more pages', () => {
  const s = SHEETS.l7160;
  const one = plan(expand(base), s);
  assert.equal(one.length, 1);
  assert.equal(one[0].length, 21);
  const three = expand({ ...base, variants: [{ product: 'A' }, { product: 'B' }, { product: 'C' }] });
  const shared = plan(three, s)[0];
  assert.deepEqual([0, 1, 2].map((k) => shared.filter((x) => x.key === k).length), [7, 7, 7]);
  const started = plan(expand(base), s, { start: 5 });
  assert.equal(started[0][0].index, 4);
  assert.equal(started[0].length, 17);
  const many = plan(expand(base), s, { count: 50 });
  assert.deepEqual(many.map((p) => p.length), [21, 21, 8]);
  const own = plan(expand({ ...base, variants: [{ count: 2 }, { count: 0 }, {}] }), s)[0];
  assert.deepEqual(own.map((x) => x.key), [0, 0, 2]);
  assert.throws(() => plan(expand(base), s, { count: 0 }), /nothing to print/);
});

test('render sheet: page size, one label per slot, outlines, nudge, theme', () => {
  for (const id of SHEET_IDS) {
    const s = SHEETS[id];
    const info = {};
    const html = renderSheet(base, { sheet: id, info });
    assert.match(html, new RegExp(`@page\\{size:${+s.page.w.toFixed(3)}mm ${+s.page.h.toFixed(3)}mm;margin:0\\}`), id);
    assert.equal(count(html, /<div class="lb theme-/g), perSheet(s), id);
    assert.equal(count(html, /<div class="cut"/g), perSheet(s), id);
    assert.equal(info.pages, 1);
    assert.match(html, /data-fit="pending"/);
  }
  const moved = renderSheet(base, { sheet: 'l7160', nudge: { x: 1, y: -0.5 }, count: 1 });
  assert.match(moved, /class="lb [^"]*"[^>]*style="left:8.21mm;top:14.65mm/);
  for (const theme of THEME_IDS) assert.match(renderSheet(base, { theme, count: 1 }), new RegExp(`class="lb theme-${theme} `));
  assert.throws(() => renderSheet(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderSheet(base, { sheet: 'a3' }), /unknown sheet/);
  assert.doesNotMatch(renderSheet(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderSheet(base), /fonts\.googleapis/);
});

test('layouts follow the label shape', () => {
  assert.equal(layoutFor(SHEETS.l7160), 'card');
  assert.equal(layoutFor(SHEETS.l7163), 'wide');
  assert.equal(layoutFor(SHEETS['5160']), 'wide');
  assert.equal(layoutFor(SHEETS['round-40']), 'round');
  assert.equal(layoutFor(SHEETS.l7167), 'tall');
});

test('render single: bleed on every side, one label per variant, guides', () => {
  const info = {};
  const html = renderSingle({ ...base, variants: [{}, { product: 'Fig' }] }, { size: parseSize('90x55'), info });
  assert.equal(info.pages, 2);
  assert.match(html, new RegExp(`@page\\{size:${90 + 2 * BLEED}mm ${55 + 2 * BLEED}mm;margin:0\\}`));
  assert.equal(count(html, /class="guide guide-trim"/g), 2);
  assert.match(html, /class="lb-paper" style="inset:-3mm -3mm -3mm -3mm"/);
  assert.match(renderSingle(base, { size: parseSize('90x55'), guides: true }), /<html[^>]*class="print-guides"/);
  assert.throws(() => renderSingle(base, {}), /needs a size/);
});

test('test page: outlines only, numbered, no labels and no script', () => {
  for (const id of SHEET_IDS) {
    const html = renderTest(id);
    assert.equal(count(html, /class="t-outline"/g), perSheet(SHEETS[id]), id);
    assert.equal(count(html, /class="lb /g), 0);
    assert.equal(count(html, /<script/g), 0);
    assert.match(html, /Print on plain paper at 100%/);
  }
  assert.match(renderTest('l7160', { nudge: '1,0' }), /left:8.21mm;top:15.15mm/);
});

test('preview: one label per theme, three by default', () => {
  const html = renderPreview(base);
  assert.equal(count(html, /<figure class="preview">/g), 3);
  for (const id of THEME_IDS.slice(0, 3)) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal(count(renderPreview(base, { themes: THEME_IDS }), /<figure/g), THEME_IDS.length);
  assert.match(renderPreview(base, { size: parseSize('round-50') }), /is-round/);
});

test('allergens print in bold, whole words only, in any case', () => {
  assert.equal(markAllergens('Milk, milkweed & MILK', ['milk']), '<strong>Milk</strong>, milkweed &amp; <strong>MILK</strong>');
  const html = renderSheet({ ...base, ingredients: 'Plums, sugar, almonds.', allergens: ['almonds'] }, { count: 1 });
  assert.match(html, /<strong>almonds<\/strong>/);
  assert.match(html, /Contains:<\/span> <strong>almonds<\/strong>/);
});

test('bilingual labels print both languages and tag the second one', () => {
  const honey = load('honey.json');
  const html = renderSheet(honey, { count: 1 });
  assert.match(html, /Ingredients \/ Ingredientes/);
  assert.match(html, /lang="pt" dir="ltr"/);
  assert.match(html, new RegExp(esc(honey.translation.product)));
  assert.deepEqual(Object.keys(wordsFor('pt-PT')), Object.keys(wordsFor('en')));
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('عسل'), 'rtl');
  assert.equal(textDir('דבש'), 'rtl');
  assert.equal(textDir('123 honey'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('he-IL'), 'rtl');
  assert.equal(langDir('pt-PT'), 'ltr');
  const doc = { product: 'عسل السدر', ingredients: 'عسل.', net: '٥٠٠ غ', maker: { name: 'منحل الوادي' }, lang: 'ar' };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderSheet(doc, { count: 1 });
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h2 class="lb-name" dir="rtl">عسل السدر<\/h2>/);
  assert.match(html, /المكونات/);
  const jp = renderSheet({ product: '梅ジャム', maker: { name: '山田' }, lang: 'ja' }, { count: 1 });
  assert.match(jp, /梅ジャム/);
  assert.match(renderSheet({ product: 'Мёд', lang: 'uk' }, { count: 1 }), /Мёд/);
});

test('the engine never adds a claim the user did not give', () => {
  const CLAIMS = /\b(organic|biológico|vegan|gluten[- ]free|natural|non[- ]gmo|certified|hypoallergenic)\b/i;
  for (const f of examples) {
    const doc = load(f);
    const given = JSON.stringify(doc).match(new RegExp(CLAIMS.source, 'gi')) || [];
    for (const theme of THEME_IDS) {
      const text = renderSheet(doc, { theme, count: 1 }).replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>|<[^>]+>/g, ' ');
      const found = text.match(new RegExp(CLAIMS.source, 'gi')) || [];
      assert.ok(found.length <= given.length, `${f}/${theme}: printed ${found.join(', ')}`);
    }
  }
});

test('every theme has an id, label, mood, fonts, scoped CSS and its own fonts', () => {
  const firsts = new Set();
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length, `${id}: fonts`);
    firsts.add(t.fonts[0].split(':')[0]);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
  assert.equal(firsts.size, THEME_IDS.length, 'each theme leads with its own typeface');
  assert.equal(THEME_IDS.length, 5);
});

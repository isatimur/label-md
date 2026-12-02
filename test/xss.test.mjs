// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and layout;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderSheet, renderSingle, renderPreview } from '../skills/label-md/scripts/lib/render.mjs';
import { csvToVariants } from '../skills/label-md/scripts/lib/validate.mjs';
import { parseSize } from '../skills/label-md/scripts/lib/sheets.mjs';
import { THEME_IDS } from '../skills/label-md/scripts/themes/index.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
// Text fields at the top level and in a variant, plus the nested ones.
const TEXT = ['product', 'variant', 'description', 'ingredients', 'care', 'net', 'batch', 'made', 'best_before'];
const NESTED = [
  (a) => ({ maker: { name: a, address: a, contact: a } }),
  (a) => ({ allergens: [a, 'milk'], ingredients: `milk ${a}` }),
  (a) => ({ claims: [a] }),
  (a) => ({ details: [{ label: a, value: a }] }),
  (a) => ({ translation: { lang: 'pt', product: a, variant: a, description: a, ingredients: a, care: a } }),
  (a) => ({ words: { ingredients: a, contains: a, net: a, batch: a, made: a, best_before: a, made_by: a } }),
  (a) => ({ variants: [{ product: a, variant: a, ingredients: a, allergens: [a], details: [{ label: a, value: a }] }] }),
];
// Layouts: card, wide, round, tall, and a single label with bleed.
const LAYOUTS = [
  (doc, theme) => renderSheet(doc, { theme, sheet: 'l7160', count: 1 }),
  (doc, theme) => renderSheet(doc, { theme, sheet: 'l7163', count: 1 }),
  (doc, theme) => renderSheet(doc, { theme, sheet: 'round-40', count: 1 }),
  (doc, theme) => renderSheet(doc, { theme, sheet: 'l7167', count: 1 }),
  (doc, theme) => renderSingle(doc, { theme, size: parseSize('90x55') }),
];

/** The only <script> in a page is the fit script; no tag carries an on* handler; no injected tags. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<svg(?! class="lb-decor")/i, `${label}: injected svg`);
  assert.doesNotMatch(html, /<b\b(?=[^>]*\bonmouseover)/i, `${label}: injected b`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

test('attack strings in every field, theme and layout are escaped', () => {
  for (const attack of ATTACKS) {
    const docs = [
      ...TEXT.map((f) => ({ product: 'P', [f]: attack })),
      ...NESTED.map((make) => ({ product: 'P', ...make(attack) })),
    ];
    for (const doc of docs) {
      for (const theme of THEME_IDS) {
        LAYOUTS.forEach((render, i) => assertSafe(render(doc, theme), `${JSON.stringify(doc).slice(0, 60)}/${theme}/${i}: ${attack}`));
      }
    }
  }
});

test('attack strings from a CSV file are escaped', () => {
  const csv = `product,ingredients,allergens\n"${ATTACKS[2].replace(/"/g, '""')}","${ATTACKS[1]}","${ATTACKS[0]}"`;
  assertSafe(renderSheet({ product: 'P', variants: csvToVariants(csv) }), 'csv');
});

test('lang and color cannot break out of their attributes', () => {
  const html = renderSheet({ product: 'P', lang: 'en" onload="alert(1)', color: '#fff;background:url(x)' }, { count: 1 });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assert.doesNotMatch(html, /url\(x\)/, 'a bad colour is dropped');
  assertSafe(html, 'lang');
  assertSafe(renderSheet({ product: 'P', translation: { lang: '"><script>x</script>' } }, { count: 1 }), 'translation.lang');
});

test('preview escapes too', () => {
  const doc = { product: ATTACKS[0], variant: ATTACKS[1], ingredients: ATTACKS[2], maker: { name: ATTACKS[3] } };
  assertSafe(renderPreview(doc, { themes: THEME_IDS }), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', 'milk', 'عسل', 'דבש', '蜂蜜', '🍯', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      product: text(10),
      variant: text(8),
      ingredients: text(40),
      allergens: [text(4), 'milk'],
      net: text(4),
      best_before: text(4),
      maker: { name: text(8), address: text(12) },
      details: [{ label: text(4), value: text(6) }],
      translation: { lang: 'pt', product: text(8), care: text(10) },
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(LAYOUTS[i % LAYOUTS.length](doc, theme), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});

// Render labels to one self-contained, print-ready HTML file.
//
// Three outputs share one label renderer:
//   renderSheet   labels laid out on a sticker sheet, one sheet per page
//   renderSingle  one label per page, with bleed, for a print shop or a cutter
//   renderTest    the alignment test page: label outlines only
// and renderPreview shows one label in several themes, for the user to pick.
//
// A small inline script fits each label: it shrinks the text in steps until
// nothing overflows, then drops the description if it must. It sets
// data-fit="ok" (or "overflow") on <html> for the print check.

import { esc, langDir, textDir, markAllergens, wordsFor } from './text.mjs';
import { SHEETS, SHEET_IDS, DEFAULT_SHEET, perSheet, slot, gaps, BLEED, SAFE } from './sheets.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const HEX = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
const mm = (n) => `${Math.round(n * 1000) / 1000}mm`;

export function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

export function pickSheet(id) {
  const sheet = SHEETS[id];
  if (!sheet) throw new Error(`unknown sheet "${id}"; use one of: ${SHEET_IDS.join(', ')}`);
  return sheet;
}

/** The labels a document describes: one per variant, each merged over the base fields. */
export function expand(doc, variants = doc.variants) {
  const { variants: _v, $schema: _s, theme: _t, sheet: _sh, ...base } = doc;
  if (!Array.isArray(variants) || !variants.length) return [{ ...base }];
  return variants.map((v) => ({
    ...base,
    ...v,
    translation: base.translation || v.translation ? { ...(base.translation || {}), ...(v.translation || {}) } : undefined,
  }));
}

/**
 * How many copies of each label to print. A label's own "count" wins, then
 * the --count option. With no counts at all, the labels share one sheet.
 */
export function counts(labels, { count, room }) {
  const given = labels.some((l) => Number.isInteger(l.count));
  return labels.map((l, i) => {
    if (Number.isInteger(l.count)) return l.count;
    if (Number.isInteger(count)) return count;
    if (given) return 1;
    const each = Math.floor(room / labels.length);
    return Math.max(1, each + (i < room % labels.length ? 1 : 0));
  });
}

/** Layout for a label size: round, wide strip, card, or tall page. */
export function layoutFor({ w, h, shape }) {
  if (shape === 'round') return 'round';
  const r = w / h;
  if (r >= 2.2) return 'wide';
  if (r >= 0.85) return 'card';
  return 'tall';
}

/** Base type size in pt for a label size. Small labels stay readable; big ones grow. */
export function baseSize({ w, h, shape }) {
  if (shape === 'round') return Math.min(14, Math.max(7.5, w / 5.6));
  return Math.min(16, Math.max(8, Math.min(w, h * 1.5) / 10));
}

// A bilingual label prints its words in both languages ("Batch / Lote"). A round
// lid is too small for that, so it keeps the first language only.
function words(label, twoLanguages = true) {
  const main = wordsFor(label.lang, label.words);
  const alt = twoLanguages && label.translation?.lang ? wordsFor(label.translation.lang) : null;
  const both = (k) => (alt && alt[k] !== main[k] ? `${main[k]} / ${alt[k]}` : main[k]);
  return Object.fromEntries(Object.keys(main).map((k) => [k, both(k)]));
}

const attrLang = (lang) => (lang ? ` lang="${esc(lang)}" dir="${langDir(lang)}"` : '');
const auto = (text) => ` dir="${textDir(text) === 'rtl' ? 'rtl' : 'auto'}"`;

/** The inner markup of one label. Every user string is escaped here. */
function labelInner(L, lay) {
  const W = words(L, lay !== 'round');
  const tr = L.translation || {};
  const trLang = attrLang(tr.lang);
  const p = (cls, text, extra = '') => (text ? `<p class="${cls}"${auto(text)}${extra}>${esc(text)}</p>` : '');
  const allergens = Array.isArray(L.allergens) ? L.allergens.filter((a) => typeof a === 'string') : [];
  const head = [
    L.maker?.name ? `<p class="lb-brand"${auto(L.maker.name)}>${esc(L.maker.name)}</p>` : '',
    `<h2 class="lb-name"${auto(L.product)}>${esc(L.product)}</h2>`,
    p('lb-variant', L.variant),
    tr.product || tr.variant
      ? `<p class="lb-alt lb-alt-name"${trLang}>${esc([tr.product, tr.variant].filter(Boolean).join(' · '))}</p>`
      : '',
  ].join('');
  const ingr = (text, lang, alt) =>
    text
      ? `<p class="lb-ingr${alt ? ' lb-alt' : ''}"${lang}${auto(text)}>${alt ? '' : `<span class="lb-k">${esc(W.ingredients)}:</span> `}${markAllergens(text, allergens)}</p>`
      : '';
  const details = Array.isArray(L.details) && L.details.length
    ? `<dl class="lb-details">${L.details.map((d) => `<div><dt${auto(d?.label)}>${esc(d?.label)}</dt><dd${auto(d?.value)}>${esc(d?.value)}</dd></div>`).join('')}</dl>`
    : '';
  const body = [
    p('lb-desc', L.description),
    tr.description ? `<p class="lb-desc lb-alt"${trLang}>${esc(tr.description)}</p>` : '',
    ingr(L.ingredients, '', false),
    ingr(tr.ingredients, trLang, true),
    allergens.length ? `<p class="lb-contains"><span class="lb-k">${esc(W.contains)}:</span> <strong>${allergens.map(esc).join(', ')}</strong></p>` : '',
    p('lb-care', L.care),
    tr.care ? `<p class="lb-care lb-alt"${trLang}>${esc(tr.care)}</p>` : '',
    details,
  ].join('');
  const meta = [
    ['best_before', L.best_before],
    ['made', L.made],
    ['batch', L.batch],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `<div class="lb-m-${k.replace('_', '-')}"><dt>${esc(W[k])}</dt><dd${auto(v)}>${esc(v)}</dd></div>`)
    .join('');
  const maker = L.maker || {};
  const addr = [maker.address, maker.contact].filter(Boolean);
  const claims = Array.isArray(L.claims) && L.claims.length ? `<ul class="lb-claims">${L.claims.map((c) => `<li${auto(c)}>${esc(c)}</li>`).join('')}</ul>` : '';
  const foot = [
    meta ? `<dl class="lb-meta">${meta}</dl>` : '',
    maker.name || addr.length
      ? `<p class="lb-addr"${auto(maker.name || addr[0])}><span class="lb-k">${esc(W.made_by)}:</span> ${[maker.name, ...addr].filter(Boolean).map(esc).join(' · ')}</p>`
      : '',
    claims,
  ].join('');
  return `<div class="lb-head">${head}</div>
<div class="lb-body">${body}</div>
${L.net ? `<p class="lb-net"><span class="lb-k">${esc(W.net)}</span> <b${auto(L.net)}>${esc(L.net)}</b></p>` : ''}
<div class="lb-foot">${foot}</div>`;
}

/**
 * One label at (x, y) on its page. `bleed` is how far the label's paper colour
 * runs past each edge: { t, r, b, l } in mm.
 */
function labelHtml(L, theme, g) {
  const lay = layoutFor(g);
  const accent = typeof L.color === 'string' && HEX.test(L.color) ? `;--accent:${L.color}` : '';
  const style = `left:${mm(g.x)};top:${mm(g.y)};width:${mm(g.w)};height:${mm(g.h)};--base:${baseSize(g).toFixed(2)}pt;--safe:${mm(g.safe)}${accent}`;
  const b = g.bleed;
  const decor = theme.decor ? theme.decor({ w: g.w, h: g.h, lay, safe: g.safe, round: g.shape === 'round' }) : '';
  return `<div class="lb theme-${theme.id} lay-${lay}${g.shape === 'round' ? ' is-round' : ''}" data-key="${g.key}"${attrLang(L.lang)} style="${style}">
<div class="lb-paper" style="inset:${mm(-b.t)} ${mm(-b.r)} ${mm(-b.b)} ${mm(-b.l)}"></div>
${decor ? `<svg class="lb-decor" viewBox="0 0 ${g.w} ${g.h}" preserveAspectRatio="none" aria-hidden="true">${decor}</svg>` : ''}
<div class="lb-safe">${labelInner(L, lay)}</div>
</div>`;
}

/** Safe area inside a sheet label: away from the die-cut, so printer drift does not clip text. */
const sheetSafe = (s) => (s.shape === 'round' ? 0 : Math.min(8, Math.max(1.8, Math.min(s.w, s.h) * 0.06)));

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d5cd;min-height:100vh;display:flex;flex-direction:column;align-items:center;gap:32px;padding:32px 16px;font-family:system-ui,sans-serif}
.page{position:relative;flex:none;width:var(--pw);height:var(--ph);background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.16)}
.cut{position:absolute;border:.2mm solid rgba(0,0,0,.14);pointer-events:none}
.lb{position:absolute;font-size:calc(var(--base) * var(--s, 1));line-height:1.22;overflow-wrap:break-word;hyphens:auto}
.lb-paper{position:absolute;z-index:0}
.lb.is-round .lb-paper{border-radius:50%}
.lb-decor{position:absolute;inset:0;width:100%;height:100%;z-index:1;overflow:visible}
.lb-safe{position:absolute;inset:var(--safe);z-index:2;overflow:hidden;display:grid;min-width:0}
.lb-head,.lb-body,.lb-foot,.lb-net{min-width:0}
.lb-body{min-height:0;overflow:hidden;padding-bottom:.18em}
.lb-brand{font-size:.78em;letter-spacing:.06em}
.lb-name{font-size:2.05em;line-height:1;font-weight:700}
.lb-variant{font-size:1.02em;margin-top:.18em}
.lb-alt{opacity:.86}
.lb-alt-name{font-size:.8em;margin-top:.15em}
.lb-body{font-size:.8em}
.lb-body>*+*{margin-top:.28em}
.lb-k{font-weight:700}
.lb-ingr strong,.lb-contains strong{font-weight:800}
.lb-details{display:flex;flex-wrap:wrap;gap:.1em .9em}
.lb-details div{display:flex;gap:.35em}
.lb-details dt{font-weight:700}
.lb-foot{font-size:.8em}
.lb-meta{display:flex;flex-wrap:wrap;gap:0 .9em}
.lb-meta div{display:block}
.lb-meta dt,.lb-meta dd{display:inline}
.lb-meta dd{margin-inline-start:.3em;white-space:nowrap}
.no-brand .lb-brand{display:none}
.fit-note{position:sticky;top:0;z-index:9;align-self:stretch;margin:-32px -16px 0;padding:10px 16px;background:#7a1d1d;color:#fff;font:500 14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}
.lb-meta dt{font-weight:700}
.lb-addr{margin-top:.15em}
.lb-claims{list-style:none;display:flex;flex-wrap:wrap;gap:.25em;margin-top:.3em}
.lb-claims li{border:.12em solid currentColor;border-radius:1em;padding:0 .5em;font-size:.9em;font-weight:700}
.lb-net{align-self:end;justify-self:end;text-align:end;white-space:nowrap;line-height:1}
.lb-net .lb-k{display:block;font-size:.62em;letter-spacing:.08em;text-transform:uppercase}
.lb-net b{font-size:1.15em}
.no-desc .lb-desc{display:none}
/* Card: name on top, text below, the net amount in the bottom corner. */
.lay-card .lb-safe{grid-template-columns:1fr auto;grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"head head" "body body" "foot net";column-gap:.6em;row-gap:.35em}
.lay-card .lb-head{grid-area:head}.lay-card .lb-body{grid-area:body}.lay-card .lb-foot{grid-area:foot;align-self:end}.lay-card .lb-net{grid-area:net}
/* Wide strip: name and net on the left, the text on the right. */
.lay-wide .lb-safe{grid-template-columns:minmax(0,38fr) minmax(0,62fr);grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"head body" "net foot";column-gap:.9em;row-gap:.25em}
.lay-wide .lb-head{grid-area:head;align-self:center}.lay-wide .lb-body{grid-area:body}.lay-wide .lb-foot{grid-area:foot}.lay-wide .lb-net{grid-area:net;justify-self:start;text-align:start}
.lay-wide .lb-name{font-size:1.7em}
/* Tall page: everything stacked and centred, large type. */
.lay-tall .lb-safe{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"head" "body" "net" "foot";row-gap:1.2em;text-align:center;justify-items:center}
.lay-tall .lb-head{grid-area:head;padding-top:6%}.lay-tall .lb-body{grid-area:body;max-width:34em;align-self:center}.lay-tall .lb-foot{grid-area:foot}.lay-tall .lb-net{grid-area:net;justify-self:center;text-align:center}
.lay-tall .lb-name{font-size:4.2em}.lay-tall .lb-variant{font-size:1.6em}.lay-tall .lb-body{font-size:1em}
.lay-tall .lb-meta,.lay-tall .lb-claims,.lay-tall .lb-details{justify-content:center}
/* Round lid: name, variant, net and date only. The full text goes on the jar label. */
.lay-round .lb-safe{inset:16% 13%;grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto auto;grid-template-areas:"head" "net" "foot";text-align:center;justify-items:center;row-gap:.25em}
.lay-round .lb-head{grid-area:head;align-self:center}.lay-round .lb-net{grid-area:net;justify-self:center;text-align:center}.lay-round .lb-foot{grid-area:foot;font-size:.92em}
.lay-round .lb-body,.lay-round .lb-addr,.lay-round .lb-claims,.lay-round .lb-alt-name,.lay-round .lb-m-made{display:none}
.lay-round .lb-name{font-size:1.9em}
.lay-round .lb-meta{justify-content:center;flex-direction:column;align-items:center}
.lay-round .lb-net .lb-k{display:none}
.lay-round .lb-net b{font-size:1em}
/* Single labels with bleed: trim and safe guides on screen only. */
.guide{position:absolute;pointer-events:none;z-index:5}
.guide-trim{border:.15mm solid #00a3d9}
.guide-safe{border:.15mm dashed #e4007c}
.is-round-guide{border-radius:50%}
/* Preview: one label per theme, shown large. */
.previews{display:flex;flex-wrap:wrap;gap:40px;justify-content:center;align-items:flex-start}
.preview{display:flex;flex-direction:column;align-items:center;gap:14px}
.preview-stage{position:relative}
.preview-inner{position:absolute;left:0;top:0;transform:scale(var(--zoom,2.2));transform-origin:0 0}
.preview figcaption{font:500 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
.preview .lb{box-shadow:0 1px 1px rgba(0,0,0,.08),0 6px 16px rgba(0,0,0,.14)}
.preview .lb.is-round{border-radius:50%}
/* Test page */
.t-outline{position:absolute;border:.25mm solid #222;display:grid;place-items:center;font:600 3mm/1 ui-monospace,Menlo,monospace;color:#888}
.t-outline::before,.t-outline::after{content:"";position:absolute;left:50%;top:50%;background:#222}
.t-outline::before{width:4mm;height:.2mm;margin:-.1mm 0 0 -2mm}
.t-outline::after{width:.2mm;height:4mm;margin:-2mm 0 0 -.1mm}
.t-outline span{transform:translateY(3.5mm)}
.t-note{position:absolute;left:12mm;right:12mm;background:rgba(255,255,255,.94);font:7pt/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#222;text-align:center;padding:0 10mm}
.t-note b{font-weight:700}
.t-tick{position:absolute;background:#222}
@media print{
  html,body{width:var(--pw)}
  body{background:none;padding:0;display:block;min-height:0}
  .page{box-shadow:none;break-after:page}
  .page:last-child{break-after:auto}
  .cut{display:none}
  .fit-note{display:none}
  .guide{display:none}
  .print-guides .guide{display:block}
}`;

// The smallest text the fit script allows, in points. Information text (ingredients,
// dates, the address) may not go below MIN_PT; the small decoration words (the maker
// name above the product, "Net" in a stamp) may not go below MIN_DECOR_PT. A label
// that cannot fit above these sizes is marked "overflow" and a note shows on screen.
export const MIN_PT = 4.5;
export const MIN_DECOR_PT = 3.6;
const px = (pt) => Math.round((pt / 0.75 - 0.01) * 100) / 100;

// Fit each distinct label once, then copy the result to its twins.
const FIT_SCRIPT = `(function(){var MIN_PX=${px(MIN_PT)},MIN_DECOR_PX=${px(MIN_DECOR_PT)};
function bad(l){var s=l.querySelector('.lb-safe'),t=1.5,b=l.querySelector('.lb-body'),n=l.querySelector('.lb-name');
if(b&&b.offsetParent&&b.scrollHeight>b.clientHeight+1)return true;if(n&&n.scrollWidth>n.clientWidth+1)return true;
for(var i=0;i<s.children.length;i++){var c=s.children[i];if(!c.offsetParent)continue;if(c.offsetTop+c.offsetHeight>s.clientHeight+t||c.offsetLeft+c.offsetWidth>s.clientWidth+t||c.offsetLeft<-t||c.offsetTop<-t)return true;}return tiny(s);}
function tiny(s){var m=1e9,d=1e9,all=s.querySelectorAll('*');for(var i=0;i<all.length;i++){var e=all[i],txt=false;if(!e.offsetParent)continue;
for(var j=0;j<e.childNodes.length;j++){var n=e.childNodes[j];if(n.nodeType===3&&n.textContent.trim()){txt=true;break;}}if(!txt)continue;
var px=parseFloat(getComputedStyle(e).fontSize);if(e.closest('.lb-brand')||e.closest('.lb-net .lb-k'))d=Math.min(d,px);else m=Math.min(m,px);}
return m<MIN_PX||d<MIN_DECOR_PX;}
function tryFit(l){for(var s=1;s>=0.775;s=Math.round((s-0.025)*1000)/1000){l.style.setProperty('--s',String(s));if(!bad(l))return s;}return 0;}
function shown(l,c){var e=l.querySelector(c);return e&&e.offsetParent;}
function fit(){var done={},fails=0;document.querySelectorAll('.lb').forEach(function(l){var k=l.getAttribute('data-key');var r=done[k];
if(!r){l.classList.remove('no-desc','no-brand');var s=tryFit(l),drop=0;
if(!s&&shown(l,'.lb-desc')){l.classList.add('no-desc');drop=1;s=tryFit(l);}
if(!s&&shown(l,'.lb-brand')&&(shown(l,'.lb-addr')||l.classList.contains('is-round'))){l.classList.add('no-brand');drop|=2;s=tryFit(l);}
r=done[k]={s:s||0.775,drop:drop,ok:!!s};if(!s)fails++;}
l.style.setProperty('--s',String(r.s));l.classList.toggle('no-desc',!!(r.drop&1));l.classList.toggle('no-brand',!!(r.drop&2));l.setAttribute('data-scale',String(r.s));l.setAttribute('data-fit',r.ok?'ok':'overflow');});
document.documentElement.setAttribute('data-fit',fails?'overflow':'ok');
var n=document.querySelector('.fit-note');if(fails&&!n){n=document.createElement('p');n.className='fit-note';n.setAttribute('role','alert');
n.textContent='Some text does not fit these labels. Shorten it, or pick a bigger label with --sheet. This note does not print.';document.body.insertBefore(n,document.body.firstChild);}
if(!fails&&n)n.remove();}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

function document_({ title, lang, themes, pw, ph, body, webfonts, cls = '', script = true }) {
  return `<!doctype html>
<html lang="${esc(lang || 'en')}" dir="${langDir(lang)}" data-fit="${script ? 'pending' : 'ok'}"${cls ? ` class="${cls}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="label-md">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${mm(pw)} ${mm(ph)};margin:0}
:root{--pw:${mm(pw)};--ph:${mm(ph)}}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
${script ? `<script>${FIT_SCRIPT}</script>` : ''}
</body>
</html>
`;
}

/** Parse "--nudge 0.5,-1" into { x, y } mm. */
export function parseNudge(text) {
  if (text === undefined || text === null || text === '') return { x: 0, y: 0 };
  const m = String(text).trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) throw new Error(`nudge "${text}" must be two numbers in mm, such as 0.5,-1`);
  const [x, y] = [Number(m[1]), Number(m[2])];
  if (Math.abs(x) > 10 || Math.abs(y) > 10) throw new Error('nudge must be within 10 mm each way');
  return { x, y };
}

/** Plan which label goes in which slot: returns pages, each a list of { label, key, index }. */
export function plan(labels, sheet, { count, start = 1 } = {}) {
  const per = perSheet(sheet);
  const skip = Math.max(0, Math.min(per - 1, (start || 1) - 1));
  const n = counts(labels, { count, room: per - skip });
  const seq = [];
  labels.forEach((l, i) => {
    for (let c = 0; c < n[i]; c++) seq.push(i);
  });
  if (!seq.length) throw new Error('nothing to print: every count is 0');
  const pages = [];
  seq.forEach((li, j) => {
    const pos = skip + j;
    const p = Math.floor(pos / per);
    (pages[p] ||= []).push({ label: labels[li], key: li, index: pos % per });
  });
  return pages;
}

/** Labels on a sticker sheet. Returns the HTML; `info` gets the page and label counts. */
export function renderSheet(doc, { theme, sheet, variants, count, start, nudge, webfonts = true, info = {} } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const s = pickSheet(sheet || doc.sheet || DEFAULT_SHEET);
  const n = typeof nudge === 'object' && nudge ? nudge : parseNudge(nudge);
  const labels = expand(doc, variants);
  const pages = plan(labels, s, { count, start });
  const gap = gaps(s);
  const safe = sheetSafe(s);
  const edge = 1.5;
  const body = pages
    .map((list) => {
      const cuts = Array.from({ length: perSheet(s) }, (_, i) => {
        const { x, y } = slot(s, i);
        return `<div class="cut" style="left:${mm(x)};top:${mm(y)};width:${mm(s.w)};height:${mm(s.h)};border-radius:${mm(s.radius)}"></div>`;
      }).join('');
      const items = list
        .map(({ label, key, index }) => {
          const { x, y, col, row } = slot(s, index);
          // The paper colour runs half way into each gap, and a little past the outer labels.
          const side = (g, outer) => (outer ? edge : Math.min(edge, g / 2));
          const bleed =
            s.shape === 'round'
              ? { t: Math.min(edge, gap.y / 2 || edge), r: Math.min(edge, gap.x / 2 || edge), b: Math.min(edge, gap.y / 2 || edge), l: Math.min(edge, gap.x / 2 || edge) }
              : { t: side(gap.y, row === 0), b: side(gap.y, row === s.rows - 1), l: side(gap.x, col === 0), r: side(gap.x, col === s.cols - 1) };
          return labelHtml(label, t, { x: x + n.x, y: y + n.y, w: s.w, h: s.h, shape: s.shape, safe, bleed, key });
        })
        .join('\n');
      return `<section class="page sheet">${cuts}\n${items}</section>`;
    })
    .join('\n');
  info.pages = pages.length;
  info.labels = pages.reduce((a, p) => a + p.length, 0);
  info.sheet = s;
  info.theme = t.id;
  return document_({ title: `${doc.product} · ${s.name}`, lang: doc.lang, themes: [t], pw: s.page.w, ph: s.page.h, body, webfonts });
}

/** One label per page, with bleed on every side, for print shops and cutting machines. */
export function renderSingle(doc, { theme, size, variants, guides = false, webfonts = true, info = {} } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  if (!size || !size.w) throw new Error('a single label needs a size, such as 90x55 or round-50');
  const labels = expand(doc, variants);
  const pw = size.w + 2 * BLEED;
  const ph = size.h + 2 * BLEED;
  const round = size.shape === 'round';
  const safe = round ? 0 : SAFE;
  const b = { t: BLEED, r: BLEED, b: BLEED, l: BLEED };
  const body = labels
    .map((label, key) => {
      const lb = labelHtml(label, t, { x: BLEED, y: BLEED, w: size.w, h: size.h, shape: size.shape, safe, bleed: b, key });
      const r = round ? ' is-round-guide' : '';
      const g = `<div class="guide guide-trim${r}" style="left:${mm(BLEED)};top:${mm(BLEED)};width:${mm(size.w)};height:${mm(size.h)}"></div>` +
        (round ? '' : `<div class="guide guide-safe" style="left:${mm(BLEED + SAFE)};top:${mm(BLEED + SAFE)};width:${mm(size.w - 2 * SAFE)};height:${mm(size.h - 2 * SAFE)}"></div>`);
      return `<section class="page single">${lb}${g}</section>`;
    })
    .join('\n');
  info.pages = labels.length;
  info.labels = labels.length;
  info.theme = t.id;
  return document_({ title: `${doc.product} · single label`, lang: doc.lang, themes: [t], pw, ph, body, webfonts, cls: guides ? 'print-guides' : '' });
}

/** The alignment test page: the outline of every label, numbered, with a ruler at the edges. */
export function renderTest(sheetId, { nudge } = {}) {
  const s = pickSheet(sheetId || DEFAULT_SHEET);
  const n = typeof nudge === 'object' && nudge ? nudge : parseNudge(nudge);
  const outlines = Array.from({ length: perSheet(s) }, (_, i) => {
    const { x, y } = slot(s, i);
    return `<div class="t-outline" style="left:${mm(x + n.x)};top:${mm(y + n.y)};width:${mm(s.w)};height:${mm(s.h)};border-radius:${mm(s.radius)}"><span>${i + 1}</span></div>`;
  }).join('');
  const ticks = [];
  for (let v = 10; v < s.page.w; v += 10) ticks.push(`<div class="t-tick" style="left:${mm(v)};top:0;width:.2mm;height:${v % 50 ? '2mm' : '4mm'}"></div>`);
  for (let v = 10; v < s.page.h; v += 10) ticks.push(`<div class="t-tick" style="top:${mm(v)};left:0;height:.2mm;width:${v % 50 ? '2mm' : '4mm'}"></div>`);
  const nudgeText = n.x || n.y ? ` Nudge applied: ${n.x} mm across, ${n.y} mm down.` : '';
  const title = `<p><b>label-md alignment test · ${esc(s.name)}</b> · ${esc(s.note)}</p>`;
  const how = `<p>Print on plain paper at 100% (no "fit to page"). Lay it on a sticker sheet and hold both up to a window.
Each outline should sit on a label edge.${esc(nudgeText)} If the lines sit 1 mm too low, render with <b>--nudge 0,-1</b>; 1 mm too far right, <b>--nudge -1,0</b>.</p>`;
  // Where the note goes: the title in the top margin (below the 4 mm ruler
  // ticks) and the instructions in the bottom margin when both have room; else
  // in the middle of the page, which only full-page sheets reach.
  const bottom = s.page.h - (s.top + (s.rows - 1) * s.pitchY + s.h);
  const note = (style, html) => `<div class="t-note" style="${style}">${html}</div>`;
  let notes;
  if (s.top >= 8 && bottom >= 8) notes = note(`top:${mm(4.4)}`, title) + note(`top:${mm(s.page.h - bottom + 1.2)}`, how);
  else if (s.top >= 14.5) notes = note(`top:${mm(4.4)}`, title + how);
  else notes = note(`top:${mm(s.page.h / 2 - 12)}`, title + how);
  const body = `<section class="page test">${outlines}${ticks.join('')}${notes}</section>`;
  return document_({ title: `Alignment test · ${s.name}`, lang: 'en', themes: [], pw: s.page.w, ph: s.page.h, body, webfonts: false, script: false });
}

/** One label in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS.slice(0, 3), sheet, size, variants, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  const s = size || pickSheet(sheet || doc.sheet || DEFAULT_SHEET);
  const label = expand(doc, variants)[0];
  const zoom = Math.max(1, Math.min(2.6, 150 / s.w));
  const safe = s.shape === 'round' ? 0 : size ? SAFE : sheetSafe(s);
  const none = { t: 0, r: 0, b: 0, l: 0 };
  const figs = list
    .map((t, i) => {
      const lb = labelHtml(label, t, { x: 0, y: 0, w: s.w, h: s.h, shape: s.shape, safe, bleed: none, key: `p${i}` });
      // Scale with a transform, not zoom, so the fit script measures the real label.
      const z = zoom.toFixed(2);
      return `<figure class="preview"><div class="preview-stage" style="--zoom:${z};width:calc(${mm(s.w)} * ${z});height:calc(${mm(s.h)} * ${z})"><div class="preview-inner" style="width:${mm(s.w)};height:${mm(s.h)}">${lb}</div></div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
    })
    .join('\n');
  return document_({ title: `${doc.product} · theme preview`, lang: doc.lang, themes: list, pw: 210, ph: 297, body: `<div class="previews">${figs}</div>`, webfonts });
}

// Validate a label document. Zero dependencies: this mirrors schema/label-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { SHEET_IDS } from './sheets.mjs';
import { charCount, parseCsv, WORD_KEYS } from './text.mjs';

// Text fields a label and a variant share, with their limits in characters.
export const LIMITS = {
  product: 60,
  variant: 60,
  description: 240,
  ingredients: 600,
  care: 240,
  net: 24,
  batch: 24,
  made: 24,
  best_before: 24,
};
export const REQUIRED = ['product'];
export const MAKER_LIMITS = { name: 60, address: 160, contact: 80 };
export const LIST_LIMITS = { allergens: [16, 40], claims: [4, 32] };
export const MAX_VARIANTS = 60;
export const MAX_COUNT = 999;
export const MAX_DETAILS = 4;
const TOP = ['$schema', ...Object.keys(LIMITS), 'allergens', 'claims', 'details', 'color', 'maker', 'translation', 'words', 'variants', 'theme', 'sheet', 'lang'];
const VARIANT = [...Object.keys(LIMITS), 'allergens', 'claims', 'details', 'color', 'count', 'translation'];
const TRANSLATION = ['lang', 'product', 'variant', 'description', 'ingredients', 'care'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const HEX = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
// Words that make a legal or health claim. The engine never adds them; when the
// user's own text holds one outside "claims", validate asks them to check it.
const CLAIM_WORDS = /\b(organic|bio|biológico|vegan|gluten[- ]free|sugar[- ]free|dairy[- ]free|100% natural|all[- ]natural|non[- ]gmo|cures?|heals?|antibacterial|hypoallergenic|certified)\b/iu;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one JSON object'], warnings };

  for (const key of Object.keys(doc)) {
    if (!TOP.includes(key)) errors.push(`unknown field "${key}" (allowed: ${TOP.slice(1).join(', ')})`);
  }
  if (typeof doc.product !== 'string' || doc.product.trim() === '') errors.push('"product" is required and must be non-empty text');
  for (const key of ['$schema', 'theme', 'sheet', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  checkLabel(doc, '', errors, warnings);

  if (doc.maker !== undefined) {
    if (!isObj(doc.maker)) errors.push('"maker" must be an object: { "name", "address", "contact" }');
    else {
      for (const key of Object.keys(doc.maker)) if (!(key in MAKER_LIMITS)) errors.push(`unknown field "maker.${key}" (allowed: name, address, contact)`);
      for (const [key, max] of Object.entries(MAKER_LIMITS)) checkText(doc.maker[key], `maker.${key}`, max, errors);
    }
  }
  if (!doc.maker?.name) warnings.push('no "maker.name": most food and cosmetic labels must name the maker and an address. Ask the user for them.');

  if (doc.words !== undefined) {
    if (!isObj(doc.words)) errors.push(`"words" must be an object with any of: ${WORD_KEYS.join(', ')}`);
    else {
      for (const key of Object.keys(doc.words)) {
        if (!WORD_KEYS.includes(key)) errors.push(`unknown field "words.${key}" (allowed: ${WORD_KEYS.join(', ')})`);
        else checkText(doc.words[key], `words.${key}`, 40, errors);
      }
    }
  }

  if (doc.variants !== undefined) {
    if (!Array.isArray(doc.variants)) errors.push('"variants" must be a list of objects');
    else {
      if (doc.variants.length > MAX_VARIANTS) errors.push(`"variants" has ${doc.variants.length} items; the limit is ${MAX_VARIANTS}`);
      doc.variants.forEach((v, i) => {
        const at = `variants[${i}]`;
        if (!isObj(v)) return void errors.push(`"${at}" must be an object`);
        for (const key of Object.keys(v)) if (!VARIANT.includes(key)) errors.push(`unknown field "${at}.${key}" (allowed: ${VARIANT.join(', ')})`);
        checkLabel(v, `${at}.`, errors, warnings);
        if (v.count !== undefined && !(Number.isInteger(v.count) && v.count >= 0 && v.count <= MAX_COUNT)) {
          errors.push(`"${at}.count" must be a whole number from 0 to ${MAX_COUNT}`);
        }
      });
    }
  }

  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.sheet === 'string' && !SHEET_IDS.includes(doc.sheet)) errors.push(`"sheet" is "${doc.sheet}"; use one of: ${SHEET_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-PT" or "ar"`);
  return { errors, warnings };
}

function checkText(value, at, max, errors) {
  if (value === undefined) return;
  if (typeof value !== 'string') errors.push(`"${at}" must be text`);
  else if (charCount(value) > max) errors.push(`"${at}" has ${charCount(value)} characters; the limit is ${max}`);
}

/** Fields that a label and a variant share. `at` prefixes the field names in messages. */
function checkLabel(obj, at, errors, warnings) {
  for (const [key, max] of Object.entries(LIMITS)) checkText(obj[key], at + key, max, errors);
  for (const [key, [items, max]] of Object.entries(LIST_LIMITS)) {
    const list = obj[key];
    if (list === undefined) continue;
    if (!Array.isArray(list)) errors.push(`"${at}${key}" must be a list of text, such as ["milk", "almonds"]`);
    else {
      if (list.length > items) errors.push(`"${at}${key}" has ${list.length} items; the limit is ${items}`);
      list.forEach((v, i) => checkText(v, `${at}${key}[${i}]`, max, errors));
    }
  }
  if (obj.details !== undefined) {
    if (!Array.isArray(obj.details)) errors.push(`"${at}details" must be a list of { "label", "value" } pairs`);
    else {
      if (obj.details.length > MAX_DETAILS) errors.push(`"${at}details" has ${obj.details.length} items; the limit is ${MAX_DETAILS}`);
      obj.details.forEach((d, i) => {
        if (!isObj(d) || typeof d.label !== 'string' || typeof d.value !== 'string') return void errors.push(`"${at}details[${i}]" must be { "label": text, "value": text }`);
        for (const key of Object.keys(d)) if (!['label', 'value'].includes(key)) errors.push(`unknown field "${at}details[${i}].${key}" (allowed: label, value)`);
        checkText(d.label, `${at}details[${i}].label`, 24, errors);
        checkText(d.value, `${at}details[${i}].value`, 40, errors);
      });
    }
  }
  if (obj.color !== undefined && !(typeof obj.color === 'string' && HEX.test(obj.color))) {
    errors.push(`"${at}color" must be a hex colour such as "#8a1c2b"`);
  }
  if (obj.translation !== undefined) {
    const t = obj.translation;
    if (!isObj(t)) errors.push(`"${at}translation" must be an object`);
    else {
      for (const key of Object.keys(t)) if (!TRANSLATION.includes(key)) errors.push(`unknown field "${at}translation.${key}" (allowed: ${TRANSLATION.join(', ')})`);
      for (const key of TRANSLATION.slice(1)) checkText(t[key], `${at}translation.${key}`, LIMITS[key], errors);
      if (t.lang !== undefined && !(typeof t.lang === 'string' && LANG.test(t.lang))) errors.push(`"${at}translation.lang" must be a language tag such as "pt"`);
      if (!at && !t.lang) errors.push('"translation.lang" is required: the language of the second text, such as "pt"');
    }
  }
  for (const key of ['product', 'variant', 'description', 'care']) {
    const m = typeof obj[key] === 'string' && obj[key].match(CLAIM_WORDS);
    if (m) warnings.push(`"${at}${key}" says "${m[0]}". That can be a legal claim. Keep it only if the user can back it up, or move it to "claims".`);
  }
}

// CSV columns and the variant field each one fills.
export const CSV_COLUMNS = [...Object.keys(LIMITS), 'allergens', 'claims', 'color', 'count'];

/**
 * Turn CSV text into variants. The first row names the columns. List columns
 * (allergens, claims) split on ";". Throws with the row number on bad input.
 */
export function csvToVariants(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error('CSV: needs a header row and at least one data row');
  const head = rows[0].map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'));
  for (const h of head) if (!CSV_COLUMNS.includes(h)) throw new Error(`CSV: unknown column "${h}" (allowed: ${CSV_COLUMNS.join(', ')})`);
  return rows.slice(1).map((cells, r) => {
    if (cells.length > head.length) throw new Error(`CSV row ${r + 2}: ${cells.length} cells but only ${head.length} columns`);
    const v = {};
    head.forEach((h, i) => {
      const cell = (cells[i] ?? '').trim();
      if (cell === '') return;
      if (h === 'allergens' || h === 'claims') v[h] = cell.split(';').map((s) => s.trim()).filter(Boolean);
      else if (h === 'count') {
        if (!/^\d+$/.test(cell)) throw new Error(`CSV row ${r + 2}: count "${cell}" must be a whole number`);
        v.count = Number(cell);
      } else v[h] = cell;
    });
    return v;
  });
}

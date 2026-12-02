// Text helpers: HTML escaping, text direction, allergen marking, the words a
// label prints next to the data ("Ingredients", "Best before"), and CSV.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(baseLang(lang)) ? 'rtl' : 'ltr';
}

const baseLang = (lang) => String(lang ?? '').toLowerCase().split('-')[0];

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Escape the ingredients and wrap each allergen in <strong>, as food labels do.
 * Matches whole words only, in any case, in any script.
 */
export function markAllergens(text, allergens = []) {
  const list = [...new Set(allergens.map((a) => String(a).trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!list.length) return esc(text);
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${list.map(reEscape).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  return String(text ?? '')
    .split(re)
    .map((part, i) => (i % 2 ? `<strong>${esc(part)}</strong>` : esc(part)))
    .join('');
}

// The words a label prints next to the data. Users can override any of them
// with the "words" field. Keys match the field names.
export const WORDS = {
  en: { ingredients: 'Ingredients', contains: 'Contains', net: 'Net', batch: 'Batch', made: 'Made', best_before: 'Best before', made_by: 'Made by' },
  pt: { ingredients: 'Ingredientes', contains: 'Contém', net: 'Peso líquido', batch: 'Lote', made: 'Produzido', best_before: 'Consumir de preferência antes de', made_by: 'Produzido por' },
  es: { ingredients: 'Ingredientes', contains: 'Contiene', net: 'Peso neto', batch: 'Lote', made: 'Elaborado', best_before: 'Consumir preferentemente antes de', made_by: 'Elaborado por' },
  fr: { ingredients: 'Ingrédients', contains: 'Contient', net: 'Poids net', batch: 'Lot', made: 'Fabriqué le', best_before: 'À consommer de préférence avant', made_by: 'Fabriqué par' },
  de: { ingredients: 'Zutaten', contains: 'Enthält', net: 'Inhalt', batch: 'Charge', made: 'Hergestellt', best_before: 'Mindestens haltbar bis', made_by: 'Hergestellt von' },
  it: { ingredients: 'Ingredienti', contains: 'Contiene', net: 'Peso netto', batch: 'Lotto', made: 'Prodotto il', best_before: 'Da consumarsi preferibilmente entro', made_by: 'Prodotto da' },
  nl: { ingredients: 'Ingrediënten', contains: 'Bevat', net: 'Netto', batch: 'Partij', made: 'Gemaakt', best_before: 'Ten minste houdbaar tot', made_by: 'Gemaakt door' },
  ar: { ingredients: 'المكونات', contains: 'يحتوي على', net: 'الوزن الصافي', batch: 'رقم التشغيلة', made: 'تاريخ الإنتاج', best_before: 'يفضل استهلاكه قبل', made_by: 'من إنتاج' },
  he: { ingredients: 'רכיבים', contains: 'מכיל', net: 'משקל נטו', batch: 'אצווה', made: 'תאריך ייצור', best_before: 'מומלץ לצריכה עד', made_by: 'יוצר על ידי' },
  ja: { ingredients: '原材料名', contains: 'アレルゲン', net: '内容量', batch: 'ロット', made: '製造日', best_before: '賞味期限', made_by: '製造者' },
  uk: { ingredients: 'Склад', contains: 'Містить', net: 'Маса нетто', batch: 'Партія', made: 'Виготовлено', best_before: 'Найкраще до', made_by: 'Виробник' },
};
export const WORD_KEYS = Object.keys(WORDS.en);

/** The words for a language, with the user's overrides on top. */
export function wordsFor(lang, overrides = {}) {
  return { ...WORDS.en, ...(WORDS[baseLang(lang)] || {}), ...overrides };
}

/**
 * Parse CSV text (RFC 4180: quotes, doubled quotes, newlines in quotes).
 * Returns an array of rows, each an array of strings. Blank lines are skipped.
 */
export function parseCsv(text) {
  const raw = String(text ?? '');
  const src = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some((v) => v.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (quoted) throw new Error('CSV: a quoted cell is never closed');
  row.push(cell);
  if (row.some((v) => v.trim() !== '')) rows.push(row);
  return rows;
}

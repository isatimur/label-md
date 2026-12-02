// Sticker sheets. Every size is in millimetres, from the maker's published template.
//   page      the paper size
//   label     one label: w × h, or a diameter for round labels
//   cols×rows the grid
//   top/left  the page margin to the first label's top-left corner
//   pitchX/Y  the distance from one label's left (top) edge to the next one's
//   radius    the corner radius of the label (outline only)
// The gap between labels is pitch minus label size. A test checks that each
// grid adds up to its page, so a typo cannot slip in.
//
// Sheets differ between brands and even between batches. Users must check the
// code printed on their pack, and print the alignment test page first.

const IN = 25.4;
const A4 = { w: 210, h: 297, label: 'A4' };
const LETTER = { w: 8.5 * IN, h: 11 * IN, label: 'US Letter' };

export const SHEETS = {
  l7160: {
    name: 'Avery L7160',
    note: 'A4, 21 labels, 63.5 × 38.1 mm, 3 × 7. Same layout: J8160, L7560.',
    page: A4,
    shape: 'rect',
    w: 63.5,
    h: 38.1,
    cols: 3,
    rows: 7,
    top: 15.15,
    left: 7.21,
    pitchX: 66.04,
    pitchY: 38.1,
    radius: 1.5,
  },
  l7163: {
    name: 'Avery L7163',
    note: 'A4, 14 labels, 99.1 × 38.1 mm, 2 × 7. Same layout: J8163, L7563.',
    page: A4,
    shape: 'rect',
    w: 99.1,
    h: 38.1,
    cols: 2,
    rows: 7,
    top: 15.15,
    left: 4.65,
    pitchX: 101.6,
    pitchY: 38.1,
    radius: 1.5,
  },
  5160: {
    name: 'Avery 5160',
    note: 'US Letter, 30 labels, 2 5/8 × 1 in (66.7 × 25.4 mm), 3 × 10. Same layout: 5260, 8160.',
    page: LETTER,
    shape: 'rect',
    w: 2.625 * IN,
    h: 1 * IN,
    cols: 3,
    rows: 10,
    top: 0.5 * IN,
    left: 0.1875 * IN,
    pitchX: 2.75 * IN,
    pitchY: 1 * IN,
    radius: 1.6,
  },
  'round-40': {
    name: 'Round 40 mm',
    note: 'A4, 24 round labels, 40 mm across, 4 × 6, 5 mm gaps. The common 24-up layout (for example OnlineLabels EU30109).',
    page: A4,
    shape: 'round',
    w: 40,
    h: 40,
    cols: 4,
    rows: 6,
    top: 16,
    left: 17.5,
    pitchX: 45,
    pitchY: 45,
    radius: 20,
  },
  l7167: {
    name: 'Avery L7167',
    note: 'A4, one full-page label, 199.6 × 289.1 mm.',
    page: A4,
    shape: 'rect',
    w: 199.6,
    h: 289.1,
    cols: 1,
    rows: 1,
    top: 3.95,
    left: 5.2,
    pitchX: 199.6,
    pitchY: 289.1,
    radius: 1.5,
  },
  5165: {
    name: 'Avery 5165',
    note: 'US Letter, one full-sheet label, 8 1/2 × 11 in.',
    page: LETTER,
    shape: 'rect',
    w: 8.5 * IN,
    h: 11 * IN,
    cols: 1,
    rows: 1,
    top: 0,
    left: 0,
    pitchX: 8.5 * IN,
    pitchY: 11 * IN,
    radius: 0,
  },
};

// Listed in this order (Object.keys would put the all-digit ids first).
export const SHEET_IDS = ['l7160', 'l7163', 'round-40', 'l7167', '5160', '5165'];
export const DEFAULT_SHEET = 'l7160';

/** Labels per sheet. */
export const perSheet = (s) => s.cols * s.rows;

/** The top-left corner of label i (0-based, row by row), in mm. */
export function slot(s, i) {
  const col = i % s.cols;
  const row = Math.floor(i / s.cols) % s.rows;
  return { x: s.left + col * s.pitchX, y: s.top + row * s.pitchY, col, row };
}

/** The gaps between labels across and down, in mm. */
export function gaps(s) {
  return { x: s.cols > 1 ? s.pitchX - s.w : 0, y: s.rows > 1 ? s.pitchY - s.h : 0 };
}

/**
 * Parse a single-label size: "90x55" (mm), "3x2in", or "round-50" / "50round".
 * Returns { w, h, shape } in mm, or null when the text is not a size.
 */
export function parseSize(text) {
  const t = String(text ?? '').trim().toLowerCase().replace(/\s+/g, '');
  let m = t.match(/^(?:round-?(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)-?round)(mm|in)?$/);
  if (m) {
    const d = Number(m[1] || m[2]) * (m[3] === 'in' ? IN : 1);
    return d >= 15 && d <= 300 ? { w: d, h: d, shape: 'round' } : null;
  }
  m = t.match(/^(\d+(?:\.\d+)?)[x×](\d+(?:\.\d+)?)(mm|in)?$/);
  if (!m) return null;
  const k = m[3] === 'in' ? IN : 1;
  const w = Number(m[1]) * k;
  const h = Number(m[2]) * k;
  return w >= 15 && h >= 15 && w <= 500 && h <= 500 ? { w, h, shape: 'rect' } : null;
}

// A single label prints on a page the size of the label plus bleed on every side.
export const BLEED = 3;
export const SAFE = 3;

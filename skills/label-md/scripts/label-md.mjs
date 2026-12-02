#!/usr/bin/env node
// label-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, csvToVariants, MAX_COUNT } from './lib/validate.mjs';
import { renderSheet, renderSingle, renderTest, renderPreview, parseNudge } from './lib/render.mjs';
import { SHEETS, SHEET_IDS, DEFAULT_SHEET, perSheet, parseSize } from './lib/sheets.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `label-md ${VERSION}: product labels laid out on standard sticker sheets

Usage:
  label-md validate  <label.json> [--csv variants.csv]
  label-md render    <label.json> [--theme <id>] [--sheet <id>] [--csv variants.csv]
                     [--count N] [--start N] [--nudge x,y] [--out labels.html]
  label-md render    <label.json> --size 90x55 [--guides]     one label per page, 3 mm bleed
  label-md preview   <label.json> [--themes a,b,c|all] [--sheet <id>] [--out previews.html]
  label-md test-page [--sheet <id>] [--nudge x,y] [--out test.html]   outlines only
  label-md pdf       <labels.html> [--out labels.pdf]          (needs Playwright)
  label-md sheets | themes [--json]
  label-md help | --version

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Sheets: ${SHEET_IDS.join(', ')} (default ${DEFAULT_SHEET})
Options:
  --count N      copies of each label (a variant's own "count" wins). Default: fill one sheet.
  --start N      start at label N on a part-used sheet (1 = top left).
  --nudge x,y    move every label x mm right and y mm down, to match your printer.
  --size WxH     a single label in mm ("90x55", "3x2in", "round-50"), with bleed.
  --guides       print the trim and safe lines on single labels.
  --no-webfonts  do not link Google Fonts; use local fonts only.

Check the code on your sticker pack, and print the test page on plain paper first.
Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'guides']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !/^--[a-z]/.test(argv[i + 1])) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readText(file, what) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${what || file}: ${e.code === 'ENOENT' ? `${file}: no such file` : e.message}`);
  }
}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the label JSON file.');
  const text = readText(file);
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Read the document (and CSV variants), validate both, print warnings, throw with every error. */
function checked(file, csv) {
  const doc = readDoc(file);
  if (typeof csv === 'string') {
    try {
      doc.variants = csvToVariants(readText(csv));
    } catch (e) {
      throw new Error(`${csv}: ${e.message}`);
    }
  } else if (csv === true) throw new UsageError('--csv needs a file name.');
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}${typeof csv === 'string' ? ` + ${csv}` : ''}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: jam.json -> jam.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function whole(value, name, min, max) {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(String(value)) || Number(value) < min || Number(value) > max) throw new UsageError(`--${name} needs a whole number from ${min} to ${max}`);
  return Number(value);
}

function nudgeOf(value) {
  if (value === undefined) return { x: 0, y: 0 };
  try {
    return parseNudge(value === true ? '' : value);
  } catch (e) {
    throw new UsageError(`--${e.message}`);
  }
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const doc = checked(file, args.csv);
      const n = Array.isArray(doc.variants) ? doc.variants.length : 0;
      process.stdout.write(`ok: ${file} is valid${n ? ` (${n} variant${n === 1 ? '' : 's'})` : ''}\n`);
      return;
    }
    case 'render': {
      const doc = checked(file, args.csv);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      const info = {};
      if (args.size !== undefined) {
        const size = parseSize(args.size);
        if (!size) throw new UsageError('--size needs a label size such as 90x55 (mm), 3x2in or round-50, from 15 to 500 mm.');
        write(out, renderSingle(doc, { theme, size, guides: !!args.guides, webfonts, info }));
        process.stdout.write(`wrote ${out}: ${info.pages} single label${info.pages === 1 ? '' : 's'}, ${args.size}, 3 mm bleed, theme ${theme}\n`);
        return;
      }
      const sheet = option(args.sheet, SHEET_IDS, 'sheet') || doc.sheet || DEFAULT_SHEET;
      const count = whole(args.count, 'count', 0, MAX_COUNT);
      const start = whole(args.start, 'start', 1, perSheet(SHEETS[sheet]));
      write(out, renderSheet(doc, { theme, sheet, count, start, nudge: nudgeOf(args.nudge), webfonts, info }));
      process.stdout.write(`wrote ${out}: ${info.labels} label${info.labels === 1 ? '' : 's'} on ${info.pages} sheet${info.pages === 1 ? '' : 's'} of ${SHEETS[sheet].name}, theme ${theme}\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file, args.csv);
      let themes = THEME_IDS.slice(0, 3);
      if (args.themes === 'all') themes = THEME_IDS;
      else if (typeof args.themes === 'string') themes = args.themes.split(',').map((s) => s.trim()).filter(Boolean);
      else if (args.themes === true) throw new UsageError(`--themes needs a list such as apothecary,kraft,soda or "all"`);
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const sheet = option(args.sheet, SHEET_IDS, 'sheet');
      const size = args.size !== undefined ? parseSize(args.size) : undefined;
      if (args.size !== undefined && !size) throw new UsageError('--size needs a label size such as 90x55 or round-50.');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, sheet, size, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'test-page': {
      const sheet = option(args.sheet, SHEET_IDS, 'sheet') || (file ? undefined : DEFAULT_SHEET);
      if (!sheet) throw new UsageError('test-page takes --sheet <id>, not a file.');
      const out = typeof args.out === 'string' ? args.out : `test-page-${sheet}.html`;
      write(out, renderTest(sheet, { nudge: nudgeOf(args.nudge) }));
      process.stdout.write(`wrote ${out}: alignment test for ${SHEETS[sheet].name}. Print it at 100% on plain paper.\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(11)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    case 'sheets': {
      if (args.json) {
        const list = SHEET_IDS.map((id) => ({ id, ...SHEETS[id] }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of SHEET_IDS) process.stdout.write(`${id.padEnd(9)} ${SHEETS[id].name}: ${SHEETS[id].note}\n`);
        process.stdout.write('\nCheck the code on your pack. Print `label-md test-page --sheet <id>` on plain paper first.\n');
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

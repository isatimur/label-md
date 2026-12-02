// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/label-md/scripts/label-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'label-md.mjs');
const ENGINE = path.join(root, 'skills', 'label-md', 'scripts', 'label-md.mjs');
const example = path.join(root, 'examples', 'jam.json');
const sauce = path.join(root, 'examples', 'hot-sauce.json');
const sauceCsv = path.join(root, 'examples', 'hot-sauce.csv');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'label-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const read = (p) => fs.readFileSync(p, 'utf8');
const labels = (html) => (html.match(/<div class="lb theme-/g) || []).length;

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /Check the code on your sticker pack/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const themes = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(themes.length, 5);
  assert.ok(themes.every((t) => t.id && t.label && t.mood));
  const sheets = JSON.parse(run(['sheets', '--json']).stdout);
  assert.ok(sheets.some((s) => s.id === 'l7160' && s.cols === 3 && s.rows === 7));
  assert.match(run(['sheets']).stdout, /Check the code on your pack/);
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(3 variants\)/);
  const bad = run(['validate', write('bad.json', { product: '', theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.json', '{ "product": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + '{"product":"Jam","maker":{"name":"M"}}')]);
  assert.equal(bom.status, 0, bom.stderr);
  const warn = run(['validate', write('claim.json', { product: 'Organic Jam' })]);
  assert.equal(warn.status, 0);
  assert.match(warn.stderr, /warning: .*legal claim/);
  assert.match(warn.stderr, /warning: no "maker.name"/);
});

test('validate and render take variants from a CSV file', () => {
  const v = run(['validate', sauce, '--csv', sauceCsv]);
  assert.equal(v.status, 0, v.stderr);
  assert.match(v.stdout, /3 variants/);
  const out = path.join(tmp, 'sauce.html');
  const r = run(['render', sauce, '--csv', sauceCsv, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /wrote .*: 21 labels on 1 sheet of Avery L7160/);
  assert.match(read(out), /Smoked Chipotle/);
  const bad = run(['validate', sauce, '--csv', write('bad.csv', 'product,price\nA,2')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /unknown column "price"/);
});

test('render writes a sheet; theme, sheet, count and start flags apply', () => {
  const out = path.join(tmp, 'out', 'jam.html');
  const r = run(['render', example, '--theme', 'soda', '--sheet', '5160', '--count', '40', '--start', '3', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /120 labels on 5 sheets of Avery 5160, theme soda/);
  const html = read(out);
  assert.match(html, /class="lb theme-soda /);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
  assert.equal(labels(html), 120);
});

test('render defaults the output next to the input file and keeps the input', () => {
  const input = write('plum.json', { product: 'Plum', maker: { name: 'M' } });
  const r = run(['render', input]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /21 labels on 1 sheet/);
  assert.ok(fs.existsSync(path.join(tmp, 'plum.html')));
  assert.ok(fs.existsSync(input));
});

test('render --size writes single labels with bleed', () => {
  const out = path.join(tmp, 'single.html');
  const r = run(['render', example, '--size', '90x55', '--guides', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 single labels, 90x55, 3 mm bleed/);
  assert.match(read(out), /@page\{size:96mm 61mm/);
});

test('test-page and preview', () => {
  const t = path.join(tmp, 'test.html');
  const r = run(['test-page', '--sheet', 'round-40', '--nudge', '0.5,-1', '--out', t]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /alignment test for Round 40 mm/);
  assert.equal((read(t).match(/class="t-outline"/g) || []).length, 24);
  assert.equal(run(['test-page']).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'test-page-l7160.html')));
  const p = path.join(tmp, 'prev.html');
  const pr = run(['preview', example, '--themes', 'kraft,nordic', '--out', p]);
  assert.equal(pr.status, 0, pr.stderr);
  assert.equal((read(p).match(/<figure/g) || []).length, 2);
  const all = path.join(tmp, 'all.html');
  assert.equal(run(['preview', example, '--themes', 'all', '--out', all]).status, 0);
  assert.equal((read(all).match(/<figure/g) || []).length, 5);
});

test('usage errors exit 2 and say how to fix them', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  const theme = run(['render', example, '--theme', 'neon']);
  assert.equal(theme.status, 2);
  assert.match(theme.stderr, /--theme needs one of: apothecary/);
  assert.equal(run(['render', example, '--sheet', 'a4']).status, 2);
  assert.match(run(['render', example, '--count', 'lots']).stderr, /--count needs a whole number/);
  assert.match(run(['render', example, '--start', '22']).stderr, /--start needs a whole number from 1 to 21/);
  assert.match(run(['render', example, '--nudge', 'up']).stderr, /two numbers in mm/);
  assert.match(run(['render', example, '--size', 'huge']).stderr, /--size needs a label size/);
  assert.equal(run(['render', example, '--csv']).status, 2);
  assert.equal(run(['test-page', example]).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('nothing to print exits 1', () => {
  const r = run(['render', example, '--count', '0']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nothing to print/);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});

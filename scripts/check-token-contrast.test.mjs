import { execSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkReadme, checkRepo, checkTokenContrast } from './check-token-contrast.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Parent of 08ca164, the commit that raised --text-subtle to AA.
const BEFORE_SUBTLE_FIX = 'afdc523767cacd622c18e19264dfd7e8124e6bee';
// master when this check was added; DESIGN.md still named the failing pair.
const STALE_DESIGN = '16c358be21b79a48d5274c2110c31e01c8964217';
// Moved --background-body to #151b23 and left the README palette on #1e1e1e.
const PALETTE_MOVE = '7dcb5462b6dcdcfa974b1b1df31a1af5f4f421ef';
// Moved --font-weight-list-title from 450 to 500. README still says 450.
const WEIGHT_MOVE = 'd8c1391bcc834f44b1aec9903aa8acafdc8e12c9';
// Set the dark-mode body weight to 300, matching light. README still claims compensation.
const WEIGHT_DROP = '828183842a1c3c9317768dcd0472c1d853f77237';

function show(rev) {
  return execSync(`git show ${rev}`, { cwd: repoRoot, encoding: 'utf8' });
}

test('current tokens clear AA, and DESIGN.md and README do not keep a second copy', () => {
  assert.deepEqual(checkRepo(repoRoot), []);
});

test('08ca164 parent fails AA on --text-subtle at the ratios that commit fixed', () => {
  const tokens = show(`${BEFORE_SUBTLE_FIX}:assets/css/_tokens.css`);
  const errors = checkTokenContrast(tokens);
  const subtle = errors.find((error) => error.startsWith('--text-subtle'));
  assert.ok(subtle, errors.join('\n'));
  assert.match(subtle, /4\.43:1 in light/);
  assert.match(subtle, /4\.04:1 in dark/);
  assert.match(subtle, /08ca164/);
  assert.match(subtle, /assets\/css\/_tokens\.css/);
});

test('README at 7dcb546 still lists the pre-move background and text', () => {
  const errors = checkReadme(show(`${PALETTE_MOVE}:README.md`));
  const palette = errors.find((error) => error.includes('second palette'));
  assert.ok(palette, errors.join('\n'));
  assert.match(palette, /#1e1e1e/);
  assert.match(palette, /#e8e8e8/);
  assert.match(palette, /7dcb546/);
  assert.match(palette, /assets\/css\/_tokens\.css/);
});

test('README at d8c1391 still says the weight that commit retired', () => {
  const errors = checkReadme(show(`${WEIGHT_MOVE}:README.md`));
  const weight = errors.find((error) => error.includes('450'));
  assert.ok(weight, errors.join('\n'));
  assert.match(weight, /d8c1391/);
  assert.match(weight, /--font-weight-list-title/);
  assert.match(weight, /assets\/css\/_tokens\.css/);
});

test('README at 8281838 still claims a dark-mode weight the commit removed', () => {
  const errors = checkReadme(show(`${WEIGHT_DROP}:README.md`));
  const weight = errors.find((error) => error.includes('weight compensation'));
  assert.ok(weight, errors.join('\n'));
  assert.match(weight, /8281838/);
  assert.match(weight, /300/);
  assert.match(weight, /assets\/css\/_tokens\.css/);
});

test('DESIGN.md on 16c358b still documents the failing subtle pair', () => {
  const tokens = show('HEAD:assets/css/_tokens.css');
  const design = show(`${STALE_DESIGN}:DESIGN.md`);
  const errors = checkTokenContrast(tokens, design);
  const doc = errors.find((error) => error.includes('colors.text-subtle'));
  assert.ok(doc, errors.join('\n'));
  assert.match(doc, /#767676/);
  assert.match(doc, /pre-08ca164/);
});

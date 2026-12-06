import { execSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkRepo, checkTokenContrast } from './check-token-contrast.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Parent of 08ca164, the commit that raised --text-subtle to AA.
const BEFORE_SUBTLE_FIX = 'afdc523767cacd622c18e19264dfd7e8124e6bee';
// master when this check was added; DESIGN.md still named the failing pair.
const STALE_DESIGN = '16c358be21b79a48d5274c2110c31e01c8964217';

function show(rev) {
  return execSync(`git show ${rev}`, { cwd: repoRoot, encoding: 'utf8' });
}

test('current tokens clear AA and DESIGN.md matches them', () => {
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

test('DESIGN.md on 16c358b still documents the failing subtle pair', () => {
  const tokens = show('HEAD:assets/css/_tokens.css');
  const design = show(`${STALE_DESIGN}:DESIGN.md`);
  const errors = checkTokenContrast(tokens, design);
  const doc = errors.find((error) => error.includes('colors.text-subtle'));
  assert.ok(doc, errors.join('\n'));
  assert.match(doc, /#767676/);
  assert.match(doc, /pre-08ca164/);
});

import { execSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkRepo, checkTapTargets } from './check-tap-targets.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Parent of d10dc40. .home-link still used min-width and min-height.
const HOME_LINK_SHIFT = '3d3e1fa3834ce4724ad6323ea71a91bc7681e115';
// Parent of 195c5c1. Topic rows, Subscribe, and footer links still sized the box.
const BLOATED_TARGETS = '33246c2f6cd697217b36cdee471d616776df3d96';

function show(rev) {
  return execSync(`git show ${rev}`, { cwd: repoRoot, encoding: 'utf8' });
}

test('current main.css extends hit area without resizing the controls', () => {
  assert.deepEqual(checkRepo(repoRoot), []);
});

test('3d3e1fa still sizes .home-link to the touch target', () => {
  const errors = checkTapTargets(show(`${HOME_LINK_SHIFT}:assets/css/main.css`));
  const home = errors.find((error) => error.startsWith('.home-link'));
  assert.ok(home, errors.join('\n'));
  assert.match(home, /d10dc40/);
  assert.match(home, /padding/);
  assert.match(home, /var\(--touch-target-min\)/);
});

test('33246c2 still sizes topic rows, Subscribe, and footer links to 48px', () => {
  const errors = checkTapTargets(show(`${BLOATED_TARGETS}:assets/css/main.css`));
  const text = errors.join('\n');
  assert.match(text, /\.writing-topics a sets min-height/);
  assert.match(text, /08ca164/);
  assert.match(text, /195c5c1/);
  assert.match(text, /\.email-form button sets min-height/);
  assert.match(text, /\.footer-links a sets min-width/);
  assert.match(text, /\.footer-links a::after/);
});

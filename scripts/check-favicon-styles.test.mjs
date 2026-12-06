import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkFaviconStyles } from './check-favicon-styles.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// CSS overhaul that deleted .home-square--dot and --home-square-border-width
// while header.html still interpolated the class name.
const DELETED_DOT = 'b369aa76f092d24ea75cf6349e9576c053c7a9ac';

function git(args) {
  return execSync(`git ${args}`, { cwd: repoRoot, encoding: 'utf8' });
}

function treeAt(commit) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'favicon-styles-'));
  for (const file of [
    'layouts/partials/header.html',
    'assets/css/main.css',
    'assets/css/_tokens.css',
  ]) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, git(`show ${commit}:${file}`));
  }
  const styles = git(`ls-tree --name-only ${commit} assets/favicons/`)
    .trim()
    .split('\n')
    .filter(Boolean);
  for (const stylePath of styles) {
    fs.mkdirSync(path.join(root, stylePath), { recursive: true });
  }
  return root;
}

test('current header, tokens, and CSS agree on every favicon style', () => {
  assert.deepEqual(checkFaviconStyles(repoRoot), []);
});

test('b369aa7 still fails: interpolated class, dot rule and border token gone', () => {
  const errors = checkFaviconStyles(treeAt(DELETED_DOT));
  const text = errors.join('\n');
  assert.match(text, /interpolates home-square--\{\{ favicon_style \}\}/);
  assert.match(text, /\.home-square--dot rule/);
  assert.match(text, /missing --home-square-border-width/);
  assert.match(text, /b369aa7/);
});

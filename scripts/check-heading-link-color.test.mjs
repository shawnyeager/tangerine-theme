import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkHeadingLinkColor } from './check-heading-link-color.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Parent of d37a427 (#34). .related-item-title was an <h3> with no
// color: inherit, so Keep reading hover never turned the title orange.
const HOVER_DEAD = 'fc2d53c5e8b61a9ceaf771fce379adbc43b78b9d';
// ccac672 first rendered the card title as <h3>. The hover bug started here.
const TITLE_BECAME_H3 = 'ccac672849180db1156e5f27ae8edc1a66e62bc9';

function git(args) {
  return execSync(`git ${args}`, { cwd: repoRoot, encoding: 'utf8' });
}

function treeAt(commit) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'heading-link-color-'));
  const files = git(`ls-tree -r --name-only ${commit}`)
    .trim()
    .split('\n')
    .filter((file) => file.startsWith('assets/css/') || file.startsWith('layouts/'));
  for (const file of files) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, git(`show ${commit}:${file}`));
  }
  return root;
}

test('heading titles inside links inherit hover color or recolor on hover', () => {
  assert.deepEqual(checkHeadingLinkColor(repoRoot), []);
});

test('fc2d53c still leaves .related-item-title on the global h3 color', () => {
  const errors = checkHeadingLinkColor(treeAt(HOVER_DEAD));
  const text = errors.join('\n');
  assert.match(text, /\.related-item-title/);
  assert.match(text, /color: inherit/);
  assert.match(text, /d37a427/);
  assert.match(text, /ccac672/);
});

test('ccac672 already fails once the card title is an h3', () => {
  const errors = checkHeadingLinkColor(treeAt(TITLE_BECAME_H3));
  const text = errors.join('\n');
  assert.match(text, /\.related-item-title/);
  assert.match(text, /#34/);
});

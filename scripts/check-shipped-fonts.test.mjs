import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkShippedFonts } from './check-shipped-fonts.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 3aae810 switched to IBM Plex Sans and deleted the Inter files.
// README.md and CLAUDE.md still named Inter on that commit.
const AFTER_PLEX = '3aae8108fdbcc27f6a67cf61d6330227fcb2370a';

function git(args) {
  return execSync(`git ${args}`, { cwd: repoRoot, encoding: 'utf8' });
}

function treeAt(commit) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shipped-fonts-'));
  for (const file of ['README.md', 'CLAUDE.md', 'DESIGN.md', 'assets/css/_tokens.css']) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, git(`show ${commit}:${file}`));
  }
  const fonts = git(`ls-tree --name-only ${commit} static/fonts/`)
    .trim()
    .split('\n')
    .filter(Boolean);
  fs.mkdirSync(path.join(root, 'static/fonts'), { recursive: true });
  for (const font of fonts) {
    fs.writeFileSync(path.join(root, font), '');
  }
  return root;
}

test('docs name only shipped font files and the current body face', () => {
  assert.deepEqual(checkShippedFonts(repoRoot), []);
});

test('3aae810 still documents Inter after the font files were deleted', () => {
  const errors = checkShippedFonts(treeAt(AFTER_PLEX));
  const text = errors.join('\n');
  assert.match(text, /Inter-Variable\.woff2/);
  assert.match(text, /3aae810/);
  assert.match(text, /IBM Plex Sans/);
  assert.match(text, /README\.md still names Inter/);
  assert.match(text, /CLAUDE\.md still names Inter/);
});

test('putting Inter back into README.md fails the same check', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shipped-fonts-replay-'));
  for (const file of ['README.md', 'CLAUDE.md', 'DESIGN.md', 'assets/css/_tokens.css']) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, file), dest);
  }
  fs.mkdirSync(path.join(root, 'static/fonts'), { recursive: true });
  for (const name of fs.readdirSync(path.join(repoRoot, 'static/fonts'))) {
    fs.writeFileSync(path.join(root, 'static/fonts', name), '');
  }
  fs.appendFileSync(path.join(root, 'README.md'), '\nInter variable font\n');
  const errors = checkShippedFonts(root);
  assert.match(errors.join('\n'), /README\.md still names Inter/);
});

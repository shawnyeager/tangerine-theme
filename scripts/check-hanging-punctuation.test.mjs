import { execSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkHangingPunctuation, checkRepo } from './check-hanging-punctuation.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Parent of a47789e (#29). html still hung punctuation on every line.
const HTML_HANG = '3aae8108fdbcc27f6a67cf61d6330227fcb2370a';

function show(rev) {
  return execSync(`git show ${rev}`, { cwd: repoRoot, encoding: 'utf8' });
}

function cssAt(rev) {
  const names = execSync(`git ls-tree --name-only ${rev} assets/css/`, {
    cwd: repoRoot,
    encoding: 'utf8',
  }).trim().split('\n').filter(Boolean);
  const cssByFile = {};
  for (const file of names) {
    cssByFile[file] = show(`${rev}:${file}`);
  }
  return cssByFile;
}

test('hanging punctuation stays on prose and off html', () => {
  assert.deepEqual(checkRepo(repoRoot), []);
});

test('3aae810 still hangs punctuation on html', () => {
  const errors = checkHangingPunctuation(cssAt(HTML_HANG));
  const text = errors.join('\n');
  assert.match(text, /hanging-punctuation: first last on html/);
  assert.match(text, /a47789e/);
  assert.match(text, /\.index-meta-tail/);
});

test('putting hanging-punctuation back on html fails', () => {
  const cssByFile = {
    'assets/css/main.css': 'html { hanging-punctuation: first last; }\n.essay-body p { hanging-punctuation: first last; }',
    'assets/css/_index-list.css': '.index-meta-tail { hanging-punctuation: none; }',
  };
  const errors = checkHangingPunctuation(cssByFile);
  assert.match(errors.join('\n'), /on html/);
  assert.match(errors.join('\n'), /a47789e/);
});

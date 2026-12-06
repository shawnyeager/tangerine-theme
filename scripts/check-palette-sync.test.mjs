import { execSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { checkPalette, feedCssError, ogSourceErrors } from './check-palette-sync.mjs';
import { readTokenColors } from './token-colors.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Commit that synced feed backgrounds to #151b23 and left the text at #e6edf3.
const FEED_DRIFT = '7dcb5462b6dcdcfa974b1b1df31a1af5f4f421ef';
// master when OG_COLORS was still four handwritten hexes.
const HAND_OG = '16c358be21b79a48d5274c2110c31e01c8964217';

function show(rev) {
  return execSync(`git show ${rev}`, { cwd: repoRoot, encoding: 'utf8' });
}

test('feed stylesheet, theme-color, and OG colors track _tokens.css', () => {
  assert.deepEqual(checkPalette(repoRoot), []);
});

test('feed.css at 7dcb546 still hardcodes the drifted #e6edf3 text', () => {
  const errors = feedCssError(show(`${FEED_DRIFT}:assets/css/feed.css`));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /#e6edf3/);
  assert.match(errors[0], /var\(--text-primary\)/);
  assert.match(errors[0], /7dcb546/);
});

test('og-core.mjs at 16c358b still hardcodes palette hexes', () => {
  const errors = ogSourceErrors(show(`${HAND_OG}:scripts/og-core.mjs`));
  const text = errors.join('\n');
  assert.match(text, /#151b23/);
  assert.match(text, /#FF5733/);
  assert.match(text, /tokenDark\('--background-body'\)/);
});

test('parsed dark tokens are the OG card colors this file used to hardcode', () => {
  const tokens = readTokenColors(path.join(repoRoot, 'assets/css/_tokens.css'));
  assert.equal(tokens.get('--background-body').dark.toLowerCase(), '#151b23');
  assert.equal(tokens.get('--text-primary').dark.toLowerCase(), '#f0f2f6');
  assert.equal(tokens.get('--brand-orange').dark.toLowerCase(), '#ff5733');
  assert.equal(tokens.get('--text-meta').dark.toLowerCase(), '#a2a6ad');
});

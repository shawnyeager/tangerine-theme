import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkEcosystem,
  extractThemePins,
  primaryFontFamily,
  readScalarTokens,
} from './check-ecosystem-sync.mjs';

const themeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parentDir = path.resolve(themeRoot, '..');

test('parses primary font family and scalar tokens cleanly', () => {
  const css = `
    /* --font-weight-body: 999; */
    :root {
      --font-body: 'IBM Plex Sans', 'IBM Plex Sans Fallback', sans-serif;
      --font-weight-body: 400;
      --letter-spacing-opening: -0.03em;
    }
  `;
  assert.equal(primaryFontFamily(css, '--font-body'), 'IBM Plex Sans');
  const scalars = readScalarTokens(css);
  assert.equal(scalars.get('--font-weight-body'), '400');
  assert.equal(scalars.get('--letter-spacing-opening'), '-0.03em');
});

test('extracts matching go.mod and package.json theme pins', () => {
  const pins = extractThemePins(
    'require github.com/shawnyeager/tangerine-theme v0.0.0-20261223162402-6142845b27a3',
    '"@shawnyeager/tangerine-theme": "github:shawnyeager/tangerine-theme#6142845b27a3a98a1fedccaf797917dd1bf9b4bf"',
  );
  assert.equal(pins.goHash, '6142845b27a3');
  assert.ok(pins.pkgHash.startsWith(pins.goHash));
});

test('sibling ecosystem repos match tangerine-theme tokens, fonts, and pins', () => {
  const hasSiblings = ['gtm-map', 'shawnyeager-com', 'shawnyeager-share']
    .some((name) => fs.existsSync(path.join(parentDir, name)));
  if (!hasSiblings) return;

  const { errors } = checkEcosystem({ themeDir: themeRoot, parentDir, strictPins: false });
  assert.deepEqual(errors, []);
});

#!/usr/bin/env node
/**
 * Verifies that tangerine-theme and its sibling consumers (shawnyeager-com,
 * shawnyeager-share, gtm-map) stay in lockstep on shared tokens, self-hosted
 * web fonts, and theme pins. Zero dependencies.
 *
 * Usage:
 *   node scripts/check-ecosystem-sync.mjs [--strict-pins]
 *
 * Flags:
 *   --strict-pins  Fail if shawnyeager-com or shawnyeager-share pins lag behind
 *                  tangerine-theme HEAD (useful right after pushing the theme).
 */

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalizeHex, readTokenColors } from './token-colors.mjs';

const themeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspaceRoot = path.resolve(themeRoot, '..');

const SHARED_COLOR_TOKENS = [
  '--brand-orange',
  '--brand-orange-hover',
  '--text-primary',
  '--text-secondary',
  '--text-meta',
  '--text-subtle',
  '--background-body',
  '--background-card',
  '--border-color',
];

const SHARED_SCALAR_TOKENS = [
  '--brand-orange-solid',
  '--text-on-orange-solid',
  '--line-height-body',
  '--line-height-reading',
  '--line-height-opening',
  '--font-weight-body',
  '--font-weight-body-dark',
  '--font-weight-strong-dark',
  '--font-weight-opening',
  '--font-weight-black',
  '--letter-spacing-opening-xl',
  '--letter-spacing-opening',
  '--letter-spacing-body',
  '--letter-spacing-body-dark',
  '--para-gap-long-form',
  '--para-gap-long-form-dark',
];

const GLOBALS_COLOR_MAP = [
  ['--color-background', '--background-body'],
  ['--color-foreground', '--text-primary'],
  ['--color-card', '--background-card'],
  ['--color-border', '--border-color'],
  ['--color-secondary', '--text-secondary'],
  ['--color-muted', '--text-meta'],
  ['--color-brand', '--brand-orange'],
  ['--color-brand-hover', '--brand-orange-hover'],
];

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

export function readScalarTokens(cssText) {
  const map = new Map();
  const clean = stripCssComments(cssText);
  const re = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let match;
  while ((match = re.exec(clean)) !== null) {
    const name = match[1];
    const value = match[2].replace(/\s+/g, ' ').trim().toLowerCase();
    if (!map.has(name)) map.set(name, value);
  }
  return map;
}

export function primaryFontFamily(cssText, tokenName) {
  const clean = stripCssComments(cssText);
  const re = new RegExp(`${tokenName}\\s*:\\s*([^;]+);`, 'i');
  const match = clean.match(re);
  if (!match) return null;
  const first = match[1].split(',')[0].trim().replace(/^['"]|['"]$/g, '');
  return first;
}

function sha256File(filePath) {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function extractThemePins(goMod, packageJson) {
  const goMatch = goMod.match(/github\.com\/shawnyeager\/tangerine-theme\s+v[^\s-]+-\d+-([0-9a-f]+)/);
  const pkgMatch = packageJson.match(/github:shawnyeager\/tangerine-theme#([0-9a-f]+)/);
  return {
    goHash: goMatch ? goMatch[1] : null,
    pkgHash: pkgMatch ? pkgMatch[1] : null,
  };
}

function gitHeadShort(dir) {
  try {
    return execFileSync('git', ['-C', dir, 'rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

export function checkGtmMapSync(themeDir, gtmDir) {
  const errors = [];
  const themeTokensPath = path.join(themeDir, 'assets/css/_tokens.css');
  const gtmTokensPath = path.join(gtmDir, 'src/styles/_tokens.css');
  const gtmGlobalsPath = path.join(gtmDir, 'src/app/globals.css');

  const themeColors = readTokenColors(themeTokensPath);
  const gtmColors = readTokenColors(gtmTokensPath);
  const gtmGlobalsColors = readTokenColors(gtmGlobalsPath);

  for (const token of SHARED_COLOR_TOKENS) {
    const expected = themeColors.get(token);
    const actual = gtmColors.get(token);
    if (!expected || !actual) {
      errors.push(`gtm-map/src/styles/_tokens.css missing color token ${token}`);
      continue;
    }
    for (const mode of ['light', 'dark']) {
      if (normalizeHex(expected[mode]) !== normalizeHex(actual[mode])) {
        errors.push(
          `gtm-map/src/styles/_tokens.css ${token} (${mode}) is ${actual[mode]}, expected ${expected[mode]} from tangerine-theme`,
        );
      }
    }
  }

  for (const [twToken, themeToken] of GLOBALS_COLOR_MAP) {
    const expected = themeColors.get(themeToken);
    const actual = gtmGlobalsColors.get(twToken);
    if (!expected || !actual) {
      errors.push(`gtm-map/src/app/globals.css missing @theme color token ${twToken}`);
      continue;
    }
    for (const mode of ['light', 'dark']) {
      if (normalizeHex(expected[mode]) !== normalizeHex(actual[mode])) {
        errors.push(
          `gtm-map/src/app/globals.css ${twToken} (${mode}) is ${actual[mode]}, expected ${expected[mode]} (${themeToken})`,
        );
      }
    }
  }

  const themeTokensCss = fs.readFileSync(themeTokensPath, 'utf8');
  const gtmTokensCss = fs.readFileSync(gtmTokensPath, 'utf8');
  const themeScalars = readScalarTokens(themeTokensCss);
  const gtmScalars = readScalarTokens(gtmTokensCss);

  for (const token of SHARED_SCALAR_TOKENS) {
    const expected = themeScalars.get(token);
    const actual = gtmScalars.get(token);
    if (expected !== actual) {
      errors.push(
        `gtm-map/src/styles/_tokens.css ${token} is "${actual ?? 'missing'}", expected "${expected}" from tangerine-theme`,
      );
    }
  }

  // Font binaries: every WOFF2 shipped by tangerine-theme must match byte-for-byte in gtm-map
  const themeFontDir = path.join(themeDir, 'static/fonts');
  const gtmFontDir = path.join(gtmDir, 'public/fonts');
  const themeWoff2s = fs.readdirSync(themeFontDir).filter((f) => f.endsWith('.woff2')).sort();
  const gtmWoff2s = fs.readdirSync(gtmFontDir).filter((f) => f.endsWith('.woff2')).sort();

  for (const file of themeWoff2s) {
    const gtmFile = path.join(gtmFontDir, file);
    if (!fs.existsSync(gtmFile)) {
      errors.push(`gtm-map/public/fonts/${file} missing (present in tangerine-theme/static/fonts)`);
      continue;
    }
    if (sha256File(path.join(themeFontDir, file)) !== sha256File(gtmFile)) {
      errors.push(`gtm-map/public/fonts/${file} hash differs from tangerine-theme/static/fonts/${file}`);
    }
  }

  for (const file of gtmWoff2s) {
    if (!themeWoff2s.includes(file)) {
      errors.push(`gtm-map/public/fonts/${file} is stale (not shipped by tangerine-theme/static/fonts)`);
    }
  }

  // Body font family name synced across email and PDF templates
  const bodyFace = primaryFontFamily(themeTokensCss, '--font-body');
  if (bodyFace) {
    const emailTheme = fs.readFileSync(path.join(gtmDir, 'src/lib/email/theme.ts'), 'utf8');
    if (!emailTheme.includes(`'${bodyFace}'`)) {
      errors.push(`gtm-map/src/lib/email/theme.ts does not reference body font '${bodyFace}'`);
    }
    const pdfSource = fs.readFileSync(path.join(gtmDir, 'src/lib/pdf/generate-pdf.tsx'), 'utf8');
    if (!pdfSource.includes(`'${bodyFace}'`)) {
      errors.push(`gtm-map/src/lib/pdf/generate-pdf.tsx does not register body font '${bodyFace}'`);
    }
  }

  return errors;
}

export function checkHugoConsumerPins(siteDir, siteName, themeHead, strictPins = false) {
  const errors = [];
  const notices = [];
  const goMod = fs.readFileSync(path.join(siteDir, 'go.mod'), 'utf8');
  const pkgJson = fs.readFileSync(path.join(siteDir, 'package.json'), 'utf8');
  const { goHash, pkgHash } = extractThemePins(goMod, pkgJson);

  if (!goHash || !pkgHash) {
    errors.push(`${siteName}: could not parse tangerine-theme pin from go.mod (${goHash}) or package.json (${pkgHash})`);
    return { errors, notices };
  }

  if (!pkgHash.startsWith(goHash)) {
    errors.push(`${siteName}: go.mod (${goHash}) and package.json (${pkgHash}) point to different tangerine-theme commits`);
  }

  if (themeHead && !pkgHash.startsWith(themeHead) && !themeHead.startsWith(goHash)) {
    const msg = `${siteName}: pinned at ${goHash}, behind local tangerine-theme HEAD (${themeHead})`;
    if (strictPins) errors.push(msg);
    else notices.push(msg);
  }

  return { errors, notices };
}

export function checkEcosystem({ themeDir = themeRoot, parentDir = workspaceRoot, strictPins = false } = {}) {
  const errors = [];
  const notices = [];
  const checked = [];
  const themeHead = gitHeadShort(themeDir);

  const gtmDir = path.join(parentDir, 'gtm-map');
  if (fs.existsSync(gtmDir)) {
    checked.push('gtm-map');
    errors.push(...checkGtmMapSync(themeDir, gtmDir));
  }

  for (const name of ['shawnyeager-com', 'shawnyeager-share']) {
    const siteDir = path.join(parentDir, name);
    if (!fs.existsSync(siteDir)) continue;
    checked.push(name);
    const res = checkHugoConsumerPins(siteDir, name, themeHead, strictPins);
    errors.push(...res.errors);
    notices.push(...res.notices);
  }

  return { checked, errors, notices };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const strictPins = process.argv.includes('--strict-pins');
  const { checked, errors, notices } = checkEcosystem({ strictPins });
  if (notices.length > 0) {
    console.log('Notices (expected before pushing tangerine-theme):');
    for (const note of notices) console.log(`  - ${note}`);
  }
  if (errors.length > 0) {
    console.error('\nEcosystem sync errors:\n');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(`Ecosystem sync OK (${checked.join(', ') || 'no sibling repos present'}).`);
}

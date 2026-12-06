// Palette hexes live in assets/css/_tokens.css. feed.css used to copy them,
// and the dark text was left at #e6edf3 after --text-primary moved (still
// true at 7dcb546). The feed stylesheet now concatenates the tokens.
// theme-color and OG_COLORS cannot use var(), so they are checked instead.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalizeHex, readTokenColors } from './token-colors.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const OG_MAP = [
  ['bg', '--background-body'],
  ['title', '--text-primary'],
  ['accent', '--brand-orange'],
  ['domain', '--text-meta'],
];

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\{\/\*[\s\S]*?\*\/\}\}/g, '');
}

export function hexLiterals(source) {
  const stripped = stripComments(source);
  return [...stripped.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g)]
    .map((match) => match[0]);
}

function unique(values) {
  return [...new Set(values)];
}

export function ogSourceErrors(source) {
  const og = stripComments(source);
  const errors = [];
  const ogHex = unique(hexLiterals(og));
  if (ogHex.length > 0) {
    errors.push(
      `scripts/og-core.mjs hardcodes ${ogHex.join(', ')}. ` +
      'OG_COLORS has to be tokenDark() of the dark half of assets/css/_tokens.css. ' +
      'Satori cannot read custom properties; it can take the hex the parser returns. ' +
      'Do not copy the hex. The hand-maintained feed copy left #e6edf3 behind at 7dcb546.',
    );
  }
  for (const [key, tokenName] of OG_MAP) {
    if (!og.includes(`tokenDark('${tokenName}')`)) {
      errors.push(
        `scripts/og-core.mjs OG_COLORS.${key} must be tokenDark('${tokenName}'). ` +
        'That is the dark mode token the OG card paints. Read it from _tokens.css.',
      );
    }
  }
  return errors;
}

export function feedCssError(css) {
  const hexes = unique(hexLiterals(css));
  if (hexes.length === 0) return [];
  const drifted = hexes.filter((hex) => normalizeHex(hex) === '#e6edf3');
  const driftNote = drifted.length > 0
    ? ' #e6edf3 is the drifted dark text: it was still in feed.css at 7dcb546, which only synced the backgrounds, while --text-primary had already moved. Use var(--text-primary).'
    : '';
  return [
    `assets/css/feed.css hardcodes ${hexes.join(', ')}. ` +
    'Do not copy palette hexes into the feed stylesheet. ' +
    'layouts/partials/rss-channel.xml concatenates css/_tokens.css in front of css/feed.css, ' +
    'so use var(--background-body), var(--background-card), var(--brand-orange), and var(--text-primary).' +
    driftNote,
  ];
}

export function checkPalette(root = repoRoot) {
  const errors = [];
  const cssDir = path.join(root, 'assets/css');
  for (const name of fs.readdirSync(cssDir)) {
    if (!name.endsWith('.css') || name === '_tokens.css') continue;
    const rel = `assets/css/${name}`;
    const css = fs.readFileSync(path.join(cssDir, name), 'utf8');
    const hexes = unique(hexLiterals(css));
    if (hexes.length === 0) continue;
    if (name === 'feed.css') {
      errors.push(...feedCssError(css));
      continue;
    }
    errors.push(
      `${rel} hardcodes ${hexes.join(', ')}. ` +
      'Put the color in assets/css/_tokens.css and reference var(--token). ' +
      'feed.css is the copy that went stale: #e6edf3 was still the feed text at 7dcb546.',
    );
  }

  const rss = fs.readFileSync(path.join(root, 'layouts/partials/rss-channel.xml'), 'utf8');
  const concatsTokens = rss.includes('resources.Get "css/_tokens.css"')
    && rss.includes('resources.Get "css/feed.css"')
    && rss.includes('resources.Concat "css/feed-bundle.css"');
  if (!concatsTokens) {
    errors.push(
      'layouts/partials/rss-channel.xml must build the feed stylesheet from ' +
      'css/_tokens.css and css/feed.css via resources.Concat "css/feed-bundle.css", tokens first. ' +
      'feed.css uses var(). Without the tokens file, those variables do not resolve and the ' +
      'next edit will paste hexes again. That paste left #e6edf3 in place at 7dcb546.',
    );
  }

  const tokens = readTokenColors(path.join(root, 'assets/css/_tokens.css'));
  const body = tokens.get('--background-body');
  const meta = fs.readFileSync(path.join(root, 'layouts/partials/head/meta-tags.html'), 'utf8');
  for (const scheme of ['light', 'dark']) {
    const match = meta.match(
      new RegExp(`name="theme-color"[^>]*content="(#[0-9a-fA-F]+)"[^>]*prefers-color-scheme:\\s*${scheme}`),
    );
    const expected = body ? body[scheme] : null;
    if (!match || !expected || normalizeHex(match[1]) !== normalizeHex(expected)) {
      errors.push(
        `layouts/partials/head/meta-tags.html theme-color (${scheme}) is ${match ? match[1] : 'missing'}, ` +
        `but --background-body ${scheme} is ${expected ?? 'missing'}. ` +
        'theme-color cannot use var(). Set the content to that token hex. ' +
        '7dcb546 updated this meta tag and the feed backgrounds in the same commit; the feed text was missed.',
      );
    }
  }

  errors.push(...ogSourceErrors(fs.readFileSync(path.join(root, 'scripts/og-core.mjs'), 'utf8')));

  return errors;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkPalette();
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

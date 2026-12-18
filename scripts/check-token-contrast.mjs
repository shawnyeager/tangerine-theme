// Text tokens are light-dark() pairs in assets/css/_tokens.css. Section labels
// and type labels use --text-subtle at --font-sm, so those pairs have to clear
// WCAG AA on --background-body. DESIGN.md's color frontmatter and "light / dark"
// prose pairs have to name the same hexes; the doc is not a second palette.
// README.md is not a palette either: it kept the initial-commit hexes after
// 7dcb546, weight 450 after d8c1391, and "weight compensation" after 8281838.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TEXT_ON_BODY = [
  '--text-primary',
  '--text-secondary',
  '--text-meta',
  '--text-subtle',
  '--text-bold',
];

const DESIGN_KEYS = {
  'trust-revolution-orange': '--brand-orange',
  'trust-revolution-orange-hover': '--brand-orange-hover',
  'text-primary': '--text-primary',
  'text-secondary': '--text-secondary',
  'text-meta': '--text-meta',
  'text-subtle': '--text-subtle',
  'text-bold': '--text-bold',
  'text-on-brand': '--text-on-brand',
  'highlight-bg': '--highlight-bg',
  'border-color': '--border-color',
  'background-body': '--background-body',
  'background-card': '--background-card',
};

const AA = 4.5;

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

export function normalizeHex(hex) {
  let h = hex.slice(1).toLowerCase();
  if (h.length === 3 || h.length === 4) {
    h = [...h].map((c) => c + c).join('');
  }
  return `#${h.slice(0, 6)}`;
}

function hexToRgb(hex) {
  const n = Number.parseInt(normalizeHex(hex).slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function channel(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

export function parseLightDarkHex(css) {
  const pairs = new Map();
  const re = /(--[a-z0-9-]+)\s*:\s*light-dark\(\s*(#[0-9a-fA-F]{3,8})\s*,\s*(#[0-9a-fA-F]{3,8})\s*\)/g;
  for (const match of stripCssComments(css).matchAll(re)) {
    pairs.set(match[1], { light: normalizeHex(match[2]), dark: normalizeHex(match[3]) });
  }
  return pairs;
}

function formatPair(pair) {
  return `light-dark(${pair.light}, ${pair.dark})`;
}

function parseDesignColors(designMd) {
  const front = designMd.match(/^---\n([\s\S]*?)\n---/);
  if (!front) return {};
  const colors = {};
  let inColors = false;
  for (const line of front[1].split('\n')) {
    if (line.startsWith('colors:')) {
      inColors = true;
      continue;
    }
    if (inColors && /^[a-z]/.test(line)) break;
    const match = line.match(/^ {2}([a-z0-9-]+):\s*"(.*)"\s*$/);
    if (inColors && match) colors[match[1]] = match[2];
  }
  return colors;
}

function pairFromValue(value) {
  const match = value.replace(/\s+/g, '').match(/^light-dark\((#[0-9a-fA-F]{3,8}),(#[0-9a-fA-F]{3,8})\)$/i);
  if (!match) return null;
  return { light: normalizeHex(match[1]), dark: normalizeHex(match[2]) };
}

export function checkTokenContrast(tokensCss, designMd) {
  const errors = [];
  const tokens = parseLightDarkHex(tokensCss);
  const body = tokens.get('--background-body');
  if (!body) {
    errors.push(
      'assets/css/_tokens.css has no --background-body light-dark(#hex, #hex) pair. ' +
      'Text contrast is measured against that surface. Put the page background back.',
    );
    return errors;
  }

  for (const name of TEXT_ON_BODY) {
    const ink = tokens.get(name);
    if (!ink) {
      errors.push(
        `assets/css/_tokens.css is missing ${name} as light-dark(#hex, #hex). ` +
        'These tokens are body text. Define both modes; do not leave contrast to a comment.',
      );
      continue;
    }
    const light = contrastRatio(ink.light, body.light);
    const dark = contrastRatio(ink.dark, body.dark);
    if (light < AA || dark < AA) {
      const slipped = name === '--text-subtle'
        ? ' This is the slip fixed in 08ca164, when --text-subtle was #767676 / #737b85 (4.43:1 and 4.04:1) and section labels failed AA. '
        : ' ';
      errors.push(
        `${name} on --background-body is ${light.toFixed(2)}:1 in light and ${dark.toFixed(2)}:1 in dark. ` +
        `Section labels and type labels are --font-sm, so WCAG AA needs ${AA}:1 in both modes.` +
        slipped +
        `Change ${name} in assets/css/_tokens.css. Do not write the ratio into a comment; this check computes it.`,
      );
    }
  }

  if (designMd == null) return errors;

  const colors = parseDesignColors(designMd);
  for (const [key, tokenName] of Object.entries(DESIGN_KEYS)) {
    const documented = pairFromValue(colors[key] ?? '');
    const token = tokens.get(tokenName);
    if (!documented || !token || documented.light !== token.light || documented.dark !== token.dark) {
      errors.push(
        `DESIGN.md colors.${key} is ${colors[key] ?? 'missing'}, but ${tokenName} in assets/css/_tokens.css is ` +
        `${token ? formatPair(token) : 'missing'}. Tokens are the source of truth. ` +
        'colors.text-subtle stayed on the pre-08ca164 pair (#767676 / #737b85) after the token moved, which is the pair that fails AA. ' +
        'Update the frontmatter to the token values.',
      );
    }
  }

  const known = new Set([...tokens.values()].map((pair) => `${pair.light}/${pair.dark}`));
  const prose = designMd.matchAll(/(`?)(#[0-9a-fA-F]{3,8})\1\s+light\s+\/\s+(`?)(#[0-9a-fA-F]{3,8})\3\s+dark/g);
  for (const match of prose) {
    const pair = { light: normalizeHex(match[2]), dark: normalizeHex(match[4]) };
    if (!known.has(`${pair.light}/${pair.dark}`)) {
      errors.push(
        `DESIGN.md says ${match[2]} light / ${match[4]} dark, and that pair is not a light-dark() token in assets/css/_tokens.css. ` +
        'The Reading Subtle line kept #767676 / #737b85 after 08ca164. Replace it with the token values.',
      );
    }
  }

  return errors;
}

function stripFences(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

export function checkReadme(readme) {
  const errors = [];
  const prose = stripFences(readme);
  const hexes = [...new Set(
    [...prose.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g)].map((match) => match[0]),
  )];
  if (hexes.length > 0) {
    const drifted = hexes.filter((hex) => ['#1e1e1e', '#e8e8e8', '#ffffff', '#b8b8b8'].includes(normalizeHex(hex)));
    const driftNote = drifted.length > 0
      ? ` ${drifted.join(' and ')} ${drifted.length === 1 ? 'is' : 'are'} the initial-commit palette. 7dcb546 moved --background-body to #151b23 and left this list on #ffffff / #1e1e1e, with the dark text still #e8e8e8.`
      : '';
    errors.push(
      `README.md hardcodes ${hexes.join(', ')}. This file is a second palette.` +
      driftNote +
      ' Delete the hex list. Colors live in assets/css/_tokens.css. DESIGN.md is already checked against those tokens.',
    );
  }
  if (/\b450\b/.test(prose)) {
    errors.push(
      'README.md still says 450. d8c1391 moved --font-weight-list-title from 450 to 500, and --font-weight-body is 300 in both modes. ' +
      'Do not copy a weight number into README. Weights live in assets/css/_tokens.css.',
    );
  }
  if (/weight compensation/i.test(prose)) {
    errors.push(
      'README.md still says weight compensation. 8281838 set the dark-mode body weight to 300, the same as light. ' +
      'Do not describe a separate dark-mode weight in README. Weights live in assets/css/_tokens.css.',
    );
  }
  return errors;
}

export function checkRepo(root = repoRoot) {
  const tokensCss = fs.readFileSync(path.join(root, 'assets/css/_tokens.css'), 'utf8');
  const designMd = fs.readFileSync(path.join(root, 'DESIGN.md'), 'utf8');
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  return [...checkTokenContrast(tokensCss, designMd), ...checkReadme(readme)];
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkRepo();
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

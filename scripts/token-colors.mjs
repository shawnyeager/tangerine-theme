// light-dark(#hex, #hex) pairs in assets/css/_tokens.css.
// OG rendering and the palette check both read this so hex copies cannot drift.

import fs from 'node:fs';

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

export function parseLightDarkColors(css) {
  const pairs = new Map();
  const re = /(--[a-z0-9-]+)\s*:\s*light-dark\(\s*(#[0-9a-fA-F]{3,8})\s*,\s*(#[0-9a-fA-F]{3,8})\s*\)/g;
  for (const match of stripCssComments(css).matchAll(re)) {
    pairs.set(match[1], { light: match[2], dark: match[3] });
  }
  return pairs;
}

export function readTokenColors(file) {
  return parseLightDarkColors(fs.readFileSync(file, 'utf8'));
}

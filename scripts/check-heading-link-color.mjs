// A heading inside a link keeps the global h1–h6 color unless the class
// sets color: inherit or a :hover rule recolors that class. ccac672
// rendered .related-item-title as <h3>. Keep reading hover stopped
// turning the title orange, and the bug sat until d37a427 (#34).
// 1ca9ff7 had already named the same trap on .pick-title:
// "beat the global h3 color so hover turns it orange."

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripHugoComments(html) {
  return html.replace(/\{\{-?\/\*[\s\S]*?\*\/-?\}\}/g, '');
}

function skipWs(source, index) {
  while (index < source.length && /\s/.test(source[index])) index += 1;
  return index;
}

function readUntil(source, index, chars) {
  let i = index;
  while (i < source.length && !chars.includes(source[i])) i += 1;
  return i;
}

function matchingBrace(source, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return source.length - 1;
}

function joinSelector(parent, child) {
  const parts = child.split(',').map((part) => part.trim()).filter(Boolean);
  if (!parent) return parts.join(', ');
  return parts.map((part) => (part.includes('&') ? part.replace(/&/g, parent) : `${parent} ${part}`)).join(', ');
}

export function cssRules(css, parentSelector = '') {
  const source = stripCssComments(css);
  const rules = [];
  let i = 0;
  while (i < source.length) {
    i = skipWs(source, i);
    if (i >= source.length) break;
    if (source[i] === '}') {
      i += 1;
      continue;
    }
    const start = i;
    i = readUntil(source, i, '{;');
    if (i >= source.length) break;
    if (source[i] === ';') {
      i += 1;
      continue;
    }
    const selector = source.slice(start, i).trim();
    const close = matchingBrace(source, i);
    const body = source.slice(i + 1, close);
    const full = joinSelector(parentSelector, selector);
    if (selector.startsWith('@')) {
      rules.push(...cssRules(body, parentSelector));
    } else if (body.includes('{')) {
      const decls = body.replace(/[^{}]+\{[\s\S]*?\}/g, '');
      if (decls.trim()) rules.push({ selector: full, body: decls });
      rules.push(...cssRules(body, full));
    } else {
      rules.push({ selector: full, body });
    }
    i = close + 1;
  }
  return rules;
}

function classPattern(className) {
  return new RegExp(`\\.${className}(?![\\w-])`);
}

function setsColor(body) {
  return /(?:^|[;{\s])color\s*:/.test(body);
}

function setsInherit(body) {
  return /(?:^|[;{\s])color\s*:\s*inherit\b/.test(body);
}

export function headingClassesFromLayouts(layoutRoot) {
  const classes = new Set();
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) files.push(full);
    }
  };
  if (fs.existsSync(layoutRoot)) walk(layoutRoot);

  for (const file of files) {
    const html = stripHugoComments(fs.readFileSync(file, 'utf8'));
    for (const anchor of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
      for (const heading of anchor[1].matchAll(/<h[1-6]\b([^>]*)>/gi)) {
        const classAttr = heading[1].match(/\bclass\s*=\s*"([^"]*)"/);
        if (!classAttr) continue;
        for (const name of classAttr[1].split(/\s+/)) {
          if (name && !name.includes('{{') && !name.includes('}}')) classes.add(name);
        }
      }
    }
  }
  return classes;
}

export function headingClassesFromCssComments(css) {
  const classes = new Set();
  const re = /\.([A-Za-z_][\w-]*)[^{]*\{[^}]*Rendered as <h[1-6]>/g;
  for (const match of css.matchAll(re)) classes.add(match[1]);
  return classes;
}

function isBaseSelector(selector, className) {
  return selector.split(',').some((part) => part.trim() === `.${className}`);
}

function classContract(rules, className) {
  const re = classPattern(className);
  let inherit = false;
  let explicit = false;
  let hover = false;
  for (const rule of rules) {
    if (!re.test(rule.selector)) continue;
    if (isBaseSelector(rule.selector, className)) {
      if (setsInherit(rule.body)) inherit = true;
      else if (setsColor(rule.body)) explicit = true;
    }
    // Ignore .has-big-type hover: at fc2d53c that rule already recolored
    // .related-item-title on .wide lists, while Keep reading stayed stuck.
    if (
      rule.selector.includes(':hover')
      && setsColor(rule.body)
      && !rule.selector.includes('.has-big-type')
    ) {
      hover = true;
    }
  }
  return { inherit, explicit, hover, ok: inherit || (explicit && hover) };
}

export function checkHeadingLinkColor(root = repoRoot) {
  const errors = [];
  const cssDir = path.join(root, 'assets/css');
  const cssFiles = fs.existsSync(cssDir)
    ? fs.readdirSync(cssDir).filter((name) => name.endsWith('.css')).sort()
    : [];
  const css = cssFiles.map((name) => fs.readFileSync(path.join(cssDir, name), 'utf8')).join('\n');
  const rules = cssRules(css);

  const classes = headingClassesFromLayouts(path.join(root, 'layouts'));
  for (const name of headingClassesFromCssComments(css)) classes.add(name);

  for (const className of [...classes].sort()) {
    const contract = classContract(rules, className);
    if (contract.ok) continue;
    const why = !contract.explicit && !contract.inherit
      ? `.${className} is a heading inside a link and does not set color, so global h1–h6 { color } wins over the link. `
      : `.${className} sets its own color but has no :hover rule that recolors the class. `;
    errors.push(
      why +
      'Keep reading hover then never turns the title orange. ' +
      'ccac672 rendered .related-item-title as <h3> and that hover died until d37a427 (#34) ' +
      'set color: inherit. 1ca9ff7 used the same inherit on .pick-title. ' +
      'A scoped :hover in _big-type.css is not enough: at fc2d53c it only covered .wide lists. ' +
      `Set color: inherit on .${className}, or set a color and add a :hover rule that recolors it.`,
    );
  }
  return errors;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkHeadingLinkColor();
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

// hanging-punctuation: first last on html pulled quote marks and
// parentheticals into the gutter, including index metadata such as
// "(panel video)". a47789e (#29) moved it onto prose paragraphs and
// set hanging-punctuation: none on .index-meta-tail. Do not put the
// property back on html or body.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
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
  const source = stripComments(css);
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

function parts(selector) {
  return selector.split(',').map((part) => part.trim()).filter(Boolean);
}

function hangingValue(body) {
  const match = body.match(/hanging-punctuation\s*:\s*([^;]+)/i);
  return match ? match[1].trim().toLowerCase() : null;
}

function isHtmlOrBody(part) {
  return part === 'html' || part === 'body';
}

function isProseParagraph(part) {
  return part === '.essay-body p'
    || part === '.note-body p'
    || part === '.essay-body, .note-body p'
    || part === '.note-body, .essay-body p';
}

export function checkHangingPunctuation(cssByFile) {
  const errors = [];
  let proseHang = false;
  let metaNone = false;

  for (const [file, css] of Object.entries(cssByFile)) {
    for (const rule of cssRules(css)) {
      const value = hangingValue(rule.body);
      if (!value) continue;
      for (const part of parts(rule.selector)) {
        if (isHtmlOrBody(part) && value !== 'none') {
          errors.push(
            `${file} sets hanging-punctuation: ${value} on ${part}. ` +
            'That hangs punctuation on every line, including UI metadata. ' +
            'a47789e (#29) moved hanging-punctuation: first last onto prose paragraphs ' +
            'after Safari pulled "(panel video)" into the left gutter. ' +
            'Keep it on .essay-body p / .note-body p, and leave html and body alone.',
          );
        }
        if (isProseParagraph(part) && value === 'first last') proseHang = true;
        if (part === '.index-meta-tail' && value === 'none') metaNone = true;
      }
    }
  }

  if (!proseHang) {
    errors.push(
      'assets/css/main.css no longer sets hanging-punctuation: first last on prose paragraphs. ' +
      'a47789e (#29) scoped that property to essay and note body copy so quote marks still hang. ' +
      'Put hanging-punctuation: first last back on .essay-body p and .note-body p.',
    );
  }

  if (!metaNone) {
    errors.push(
      'assets/css/_index-list.css .index-meta-tail must set hanging-punctuation: none. ' +
      'a47789e (#29) added that so Safari would not pull the parenthetical tail into the gutter. ' +
      'Restore hanging-punctuation: none on .index-meta-tail.',
    );
  }

  return errors;
}

export function checkRepo(root = repoRoot) {
  const cssDir = path.join(root, 'assets/css');
  const cssByFile = {};
  for (const name of fs.readdirSync(cssDir)) {
    if (!name.endsWith('.css')) continue;
    cssByFile[`assets/css/${name}`] = fs.readFileSync(path.join(cssDir, name), 'utf8');
  }
  return checkHangingPunctuation(cssByFile);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkRepo();
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

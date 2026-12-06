// Favicon styles are the directories under assets/favicons/. Each non-solid
// style renders a literal class in layouts/partials/header.html and a matching
// rule in assets/css/main.css. Interpolating home-square--{{ favicon_style }}
// hides the class from grep, which is how the dot rule was deleted twice.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripHugoComments(html) {
  return html.replace(/\{\{\/\*[\s\S]*?\*\/\}\}/g, '');
}

export function checkFaviconStyles(root) {
  const errors = [];
  const headerPath = path.join(root, 'layouts/partials/header.html');
  const cssPath = path.join(root, 'assets/css/main.css');
  const tokensPath = path.join(root, 'assets/css/_tokens.css');
  const faviconRoot = path.join(root, 'assets/favicons');

  const header = stripHugoComments(fs.readFileSync(headerPath, 'utf8'));
  const css = stripCssComments(fs.readFileSync(cssPath, 'utf8'));
  const tokens = stripCssComments(fs.readFileSync(tokensPath, 'utf8'));
  const styles = fs.readdirSync(faviconRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  if (/home-square--\{\{/.test(header)) {
    errors.push(
      'layouts/partials/header.html interpolates home-square--{{ favicon_style }}. ' +
      'Write each style as a literal class: home-square--outlined and home-square--dot. ' +
      'An interpolated name is invisible to grep, so the rule was deleted as unused CSS ' +
      'in b8ff53b and again in b369aa7. s.shawnyeager.com sets favicon_style = "dot" and ' +
      'lost the home icon both times.',
    );
  }

  if (!styles.includes('solid')) {
    errors.push(
      'assets/favicons/solid is missing. favicon_style "solid" is the default header square ' +
      'and uses the .home-square rule (no modifier class).',
    );
  } else if (!/\.home-square\s*\{/.test(css)) {
    errors.push(
      'assets/css/main.css is missing the .home-square rule. favicon_style "solid" ' +
      '(the default) renders that class with no modifier.',
    );
  }

  for (const style of styles) {
    if (style === 'solid') continue;
    const className = `home-square--${style}`;
    if (!header.includes(className)) {
      errors.push(
        `assets/favicons/${style} is a favicon_style, but layouts/partials/header.html ` +
        `has no literal "${className}" class. Add an explicit {{ if eq }} branch for ` +
        `"${style}" so the class name stays greppable. Do not interpolate it.`,
      );
    }
    const rule = css.match(new RegExp(`\\.home-square--${style}\\s*\\{([^}]*)\\}`));
    if (!rule) {
      errors.push(
        `favicon_style "${style}" renders ${className}, but assets/css/main.css has no ` +
        `.${className} rule. Restore the rule. .home-square--dot was removed as dead CSS ` +
        'in b8ff53b and b369aa7 because the template built the name with ' +
        'home-square--{{ favicon_style }}, so a text search found no consumer.',
      );
      continue;
    }
    if (!rule[1].includes('var(--home-square-border-width)')) {
      errors.push(
        `.${className} must use var(--home-square-border-width) for its border. ` +
        'A hardcoded width drifts from the outlined and dot squares, and the token ' +
        'was dropped as unused in b369aa7 along with the rule. Put the width back on the token.',
      );
    }
  }

  if (!/--home-square-border-width\s*:/.test(tokens)) {
    errors.push(
      'assets/css/_tokens.css is missing --home-square-border-width. ' +
      '.home-square--outlined and .home-square--dot use it. The CSS overhaul (b369aa7) ' +
      'removed it as an unused token because nothing greppable referenced the dot class. ' +
      'Define it again on :root.',
    );
  }

  const defined = new Set(
    [...css.matchAll(/\.home-square--([a-z0-9-]+)/g)].map((match) => match[1]),
  );
  for (const variant of defined) {
    if (!styles.includes(variant)) {
      errors.push(
        `assets/css/main.css defines .home-square--${variant}, but there is no ` +
        `assets/favicons/${variant} directory. Add the favicon set or delete the rule. ` +
        'Styles are the favicon directories, not a comment listing them.',
      );
    }
  }

  return errors;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkFaviconStyles(repoRoot);
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

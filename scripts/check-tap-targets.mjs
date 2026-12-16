// The 48px touch target has to be a hit area, not the border box.
// d10dc40 removed min-width and min-height from .home-link after they
// shifted the header. 08ca164 put the floor back on the visible box:
// .writing-topics a and the Subscribe button grew to 48px tall, and
// .footer-links a grew to 48px wide and centered. 195c5c1 had to restore
// the compact controls. The hit area lives on ::after.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TOUCH = String.raw`(?:var\(\s*--touch-target-min\s*\)|48px)`;

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

export function cssRules(css) {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (const match of stripComments(css).matchAll(re)) {
    rules.push({ selector: match[1].replace(/\s+/g, ' ').trim(), body: match[2] });
  }
  return rules;
}

function parts(selector) {
  return selector.split(',').map((part) => part.trim());
}

function setsTouch(body, prop) {
  return new RegExp(`${prop}\\s*:\\s*${TOUCH}`, 'i').test(body);
}

function ruleWith(rules, part) {
  return rules.find((rule) => parts(rule.selector).includes(part));
}

export function checkTapTargets(css) {
  const errors = [];
  const rules = cssRules(css);

  for (const rule of rules) {
    for (const part of parts(rule.selector)) {
      if (part === '.home-link' && (setsTouch(rule.body, 'min-width') || setsTouch(rule.body, 'min-height'))) {
        errors.push(
          '.home-link sets min-width or min-height to the 48px touch target, which shifts the header. ' +
          'd10dc40 removed that and kept the hit area with padding and a negative margin. ' +
          'Put the padding back. Do not set min-width or min-height to var(--touch-target-min).',
        );
      }
      if (part === '.writing-topics a' && setsTouch(rule.body, 'min-height')) {
        errors.push(
          '.writing-topics a sets min-height to the 48px touch target, so each wrapped row becomes a 48px line. ' +
          '08ca164 did that, and 195c5c1 had to restore the tight row. ' +
          'Use padding-block. A ::after overlaps the next line, so do not move this one onto a pseudo-element, ' +
          'and do not set min-height to var(--touch-target-min).',
        );
      }
      if ((part === '.email-form button' || part === '.subscribe-cta button') && setsTouch(rule.body, 'min-height')) {
        errors.push(
          `${part} sets min-height to the 48px touch target, so Subscribe grows a tall box. ` +
          '08ca164 did that on .subscribe-cta button, and the rule was still on .email-form button until 195c5c1. ' +
          'Add .email-form button::after next to .content-nav a::after and set height: var(--touch-target-min) there. ' +
          'Leave the button\'s own min-height alone.',
        );
      }
      if (part === '.footer-links a' && setsTouch(rule.body, 'min-width')) {
        errors.push(
          '.footer-links a sets min-width to the 48px touch target and the row spacing goes uneven ' +
          '(08ca164 also centered those links with justify-content). ' +
          '195c5c1 moved the width onto .footer-links a::after. ' +
          'Set min-width: var(--touch-target-min) on that pseudo-element. ' +
          'The V4V icon keeps its own square on .footer-links a[aria-label="Value for value"].',
        );
      }
    }
  }

  const buttonHit = ruleWith(rules, '.email-form button::after');
  if (!buttonHit || !setsTouch(buttonHit.body, 'height')) {
    errors.push(
      '.email-form button::after must set height: var(--touch-target-min), in the same rule as ' +
      '.content-nav a::after and .topic-tags a::after. ' +
      '195c5c1 uses that pseudo-element so Subscribe stays compact. ' +
      'Do not switch the button back to min-height: var(--touch-target-min).',
    );
  }

  const footerHit = ruleWith(rules, '.footer-links a::after');
  if (!footerHit || !setsTouch(footerHit.body, 'min-width')) {
    errors.push(
      '.footer-links a::after must set min-width: var(--touch-target-min). ' +
      'That is the horizontal hit area 195c5c1 added so the X link matches its siblings. ' +
      'Do not put min-width: var(--touch-target-min) back on .footer-links a.',
    );
  }

  return errors;
}

export function checkRepo(root = repoRoot) {
  const css = fs.readFileSync(path.join(root, 'assets/css/main.css'), 'utf8');
  return checkTapTargets(css);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkRepo();
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

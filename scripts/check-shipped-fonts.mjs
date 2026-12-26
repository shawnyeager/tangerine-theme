// 3aae810 switched body type from Inter to IBM Plex Sans and deleted
// static/fonts/Inter-Variable.woff2. README.md and CLAUDE.md kept naming
// Inter and that missing file. Docs may only name font files the theme
// still ships, and the body face has to be the --font-body family.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const DOC_FILES = ['README.md', 'CLAUDE.md'];

function stripFences(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

export function shippedFontFiles(root = repoRoot) {
  const dir = path.join(root, 'static/fonts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((name) => name.endsWith('.woff2')).sort();
}

export function bodyFontFamily(tokensCss) {
  const match = tokensCss.match(/--font-body\s*:\s*([^;]+);/);
  if (!match) return null;
  return match[1].split(',')[0].trim().replace(/^['"]|['"]$/g, '');
}

export function checkShippedFonts(root = repoRoot) {
  const errors = [];
  const shipped = new Set(shippedFontFiles(root));
  const tokensCss = fs.readFileSync(path.join(root, 'assets/css/_tokens.css'), 'utf8');
  const bodyFace = bodyFontFamily(tokensCss);

  if (!bodyFace) {
    errors.push(
      'assets/css/_tokens.css has no --font-body. Docs cannot name a body face until that token exists.',
    );
    return errors;
  }

  for (const rel of DOC_FILES) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) continue;
    const prose = stripFences(fs.readFileSync(file, 'utf8'));

    const mentioned = [...prose.matchAll(/([A-Za-z0-9._-]+\.woff2)/g)].map((match) => match[1]);
    for (const name of [...new Set(mentioned)]) {
      if (!shipped.has(name)) {
        errors.push(
          `${rel} names static/fonts/${name}, which this theme does not ship. ` +
          '3aae810 deleted Inter-Variable.woff2 when --font-body became IBM Plex Sans, ' +
          'and README.md still listed that file. Point at a file in static/fonts/, ' +
          `currently ${[...shipped].join(', ') || 'none'}.`,
        );
      }
    }

    if (/\bInter\b/.test(prose) && bodyFace !== 'Inter') {
      errors.push(
        `${rel} still names Inter, but --font-body is ${bodyFace}. ` +
        '3aae810 switched the body face and deleted the Inter files. ' +
        `Name ${bodyFace} instead of Inter.`,
      );
    }

    if (rel === 'README.md' && !prose.includes(bodyFace)) {
      errors.push(
        `README.md does not name ${bodyFace}, the --font-body family. ` +
        'After 3aae810 the features list still said Inter. Name the shipped body face.',
      );
    }
  }

  const design = path.join(root, 'DESIGN.md');
  const claude = path.join(root, 'CLAUDE.md');
  if (fs.existsSync(design) && fs.existsSync(claude)) {
    const text = fs.readFileSync(claude, 'utf8');
    if (/shawnyeager-com\/DESIGN\.md/.test(text)) {
      errors.push(
        'CLAUDE.md still treats shawnyeager-com/DESIGN.md as the design-system source of truth. ' +
        '7dcb546 added DESIGN.md to this theme, and DESIGN.md now says consuming sites keep only their deltas. ' +
        'Point CLAUDE.md at DESIGN.md in this repository.',
      );
    }
  }

  return errors;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const errors = checkShippedFonts();
  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
}

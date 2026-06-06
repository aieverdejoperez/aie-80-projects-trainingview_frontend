// Codemod — borra el rastro "v2" de identificadores, paths y atributos.
// Renombra los helpers xxxV2yyyClassName → xxxyyyClassName, el módulo
// auth-v2-styles → auth-styles, y quita data-brand="v2" (foco ya global).
import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const MAP = {
  inputV2ErrorClassName: 'inputErrorClassName',
  inputV2ClassName: 'inputClassName',
  buttonV2PrimaryClassName: 'buttonPrimaryClassName',
  buttonV2SecondaryClassName: 'buttonSecondaryClassName',
  buttonV2GhostClassName: 'buttonGhostClassName',
  socialButtonV2ClassName: 'socialButtonClassName',
  labelV2UppercaseClassName: 'labelUppercaseClassName',
  headingV2ClassName: 'headingClassName',
  bodyV2ClassName: 'bodyClassName',
  'auth-v2-styles': 'auth-styles',
};

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => a !== '--dry');
const EXT = new Set(['.tsx', '.ts']);
let files = 0;
let repl = 0;

function transform(src) {
  let out = src;
  let n = 0;
  for (const from of Object.keys(MAP).sort((a, b) => b.length - a.length)) {
    const parts = out.split(from);
    if (parts.length > 1) {
      n += parts.length - 1;
      out = parts.join(MAP[from]);
    }
  }
  // data-brand="v2" (con o sin espacio previo). Foco ya es global en globals.css.
  for (const pat of [' data-brand="v2"', 'data-brand="v2"']) {
    const parts = out.split(pat);
    if (parts.length > 1) {
      n += parts.length - 1;
      out = parts.join('');
    }
  }
  return { out, n };
}

function walk(p) {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const e of readdirSync(p)) {
      if (e === 'node_modules' || e === '.next') continue;
      walk(join(p, e));
    }
    return;
  }
  if (!EXT.has(extname(p))) return;
  const src = readFileSync(p, 'utf8');
  const { out, n } = transform(src);
  if (n > 0) {
    repl += n;
    files += 1;
    if (dry) console.log(`  ${p}: ${n}`);
    else writeFileSync(p, out);
  }
}

for (const p of paths) walk(p);
console.log(`\n${dry ? '[DRY] ' : ''}${repl} reemplazos en ${files} archivos.`);

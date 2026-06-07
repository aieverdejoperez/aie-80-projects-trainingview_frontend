// Codemod — el primary/accent es lima (#ccff00): el texto encima debe ser OSCURO,
// no blanco. Voltea `text-white` → `text-[var(--color-text-strong)]` SOLO cuando el
// mismo className lleva un fondo lima (bg primary/-deep/-light/-accent o accent).
// NO toca text-white sobre danger (rojo) ni sobre superficies oscuras.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const BG = String.raw`bg-\[(?:color:)?var\(--color-(?:primary(?:-deep|-light|-accent)?|accent)\)\]`;
// Foreground a tokenizar: blanco crudo o el text-strong que metió la 1ª pasada.
const FG = String.raw`(?:text-white|text-\[var\(--color-text-strong\)\])`;
const DARK = 'text-[var(--color-on-primary)]';
// Dos órdenes dentro de un mismo string (no cruza comillas/backtick).
const A = new RegExp(`(${BG}[^"\\\`']*?)${FG}`, 'g');
const B = new RegExp(`${FG}([^"\\\`']*?${BG})`, 'g');

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => a !== '--dry');
const EXT = new Set(['.tsx']);
let files = 0;
let repl = 0;

function transform(src) {
  let out = src;
  let n = 0;
  out = out.replace(A, (_m, pre) => {
    n += 1;
    return pre + DARK;
  });
  out = out.replace(B, (_m, post) => {
    n += 1;
    return DARK + post;
  });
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

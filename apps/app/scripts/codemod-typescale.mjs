// Codemod — migra los `text-[Npx]` arbitrarios a la escala tipográfica semántica
// (--text-* en app/globals.css). Reskin v2 = swap de esos tokens.
//
// Uso:
//   node scripts/codemod-typescale.mjs --dry features/home          (preview)
//   node scripts/codemod-typescale.mjs features/home features/...   (aplica)
//
// Solo toca `text-[<num>px]` (font-size arbitrario). NUNCA `text-[color:...]` ni
// `text-[length:...]`. Si un valor no está en la tabla, lo deja y avisa.

import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';

// px → clase de escala (buckets data-driven, ≤1px de ajuste en el rango denso).
const MAP = {
  '7': 'text-3xs', '8.5': 'text-3xs', '9': 'text-3xs', '9.5': 'text-3xs',
  '10': 'text-2xs', '10.5': 'text-2xs', '11': 'text-2xs',
  '11.5': 'text-xs', '12': 'text-xs', '12.5': 'text-xs',
  '13': 'text-sm', '13.5': 'text-sm',
  '14': 'text-base', '14.5': 'text-base',
  '15': 'text-md', '15.5': 'text-md', '16': 'text-md', '17': 'text-md',
  '18': 'text-lg', '19': 'text-lg',
  '20': 'text-xl', '22': 'text-xl',
  '24': 'text-2xl',
  '26': 'text-3xl', '28': 'text-3xl', '30': 'text-3xl',
  '32': 'text-4xl', '34': 'text-4xl', '36': 'text-4xl',
  '40': 'text-5xl', '44': 'text-5xl', '48': 'text-5xl',
  '52': 'text-6xl', '56': 'text-6xl', '64': 'text-6xl',
  '80': 'text-7xl',
};

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => a !== '--dry');
const EXT = new Set(['.tsx', '.ts']);

let filesChanged = 0;
let replacements = 0;
const unmapped = new Map();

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
  processFile(p);
}

function processFile(file) {
  const src = readFileSync(file, 'utf8');
  let count = 0;
  const out = src.replace(/text-\[(\d+(?:\.\d+)?)px\]/g, (full, num) => {
    const cls = MAP[num];
    if (!cls) {
      unmapped.set(num, (unmapped.get(num) ?? 0) + 1);
      return full;
    }
    count += 1;
    return cls;
  });
  if (count > 0) {
    replacements += count;
    filesChanged += 1;
    if (dry) {
      console.log(`  ${file}: ${count} ${dry ? '(dry)' : ''}`);
    } else {
      writeFileSync(file, out);
    }
  }
}

for (const p of paths) walk(p);

console.log(`\n${dry ? '[DRY] ' : ''}${replacements} reemplazos en ${filesChanged} archivos.`);
if (unmapped.size > 0) {
  console.log('Valores SIN mapear (revisar):');
  for (const [v, n] of [...unmapped.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  text-[${v}px] ×${n}`);
  }
}

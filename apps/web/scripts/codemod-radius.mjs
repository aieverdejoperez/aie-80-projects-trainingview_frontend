// Codemod — migra los `rounded-[Npx]` arbitrarios a las clases de la escala de radio
// (--radius-* en app/globals.css). Reskin global = swap de esos tokens.
//
// Escala (app/globals.css @theme):
//   --radius-sm: 6px   → rounded-sm
//   --radius-md: 8px   → rounded-md
//   --radius-lg: 12px  → rounded-lg
//   --radius-xl: 16px  → rounded-xl
//
// Uso:
//   node scripts/codemod-radius.mjs --dry features shared components app   (preview)
//   node scripts/codemod-radius.mjs features shared components app          (aplica)
//
// Solo toca `rounded-[<num>px]` (radio arbitrario). NUNCA `rounded-[var(...)]`
// (ya tokenizado) ni `rounded-[N%]` (radio relativo, semántica distinta). El radio
// es "forgiving": se mapea al bucket de la escala MÁS CERCANO (no exacto).
//   ≤7 → rounded-sm · 8–10 → rounded-md · 11–14 → rounded-lg · ≥15 → rounded-xl
// Si un valor no cae en ningún bucket (imposible con estos rangos), lo deja y avisa.

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// px → clase de escala por cercanía (nearest-bucket; el radio tolera el ajuste).
function bucket(px) {
  if (px <= 7) return 'rounded-sm'; //  6px
  if (px <= 10) return 'rounded-md'; //  8px
  if (px <= 14) return 'rounded-lg'; // 12px
  if (px >= 15) return 'rounded-xl'; // 16px
  return null; // inalcanzable con los rangos de arriba
}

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
  // Solo `rounded-[<num>px]`. `rounded-[var(...)]` y `rounded-[N%]` no matchean (sin `px`).
  const out = src.replace(/rounded-\[(\d+(?:\.\d+)?)px\]/g, (full, num) => {
    const cls = bucket(Number.parseFloat(num));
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
    console.log(`  rounded-[${v}px] ×${n}`);
  }
}

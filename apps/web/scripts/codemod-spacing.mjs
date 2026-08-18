// Codemod — tokeniza los espaciados arbitrarios `<prop>-[Npx]` a la escala de
// espaciado de Tailwind (`gap-4`, `px-6`, …), que referencian `--spacing` del
// @theme y por tanto son swap-ables en un reskin.
//
// LOSSLESS: solo migra cuando el valor px coincide EXACTAMENTE con un paso de la
// escala (cero desplazamiento de layout). Los valores off-scale se DEJAN intactos
// (migrarlos cambiaría el layout) y se reportan al final.
//
// Uso:
//   node scripts/codemod-spacing.mjs --dry features shared components app   (preview)
//   node scripts/codemod-spacing.mjs features shared components app         (aplica)
//
// Solo toca props de spacing (gap/p/m/space en todas sus variantes de eje/lado).
// Preserva el prefijo de prop exacto (gap-x, space-y, pt, mr, …). Si el px NO está
// en la tabla → lo deja y lo cuenta como "off-scale (se deja)".

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// px → paso de la escala de Tailwind (EXACTOS, lossless: 1 step = 0.25rem = 4px).
// Solo los valores aquí mapean; cualquier otro px se considera off-scale y se deja.
const MAP = {
  2: '0.5',
  4: '1',
  6: '1.5',
  8: '2',
  10: '2.5',
  12: '3',
  14: '3.5',
  16: '4',
  20: '5',
  24: '6',
  28: '7',
  32: '8',
  36: '9',
  40: '10',
  44: '11',
  48: '12',
  56: '14',
  64: '16',
  80: '20',
  96: '24',
};

// Prefijos de prop de spacing soportados. Importa el orden: las variantes con eje
// (gap-x, space-x) deben ir ANTES que la base (gap) para que la alternancia regex
// las capture enteras y no deje un `-x` colgando.
const PROPS = [
  'gap-x',
  'gap-y',
  'gap',
  'space-x',
  'space-y',
  'px',
  'py',
  'pt',
  'pb',
  'pl',
  'pr',
  'p',
  'mx',
  'my',
  'mt',
  'mb',
  'ml',
  'mr',
  'm',
];

// \b(prop1|prop2|…)-\[(<num>)px\]  — captura el prefijo de prop y el valor px.
const RE = new RegExp(`\\b(${PROPS.join('|')})-\\[(\\d+(?:\\.\\d+)?)px\\]`, 'g');

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => a !== '--dry');
const EXT = new Set(['.tsx', '.ts']);

let filesChanged = 0;
let replacements = 0;
const offScale = new Map(); // `${prop}-[${num}px]` → count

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
  const out = src.replace(RE, (full, prop, num) => {
    const step = MAP[num];
    if (step === undefined) {
      // Off-scale: NO se toca (cambiaría el layout). Solo se cuenta.
      offScale.set(full, (offScale.get(full) ?? 0) + 1);
      return full;
    }
    count += 1;
    return `${prop}-${step}`;
  });
  if (count > 0) {
    replacements += count;
    filesChanged += 1;
    if (dry) {
      console.log(`  ${file}: ${count} (dry)`);
    } else {
      writeFileSync(file, out);
    }
  }
}

for (const p of paths) walk(p);

console.log(
  `\n${dry ? '[DRY] ' : ''}${replacements} migrados (exactos) en ${filesChanged} archivos.`,
);

const offScaleTotal = [...offScale.values()].reduce((a, b) => a + b, 0);
if (offScale.size > 0) {
  console.log(
    `\nOff-scale (se DEJAN, ${offScaleTotal} ocurrencias en ${offScale.size} clases distintas):`,
  );
  for (const [cls, n] of [...offScale.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cls} ×${n}`);
  }
}

// Codemod — fusiona el namespace --brand-v2-* en los tokens canónicos y borra el rastro
// "v2". Trasvasa las referencias de las views/primitivas a los nombres canónicos.
//
// Uso:  node scripts/codemod-merge-brandv2.mjs --dry <paths>   |   node scripts/codemod-merge-brandv2.mjs <paths>
//
// Fase 1: mapeo específico (los tokens v2 cuyo nombre canónico difiere).
// Fase 2: strip del prefijo para el resto (--brand-v2-X → --X): text-*, space-*, size-*,
//         radius-*, opacity-* (no tienen equivalente v1, pasan a canónico sin prefijo).
// Fase 3: el primary ahora es lima → `text-[…var(--color-primary)]` (texto) pasa a
//         `--color-text-strong` (en v2 el texto nunca es lima). Solo afecta a TEXTO.

import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

// Fase 1 — renombrados específicos (orden no importa; son literales distintos).
const MAP = {
  '--brand-v2-color-surface-page': '--color-surface',
  '--brand-v2-color-surface-hero-bg': '--color-surface-inset',
  '--brand-v2-color-surface-muted': '--color-surface-muted',
  '--brand-v2-color-primary': '--color-primary',
  '--brand-v2-color-text-primary': '--color-text-strong',
  '--brand-v2-color-text-secondary': '--color-text-muted',
  '--brand-v2-color-text-caption': '--color-text-faint',
  '--brand-v2-color-border-divider': '--color-border-soft',
  '--brand-v2-color-border-checkbox': '--color-border-checkbox',
  '--brand-v2-color-border-input': '--color-border',
  '--brand-v2-color-danger-bg': '--color-danger-soft',
  '--brand-v2-color-danger-text': '--color-danger-strong',
  '--brand-v2-color-danger': '--color-danger',
  '--brand-v2-color-warning-bg': '--color-warning-soft',
  '--brand-v2-font-family-display': '--font-display',
  '--brand-v2-font-family-body': '--font-body',
  '--brand-v2-font-montserrat': '--font-display-src',
  '--brand-v2-font-hanken': '--font-body-src',
};

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => a !== '--dry');
const EXT = new Set(['.tsx', '.ts', '.css']);
// Procesa TODO, incluido el file de defs (renombra sus definiciones a canónico).
const SKIP_FILES = new Set();

let filesChanged = 0;
let repl = 0;

function transform(src) {
  let out = src;
  let n = 0;
  // Fase 1: mapeo específico (ordenar claves por longitud desc para evitar prefijos parciales).
  for (const from of Object.keys(MAP).sort((a, b) => b.length - a.length)) {
    const to = MAP[from];
    const parts = out.split(from);
    if (parts.length > 1) {
      n += parts.length - 1;
      out = parts.join(to);
    }
  }
  // Fase 2: strip del resto de --brand-v2-  → --
  const before = out;
  out = out.replace(/--brand-v2-/g, '--');
  if (out !== before) n += (before.match(/--brand-v2-/g) || []).length;
  // Fase 3: primary como TEXTO → text-strong (lima no es color de texto).
  out = out.replace(/text-\[(?:color:)?var\(--color-primary\)\]/g, (m) => {
    n += 1;
    return 'text-[color:var(--color-text-strong)]';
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
  if (SKIP_FILES.has(basename(p))) return;
  const src = readFileSync(p, 'utf8');
  const { out, n } = transform(src);
  if (n > 0) {
    repl += n;
    filesChanged += 1;
    if (dry) console.log(`  ${p}: ${n}`);
    else writeFileSync(p, out);
  }
}

for (const p of paths) walk(p);
console.log(`\n${dry ? '[DRY] ' : ''}${repl} reemplazos en ${filesChanged} archivos.`);

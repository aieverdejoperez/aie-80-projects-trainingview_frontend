// Codemod — tokeniza `tracking-[Xem]` (letter-spacing) y `leading-[N]` (line-height)
// arbitrarios a las escalas semánticas de Tailwind (tracking-* / leading-*).
//
// Tailwind ya expone escalas theme-referenced para ambos; usarlas las hace
// consistentes. La tipografía fina es forgiving → "nearest" es aceptable.
//
// Uso:
//   node scripts/codemod-tracking-leading.mjs --dry features shared components app   (preview)
//   node scripts/codemod-tracking-leading.mjs features shared components app          (aplica)
//
// QUÉ TOCA y QUÉ NO:
//   tracking-[Xem]   → nearest de la escala letter-spacing → tracking-<name>
//   tracking-[Npx]   → SE DEJA (letter-spacing absoluto en px, fuera de la escala em)
//   tracking-[var()] → SE DEJA (ya es un token referenciado)
//   leading-[N]      → (unitless) nearest de la escala line-height → leading-<name>
//   leading-[Npx]    → SE DEJA (line-height absoluto, no escala)
//   leading-[var()]  → SE DEJA (ya es un token referenciado)
//
// Si un valor parseable no cae en la tabla, se reporta como "sin mapear" y se deja.

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

// --- Escala letter-spacing de Tailwind (em). nearest por distancia absoluta. ---
const TRACKING_SCALE = [
  { name: 'tighter', em: -0.05 },
  { name: 'tight', em: -0.025 },
  { name: 'normal', em: 0 },
  { name: 'wide', em: 0.025 },
  { name: 'wider', em: 0.05 },
  { name: 'widest', em: 0.1 },
];

// --- Escala line-height de Tailwind (unitless). nearest por distancia absoluta. ---
const LEADING_SCALE = [
  { name: 'none', n: 1 },
  { name: 'tight', n: 1.25 },
  { name: 'snug', n: 1.375 },
  { name: 'normal', n: 1.5 },
  { name: 'relaxed', n: 1.625 },
  { name: 'loose', n: 2 },
];

function nearest(scale, key, value) {
  let best = scale[0];
  let bestDist = Math.abs(scale[0][key] - value);
  for (const entry of scale) {
    const d = Math.abs(entry[key] - value);
    if (d < bestDist) {
      best = entry;
      bestDist = d;
    }
  }
  return best;
}

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const paths = args.filter((a) => a !== '--dry');
const EXT = new Set(['.tsx', '.ts']);

let filesChanged = 0;
let trackingReplacements = 0;
let leadingReplacements = 0;

// Frecuencias por valor (para el reporte de mapeo) y conjuntos de "dejados".
const trackingMapped = new Map(); // "tracking-[Xem]" -> { to, count }
const leadingMapped = new Map(); // "leading-[N]"   -> { to, count }
const trackingLeft = new Map(); // valor crudo -> count (px / var / sin mapear)
const leadingLeft = new Map(); // valor crudo -> count (px / var / sin mapear)
const trackingUnmapped = new Map();
const leadingUnmapped = new Map();

function bump(map, key, extra) {
  const cur = map.get(key);
  if (cur) {
    cur.count += 1;
  } else {
    map.set(key, { count: 1, ...extra });
  }
}

function bumpCount(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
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
  processFile(p);
}

// Captura el contenido completo entre corchetes para poder discriminar em / px / var.
const TRACKING_RE = /tracking-\[([^\]]+)\]/g;
const LEADING_RE = /leading-\[([^\]]+)\]/g;

const SIGNED_NUM = /^-?\d+(?:\.\d+)?$/;

function processFile(file) {
  const src = readFileSync(file, 'utf8');
  let count = 0;

  let out = src.replace(TRACKING_RE, (full, inner) => {
    const v = inner.trim();
    // Dejar var() y px: no son escala em.
    if (v.startsWith('var(')) {
      bumpCount(trackingLeft, full);
      return full;
    }
    const emMatch = /^(-?\d+(?:\.\d+)?)em$/.exec(v);
    if (!emMatch) {
      // px raros u otras unidades → dejar.
      bumpCount(trackingLeft, full);
      if (/px\]?$/.test(v) === false && !v.endsWith('em')) {
        bumpCount(trackingUnmapped, full);
      }
      return full;
    }
    const em = Number.parseFloat(emMatch[1]);
    const hit = nearest(TRACKING_SCALE, 'em', em);
    const replacement = `tracking-${hit.name}`;
    count += 1;
    trackingReplacements += 1;
    bump(trackingMapped, full, { to: replacement, em });
    return replacement;
  });

  out = out.replace(LEADING_RE, (full, inner) => {
    const v = inner.trim();
    // Dejar var() y px: line-height absoluto / token referenciado.
    if (v.startsWith('var(')) {
      bumpCount(leadingLeft, full);
      return full;
    }
    if (/px$/.test(v)) {
      bumpCount(leadingLeft, full);
      return full;
    }
    if (!SIGNED_NUM.test(v)) {
      // rem, %, calc, etc. → dejar + reportar como sin mapear.
      bumpCount(leadingLeft, full);
      bumpCount(leadingUnmapped, full);
      return full;
    }
    const n = Number.parseFloat(v);
    const hit = nearest(LEADING_SCALE, 'n', n);
    const replacement = `leading-${hit.name}`;
    count += 1;
    leadingReplacements += 1;
    bump(leadingMapped, full, { to: replacement, n });
    return replacement;
  });

  if (count > 0) {
    filesChanged += 1;
    if (dry) {
      console.log(`  ${file}: ${count} (dry)`);
    } else {
      writeFileSync(file, out);
    }
  }
}

for (const p of paths) walk(p);

// ----------------------------- Reporte -----------------------------
function printMapTable(title, map, valueKey) {
  console.log(`\n${title}`);
  const rows = [...map.entries()].sort((a, b) => b[1].count - a[1].count);
  if (rows.length === 0) {
    console.log('  (ninguno)');
    return;
  }
  for (const [from, info] of rows) {
    console.log(
      `  ${String(info.count).padStart(4)}×  ${from.padEnd(22)} → ${info.to}   (${info[valueKey]})`,
    );
  }
}

function printLeftTable(title, map) {
  console.log(`\n${title}`);
  const rows = [...map.entries()].sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) {
    console.log('  (ninguno)');
    return;
  }
  for (const [from, n] of rows) {
    console.log(`  ${String(n).padStart(4)}×  ${from}`);
  }
}

console.log(`\n${dry ? '[DRY] ' : ''}=== TRACKING (letter-spacing) ===`);
printMapTable('Mapeados (tracking-[Xem] → tracking-<name>):', trackingMapped, 'em');
printLeftTable('Dejados (var() / px / no-em):', trackingLeft);

console.log(`\n${dry ? '[DRY] ' : ''}=== LEADING (line-height) ===`);
printMapTable('Mapeados (leading-[N] → leading-<name>):', leadingMapped, 'n');
printLeftTable('Dejados (var() / px / no-unitless):', leadingLeft);

if (trackingUnmapped.size > 0 || leadingUnmapped.size > 0) {
  console.log('\nValores SIN mapear (parseables pero fuera de escala — revisar):');
  for (const [v, n] of [...trackingUnmapped.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${v} ×${n}`);
  }
  for (const [v, n] of [...leadingUnmapped.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${v} ×${n}`);
  }
}

console.log(
  `\n${dry ? '[DRY] ' : ''}Totales: ${trackingReplacements} tracking + ${leadingReplacements} leading = ${
    trackingReplacements + leadingReplacements
  } reemplazos en ${filesChanged} archivos.`,
);

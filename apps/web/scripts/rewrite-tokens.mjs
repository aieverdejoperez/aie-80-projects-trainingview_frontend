#!/usr/bin/env node
// rewrite-tokens.mjs — mechanical hex/literal-utility → token rewriter.
//
// Reads every .ts/.tsx file under app/, components/, lib/, features/ and
// rewrites known hex literals + `bg-white` / `border-white` etc. into their
// design-system token equivalents. The map below is exhaustive and explicit;
// any hex not on the map is left untouched (audit will keep flagging it).
//
// Usage:
//   node scripts/rewrite-tokens.mjs            # apply
//   node scripts/rewrite-tokens.mjs --dry      # report what would change

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { cwd } from 'node:process';

const ROOT = cwd();
const SCAN_DIRS = ['app', 'components', 'lib', 'features', 'shared'];
const EXT = new Set(['.ts', '.tsx']);
const SKIP = [
  'node_modules',
  '.next',
  'out',
  'build',
  'coverage',
  '.git',
  'lib/theme',
  'shared/design',
];
const SKIP_FILES = new Set(['app/globals.css']);

const isDry = process.argv.includes('--dry');

// ── Token map: every hex below is mapped 1-to-1 to the canonical token.
// Case-insensitive on hex; pattern matches utility forms like `bg-[#1e3575]`,
// `text-[#1e3575]`, `border-[#1e3575]`, `ring-[#1e3575]`, `from-[#1e3575]`,
// `to-[#1e3575]`, `via-[#1e3575]`, plus `color:#1e3575` inline styles.
const HEX_TO_TOKEN = new Map([
  // brand navy
  ['1e3575', 'var(--color-primary)'],
  ['142452', 'var(--color-primary-deep)'],
  ['0f1e4d', 'var(--color-primary-deep)'],
  ['4f63f5', 'var(--color-primary-light)'],
  ['171717', 'var(--color-text-strong)'],
  // teal accent / training
  ['0d9488', 'var(--color-training)'],
  ['ccfbf1', 'var(--color-training-soft)'],
  ['5eead4', 'var(--color-accent)'],
  // surfaces
  ['fbfbf9', 'var(--color-bg)'],
  ['ffffff', 'var(--color-surface)'],
  ['fff', 'var(--color-surface)'],
  // borders
  ['e5e5e5', 'var(--color-border)'],
  ['f5f5f5', 'var(--color-border-soft)'],
  // text
  ['404040', 'var(--color-text)'],
  ['737373', 'var(--color-text-muted)'],
  ['a3a3a3', 'var(--color-text-faint)'],
  ['1f2937', 'var(--color-text-strong)'],
  // semantics — base + extended shades
  ['16a34a', 'var(--color-success)'],
  ['29c740', 'var(--color-success)'],
  ['dc2626', 'var(--color-danger)'],
  ['ff5e57', 'var(--color-danger)'],
  ['f59e0b', 'var(--color-warn)'],
  ['fffbeb', 'var(--color-warn)'],
  ['d97706', 'var(--color-warn)'],
  ['92400e', 'var(--color-warn)'],
  ['f97316', 'var(--color-warn)'],
  ['ffbd2e', 'var(--color-warn)'],
  ['0ea5e9', 'var(--color-info)'],
  ['0f7570', 'var(--color-training)'],
  ['3859f7', 'var(--color-primary-light)'],
  ['8b5cf6', 'var(--color-bussines)'],
  // Nav / decorative accents. Estos cinco apuntaban a la paleta de deportes de
  // theme.css, retirada en 2026-07: el color de un deporte lo sirve el catálogo en
  // `colorHex` y no hay token de tema que lo represente. Van al token semántico más
  // cercano, que es lo que este codemod hace con el resto.
  ['06b6d4', 'var(--color-info)'],
  ['ef4444', 'var(--color-danger)'],
  ['ec4899', 'var(--color-bussines)'],
  ['14b8a6', 'var(--color-success)'],
  ['7c3aed', 'var(--color-bussines)'],
  // Neutral / generic accents → closest brand token
  ['10b981', 'var(--color-success)'],
  ['6366f1', 'var(--color-primary-light)'],
  ['0fb882', 'var(--color-training)'],
  ['3b82f6', 'var(--color-info)'],
  ['6b7280', 'var(--color-text-muted)'],
  // business
  ['8c5cf5', 'var(--color-bussines)'],
  ['ede9fe', 'var(--color-bussines-soft)'],
]);

// Tailwind class-name rewrites (string equality on the matched class fragment).
const CLASS_REWRITES = [
  // bg-white / border-white / ring-white standalone (NOT followed by `/` or `-`)
  [/\bbg-white(?![\/\-])/g, 'bg-[var(--color-surface)]'],
  [/\bborder-white(?![\/\-])/g, 'border-[var(--color-surface)]'],
  [/\bring-white(?![\/\-])/g, 'ring-[var(--color-surface)]'],
  // Hardcoded radius values map to the design tokens.
  [/\brounded-\[6px\]/g, 'rounded-[var(--radius-sm)]'],
  [/\brounded-\[8px\]/g, 'rounded-[var(--radius-md)]'],
  [/\brounded-\[12px\]/g, 'rounded-[var(--radius-lg)]'],
  [/\brounded-\[16px\]/g, 'rounded-[var(--radius-xl)]'],
];

let touched = 0;
let total = 0;
const perFile = [];

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (
      SKIP.some(
        (skip) =>
          entry === skip.split('/').pop() && dir.endsWith(skip.split('/').slice(0, -1).join('/')),
      )
    )
      continue;
    if (SKIP.includes(entry)) continue;
    const full = join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      const rel = relative(ROOT, full).replace(/\\/g, '/');
      if (SKIP.some((s) => rel === s || rel.startsWith(`${s}/`))) continue;
      yield* walk(full);
    } else {
      const idx = entry.lastIndexOf('.');
      if (idx > -1 && EXT.has(entry.slice(idx))) {
        const rel = relative(ROOT, full).replace(/\\/g, '/');
        if (!SKIP_FILES.has(rel)) yield full;
      }
    }
  }
}

function rewriteContent(text) {
  let out = text;
  let changes = 0;

  // Hex rewrites in 3 contexts.
  for (const [hex, token] of HEX_TO_TOKEN) {
    const hexCi = hex.toLowerCase();

    // Pattern A: bracketed utility — `bg-[#HEX]`, `text-[#HEX]`, etc.
    const reBracket = new RegExp(`\\[#${hexCi}\\b`, 'gi');
    out = out.replace(reBracket, () => {
      changes += 1;
      return `[${token}`;
    });

    // Pattern B: inline CSS value — `color: #HEX;` or `: #HEX,`
    const reColon = new RegExp(`(:\\s*)#${hexCi}\\b`, 'gi');
    out = out.replace(reColon, (m, prefix) => {
      changes += 1;
      return `${prefix}${token}`;
    });

    // Pattern C: quoted standalone hex in JS/JSX (style objects, props)
    const reQuoted = new RegExp(`(['"\`])#${hexCi}(['"\`])`, 'gi');
    out = out.replace(reQuoted, (m, q1, q2) => {
      changes += 1;
      return `${q1}${token}${q2}`;
    });
  }

  // Class rewrites for bg-white / border-white / ring-white.
  for (const [re, replacement] of CLASS_REWRITES) {
    out = out.replace(re, () => {
      changes += 1;
      return replacement;
    });
  }

  return { text: out, changes };
}

for (const dir of SCAN_DIRS) {
  const full = join(ROOT, dir);
  try {
    statSync(full);
  } catch {
    continue;
  }
  for (const file of walk(full)) {
    total += 1;
    const original = readFileSync(file, 'utf8');
    const { text, changes } = rewriteContent(original);
    if (changes > 0) {
      touched += 1;
      perFile.push({ file: relative(ROOT, file).replace(/\\/g, '/'), changes });
      if (!isDry) writeFileSync(file, text, 'utf8');
    }
  }
}

perFile.sort((a, b) => b.changes - a.changes);
const top = perFile.slice(0, 15);

console.log(
  `${isDry ? '[dry-run]' : '[applied]'} files scanned ${total} · files changed ${touched} · total edits ${perFile.reduce((acc, p) => acc + p.changes, 0)}`,
);
console.log('');
console.log('top changed files:');
for (const { file, changes } of top) {
  console.log(`  ${file.padEnd(60, ' ')} ${changes}`);
}
if (perFile.length > top.length) {
  console.log(`  … and ${perFile.length - top.length} more`);
}

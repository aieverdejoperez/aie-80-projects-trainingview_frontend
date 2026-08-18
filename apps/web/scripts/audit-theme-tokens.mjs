#!/usr/bin/env node
/**
 * Theme-token compliance auditor.
 *
 * Escanea app/ + components/ y reporta el uso de:
 *  - bg-white / border-white / ring-white (ERROR — no respetan tema dark)
 *  - text-white fuera de superficies brand (WARNING)
 *  - Gradients hardcoded `from-[rgb(79,99,245)]` / `to-[rgb(56,89,247)]` (ERROR)
 *  - Hex en clases utilitarias `bg-[#…]` / `text-[#…]` / `border-[#…]` no whitelisted (WARNING)
 *  - rgba(30,53,117,…) y similares de navy/teal hardcoded (ERROR — usar color-mix con var)
 *
 * Uso: `npm run tokens:audit` o `node frontend/scripts/audit-theme-tokens.mjs`.
 * Exit code 1 si encuentra ERRORs (gate de pre-commit / CI).
 *
 * Whitelist: hex / rgb tolerados se listan al final del archivo.
 */

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// CLI: `--scope=new` restringe el escaneo a la superficie de la nueva arquitectura
// (`features/` + `shared/`). Esta superficie DEBE estar limpia y CI bloquea sobre ella.
// `--scope=all` (default) cubre la deuda legacy para tracking del burndown.
const cliArgs = process.argv.slice(2);
const scopeArg = cliArgs.find((a) => a.startsWith('--scope='))?.split('=')[1] ?? 'all';

const SCAN_DIRS =
  scopeArg === 'new' ? ['features', 'shared'] : ['app', 'components', 'features', 'shared'];
// Extensiones
const EXTS = new Set(['.tsx', '.ts', '.jsx', '.js']);
// Carpetas/archivos excluidos
const EXCLUDE = new Set(['node_modules', '.next', 'tests', '__tests__', 'mocks']);

// ─────────────── REGLAS ───────────────
const RULES = [
  {
    id: 'tv-no-bg-white',
    severity: 'ERROR',
    // Sin sufijo /opacity — `bg-white/10` es overlay intencional sobre brand backgrounds.
    pattern: /\bbg-white(?![\/-])/g,
    message: 'Reemplaza `bg-white` por `bg-[color:var(--color-surface)]`.',
  },
  {
    id: 'tv-no-border-white',
    severity: 'ERROR',
    pattern: /\bborder-white(?![\/-])/g,
    message: 'Reemplaza `border-white` por `border-[color:var(--color-surface)]`.',
  },
  {
    id: 'tv-no-ring-white',
    severity: 'ERROR',
    pattern: /\bring-white(?![\/-])/g,
    message: 'Reemplaza `ring-white` por `ring-[color:var(--color-surface)]`.',
  },
  {
    id: 'tv-no-text-white',
    severity: 'WARNING',
    pattern: /\btext-white(?![\/-])/g,
    message:
      'Evita `text-white` directo en superficies claras. Usa tokens semánticos de texto `var(--color-text-*)`.',
  },
  {
    id: 'tv-no-tailwind-palette',
    severity: 'WARNING',
    pattern:
      /\b(?:bg|text|border|ring|outline|from|to|via|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g,
    message:
      'Evita clases estáticas de paleta Tailwind. Usa tokens semánticos del tema (`var(--color-*)`).',
  },
  {
    id: 'tv-no-indigo-gradient',
    severity: 'ERROR',
    pattern:
      /(?:from|to|via)-\[rgb\(\s*79\s*,\s*99\s*,\s*245\s*\)\]|(?:from|to|via)-\[rgb\(\s*56\s*,\s*89\s*,\s*247\s*\)\]/g,
    message:
      'Gradient indigo legacy hardcoded. Usa `style={{ background: "linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))" }}`.',
  },
  {
    id: 'tv-no-navy-rgba',
    severity: 'ERROR',
    pattern: /rgba\(\s*30\s*,\s*53\s*,\s*117\s*,/g,
    message:
      'rgba(30,53,117,…) navy hardcoded. Usa `color-mix(in srgb, var(--color-primary) NN%, transparent)`.',
  },
  {
    id: 'tv-no-deep-navy-rgba',
    severity: 'ERROR',
    pattern: /rgba\(\s*15\s*,\s*30\s*,\s*77\s*,/g,
    message:
      'rgba(15,30,77,…) deep navy hardcoded. Usa color-mix con `var(--color-primary-deep)` o tokens de shadow.',
  },
  {
    id: 'tv-hex-in-utility',
    severity: 'WARNING',
    // bg-[#xxx] / text-[#xxx] / border-[#xxx] / from-[#xxx] / to-[#xxx] / via-[#xxx] / shadow-[…#xxx…]
    pattern:
      /(?:bg|text|border|ring|outline|from|to|via|fill|stroke|caret|decoration|placeholder|accent)-\[#[0-9a-fA-F]{3,8}\]/g,
    message:
      'Color hex hardcoded en utility Tailwind. Considera token: `var(--color-primary)`, `var(--color-text-strong)`, etc.',
  },
  {
    id: 'tv-no-arbitrary-text-size',
    severity: 'WARNING',
    // Tamaño de fuente literal `text-[14.5px]` — se salta la escala tipográfica y rompe el
    // reskin v2 por token-swap. Migrado en bloque vía scripts/codemod-typescale.mjs.
    pattern: /\btext-\[\d+(?:\.\d+)?px\]/g,
    message:
      'Tamaño de fuente literal. Usa la escala tipográfica (text-3xs … text-7xl; tokens --text-* en app/globals.css). Codemod: scripts/codemod-typescale.mjs.',
  },
  {
    id: 'tv-no-arbitrary-radius',
    severity: 'WARNING',
    // Radio literal `rounded-[Npx]` — se salta la escala. NO matchea rounded-[var(...)] ni [N%].
    pattern: /\brounded-\[\d+(?:\.\d+)?px\]/g,
    message:
      'Radius literal. Usa la escala: rounded-sm/md/lg/xl (tokens --radius-* en globals.css). Codemod: scripts/codemod-radius.mjs.',
  },
  {
    id: 'tv-no-arbitrary-tracking',
    severity: 'WARNING',
    // letter-spacing literal en em `tracking-[0.14em]`. NO matchea tracking-[var(...)] ni px.
    pattern: /\btracking-\[-?\d+(?:\.\d+)?em\]/g,
    message:
      'Letter-spacing literal. Usa la escala tracking-tight/normal/wide/wider/widest. Codemod: scripts/codemod-tracking-leading.mjs.',
  },
  {
    id: 'tv-no-arbitrary-leading',
    severity: 'WARNING',
    // line-height unitless literal `leading-[1.5]`. NO matchea leading-[var(...)] ni px absoluto.
    pattern: /\bleading-\[\d+(?:\.\d+)?\]/g,
    message:
      'Line-height literal. Usa la escala leading-none/tight/snug/normal/relaxed/loose. Codemod: scripts/codemod-tracking-leading.mjs.',
  },
];

// ─────────────── WHITELIST ───────────────
// Líneas que matchean un patrón pero son OK por contexto. Lista de regex aplicadas a la LÍNEA completa.
const LINE_WHITELIST = [
  // Logos/SVG hardcoded (Google brand colors, Apple)
  /fill="#4285F4"|fill="#34A853"|fill="#FBBC05"|fill="#EA4335"/,
  // Microsoft brand tiles (4 colores oficiales del logo cuadrado)
  /fill="#F25022"|fill="#7FBA00"|fill="#00A4EF"|fill="#FFB900"/,
  // Theme tile previews — los hex vienen del objeto theme (preview real)
  /style=\{\{[^}]*background:[^}]*theme\./,
  // Footer landing tiene navy fixed (hero brand splash) — TODO refactorizar Fase 4
  /components[\\/]+landing[\\/]+footer\.tsx/,
  // Definición canónica de TV_THEMES en themes.ts (es la source of truth, contiene hex)
  /lib[\\/]+theme[\\/]+themes\.ts/,
  // Comentarios o referencias en doc strings
  /^\s*\*|^\s*\/\/|\/\*/,
];

// Archivos enteros excluidos (paths relativos)
const FILE_WHITELIST = new Set([
  'lib/theme/themes.ts',
  'components/nav/theme-picker.tsx', // tile previews leen del objeto theme
  'components/landing/footer.tsx', // landing legacy — refactorizar en fase 4
]);

// ─────────────── WALK ───────────────
async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDE.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walk(full);
    } else if (EXTS.has(path.extname(entry.name))) {
      yield full;
    }
  }
}

function isFileWhitelisted(relPath) {
  return FILE_WHITELIST.has(relPath.replace(/\\/g, '/'));
}

function isLineWhitelisted(line) {
  return LINE_WHITELIST.some((re) => re.test(line));
}

// ─────────────── MAIN ───────────────
async function main() {
  const violations = [];
  const stats = { filesScanned: 0, errors: 0, warnings: 0 };

  for (const dir of SCAN_DIRS) {
    const abs = path.join(ROOT, dir);
    try {
      for await (const file of walk(abs)) {
        const rel = path.relative(ROOT, file);
        if (isFileWhitelisted(rel)) continue;
        stats.filesScanned += 1;
        const content = await readFile(file, 'utf8');
        const lines = content.split(/\r?\n/);
        for (let i = 0; i < lines.length; i += 1) {
          const line = lines[i];
          if (isLineWhitelisted(line)) continue;
          for (const rule of RULES) {
            rule.pattern.lastIndex = 0;
            const matches = [...line.matchAll(rule.pattern)];
            if (matches.length === 0) continue;
            for (const m of matches) {
              violations.push({
                file: rel.replace(/\\/g, '/'),
                line: i + 1,
                col: (m.index ?? 0) + 1,
                rule: rule.id,
                severity: rule.severity,
                snippet: line.trim().slice(0, 140),
                match: m[0],
                message: rule.message,
              });
              if (rule.severity === 'ERROR') stats.errors += 1;
              else stats.warnings += 1;
            }
          }
        }
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  const RESET = '\x1b[0m';
  const RED = '\x1b[31m';
  const YELLOW = '\x1b[33m';
  const GREEN = '\x1b[32m';
  const DIM = '\x1b[2m';
  const BOLD = '\x1b[1m';

  console.log(`\n${BOLD}TrainingView · Theme Token Compliance${RESET}`);
  console.log(`${DIM}Scanned ${stats.filesScanned} files in [${SCAN_DIRS.join(', ')}]${RESET}\n`);

  if (violations.length === 0) {
    console.log(
      `${GREEN}✓ Sin violaciones. Todos los componentes consumen tokens del tema.${RESET}\n`,
    );
    process.exit(0);
  }

  // Agrupar por archivo
  const byFile = new Map();
  for (const v of violations) {
    if (!byFile.has(v.file)) byFile.set(v.file, []);
    byFile.get(v.file).push(v);
  }

  for (const [file, items] of byFile) {
    console.log(`${BOLD}${file}${RESET}`);
    for (const v of items) {
      const tag = v.severity === 'ERROR' ? `${RED}ERROR${RESET}` : `${YELLOW}WARN ${RESET}`;
      console.log(`  ${DIM}${v.line}:${v.col}${RESET}  ${tag}  ${BOLD}${v.rule}${RESET}`);
      console.log(`    ${DIM}match:${RESET} ${v.match}`);
      console.log(`    ${DIM}line :${RESET} ${v.snippet}`);
      console.log(`    ${DIM}fix  :${RESET} ${v.message}`);
    }
    console.log('');
  }

  console.log(
    `${BOLD}Resumen:${RESET} ${RED}${stats.errors} ERROR${RESET} · ${YELLOW}${stats.warnings} WARNING${RESET}\n`,
  );

  if (stats.errors > 0) {
    console.log(
      `${RED}✗${RESET} Bloqueante. Corrige los ERRORs antes de commitear.\n` +
        `${DIM}Detalle: docs/THEME_TOKEN_COMPLIANCE.md${RESET}\n`,
    );
    process.exit(1);
  }
  console.log(
    `${YELLOW}!${RESET} Solo warnings. Revisa si aplicar tokens mejora la consistencia.\n`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('audit-theme-tokens crashed:', err);
  process.exit(2);
});

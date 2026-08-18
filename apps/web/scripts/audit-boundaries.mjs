#!/usr/bin/env node
// audit-boundaries.mjs — enforces architectural boundaries that Biome alone
// cannot express. Run from pre-commit and CI.
//
// Rules (all errors block CI):
//   B1 features/X/** MUST NOT import from features/Y/** (cross-feature)
//   B2 app/** MUST NOT import from features/X/internal paths (must use barrel)
//   B3 shared/** MUST NOT import from features/** or app/**
//   B4 raw <button> JSX outside shared/ui/primitives/button.tsx
//   B5 raw <input> JSX outside shared/ui/primitives/{input,checkbox}.tsx
//   B6 `useForm(` from react-hook-form outside shared/forms/use-typed-form.ts
//   B7 hex color literals outside shared/design/ (excludes tests + theme defs)
//   B8 *-view.tsx files MUST NOT import from any api/ path
//      — view layer is pure presentation, data wiring belongs in *-container.tsx
//   B9 NO literal product nav paths ('/home', '/auth/login', '/inicio', …) in
//      JSX/router code — every URL comes from ROUTES builders (lib/routes/gen.ts),
//      the registry is the SSoT (routing-002). Catches both EN canonical and ES
//      legacy slugs. Data layer (features/*/api/**) and admin are exempt.
//   B10 Toda pantalla con marcador `// figma-frame:` en su `<screen>-view.tsx`
//       DEBE tener `<screen>-view-props.ts` + `<screen>-container.tsx` hermanos,
//       y el view debe importar su tipo de props desde `./<screen>-view-props`.
//       El marcador es el opt-in: las pantallas legacy sin marcador no se enforce.
//       — hace imposible la "página única" monolítica (design-import-safe).
//
// Usage: node scripts/audit-boundaries.mjs

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { cwd, exit } from 'node:process';

const ROOT = cwd();

// --- B9 setup: segmentos prohibidos como literal de path -------------------
// Canónicos derivados del registro generado (sync automático con config.ts) +
// legacy en español/plano que NUNCA deben reaparecer (regresión routing-002).
let CANON_SEGMENTS = new Set();
try {
  const routesJson = JSON.parse(readFileSync(join(ROOT, 'lib/routes/routes.json'), 'utf8'));
  CANON_SEGMENTS = new Set(
    Object.values(routesJson.paths)
      .map((p) => String(p).split('/')[1])
      .filter(Boolean),
  );
  // El área admin migra en su propia fase (FASE 2D del plan SDD). Hasta entonces
  // sus literales /admin/* no se enforce aquí — su propio guard llegará con ella.
  CANON_SEGMENTS.delete('admin');
} catch {
  // sin routes.json el guard de canónicos se desactiva; los legacy siguen activos.
}
const LEGACY_SEGMENTS = [
  'inicio',
  'mensajes',
  'negocio',
  'empresa',
  'soporte',
  'casos',
  'carreras',
  'login',
  'register',
  'recovery',
  'sesiones',
  'temporadas',
  'actividades',
  'biblioteca',
];
const BANNED_SEGMENTS = [...new Set([...CANON_SEGMENTS, ...LEGACY_SEGMENTS])].sort(
  (a, b) => b.length - a.length,
);
// quote/backtick + /seg con boundary (no parte de una palabra mayor).
const PATH_LITERAL_RE = new RegExp(`['"\`]/(${BANNED_SEGMENTS.join('|')})(?![A-Za-z0-9-])`);
/**
 * Un literal que apunta a un ARCHIVO —`/monitoring/lift.jpg`— no es navegación: es un
 * asset servido desde `public/`. El registro de rutas no lo gobierna y exigirle un
 * builder sólo obligaría a inventar uno para una imagen.
 *
 * Pasaba de verdad: una carpeta de `public/` que se llama igual que un segmento de ruta
 * (`public/monitoring/*` junto a la ruta `/monitoring`) convertía nueve `<Image src>` en
 * nueve violaciones B9 y dejaba el pre-commit en rojo para todo el equipo.
 *
 * Se exime POR EXTENSIÓN, nunca por carpeta: `/monitoring` sigue denunciándose y
 * `/monitoring/lift.jpg` no.
 */
const ASSET_LITERAL_RE =
  /['"`]\/[^'"`]*\.(?:png|jpe?g|svg|webp|avif|gif|ico|mp4|webm|mp3|pdf|txt|xml|css|js|woff2?)(?:[?#][^'"`]*)?['"`]/g;
// Superficie donde puede aparecer navegación: UI + libs + mocks/contracts.
// Se excluye lib/routes/ (el propio registro) dentro de scanNav.
const NAV_DIRS = ['app', 'features', 'shared', 'components', 'lib'];

// CLI: `--scope=new` scans only the new architecture surface (features/, shared/, app/),
// which MUST be clean. `--scope=all` (default) scans legacy too — useful for tracking
// the migration burndown but not enforced in CI yet.
const args = process.argv.slice(2);
const scopeArg = args.find((a) => a.startsWith('--scope='))?.split('=')[1] ?? 'all';

// `--scope=new` covers only the modules built under the new architecture
// contract (features/ + shared/). They MUST stay clean and CI gates on this.
// `--scope=all` includes legacy (app/ + components/ + lib/ + hooks/) so the
// migration burndown is visible but not enforced yet.
const SCAN_DIRS =
  scopeArg === 'new'
    ? ['features', 'shared']
    : ['app', 'features', 'shared', 'components', 'lib', 'hooks'];
const EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
const SKIP_PATHS = ['node_modules', '.next', 'out', 'build', 'coverage', '.git'];

/** @type {Array<{rule:string,file:string,line:number,message:string}>} */
const violations = [];

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_PATHS.includes(entry)) continue;
    const full = join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      yield* walk(full);
    } else {
      const idx = entry.lastIndexOf('.');
      if (idx > -1 && EXT.has(entry.slice(idx))) yield full;
    }
  }
}

function record(rule, file, line, message) {
  violations.push({
    rule,
    file: relative(ROOT, file).replace(/\\/g, '/'),
    line,
    message,
  });
}

function scan(file) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const rel = relative(ROOT, file).replace(/\\/g, '/');

  const inFeatures = rel.startsWith('features/');
  const featureName = inFeatures ? rel.split('/')[1] : null;
  const inApp = rel.startsWith('app/');
  const inShared = rel.startsWith('shared/');
  const isButtonPrimitive =
    rel === 'shared/ui/primitives/button.tsx' || rel === 'shared/ui/primitives/social-button.tsx';
  const isInputPrimitive =
    rel === 'shared/ui/primitives/input.tsx' ||
    rel === 'shared/ui/primitives/checkbox.tsx' ||
    rel === 'shared/ui/primitives/otp-input.tsx' ||
    rel === 'shared/ui/composites/password-field.tsx';
  const isTypedFormFile = rel === 'shared/forms/use-typed-form.ts';
  const isDesignFile =
    rel.startsWith('shared/design/') ||
    rel.startsWith('shared/sports-catalog/') ||
    rel.includes('sport-presentation.ts');
  const isThemeFile = rel === 'lib/theme/themes.ts';
  const isTestFile = /\.(test|spec)\.[tj]sx?$/.test(rel);
  // B8: view files must stay pure presentation. Detect `*-view.tsx` and
  // `*-view.ts` anywhere under features/ or shared/.
  const isViewFile = (inFeatures || inShared) && /-view\.tsx?$/.test(rel);

  /**
   * Cabecera del `import` al que pertenece la línea `index`.
   *
   * Las reglas se evalúan sobre la línea que trae el `from '...'`, y en un import de
   * varios nombres eso es la ÚLTIMA línea del statement:
   *
   *     import type {
   *       ClientGrowthPoint,
   *     } from '../api/contracts/business-reports.contract';
   *
   * Buscando `import type` en esa línea el guard nunca lo encontraba y marcaba como
   * wiring de datos un import que es solo de tipos — un falso positivo que bloquea el
   * pre-commit de TODO el repo hasta que alguien colapsa el import a una línea.
   */
  function importHead(source, index) {
    for (let i = index; i >= 0 && index - i < 40; i--) {
      if (/^\s*import\b/.test(source[i] ?? '')) return source[i] ?? '';
    }
    return source[index] ?? '';
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const ln = i + 1;

    // B1 + B2 + B3: import statements
    const importMatch = line.match(/from\s+['"]([^'"]+)['"]/);
    if (importMatch) {
      const target = importMatch[1];

      // B1 cross-feature
      if (inFeatures && target.startsWith('@/features/')) {
        const targetFeature = target.split('/')[2];
        if (targetFeature && targetFeature !== featureName) {
          record(
            'B1',
            file,
            ln,
            `cross-feature import: features/${featureName}/ cannot import features/${targetFeature}/`,
          );
        }
      }

      // B2 app -> features deep
      if (inApp && target.startsWith('@/features/')) {
        const segments = target.split('/').filter(Boolean);
        if (segments.length > 3) {
          record(
            'B2',
            file,
            ln,
            `app imports a deep path inside features/${segments[2]}/; use the feature barrel instead`,
          );
        }
      }

      // B3 shared -> features/app
      if (inShared) {
        if (target.startsWith('@/features/')) {
          record('B3', file, ln, 'shared/ cannot depend on features/');
        }
        if (target.startsWith('@/app/')) {
          record('B3', file, ln, 'shared/ cannot depend on app/');
        }
      }

      // B8 view files must not import runtime data layer (api/contracts/mocks/queries).
      // `import type { ... } from '.../api/...'` queda permitido — tipos no son wiring,
      // son parte del contrato visible que las props del view deben respetar.
      if (isViewFile && !isTestFile) {
        if (/(^|\/)api(\/|$)/.test(target)) {
          const isTypeOnlyImport = /^\s*import\s+type\b/.test(importHead(lines, i));
          if (!isTypeOnlyImport) {
            record(
              'B8',
              file,
              ln,
              `view file imports runtime from api/: ${target} — move the data wiring to the *-container.tsx (type-only imports allowed)`,
            );
          }
        }
      }

      // B6 direct useForm import
      // (Los forms legacy de auth/settings que tenían exención ya están migrados a
      // features/ y borrados — sin exenciones: useForm directo solo en use-typed-form.ts.)
      if (line.includes('useForm') && target === 'react-hook-form' && !isTypedFormFile) {
        record(
          'B6',
          file,
          ln,
          `react-hook-form's useForm() is reserved for shared/forms/use-typed-form.ts — use useTypedForm() instead`,
        );
      }
    }

    // PromoToggle: widget segmented control con role="tab" + iconos X + Apply CTA.
    // RegisterView: IntentTabs role="tab" (B4) + email/username con 4 estados de borde
    // y leading icon (B5) que no encajan con las variantes de Input primitive.
    // Ambos exentos B4+B5.
    // LocaleSwitcher: el trigger es un DropdownMenu.Trigger de Radix (asChild) que
    // necesita un <button> nativo con estilo propio (radius-md, no pill); mapearlo a
    // la primitiva Button cambiaría el look y forzaría un eventId de analytics en cada
    // cambio de idioma. Exento B4 — mismo criterio que promo-toggle/register-view.
    // Onboarding org-tipo/pro-welcome: cards/acciones seleccionables nativas con estilo
    // propio (card grande con borde+fondo de estado, skip-link sutil) que no encajan en
    // las variantes de Button. Exentas B4 — mismo criterio que promo-toggle/register-view.
    // SeasonDetailView: filas master-detail seleccionables (macro/meso) del árbol de
    // periodización en lectura — cards con borde de acento de estado, no encajan en las
    // variantes de Button. Exenta B4 — mismo criterio que org-tipo/pro-welcome.
    const isExemptComponent =
      rel === 'features/auth/components/promo-toggle.tsx' ||
      rel === 'features/auth/components/register-view.tsx' ||
      rel === 'features/onboarding/components/org-tipo-view.tsx' ||
      rel === 'features/onboarding/components/pro-welcome-view.tsx' ||
      rel === 'features/planning/seasons/components/season-detail-view.tsx' ||
      rel === 'shared/i18n/locale-switcher.tsx';

    // B4 raw <button>
    if (/<button[\s>]/.test(line) && !isButtonPrimitive && !isTestFile && !isExemptComponent) {
      // allow legacy components/ui/button.tsx while migration is in flight
      if (rel !== 'components/ui/button.tsx') {
        record('B4', file, ln, 'raw <button> element — import Button from @/shared/ui');
      }
    }

    // B5 raw <input>
    if (/<input[\s/>]/.test(line) && !isInputPrimitive && !isTestFile && !isExemptComponent) {
      if (
        rel !== 'components/ui/input.tsx' &&
        rel !== 'components/ui/checkbox.tsx' &&
        rel !== 'components/ui/otp-input.tsx' &&
        rel !== 'components/ui/password-field.tsx'
      ) {
        record('B5', file, ln, 'raw <input> element — import Input from @/shared/ui');
      }
    }

    // B7 hex literals outside design/theme/tests + theme-picker fixtures.
    // The fixture below contains hex values as DATA (palette swatches shown in
    // the admin theme picker), not as styling — they must remain literal.
    const isThemePickerFixture = rel === 'features/admin/api/mocks/product-config-fixtures.ts';
    if (
      !isDesignFile &&
      !isThemeFile &&
      !isTestFile &&
      !isThemePickerFixture &&
      !rel.includes('session-detail-tabs') &&
      rel !== 'app/globals.css'
    ) {
      // exclude data-* attributes, http URLs, and explicit "//" comments
      const stripped = line.replace(/\/\/.*$/, '').replace(/https?:\/\/\S+/g, '');
      const hex = stripped.match(/#(?:[0-9a-fA-F]{3,8})\b/g);
      if (hex) {
        for (const h of hex) {
          // Tolerate common false positives: hash fragments inside paths/refs are usually # followed by letters and dots
          if (/^#[0-9a-fA-F]{3,8}$/.test(h)) {
            // Allow brand colors of third-party SSO providers — these are
            // legally required to match provider's official palette and cannot
            // be tokenized.
            const SSO_BRAND_HEX = new Set([
              '#4285f4',
              '#34a853',
              '#fbbc05',
              '#ea4335', // Google
              '#f25022',
              '#7fba00',
              '#00a4ef',
              '#ffb900', // Microsoft
              '#000',
              '#000000', // Apple SSO mark
              '#1877f2', // Facebook
            ]);
            if (SSO_BRAND_HEX.has(h.toLowerCase())) continue;
            record('B7', file, ln, `literal hex color ${h} — use var(--color-*) tokens`);
          }
        }
      }
    }
  }

  // B10: view con marcador figma-frame → exige props + container hermanos + import del contrato.
  if (inFeatures && /-view\.tsx$/.test(rel) && !isTestFile) {
    const body = text; // contenido ya leído por scan().
    if (/^\/\/\s*figma-frame:/m.test(body)) {
      const base = rel.replace(/-view\.tsx$/, ''); // p.ej. features/auth/components/login
      const baseName = base.split('/').pop(); // p.ej. login
      const exists = (r) => {
        try {
          statSync(join(ROOT, r));
          return true;
        } catch {
          return false;
        }
      };
      if (!exists(`${base}-view-props.ts`)) {
        record(
          'B10',
          file,
          1,
          `falta el contrato hermano ${baseName}-view-props.ts (toda pantalla = view + props + container)`,
        );
      }
      if (!exists(`${base}-container.tsx`)) {
        record(
          'B10',
          file,
          1,
          `falta el container hermano ${baseName}-container.tsx (no view sin container)`,
        );
      }
      if (!new RegExp(`from ['"]\\./${baseName}-view-props['"]`).test(body)) {
        record(
          'B10',
          file,
          1,
          `el view debe importar su tipo de props de ./${baseName}-view-props (contrato como SSoT)`,
        );
      }
    }
  }
}

// B9 — literal de path de navegación. Pasada propia sobre la superficie de UI
// (NAV_DIRS), independiente del scope, porque la navegación vive repartida entre
// app/, features/, shared/ y components/. Exenta el data layer (features/*/api/**)
// y el área admin (migra en su propia fase; los literales /admin/* se permiten
// temporalmente igual que el set legacy de B6).
function scanNav(file) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  if (/\.(test|spec)\.[tj]sx?$/.test(rel)) return;
  if (rel.startsWith('lib/routes/')) return; // el propio registro
  if (rel.startsWith('components/admin/') || rel.includes('/admin/')) return;
  // NOTA: api/ (contracts/mocks/queries) SÍ se escanea. Los endpoints van sin
  // slash inicial ('auth/login') y no matchean; los literales de PÁGINA con slash
  // (redirect_url: '/settings/...') sí deben usar builders.
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    // ignora comentarios de línea para no falsear sobre docs/ejemplos, y descarta los
    // literales de asset (ver ASSET_LITERAL_RE) antes de buscar rutas.
    const code = lines[i].replace(/\/\/.*$/, '').replace(ASSET_LITERAL_RE, '');
    if (PATH_LITERAL_RE.test(code)) {
      const seg = code.match(PATH_LITERAL_RE)?.[1];
      record(
        'B9',
        file,
        i + 1,
        `literal de path '/${seg}…' — usa un builder de ROUTES (@/lib/routes/gen). El registro es el SSoT (routing-002).`,
      );
    }
  }
}

for (const dir of SCAN_DIRS) {
  const full = join(ROOT, dir);
  try {
    statSync(full);
  } catch {
    continue;
  }
  for (const file of walk(full)) scan(file);
}

for (const dir of NAV_DIRS) {
  const full = join(ROOT, dir);
  try {
    statSync(full);
  } catch {
    continue;
  }
  for (const file of walk(full)) scanNav(file);
}

if (violations.length === 0) {
  exit(0);
}

const byRule = new Map();
for (const v of violations) {
  if (!byRule.has(v.rule)) byRule.set(v.rule, []);
  byRule.get(v.rule).push(v);
}

console.error(`❌ ${violations.length} boundary violation(s)`);
for (const [rule, list] of [...byRule.entries()].sort()) {
  console.error(`\n  ${rule} — ${list.length} violation(s):`);
  for (const v of list.slice(0, 25)) {
    console.error(`    ${v.file}:${v.line}  ${v.message}`);
  }
  if (list.length > 25) console.error(`    … and ${list.length - 25} more`);
}
exit(1);

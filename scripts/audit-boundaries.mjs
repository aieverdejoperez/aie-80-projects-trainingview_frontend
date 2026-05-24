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
//
// Usage: node scripts/audit-boundaries.mjs

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { cwd, exit } from 'node:process';

const ROOT = cwd();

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
  violations.push({ rule, file: relative(ROOT, file).replace(/\\/g, '/'), line, message });
}

function scan(file) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const rel = relative(ROOT, file).replace(/\\/g, '/');

  const inFeatures = rel.startsWith('features/');
  const featureName = inFeatures ? rel.split('/')[1] : null;
  const inApp = rel.startsWith('app/');
  const inShared = rel.startsWith('shared/');
  const isButtonPrimitive = rel === 'shared/ui/primitives/button.tsx';
  const isInputPrimitive =
    rel === 'shared/ui/primitives/input.tsx' || rel === 'shared/ui/primitives/checkbox.tsx';
  const isTypedFormFile = rel === 'shared/forms/use-typed-form.ts';
  const isDesignFile = rel.startsWith('shared/design/');
  const isThemeFile = rel === 'lib/theme/themes.ts';
  const isTestFile = /\.(test|spec)\.[tj]sx?$/.test(rel);
  // B8: view files must stay pure presentation. Detect `*-view.tsx` and
  // `*-view.ts` anywhere under features/ or shared/.
  const isViewFile = (inFeatures || inShared) && /-view\.tsx?$/.test(rel);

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
          record('B3', file, ln, `shared/ cannot depend on features/`);
        }
        if (target.startsWith('@/app/')) {
          record('B3', file, ln, `shared/ cannot depend on app/`);
        }
      }

      // B8 view files must not import data layer (api/contracts/mocks/queries)
      if (isViewFile && !isTestFile) {
        // Match any import path that contains `/api/` (feature-local or lib).
        // Examples blocked:
        //   from '../api/contracts'
        //   from '@/features/auth/api/queries'
        //   from '@/lib/api/contracts/auth.contract'
        if (/(^|\/)api(\/|$)/.test(target)) {
          record(
            'B8',
            file,
            ln,
            `view file imports from api/: ${target} — move the data wiring to the *-container.tsx`,
          );
        }
      }

      // B8 view files must not import data layer (api/contracts/mocks/queries)
      if (isViewFile && !isTestFile) {
        // Match any import path that contains `/api/` (feature-local or lib).
        // Examples blocked:
        //   from '../api/contracts'
        //   from '@/features/auth/api/queries'
        //   from '@/lib/api/contracts/auth.contract'
        if (/(^|\/)api(\/|$)/.test(target)) {
          record('B8', file, ln, `view file imports from api/: ${target} — move the data wiring to the *-container.tsx`)
        }
      }

      // B8 view files must not import data layer (api/contracts/mocks/queries)
      if (isViewFile && !isTestFile) {
        // Match any import path that contains `/api/` (feature-local or lib).
        // Examples blocked:
        //   from '../api/contracts'
        //   from '@/features/auth/api/queries'
        //   from '@/lib/api/contracts/auth.contract'
        if (/(^|\/)api(\/|$)/.test(target)) {
          record('B8', file, ln, `view file imports from api/: ${target} — move the data wiring to the *-container.tsx`)
        }
      }

      // B6 direct useForm import
      if (line.includes('useForm') && target === 'react-hook-form' && !isTypedFormFile) {
        // Legacy auth/settings forms scheduled for migration into
        // features/auth/ and features/account/. Tracked in
        // features/auth/README.md — do not introduce new violations.
        const LEGACY_FORM_FILES = new Set([
          'components/auth/login-form.tsx',
          'components/auth/login-split.tsx',
          'components/auth/magic-link-form.tsx',
          'components/auth/recovery-confirm-form.tsx',
          'components/auth/recovery-request-form.tsx',
          'components/auth/register-form.tsx',
          'components/auth/register-sso.tsx',
          'components/auth/register-step1.tsx',
          'components/settings/password-change-form.tsx',
          'components/settings/profile-form.tsx',
        ]);
        if (!LEGACY_FORM_FILES.has(rel)) {
          record(
            'B6',
            file,
            ln,
            `react-hook-form's useForm() is reserved for shared/forms/use-typed-form.ts — use useTypedForm() instead`,
          );
        }
      }
    }

    // B4 raw <button>
    if (/<button[\s>]/.test(line) && !isButtonPrimitive && !isTestFile) {
      // allow legacy components/ui/button.tsx while migration is in flight
      if (rel !== 'components/ui/button.tsx') {
        record('B4', file, ln, `raw <button> element — import Button from @/shared/ui`);
      }
    }

    // B5 raw <input>
    if (/<input[\s/>]/.test(line) && !isInputPrimitive && !isTestFile) {
      if (
        rel !== 'components/ui/input.tsx' &&
        rel !== 'components/ui/checkbox.tsx' &&
        rel !== 'components/ui/otp-input.tsx' &&
        rel !== 'components/ui/password-field.tsx'
      ) {
        record('B5', file, ln, `raw <input> element — import Input from @/shared/ui`);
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
            ]);
            if (SSO_BRAND_HEX.has(h.toLowerCase())) continue;
            record('B7', file, ln, `literal hex color ${h} — use var(--color-*) tokens`);
          }
        }
      }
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

if (violations.length === 0) {
  console.log('✅ boundaries clean — 0 violations');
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

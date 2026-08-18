const fs = require('node:fs');
const content = fs.readFileSync(
  'apps/back-office/features/admin/api/contracts/sports-catalog.contract.ts',
  'utf-8',
);

const lines = content.split('\n');
const outDir = 'apps/back-office/features/admin/api/contracts/sports-catalog';

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

let currentModule = 'shared.ts';
const modules = {
  'shared.ts': [],
  'sports.contract.ts': [],
  'disciplines.contract.ts': [],
  'exercises.contract.ts': [],
  'metrics.contract.ts': [],
  'factors.contract.ts': [],
  'locales.contract.ts': [],
  'pro.contract.ts': [],
  'activation.contract.ts': [],
};

for (const line of lines) {
  if (line.startsWith('// ── Sports ─')) {
    currentModule = 'sports.contract.ts';
  } else if (line.startsWith('// ── Disciplines ─')) {
    currentModule = 'disciplines.contract.ts';
  } else if (line.startsWith('// ── Baja y reactivación')) {
    currentModule = 'activation.contract.ts';
  } else if (line.startsWith('// ── Exercises ─')) {
    currentModule = 'exercises.contract.ts';
  } else if (line.startsWith('// ── Exercise Definitions & Variants')) {
    currentModule = 'pro.contract.ts';
  } else if (line.startsWith('// ── Metrics ─')) {
    currentModule = 'metrics.contract.ts';
  } else if (line.startsWith('// ── Factors ─')) {
    currentModule = 'factors.contract.ts';
  } else if (line.startsWith('// ── Supported locales')) {
    currentModule = 'locales.contract.ts';
  }

  modules[currentModule].push(line);
}

// Write shared.ts
const sharedContent = modules['shared.ts']
  .join('\n')
  .replace(/const GROUP =/g, 'export const GROUP =')
  .replace(/const CatalogCodeSchema =/g, 'export const CatalogCodeSchema =');
fs.writeFileSync(`${outDir}/shared.ts`, sharedContent);

const fileHeader = `import { apiClient } from '@shared/api';
import { z } from 'zod';
import { readBackofficeJson } from '../api-error';
import { GROUP, CatalogCodeSchema } from './shared';`;

// Write others
for (const [mod, modLines] of Object.entries(modules)) {
  if (mod === 'shared.ts') continue;

  const text = modLines.join('\n');

  // We need to inject imports of types from other modules if they cross reference.
  // Actually, pro.contract.ts references ExerciseVariantSchema and ExerciseDefinitionSchema, which are in pro.
  // What about activation.contract? It references SportSchema and DisciplineSchema!
  // So we might have circular dependencies or missing imports. Let's handle imports dynamically or just let typecheck tell us what's missing.

  fs.writeFileSync(`${outDir}/${mod}`, `${fileHeader}\n\n${text}`);
}

// Write index.ts
const indexContent = Object.keys(modules)
  .filter((m) => m !== 'shared.ts')
  .map((m) => `export * from './${m.replace('.ts', '')}';`)
  .join('\n');
fs.writeFileSync(`${outDir}/index.ts`, indexContent);

// Replace sports-catalog.contract.ts with an export star
fs.writeFileSync(
  'apps/back-office/features/admin/api/contracts/sports-catalog.contract.ts',
  `export * from './sports-catalog';\n`,
);

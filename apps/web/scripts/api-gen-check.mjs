#!/usr/bin/env node
/**
 * Falla si los schemas Zod commiteados no son exactamente lo que produce el spec.
 *
 * Es el guard de drift. Toma una huella de lib/api/generated/, regenera desde
 * api-spec/, y compara. Se rompe en dos situaciones, y ambas son la señal que
 * queremos:
 *
 *  1. Alguien editó lib/api/generated/ a mano → es output mecánico, no se toca.
 *  2. Alguien hizo `api:spec:pull` (el backend cambió de forma) y no regeneró.
 *
 * En el caso 2 el diff dice qué operaciones cambiaron de forma, y por tanto qué
 * contrato escrito a mano en features/<x>/api/contracts/ hay que revisar.
 *
 * No consulta git a propósito: así no da falsos positivos por cambios ajenos en el
 * árbol de trabajo y funciona igual en un checkout limpio de CI.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GENERATED_DIR = resolve(WEB_DIR, 'lib', 'api', 'generated');

function fingerprint(dir) {
  const prints = new Map();
  let entries;
  try {
    entries = readdirSync(dir, { recursive: true, withFileTypes: true });
  } catch {
    return prints; // el directorio aún no existe
  }
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const absolute = join(entry.parentPath ?? entry.path, entry.name);
    const hash = createHash('sha256').update(readFileSync(absolute)).digest('hex');
    prints.set(relative(GENERATED_DIR, absolute).replaceAll('\\', '/'), hash);
  }
  return prints;
}

const before = fingerprint(GENERATED_DIR);

console.log('· Regenerando schemas desde api-spec/ …');
try {
  execFileSync('npx', ['orval', '--config', './orval.config.ts'], {
    cwd: WEB_DIR,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
} catch {
  console.error('✗ orval falló. Revisa orval.config.ts y el spec en api-spec/.');
  process.exit(1);
}

const after = fingerprint(GENERATED_DIR);

const added = [...after.keys()].filter((file) => !before.has(file));
const removed = [...before.keys()].filter((file) => !after.has(file));
const changed = [...after.keys()].filter(
  (file) => before.has(file) && before.get(file) !== after.get(file),
);

if (added.length === 0 && removed.length === 0 && changed.length === 0) {
  console.log(`✓ ${after.size} ficheros generados, todos al día con el spec.`);
  process.exit(0);
}

console.error('\n✗ Los schemas generados NO coinciden con el spec commiteado.\n');
for (const file of changed) console.error(`  ~ cambiado   ${file}`);
for (const file of added) console.error(`  + nuevo      ${file}`);
for (const file of removed) console.error(`  - eliminado  ${file}`);

console.error('\nEl contrato del backend cambió de forma (o alguien editó lo generado a mano).');
console.error('Los ficheros ya han quedado regenerados en disco. Qué hacer:');
console.error('  1. Revisar `git diff -- lib/api/generated`: dice qué operaciones cambiaron.');
console.error('  2. Alinear los contratos escritos a mano en features/<x>/api/contracts/,');
console.error('     sus handlers MSW y sus fixtures.');
console.error('  3. Commitear spec + generados juntos.');
process.exit(1);

#!/usr/bin/env node
// i18n-sync — bridge entre los diccionarios estáticos (SSoT runtime) y el store
// i18n del BACK-OFFICE (superficie de gestión de idiomas). Fase 1 del motor elite.
//
// Modelo (decisión SDD, ver docs/I18N_ELITE.md):
//   código (lib/i18n/dictionaries/*.ts, es = fuente) = SSoT en runtime (type-safe, SSR, sin lag).
//   back-office (GET/PATCH backoffice/i18n) = UI de gestión/traducción.
//   build-sync = este puente: exporta los dicts al formato del back-office (seed) y,
//   en la otra dirección (fase 2), reimporta lo que el operador edita.
//
//   --export  (implementado): aplana TODOS los dicts a la forma del back-office
//             `{ supportedLocales, defaultLocale, entries:[{key, values:{locale:str}}] }`
//             (mismo shape que I18nResponse del back-office). Salida a stdout o a
//             lib/i18n/.generated/i18n-export.json. Sirve para SEMBRAR el store del admin.
//
// Ejecutar con tsx (carga los .ts reales, sin parseo frágil):
//   npx tsx apps/app/scripts/i18n-sync.mjs --export
//   npx tsx apps/app/scripts/i18n-sync.mjs --export --out lib/i18n/.generated/i18n-export.json

import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const LOCALES = ['es', 'en', 'ca', 'fr', 'de', 'it', 'pt'];
const DEFAULT_LOCALE = 'es';
const DIR = join(process.cwd(), 'lib', 'i18n', 'dictionaries');

// Aplana un objeto de diccionario a claves dotted. Strings → valor; arrays de
// strings → `key.0`, `key.1`… (el back-office guarda key→string plano).
function flatten(node, prefix, out) {
  if (typeof node === 'string') {
    out[prefix] = node;
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((v, i) => flatten(v, `${prefix}.${i}`, out));
    return;
  }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      flatten(v, prefix ? `${prefix}.${k}` : k, out);
    }
  }
}

async function exportDicts() {
  const files = readdirSync(DIR).filter(
    (f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && f !== 'index.ts' && f !== '_shared.ts',
  );
  /** @type {Record<string, { key: string, values: Record<string, string> }>} */
  const entries = {};
  let namespaces = 0;
  for (const file of files) {
    const ns = file.replace(/\.ts$/, '');
    const mod = await import(pathToFileURL(join(DIR, file)).href);
    const found = Object.entries(mod).find(([name]) => name.endsWith('_DICTIONARIES'));
    if (!found) continue;
    namespaces++;
    const dicts = found[1]; // Record<Locale, NSDict>
    for (const loc of LOCALES) {
      const d = dicts[loc];
      if (!d) continue;
      const flat = {};
      flatten(d, ns, flat); // prefijo = namespace del fichero (auth.*, onboarding.*, …)
      for (const [key, val] of Object.entries(flat)) {
        if (typeof val !== 'string') continue;
        if (!entries[key]) entries[key] = { key, values: {} };
        entries[key].values[loc] = val;
      }
    }
  }
  return {
    supportedLocales: LOCALES,
    defaultLocale: DEFAULT_LOCALE,
    entries: Object.values(entries).sort((a, b) => a.key.localeCompare(b.key)),
    _meta: { namespaces, generatedFrom: 'lib/i18n/dictionaries' },
  };
}

const args = process.argv.slice(2);
if (!args.includes('--export')) {
  console.error('Uso: tsx scripts/i18n-sync.mjs --export [--out <ruta>]');
  process.exit(2);
}
const out = await exportDicts();
const outIdx = args.indexOf('--out');
if (outIdx !== -1 && args[outIdx + 1]) {
  const target = join(process.cwd(), args[outIdx + 1]);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
  console.log(
    `i18n-export: ${out.entries.length} keys · ${out._meta.namespaces} namespaces → ${args[outIdx + 1]}`,
  );
} else {
  console.log(JSON.stringify(out, null, 2));
}

#!/usr/bin/env node
// i18n-sync — bridge entre los diccionarios estáticos (SSoT runtime) y el store
// i18n del BACK-OFFICE (superficie de gestión de idiomas). Motor i18n elite.
//
// Modelo (decisión SDD, ver docs/I18N_ELITE.md):
//   código (lib/i18n/dictionaries/*.ts, es = fuente) = SSoT en runtime (type-safe, SSR, sin lag).
//   back-office (GET/PATCH backoffice/i18n) = UI de gestión/traducción.
//   build-sync = este puente: exporta los dicts al formato del back-office (seed) y,
//   en la otra dirección (fase 2), reimporta lo que el operador edita.
//
//   --export  (fase 1): aplana TODOS los dicts a la forma del back-office
//             `{ supportedLocales, defaultLocale, entries:[{key, values:{locale:str}}] }`
//             (mismo shape que I18nResponse del back-office). Salida a stdout o a
//             lib/i18n/.generated/i18n-export.json. Sirve para SEMBRAR el store del admin.
//
//   --import  (fase 2): lee un I18nResponse (lo que el operador editó en el back-office) y
//             REGENERA los consts NO-es (en,ca,fr,de,it,pt) de cada dictionaries/<ns>.ts.
//             `es` es la FUENTE y NUNCA se sobrescribe; los demás locales se materializan
//             desde el store con fallback a `es` (deuda de traducción contabilizada).
//             Sin fetch en runtime: es un paso de build/CI. Por defecto --dry (no escribe).
//
// SSoT: tanto export como import importan SUPPORTED_LOCALES/DEFAULT_LOCALE de
// lib/i18n/locales.ts (una sola fuente de idiomas, no arrays duplicados aquí).
//
// Ejecutar con tsx (carga los .ts reales, sin parseo frágil):
//   npx tsx apps/app/scripts/i18n-sync.mjs --export
//   npx tsx apps/app/scripts/i18n-sync.mjs --export --out lib/i18n/.generated/i18n-export.json
//   npx tsx apps/app/scripts/i18n-sync.mjs --import            (dry-run por defecto)
//   npx tsx apps/app/scripts/i18n-sync.mjs --import --in lib/i18n/.generated/i18n-export.json --write

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// ─── SSoT de idiomas ────────────────────────────────────────────────────────
// Único origen de locales: lib/i18n/locales.ts. Se carga vía tsx (el script ya corre con tsx).
const { SUPPORTED_LOCALES, DEFAULT_LOCALE } = await import(
  pathToFileURL(join(process.cwd(), 'lib', 'i18n', 'locales.ts')).href
);
/** @type {string[]} */
const LOCALES = [...SUPPORTED_LOCALES];
/** Locales destino del import = todos menos la fuente (`es` nunca se reescribe). */
const TARGET_LOCALES = LOCALES.filter((l) => l !== DEFAULT_LOCALE);

const DIR = join(process.cwd(), 'lib', 'i18n', 'dictionaries');
/** Ruta por defecto del puente — la misma que escribe `--export` (round-trip testable). */
const DEFAULT_BRIDGE_PATH = join('lib', 'i18n', '.generated', 'i18n-export.json');

// ════════════════════════════════════════════════════════════════════════════
//  Utilidades compartidas
// ════════════════════════════════════════════════════════════════════════════

/** Lista los ficheros de diccionario (un namespace por fichero). */
function dictionaryFiles() {
  return readdirSync(DIR).filter(
    (f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && f !== 'index.ts' && f !== '_shared.ts',
  );
}

/** Carga el módulo de un fichero de diccionario y devuelve su `*_DICTIONARIES` (o null). */
async function loadDictionaries(file) {
  const mod = await import(pathToFileURL(join(DIR, file)).href);
  const found = Object.entries(mod).find(([name]) => name.endsWith('_DICTIONARIES'));
  return found ? found[1] : null; // Record<Locale, NSDict>
}

// ════════════════════════════════════════════════════════════════════════════
//  EXPORT (fase 1)
// ════════════════════════════════════════════════════════════════════════════

// Aplana un objeto de diccionario a claves dotted. Strings → valor; arrays de
// strings → `key.0`, `key.1`… (el back-office guarda key→string plano). Arrays de
// objetos → `key.0.title`, `key.0.hint`… (recursión sobre índices numéricos).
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
  const files = dictionaryFiles();
  /** @type {Record<string, { key: string, values: Record<string, string> }>} */
  const entries = {};
  let namespaces = 0;
  for (const file of files) {
    const ns = file.replace(/\.ts$/, '');
    const dicts = await loadDictionaries(file);
    if (!dicts) continue;
    namespaces++;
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

function runExport(args) {
  return (async () => {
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
  })();
}

// ════════════════════════════════════════════════════════════════════════════
//  IMPORT (fase 2)
// ════════════════════════════════════════════════════════════════════════════
//
// Fuente de datos: hoy un fichero JSON con forma I18nResponse (mock/export). El día
// que el backend i18n real exista (transport-mock en TV-364, endpoint `backoffice/i18n`),
// se sustituye `loadStore()` por un `GET backoffice/i18n` — el resto del algoritmo no cambia.

/**
 * Carga y valida un I18nResponse desde fichero. Devuelve un Map key -> values{locale:str|null}.
 * @returns {{ map: Map<string, Record<string, string|null>>, supportedLocales: string[], defaultLocale: string, count: number }}
 */
function loadStore(inPath) {
  if (!existsSync(inPath)) {
    throw new Error(`No existe el fichero de entrada: ${inPath}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(inPath, 'utf8'));
  } catch (e) {
    throw new Error(`JSON inválido en ${inPath}: ${e.message}`);
  }
  // Validación de forma I18nResponse (defensiva: el backend real podría devolver basura).
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('I18nResponse inválido: no es un objeto.');
  }
  if (!Array.isArray(parsed.supportedLocales) || typeof parsed.defaultLocale !== 'string') {
    throw new Error('I18nResponse inválido: faltan supportedLocales[] o defaultLocale.');
  }
  if (!Array.isArray(parsed.entries)) {
    throw new Error('I18nResponse inválido: entries no es un array.');
  }
  const map = new Map();
  for (const entry of parsed.entries) {
    if (
      !entry ||
      typeof entry.key !== 'string' ||
      !entry.values ||
      typeof entry.values !== 'object'
    ) {
      throw new Error(`I18nResponse inválido: entry mal formada → ${JSON.stringify(entry)}`);
    }
    map.set(entry.key, entry.values);
  }
  return {
    map,
    supportedLocales: parsed.supportedLocales,
    defaultLocale: parsed.defaultLocale,
    count: parsed.entries.length,
  };
}

/**
 * Reconstruye el objeto de un locale destino tomando la ESTRUCTURA de `es` como esquema
 * autoritativo y rellenando cada hoja con el valor del store (o fallback a `es`).
 *
 * Recorrer el esquema de `es` (en vez de des-aplanar las keys del store) garantiza:
 *   - estructura + tipos idénticos a `es` (arrays/objetos reconstruidos bien, sin inventar),
 *   - se IGNORAN keys del store que no existen en `es` (no se inventan keys nuevas),
 *   - nunca se escribe null / no-string en un dict tipado.
 *
 * @param {*} esNode      nodo del esquema es (string | array | objeto)
 * @param {string} keyPath ruta dotted de este nodo (ns.a.b.0…)
 * @param {string} locale  locale destino
 * @param {Map<string, Record<string, string|null>>} store
 * @param {{ updated: number, fallback: number }} stats acumulador (mutado)
 */
function rebuildLocaleNode(esNode, keyPath, locale, store, stats) {
  if (typeof esNode === 'string') {
    const values = store.get(keyPath);
    const candidate = values ? values[locale] : undefined;
    if (typeof candidate === 'string') {
      stats.updated++;
      return candidate;
    }
    // Sin valor en el store (null o ausente) → fallback a es = deuda de traducción.
    stats.fallback++;
    return esNode;
  }
  if (Array.isArray(esNode)) {
    return esNode.map((child, i) =>
      rebuildLocaleNode(child, `${keyPath}.${i}`, locale, store, stats),
    );
  }
  if (esNode && typeof esNode === 'object') {
    /** @type {Record<string, *>} */
    const out = {};
    for (const [k, v] of Object.entries(esNode)) {
      out[k] = rebuildLocaleNode(v, keyPath ? `${keyPath}.${k}` : k, locale, store, stats);
    }
    return out;
  }
  return esNode; // números/booleanos no existen en estos dicts, pero por seguridad se conservan
}

// ─── Serialización a literal de objeto JS ───────────────────────────────────
// Emite JS válido (claves entrecomilladas solo si hace falta, strings con JSON.stringify).
// Luego biome formatea el fichero, así que el estilo (indentación, comillas) se normaliza.

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function serializeKey(key) {
  return IDENT_RE.test(key) ? key : JSON.stringify(key);
}

function serializeValue(value) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    return `[${value.map(serializeValue).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const body = Object.entries(value)
      .map(([k, v]) => `${serializeKey(k)}:${serializeValue(v)}`)
      .join(',');
    return `{${body}}`;
  }
  return 'undefined';
}

/**
 * Reescribe los consts NO-es de un fichero de diccionario mediante la API del compilador
 * de TypeScript (sin regex/splicing por líneas). Localiza cada `const <locale>: <T> = {...}`
 * y sustituye SU initializer por el literal regenerado, por span exacto de posición.
 *
 * Devuelve el nuevo source (o el mismo si no hubo cambios) y por-locale stats.
 *
 * @param {string} source     contenido del fichero .ts
 * @param {string} ns         namespace (= nombre de fichero sin .ts)
 * @param {*} esDict          objeto es del dict (esquema autoritativo)
 * @param {Map<string, Record<string,string|null>>} store
 * @param {Record<string, { updated:number, fallback:number }>} perLocale acumulador (mutado)
 */
function rewriteNonEsConsts(source, ns, esDict, store, perLocale) {
  const sf = ts.createSourceFile(
    `${ns}.ts`,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );

  /** @type {{ start:number, end:number, text:string }[]} */
  const replacements = [];

  for (const stmt of sf.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    // Saltar `export const *_DICTIONARIES` y cualquier `export` (los consts por locale NO se exportan).
    const isExported = stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (isExported) continue;
    for (const decl of stmt.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name)) continue;
      const localeName = decl.name.text;
      if (!TARGET_LOCALES.includes(localeName)) continue; // solo en,ca,fr,de,it,pt
      if (!decl.initializer) continue;

      const stats = { updated: 0, fallback: 0 };
      const rebuilt = rebuildLocaleNode(esDict, ns, localeName, store, stats);
      perLocale[localeName] = {
        updated: (perLocale[localeName]?.updated ?? 0) + stats.updated,
        fallback: (perLocale[localeName]?.fallback ?? 0) + stats.fallback,
      };

      replacements.push({
        start: decl.initializer.getStart(sf),
        end: decl.initializer.getEnd(),
        text: serializeValue(rebuilt),
      });
    }
  }

  if (replacements.length === 0) return source;
  // Aplicar de derecha a izquierda para no invalidar offsets.
  replacements.sort((a, b) => b.start - a.start);
  let out = source;
  for (const r of replacements) {
    out = out.slice(0, r.start) + r.text + out.slice(r.end);
  }
  return out;
}

/** Formatea los ficheros tocados con biome (estilo idéntico al resto del repo). */
function formatFiles(absPaths) {
  if (absPaths.length === 0) return;
  // `npx` es `npx.cmd` en Windows → execFileSync necesita shell para resolverlo.
  // Se entrecomillan las rutas (pueden llevar espacios) al ir por shell.
  const quoted = absPaths.map((p) => JSON.stringify(p)).join(' ');
  try {
    execFileSync('npx', ['biome', 'format', '--write', ...absPaths], {
      cwd: process.cwd(),
      stdio: 'pipe',
      shell: true,
    });
  } catch (e) {
    const detail = (e.stdout?.toString() || '') + (e.stderr?.toString() || '');
    console.warn(`i18n-import: aviso — biome format falló (${detail.trim() || e.message}).`);
    console.warn(`  Ejecuta manualmente: npx biome format --write ${quoted}`);
  }
}

async function runImport(args) {
  const inIdx = args.indexOf('--in');
  const inPathRel = inIdx !== -1 && args[inIdx + 1] ? args[inIdx + 1] : DEFAULT_BRIDGE_PATH;
  // resolve() respeta rutas absolutas y resuelve las relativas contra cwd.
  const inPath = resolve(process.cwd(), inPathRel);
  // --dry es el default SEGURO. Solo escribe con --write explícito.
  const write = args.includes('--write');
  const dry = !write;

  const store = loadStore(inPath);

  // Coherencia de locales: avisar si el store no cubre todos los soportados.
  const missingInStore = LOCALES.filter((l) => !store.supportedLocales.includes(l));
  if (missingInStore.length > 0) {
    console.warn(
      `i18n-import: aviso — el store no declara locales soportados: ${missingInStore.join(', ')} (se rellenan con fallback es).`,
    );
  }
  if (store.defaultLocale !== DEFAULT_LOCALE) {
    console.warn(
      `i18n-import: aviso — defaultLocale del store (${store.defaultLocale}) ≠ código (${DEFAULT_LOCALE}). Se ignora; es sigue siendo la fuente.`,
    );
  }

  const files = dictionaryFiles();
  /** @type {Record<string, { updated:number, fallback:number }>} resumen global por locale */
  const globalPerLocale = {};
  /** @type {{ ns:string, perLocale:Record<string,{updated:number,fallback:number}>, changed:boolean }[]} */
  const perNs = [];
  const writtenFiles = [];

  for (const file of files) {
    const ns = file.replace(/\.ts$/, '');
    const dicts = await loadDictionaries(file);
    if (!dicts) continue;
    const esDict = dicts[DEFAULT_LOCALE];
    if (!esDict) {
      console.warn(`i18n-import: aviso — ${file} sin const \`${DEFAULT_LOCALE}\`; se salta.`);
      continue;
    }

    const absPath = join(DIR, file);
    const source = readFileSync(absPath, 'utf8');
    const nsPerLocale = {};
    const next = rewriteNonEsConsts(source, ns, esDict, store.map, nsPerLocale);
    const changed = next !== source;

    for (const [loc, s] of Object.entries(nsPerLocale)) {
      globalPerLocale[loc] = {
        updated: (globalPerLocale[loc]?.updated ?? 0) + s.updated,
        fallback: (globalPerLocale[loc]?.fallback ?? 0) + s.fallback,
      };
    }
    perNs.push({ ns, perLocale: nsPerLocale, changed });

    if (!dry && changed) {
      writeFileSync(absPath, next);
      writtenFiles.push(absPath);
    }
  }

  if (!dry) formatFiles(writtenFiles);

  // ─── Reporte ───
  const totalUpdated = Object.values(globalPerLocale).reduce((a, s) => a + s.updated, 0);
  const totalFallback = Object.values(globalPerLocale).reduce((a, s) => a + s.fallback, 0);

  console.log('');
  console.log(`i18n-import ${dry ? '[DRY-RUN · no escribe]' : '[WRITE]'} ← ${inPathRel}`);
  console.log(`  store: ${store.count} keys · locales destino: ${TARGET_LOCALES.join(', ')}`);
  console.log('');
  console.log('  Por namespace:');
  for (const { ns, perLocale, changed } of perNs) {
    const parts = TARGET_LOCALES.map((l) => {
      const s = perLocale[l] ?? { updated: 0, fallback: 0 };
      return `${l}:${s.updated}↑/${s.fallback}∅`;
    });
    const flag = !dry ? (changed ? ' (reescrito)' : ' (sin cambios)') : '';
    console.log(`    ${ns.padEnd(14)} ${parts.join('  ')}${flag}`);
  }
  console.log('');
  console.log('  Por locale (global):');
  for (const l of TARGET_LOCALES) {
    const s = globalPerLocale[l] ?? { updated: 0, fallback: 0 };
    console.log(`    ${l}: ${s.updated} actualizados · ${s.fallback} en fallback (deuda)`);
  }
  console.log('');
  console.log(
    `  TOTAL: ${totalUpdated} valores desde el store · ${totalFallback} en fallback (deuda de traducción).`,
  );
  if (!dry) {
    console.log(`  Ficheros reescritos: ${writtenFiles.length}.`);
  } else {
    console.log('  (dry-run: nada escrito. Re-ejecuta con --write para aplicar.)');
  }
}

// ════════════════════════════════════════════════════════════════════════════
//  CLI
// ════════════════════════════════════════════════════════════════════════════

const args = process.argv.slice(2);
const wantExport = args.includes('--export');
const wantImport = args.includes('--import');

if (wantExport && wantImport) {
  console.error('Usa --export O --import, no ambos.');
  process.exit(2);
}
if (!wantExport && !wantImport) {
  console.error('Uso:');
  console.error('  tsx scripts/i18n-sync.mjs --export [--out <ruta>]');
  console.error(
    '  tsx scripts/i18n-sync.mjs --import [--in <ruta>] [--write]   (default: dry-run)',
  );
  process.exit(2);
}

try {
  if (wantExport) await runExport(args);
  else await runImport(args);
} catch (e) {
  console.error(`i18n-sync: error — ${e.message}`);
  process.exit(1);
}

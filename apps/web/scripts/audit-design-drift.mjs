#!/usr/bin/env node
// audit-design-drift.mjs — ¿QUÉ SE LLEVA POR DELANTE UN MERGE CON BETA?
//
// EL FALLO QUE ESTE SCRIPT EXISTE PARA IMPEDIR
//
// El 11-08-2026 se integraron 283 commits de `beta` en `laurent`. El merge salió LIMPIO:
// ni un conflicto. Se dio por bueno, y había borrado pantallas enteras:
//
//   · Mensajes            −2.677 líneas (1.145 sólo del view)
//   · Negocio             −1.100
//   · Zonas de intensidad   −269 (las mutaciones quedaron devolviendo `[]`)
//   · Inicio              contrato nuevo + fixture viejo → la pantalla reventaba
//   · Icono de deporte    revertido a ilustraciones multicolor
//
// Ninguna de esas pérdidas es un conflicto, y por eso git no dice nada: cuando un fichero
// sólo lo tocó una de las dos ramas, el merge se queda con esa versión SIN PREGUNTAR. Si
// la otra rama tenía ahí el diseño bueno, el diseño desaparece en silencio.
//
// Se descubrió pantalla por pantalla, abriendo la aplicación. Eso no puede depender de
// que alguien se acuerde de mirar: es lo que hace este script.
//
// QUÉ MIRA
//
// El SALDO DE LÍNEAS de cada fichero de la capa de diseño entre dos referencias. Un
// fichero que adelgaza mucho es, casi siempre, una pantalla que alguien ha sustituido por
// una versión más simple. No es una prueba —a veces adelgazar es limpiar—, es una LISTA
// DE SOSPECHOSOS que hay que abrir y mirar antes de dar el merge por bueno.
//
// USO
//
//   node scripts/audit-design-drift.mjs                      # HEAD contra origin/beta
//   node scripts/audit-design-drift.mjs <base> <compare>     # dos referencias cualesquiera
//   node scripts/audit-design-drift.mjs --threshold=50       # sólo pérdidas de 50+ líneas
//
// Sale 1 si encuentra sospechosos, para poder encadenarlo. No bloquea ningún hook: es
// una herramienta de lectura, no un guard — el que decide qué se queda es una persona.

import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** La capa de DISEÑO: lo que se rehace mirando el Figma. */
const DESIGN_GLOBS = [
  'apps/web/features/*/components',
  'apps/web/features/*/*/components',
  'apps/web/components',
  'apps/web/shared/ui',
];

/**
 * Por debajo de esto no se avisa. 20 líneas es un bloque; menos suele ser una limpieza.
 * Se puede subir con `--threshold=` cuando el merge es grande y hay mucho ruido.
 */
const DEFAULT_THRESHOLD = 20;

const args = process.argv.slice(2);
const thresholdArg = args.find((a) => a.startsWith('--threshold='));
const threshold = thresholdArg ? Number(thresholdArg.split('=')[1]) : DEFAULT_THRESHOLD;
const refs = args.filter((a) => !a.startsWith('--'));
const compare = refs[1] ?? 'origin/beta';
const base = refs[0] ?? 'HEAD';

function git(...gitArgs) {
  return execFileSync('git', gitArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

let mergeBase;
try {
  mergeBase = git('merge-base', base, compare).trim();
} catch {
  console.error(`No se puede comparar ${base} con ${compare}: ¿has hecho fetch?`);
  process.exit(2);
}

const numstat = git('diff', '--numstat', mergeBase, compare, '--', ...DESIGN_GLOBS);

const suspects = numstat
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [added, removed, file] = line.split('\t');
    // Los binarios llegan como '-': no tienen líneas que contar.
    if (added === '-' || removed === '-') return null;
    return {
      file,
      net: Number(added) - Number(removed),
      removed: Number(removed),
    };
  })
  .filter((entry) => entry && entry.net <= -threshold)
  .sort((a, b) => a.net - b.net);

console.log(`\nDeriva de diseño · ${base} → ${compare}`);
console.log(`base común: ${mergeBase.slice(0, 8)} · umbral: ${threshold} líneas\n`);

if (suspects.length === 0) {
  console.log(`✓ Ninguna pantalla adelgaza más de ${threshold} líneas en ${compare}.`);
  process.exit(0);
}

console.log(`⚠ ${suspects.length} fichero(s) de diseño ADELGAZAN en ${compare}:\n`);
for (const { file, net } of suspects) {
  console.log(`  ${String(net).padStart(7)}  ${file}`);
}

console.log(`
Qué hacer con esto, en este orden:

  1. ABRE cada uno y decide si la versión de ${compare} es mejor o es una simplificación
     que se lleva trabajo por delante. El saldo negativo no condena: informa.
  2. Lo que sea DISEÑO y esté mejor aquí, se conserva:
       git checkout ${base} -- <ruta>
     y después se readaptan los renombrados de la capa de datos (un \`SportSlug\` que pasó
     a \`SportCode\` NO es diseño: eso se acepta).
  3. Lo dudoso NO se decide en solitario: se pregunta. Dos versiones del mismo cambio
     resueltas a ojo es exactamente como se pierde una pantalla.
`);

process.exit(1);

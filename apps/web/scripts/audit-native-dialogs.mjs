#!/usr/bin/env node
// audit-native-dialogs.mjs — NADA DE `alert()`, `confirm()` NI `prompt()`.
//
// LA REGLA, EN UNA FRASE
//
// Un aviso del producto se pinta con el producto: un diálogo del sistema de diseño, o la
// franja de estado que la pantalla ya tiene. Los tres cuadros del navegador, nunca.
//
// POR QUÉ, MÁS ALLÁ DE QUE SEAN FEOS
//
//  1. **No se pueden diseñar ni traducir.** Ignoran el tema —salen en gris de sistema
//     sobre una app oscura—, no respetan la tipografía y en varios navegadores móviles
//     directamente NO APARECEN: el usuario pulsa y no pasa nada.
//  2. **No pueden explicar.** `confirm('¿Eliminar macrociclo «Base 1»?')` no dice que se
//     lleva por delante 4 mesociclos y 31 sesiones, porque sólo admite una línea de texto
//     plano. Se acaba borrando a ciegas.
//  3. **Bloquean el hilo.** Congelan la pestaña entera hasta que se cierran, así que un
//     autoguardado o una respuesta del servidor se quedan esperando detrás del cuadro.
//
// Sustituirlos ya se hizo una vez a mano (los cuatro `confirm()` del editor de
// periodización, los dos `alert()` de guardado y el `prompt()` de la plantilla). Este
// script existe para que no vuelvan a entrar por la puerta de atrás.
//
// USO
//   node scripts/audit-native-dialogs.mjs
//
// LA LISTA DE EXCEPCIONES SÓLO PUEDE ENCOGER. Están ahí porque son código que hoy no
// está montado o que vive fuera del sistema de diseño; añadir una entrada nueva no es
// «pasar el guard», es saltárselo.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIRS = ['features', 'components', 'shared', 'app', 'lib'];

/**
 * Deuda conocida, con su motivo. Cada línea es un compromiso de borrarla, no un permiso.
 *
 *  - `components/planning/planning-editor.tsx`: COPIA MUERTA del editor. La viva es
 *    `features/planning/seasons/components/planning-editor.tsx`, que ya usa
 *    `delete-cycle-modal.tsx`. Sólo se referencian entre ellas; se borra el día que se
 *    confirme que nada del back-office las importa.
 *  - `features/business/billing/components/PricingTable.tsx`: pantalla que todavía no
 *    está en el sistema de diseño (usa `bg-gray-50`, `dark:`), de otro dominio. Su aviso
 *    se arregla cuando se migre entera, no con un parche suelto.
 *  - `app/(landing)/press/page.tsx`: marcador de una descarga que aún no existe; el
 *    `alert` ES el «pendiente». Se va con el endpoint.
 */
const ALLOWED = new Set([
  'components/planning/planning-editor.tsx',
  'features/business/billing/components/PricingTable.tsx',
  'app/(landing)/press/page.tsx',
]);

/**
 * `alert(`, `confirm(` y `prompt(` como LLAMADA, con o sin `window.` delante.
 *
 * El `(^|[^.\w])` de la izquierda es lo que evita denunciar métodos que se llaman igual
 * pero no son estos: un `dialog.confirm()` propio, o el `prompt` de SIKU —que es un
 * sustantivo, el texto que se le manda al modelo, y aparece por todo el dominio de IA.
 */
const CALL = /(^|[^.\w])(window\s*\.\s*)?(alert|confirm|prompt)\s*\(/;

/**
 * Un fichero puede declarar SU PROPIA función con uno de esos tres nombres —
 * `visibility-review-page.tsx` tiene un `const confirm = (resetDescendants) => …` que es
 * su manejador, no el cuadro del navegador— y denunciarla sería empujar a renombrar código
 * correcto para contentar a un guard.
 *
 * No se puede resolver el ámbito con una expresión regular, así que se aplica la regla
 * conservadora: si el fichero declara ese identificador, ese nombre deja de perseguirse EN
 * ESE FICHERO. `window.alert(...)` explícito sigue cayendo, porque lleva el objeto delante.
 */
function locallyDeclared(source, name) {
  return new RegExp(
    String.raw`(?:const|let|var|function)\s+${name}\b|\b${name}\s*[,}]?\s*(?::|=)\s*(?:async\s*)?\(`,
  ).test(source);
}

function walk(dir, out = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(full) && !/\.(test|spec)\.(ts|tsx)$/.test(full)) out.push(full);
  }
  return out;
}

const findings = [];
for (const scanDir of SCAN_DIRS) {
  for (const file of walk(join(APP_ROOT, scanDir))) {
    const rel = relative(APP_ROOT, file).split('\\').join('/');
    if (ALLOWED.has(rel)) continue;
    const source = readFileSync(file, 'utf8');
    const lines = source.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Los comentarios de arriba nombran los tres para explicar la regla: no son código.
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue;
      const match = line.match(CALL);
      if (!match) continue;
      const kind = match[3];
      // `window.` delante es inequívoco: ése es el del navegador aunque el fichero declare
      // otro que se llame igual.
      if (!match[2] && locallyDeclared(source, kind)) continue;
      findings.push({ file: rel, line: i + 1, kind });
    }
  }
}

if (findings.length === 0) {
  console.log('✓ diálogos nativos: ningún alert/confirm/prompt del navegador en la app.');
  process.exit(0);
}

console.error(`\n❌ ${findings.length} cuadro(s) del navegador donde debería haber un diálogo:\n`);
for (const { file, line, kind } of findings) {
  console.error(`     ${file}:${line}   ${kind}()`);
}
console.error(`
Cómo se arregla (hay tres ejemplos ya hechos en features/planning/seasons/components/):

  confirm()  → un diálogo que enseñe LO QUE SE PIERDE      · delete-cycle-modal.tsx
  alert()    → un diálogo que diga el porqué y el dónde     · cannot-save-modal.tsx
  prompt()   → un formulario con validación y valor previo  · save-template-modal.tsx

Si el aviso es informativo y no exige decidir, mejor aún: la franja de estado de la
propia pantalla, que no interrumpe y se va sola.
`);
process.exit(1);

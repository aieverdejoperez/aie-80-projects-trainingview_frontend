#!/usr/bin/env node
// view-authoring guard — hace cumplir el PATRÓN de autoría de views (CLAUDE.md §6.3
// + docs/VIEW_AUTHORING.md). Pensado para el rol de diseño/re-export: que cada
// `*-view.tsx` salga ya con i18n y rutas por helper, sin regresar a hardcodes.
//
// Detecta en los `*-view.tsx`:
//   1. RUTAS hardcodeadas: string literal de ruta interna ("/auth/login", "/home"…)
//      → debe usar ROUTES.* de '@/lib/routes/gen' + el <Link> i18n / useLocalizedRouter.
//   2. COPY hardcodeada: texto literal en JSX (>Texto<) o en props de texto
//      (placeholder/label/title/alt/aria-label) → debe venir de useDict (t.*).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTE GUARD ERA DECORATIVO, Y EL ARREGLO (29-08-2026)
//
// Buscaba `>Texto<` recorriendo el fichero LÍNEA A LÍNEA. Pero el JSX real, formateado por
// biome, casi nunca deja el texto entre los dos signos en la misma línea:
//
//     <h2 className="…">
//       Gamificación          ← el `>` está arriba y el `<` abajo: nunca casaba
//     </h2>
//
// Medido el 29-08-2026 sobre las 87 views del repo: **0 violaciones de las que veía y 318
// que no veía**, en 65 ficheros. Llevaba verde desde que se escribió sin haber cazado nunca
// nada — y cuanto MÁS estándar es el formato, más invisible le resulta. Es la peor clase de
// fallo: el que se lee como éxito.
//
// El arreglo es dejar de leer por líneas y leer el fichero entero. Como eso destapa 318 de
// golpe y no se puede parar a todo el mundo, entra con LÍNEA BASE
// (`view-authoring-baseline.json`): lo ya existente queda anotado por fichero y el guard
// muerde SÓLO lo nuevo. La línea base es deuda declarada, no permiso: **sólo puede
// encoger**, y el guard avisa cuando un fichero baja para que se actualice.
//
//   node scripts/audit-view-authoring.mjs --actualizar-linea-base
//
// Uso:  node scripts/audit-view-authoring.mjs            (todas las views)
//       VIEW_AUTHORING_FILES="a-view.tsx b-view.tsx" node ...  (solo esas)
// Exit 0 = limpio · 1 = violaciones.

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RUTA_LINEA_BASE = join(AQUI, 'view-authoring-baseline.json');
const ACTUALIZAR = process.argv.includes('--actualizar-linea-base');

/**
 * Deuda ya existente, por fichero. NO es permiso: es lo que habia el dia que el guard dejo
 * de estar ciego, anotado para poder morder lo nuevo sin parar a todo el mundo. Solo puede
 * encoger.
 */
const lineaBase = existsSync(RUTA_LINEA_BASE)
  ? JSON.parse(readFileSync(RUTA_LINEA_BASE, 'utf8'))
  : {};

// Rutas-servidor legítimas que NO pasan por el router de locale (salida única, etc.).
const ROUTE_ALLOW = new Set(['/logout', '/', '/#', '#']);
// Texto JSX que NO es copy (símbolos, números, separadores).
const isCopy = (s) => /\p{L}/u.test(s) && (/\s/.test(s.trim()) || s.trim().length >= 3);

function listViewFiles() {
  if (process.env.VIEW_AUTHORING_FILES) {
    return process.env.VIEW_AUTHORING_FILES.split(/\s+/).filter(Boolean);
  }
  const out = execSync(`git ls-files "apps/web/**/*-view.tsx" "*-view.tsx"`, {
    encoding: 'utf8',
    cwd: process.cwd(),
  });
  return out
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

const violations = [];

for (const file of listViewFiles()) {
  let src;
  try {
    src = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  // COPY EN EL JSX, LEYENDO EL FICHERO ENTERO Y NO LINEA A LINEA.
  //
  // Esta es la parte que estaba ciega. Se quitan antes los comentarios —un `//` con
  // castellano dentro no es copy de pantalla— y despues se busca `>texto<` permitiendo
  // saltos de linea entre medias, que es exactamente como lo escribe el formateador.
  const sinComentarios = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of sinComentarios.matchAll(/(.)>\s*([^<>{}]+?)\s*</gs)) {
    const anterior = m[1];
    const text = m[2].trim();
    // `=>` NO es el cierre de una etiqueta: es una flecha. Sin esta guarda, el cuerpo de
    // cualquier `.map((c) => …)` se contaba como copy — medido, era el grueso del ruido.
    // Igual `->`, `>=` y los operadores de comparacion.
    if ('=-!+*/&|<>'.includes(anterior)) continue;
    if (!isCopy(text)) continue;
    // Restos de codigo que se cuelan entre un `>` legitimo y el siguiente `<`. La copy de
    // pantalla no lleva comillas, ni `=`, ni operadores logicos, ni punto y coma.
    if (/["'`=;|&]|\.\w+\(|\?\./.test(text)) continue;
    // Trozos de ternario que quedan entre un `>` legitimo y el siguiente `<`, del estilo
    // `) : !summary ? (`. Empiezan por un cierre o llevan `?` y `:` a la vez; la copy de
    // pantalla no hace ninguna de las dos cosas.
    if (/^[)\]:?]/.test(text)) continue;
    if (/\?/.test(text) && /:/.test(text)) continue;
    // Numero de linea real: se cuenta sobre el texto ya limpio, que conserva los saltos.
    const n = sinComentarios.slice(0, m.index).split('\n').length;
    violations.push({ file, n, kind: 'copy(jsx)', detail: text.slice(0, 40) });
  }

  const lines = src.split('\n');
  lines.forEach((line, i) => {
    const n = i + 1;
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;

    // 1. Rutas internas hardcodeadas en string literal.
    for (const m of line.matchAll(/['"`](\/[a-z][a-zA-Z0-9/_\-${}]*)['"`]/g)) {
      const path = m[1];
      if (ROUTE_ALLOW.has(path)) continue;
      if (path.startsWith('//')) continue; // protocolo-relativo (externo)
      violations.push({ file, n, kind: 'ruta', detail: path });
    }

    // 2b. Copy hardcodeada en props de texto de usuario (placeholder/label).
    // (aria-label/alt/title se dejan fuera del gate: accesibilidad, menos crítico y más
    //  propenso a falsos positivos; el patrón i18n los cubre igual en docs/VIEW_AUTHORING.md.)
    for (const m of line.matchAll(/\b(placeholder|label)=['"]([^'"{}]+)['"]/g)) {
      if (isCopy(m[2]))
        violations.push({
          file,
          n,
          kind: `copy(${m[1]})`,
          detail: m[2].slice(0, 40),
        });
    }
  });
}

// ── LINEA BASE ──────────────────────────────────────────────────────────────
// Cuantas violaciones tiene HOY cada fichero, contra cuantas tenia el dia que se anoto.
const actual = {};
for (const v of violations) actual[v.file] = (actual[v.file] ?? 0) + 1;

if (ACTUALIZAR) {
  writeFileSync(RUTA_LINEA_BASE, `${JSON.stringify(actual, null, '\t')}\n`);
  const total = Object.values(actual).reduce((a, b) => a + b, 0);
  console.log(
    `linea base actualizada: ${total} violacion(es) en ${Object.keys(actual).length} fichero(s).`,
  );
  process.exit(0);
}

// Lo NUEVO es lo que muerde: un fichero que pasa de su cuenta anotada.
const empeorados = Object.entries(actual).filter(([f, n]) => n > (lineaBase[f] ?? 0));
// Y lo que MEJORA se dice, porque la linea base solo puede encoger y hay que bajarla.
const mejorados = Object.entries(lineaBase).filter(([f, n]) => (actual[f] ?? 0) < n);

if (mejorados.length > 0) {
  const bajada = mejorados.reduce((acc, [f, n]) => acc + (n - (actual[f] ?? 0)), 0);
  console.log(
    `view-authoring: ${bajada} violacion(es) menos en ${mejorados.length} fichero(s). Baja la linea base:\n  node scripts/audit-view-authoring.mjs --actualizar-linea-base\n`,
  );
}

if (empeorados.length === 0) {
  const restan = Object.values(actual).reduce((a, b) => a + b, 0);
  if (restan > 0)
    console.log(
      `view-authoring: sin copy hardcodeada NUEVA. Quedan ${restan} en la linea base (deuda declarada, no permiso).`,
    );
  process.exit(0);
}

// Solo se informa de los ficheros que han empeorado: el resto es deuda ya declarada y
// enterrarla en el informe es como no tener guard.
const permitidos = new Set(empeorados.map(([f]) => f));
for (let i = violations.length - 1; i >= 0; i--) {
  if (!permitidos.has(violations[i].file)) violations.splice(i, 1);
}

if (violations.length === 0) {
  process.exit(0);
}

console.error(
  '✗ view-authoring: hay rutas o copy HARDCODEADAS en views (deben ir por ROUTES + useDict):\n',
);
const byFile = {};
for (const v of violations) {
  if (!byFile[v.file]) byFile[v.file] = [];
  byFile[v.file].push(v);
}
for (const [file, vs] of Object.entries(byFile)) {
  console.error(`  ${file}`);
  for (const v of vs.slice(0, 12)) console.error(`    L${v.n} [${v.kind}] ${v.detail}`);
  if (vs.length > 12) console.error(`    … +${vs.length - 12} más`);
}
console.error(
  `\n${violations.length} violación(es). Patrón: rutas internas vía ROUTES.* (lib/routes/gen) + <Link> i18n;\ncopy vía useDict(DICCIONARIO, "namespace"); cero strings de usuario en el JSX. Ver docs/VIEW_AUTHORING.md.`,
);
process.exit(1);

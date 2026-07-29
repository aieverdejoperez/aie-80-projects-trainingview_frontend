#!/usr/bin/env node
/**
 * Guard de listas de catálogo escritas a mano.
 *
 * Hace cumplir el ADR `handbook/decisions/2026-07-006-dato-real-en-cuanto-el-endpoint-existe.md`:
 * **los datos de referencia se leen del catálogo, nunca se replican en código.** Deportes y
 * modalidades vienen de `GET /api/v1/sports-catalog/{sports,disciplines}` y se mapean SIEMPRE
 * por `code`. Una lista literal de valores que el catálogo ya sirve es un defecto, no una
 * decisión de diseño. El ADR dice además que la regla no termina al escribirse sino cuando
 * existe el gate que la comprueba: este archivo es ese gate.
 *
 * QUÉ DETECTA — tres formas de replicar el vocabulario, con 3+ términos distintos del
 * catálogo en la misma construcción (con 1 o 2 no hay "lista", hay un caso suelto):
 *
 *   C1  Array literal              ['swimming', 'cycling', 'running']
 *       (cubre también `z.enum([…])` y `z.union([z.literal(…), …])`, que son arrays)
 *   C2  Unión de tipo              type X = 'swimming' | 'cycling' | 'running'
 *   C3  Excepción heredada obsoleta — ver EXCEPCIONES_HEREDADAS
 *
 * QUÉ NO DETECTA, a propósito: mapas indexados por código (`{ swimming: IconA, … }`,
 * `Record<SportSlug, Icon>`). Un icono o una etiqueta por deporte es cosa del frontend, no
 * dato de catálogo; lo que el backend sirve son los códigos, y esos son los que no se
 * replican. Se escanea sobre el texto sin comentarios: documentar el vocabulario es legítimo.
 *
 * DÓNDE NO MIRA: `**\/mocks\/**`, `**\/fixtures\/**`, `__tests__`, `*.test.*`, `*.spec.*`
 * — los mocks contienen datos por definición y deben seguir cumpliendo el contrato real —
 * y `shared/sports-catalog/` entero, que es el módulo con derecho a nombrar el vocabulario.
 *
 * Uso: `npm run catalog:audit` · `node scripts/audit-catalog-literals.mjs [--scope=new|all]`.
 * Exit code 1 si hay violaciones (gate de CI y de pre-push, vía `verify:all`).
 */

import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// ─────────────── EXCEPCIONES HEREDADAS ───────────────
//
// ⚠️ ESTA LISTA SOLO PUEDE ENCOGER. Existe para impedir incumplimientos NUEVOS, no para
// bendecir los viejos: son deuda con dueño, no un permiso. Añadir una línea aquí para
// desbloquear un PR es saltarse el ADR por la puerta de atrás — si necesitas una excepción
// nueva, el camino es consumir `@/shared/sports-catalog`. Cómo se retira una: al final del
// archivo.
//
// El guard además avisa cuando una excepción ya no hace falta (C3), así que la lista no
// puede pudrirse: en cuanto migras el consumidor, el gate te obliga a borrar su línea.
const EXCEPCIONES_HEREDADAS = [
  // ── features/ ──────────────────────────────────────────────────────────────
  // `SportSlugSchema`: enum zod de los 8 slugs de deporte del onboarding, del que cuelgan
  // todos sus contratos. Es la lista que el catálogo real (R12) viene a sustituir.
  'features/onboarding/api/contracts/_shared.ts',
  // `SPORTS_WITH_DATA`: subconjunto de deportes con datos de rendimiento, escrito a mano
  // para filtrar el selector de la vista de performance.
  'features/performance/components/performance-view.tsx',
  // `CalendarSport`: unión de presentación con las 8 disciplinas que el calendario sabe
  // colorear, mientras el DTO real ya viaja con `sportDisciplineId`.
  'features/planning/calendar/components/calendar-view-props.ts',
  // `SportSchema`: enum zod de los 8 deportes canónicos R013 reusado por los contratos de
  // planning; réplica del catálogo dentro de la feature.
  'features/planning/seasons/api/contracts/_shared.ts',
  // `SportSchema` del contrato del creador de planificación: segunda copia del enum anterior.
  'features/planning/seasons/api/contracts/planning-creator.contract.ts',
  // `SPORTS`: pares value/label en español que alimentan el selector del creador de temporadas.
  'features/planning/seasons/components/seasons-creator.tsx',
  // `EventSportSchema`: enum zod de los 5 deportes admitidos en eventos de social training.
  'features/social-training/events/api/contracts/events.contract.ts',
  // `GroupSportSchema`: enum zod de los 5 deportes válidos para un grupo de entrenamiento.
  'features/social-training/groups/api/contracts/groups.contract.ts',
  // `RouteSportSchema`: enum zod de los 4 deportes válidos para una ruta de entrenamiento.
  'features/social-training/routes/api/contracts/routes.contract.ts',

  // ── shared/ ────────────────────────────────────────────────────────────────
  // `SportGlyphName`: unión con los nombres de los pictogramas de deporte del set de Figma.
  // Ojo al migrarla: el nombre del icono es cosa del FE, pero la lista de deportes no.
  'shared/ui/primitives/sport-glyph.tsx',

  // ── lib/ (legacy anterior a la arquitectura FSD) ───────────────────────────
  // `CATALOG_ACTIVITIES`: catálogo de actividades escrito a mano (deportes + modalidades)
  // con label, icono, color y `mapsTo`; el precursor de `shared/sports-catalog`.
  'lib/data/activities-catalog.ts',
  // `WEEK_PATTERN` y `getSeasonProgress()`: datos mock del calendario legacy con el deporte
  // literal en cada entrada. Fuera de `features/*/api/mocks/`, así que el guard los ve.
  'lib/data/calendar-mocks.ts',
  // `ActivityType`: unión fuente de verdad del calendario legacy (deportes + fisio,
  // nutrición, recuperación y el inventado `brick`, que no es un deporte del producto).
  'lib/data/calendar-types.ts',
  // `META` y `ALL_ACTIVITY_TYPES`: mapas y lista plana que reparten sobre la unión de arriba.
  'lib/data/calendar-utils.ts',
  // `MOCK_GOALS`: objetivos mock de rendimiento, cada uno con su `sport` literal.
  'lib/data/performance-mocks.ts',
  // `sport_labels`: claves de traducción por slug de deporte del onboarding. Las etiquetas
  // son i18n legítimo; la lista de slugs es la que debe venir del catálogo.
  'lib/i18n/dictionaries/onboarding.ts',
  // `SPORTS_CATALOG`: catálogo del onboarding legacy con slug, icono y modalidades. Ya
  // no lleva color (el de un deporte lo sirve el catálogo en `colorHex`), pero la lista
  // de deportes sigue cableada aquí: unificarla arrastra i18n, iconos y `SportSlug`.
  'lib/onboarding/sports-catalog.ts',

  // ── components/ (capa de composición legacy) ───────────────────────────────
  // `EVENTS`: sesiones ficticias del calendario decorativo del hero de la landing.
  'components/landing/hero.tsx',
  // `SPORTS`: tiles de la franja de deportes de la landing, en el orden del Figma.
  'components/landing/sports-strip.tsx',
  // `SPORT_STACK_ORDER`: orden de apilado de deportes en las barras del panel de métricas.
  'components/planning/calendar/metrics-panel.tsx',
  // `SORT_ORDER`: orden de las sesiones por tipo de actividad dentro de cada día.
  'components/planning/calendar/views.tsx',
];

// ─────────────── VOCABULARIO DEL CATÁLOGO ───────────────
// Tomado de `shared/sports-catalog/fixtures/*.json` (los `code` que el FE mapea) más los
// alias en español y las modalidades habituales que aparecen escritas a mano en el repo.
// Criterio para ampliarla: un término entra si el catálogo deportivo lo sirve (o lo servirá)
// como `code`. No entran términos genéricos de UI.
const TERMINOS_CATALOGO = new Set([
  // Deportes — `code` del catálogo (sports.json)
  'swimming',
  'cycling',
  'running',
  'trail',
  'strength',
  'triathlon',
  'kayak',
  'canoe',
  // Alias en español que han aparecido en listas escritas a mano
  'natacion',
  'natación',
  'ciclismo',
  'carrera',
  'fuerza',
  'triatlon',
  'triatlón',
  'canoa',
  'piragua',
  'marcha',
  // Modalidades — `code` de disciplinas (sports-disciplines.json) y sus variantes literales
  'swimming-open-water',
  'trail-running',
  'cycling-road',
  'cycling-mtb',
  'open-water',
  'open_water',
  'openwater',
  'aguas-abiertas',
  'pool',
  'pool-25',
  'pool-50',
  'road',
  'mtb',
  'gravel',
  'track',
  'trainer',
  'indoor',
  'ruta',
  'montana',
  'montaña',
  'pista',
  'rodillo',
  // Inventados por el FE que el catálogo NO tiene (el ADR los cita como síntoma): si
  // aparecen en una lista junto a otros dos términos, es exactamente el defecto a cazar.
  'brick',
  'mobility',
]);

// ─────────────── SCOPE ───────────────
// `--scope=new` restringe a la superficie de la nueva arquitectura (`features/` + `shared/`),
// igual que audit-boundaries y audit-theme-tokens, para poder engancharlo a lint-staged.
// `--scope=all` (default, y lo que corre `audit:all`) cubre además `lib/` y `components/`:
// el ADR habla de la aplicación entera y la deuda viva ya está acotada arriba, así que no
// hay motivo para dejar medio repo fuera del gate.
const cliArgs = process.argv.slice(2);
const scopeArg = cliArgs.find((a) => a.startsWith('--scope='))?.split('=')[1] ?? 'all';
const SCAN_DIRS =
  scopeArg === 'new' ? ['features', 'shared'] : ['features', 'shared', 'lib', 'components'];

const EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  'out',
  'build',
  'coverage',
  '.git',
  'mocks',
  'fixtures',
  '__tests__',
  '__mocks__',
  'tests',
]);
const TEST_FILE_RE = /\.(test|spec)\.[tj]sx?$/;
// El módulo que SÍ tiene derecho a nombrar el vocabulario: su contrato y sus fixtures.
const MODULO_CATALOGO = 'shared/sports-catalog/';

const UMBRAL = 3; // términos distintos del catálogo en una misma construcción

// ─────────────── UTILIDADES ───────────────
const toPosix = (p) => p.replace(/\\/g, '/');

function estaExcluido(rel) {
  if (rel.startsWith(MODULO_CATALOGO)) return true;
  if (TEST_FILE_RE.test(rel)) return true;
  return rel
    .split('/')
    .some((seg) => seg === 'mocks' || seg === 'fixtures' || seg === '__tests__' || seg === 'tests');
}

/**
 * Quita comentarios de bloque y de línea completa. Documentar el vocabulario en prosa es
 * legítimo (el propio contrato del catálogo lo hace), así que un comentario nunca dispara.
 * Se conserva la longitud del texto sustituyendo por espacios: los índices siguen valiendo
 * para calcular el número de línea.
 */
function quitarComentarios(text) {
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  return text
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/^[ \t]*\/\/.*$/gm, blank)
    .replace(/^[ \t]*\*.*$/gm, blank);
}

const lineaDe = (text, index) => text.slice(0, index).split('\n').length;

/** Términos distintos del catálogo entre los literales de cadena de un fragmento. */
function terminosEn(fragmento) {
  const encontrados = new Set();
  for (const m of fragmento.matchAll(/['"`]([A-Za-zÀ-ÿ0-9_-]+)['"`]/g)) {
    const valor = m[1].toLowerCase();
    if (TERMINOS_CATALOGO.has(valor)) encontrados.add(valor);
  }
  return encontrados;
}

/** Arrays literales del archivo, del más externo al más interno, con su offset. */
function* arraysLiterales(text) {
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '[') continue;
    let depth = 0;
    let fin = -1;
    for (let j = i; j < text.length; j += 1) {
      const c = text[j];
      if (c === '[') depth += 1;
      else if (c === ']') {
        depth -= 1;
        if (depth === 0) {
          fin = j;
          break;
        }
      }
    }
    if (fin === -1) continue;
    yield { inicio: i, fragmento: text.slice(i, fin + 1) };
    i = fin; // no re-escanea los anidados: el externo ya los contiene
  }
}

// ─────────────── WALK ───────────────
async function* walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (EXTS.has(path.extname(entry.name))) yield full;
  }
}

// ─────────────── MAIN ───────────────
async function main() {
  const violaciones = [];
  const excepcionesUsadas = new Set();
  const stats = { filesScanned: 0 };

  for (const dir of SCAN_DIRS) {
    const abs = path.join(ROOT, dir);
    try {
      for await (const file of walk(abs)) {
        const rel = toPosix(path.relative(ROOT, file));
        if (estaExcluido(rel)) continue;
        stats.filesScanned += 1;

        const original = await readFile(file, 'utf8');
        const text = quitarComentarios(original);
        const hallazgos = [];

        // C1 — array literal (incluye z.enum([…]) y z.union([…])).
        for (const { inicio, fragmento } of arraysLiterales(text)) {
          const terminos = terminosEn(fragmento);
          if (terminos.size < UMBRAL) continue;
          hallazgos.push({
            rule: 'C1',
            line: lineaDe(text, inicio),
            terminos: [...terminos],
            message:
              'lista literal de valores del catálogo deportivo — léelos de @/shared/sports-catalog y mapea por `code`',
          });
        }

        // C2 — unión de tipo con literales de cadena (posiblemente multilínea).
        const UNION_RE = /(?:['"][A-Za-zÀ-ÿ0-9_-]+['"]\s*\|\s*)+['"][A-Za-zÀ-ÿ0-9_-]+['"]/g;
        for (const m of text.matchAll(UNION_RE)) {
          const terminos = terminosEn(m[0]);
          if (terminos.size < UMBRAL) continue;
          hallazgos.push({
            rule: 'C2',
            line: lineaDe(text, m.index ?? 0),
            terminos: [...terminos],
            message:
              'unión de tipo con el vocabulario del catálogo — deriva el tipo del contrato de @/shared/sports-catalog',
          });
        }

        if (hallazgos.length === 0) continue;
        if (EXCEPCIONES_HEREDADAS.includes(rel)) {
          excepcionesUsadas.add(rel);
          continue;
        }
        // Una violación por archivo y línea; varias construcciones en la misma línea no
        // multiplican el ruido.
        const vistas = new Set();
        for (const h of hallazgos) {
          const clave = `${h.rule}:${h.line}`;
          if (vistas.has(clave)) continue;
          vistas.add(clave);
          violaciones.push({ file: rel, ...h });
        }
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  // C3 — excepción heredada que ya no dispara. La lista solo puede encoger: si migraste el
  // consumidor, la línea sobra y el gate te obliga a borrarla. Solo se comprueba sobre los
  // directorios realmente escaneados en este scope.
  const enScope = (rel) => SCAN_DIRS.some((d) => rel.startsWith(`${d}/`));
  for (const rel of EXCEPCIONES_HEREDADAS) {
    if (!enScope(rel) || excepcionesUsadas.has(rel)) continue;
    violaciones.push({
      file: rel,
      rule: 'C3',
      line: 1,
      terminos: [],
      message:
        'excepción heredada obsoleta: este archivo ya no replica el catálogo — bórrala de EXCEPCIONES_HEREDADAS (la lista solo puede encoger)',
    });
  }

  const RESET = '\x1b[0m';
  const RED = '\x1b[31m';
  const GREEN = '\x1b[32m';
  const DIM = '\x1b[2m';
  const BOLD = '\x1b[1m';

  console.log(`\n${BOLD}TrainingView · Catálogo deportivo sin listas escritas a mano${RESET}`);
  console.log(`${DIM}Scanned ${stats.filesScanned} files in [${SCAN_DIRS.join(', ')}]${RESET}`);
  console.log(
    `${DIM}Excepciones heredadas activas: ${excepcionesUsadas.size}/${EXCEPCIONES_HEREDADAS.length}${RESET}\n`,
  );

  if (violaciones.length === 0) {
    console.log(`${GREEN}✓ Sin listas de catálogo escritas a mano.${RESET}\n`);
    process.exit(0);
  }

  const byFile = new Map();
  for (const v of violaciones) {
    if (!byFile.has(v.file)) byFile.set(v.file, []);
    byFile.get(v.file).push(v);
  }

  console.error(`${RED}❌ ${violaciones.length} lista(s) de catálogo escritas a mano${RESET}\n`);
  for (const [file, items] of byFile) {
    console.error(`${BOLD}${file}${RESET}`);
    for (const v of items) {
      console.error(`  ${DIM}${v.line}${RESET}  ${RED}ERROR${RESET}  ${BOLD}${v.rule}${RESET}`);
      if (v.terminos.length > 0) {
        console.error(`    ${DIM}términos:${RESET} ${v.terminos.sort().join(', ')}`);
      }
      console.error(`    ${DIM}fix     :${RESET} ${v.message}`);
    }
    console.error('');
  }
  console.error(
    `${RED}✗${RESET} Bloqueante. El catálogo deportivo se lee de ${BOLD}@/shared/sports-catalog${RESET}\n` +
      `${DIM}  (useSportsCatalog / getSports / getSportsDisciplines), mapeando por \`code\`.${RESET}\n` +
      `${DIM}  Decisión: handbook/decisions/2026-07-006-dato-real-en-cuanto-el-endpoint-existe.md${RESET}\n`,
  );
  process.exit(1);
}

main().catch((err) => {
  console.error('audit-catalog-literals crashed:', err);
  process.exit(2);
});

// ─────────────────────────────────────────────────────────────────────────────
// CÓMO SE RETIRA UNA EXCEPCIÓN HEREDADA
//
// 1. Migra el consumidor: borra la lista literal y lee el catálogo real con
//    `useSportsCatalog()` (o `getSports()` / `getSportsDisciplines()`) desde
//    `@/shared/sports-catalog`. El mapeo va SIEMPRE por `code`, nunca por GUID: los
//    identificadores de beta vienen de cargas CSV y no son predecibles entre entornos.
// 2. Si necesitabas el tipo, derívalo del contrato (`Sport`, `SportDiscipline`) en vez de
//    reescribir la unión de literales.
// 3. Borra la línea del archivo en EXCEPCIONES_HEREDADAS junto con su comentario.
// 4. `npm run catalog:audit` — si te olvidas del paso 3, C3 lo canta como excepción
//    obsoleta y falla igual. La lista solo puede encoger.
//
// Nunca al revés: añadir una ruta nueva aquí para que pase el build es justo lo que el ADR
// 2026-07-006 prohíbe. Si crees que hace falta, es una decisión de arquitectura y va escrita
// en el handbook, no en este array.
// ─────────────────────────────────────────────────────────────────────────────

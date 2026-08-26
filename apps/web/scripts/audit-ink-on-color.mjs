#!/usr/bin/env node
// audit-ink-on-color.mjs — TINTA SOBRE FONDO DE COLOR: siempre la invariante, nunca el tema.
//
// LA REGLA, EN UNA FRASE
//
// Si el fondo es un DATO —la marca, una zona de intensidad, el color de un deporte— el
// texto y los iconos que van encima se escriben con `--color-on-primary` o
// `--color-on-zone` (los dos son el mismo negro, invariante en los 19 temas). Nunca con
// `--color-text-*`, que se invierte, ni con el MISMO color del fondo.
//
// LOS DOS FALLOS QUE PERSIGUE, Y POR QUÉ VOLVÍAN UNA Y OTRA VEZ
//
//  1. TINTA DEL TEMA sobre fondo de color. `--color-text-strong` es casi negro en los
//     temas claros y BLANCO en los cuatro oscuros. Sobre el verde de Z1 daba 1,46:1
//     (1,16:1 en nocturnal-cyberpunk): no es «poco contraste», es texto invisible.
//
//  2. TINTA DEL MISMO COLOR que el fondo. `bg-accent-soft` + `text-accent`, o una chapa
//     que pinta la letra con el color del que sale su propio fondo: un ámbar claro sobre
//     un ámbar clarito. La etiqueta existe y no se lee.
//
// Había un guard que cubría esto, pero SÓLO dentro de `session-detail-tabs/`
// (`session-detail-tabs-contrast.test.ts`). Fuera de esa carpeta el fallo entraba libre, y
// entró: en el calendario, en el plan, en los microciclos, en el chat de SIKU. Este script
// mira TODA la superficie de vistas, y también los estados `hover:`, que es por donde se
// coló el último («al pasar por encima, verde sobre verde»).
//
// USO
//   node scripts/audit-ink-on-color.mjs            # lista y sale 1 si hay algo
//   node scripts/audit-ink-on-color.mjs --quiet    # sólo el recuento
//
// LO QUE NO MIRA: los `style={{ }}` inline con valores calculados en tiempo de ejecución
// (`color: sportColor`). Eso no se puede leer con una expresión regular; para esos casos
// la regla vive escrita en el propio componente. Aquí se cubre lo que SÍ es estático, que
// es de donde salían casi todos.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * LAS DOS APPS, no solo esta.
 *
 * `SCAN_DIRS` era relativo a `apps/web` y el guard no habia mirado JAMAS
 * `apps/back-office`. Medido el 26/08/2026: 50 pastillas de verde sobre verde alli, con
 * el guard en verde. Un guard que no mira media plataforma no protege media plataforma.
 */
const RAICES = [
  { raiz: APP_ROOT, dirs: ['features', 'components', 'shared/ui', 'app'] },
  {
    raiz: resolve(APP_ROOT, '..', 'back-office'),
    dirs: ['features', 'components', 'app'],
  },
];

/**
 * Fondos SATURADOS: el lima de la marca y las zonas de intensidad.
 *
 * Ojo con lo que NO entra aquí, porque es la diferencia que hace útil al guard: los tonos
 * `-soft`, `-light` y `-deep` SÍ los reinyecta `applyTheme()` en cada tema, así que se
 * mueven a la vez que `--color-text-*` y la pareja sigue leyéndose. Meterlos daría 90
 * avisos falsos y el guard acabaría desactivado, que es como mueren los guards.
 *
 * Las zonas no se reinyectan nunca —el color ES la intensidad— así que encima de ellas
 * la tinta del tema está mal siempre.
 */
/**
 * `color-mix(...)` TAMBIEN ES UN FONDO DE MARCA, y era el agujero grande.
 *
 * El back-office pinta casi todas sus pastillas asi:
 *
 *     bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)]
 *     text-[color:var(--color-accent)]
 *
 * Eso es verde sobre verde de manual, y ningun patron del guard lo veia porque todos
 * exigian un `var(--color-x)` pelado detras de `bg-[`. Se acepta tambien la forma mezclada.
 * El guion bajo es la sintaxis de Tailwind para el espacio dentro de un valor arbitrario,
 * asi que hay que admitir los dos.
 */
const COLOR_BG = String.raw`bg-\[(?:color:)?var\(--color-(?:primary|accent|zone-[1-5])\)\](?![/\d])`;

/**
 * FONDO TEÑIDO: un `color-mix` con el lima dentro, o los tonos `-soft`, o el macizo con
 * opacidad. NO es lo mismo que el macizo y por eso va en su propia constante.
 *
 * La diferencia importa y meterlos juntos fue un error mío: sobre un tinte al 12 % la
 * tinta DEL TEMA está BIEN —el tinte deja pasar la superficie de debajo, así que la tinta
 * y el fondo se mueven juntos al cambiar de tema— mientras que sobre el macizo está mal,
 * porque el lima no se mueve y la tinta sí. Al juntarlos, el guard denunciaba 40 pastillas
 * correctas del back-office, y un guard que grita en falso acaba desactivado.
 *
 * Lo que SÍ está mal siempre sobre un tinte es la tinta DEL MISMO COLOR: lima sobre lima
 * al 12 % da 1,14:1 en cualquier tema. Por eso este patrón lo usa solo esa regla.
 */
const TINT_BG = String.raw`bg-\[(?:color:)?(?:color-mix\([^\]]*var\(--color-(?:primary|accent|zone-[1-5])[a-z-]*\)[^\]]*\)|var\(--color-(?:primary|accent)[a-z-]*-soft\)|var\(--color-(?:primary|accent|zone-[1-5])\)\]/\d+)`;

/**
 * Fondos SEMÁNTICOS claros: `--color-danger-soft` y sus tres hermanos. Van aparte porque
 * el fallo es el mismo pero la tinta buena es otra: aquí no toca el negro invariante sino
 * el `-strong` de su propia familia (rojo oscuro sobre rosa claro), que es el patrón que
 * ya usaban `alert.tsx` y `pill.tsx`.
 *
 * Y entran en el guard por lo mismo que las zonas: pese a llamarse `-soft`, estos CUATRO
 * son invariantes —el aviso de peligro es rojo en los 19 temas— mientras `--color-text-*`
 * se vuelve blanco en los oscuros. No confundir con los `-soft` de MARCA, que sí se
 * reinyectan y por eso siguen fuera.
 */
const SEMANTIC_BG = String.raw`bg-\[(?:color:)?var\(--color-(?:danger|warn|success|info)-soft\)\](?![/\d])`;
/**
 * Tinta del TEMA: se invierte con el tema, así que no vale encima de un color.
 *
 * `text-white` entra en la misma bolsa aunque NO se invierta: sobre el lima de la marca
 * o sobre el ámbar de aviso da ~2:1, y es la forma más común de escribir «claro sobre
 * color» sin pensarlo. El fondo saturado de esta app es claro, así que encima siempre va
 * negro.
 */
const THEME_INK = String.raw`(?:text-\[color:var\(--color-text[a-z-]*\)\]|text-white(?![\w-]))`;
/** Tinta de MARCA: es el mismo color del que sale el fondo. */
// EL PREFIJO `color:` ES OPCIONAL, Y ESO ES LO QUE FALLABA.
//
// Tailwind admite `text-[color:var(--x)]` y `text-[var(--x)]` por igual. Estos patrones
// exigian el primero, asi que el segundo pasaba por delante del guard sin que saltara
// nada. Medido el 26/08/2026: cuatro textos de lima sobre fondo claro a 1,12:1 —la
// pastilla y la cabecera de tabla de /trainingpeaks-alternative, el titulo de «La Solucion
// TrainingView» y la pastilla del shell de acceso, que sale en las cuatro pantallas de
// login y registro— y el guard salia VERDE. Un guard que no ve la mitad de la sintaxis es
// peor que no tenerlo: da permiso.
const BRAND_INK = String.raw`text-\[(?:color:)?var\(--color-(?:primary|accent|zone-[1-5])[a-z-]*\)\]`;

/**
 * Las cuatro combinaciones prohibidas, en normal y en `hover:`. Se buscan dentro de una
 * MISMA cadena de clases (entre comillas), en los dos órdenes: el fondo puede ir antes o
 * después de la tinta.
 */
/** Tinta invariante: la única que vale encima de un fondo saturado. */
const OK_INK = String.raw`text-\[(?:color:)?var\(--color-on-(?:primary|zone)\)\]`;

/**
 * El estado NORMAL y el estado HOVER se miran por separado, y esto no es un detalle:
 * mezclarlos daba falsos positivos que habrían acabado con el guard desactivado. Una fila
 * con `text-text-muted hover:bg-primary hover:text-on-primary` está BIEN —la tinta gris
 * va sobre el fondo transparente de reposo y la negra sobre el lima del hover— y una
 * regla que junte «tinta normal» con «fondo de hover» la denuncia sin motivo.
 *
 * Por eso el hover se comprueba al revés: no se busca la pareja mala, se exige la buena.
 * Si un elemento se tiñe de lima al pasar por encima, TIENE que declarar su tinta de
 * hover; si no la declara, hereda la de reposo y ahí está el fallo.
 */
function stripHover(classes) {
  return classes.replace(/hover:[^\s"']+/g, ' ');
}
function onlyHover(classes) {
  return (classes.match(/hover:[^\s"']+/g) ?? []).join(' ');
}

/**
 * EL MISMO FALLO, PERO POR `style` INLINE.
 *
 * El guard leía sólo clases de Tailwind, así que todo lo que pinta el fondo con
 * `style={{ backgroundColor: 'var(--color-accent)' }}` entraba libre — y ahí es donde más
 * se usa, porque el color de zona y el del deporte se calculan en tiempo de ejecución.
 * Se coló en tres sitios a la vez: la píldora de deporte del detalle de sesión, las
 * chapas Z4/Z5 del panel de zonas y el aviso de factura rectificada.
 *
 * Se busca el par dentro del MISMO objeto de estilo: un fondo que es un dato y, a menos de
 * 200 caracteres, una tinta que se invierte con el tema. El límite de distancia evita
 * emparejar dos objetos distintos del mismo fichero.
 */
const STYLE_BG = String.raw`(?:background|backgroundColor): *['"\`]var\(--color-(?:primary|accent|zone-[1-5]|danger-soft|warn-soft|success-soft|info-soft)`;
const STYLE_INK = String.raw`color: *['"\`]var\(--color-(?:text[a-z-]*|surface)\)`;

const RULES = [
  {
    id: 'tinta-del-tema-sobre-color-por-style-inline',
    fix: 'El fondo va por `style` pero la tinta también cuenta: usa `--color-on-primary`, `--color-on-zone` o el `-strong` de la familia. `--color-text-*` y `--color-surface` se INVIERTEN con el tema.',
    // Esta regla necesita ver el bloque entero, no una cadena entrecomillada suelta, así
    // que se marca para que el recorrido la evalúe sobre la línea completa y sus vecinas.
    multilinea: true,
    test: (bloque) =>
      new RegExp(`${STYLE_BG}[\\s\\S]{0,200}?${STYLE_INK}`).test(bloque) ||
      new RegExp(`${STYLE_INK}[\\s\\S]{0,200}?${STYLE_BG}`).test(bloque),
  },
  {
    id: 'tinta-del-tema-sobre-color',
    fix: 'Usa `text-[color:var(--color-on-primary)]` (o `--color-on-zone`): la tinta del tema se vuelve blanca en los temas oscuros.',
    test: (classes) => {
      const base = stripHover(classes);
      return new RegExp(COLOR_BG).test(base) && new RegExp(THEME_INK).test(base);
    },
  },
  {
    id: 'tinta-del-mismo-color-que-el-fondo',
    fix: 'El color va en el FONDO; la tinta, negra (`--color-on-primary` / `--color-on-zone`).',
    test: (classes) => {
      const base = stripHover(classes);
      return (
        (new RegExp(COLOR_BG).test(base) || new RegExp(TINT_BG).test(base)) &&
        new RegExp(BRAND_INK).test(base)
      );
    },
  },
  {
    id: 'tinta-del-tema-sobre-fondo-semantico',
    fix: 'Sobre `--color-danger-soft` (y warn/success/info) escribe con su `-strong`: los cuatro fondos son invariantes y la tinta del tema se vuelve blanca en los temas oscuros.',
    test: (classes) => {
      const base = stripHover(classes);
      return new RegExp(SEMANTIC_BG).test(base) && new RegExp(THEME_INK).test(base);
    },
  },
  {
    id: 'hover-que-se-tiñe-sin-declarar-su-tinta',
    fix: 'Añade `hover:text-[color:var(--color-on-primary)]`: al teñirse el fondo, la tinta de reposo se queda y desaparece.',
    /**
     * LA TINTA DE REPOSO TAMBIÉN CUENTA, y no contarla producía falsos positivos.
     *
     * La regla exige la tinta buena para el estado hover. Pero si la tinta de REPOSO ya es
     * la negra invariante —porque el botón ya tenía fondo lima en reposo y el hover sólo
     * lo repite o lo oscurece—, entonces al pasar por encima se hereda esa negra y el
     * texto se lee perfectamente. Denunciarlo obligaba a escribir un `hover:text-...`
     * redundante en nueve CTA de acceso y de onboarding, y un guard que pide ruido acaba
     * desactivado, que es la única manera de que deje de proteger del todo.
     *
     * Se sigue denunciando el caso real: fondo que se tiñe de marca al pasar por encima
     * mientras la tinta de reposo es una del tema, que se invierte y desaparece.
     */
    test: (classes) => {
      const hover = onlyHover(classes);
      if (!new RegExp(`hover:${COLOR_BG}`).test(hover)) return false;
      if (new RegExp(`hover:${OK_INK}`).test(hover)) return false;
      return !new RegExp(OK_INK).test(stripHover(classes));
    },
  },
];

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
    else if (/\.tsx$/.test(full) && !/\.(test|spec)\.tsx$/.test(full)) out.push(full);
  }
  return out;
}

const findings = [];
for (const { raiz, dirs } of RAICES) {
  for (const scanDir of dirs) {
    for (const file of walk(join(raiz, scanDir))) {
      const lines = readFileSync(file, 'utf8').split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        // Los comentarios explican la regla y citan los tokens: no son código.
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue;
        // Cada cadena entrecomillada se mira POR SEPARADO. Una línea con un ternario
        // —`activo ? 'bg-primary text-on-primary' : 'text-text-muted'`— tiene dos juegos de
        // clases que nunca conviven, y leerlos juntos denuncia una pareja que no existe.
        // Sólo comillas simples y dobles: dentro de una plantilla (backtick) las ramas del
        // ternario van a su vez entrecomilladas, así que salen bien por aquí. Coger el
        // backtick entero devolvería las dos ramas pegadas, que es el falso positivo.
        const segments = line.match(/(['"])(?:(?!\1)[^\\]|\\.)*\1/g) ?? [line];
        // Un `style={{ … }}` ocupa varias líneas, así que esa regla mira una VENTANA: la
        // línea y las ocho siguientes. Las de clases siguen mirando cadena a cadena, que es
        // lo que evita emparejar las dos ramas de un ternario.
        //
        // SE QUITAN LOS COMENTARIOS de la ventana, y no es cosmético: al probar la regla en
        // rojo NO se puso roja, porque el comentario que explicaba el arreglo —tres líneas,
        // 240 caracteres— se metía entre el fondo y la tinta y rompía la distancia. Un
        // fichero bien documentado se saltaba el guard, que es el peor sesgo posible.
        const ventana = lines
          .slice(i, i + 9)
          .map((l) => l.replace(/\/\/.*$/, ''))
          .join('\n');
        for (const rule of RULES) {
          if (rule.multilinea ? rule.test(ventana) : segments.some((s) => rule.test(s))) {
            findings.push({
              file: relative(resolve(APP_ROOT, '..', '..'), file)
                .split('\\')
                .join('/'),
              line: i + 1,
              rule,
            });
            break;
          }
        }
      }
    }
  }
}

const quiet = process.argv.includes('--quiet');

if (findings.length === 0) {
  process.exit(0);
}

console.error(`\n❌ ${findings.length} sitio(s) con tinta ilegible sobre un fondo de color:\n`);
if (!quiet) {
  let lastRule = '';
  for (const { file, line, rule } of findings) {
    if (rule.id !== lastRule) {
      console.error(`  ── ${rule.id}`);
      console.error(`     ${rule.fix}\n`);
      lastRule = rule.id;
    }
    console.error(`     ${file}:${line}`);
  }
}
console.error('\nLa regla completa y el porqué, en `app/theme.css` (busca `--color-on-zone`).\n');
process.exit(1);

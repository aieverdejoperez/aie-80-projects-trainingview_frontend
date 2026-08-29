// LAS SIGLAS DE CARGA NO SALEN POR PANTALLA. Nunca, las diga el Figma o no.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// La regla es del dueño del producto y es tajante: ni «TSS» ni «Carga TSS» en ningún
// rótulo, aunque el diseño de Figma lo ponga. El nombre nuestro para esa cifra es CARGA.
//
// Una regla escrita en prosa no se cumple sola: se recuerda mientras dura la sesión y se
// olvida en la siguiente, y entonces vuelve por la puerta de atrás —un nodo de Figma que
// se copia literal, un diccionario nuevo, una tarjeta traída de otra pantalla—. Esta
// prueba la convierte en un freno mecánico: si la palabra reaparece en un texto de
// usuario, sale rojo con el fichero y la línea.
//
// LO QUE NO CUENTA, y por qué:
//   · Comentarios (`//`, `/* */`, `*` de JSDoc). Explican de dónde viene la cifra; nadie
//     los lee en la pantalla. Prohibirlos ahí borraría la memoria de por qué se quitó.
//   · Identificadores de código: `tss`, `estimatedTss`, `TSS_PER_MIN_BY_ZONE`, `m_tss`.
//     Son nombres internos, no rótulos. Renombrarlos no cambia nada de lo que se ve.
//   · `app/(landing)/trainingpeaks-alternative/`: esa página ARGUMENTA CONTRA el TSS® de
//     TrainingPeaks, que es marca registrada suya y el sujeto del texto. Quitar la palabra
//     dejaría el argumento sin sentido. Queda declarado aquí, no escondido.

import { readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { globSync } from 'tinyglobby';
import { describe, expect, it } from 'vitest';

const RAIZ = process.cwd();

/**
 * Carpetas y EXTENSIONES que se barren.
 *
 * La primera versión miraba solo `.ts/.tsx`, y ese hueco no era teórico: una revisión
 * adversarial encontró «tu TSB está en -13» vivo en
 * `features/siku/api/mocks/fixtures/daily-recommendation.json` —el texto que pinta el
 * widget de SIKU en el home— y «TSS 78» en los fixtures de sesiones y de mensajería. El
 * copy de producto no vive solo en el JSX: vive también en los fixtures y en `content/`.
 */
const ZONAS = [
  'app/**/*.{ts,tsx,md,mdx}',
  'components/**/*.{ts,tsx,md,mdx}',
  'content/**/*.{md,mdx}',
  'features/**/*.{ts,tsx,json,md,mdx}',
  'lib/**/*.{ts,tsx,json,md,mdx}',
  'shared/**/*.{ts,tsx,json,md,mdx}',
  // ─────────────────────────────────────────────────────────────────────────
  // Y EL SERVICIO DE SIKU, QUE ES OTRO PAQUETE DEL MONOREPO.
  //
  // Segundo agujero de la misma clase, encontrado por una revisión adversarial: el
  // barrido corría con `cwd = apps/web` y sólo miraba esta app. Pero quien REDACTA lo que
  // el usuario lee es `apps/siku-service` — el constructor del prompt y la base de
  // conocimiento que el modelo consulta. Tenía «Balance de Estrés (TSB)», «Estado de
  // Carga (CTL)» y una regla que le decía a SIKU que usara esa jerga con los
  // entrenadores. El guard cazaba el fixture y dejaba pasar el prompt.
  //
  // Comprobado que `apps/back-office` y `apps/desktop` están limpios; si algún día
  // escriben copy de carga, entran aquí igual.
  '../siku-service/src/**/*.{ts,tsx,md,json}',
];

/**
 * Lo declarado fuera del alcance. CADA UNA lleva su motivo escrito.
 *
 * Aquí había `features/siku/api/mocks` sin ninguna explicación encima, y era justo donde
 * seguía viva la sigla. Una excepción sin motivo es un agujero que nadie se atreve a
 * cerrar porque no sabe por qué está: se ha quitado, y el fixture se ha corregido.
 */
const EXCEPCIONES = [
  // Esta página ARGUMENTA CONTRA el TSS® de TrainingPeaks, que es marca registrada suya y
  // el sujeto del texto. Quitar la palabra dejaría el argumento sin sentido.
  join('app', '(landing)', 'trainingpeaks-alternative'),
  // Cliente generado desde el OpenAPI del backend: se regenera, no se edita a mano.
  join('lib', 'api', 'generated'),
  // Los posts del blog hablan de las siglas como CONCEPTO del sector y las explican; no
  // son rótulos de la aplicación. Quedan fuera Y SE DICE: reescribirlos es una decisión
  // editorial, no un cambio de código. Hoy hay dos que las usan
  // (`bloque-base-half-ironman.mdx`, `siku-vs-chatgpt.mdx`).
  join('content', 'blog'),
];

/**
 * Quita comentarios de línea y de bloque.
 *
 * Hace falta de verdad: sin esto el barrido caza los propios comentarios que explican por
 * qué se quitó la palabra, y el test sería imposible de poner en verde sin borrar la
 * memoria del cambio.
 */
function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/**
 * EL GLOSARIO. Cada sigla de TrainingPeaks y el nombre nuestro que la sustituye.
 *
 * No es una lista de palabras feas: son siglas de OTRO producto, y usarlas obliga a
 * nuestros usuarios a aprender el vocabulario del competidor para leer sus propios datos.
 */
const GLOSARIO: Array<[string, string]> = [
  ['TSS', 'Carga'],
  ['TSB', 'Readiness'],
  ['CTL', 'Carga crónica'],
  ['ATL', 'Fatiga aguda'],
  ['PMC', 'Modelo de carga'],
];

/**
 * Una sigla como PALABRA visible, no como parte de un identificador.
 *
 * `\b` no basta: en `estimatedTss` o `m_tss` hay frontera de palabra por delante y por
 * detrás en cuanto se ignoran mayúsculas. Se exige mayúsculas y que lo que rodea no sea
 * letra, dígito ni `_`, que es lo que separa un rótulo de un nombre de variable.
 */
function detectorDe(sigla: string): RegExp {
  return new RegExp(`(^|[^A-Za-z0-9_])${sigla}([^A-Za-z0-9_]|$)`);
}

function ficherosDelBarrido(): string[] {
  return globSync(ZONAS, {
    cwd: RAIZ,
    absolute: true,
    ignore: ['**/node_modules/**'],
  }).filter(
    (f) =>
      !EXCEPCIONES.some(
        (ex) => relative(RAIZ, f).startsWith(ex + sep) || relative(RAIZ, f).startsWith(ex),
      ),
  );
}

describe('regla del producto · las siglas de carga no se enseñan nunca', () => {
  const ficheros = ficherosDelBarrido();

  it('el barrido encuentra ficheros que mirar', () => {
    // CONTROL. Un glob mal escrito devuelve cero rutas y las comprobaciones de abajo
    // pasarían siempre — el verde que no prueba nada.
    expect(ficheros.length).toBeGreaterThan(500);
  });

  it('el detector caza los rótulos y NO los identificadores (control del detector)', () => {
    // Segundo control, sobre el detector y no sobre el corpus: si la expresión dejara de
    // casar, los tests de abajo saldrían verdes con las siglas por toda la app.
    expect(detectorDe('TSS').test("label: 'Carga TSS'")).toBe(true);
    expect(detectorDe('TSS').test('<Stat label="TSS estimado" />')).toBe(true);
    expect(detectorDe('CTL').test("load_forma: 'Forma (CTL)'")).toBe(true);
    expect(detectorDe('TSB').test('tu TSB está en −13')).toBe(true);

    // Y NO se dispara con los identificadores, que están permitidos: renombrarlos no
    // cambia nada de lo que se ve y rompería contratos.
    expect(detectorDe('TSS').test('const estimatedTss = 0')).toBe(false);
    expect(detectorDe('TSS').test('m_tss: string')).toBe(false);
    expect(detectorDe('CTL').test('const ctl = load.ctl')).toBe(false);
    expect(detectorDe('ATL').test('atl: number')).toBe(false);
  });

  // Un caso por sigla: así el rojo dice CUÁL ha vuelto, no «alguna de cinco».
  for (const [sigla, nuestro] of GLOSARIO) {
    it(`ningún texto de usuario dice «${sigla}» (se dice «${nuestro}»)`, () => {
      const detector = detectorDe(sigla);
      const culpables: string[] = [];

      for (const fichero of ficheros) {
        const lineas = sinComentarios(readFileSync(fichero, 'utf8')).split('\n');
        lineas.forEach((linea, i) => {
          if (detector.test(linea)) {
            culpables.push(`${relative(RAIZ, fichero)}:${i + 1} → ${linea.trim().slice(0, 90)}`);
          }
        });
      }

      expect(
        culpables,
        `«${sigla}» visible (debería decir «${nuestro}») en:\n${culpables.join('\n')}`,
      ).toEqual([]);
    });
  }
});

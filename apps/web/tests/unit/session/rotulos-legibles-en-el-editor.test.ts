// Los rótulos del editor de sesión SE LEEN sobre el fondo que tienen debajo.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA HACE RUIDOSO
//
// Al rediseñar «Añadir paso» (PR #410) cambié DOS cosas a la vez y no las crucé: el fondo
// del formulario pasó de blanco a `--color-surface-muted` (#f5f3f3), y el color del rótulo
// pasó de `--color-text-muted` (#454934) a `--color-label` (#71717a) buscando que
// «susurrara».
//
// Cada decisión, por separado, era razonable. La pareja da **4,37:1** — por debajo del 4,5
// de WCAG AA — y dejó NUEVE rótulos ilegibles repartidos por todo el formulario. Antes eran
// 9,31:1. `--color-label` está elegido para leerse sobre BLANCO (4,83:1), y ese contexto no
// viaja con el token: lo pone quien lo usa.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ NO LO CAZÓ NADA
//
// No lo caza el typecheck, ni Biome, ni las 8 pruebas del gesto, ni mirar la pantalla: a
// 4,37:1 el texto se LEE perfectamente si sabes que está ahí. Es un fallo silencioso puro —
// sale verde por todos lados. Lo destapó un `axe` sobre el panel, y sólo porque lo corrí.
//
// La lección que codifica esta prueba: **un rótulo susurra por TAMAÑO y PESO, no lavándole
// el color.** El contraste no es negociable; la jerarquía se hace con lo demás.
//
// Los valores se LEEN DE `app/theme.css`, no se copian aquí: si alguien cambia un token, esto
// tiene que enterarse. Una cifra copiada a un segundo sitio miente en cuanto se mueve.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const THEME_CSS = readFileSync(join(process.cwd(), 'app', 'theme.css'), 'utf8');

/** Lee un token `--nombre: #rrggbb;` del tema. Falla si no existe: un token que se renombra
 *  no puede dejar esta prueba en verde comparando `undefined` contra nada. */
function token(nombre: string): string {
  const m = THEME_CSS.match(new RegExp(`--${nombre}:\\s*(#[0-9a-fA-F]{3,8})\\s*;`));
  if (!m?.[1]) {
    throw new Error(
      `El token --${nombre} ya no está en app/theme.css como hex. Si se ha renombrado o pasado a oklch, actualiza esta prueba: no la borres.`,
    );
  }
  return m[1];
}

function luminancia(hex: string): number {
  const limpio = hex.replace('#', '').slice(0, 6);
  const completo =
    limpio.length === 3
      ? limpio
          .split('')
          .map((c) => c + c)
          .join('')
      : limpio;
  const canal = (i: number) => {
    const v = Number.parseInt(completo.slice(i * 2, i * 2 + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2);
}

function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

/** Mínimo de WCAG AA para texto normal. Los rótulos del editor van a 10,5 px: normal. */
const MINIMO = 4.5;

/**
 * Las parejas que el editor de sesión pinta de verdad.
 * `tinta` y `fondo` son NOMBRES de token — se resuelven contra `theme.css`.
 */
const PAREJAS: ReadonlyArray<{ donde: string; tinta: string; fondo: string }> = [
  {
    donde: 'rótulo de campo (FIELD_LABEL_CLASS) sobre la caja del formulario',
    tinta: 'color-text-muted',
    fondo: 'color-surface-muted',
  },
  {
    donde: 'pie de la rampa de zonas («Z3 · Tempo»)',
    tinta: 'color-text-muted',
    fondo: 'color-surface-muted',
  },
  {
    donde: 'subtítulo del botón «Añadir bloque» (sobre tarjeta blanca)',
    tinta: 'color-label',
    fondo: 'color-surface',
  },
  {
    donde: 'pista de cada tipo en el desplegable (sobre el popover)',
    tinta: 'color-label',
    fondo: 'color-surface',
  },
  {
    donde: 'títulos de sección (Cuánto · Cómo · Detalle)',
    tinta: 'color-text-faint',
    fondo: 'color-surface-muted',
  },
];

describe('los rótulos del editor de sesión se leen', () => {
  it('el medidor DISTINGUE lo legible de lo ilegible (control del instrumento)', () => {
    // Sin este control, un `contraste()` que devolviera siempre 21 dejaría pasar todo lo
    // de abajo. Los dos casos son reales: el que rompí y el que lo arregla.
    expect(contraste('#71717a', '#f5f3f3')).toBeLessThan(MINIMO);
    expect(contraste('#454934', '#f5f3f3')).toBeGreaterThan(MINIMO);
  });

  it('los tokens siguen existiendo en theme.css (control de la lectura)', () => {
    // Si el `match` fallara en silencio y devolviera una cadena vacía, todas las parejas
    // darían el mismo número y esto seguiría verde.
    expect(token('color-surface-muted').toLowerCase()).toBe('#f5f3f3');
    expect(token('color-text-muted').toLowerCase()).toBe('#454934');
    expect(token('color-label').toLowerCase()).not.toBe(token('color-text-muted').toLowerCase());
  });

  it('EL FALLO ERA REAL: la pareja que puse en el PR #410 suspende', () => {
    // No prueba el arreglo — prueba que el fallo existía, con su cifra. Si alguien oscurece
    // `--color-label` y esto deja de fallar, hay que quitar este caso a conciencia.
    const razon = contraste(token('color-label'), token('color-surface-muted'));
    expect(razon).toBeLessThan(MINIMO);
    expect(razon).toBeGreaterThan(4); // era 4,37: cerca, que es lo que lo hacía invisible
  });

  for (const { donde, tinta, fondo } of PAREJAS) {
    it(`${donde}`, () => {
      const razon = contraste(token(tinta), token(fondo));
      expect(
        razon,
        `--${tinta} sobre --${fondo} da ${razon.toFixed(2)}:1, y AA pide ${MINIMO}. No bajes el umbral: cambia la tinta o el fondo.`,
      ).toBeGreaterThanOrEqual(MINIMO);
    });
  }
});

/**
 * La rampa Z1..Z5 pinta tinta onyx sobre el color sólido de cada zona. En Z5 (morado) eso da
 * **2,89:1** y suspende.
 *
 * NO es de este PR: ni la tinta ni el fondo los toqué — salen los dos de `resolveZone`, que
 * ya existía, y el proyecto tiene escrito que el relleno de zona va SÓLIDO con tinta onyx
 * («un mismo Z2 no puede verse fuerte en un sitio y lavado en otro»). Arreglarlo es cambiar
 * esa regla, o el token de la zona, para TODA la app — decisión de diseño, no de esta tanda.
 *
 * Se declara aquí con su cifra, y no callado, para que aparezca en el sitio donde se mira y
 * para que si alguien oscurece el morado salte y se quite de la lista.
 */
describe('la rampa de zonas · deuda declarada, no mía', () => {
  it('Z5 con tinta onyx suspende, y sigue siendo el caso conocido', () => {
    const razon = contraste('#1a1c1d', '#7f21fe'); // zona-5 resuelta desde oklch
    expect(razon).toBeLessThan(MINIMO);
    // Si alguien lo arregla, este caso salta: quítalo entonces, no lo relajes.
    expect(razon).toBeGreaterThan(2.5);
    expect(razon).toBeLessThan(3.2);
  });
});

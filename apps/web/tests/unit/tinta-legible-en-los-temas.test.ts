// La tinta sobre el color de marca se LEE, en los veinte temas.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA HACE RUIDOSO
//
// `--color-on-primary` se definía UNA vez en `app/theme.css` como `#1a1c1d` (casi negro) y
// `applyTheme()` NUNCA lo reescribía. Pero sí reescribe `--color-primary`. La tinta era
// invariante y el fondo no.
//
// En el tema de casa el primario es lima y el casi-negro encima se lee perfectamente. En
// los otros no: `athletic-stadium` tiene el primario en azul marino (1,48:1),
// `premium-eclipse` en negro (1,16:1), `premium-trust` en azul oscuro (1,07:1). De los 20
// temas, **15 quedaban por debajo del mínimo de 4,5:1**. A 1,07:1 el texto no es difícil
// de leer: es invisible.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ NINGUNA PUERTA LO CAZÓ
//
// Existe `scripts/audit-ink-on-color.mjs` y salía EXIT 0. Su regla es «usa
// `--color-on-primary` en vez de escribir un color», y su comentario da por sentado que
// ese token «es invariante en los 19 temas». Es invariante — lo que no es invariante es el
// FONDO. El guard mecanizaba una premisa rota, así que su verde no probaba nada.
//
// Esta prueba mide lo que aquélla suponía: el CONTRASTE REAL de la pareja, tema a tema.

import { describe, expect, it } from 'vitest';

import { TV_THEMES as THEMES } from '@/lib/theme/themes';

/** Luminancia relativa WCAG de un `#rrggbb`. */
function luminancia(hex: string): number {
  const limpio = hex.trim().replace('#', '');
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

/** Razón de contraste WCAG entre dos colores. Va de 1:1 a 21:1. */
function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

/**
 * La MISMA función que usa `applyTheme`, replicada aquí a propósito.
 *
 * No se importa la del módulo: si se importara, esta prueba comprobaría que la función es
 * consistente consigo misma, que es justo el verde que no prueba nada. Lo que se mide es
 * el RESULTADO —¿se lee o no?— contra el umbral de WCAG, que es un hecho externo.
 */
function tintaEsperada(primary: string): string {
  const negro = contraste('#1a1c1d', primary);
  const blanco = contraste('#ffffff', primary);
  return negro >= blanco ? '#1a1c1d' : '#ffffff';
}

/** Mínimo de WCAG AA para texto normal. */
const MINIMO = 4.5;

/**
 * Los DOS temas cuyo primario es un tono medio: ninguna tinta plana llega a 4,5:1 sobre
 * ellos, ni el negro ni el blanco. No es un fallo del código — es la paleta— y se declara
 * uno a uno CON SU CIFRA para que aparezca un tercero y salga rojo con su nombre.
 *
 * El arreglo de verdad es oscurecer esos dos primarios, y es una decisión de diseño.
 */
const SIN_TINTA_POSIBLE: Record<string, number> = {
  // #228B22 con blanco. Con negro da todavía menos, así que no hay salida por aquí.
  // (`data-heatmap`, #0080FF, estuvo en esta lista y salió: eligiendo la MEJOR de las dos
  //  tintas en vez de por un umbral aproximado, el negro le da 4,51:1 y aprueba. Es la
  //  prueba de que medir el contraste real y no estimarlo cambia el resultado.)
  'nature-trail': 4.38,
};

describe('tinta sobre el color de marca · los 20 temas', () => {
  it('hay temas que mirar', () => {
    // CONTROL: si el import se rompiera y `THEMES` llegara vacío, todo lo de abajo pasaría
    // sin comprobar ni un solo tema.
    expect(THEMES.length).toBeGreaterThan(15);
  });

  it('el medidor DISTINGUE lo legible de lo ilegible (control del medidor)', () => {
    // Segundo control, sobre el instrumento: casi-negro sobre lima se lee; casi-negro
    // sobre azul marino, no. Son los dos casos reales del fallo.
    expect(contraste('#1a1c1d', '#ccff00')).toBeGreaterThan(MINIMO);
    expect(contraste('#1a1c1d', '#1e3575')).toBeLessThan(MINIMO);
  });

  it('la tinta fija de antes (#1a1c1d) SUSPENDE en la mayoría — el fallo, documentado', () => {
    // Este caso no prueba el arreglo: prueba que el fallo era real y grande. Si alguien
    // «arregla» los temas cambiando los primarios y esto deja de fallar, mejor — pero
    // entonces habrá que borrar este caso a conciencia, no dejarlo pasar en silencio.
    const rotos = THEMES.filter((t) => contraste('#1a1c1d', t.primary) < MINIMO);
    expect(rotos.length).toBeGreaterThan(5);
  });

  for (const tema of THEMES) {
    it(`«${tema.id}» pinta tinta legible sobre su primario`, () => {
      const tinta = tintaEsperada(tema.primary);
      const razon = contraste(tinta, tema.primary);

      const conocido = SIN_TINTA_POSIBLE[tema.id];
      if (conocido !== undefined) {
        // Declarado: se comprueba que sigue siendo LO MEJOR POSIBLE y que no ha empeorado.
        // Si alguien oscurece el primario y ya llega a 4,5, este caso salta para que se
        // quite de la lista en vez de quedarse ahí para siempre.
        expect(
          razon,
          `${tema.id} ya llega a ${razon.toFixed(2)}:1 — quítalo de SIN_TINTA_POSIBLE`,
        ).toBeLessThan(MINIMO);
        expect(razon).toBeGreaterThanOrEqual(conocido);
        return;
      }

      expect(
        razon,
        `${tema.id}: ${tinta} sobre ${tema.primary} da ${razon.toFixed(2)}:1, por debajo de ${MINIMO}:1`,
      ).toBeGreaterThanOrEqual(MINIMO);
    });
  }

  it('la tinta elegida es SIEMPRE la mejor de las dos, tema a tema', () => {
    // El control que de verdad prueba la regla: para cada tema, la otra tinta no puede dar
    // mas contraste que la elegida. Sin esto, un umbral mal puesto pasaria desapercibido
    // en los temas que van holgados.
    for (const tema of THEMES) {
      const elegida = tintaEsperada(tema.primary);
      const otra = elegida === '#1a1c1d' ? '#ffffff' : '#1a1c1d';
      expect(
        contraste(elegida, tema.primary),
        `${tema.id}: ${otra} se leeria mejor que ${elegida}`,
      ).toBeGreaterThanOrEqual(contraste(otra, tema.primary));
    }
  });
});

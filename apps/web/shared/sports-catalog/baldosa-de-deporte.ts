// La baldosa sólida del deporte: qué color de fondo y qué tinta para su pictograma.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO, Y POR QUÉ NO SE ARREGLA CON UNA TINTA FIJA
//
// Laurent, con Crossfit delante: *«el icono nunca tiene que ser negro, siempre blanco de
// raíz, es error grave de diseño»*. Tiene razón en su caso — Crossfit llega del backend con
// `#66360F` (marrón oscuro) y el onyx encima da **1,71:1**, invisible.
//
// Pero el negro no se puso por descuido: hay un comentario en `programming-day-detail.tsx`
// que dice que ANTES iba en blanco y se perdía sobre los colores claros del catálogo. O sea
// que alguien arregló los claros y rompió los oscuros, y cambiar la tinta a blanco a secas
// haría lo mismo al revés.
//
// Medido sobre los 11 deportes (contraste WCAG, umbral 3:1 para un gráfico):
//
//   con SIEMPRE ONYX  fallan 2 de 11 → strength 2,31 · crossfit 1,71
//   con SIEMPRE BLANCO fallan 2 de 11 → triathlon 2,43 · kayak 2,49
//
// **Ninguna tinta fija sirve.** La salida que da lo que Laurent pidió sin cambiar un fallo
// por otro es: **la tinta es SIEMPRE blanca, y lo que se mueve es el FONDO** — se oscurece
// la baldosa lo justo para que el blanco llegue a 3:1. El icono queda blanco en los once,
// que es literalmente lo pedido, y ninguno baja del umbral.
//
// Se oscurece EN PASOS PEQUEÑOS y se para en cuanto llega: un turquesa claro se oscurece un
// poco y se sigue reconociendo como turquesa. Oscurecer a ojo con un `color-mix` fijo del
// 82 % era la otra opción, pero no se puede MEDIR desde una prueba: aquí el color final es
// un hex y su contraste se comprueba.

/** Tinta invariante del pictograma sobre la baldosa sólida. Blanca, siempre. */
export const TINTA_DE_BALDOSA = '#ffffff';

/**
 * La tinta OSCURA, en hex.
 *
 * Es la misma que `--color-on-primary`, y esta escrita en hex a proposito: `contraste()`
 * necesita un color que pueda leer, y una variable CSS no lo es hasta que el navegador la
 * resuelve. Quien elige tinta sobre un color de tercero —la cabecera de un reto
 * patrocinado, la baldosa de un deporte— hace la cuenta antes de pintar, no despues.
 */
export const TINTA_OSCURA = '#1a1c1d';

/** Mínimo de WCAG 1.4.11 para un componente gráfico (el pictograma lo es). */
export const CONTRASTE_MINIMO_GRAFICO = 3;

function canal(v: number): number {
  const x = v / 255;
  return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

function aRgb(hex: string): [number, number, number] | null {
  const limpio = hex.trim().replace('#', '');
  const completo =
    limpio.length === 3
      ? limpio
          .split('')
          .map((c) => c + c)
          .join('')
      : limpio.slice(0, 6);
  if (!/^[0-9a-fA-F]{6}$/.test(completo)) return null;
  return [
    Number.parseInt(completo.slice(0, 2), 16),
    Number.parseInt(completo.slice(2, 4), 16),
    Number.parseInt(completo.slice(4, 6), 16),
  ];
}

function aHex([r, g, b]: [number, number, number]): string {
  const dos = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${dos(r)}${dos(g)}${dos(b)}`;
}

function luminancia(rgb: [number, number, number]): number {
  return 0.2126 * canal(rgb[0]) + 0.7152 * canal(rgb[1]) + 0.0722 * canal(rgb[2]);
}

/** Razón de contraste WCAG entre dos colores. De 1:1 a 21:1. */
export function contraste(a: string, b: string): number {
  const ra = aRgb(a);
  const rb = aRgb(b);
  if (!ra || !rb) return 1;
  const [claro, oscuro] = [luminancia(ra), luminancia(rb)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

/**
 * El color con el que pintar la baldosa para que el BLANCO se lea encima.
 *
 * Devuelve el color tal cual si ya llega al umbral; si no, lo oscurece en pasos del 6 % hasta
 * que llega. El tope de 40 vueltas no es decorativo: sin él, un color que no pudiera llegar
 * nunca (no existe, pero un hex corrupto sí) colgaría el render.
 */
/**
 * Fondo de la baldosa cuando el deporte NO trae color, o trae algo que no es un hex.
 *
 * Es un TOKEN INVARIANTE, no `NEUTRAL_SPORT_COLOR`. Ese vale `var(--color-text-strong)`,
 * que se vuelve **blanco** en los cuatro temas oscuros: como el pictograma es blanco fijo,
 * la baldosa de un deporte sin color quedaba blanca sobre blanca. Invisible, y sin que
 * ninguna prueba lo mirara. Medido: blanco sobre `--color-baldosa-neutra` da 5,20:1.
 */
export const BALDOSA_SIN_COLOR = "var(--color-baldosa-neutra)";

export function fondoDeBaldosa(colorDeporte: string, minimo = CONTRASTE_MINIMO_GRAFICO): string {
  const rgb = aRgb(colorDeporte);
  // Si no es un hex NO se puede medir su contraste, asi que NO se puede prometer que el
  // blanco se lea encima. Devolver la entrada tal cual era exactamente eso: prometerlo sin
  // medirlo. Se cae al neutro invariante, que si esta medido (5,20:1).
  //
  // Pasa de verdad y no es un caso de laboratorio: `colorHex` es nullable en el contrato, y
  // el llamante venia metiendo `var(--color-text-faint)` cuando faltaba.
  if (!rgb) return BALDOSA_SIN_COLOR;

  let actual: [number, number, number] = [...rgb];
  for (let i = 0; i < 40; i++) {
    if (contraste(TINTA_DE_BALDOSA, aHex(actual)) >= minimo) break;
    actual = [actual[0] * 0.94, actual[1] * 0.94, actual[2] * 0.94];
  }
  return aHex(actual);
}

/** Lo que necesita la baldosa: su fondo (ya corregido) y su tinta (blanca, invariante). */
export function baldosaDeDeporte(colorDeporte: string): {
  fondo: string;
  tinta: string;
} {
  return { fondo: fondoDeBaldosa(colorDeporte), tinta: TINTA_DE_BALDOSA };
}

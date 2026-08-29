// «hace 2 h» — tiempo relativo en español.
//
// Existe porque el Figma del muro (S1, 19135:7401) fecha cada publicación en relativo
// —«hace 2 h», «hace 5 h», «hace 6 h»— y la tarjeta ponía `toLocaleDateString()`, o sea
// «27/8/2026». En un muro social eso es un dato peor: lo que importa no es el día, es si
// acaba de pasar.
//
// Se escribe UNA vez y en compartido, no dentro de la tarjeta, porque en cuanto haya
// comentarios, notificaciones o mensajes hará falta el mismo texto, y dos copias de esto
// se separan a la primera corrección. `grep RelativeTimeFormat` no devolvía nada: no
// había ninguno todavía.

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/**
 * Devuelve «ahora mismo», «hace 12 min», «hace 2 h», «hace 3 d» o la fecha corta si ya
 * pasó de una semana. Ante una fecha ilegible devuelve cadena vacía en vez de «Invalid
 * Date», que es lo que pintaría el formateador nativo.
 *
 * @param ahora inyectable para poder probarlo sin depender del reloj de la máquina.
 */
export function hace(fechaIso: string | null | undefined, ahora: Date = new Date()): string {
  if (!fechaIso) return '';
  const t = new Date(fechaIso).getTime();
  if (Number.isNaN(t)) return '';

  const delta = ahora.getTime() - t;

  // Un reloj adelantado en el servidor produce deltas negativos. «hace -3 h» no se le
  // enseña a nadie: se trata como recién publicado.
  if (delta < MINUTO) return 'ahora mismo';
  if (delta < HORA) return `hace ${Math.floor(delta / MINUTO)} min`;
  if (delta < DIA) return `hace ${Math.floor(delta / HORA)} h`;
  if (delta < 7 * DIA) return `hace ${Math.floor(delta / DIA)} d`;

  return new Date(t).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

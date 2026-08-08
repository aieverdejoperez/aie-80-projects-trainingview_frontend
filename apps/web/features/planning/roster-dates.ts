// Formato de fechas de las pantallas de PERSONAS de una temporada: Mis Coaches
// (R014) y Mi Equipo (R015). Las dos cuentan lo mismo —desde cuándo, hasta cuándo,
// cuánto hace— y por eso comparten módulo en vez de tener cada una su copia.
//
// Vive en la raíz de `features/planning/` y no dentro de una de las dos sub-features
// porque ninguna de las dos manda sobre la otra. Es planning quien lo posee.
//
// Todas las funciones reciben `now` en vez de leer el reloj: si cada fila llamara a
// `Date.now()` por su cuenta, dos filas de la misma lista podrían caer a lados
// distintos de la medianoche y decir "hoy" y "ayer" del mismo instante. El contenedor
// lo calcula UNA vez y lo baja como prop (mismo patrón que la feature de atletas).

const MES_CORTO = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

/** `hace 30 min` · `hace 2 h` · `ayer` · `hace 3 d` · `hace 5 sem`. */
export function formatRelative(iso: string | undefined, now: Date): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const min = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (min < 60) return `hace ${min} min`;
  const horas = Math.round(min / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.round(horas / 24);
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} d`;
  return `hace ${Math.round(dias / 7)} sem`;
}

/** `sep 2025`. Para el inicio y el fin de una relación, que se piensan en meses. */
export function formatMonthYear(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${MES_CORTO[date.getMonth()]} ${date.getFullYear()}`;
}

/** `5 ago`. Día concreto, sin año cuando cae en el año en curso. */
export function formatDayMonth(iso: string | undefined, now: Date): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${MES_CORTO[date.getMonth()]}${year}`;
}

/**
 * `4 meses` · `1 año` · `1 año y 3 meses`. Cuánto dura la relación.
 *
 * Se redondea a la baja a propósito: "1 año y 3 meses" es una afirmación sobre el
 * pasado y quedarse corto es preferible a adelantarla.
 */
export function formatSpan(fromIso: string | undefined, toIso: string | undefined): string {
  if (!fromIso) return '';
  const from = new Date(fromIso);
  const to = toIso ? new Date(toIso) : new Date();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return '';
  let meses = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (to.getDate() < from.getDate()) meses -= 1;
  if (meses < 1) return 'menos de un mes';
  if (meses < 12) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
  const años = Math.floor(meses / 12);
  const resto = meses % 12;
  const parteAños = `${años} ${años === 1 ? 'año' : 'años'}`;
  return resto === 0 ? parteAños : `${parteAños} y ${resto} ${resto === 1 ? 'mes' : 'meses'}`;
}

/** Días enteros que faltan hasta `iso`. Negativo si ya pasó. */
export function daysUntil(iso: string | undefined, now: Date): number | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
}

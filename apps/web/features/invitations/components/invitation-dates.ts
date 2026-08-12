// Fechas de la bandeja de invitaciones: cuándo llegó y cuánto le queda.
//
// Es una COPIA REDUCIDA de `features/planning/roster-dates.ts` —sólo las dos funciones que
// esta feature usa— y no un import: una feature no puede importar de otra (guard B1) y
// `roster-dates` es de `planning`, que lo posee. Subirlo a `shared/` sería lo correcto el
// día que una tercera feature lo necesite; con dos, moverlo por adelantado es inventar un
// dueño para algo que todavía tiene uno.
//
// Las dos reciben `now` en vez de leer el reloj: si cada tarjeta llamara a `Date.now()` por
// su cuenta, dos tarjetas de la misma lista podrían caer a lados distintos de la medianoche
// y decir «hoy» y «ayer» del mismo instante. El container lo calcula UNA vez por render.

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
export function formatRelative(iso: string | null | undefined, now: Date): string {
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

/** `5 ago`. Día concreto, sin año cuando cae en el año en curso. */
export function formatDayMonth(iso: string | null | undefined, now: Date): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${MES_CORTO[date.getMonth()]}${year}`;
}

/** Días enteros que faltan hasta `iso`. Negativo si ya pasó. `null` = no caduca. */
export function daysUntil(iso: string | null | undefined, now: Date): number | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
}

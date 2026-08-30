// Cómo se lee un reto: unidades, avance y plazo.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTÁ AQUÍ Y NO DENTRO DE LA VISTA
//
// Estas seis piezas vivían dentro de `challenges-view.tsx`. Al hacer el detalle (S8,
// `19151:7807`) hacían falta las mismas seis, y copiarlas es cómo se acaba con la lista
// diciendo «200 km» y el detalle diciendo «200000 m» para el mismo reto — que es
// exactamente el fallo que `cantidad()` existe para evitar.
//
// Un hecho vive en un sitio. Si mañana el backend manda los metros en otra unidad, se
// cambia aquí y las dos pantallas cambian a la vez.

import type { IconName } from '@/components/ui/icon';
import type { ChallengeMetric } from '../api/contracts/challenges.contract';
import { miles } from './numeros';

/** Los CUATRO valores del contrato. `duration` existe y antes se quedaba sin icono. */
export const ICONO_METRICA: Record<ChallengeMetric, IconName> = {
  distance: 'flag',
  duration: 'clock',
  elevation: 'trophy',
  sessions: 'flame',
};

// 1240 → «1.240». Vive en `numeros.ts` porque `liga.ts` necesita el mismo, y porque
// `toLocaleString('es-ES')` —que es lo que había aquí— NO agrupa los de cuatro cifras:
// devolvia «1340» donde el nodo pide «1.340».
export { miles };

/**
 * «200000 m» → «200 km» · «900 min» → «15 h». Nadie lee su reto en metros ni en minutos
 * sueltos, y el backend los manda así.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LA ESCALA SE DECIDE CON LA `referencia`, NO CON EL PROPIO VALOR
 *
 * Sin eso, un reto recién creado escribía «0 m / 120 km»: el avance vale 0, no llega a los
 * mil metros y se quedaba en metros, mientras la meta subía a kilómetros. Dos unidades en
 * la misma línea para la misma magnitud, que es peor que cualquiera de las dos.
 *
 * Quien pinta un par pasa la meta como referencia y los dos lados salen en la misma escala.
 */
export function cantidad(valor: number, unit: string, referencia: number = valor): string {
  const escala = Math.abs(referencia);
  if (unit === 'm' && escala >= 1000) {
    const km = valor / 1000;
    return `${miles(Number(km.toFixed(km >= 100 ? 0 : 1)))} km`;
  }
  if (unit === 'min' && escala >= 60) {
    const h = valor / 60;
    return `${miles(Number(h.toFixed(h >= 10 ? 0 : 1)))} h`;
  }
  if (unit === 'sessions') return `${miles(valor)} ${valor === 1 ? 'sesión' : 'sesiones'}`;
  return `${miles(valor)} ${unit}`;
}

/** `null` cuando el reto no informa de avance. Pintar «0 %» ahí sería mentir. */
export function porcentaje(progress: number | null | undefined, goal: number): number | null {
  if (typeof progress !== 'number' || goal <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((progress / goal) * 100)));
}

/** Días naturales que quedan, o `null` si la fecha no se entiende. */
export function diasRestantes(iso: string, ahora: Date = new Date()): number | null {
  const fin = new Date(iso).getTime();
  if (Number.isNaN(fin)) return null;
  return Math.ceil((fin - ahora.getTime()) / 86_400_000);
}

export function plazoHasta(iso: string, ahora: Date = new Date()): string {
  const dias = diasRestantes(iso, ahora);
  if (dias === null) return '';
  if (dias <= 0) return 'Terminado';
  if (dias === 1) return 'Último día';
  return `Quedan ${dias} días`;
}

/** El color sale del AVANCE. Si no dijera nada, daría igual que fueran tres colores. */
export function colorBarra(pct: number): string {
  if (pct >= 70) return 'var(--color-primary)';
  if (pct >= 40) return 'var(--color-success)';
  return 'var(--color-warn-strong)';
}

/**
 * Lo que falta y a qué ritmo hay que ir para llegar.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ES EL DATO QUE MÁS FALTA, Y SALE DE LOS QUE YA HAY
 *
 * El S8 escribe «te faltan 144 km» y «Necesitas 12 km/día». No hacen falta campos nuevos:
 * lo que falta es `goal - progress`, y el ritmo es eso entre los días que quedan. Es la
 * única cifra de esa pantalla que responde a «¿llego?», que es la pregunta por la que
 * alguien abre un reto.
 *
 * Devuelve `null` en los tres casos en los que la cifra no significaría nada: sin avance
 * informado, con el reto ya conseguido, y con el plazo terminado — un «necesitas 12
 * km/día» sobre un reto que acabó ayer es peor que no decir nada.
 */
export function ritmoNecesario(
  progress: number | null | undefined,
  goal: number,
  endAtUtc: string,
  ahora: Date = new Date(),
): { falta: number; porDia: number; dias: number } | null {
  if (typeof progress !== 'number' || goal <= 0) return null;
  const falta = goal - progress;
  if (falta <= 0) return null;

  const dias = diasRestantes(endAtUtc, ahora);
  if (dias === null || dias <= 0) return null;

  return { falta, porDia: falta / dias, dias };
}

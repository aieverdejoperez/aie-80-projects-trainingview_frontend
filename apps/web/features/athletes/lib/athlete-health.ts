// Reglas de lectura del roster: qué significa cada color y cada barra.
//
// Existe este módulo porque en el diseño el semáforo NO era consistente: 92 % salía
// verde, 88 % ámbar, 84 % ámbar y 79 % rojo, pero también 90 % verde y 91 % verde —
// o sea que el corte entre ámbar y rojo caía en algún punto entre 79 y 84 según la
// tarjeta. Un color que cambia de criterio por tarjeta no es información, es ruido.
// Aquí los umbrales se declaran UNA vez y los usan las tres pantallas.

import type { AthleteStatus } from '../api/contracts/athletes.contract';

/** Cumplimiento: ≥90 bien · 75-89 vigilar · <75 mal. */
export const COMPLIANCE_GOOD = 90;
export const COMPLIANCE_WARN = 75;

export type HealthLevel = 'good' | 'warn' | 'bad';

export function complianceLevel(pct: number): HealthLevel {
  if (pct >= COMPLIANCE_GOOD) return 'good';
  if (pct >= COMPLIANCE_WARN) return 'warn';
  return 'bad';
}

/**
 * Desviación de la carga real respecto a la planificada. Es lo que convierte un "420"
 * suelto —que no significa nada— en "un 7 % por debajo de lo previsto".
 *
 * Los cortes no son simétricos a propósito: pasarse de carga es más peligroso que
 * quedarse corto, así que +20 % ya es rojo mientras que quedarse corto solo avisa.
 */
export function loadDeviationLevel(actual: number, planned: number): HealthLevel {
  if (planned <= 0) return 'warn';
  const ratio = actual / planned;
  if (ratio >= 1.2) return 'bad';
  if (ratio >= 1.08 || ratio <= 0.7) return 'warn';
  return 'good';
}

/** `+38 %` / `−7 %`. Devuelve `null` cuando la desviación es despreciable (<3 %). */
export function formatLoadDeviation(actual: number, planned: number): string | null {
  if (planned <= 0) return null;
  const pct = Math.round(((actual - planned) / planned) * 100);
  if (Math.abs(pct) < 3) return null;
  return `${pct > 0 ? '+' : '−'}${Math.abs(pct)} %`;
}

export function compliancePct(completed: number, planned: number): number {
  if (planned <= 0) return 0;
  return Math.round((completed / planned) * 100);
}

/** Token de color por nivel. Nunca un hex suelto en la vista. */
export const HEALTH_COLOR: Record<HealthLevel, string> = {
  good: 'var(--color-success)',
  warn: 'var(--color-warn)',
  bad: 'var(--color-danger)',
};

export interface StatusPresentation {
  label: string;
  /** Nivel con el que se tiñe el punto del estado. */
  level: HealthLevel | 'neutral';
}

/**
 * `resting` y `paused` NO son estados malos: uno es descanso planificado y el otro una
 * pausa acordada. En el diseño salían con el mismo tratamiento visual que "riesgo", lo
 * que hace que el entrenador persiga a gente que está exactamente donde debe estar.
 */
export const STATUS_PRESENTATION: Record<AthleteStatus, StatusPresentation> = {
  active: { label: 'Activo', level: 'good' },
  risk: { label: 'En riesgo', level: 'bad' },
  resting: { label: 'Descanso', level: 'neutral' },
  paused: { label: 'En pausa', level: 'warn' },
};

/** Céntimos → `180 €` / `2.340 €`. Sin decimales cuando son cero, que es lo normal. */
export function formatEur(cents: number): string {
  const euros = cents / 100;
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: euros % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(euros);
}

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/**
 * `Hoy 09:00` / `Mañana 08:00` / `Mié 17:00`. Recibe el "ahora" como argumento en vez
 * de llamar a `new Date()` dentro: así la vista es determinista y el test no depende
 * del reloj de quien lo ejecute.
 */
export function formatNextSession(iso: string | null, now: Date): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const hora = date.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dias = Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
      86400000,
  );
  if (dias === 0) return `Hoy ${hora}`;
  if (dias === 1) return `Mañana ${hora}`;
  return `${DIAS[date.getDay()]} ${hora}`;
}

/** `hace 2 h` / `hace 30 min` / `ayer`. Misma razón para recibir `now`. */
export function formatRelative(iso: string, now: Date): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const min = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60000));
  if (min < 60) return `hace ${min} min`;
  const horas = Math.round(min / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.round(horas / 24);
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} d`;
  return `hace ${Math.round(dias / 7)} sem`;
}

export const LEVEL_LABEL = {
  beginner: 'Nivel iniciación',
  intermediate: 'Nivel intermedio',
  advanced: 'Nivel avanzado',
} as const;

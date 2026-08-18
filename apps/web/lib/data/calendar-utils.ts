// R011 Calendar — helpers para fechas, formato y meta de tipos de actividad.
//
// COLOR: `ActivityType` es vocabulario del EDITOR (running, trail, brick, physio,
// mobility…), no el catálogo deportivo. No hay forma de resolver una de estas
// etiquetas a una fila de `sports_catalog.sports`, así que las que nombran un deporte
// se pintan NEUTRAS: el color de un deporte lo sirve el backend en `colorHex` (ADR
// 2026-07-006) y una entidad que no resuelve va al neutro, nunca al color de otro
// deporte. Hasta ahora esta tabla llevaba los ocho tokens `--color-sport-*` de
// theme.css — una segunda paleta que CONTRADECÍA a la primera (running verde aquí,
// naranja en la base de datos), y que se ha retirado.
//
// Las entradas que NO son un deporte (nutrición, fisio, psicología, movilidad,
// descanso) conservan color propio porque el suyo nunca fue el de un deporte: es un
// acento semántico y sale de los tokens semánticos del tema.
//
// Quien necesite el color REAL de un deporte tiene el catálogo a mano: el calendario
// vivo (`features/planning/programming`) resuelve `sportDisciplineId → deporte → colorHex`
// y el modal de alta usa `sportColor()` sobre el deporte elegido.

import type { SportCode } from '@/features/onboarding/api/contracts';
import { NEUTRAL_SPORT_COLOR } from '@/shared/sports-catalog';
import {
  Activity,
  Apple,
  BedDouble,
  Bike,
  Brain,
  Dumbbell,
  Footprints,
  HeartPulse,
  type LucideIcon,
  Triangle,
  Waves,
  Wind,
} from 'lucide-react';
import type { ActivityType, IntensityZone, SessionStatus } from './calendar-types';

export interface ActivityMeta {
  type: ActivityType;
  label: string;
  short: string;
  icon: LucideIcon;
  /** Si presente, render-time se usa SportIcon (ilustración multicolor con paleta propia)
   *  en lugar del lucide `icon`. El lucide queda como fallback de tamaños extremos. */
  customSportIcon?: SportCode;
  color: string;
  surface: string;
  bullet: string;
}

const META: Record<ActivityType, ActivityMeta> = {
  running: {
    type: 'running',
    label: 'Carrera',
    short: 'Run',
    icon: Footprints,
    customSportIcon: 'running',
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  trail: {
    type: 'trail',
    label: 'Trail running',
    short: 'Trail',
    icon: Footprints,
    customSportIcon: 'trail',
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  cycling: {
    type: 'cycling',
    label: 'Ciclismo',
    short: 'Bike',
    icon: Bike,
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  'cycling-road': {
    type: 'cycling-road',
    label: 'Ciclismo ruta',
    short: 'Road',
    icon: Bike,
    customSportIcon: 'cycling',
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  swimming: {
    type: 'swimming',
    label: 'Natación',
    short: 'Swim',
    icon: Waves,
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  strength: {
    type: 'strength',
    label: 'Fuerza',
    short: 'Gym',
    icon: Dumbbell,
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  brick: {
    type: 'brick',
    label: 'Brick',
    short: 'Brick',
    icon: Triangle,
    color: NEUTRAL_SPORT_COLOR,
    surface: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
    bullet: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 22%, transparent)`,
  },
  physio: {
    type: 'physio',
    label: 'Fisioterapia',
    short: 'Fisio',
    icon: HeartPulse,
    // Fisioterapia no es un deporte: su acento es semántico. Antes tiraba de
    // `--color-sport-yoga`, un rosa de la paleta retirada que además nombraba un
    // deporte (yoga) que el catálogo no tiene.
    color: 'var(--color-bussines)',
    surface: 'color-mix(in oklch, var(--color-bussines) 12%, transparent)',
    bullet: 'color-mix(in oklch, var(--color-bussines) 22%, transparent)',
  },
  nutrition: {
    type: 'nutrition',
    label: 'Nutrición',
    short: 'Nutri',
    icon: Apple,
    color: 'var(--color-success)',
    surface: 'color-mix(in oklch, var(--color-success) 12%, transparent)',
    bullet: 'color-mix(in oklch, var(--color-success) 22%, transparent)',
  },
  psychology: {
    type: 'psychology',
    label: 'Psicología',
    short: 'Mental',
    icon: Brain,
    color: 'var(--color-info)',
    surface: 'color-mix(in oklch, var(--color-info) 12%, transparent)',
    bullet: 'color-mix(in oklch, var(--color-info) 22%, transparent)',
  },
  recovery: {
    type: 'recovery',
    label: 'Recuperación',
    short: 'Recovery',
    icon: BedDouble,
    color: 'var(--color-text-muted)',
    surface: 'color-mix(in oklch, var(--color-text-muted) 14%, transparent)',
    bullet: 'color-mix(in oklch, var(--color-text-muted) 22%, transparent)',
  },
  mobility: {
    type: 'mobility',
    label: 'Movilidad',
    short: 'Mob',
    icon: Wind,
    // Movilidad tampoco es un deporte: acento semántico. Antes usaba
    // `--color-sport-trail`, el violeta de la paleta retirada.
    color: 'var(--color-warn)',
    surface: 'color-mix(in oklch, var(--color-warn) 12%, transparent)',
    bullet: 'color-mix(in oklch, var(--color-warn) 22%, transparent)',
  },
  rest: {
    type: 'rest',
    label: 'Descanso',
    short: 'Rest',
    icon: Activity,
    color: 'var(--color-text-faint)',
    surface: 'color-mix(in oklch, var(--color-text-faint) 14%, transparent)',
    bullet: 'color-mix(in oklch, var(--color-text-faint) 22%, transparent)',
  },
};

export function getActivityMeta(type: ActivityType): ActivityMeta {
  return META[type];
}

export const ALL_ACTIVITY_TYPES: ActivityType[] = [
  'running',
  'trail',
  'cycling',
  'cycling-road',
  'swimming',
  'strength',
  'brick',
  'physio',
  'nutrition',
  'psychology',
  'recovery',
  'mobility',
  'rest',
];

const ZONE_COLOR: Record<IntensityZone, string> = {
  Z1: 'var(--color-text-muted)',
  Z2: 'var(--color-info)',
  Z3: 'var(--color-success)',
  Z4: 'var(--color-warn)',
  Z5: 'var(--color-danger)',
};

export function zoneColor(z: IntensityZone): string {
  return ZONE_COLOR[z] ?? 'var(--color-text-muted)';
}

const STATUS_LABEL: Record<SessionStatus, string> = {
  planned: 'Planificada',
  finished: 'Completada',
  missed: 'Perdida',
  live: 'En vivo',
};

export function statusLabel(s: SessionStatus): string {
  return STATUS_LABEL[s];
}

// === DATE HELPERS ===

const SHORT_WEEKDAYS_ES = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'] as const;
const LONG_WEEKDAYS_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;
const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;
const MONTHS_ES_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

export function shortWeekday(date: Date): string {
  return SHORT_WEEKDAYS_ES[date.getDay()] ?? '';
}

export function longWeekday(date: Date): string {
  return LONG_WEEKDAYS_ES[date.getDay()] ?? '';
}

export function monthName(date: Date, short = false): string {
  return (short ? MONTHS_ES_SHORT[date.getMonth()] : MONTHS_ES[date.getMonth()]) ?? '';
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  if (y === undefined || m === undefined || d === undefined) {
    return new Date(Number.NaN);
  }
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d);
  const day = r.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  r.setDate(r.getDate() + diff);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function endOfWeek(d: Date): Date {
  return addDays(startOfWeek(d), 6);
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

export function isoWeekNumber(d: Date): number {
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}

export function formatRange(start: Date, end: Date): string {
  const sameMonth = start.getMonth() === end.getMonth();
  const sameYear = start.getFullYear() === end.getFullYear();
  const sm = monthName(start, true);
  const em = monthName(end, true);
  if (sameMonth && sameYear) {
    return `${start.getDate()} – ${end.getDate()} ${sm} ${start.getFullYear()}`;
  }
  if (sameYear) {
    return `${start.getDate()} ${sm} – ${end.getDate()} ${em} ${start.getFullYear()}`;
  }
  return `${start.getDate()} ${sm} ${start.getFullYear()} – ${end.getDate()} ${em} ${end.getFullYear()}`;
}

export function formatDuration(min: number): string {
  if (!min || min < 0) return '0:00';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function formatDistance(km: number): string {
  if (km >= 100) return `${km.toFixed(0)} km`;
  if (km >= 10) return `${km.toFixed(1)} km`;
  if (km >= 1) return `${km.toFixed(2)} km`;
  return `${(km * 1000).toFixed(0)} m`;
}

export function formatTotalsHours(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function dayKey(d: Date): 'L' | 'M' | 'X' | 'J' | 'V' | 'S' | 'D' {
  const i = d.getDay();
  return (['D', 'L', 'M', 'X', 'J', 'V', 'S'] as const)[i] ?? 'L';
}

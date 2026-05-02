// R011 Calendar — catálogo completo de actividades planificables.
// Organizado en 5 categorías. Cada actividad mapea a un ActivityType del store
// (calendar-types) para la creación de sesiones; el catálogo se mantiene rico
// para descubrimiento y filtrado en la página /planning/actividades.

import {
  Activity,
  Apple,
  Bike,
  Brain,
  Dumbbell,
  Footprints,
  HeartPulse,
  type LucideIcon,
  Mountain,
  Snowflake,
  Sparkles,
  Stethoscope,
  Triangle,
  Trophy,
  Waves,
  Wind,
} from 'lucide-react';
import { TrailShoe } from '@/components/icons/trail-shoe';
import type { ActivityType } from './calendar-types';

export type CatalogCategoryId =
  | 'sports'
  | 'health-fitness'
  | 'professional'
  | 'recovery'
  | 'nutrition';

export interface CatalogCategory {
  id: CatalogCategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  surface: string;
}

export const CATALOG_CATEGORIES: ReadonlyArray<CatalogCategory> = [
  {
    id: 'sports',
    label: 'Actividades deportivas',
    description: 'Disciplinas físicas — entrenamiento de capacidades aeróbicas, fuerza, técnica, equipo y combate.',
    icon: Trophy,
    accent: 'oklch(0.62 0.21 25)',
    surface: 'color-mix(in oklch, oklch(0.62 0.21 25) 10%, transparent)',
  },
  {
    id: 'health-fitness',
    label: 'Salud y fitness',
    description: 'Sesiones de gimnasio, clases dirigidas, condicionamiento y movilidad.',
    icon: Dumbbell,
    accent: 'oklch(0.58 0.22 295)',
    surface: 'color-mix(in oklch, oklch(0.58 0.22 295) 10%, transparent)',
  },
  {
    id: 'professional',
    label: 'Sesiones profesionales',
    description: 'Trabajo guiado con coach, tests y análisis de rendimiento.',
    icon: Stethoscope,
    accent: 'oklch(0.55 0.13 220)',
    surface: 'color-mix(in oklch, oklch(0.55 0.13 220) 10%, transparent)',
  },
  {
    id: 'recovery',
    label: 'Recuperación y bienestar',
    description: 'Recuperación física, atención clínica y trabajo mental.',
    icon: HeartPulse,
    accent: 'oklch(0.66 0.13 200)',
    surface: 'color-mix(in oklch, oklch(0.66 0.13 200) 10%, transparent)',
  },
  {
    id: 'nutrition',
    label: 'Alimentación y nutrición',
    description: 'Pautas, estrategias de carrera, suplementación e hidratación.',
    icon: Apple,
    accent: 'oklch(0.62 0.15 145)',
    surface: 'color-mix(in oklch, oklch(0.62 0.15 145) 10%, transparent)',
  },
];

export interface CatalogActivity {
  id: string;
  category: CatalogCategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Color del icono (chip) — heredado normalmente de la categoría, pero puede ser específico. */
  accent?: string;
  /** Tipo del store al que mapea cuando creas una sesión desde aquí. */
  mapsTo: ActivityType;
  /** Tag corto para facetar (eje resistencia, equipo, raqueta…). */
  facet?: string;
}

const COLOR_RUNNING = 'oklch(0.62 0.21 25)';
const COLOR_CYCLING = 'oklch(0.72 0.17 55)';
const COLOR_SWIMMING = 'oklch(0.62 0.16 240)';
const COLOR_STRENGTH = 'oklch(0.58 0.22 295)';
const COLOR_TRIATHLON = 'oklch(0.66 0.13 200)';
const COLOR_TRAIL = 'oklch(0.55 0.10 90)';
const COLOR_WATER = 'oklch(0.55 0.12 195)';
const COLOR_HIKE = 'oklch(0.62 0.15 145)';
const COLOR_SNOW = 'oklch(0.78 0.07 230)';

export const CATALOG_ACTIVITIES: ReadonlyArray<CatalogActivity> = [
  // ─── ACTIVIDADES DEPORTIVAS ────────────────────────────────────────────────
  // Resistencia individual
  { id: 'sp-running', category: 'sports', label: 'Carrera', description: 'Asfalto y pista', icon: Footprints, accent: COLOR_RUNNING, mapsTo: 'running', facet: 'Resistencia' },
  { id: 'sp-trail', category: 'sports', label: 'Trail running', description: 'Carrera por montaña', icon: TrailShoe, accent: COLOR_TRAIL, mapsTo: 'trail', facet: 'Resistencia' },
  { id: 'sp-cycling', category: 'sports', label: 'Ciclismo ruta', description: 'Bici de carretera', icon: Bike, accent: COLOR_CYCLING, mapsTo: 'cycling-road', facet: 'Resistencia' },
  { id: 'sp-mtb', category: 'sports', label: 'MTB', description: 'Mountain bike', icon: Bike, accent: COLOR_TRAIL, mapsTo: 'cycling', facet: 'Resistencia' },
  { id: 'sp-gravel', category: 'sports', label: 'Gravel', description: 'Bici mixta carretera/tierra', icon: Bike, accent: COLOR_CYCLING, mapsTo: 'cycling', facet: 'Resistencia' },
  { id: 'sp-swim-pool', category: 'sports', label: 'Natación piscina', description: 'Sesiones en piscina', icon: Waves, accent: COLOR_SWIMMING, mapsTo: 'swimming', facet: 'Resistencia' },
  { id: 'sp-swim-open', category: 'sports', label: 'Aguas abiertas', description: 'Natación en mar o lago', icon: Waves, accent: COLOR_WATER, mapsTo: 'swimming', facet: 'Resistencia' },
  { id: 'sp-triathlon', category: 'sports', label: 'Triatlón', description: 'Brick / simulacro / carrera', icon: Triangle, accent: COLOR_TRIATHLON, mapsTo: 'brick', facet: 'Resistencia' },
  { id: 'sp-duathlon', category: 'sports', label: 'Duatlón', description: 'Run-bike-run', icon: Triangle, accent: COLOR_TRIATHLON, mapsTo: 'brick', facet: 'Resistencia' },
  { id: 'sp-rowing', category: 'sports', label: 'Remo', description: 'Aguas abiertas o ergómetro', icon: Activity, accent: COLOR_WATER, mapsTo: 'swimming', facet: 'Resistencia' },
  { id: 'sp-kayak', category: 'sports', label: 'Kayak / Piragüismo', description: 'Aguas tranquilas o bravas', icon: Activity, accent: COLOR_WATER, mapsTo: 'swimming', facet: 'Resistencia' },
  { id: 'sp-hike', category: 'sports', label: 'Senderismo', description: 'Caminata por terreno natural', icon: Mountain, accent: COLOR_HIKE, mapsTo: 'mobility', facet: 'Resistencia' },
  { id: 'sp-ski-fondo', category: 'sports', label: 'Esquí de fondo', description: 'Cross-country / clásico', icon: Snowflake, accent: COLOR_SNOW, mapsTo: 'running', facet: 'Resistencia' },
  { id: 'sp-ski-mont', category: 'sports', label: 'Esquí de montaña', description: 'Skimo', icon: Snowflake, accent: COLOR_SNOW, mapsTo: 'running', facet: 'Resistencia' },
  { id: 'sp-skating', category: 'sports', label: 'Patinaje', description: 'En línea o sobre hielo', icon: Activity, accent: COLOR_CYCLING, mapsTo: 'running', facet: 'Resistencia' },
  // Equipo
  { id: 'sp-football', category: 'sports', label: 'Fútbol', description: 'Equipo · campo grande', icon: Trophy, accent: 'oklch(0.55 0.18 145)', mapsTo: 'running', facet: 'Equipo' },
  { id: 'sp-basket', category: 'sports', label: 'Baloncesto', description: 'Equipo · pista', icon: Trophy, accent: 'oklch(0.65 0.20 50)', mapsTo: 'running', facet: 'Equipo' },
  { id: 'sp-volley', category: 'sports', label: 'Voleibol', description: 'Indoor o playa', icon: Trophy, accent: 'oklch(0.72 0.15 80)', mapsTo: 'running', facet: 'Equipo' },
  { id: 'sp-handball', category: 'sports', label: 'Balonmano', description: 'Equipo · pista cubierta', icon: Trophy, accent: 'oklch(0.60 0.20 30)', mapsTo: 'running', facet: 'Equipo' },
  { id: 'sp-rugby', category: 'sports', label: 'Rugby', description: 'XV o rugby 7', icon: Trophy, accent: 'oklch(0.45 0.10 30)', mapsTo: 'running', facet: 'Equipo' },
  { id: 'sp-hockey', category: 'sports', label: 'Hockey', description: 'Hierba o hielo', icon: Trophy, accent: 'oklch(0.50 0.10 230)', mapsTo: 'running', facet: 'Equipo' },
  // Raqueta / red
  { id: 'sp-tennis', category: 'sports', label: 'Tenis', description: 'Pista individual o dobles', icon: Activity, accent: 'oklch(0.78 0.18 110)', mapsTo: 'running', facet: 'Raqueta' },
  { id: 'sp-padel', category: 'sports', label: 'Pádel', description: 'Pista cubierta', icon: Activity, accent: 'oklch(0.70 0.16 165)', mapsTo: 'running', facet: 'Raqueta' },
  { id: 'sp-badminton', category: 'sports', label: 'Bádminton', description: 'Pista cubierta', icon: Activity, accent: 'oklch(0.65 0.17 35)', mapsTo: 'running', facet: 'Raqueta' },
  { id: 'sp-pingpong', category: 'sports', label: 'Tenis de mesa', description: 'Mesa', icon: Activity, accent: 'oklch(0.55 0.18 290)', mapsTo: 'running', facet: 'Raqueta' },
  { id: 'sp-squash', category: 'sports', label: 'Squash', description: 'Pista cubierta', icon: Activity, accent: 'oklch(0.50 0.20 25)', mapsTo: 'running', facet: 'Raqueta' },
  // Combate
  { id: 'sp-boxing', category: 'sports', label: 'Boxeo', description: 'Sparring o saco', icon: Activity, accent: 'oklch(0.45 0.18 25)', mapsTo: 'strength', facet: 'Combate' },
  { id: 'sp-kickbox', category: 'sports', label: 'Kickboxing', description: 'Combate de pie', icon: Activity, accent: 'oklch(0.50 0.20 30)', mapsTo: 'strength', facet: 'Combate' },
  { id: 'sp-judo', category: 'sports', label: 'Judo', description: 'Suelo + pie', icon: Activity, accent: 'oklch(0.45 0.10 250)', mapsTo: 'strength', facet: 'Combate' },
  { id: 'sp-mma', category: 'sports', label: 'MMA / Grappling', description: 'Combate mixto', icon: Activity, accent: 'oklch(0.40 0.15 30)', mapsTo: 'strength', facet: 'Combate' },
  // Otros
  { id: 'sp-golf', category: 'sports', label: 'Golf', description: 'Recorrido', icon: Activity, accent: 'oklch(0.70 0.14 130)', mapsTo: 'mobility', facet: 'Otros' },
  { id: 'sp-surf', category: 'sports', label: 'Surf', description: 'Olas', icon: Waves, accent: COLOR_WATER, mapsTo: 'swimming', facet: 'Acuático' },
  { id: 'sp-climbing', category: 'sports', label: 'Escalada', description: 'Indoor o roca', icon: Mountain, accent: 'oklch(0.55 0.15 45)', mapsTo: 'strength', facet: 'Otros' },

  // ─── SALUD Y FITNESS ───────────────────────────────────────────────────────
  { id: 'hf-strength', category: 'health-fitness', label: 'Fuerza / Gym', description: 'Sesión de musculación clásica', icon: Dumbbell, accent: COLOR_STRENGTH, mapsTo: 'strength' },
  { id: 'hf-crossfit', category: 'health-fitness', label: 'CrossFit', description: 'WOD funcional de alta intensidad', icon: Dumbbell, accent: 'oklch(0.55 0.20 30)', mapsTo: 'strength' },
  { id: 'hf-hiit', category: 'health-fitness', label: 'HIIT', description: 'Intervalos de alta intensidad', icon: Activity, accent: 'oklch(0.62 0.21 25)', mapsTo: 'strength' },
  { id: 'hf-functional', category: 'health-fitness', label: 'Entrenamiento funcional', description: 'Patrones de movimiento', icon: Activity, accent: COLOR_STRENGTH, mapsTo: 'strength' },
  { id: 'hf-pilates', category: 'health-fitness', label: 'Pilates', description: 'Suelo o reformer', icon: Wind, accent: 'oklch(0.65 0.10 320)', mapsTo: 'mobility' },
  { id: 'hf-yoga', category: 'health-fitness', label: 'Yoga', description: 'Hatha, vinyasa, restaurativo', icon: Wind, accent: 'oklch(0.65 0.13 30)', mapsTo: 'mobility' },
  { id: 'hf-spinning', category: 'health-fitness', label: 'Spinning / Indoor cycling', description: 'Bici estática dirigida', icon: Bike, accent: COLOR_CYCLING, mapsTo: 'cycling' },
  { id: 'hf-stretch', category: 'health-fitness', label: 'Movilidad y estiramientos', description: 'Sesión activa de movilidad', icon: Wind, accent: COLOR_HIKE, mapsTo: 'mobility' },
  { id: 'hf-core', category: 'health-fitness', label: 'Core / estabilidad', description: 'Trabajo específico de zona media', icon: Activity, accent: COLOR_STRENGTH, mapsTo: 'strength' },
  { id: 'hf-aqua', category: 'health-fitness', label: 'Aquagym', description: 'Acondicionamiento en piscina', icon: Waves, accent: COLOR_SWIMMING, mapsTo: 'swimming' },

  // ─── SESIONES PROFESIONALES ────────────────────────────────────────────────
  { id: 'pr-coach', category: 'professional', label: 'Sesión con coach', description: 'Trabajo dirigido 1:1', icon: Sparkles, accent: 'oklch(0.55 0.13 220)', mapsTo: 'rest' },
  { id: 'pr-tech', category: 'professional', label: 'Análisis técnico', description: 'Revisión de gesto deportivo', icon: Sparkles, accent: 'oklch(0.55 0.13 220)', mapsTo: 'rest' },
  { id: 'pr-vid', category: 'professional', label: 'Video-análisis', description: 'Revisión de carrera/sesión', icon: Sparkles, accent: 'oklch(0.55 0.13 220)', mapsTo: 'rest' },
  { id: 'pr-test-fis', category: 'professional', label: 'Test fisiológico', description: 'Umbrales, VO2max, lactato', icon: Stethoscope, accent: 'oklch(0.50 0.15 290)', mapsTo: 'rest' },
  { id: 'pr-test-rend', category: 'professional', label: 'Test de rendimiento', description: 'FTP, CSS, contrarreloj', icon: Stethoscope, accent: 'oklch(0.50 0.15 290)', mapsTo: 'rest' },
  { id: 'pr-fit', category: 'professional', label: 'Estudio biomecánico', description: 'Bike fit, técnica de carrera', icon: Stethoscope, accent: 'oklch(0.50 0.15 290)', mapsTo: 'rest' },
  { id: 'pr-period', category: 'professional', label: 'Periodización / planificación', description: 'Sesión con entrenador', icon: Sparkles, accent: 'oklch(0.55 0.13 220)', mapsTo: 'rest' },

  // ─── RECUPERACIÓN Y BIENESTAR ──────────────────────────────────────────────
  { id: 'rc-physio', category: 'recovery', label: 'Fisioterapia', description: 'Sesión clínica', icon: HeartPulse, accent: 'oklch(0.62 0.21 25)', mapsTo: 'physio' },
  { id: 'rc-massage', category: 'recovery', label: 'Masaje deportivo', description: 'Pre o post entreno', icon: HeartPulse, accent: 'oklch(0.62 0.18 30)', mapsTo: 'physio' },
  { id: 'rc-osteo', category: 'recovery', label: 'Osteopatía / quiropraxia', description: 'Manipulación articular', icon: HeartPulse, accent: 'oklch(0.55 0.15 30)', mapsTo: 'physio' },
  { id: 'rc-recovery', category: 'recovery', label: 'Recovery activa', description: 'Sauna, sauna IR, baño frío', icon: Activity, accent: COLOR_TRIATHLON, mapsTo: 'recovery' },
  { id: 'rc-cryo', category: 'recovery', label: 'Crioterapia', description: 'Cámara o baño frío', icon: Snowflake, accent: COLOR_SNOW, mapsTo: 'recovery' },
  { id: 'rc-press', category: 'recovery', label: 'Presoterapia', description: 'Botas de compresión', icon: Activity, accent: COLOR_TRIATHLON, mapsTo: 'recovery' },
  { id: 'rc-foam', category: 'recovery', label: 'Foam roller / SMR', description: 'Liberación miofascial', icon: Activity, accent: COLOR_HIKE, mapsTo: 'recovery' },
  { id: 'rc-podo', category: 'recovery', label: 'Podología deportiva', description: 'Estudio de pisada', icon: Stethoscope, accent: 'oklch(0.55 0.13 220)', mapsTo: 'physio' },
  { id: 'rc-blood', category: 'recovery', label: 'Análisis sanguíneo', description: 'Marcadores de carga y salud', icon: Stethoscope, accent: 'oklch(0.62 0.21 25)', mapsTo: 'rest' },
  { id: 'rc-psy', category: 'recovery', label: 'Psicología deportiva', description: 'Sesión individual', icon: Brain, accent: 'oklch(0.55 0.18 270)', mapsTo: 'psychology' },
  { id: 'rc-vis', category: 'recovery', label: 'Visualización', description: 'Trabajo mental pre-carrera', icon: Brain, accent: 'oklch(0.55 0.18 270)', mapsTo: 'psychology' },
  { id: 'rc-medit', category: 'recovery', label: 'Meditación / mindfulness', description: 'Práctica diaria guiada', icon: Brain, accent: 'oklch(0.60 0.13 270)', mapsTo: 'psychology' },
  { id: 'rc-sleep', category: 'recovery', label: 'Higiene del sueño', description: 'Pauta y seguimiento', icon: Activity, accent: 'oklch(0.45 0.10 280)', mapsTo: 'rest' },

  // ─── ALIMENTACIÓN Y NUTRICIÓN ──────────────────────────────────────────────
  { id: 'nu-session', category: 'nutrition', label: 'Suplementación', description: 'Pre / intra / post entreno', icon: Apple, accent: 'oklch(0.62 0.15 145)', mapsTo: 'nutrition' },
  { id: 'nu-plan', category: 'nutrition', label: 'Alimentación', description: 'Pauta semanal personalizada', icon: Apple, accent: 'oklch(0.62 0.15 145)', mapsTo: 'nutrition' },
  { id: 'nu-race', category: 'nutrition', label: 'Estrategia de carrera', description: 'Avituallamiento y ritmo de ingesta', icon: Apple, accent: 'oklch(0.55 0.15 145)', mapsTo: 'nutrition' },
  { id: 'nu-hydro', category: 'nutrition', label: 'Hidratación', description: 'Plan de electrolitos y sales', icon: Activity, accent: COLOR_SWIMMING, mapsTo: 'nutrition' },
  { id: 'nu-supp', category: 'nutrition', label: 'Suplementación', description: 'Pauta de ayudas ergogénicas', icon: Sparkles, accent: 'oklch(0.72 0.17 55)', mapsTo: 'nutrition' },
  { id: 'nu-body', category: 'nutrition', label: 'Composición corporal', description: 'Bioimpedancia, antropometría', icon: Stethoscope, accent: 'oklch(0.55 0.13 220)', mapsTo: 'nutrition' },
  { id: 'nu-fueling', category: 'nutrition', label: 'Pre / durante / post', description: 'Estrategia nutricional periódica', icon: Apple, accent: 'oklch(0.62 0.15 145)', mapsTo: 'nutrition' },
];

export function getCategoryActivities(
  category: CatalogCategoryId,
): CatalogActivity[] {
  return CATALOG_ACTIVITIES.filter((a) => a.category === category);
}

export function getCategoryDef(id: CatalogCategoryId): CatalogCategory {
  return CATALOG_CATEGORIES.find((c) => c.id === id)!;
}

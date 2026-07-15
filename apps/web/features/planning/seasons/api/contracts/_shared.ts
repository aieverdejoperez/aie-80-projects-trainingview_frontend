// Esquemas compartidos del feature planning — Periodización (Macro/Meso/Micro).
//
// Enums + modelo jerárquico (Planning → Macrocycle → Mesocycle → Microcycle →
// Day → Session). Migrados de `lib/api/contracts/r013.contract.ts` en TV-527.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
// FRONTEND-FIRST (TV-699): AppApi NO expone hoy season/plan (solo activities/*).
// Los mocks/fixtures (season-list.json, plan-detail.json) SON la spec; los schemas
// hacen strict-match a ellos. Casing snake_case (histórico R013), consistente en
// todo el árbol — un solo casing por contrato. `.strict()` se aplica aquí y se
// propaga a season-list (`.pick`) / season-create / plan-detail (`.omit`), que
// reusan estos schemas sin duplicar.

import { z } from 'zod';

// ─── ENUMS canónicos del feature planning ──────────────────────────────
// Nota: este `SportSchema` es local al feature planning y NO coincide con el
// de SIKU. Cada feature define sus enums según su dominio.

// 8 deportes canónicos R013 (alineado con --color-sport-*)
export const SportSchema = z.enum([
  'triathlon',
  'running',
  'cycling',
  'swimming',
  'strength',
  'trail',
  'yoga',
  'climbing',
]);
export type Sport = z.infer<typeof SportSchema>;

// Tipos de mesociclo canónicos en periodización deportiva (Bompa / Issurin)
export const MesoTypeSchema = z.enum([
  'preparation_general',
  'preparation_specific',
  'pre_competition',
  'competition',
  'transition',
  'recovery',
]);
export type MesoType = z.infer<typeof MesoTypeSchema>;

// Carga / orientación de microciclo
export const MicroFocusSchema = z.enum([
  'volume',
  'intensity',
  'recovery',
  'capacity',
  'base',
  'taper',
]);
export type MicroFocus = z.infer<typeof MicroFocusSchema>;

export const PlanningModeSchema = z.enum(['competitions', 'training_only']);
export type PlanningMode = z.infer<typeof PlanningModeSchema>;

// Estado de la temporada en el board de coach (diseño Figma 16059-8602).
export const PlanningStatusSchema = z.enum(['activa', 'borrador', 'completada', 'archivada']);
export type PlanningStatus = z.infer<typeof PlanningStatusSchema>;

// Modelo de periodización aplicado a la temporada (diseño Figma 16059-8602).
export const PeriodizationModelSchema = z.enum(['3:1', '4:1', 'atr', 'lineal', 'ondulante']);
export type PeriodizationModel = z.infer<typeof PeriodizationModelSchema>;

// Reparto multideporte de la temporada (porcentaje por deporte). `sport` del
// Planning sigue siendo el deporte PRIMARIO; esto añade el desglose completo.
export const SportDistributionEntrySchema = z
  .object({
    sport: SportSchema,
    pct: z.number().min(0).max(100),
  })
  .strict();
export type SportDistributionEntry = z.infer<typeof SportDistributionEntrySchema>;

// KPIs de resumen de la temporada (cabecera del board: "X semanas · Y h · …").
export const PlanningSummarySchema = z
  .object({
    duration_weeks: z.number().int().min(0).optional(),
    volume_h: z.number().int().min(0).optional(),
    distance_km: z.number().int().min(0).optional(),
    peak_load: z.number().int().min(0).optional(),
  })
  .strict();
export type PlanningSummary = z.infer<typeof PlanningSummarySchema>;

// Punto semanal de la serie de CARGA (diseño Figma 16024:8108 / chart 16089:8303).
// ── Campo ADITIVO opcional FRONTEND-FIRST (F1c · vista de carga en lectura) ──
// El gráfico de carga del detalle (barras de carga semanal + curvas CTL/ATL/TSB)
// necesita una serie temporal que el contrato jerárquico NO modela hoy. Se añade
// aquí ADITIVAMENTE (mismo patrón FE-first del resto del feature) como
// `load_series?` opcional del Planning; el fixture lo refleja. Cuando el backend
// (Pedro) implemente Planning real, derivará esta serie del árbol o la calculará
// servidor. TODO Pedro/Carles: reconciliar origen (¿derivado o persistido?).
export const PlanningLoadPointSchema = z
  .object({
    // Nº de semana de la temporada (1-based) — eje X del gráfico.
    week: z.number().int().min(1),
    // Etiqueta corta opcional para el eje (p.ej. "Jun") — agrupación por mes.
    label: z.string().max(12).optional(),
    // Carga semanal (TSS/au) — altura de la barra.
    load: z.number().min(0),
    // CTL (forma / fitness), ATL (fatiga), TSB (frescura) — curvas superpuestas.
    ctl: z.number().min(0).optional(),
    atl: z.number().min(0).optional(),
    tsb: z.number().optional(),
    // Desglose de tiempo (minutos) por zona para el gráfico apilado (Figma 17643-16863).
    // Opcional: si no viene, el chart cae en barras simples de `load`.
    zone_minutes: z
      .object({
        z1: z.number().min(0),
        z2: z.number().min(0),
        z3: z.number().min(0),
        z4: z.number().min(0),
        z5: z.number().min(0),
      })
      .optional(),
    // Nombre corto del microciclo de la semana (p.ej. "10.Base") — etiqueta bajo barra.
    micro_label: z.string().max(20).optional(),
  })
  .strict();
export type PlanningLoadPoint = z.infer<typeof PlanningLoadPointSchema>;

// ─── MODELO jerárquico ────────────────────────────────────────────
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

// Categoría de la sesión (diseño Figma 16059-8602): la temporada de un coach no es
// solo deporte — integra nutrición, fisio, psicología y recuperación.
export const SessionCategorySchema = z.enum([
  'sport',
  'nutrition',
  'physio',
  'psychology',
  'recovery',
]);
export type SessionCategory = z.infer<typeof SessionCategorySchema>;

// Zona de intensidad fisiológica (modelo 5 zonas) para el desglose por sesión.
export const TrainingZoneSchema = z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']);
export type TrainingZone = z.infer<typeof TrainingZoneSchema>;

// Reparto de tiempo/distancia por zona dentro de una sesión.
export const SessionZoneSchema = z
  .object({
    zone: TrainingZoneSchema,
    minutes: z.number().int().min(0).max(600).optional(),
    distance_km: z.number().min(0).optional(),
  })
  .strict();
export type SessionZone = z.infer<typeof SessionZoneSchema>;

// Hora del día en formato HH:MM (24h).
const timeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM');

export const SessionSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(80),
    type: z.string().min(1).max(40),
    duration_min: z.number().int().min(0).max(600),
    intensity: z.enum(['low', 'moderate', 'high', 'maximal']).default('moderate'),
    description: z.string().max(500).default(''),
    // ── Campos ADITIVOS opcionales (diseño Figma 16059-8602) ──────────────
    // TODO Pedro/Carles: reconciliar enum con modelo ATR del diseño — `type`
    // hoy es string libre (deporte/tipo); `category` añade la dimensión
    // multidisciplinar (sport/nutrition/physio/psychology/recovery) sin tocarlo.
    category: SessionCategorySchema.optional(),
    sport: SportSchema.optional(),
    distance_km: z.number().min(0).optional(),
    time_of_day: timeOfDay.optional(),
    zones: z.array(SessionZoneSchema).optional(),
  })
  .strict();
export type Session = z.infer<typeof SessionSchema>;

export const DaySchema = z
  .object({
    id: z.string(),
    date: isoDate,
    name: z.string().max(40).default(''),
    notes: z.string().max(300).default(''),
    sessions: z.array(SessionSchema).default([]),
  })
  .strict();
export type Day = z.infer<typeof DaySchema>;

export const MicrocycleSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(60),
    focus: MicroFocusSchema,
    notes: z.string().max(300).default(''),
    start_date: isoDate,
    end_date: isoDate,
    days: z.array(DaySchema).default([]),
    // ── Campos ADITIVOS opcionales (diseño Figma 16059-8602): KPIs de la fila microciclo.
    target_tss: z.number().int().min(0).optional(),
    sessions_count: z.number().int().min(0).optional(),
    total_minutes: z.number().int().min(0).optional(),
    // Shortcut de desglose por zona para ZoneDistributionCard (Figma 17643:17757).
    // Evita recorrer days→sessions→zones en el view. Cuando viene, el view lo usa
    // directamente; si falta, cae a agregar desde sessions. Backend puede calcularlo
    // server-side o que el FE lo derive del árbol. Mismas claves que TrainingZone (Z1-Z5).
    zone_minutes: z
      .object({
        Z1: z.number().min(0),
        Z2: z.number().min(0),
        Z3: z.number().min(0),
        Z4: z.number().min(0),
        Z5: z.number().min(0),
      })
      .optional(),
  })
  .strict();
export type Microcycle = z.infer<typeof MicrocycleSchema>;

export const MesocycleSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(60),
    type: MesoTypeSchema,
    start_date: isoDate,
    end_date: isoDate,
    objectives: z.array(z.string().max(120)).default([]),
    microcycles: z.array(MicrocycleSchema).default([]),
    // ── Campo ADITIVO opcional (diseño Figma 16059-8602): etiqueta corta de fase.
    // TODO Pedro/Carles: reconciliar enum con modelo ATR del diseño — `type`
    // (MesoTypeSchema, Bompa/Issurin) coexiste con `focus_label` (rótulo ATR del
    // diseño: Acumulación/Intensificación/Realización/Descarga). String libre por ahora.
    focus_label: z.string().max(40).optional(),
  })
  .strict();
export type Mesocycle = z.infer<typeof MesocycleSchema>;

export const MacrocycleSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(80),
    start_date: isoDate,
    end_date: isoDate,
    // Objetivos de ENTRENAMIENTO del bloque (texto libre, como en Mesocycle).
    // Los objetivos-EVENTO (carrera A/B/C) viven en la Temporada; ver `objective_id`.
    objectives: z.array(z.string().max(120)).default([]),
    type: z.string().max(40).default('annual'),
    mesocycles: z.array(MesocycleSchema).default([]),
    // ── Campos ADITIVOS opcionales (diseño Figma 16059-8602).
    // `color`: token de marca o hex para teñir el bloque en el board.
    color: z.string().max(40).optional(),
    // Objetivo de TEMPORADA que ancla este macro (doctrina #6: un macrociclo por
    // carrera A) — REFERENCIA a SeasonObjective.id, nunca evento+fecha duplicados
    // (sustituye a los antiguos target_event/target_date, que divergían al editar
    // el objetivo en la Temporada).
    objective_id: z.string().optional(),
  })
  .strict();
export type Macrocycle = z.infer<typeof MacrocycleSchema>;

// ─── TEMPORADA vs PLANIFICACIÓN (doctrina SEASON_PLANNING_MODEL.md) ─────
// Temporada (Season) = el "qué y cuándo": contenedor estable con objetivos.
// Planificación (Planning) = el "cómo": árbol de periodización, VERSIONADO
// (master | replan | contingency), N por temporada con UNA activa.

// Versión de la planificación dentro de su temporada.
export const PlanningVersionKindSchema = z.enum(['master', 'replan', 'contingency']);
export type PlanningVersionKind = z.infer<typeof PlanningVersionKindSchema>;

// Prioridad del objetivo de temporada: la carrera A es el ancla inmóvil que
// dispara pico + taper; B/C son secundarias/entrenamiento con dorsal.
export const SeasonObjectivePrioritySchema = z.enum(['A', 'B', 'C']);
export type SeasonObjectivePriority = z.infer<typeof SeasonObjectivePrioritySchema>;

// Objetivo/evento de la temporada (cuelga de la Temporada, NO de la planificación:
// las fases del plan se derivan de estos objetivos, construidas hacia atrás).
export const SeasonObjectiveSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(120),
    date: isoDate,
    priority: SeasonObjectivePrioritySchema,
    location: z.string().max(120).optional(),
    notes: z.string().max(300).optional(),
  })
  .strict();
export type SeasonObjective = z.infer<typeof SeasonObjectiveSchema>;

// TEMPORADA (Season) — contenedor con objetivos. Marco de longitud variable
// (9-18 meses, definido por el ciclo hacia los objetivos, no 12 fijos). N por
// atleta sin solapar; histórico plurianual. El `periodization_model` es un
// ATRIBUTO (lineal/bloques/ondulante), no una estructura distinta.
export const SeasonSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(120),
    sport: SportSchema,
    start_date: isoDate,
    end_date: isoDate,
    status: PlanningStatusSchema.default('borrador'),
    objectives: z.array(SeasonObjectiveSchema).default([]),
    // Asignación a atleta(s) o grupo.
    athlete_id: z.string().optional(),
    athlete_name: z.string().optional(),
    group_id: z.string().optional(),
    group_name: z.string().optional(),
    periodization_model: PeriodizationModelSchema.optional(),
    // Reparto multideporte (sport sigue siendo el primario; triatlón = una temporada).
    sport_distribution: z.array(SportDistributionEntrySchema).optional(),
    // KPIs de resumen (comparar temporadas entre sí — histórico plurianual).
    summary: PlanningSummarySchema.optional(),
    // Planificación ACTIVA de la temporada (una y solo una). El backend la fija
    // al crear (auto-crea la planificación maestra) y al activar otra versión.
    active_planning_id: z.string().optional(),
    updated_at: z.string().datetime().optional(),
  })
  .strict();
export type Season = z.infer<typeof SeasonSchema>;

export const PlanningSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(120),
    sport: SportSchema,
    mode: PlanningModeSchema.default('competitions'),
    start_date: isoDate,
    end_date: isoDate,
    macrocycles: z.array(MacrocycleSchema).default([]),
    updated_at: z.string().datetime().optional(),
    // ── Versionado (doctrina Temporada≠Planificación) ─────────────────────
    // Temporada a la que pertenece. Opcional durante la migración F1-F4 (el
    // creator store aún no conoce Season); REQUERIDO en backend (F6, Pedro).
    season_id: z.string().optional(),
    version_kind: PlanningVersionKindSchema.default('master'),
    // Una planificación activa por temporada; activar otra desactiva esta.
    is_active: z.boolean().default(true),
    // ── Campos de IDENTIDAD de temporada — ⚠️ DEPRECATED en Planning ──────
    // Canónicos en SeasonSchema (doctrina Temporada≠Planificación). Se mantienen
    // aquí como eco opcional mientras el board de detalle (season-detail-view)
    // los lee del árbol; se retiran en F4 cuando la view consuma Season aparte.
    // Estado de la temporada (chip en la card / cabecera del board).
    status: PlanningStatusSchema.optional(),
    // Asignación a atleta(s) o grupo (la temporada de un coach se asigna a alguien).
    athlete_id: z.string().optional(),
    athlete_name: z.string().optional(),
    group_id: z.string().optional(),
    group_name: z.string().optional(),
    // Modelo de periodización aplicado.
    periodization_model: PeriodizationModelSchema.optional(),
    // Evento/fecha objetivo de la temporada.
    target_event: z.string().max(120).optional(),
    target_date: isoDate.optional(),
    // Reparto multideporte (sport sigue siendo el deporte primario).
    sport_distribution: z.array(SportDistributionEntrySchema).optional(),
    // KPIs de resumen para la cabecera del board.
    summary: PlanningSummarySchema.optional(),
    // Serie semanal de carga para el gráfico de carga del detalle (F1c, aditivo).
    load_series: z.array(PlanningLoadPointSchema).optional(),
  })
  .strict();
export type Planning = z.infer<typeof PlanningSchema>;

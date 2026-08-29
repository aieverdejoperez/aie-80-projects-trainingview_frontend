// Esquemas compartidos del feature planning — Periodización (Macro/Meso/Micro).
//
// Enums + modelo jerárquico (Planning → Macrocycle → Mesocycle → Microcycle →
// Day → Session). Migrados de `lib/api/contracts/r013.contract.ts` en TV-527.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
// AppApi expone season/plan; los mocks conservan soporte de desarrollo offline.
// Los fixtures (season-list.json, plan-detail.json) y estos schemas fijan el contrato;
// hacen strict-match a ellos. Casing snake_case (histórico R013), consistente en
// todo el árbol — un solo casing por contrato. `.strict()` se aplica aquí y se
// propaga a season-list (`.pick`) / season-create / plan-detail (`.omit`), que
// reusan estos schemas sin duplicar.

import { z } from 'zod';

// ─── ENUMS canónicos del feature planning ──────────────────────────────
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

// Estado de la temporada en el board de coach (diseño Figma 16059-8602).
export const PlanningStatusSchema = z.enum(['activa', 'borrador', 'completada', 'archivada']);
export type PlanningStatus = z.infer<typeof PlanningStatusSchema>;

// Modelo de periodización aplicado a la temporada (diseño Figma 16059-8602).
export const PeriodizationModelSchema = z.enum(['3:1', '4:1', 'atr', 'lineal', 'ondulante']);
export type PeriodizationModel = z.infer<typeof PeriodizationModelSchema>;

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
// El gráfico de carga del detalle (barras de carga semanal + curvas NM/CV/MET)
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
    // Carga semanal (carga/au) — altura de la barra.
    load: z.number().min(0),
    // Neuromuscular, Cardiovascular, Metabólica — curvas superpuestas.
    neuromuscular: z.number().min(0).optional(),
    cardiovascular: z.number().min(0).optional(),
    metabolic: z.number().optional(),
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
    sport_discipline_id: z.string().optional(),
    distance_km: z.number().min(0).optional(),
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
    // El backend lo manda, y `.strict()` lo rechazaba: la vista entera se caía.
    //
    // `MicrocycleDto` en `api-spec/app-api.json` declara `target_tss`. Como este esquema
    // es `.strict()`, cada plan que llegaba con ese campo tiraba un `unrecognized_keys` y
    // la consulta de Programación moría entera — la pantalla se quedaba EN BLANCO, sin un
    // solo mensaje de error. Medido el 29-08-2026 en `/es/season/…/programming`.
    //
    // Se acepta porque el backend lo emite y el nombre del campo es suyo. Lo que NO se
    // hace es sacarlo a pantalla: la sigla no se enseña nunca, y hoy no la renderiza
    // ninguna vista (comprobado: cero apariciones en `.tsx`). Para enseñar carga están
    // los tres campos de debajo, que sí tienen nombre legible.
    target_tss: z.number().int().min(0).optional(),
    // ── Campos ADITIVOS opcionales (diseño Figma 16059-8602): KPIs de la fila microciclo.
    target_neuromuscular_load: z.number().int().min(0).optional(),
    target_cardiovascular_load: z.number().int().min(0).optional(),
    target_metabolic_load: z.number().int().min(0).optional(),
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
    target_neuromuscular_pct: z.number().min(0).max(100).optional(),
    target_cardiovascular_pct: z.number().min(0).max(100).optional(),
    target_metabolic_pct: z.number().min(0).max(100).optional(),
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
// Planificación (Planning) = el "cómo": árbol de periodización, N por temporada
// con UNA activa (is_active/active_planning_id — el backend persiste cuál).
// El "tipo" de versión (maestra/re-plan/contingencia) NO es dato de dominio:
// se retiró del contrato (TV-706, 2026-07-15) — es semántica FE/SIKU y SIKU
// la registra en su propia BD si la necesita para el flywheel.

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

export const PlanificationDisciplineSummarySchema = z
  .object({
    sport_discipline_id: z.string().uuid(),
    session_count: z.number().int().min(0),
    total_minutes: z.number().int().min(0),
  })
  .strict();
export type PlanificationDisciplineSummary = z.infer<typeof PlanificationDisciplineSummarySchema>;

// TEMPORADA (Season) — contenedor con objetivos. Marco de longitud variable
// (9-18 meses, definido por el ciclo hacia los objetivos, no 12 fijos). N por
// atleta sin solapar; histórico plurianual. El `periodization_model` es un
// ATRIBUTO (lineal/bloques/ondulante), no una estructura distinta.
export const SeasonSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(120),
    sport_id: z.string().uuid().nullable().optional(),
    start_date: isoDate.nullable().optional(),
    end_date: isoDate.nullable().optional(),
    status: PlanningStatusSchema.default('borrador'),
    objectives: z.array(SeasonObjectiveSchema).default([]),
    // Asignación a atleta(s) o grupo.
    athlete_id: z.string().optional(),
    athlete_name: z.string().optional(),
    group_id: z.string().optional(),
    group_name: z.string().optional(),
    periodization_model: PeriodizationModelSchema.optional(),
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
    start_date: isoDate.nullable(),
    end_date: isoDate.nullable(),
    macrocycles: z.array(MacrocycleSchema).default([]),
    updated_at: z.string().datetime().optional(),
    // ── Versionado (doctrina Temporada≠Planificación) ─────────────────────
    // Temporada a la que pertenece. Opcional durante la migración F1-F4 (el
    // creator store aún no conoce Season); REQUERIDO en backend (F6, Pedro).
    season_id: z.string().optional(),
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
    // Agregado calculado desde las disciplinas de las sesiones planificadas descendientes.
    discipline_summary: z.array(PlanificationDisciplineSummarySchema).default([]),
    // KPIs de resumen para la cabecera del board.
    summary: PlanningSummarySchema.optional(),
    // Serie semanal de carga para el gráfico de carga del detalle (F1c, aditivo).
    load_series: z.array(PlanningLoadPointSchema).optional(),
  })
  .strict();
export type Planning = z.infer<typeof PlanningSchema>;

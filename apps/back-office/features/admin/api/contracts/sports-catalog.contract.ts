// API contract: Sports Catalog admin (Catálogo de deportes).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   BE-REAL · El módulo SportsCatalog del backend YA implementa estos endpoints
//     de verdad en BackofficeApi. Grupo base real: /api/v1/backoffice/sports-catalog
//     (el apiClient añade el prefijo /api[/v1] una vez; aquí los paths van sin él,
//     igual que el resto de contracts admin — ej. dictionaries.contract.ts).
//
//   Endpoints GET lista mapeados (BackofficeApi · SportsCatalog/*Endpoints.cs):
//     GET /sports                      → SportEndpoints.cs       · SportView(Id, Name)
//     GET /disciplines                 → DisciplineEndpoints.cs  · DisciplineView(Id, SportId, Name, ExerciseIds[], MetricIds[])
//     GET /exercises                   → ExerciseEndpoints.cs    · ExerciseView(Id, SportId, Name, RequiredFactorIds[])
//     GET /factors                     → FactorEndpoints.cs      · FactorView(Id, CategoryId, Name, ApplicableSportIds[], AppliesToAllSports)
//     GET /metrics                     → MetricsEndpoints.cs     · MetricView(Id, Name, Measure)
//     GET /training-factor-categories  → TrainingFactorCategoryEndpoints.cs · TrainingFactorCategoryView(Id, Name)
//     GET /locales                     → SupportedLocaleEndpoints.cs · SupportedLocalesView { Items: SupportedLocaleView[] }
//
//   Mutaciones CRUD (BE-REAL · *Endpoints.cs MapPost/MapPut · commands CreateX/UpdateX):
//     POST /sports          {name,code,colorHex?}                    · PUT /sports/{id}          {id,name,code,colorHex?}
//     `colorHex` tiene tres lecturas (omitido/null · '' · '#RRGGBB'): ver el
//     bloque sobre SportColorInput más abajo antes de tocarlo.
//     POST /disciplines     {sportId,name,code,exerciseIds?,metricIds?} · PUT /disciplines/{id}   {id,sportId,name,code,exerciseIds?,metricIds?}
//     POST /exercises       {sportId,name,requiredFactorIds?}        · PUT /exercises/{id}       {id,sportId,name,requiredFactorIds?}
//     POST /factors         {categoryId,name,applicableSportIds?}    · PUT /factors/{id}         {id,categoryId,name,applicableSportIds?}
//     POST /metrics         {name,measure}                            · PUT /metrics/{id}         {id,name,measure}
//   El POST devuelve la entidad creada (con su id); el PUT devuelve la entidad
//   actualizada. Ambos reusan los *View → reusamos los schemas read aquí.
//
//   Baja reversible (BE-PENDIENTE · se implementa en paralelo en el backend):
//     PUT /sports/{id}/active        {isActive}
//     PUT /disciplines/{id}/active   {isActive}
//   NO existe borrado y no debe existir: las actividades del usuario referencian la
//   modalidad por Guid SIN clave ajena entre esquemas, así que un DELETE corrompería
//   el histórico en silencio. Una entrada dada de baja desaparece de los selectores
//   de la app, pero el histórico sigue resolviendo su nombre.
//
//   El host serializa camelCase (Program.cs JsonNamingPolicy.CamelCase) → los
//   campos Zod van en camelCase.

import { apiClient } from '@shared/api';
import { z } from 'zod';
import { readBackofficeJson } from './api-error';

const GROUP = 'backoffice/sports-catalog';
const CatalogCodeSchema = z
  .string({ required_error: 'El código es obligatorio' })
  .trim()
  .min(1, 'El código es obligatorio')
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'El código solo admite minúsculas, números y guiones simples',
  );

// ── Sports ──────────────────────────────────────────────────────────────────
export const SportSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    // El backend añadió estos dos campos el 2026-07-28 y este schema es `.strict()`:
    // sin declararlos, el listado entero revienta al parsear porque Zod rechaza las
    // claves que no conoce. `code` es el slug estable con el que mapea la app (nunca el
    // nombre, que se traduce, ni el GUID, que cambia entre entornos) y `colorHex` es el
    // color canónico del deporte. Nullable el segundo: un deporte fuera de la lista
    // canónica puede no tener color asignado, y eso es un estado real.
    code: z.string(),
    colorHex: z.string().nullable(),
    // Estado de baja reversible. `.default(true)` a propósito: el backend lo está
    // añadiendo en paralelo y el schema es `.strict()`, así que sin default un
    // listado todavía sin el campo reventaría la pantalla entera al parsear.
    isActive: z.boolean().default(true),
  })
  .strict();
export type Sport = z.infer<typeof SportSchema>;

export async function fetchSports(): Promise<Sport[]> {
  const response = await apiClient.get(`${GROUP}/sports`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los deportes.',
    'No tienes permisos para ver el catálogo de deportes.',
  );

  return z.array(SportSchema).parse(payload);
}

// Réplica exacta de la validación de `SportColor` en el backend: `#RRGGBB`, seis
// dígitos hexadecimales, ni más ni menos. Se aceptan minúsculas porque el backend
// normaliza a mayúsculas al persistir; no lo hacemos aquí para no inventarnos una
// normalización distinta de la suya.
const SPORT_COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/** ¿Es `value` un color de deporte con el formato que acepta el backend? */
export function isSportColorHex(value: string): boolean {
  return SPORT_COLOR_HEX_PATTERN.test(value.trim());
}

/**
 * Valor que hay que mandar para QUITARLE el color a un deporte. No es un detalle
 * de estilo: es el único de los tres valores que el backend lee como "vacíalo".
 */
export const SPORT_COLOR_CLEAR = '';

// ── `colorHex` tiene TRES lecturas en el backend, no dos ────────────────────
// Fuente: SportsCatalog/Application/Sports/Shared/SportColorInput.cs (enum
// SportColorState) + UpdateSport.cs · `colorState == Omitted ? existing.ColorHex : colorHex`.
//
//   ausente o null  → Omitted: el operador NO habla del color. En la edición se
//                     conserva el que ya tenía el deporte (un formulario antiguo
//                     que solo manda `name` no puede borrar dato canónico sin
//                     querer); en el alta, el deporte nace sin color.
//   cadena vacía    → Cleared: quítale el color. `SPORT_COLOR_CLEAR`.
//   '#RRGGBB'       → Valid: sustitúyelo (el backend lo persiste en MAYÚSCULAS).
//   cualquier otra  → Invalid: 400 `sport_color_invalid`.
//
// NO simplifiques esto a dos estados: mandar `null` para quitar el color deja al
// deporte con el color que ya tenía y la pantalla diría que se ha guardado.
// Por eso el schema es `.optional()` y NO tiene `.default(null)`: rellenar la clave
// sola equivaldría a "no toques el color", que no es una decisión que deba tomar
// un default silencioso.
const SportColorHexSchema = z
  .string()
  .trim()
  .refine((value) => value === SPORT_COLOR_CLEAR || SPORT_COLOR_HEX_PATTERN.test(value), {
    message: 'El color debe tener el formato #RRGGBB (6 dígitos hexadecimales)',
  })
  .nullable()
  .optional();

export const CreateSportRequestSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    code: CatalogCodeSchema,
    colorHex: SportColorHexSchema,
  })
  .strict();
export type CreateSportRequest = z.infer<typeof CreateSportRequestSchema>;

export const UpdateSportRequestSchema = CreateSportRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateSportRequest = z.infer<typeof UpdateSportRequestSchema>;

export async function createSport(input: CreateSportRequest): Promise<Sport> {
  const body = CreateSportRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/sports`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el deporte.',
    'No tienes permisos para crear deportes.',
  );
  return SportSchema.parse(payload);
}

export async function updateSport(input: UpdateSportRequest): Promise<Sport> {
  const body = UpdateSportRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/sports/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el deporte.',
    'No tienes permisos para actualizar deportes.',
  );
  return SportSchema.parse(payload);
}

// ── Disciplines ─────────────────────────────────────────────────────────────
export const DisciplineSchema = z
  .object({
    id: z.string().uuid(),
    sportId: z.string().uuid(),
    name: z.string(),
    // Mismo motivo que en SportSchema: el backend ya manda `code` y sin declararlo el
    // listado de modalidades revienta al parsear. Las modalidades NO llevan color: lo
    // heredan de su deporte padre, por decisión de modelo.
    code: z.string(),
    exerciseIds: z.array(z.string().uuid()),
    metricIds: z.array(z.string().uuid()),
    // Ver nota en SportSchema.isActive.
    isActive: z.boolean().default(true),
  })
  .strict();
export type Discipline = z.infer<typeof DisciplineSchema>;

export async function fetchDisciplines(): Promise<Discipline[]> {
  const response = await apiClient.get(`${GROUP}/disciplines`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las disciplinas.',
    'No tienes permisos para ver las disciplinas.',
  );

  return z.array(DisciplineSchema).parse(payload);
}

export const CreateDisciplineRequestSchema = z
  .object({
    sportId: z.string().uuid('Selecciona un deporte'),
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    code: CatalogCodeSchema,
    exerciseIds: z.array(z.string().uuid()).optional(),
    metricIds: z.array(z.string().uuid()).optional(),
  })
  .strict();
export type CreateDisciplineRequest = z.infer<typeof CreateDisciplineRequestSchema>;

export const UpdateDisciplineRequestSchema = CreateDisciplineRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateDisciplineRequest = z.infer<typeof UpdateDisciplineRequestSchema>;

export async function createDiscipline(input: CreateDisciplineRequest): Promise<Discipline> {
  const body = CreateDisciplineRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/disciplines`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la disciplina.',
    'No tienes permisos para crear disciplinas.',
  );
  return DisciplineSchema.parse(payload);
}

export async function updateDiscipline(input: UpdateDisciplineRequest): Promise<Discipline> {
  const body = UpdateDisciplineRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/disciplines/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la disciplina.',
    'No tienes permisos para actualizar disciplinas.',
  );
  return DisciplineSchema.parse(payload);
}

// ── Baja y reactivación de entradas de catálogo ─────────────────────────────
// Un único cuerpo `{ isActive }` para las dos entidades: `false` da de baja,
// `true` reactiva. La operación es idempotente y reversible.
export const SetCatalogEntryActiveRequestSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();
export type SetCatalogEntryActiveRequest = z.infer<typeof SetCatalogEntryActiveRequestSchema>;

/**
 * No devolvemos la entidad actualizada a propósito: el endpoint todavía se está
 * implementando en el backend y atarnos a la forma de su respuesta haría fallar la
 * pantalla por un detalle de serialización. El estado de verdad se relee del listado
 * (`reload()`), igual que hace `deleteMetric`.
 */
async function setCatalogEntryActive(
  path: string,
  isActive: boolean,
  fallbackMessage: string,
  forbiddenMessage: string,
): Promise<void> {
  const body = SetCatalogEntryActiveRequestSchema.parse({ isActive });
  const response = await apiClient.put(path, {
    json: body,
    throwHttpErrors: false,
  });
  await readBackofficeJson<unknown>(response, fallbackMessage, forbiddenMessage);
}

export function setSportActive(id: string, isActive: boolean): Promise<void> {
  return setCatalogEntryActive(
    `${GROUP}/sports/${id}/active`,
    isActive,
    isActive ? 'No se pudo reactivar el deporte.' : 'No se pudo dar de baja el deporte.',
    'No tienes permisos para cambiar el estado de los deportes.',
  );
}

export function setDisciplineActive(id: string, isActive: boolean): Promise<void> {
  return setCatalogEntryActive(
    `${GROUP}/disciplines/${id}/active`,
    isActive,
    isActive ? 'No se pudo reactivar la disciplina.' : 'No se pudo dar de baja la disciplina.',
    'No tienes permisos para cambiar el estado de las disciplinas.',
  );
}

// ── Exercises ───────────────────────────────────────────────────────────────
export const ExerciseSchema = z
  .object({
    id: z.string().uuid(),
    sportId: z.string().uuid(),
    name: z.string(),
    requiredFactorIds: z.array(z.string().uuid()),
  })
  .strict();
export type Exercise = z.infer<typeof ExerciseSchema>;

export async function fetchExercises(): Promise<Exercise[]> {
  const response = await apiClient.get(`${GROUP}/exercises`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los ejercicios.',
    'No tienes permisos para ver los ejercicios.',
  );

  return z.array(ExerciseSchema).parse(payload);
}

export const CreateExerciseRequestSchema = z
  .object({
    sportId: z.string().uuid('Selecciona un deporte'),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(200, 'El nombre no puede superar 200 caracteres'),
    // Lista de factores requeridos: sin duplicados (se de-duplica con un Set en el
    // form, pero el schema también lo rechaza como red de seguridad del contrato).
    requiredFactorIds: z
      .array(z.string().uuid())
      .optional()
      .refine((ids) => !ids || ids.length === new Set(ids).size, {
        message: 'La lista de factores no puede contener duplicados',
      }),
  })
  .strict();
export type CreateExerciseRequest = z.infer<typeof CreateExerciseRequestSchema>;

export const UpdateExerciseRequestSchema = CreateExerciseRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateExerciseRequest = z.infer<typeof UpdateExerciseRequestSchema>;

export async function createExercise(input: CreateExerciseRequest): Promise<Exercise> {
  const body = CreateExerciseRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/exercises`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el ejercicio.',
    'No tienes permisos para crear ejercicios.',
  );
  return ExerciseSchema.parse(payload);
}

export async function updateExercise(input: UpdateExerciseRequest): Promise<Exercise> {
  const body = UpdateExerciseRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/exercises/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el ejercicio.',
    'No tienes permisos para actualizar ejercicios.',
  );
  return ExerciseSchema.parse(payload);
}

// ── Exercise Definitions & Variants (TV-938) ──────────────────────────────────
export const ExerciseDefinitionSchema = z
  .object({
    id: z.string().uuid(),
    disciplineId: z.string().uuid(),
    name: z.string(),
  })
  .strict();
export type ExerciseDefinition = z.infer<typeof ExerciseDefinitionSchema>;

export const ExerciseVariantSchema = z
  .object({
    id: z.string().uuid(),
    exerciseId: z.string().uuid(),
    name: z.string(),
    requiredFactorIds: z.array(z.string().uuid()),
    disciplineIds: z.array(z.string().uuid()),
  })
  .strict();
export type ExerciseVariant = z.infer<typeof ExerciseVariantSchema>;


export const ExerciseIntensityValueSchema = z
  .object({
    zoneId: z.string().uuid(),
    metricId: z.string().uuid(),
    lowerValue: z.number(),
    upperValue: z.number(),
  })
  .strict();
export type ExerciseIntensityValue = z.infer<typeof ExerciseIntensityValueSchema>;

export const CreateExerciseDefinitionRequestSchema = z
  .object({
    disciplineId: z.string().uuid('Selecciona una disciplina'),
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(200),
  })
  .strict();
export type CreateExerciseDefinitionRequest = z.infer<typeof CreateExerciseDefinitionRequestSchema>;

export const CreateExerciseVariantRequestSchema = z
  .object({
    exerciseId: z.string().uuid('Selecciona un ejercicio padre'),
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(200),
    requiredFactorIds: z.array(z.string().uuid()).optional(),
    disciplineIds: z.array(z.string().uuid()).optional(),
  })
  .strict();
export type CreateExerciseVariantRequest = z.infer<typeof CreateExerciseVariantRequestSchema>;

export const UpdateExerciseDefinitionRequestSchema = CreateExerciseDefinitionRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateExerciseDefinitionRequest = z.infer<typeof UpdateExerciseDefinitionRequestSchema>;

export const UpdateExerciseVariantRequestSchema = CreateExerciseVariantRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateExerciseVariantRequest = z.infer<typeof UpdateExerciseVariantRequestSchema>;

export async function fetchExerciseDefinitions(): Promise<ExerciseDefinition[]> {
  const response = await apiClient.get(`${GROUP}/exercise-definitions`, { throwHttpErrors: false });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las definiciones de ejercicios.',
    'No tienes permisos.',
  );
  return z.array(ExerciseDefinitionSchema).parse(payload);
}

export async function fetchExerciseVariants(): Promise<ExerciseVariant[]> {
  const response = await apiClient.get(`${GROUP}/exercise-variants`, { throwHttpErrors: false });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las variantes de ejercicios.',
    'No tienes permisos.',
  );
  return z.array(ExerciseVariantSchema).parse(payload);
}

export async function createExerciseDefinition(
  input: CreateExerciseDefinitionRequest,
): Promise<ExerciseDefinition> {
  const body = CreateExerciseDefinitionRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/exercise-definitions`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la definición de ejercicio.',
    'No tienes permisos.',
  );
  return ExerciseDefinitionSchema.parse(payload);
}

export async function createExerciseVariant(
  input: CreateExerciseVariantRequest,
): Promise<ExerciseVariant> {
  const body = CreateExerciseVariantRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/exercise-variants`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la variante de ejercicio.',
    'No tienes permisos.',
  );
  return ExerciseVariantSchema.parse(payload);
}

export async function updateExerciseDefinition(
  input: UpdateExerciseDefinitionRequest,
): Promise<ExerciseDefinition> {
  const body = UpdateExerciseDefinitionRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/exercise-definitions/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la definición de ejercicio.',
    'No tienes permisos.',
  );
  return ExerciseDefinitionSchema.parse(payload);
}

export async function updateExerciseVariant(
  input: UpdateExerciseVariantRequest,
): Promise<ExerciseVariant> {
  const body = UpdateExerciseVariantRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/exercise-variants/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la variante de ejercicio.',
    'No tienes permisos.',
  );
  return ExerciseVariantSchema.parse(payload);
}

export async function fetchExerciseIntensity(
  definitionId: string,
): Promise<ExerciseIntensityValue[]> {
  const response = await apiClient.get(`${GROUP}/exercise-definitions/${definitionId}/intensity`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los valores de intensidad.',
    'No tienes permisos.',
  );
  return z.array(ExerciseIntensityValueSchema).parse(payload);
}

export async function updateExerciseIntensity(
  definitionId: string,
  values: ExerciseIntensityValue[],
): Promise<ExerciseIntensityValue[]> {
  const response = await apiClient.put(`${GROUP}/exercise-definitions/${definitionId}/intensity`, {
    json: { values },
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron actualizar los valores de intensidad.',
    'No tienes permisos.',
  );
  return z.array(ExerciseIntensityValueSchema).parse(payload);
}

// ── Metrics ─────────────────────────────────────────────────────────────────
export const MetricUnitDefinitionSchema = z
  .object({
    unitCode: z.string().trim().min(1),
    displayUnit: z.string().trim().min(1),
    quantityKind: z.string().trim().min(1),
    hasVolume: z.boolean(),
  })
  .strict();
export type MetricUnitDefinition = z.infer<typeof MetricUnitDefinitionSchema>;

export async function fetchMetricUnitDefinitions(): Promise<MetricUnitDefinition[]> {
  const response = await apiClient
    .get(`${GROUP}/metrics/unit-definitions`, { throwHttpErrors: false })
    .json();
  return z.array(MetricUnitDefinitionSchema).parse(response);
}

export const MetricVolumeSchema = z
  .object({
    volume: z.number(),
    volumeUnit: z.string().trim().min(1),
  })
  .strict();
export type MetricVolume = z.infer<typeof MetricVolumeSchema>;

export async function calculateMetricVolume(input: {
  durationSeconds: number;
  unitValue: number;
  unitCode: string;
}): Promise<MetricVolume> {
  const response = await apiClient
    .get(`${GROUP}/metrics/volume`, {
      searchParams: {
        durationSeconds: input.durationSeconds,
        unitValue: input.unitValue,
        unitCode: input.unitCode,
      },
      throwHttpErrors: false,
    })
    .json();
  return MetricVolumeSchema.parse(response);
}

export const MetricSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    measure: z.string(),
  })
  .strict();
export type Metric = z.infer<typeof MetricSchema>;

export async function fetchMetrics(): Promise<Metric[]> {
  const response = await apiClient.get(`${GROUP}/metrics`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las métricas.',
    'No tienes permisos para ver las métricas.',
  );

  return z.array(MetricSchema).parse(payload);
}

export const CreateMetricRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre es obligatorio')
      .max(200, 'El nombre no puede superar 200 caracteres'),
    measure: z
      .string()
      .trim()
      .min(1, 'La medida es obligatoria')
      .max(50, 'La medida no puede superar 50 caracteres'),
  })
  .strict();
export type CreateMetricRequest = z.infer<typeof CreateMetricRequestSchema>;

export const UpdateMetricRequestSchema = CreateMetricRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateMetricRequest = z.infer<typeof UpdateMetricRequestSchema>;

export async function createMetric(input: CreateMetricRequest): Promise<Metric> {
  const body = CreateMetricRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/metrics`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la métrica.',
    'No tienes permisos para crear métricas.',
  );
  return MetricSchema.parse(payload);
}

export async function updateMetric(input: UpdateMetricRequest): Promise<Metric> {
  const body = UpdateMetricRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/metrics/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la métrica.',
    'No tienes permisos para actualizar métricas.',
  );
  return MetricSchema.parse(payload);
}

export async function deleteMetric(id: string): Promise<void> {
  const response = await apiClient.delete(`${GROUP}/metrics/${id}`, {
    throwHttpErrors: false,
  });
  await readBackofficeJson<unknown>(
    response,
    'No se pudo eliminar la métrica.',
    'No tienes permisos para eliminar métricas.',
  );
}

// ── Factors ─────────────────────────────────────────────────────────────────
export const FactorSchema = z
  .object({
    id: z.string().uuid(),
    categoryId: z.string().uuid(),
    name: z.string(),
    applicableSportIds: z.array(z.string().uuid()),
    appliesToAllSports: z.boolean(),
  })
  .strict();
export type Factor = z.infer<typeof FactorSchema>;

/**
 * ¿Es este factor aplicable al deporte dado? Un factor aplica si está marcado para
 * TODOS los deportes (`appliesToAllSports`) o si el deporte está en su lista de
 * deportes aplicables. Se usa para bloquear la selección de factores incompatibles
 * en el editor de ejercicios (UX) y para validar antes de guardar.
 */
export function isFactorApplicableToSport(factor: Factor, sportId: string): boolean {
  return factor.appliesToAllSports || factor.applicableSportIds.includes(sportId);
}

export async function fetchFactors(): Promise<Factor[]> {
  const response = await apiClient.get(`${GROUP}/factors`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los factores.',
    'No tienes permisos para ver los factores.',
  );

  return z.array(FactorSchema).parse(payload);
}

export const CreateFactorRequestSchema = z
  .object({
    categoryId: z.string().uuid('Selecciona una categoría'),
    name: z.string().trim().min(1, 'El nombre es obligatorio'),
    applicableSportIds: z.array(z.string().uuid()).optional(),
  })
  .strict();
export type CreateFactorRequest = z.infer<typeof CreateFactorRequestSchema>;

export const UpdateFactorRequestSchema = CreateFactorRequestSchema.extend({
  id: z.string().uuid(),
}).strict();
export type UpdateFactorRequest = z.infer<typeof UpdateFactorRequestSchema>;

export async function createFactor(input: CreateFactorRequest): Promise<Factor> {
  const body = CreateFactorRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/factors`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el factor.',
    'No tienes permisos para crear factores.',
  );
  return FactorSchema.parse(payload);
}

export async function updateFactor(input: UpdateFactorRequest): Promise<Factor> {
  const body = UpdateFactorRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/factors/${body.id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el factor.',
    'No tienes permisos para actualizar factores.',
  );
  return FactorSchema.parse(payload);
}

// ── Factor categories (read · pobla el select de categoría en el form Factor) ──
export const FactorCategorySchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
  })
  .strict();
export type FactorCategory = z.infer<typeof FactorCategorySchema>;

export async function fetchFactorCategories(): Promise<FactorCategory[]> {
  const response = await apiClient.get(`${GROUP}/training-factor-categories`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las categorías de factores.',
    'No tienes permisos para ver las categorías de factores.',
  );

  return z.array(FactorCategorySchema).parse(payload);
}

// ── Supported locales (trivial · opcional) ──────────────────────────────────
export const SupportedLocaleSchema = z
  .object({
    code: z.string(),
    label: z.string(),
    fallbackLocale: z.string().nullable(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int(),
  })
  .strict();
export type SupportedLocale = z.infer<typeof SupportedLocaleSchema>;

export const SupportedLocalesViewSchema = z
  .object({
    items: z.array(SupportedLocaleSchema),
  })
  .strict();

export async function fetchSupportedLocales(): Promise<SupportedLocale[]> {
  const response = await apiClient.get(`${GROUP}/locales`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los locales soportados.',
    'No tienes permisos para ver los locales soportados.',
  );
  return SupportedLocalesViewSchema.parse(payload).items;
}

export const CreateSupportedLocaleRequestSchema = z
  .object({
    code: z.string().trim().min(2, 'El código del locale es obligatorio'),
    label: z.string().trim().min(1, 'La etiqueta es obligatoria'),
    fallbackLocale: z.string().trim().min(2).nullable().optional(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int().nonnegative(),
  })
  .strict();
export type CreateSupportedLocaleRequest = z.infer<typeof CreateSupportedLocaleRequestSchema>;

export const UpdateSupportedLocaleRequestSchema = z
  .object({
    label: z.string().trim().min(1, 'La etiqueta es obligatoria'),
    fallbackLocale: z.string().trim().min(2).nullable().optional(),
    isActive: z.boolean(),
    isSource: z.boolean(),
    sortOrder: z.number().int().nonnegative(),
  })
  .strict();
export type UpdateSupportedLocaleRequest = z.infer<typeof UpdateSupportedLocaleRequestSchema>;

export async function createSupportedLocale(
  input: CreateSupportedLocaleRequest,
): Promise<SupportedLocale> {
  const body = CreateSupportedLocaleRequestSchema.parse(input);
  const response = await apiClient.post(`${GROUP}/locales`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el locale soportado.',
    'No tienes permisos para crear locales soportados.',
  );
  return SupportedLocaleSchema.parse(payload);
}

export async function updateSupportedLocale(
  code: string,
  input: UpdateSupportedLocaleRequest,
): Promise<SupportedLocale> {
  const body = UpdateSupportedLocaleRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/locales/${encodeURIComponent(code)}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el locale soportado.',
    'No tienes permisos para actualizar locales soportados.',
  );
  return SupportedLocaleSchema.parse(payload);
}

export async function disableSupportedLocale(code: string): Promise<SupportedLocale> {
  const response = await apiClient.put(`${GROUP}/locales/${encodeURIComponent(code)}/disable`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo desactivar el locale soportado.',
    'No tienes permisos para desactivar locales soportados.',
  );
  return SupportedLocaleSchema.parse(payload);
}

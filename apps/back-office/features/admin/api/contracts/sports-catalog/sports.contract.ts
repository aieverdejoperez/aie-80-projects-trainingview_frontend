import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { CatalogCodeSchema, GROUP } from './shared';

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
    type: z.enum(['Deportiva', 'Generica', 'Profesional']).default('Deportiva'),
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
    type: z.enum(['Deportiva', 'Generica', 'Profesional']).default('Deportiva'),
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

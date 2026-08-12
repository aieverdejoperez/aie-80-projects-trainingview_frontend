import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { CatalogCodeSchema, GROUP } from './shared';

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

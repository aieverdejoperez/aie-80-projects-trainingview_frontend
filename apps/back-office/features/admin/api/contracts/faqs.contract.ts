import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'api/v1/backoffice/sports-catalog';

export const FAQ_CATEGORIES = [
  { id: 'cuenta', label: 'Cuenta & Perfil', icon: 'profile' },
  { id: 'integraciones', label: 'Dispositivos & Sensores', icon: 'zap' },
  { id: 'siku-ai', label: 'SIKU AI', icon: 'magic' },
  { id: 'planes', label: 'Entrenamientos & Calendario', icon: 'calendar' },
  { id: 'facturacion', label: 'Planes & Facturación', icon: 'pay' },
  { id: 'train-link', label: 'Train-Link & Entrenadores', icon: 'users' },
  { id: 'privacidad', label: 'Privacidad & RGPD', icon: 'shield' },
  { id: 'soporte', label: 'Soporte Técnico', icon: 'help' },
] as const;

export const FaqItemSchema = z
  .object({
    id: z.string().uuid(),
    category: z.string(),
    question: z.string(),
    answer: z.string(),
    locale: z.string().default('es'),
    sortOrder: z.number().int().default(0),
    isActive: z.boolean().default(true),
    views: z.number().int().default(0),
    helpfulVotes: z.number().int().default(0),
    notHelpfulVotes: z.number().int().default(0),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export type FaqItem = z.infer<typeof FaqItemSchema>;

export const CreateFaqInputSchema = z.object({
  category: z.string().min(1, 'La categoría es obligatoria'),
  question: z.string().min(3, 'La pregunta debe tener al menos 3 caracteres'),
  answer: z.string().min(5, 'La respuesta debe tener al menos 5 caracteres'),
  locale: z.string().default('es'),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type CreateFaqInput = z.infer<typeof CreateFaqInputSchema>;

export const UpdateFaqInputSchema = z.object({
  category: z.string().min(1, 'La categoría es obligatoria'),
  question: z.string().min(3, 'La pregunta debe tener al menos 3 caracteres'),
  answer: z.string().min(5, 'La respuesta debe tener al menos 5 caracteres'),
  locale: z.string().default('es'),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type UpdateFaqInput = z.infer<typeof UpdateFaqInputSchema>;

export interface FetchFaqsParams {
  category?: string;
  locale?: string;
  isActive?: boolean;
  q?: string;
}

export async function fetchFaqs(params?: FetchFaqsParams): Promise<FaqItem[]> {
  const searchParams: Record<string, string> = {};
  if (params?.category) searchParams.category = params.category;
  if (params?.locale) searchParams.locale = params.locale;
  if (typeof params?.isActive === 'boolean') searchParams.isActive = String(params.isActive);
  if (params?.q) searchParams.q = params.q;

  const response = await apiClient.get(`${GROUP}/faqs`, {
    searchParams: Object.keys(searchParams).length > 0 ? searchParams : undefined,
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las preguntas frecuentes.',
    'No tienes permisos para ver las preguntas frecuentes.',
  );

  return z.array(FaqItemSchema).parse(payload);
}

export async function fetchFaq(id: string): Promise<FaqItem> {
  const response = await apiClient.get(`${GROUP}/faqs/${id}`, {
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar la pregunta frecuente.',
    'No tienes permisos para ver la pregunta frecuente.',
  );

  return FaqItemSchema.parse(payload);
}

export async function createFaq(data: CreateFaqInput): Promise<FaqItem> {
  const parsed = CreateFaqInputSchema.parse(data);
  const response = await apiClient.post(`${GROUP}/faqs`, {
    json: parsed,
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la pregunta frecuente.',
    'No tienes permisos para crear preguntas frecuentes.',
  );

  return FaqItemSchema.parse(payload);
}

export async function updateFaq(id: string, data: UpdateFaqInput): Promise<FaqItem> {
  const parsed = UpdateFaqInputSchema.parse(data);
  const response = await apiClient.put(`${GROUP}/faqs/${id}`, {
    json: parsed,
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la pregunta frecuente.',
    'No tienes permisos para editar preguntas frecuentes.',
  );

  return FaqItemSchema.parse(payload);
}

export async function setFaqActive(id: string, isActive: boolean): Promise<FaqItem> {
  const response = await apiClient.put(`${GROUP}/faqs/${id}/active`, {
    json: { isActive },
    throwHttpErrors: false,
  });

  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cambiar el estado de la pregunta frecuente.',
    'No tienes permisos para editar preguntas frecuentes.',
  );

  return FaqItemSchema.parse(payload);
}

export async function deleteFaq(id: string): Promise<void> {
  const response = await apiClient.delete(`${GROUP}/faqs/${id}`, {
    throwHttpErrors: false,
  });

  await readBackofficeJson<unknown>(
    response,
    'No se pudo eliminar la pregunta frecuente.',
    'No tienes permisos para eliminar preguntas frecuentes.',
  );
}

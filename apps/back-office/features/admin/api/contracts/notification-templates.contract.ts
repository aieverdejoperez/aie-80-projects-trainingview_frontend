import { apiClient } from '@shared/api';
import { z } from 'zod';

export const NotificationTemplateNotificationTypeSchema = z.enum([
  'emailValidation',
  'passwordRecovery',
]);
export type NotificationTemplateNotificationType = z.infer<
  typeof NotificationTemplateNotificationTypeSchema
>;

export const NotificationTemplateTypeSchema = z
  .object({
    notificationType: NotificationTemplateNotificationTypeSchema,
    label: z.string(),
    availablePlaceholders: z.array(z.string()),
  })
  .strict();
export type NotificationTemplateType = z.infer<typeof NotificationTemplateTypeSchema>;

export const NotificationTemplateTranslationSchema = z
  .object({
    locale: z.string(),
    subject: z.string(),
    body: z.string(),
  })
  .strict();
export type NotificationTemplateTranslation = z.infer<typeof NotificationTemplateTranslationSchema>;

export const NotificationTemplateSchema = z
  .object({
    id: z.string().uuid(),
    notificationType: NotificationTemplateNotificationTypeSchema,
    subject: z.string().min(1).max(200),
    body: z.string().min(1).max(4000),
    translations: z.array(NotificationTemplateTranslationSchema),
    availablePlaceholders: z.array(z.string()),
  })
  .strict();
export type NotificationTemplate = z.infer<typeof NotificationTemplateSchema>;

export const NotificationTemplateSaveBodySchema = z
  .object({
    subject: z.string().min(1).max(200),
    body: z.string().min(1).max(4000),
    translations: z.array(NotificationTemplateTranslationSchema).optional(),
  })
  .strict();
export type NotificationTemplateSaveBody = z.infer<typeof NotificationTemplateSaveBodySchema>;

const NotificationTemplateApiErrorSchema = z
  .object({
    errorCode: z.string().optional(),
    errorMessage: z.string().optional(),
    message: z.string().optional(),
    title: z.string().optional(),
    detail: z.string().optional(),
    status: z.number().optional(),
  })
  .passthrough();

export type NotificationTemplateApiError = Error & {
  code?: string;
  status?: number;
  details?: unknown;
};

function extractNotificationTemplateErrorMessage(
  payload: unknown,
  fallbackMessage: string,
  notificationType?: NotificationTemplateNotificationType,
): string {
  const parsed = NotificationTemplateApiErrorSchema.safeParse(payload);
  if (!parsed.success) {
    return fallbackMessage;
  }

  const body = parsed.data;
  if (body.errorCode === 'notification_template_not_found') {
    return `No existe una plantilla guardada para ${formatNotificationTemplateType(
      notificationType,
    )} en este backend.`;
  }

  if (body.errorCode === 'notification_type_not_supported') {
    return 'El tipo de notificación no está soportado por este backend.';
  }

  return (
    body.errorMessage?.trim() ||
    body.detail?.trim() ||
    body.message?.trim() ||
    body.title?.trim() ||
    (body.errorCode ? `Error: ${body.errorCode}` : '') ||
    fallbackMessage
  );
}

function createNotificationTemplateApiError(
  payload: unknown,
  status: number,
  fallbackMessage: string,
  notificationType?: NotificationTemplateNotificationType,
): NotificationTemplateApiError {
  const parsed = NotificationTemplateApiErrorSchema.safeParse(payload);
  const body = parsed.success ? parsed.data : undefined;
  const code =
    body?.errorCode?.trim() ||
    (typeof body?.status === 'number' ? `http_${body.status}` : `http_${status}`);

  const message =
    code === 'notification_template_not_found'
      ? `No existe una plantilla guardada para ${formatNotificationTemplateType(
          notificationType,
        )} en este backend.`
      : extractNotificationTemplateErrorMessage(payload, fallbackMessage, notificationType);

  const error = new Error(message) as NotificationTemplateApiError;
  error.code = code;
  error.status = status;
  error.details = parsed.success ? parsed.data : payload;
  return error;
}

export function isNotificationTemplateNotFoundError(
  error: unknown,
): error is NotificationTemplateApiError {
  return (
    error instanceof Error &&
    (error as NotificationTemplateApiError).status === 400 &&
    (error as NotificationTemplateApiError).code === 'notification_template_not_found'
  );
}

export async function fetchNotificationTemplateTypes(): Promise<NotificationTemplateType[]> {
  const response = await apiClient.get('backoffice/notifications/templates/types', {
    throwHttpErrors: false,
  });
  const payload = await response.json().catch(() => undefined);

  if (!response.ok) {
    throw createNotificationTemplateApiError(
      payload,
      response.status,
      'No se pudo cargar el catálogo de plantillas de notificación.',
    );
  }

  return z.array(NotificationTemplateTypeSchema).parse(payload);
}

export async function fetchNotificationTemplate(
  notificationType: NotificationTemplateNotificationType,
): Promise<NotificationTemplate> {
  const response = await apiClient.get(
    `backoffice/notifications/templates/${encodeURIComponent(notificationType)}`,
    {
      throwHttpErrors: false,
    },
  );
  const payload = await response.json().catch(() => undefined);

  if (!response.ok) {
    throw createNotificationTemplateApiError(
      payload,
      response.status,
      'No se pudo cargar la plantilla desde el backend.',
      notificationType,
    );
  }

  return NotificationTemplateSchema.parse(payload);
}

export async function saveNotificationTemplate(
  notificationType: NotificationTemplateNotificationType,
  body: NotificationTemplateSaveBody,
): Promise<NotificationTemplate> {
  const response = await apiClient.put(
    `backoffice/notifications/templates/${encodeURIComponent(notificationType)}`,
    {
      json: NotificationTemplateSaveBodySchema.parse(body),
      throwHttpErrors: false,
    },
  );
  const payload = await response.json().catch(() => undefined);

  if (!response.ok) {
    throw createNotificationTemplateApiError(
      payload,
      response.status,
      'No se pudo guardar la plantilla.',
      notificationType,
    );
  }

  return NotificationTemplateSchema.parse(payload);
}

function formatNotificationTemplateType(
  notificationType?: NotificationTemplateNotificationType,
): string {
  switch (notificationType) {
    case 'emailValidation':
      return 'email validation';
    case 'passwordRecovery':
      return 'password recovery';
    default:
      return 'la plantilla de notificación';
  }
}

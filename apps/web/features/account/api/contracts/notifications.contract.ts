// API contract — Notificaciones (R049). Preferencias por categoría × canal.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. `.strict()`, casing único, mock alineado.
//
// FE-first, transport-mock: GET/PATCH users/me/notifications NO existe en el backend
// (verificado read-only). El mock MSW + fixture SON la spec ejecutable. Casing snake_case.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const NotifChannelSchema = z
  .object({
    push: z.boolean(),
    email: z.boolean(),
    sms: z.boolean(),
  })
  .strict();
export type NotifChannel = z.infer<typeof NotifChannelSchema>;

export const NotifPreferencesSchema = z
  .object({
    workout_reminders: NotifChannelSchema,
    social_interactions: NotifChannelSchema,
    coach_messages: NotifChannelSchema,
    marketing: NotifChannelSchema,
    security_alerts: NotifChannelSchema,
    product_updates: NotifChannelSchema,
  })
  .strict();
export type NotifPreferences = z.infer<typeof NotifPreferencesSchema>;

export const NotifPreferencesUpdateSchema = NotifPreferencesSchema.partial();
export type NotifPreferencesUpdate = z.infer<typeof NotifPreferencesUpdateSchema>;

export async function getNotifPreferences(): Promise<NotifPreferences> {
  const response = await apiClient.get('users/me/notifications').json();
  return NotifPreferencesSchema.parse(response);
}

export async function updateNotifPreferences(
  body: NotifPreferencesUpdate,
): Promise<NotifPreferences> {
  const parsed = NotifPreferencesUpdateSchema.parse(body);
  const response = await apiClient.patch('users/me/notifications', { json: parsed }).json();
  return NotifPreferencesSchema.parse(response);
}

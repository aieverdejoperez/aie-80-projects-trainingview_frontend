// API contract — Notificaciones (R049). Preferencias por categoría × canal.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const NotifChannelSchema = z.object({
  push: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
});
export type NotifChannel = z.infer<typeof NotifChannelSchema>;

export const NotifPreferencesSchema = z.object({
  workout_reminders: NotifChannelSchema,
  social_interactions: NotifChannelSchema,
  coach_messages: NotifChannelSchema,
  marketing: NotifChannelSchema,
  security_alerts: NotifChannelSchema,
  product_updates: NotifChannelSchema,
});
export type NotifPreferences = z.infer<typeof NotifPreferencesSchema>;

export async function getNotifPreferences(): Promise<NotifPreferences> {
  const response = await apiClient.get('users/me/notifications').json();
  return NotifPreferencesSchema.parse(response);
}

export async function updateNotifPreferences(
  body: Partial<NotifPreferences>,
): Promise<NotifPreferences> {
  const response = await apiClient.patch('users/me/notifications', { json: body }).json();
  return NotifPreferencesSchema.parse(response);
}

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const InAppNotificationSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().min(1),
  group: z.string().min(1),
  sportCode: z.string().nullable().default(null),
  icon: z.string().nullable().default(null),
  isRead: z.boolean(),
  createdAt: z.string(),
});
export type InAppNotification = z.infer<typeof InAppNotificationSchema>;

export const NotificationsResponseSchema = z.array(InAppNotificationSchema);
export type NotificationsResponse = z.infer<typeof NotificationsResponseSchema>;

export async function getMyNotifications(): Promise<NotificationsResponse> {
  const response = await apiClient.get('users/me/in-app-notifications').json();
  return NotificationsResponseSchema.parse(response);
}

export async function markNotificationsAsRead(notificationId: string | null): Promise<void> {
  await apiClient.patch('users/me/in-app-notifications/read', {
    json: { notificationId },
  });
}

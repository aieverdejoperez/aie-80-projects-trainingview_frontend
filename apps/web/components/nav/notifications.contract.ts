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
  /**
   * Id de la entidad a la que se refiere la notificacion (el reto, la sesion…).
   *
   * ─────────────────────────────────────────────────────────────────────────────
   * POR QUE SE AÑADE, Y QUE HAY QUE PEDIR AL BACKEND
   *
   * Sin esto, una notificacion que dice «Club Ciclista Palma ha lanzado un reto» no puede
   * llevarte A ESE reto: lo mas que se podia hacer era mandar a la lista y que lo buscaras
   * a mano, que es hacerle trabajo a quien lee lo que la notificacion ya sabia.
   *
   * `InAppNotificationDto` (`InAppNotificationsEndpoints.cs:7-16`) tiene NUEVE campos y
   * ninguno es un destino. Ademas los dos endpoints son stubs `TV-TODO` —el `GET` devuelve
   * `Array.Empty<>()`— y NI SIQUIERA estan mapeados en `Program.cs`, asi que hoy sirve MSW
   * en todas partes. Cuando se implementen de verdad, este campo tiene que venir. Peticion
   * escrita en `PLAN-Y-ENCARGOS.md` §3.
   *
   * `.nullable().default(null)`: una notificacion que no apunta a nada —un comunicado— es
   * legitima, y el dia que el backend lo mande, esto sigue valiendo sin tocar nada.
   */
  entityId: z.string().nullable().default(null),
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

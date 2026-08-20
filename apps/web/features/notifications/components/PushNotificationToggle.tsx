'use client';

import { Button, Text } from '@/shared/ui';
import { usePushNotifications } from '../usePushNotifications';

export function PushNotificationToggle() {
  const { isSubscribed, subscribe, loading, error } = usePushNotifications();

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/30 p-5">
      <div className="flex flex-col gap-1">
        <Text as="h3" size="sm" weight="semibold" tone="strong">
          Notificaciones Push en Dispositivo Móvil
        </Text>
        <Text as="p" size="xs" tone="muted">
          Recibe alertas instantáneas en tu teléfono móvil incluso cuando la aplicación esté en
          segundo plano o cerrada.
        </Text>
      </div>

      {error && (
        <Text as="p" size="xs" tone="danger">
          {error.message || 'Error al intentar suscribirse a las notificaciones.'}
        </Text>
      )}

      <div className="pt-2">
        <Button
          eventId="settings.notifications.update"
          size="sm"
          variant={isSubscribed ? 'secondary' : 'primary'}
          loading={loading}
          disabled={isSubscribed}
          onClick={async () => {
            try {
              await subscribe();
            } catch {
              // Error is already set in the hook state and displayed above.
            }
          }}
        >
          {isSubscribed
            ? 'Notificaciones Push Activadas ✓'
            : 'Habilitar Notificaciones en este Dispositivo'}
        </Button>
      </div>
    </div>
  );
}

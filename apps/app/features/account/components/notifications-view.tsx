'use client';

// figma-frame: /settings/notifications
// notifications-view.tsx — visual PURO de settings/notifications. Recibe
// NotificationsViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { Button, Checkbox, Spinner, Text } from '@/shared/ui';
import type {
  NotifCategoryKey,
  NotifChannelKey,
  NotificationsViewProps,
} from './notifications-view-props';

const CATEGORY_LABEL: Record<NotifCategoryKey, string> = {
  workout_reminders: 'Recordatorios de entrenamiento',
  social_interactions: 'Interacciones sociales',
  coach_messages: 'Mensajes del entrenador',
  marketing: 'Marketing y novedades',
  security_alerts: 'Alertas de seguridad',
  product_updates: 'Novedades de producto',
};

const CHANNELS: { key: NotifChannelKey; label: string }[] = [
  { key: 'push', label: 'Push' },
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
];

const CATEGORY_ORDER: NotifCategoryKey[] = [
  'workout_reminders',
  'social_interactions',
  'coach_messages',
  'marketing',
  'security_alerts',
  'product_updates',
];

export function NotificationsView({
  preferences,
  loading,
  error,
  saving,
  dirty,
  onToggle,
  onSave,
}: NotificationsViewProps) {
  return (
    <div data-page-id="PAGE-R049-Notifs" data-figma-frame="R049" className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Notificaciones"
        frameId="R049"
        description="Elige cómo quieres que te avisemos en cada canal: push, email y SMS."
        actions={
          <Button
            eventId="settings.notifications.save"
            size="sm"
            loading={saving}
            disabled={!dirty || loading || error}
            onClick={onSave}
          >
            Guardar
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" aria-label="Cargando notificaciones" />
        </div>
      ) : error || !preferences ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar tus preferencias de notificación. Reintenta en unos segundos.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[color:var(--color-border)]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]">
                <th className="px-4 py-3">
                  <Text
                    as="span"
                    size="xs"
                    weight="semibold"
                    tone="faint"
                    className="uppercase tracking-widest"
                  >
                    Categoría
                  </Text>
                </th>
                {CHANNELS.map((channel) => (
                  <th key={channel.key} className="px-4 py-3 text-center">
                    <Text
                      as="span"
                      size="xs"
                      weight="semibold"
                      tone="faint"
                      className="uppercase tracking-widest"
                    >
                      {channel.label}
                    </Text>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CATEGORY_ORDER.map((category) => (
                <tr
                  key={category}
                  className="border-b border-[color:var(--color-border-soft)] last:border-b-0"
                >
                  <td className="px-4 py-3.5">
                    <Text as="span" size="sm" weight="medium" tone="strong">
                      {CATEGORY_LABEL[category]}
                    </Text>
                  </td>
                  {CHANNELS.map((channel) => (
                    <td key={channel.key} className="px-4 py-3.5 text-center">
                      <Checkbox
                        checked={preferences[category][channel.key]}
                        aria-label={`${CATEGORY_LABEL[category]} · ${channel.label}`}
                        onChange={(e) => onToggle(category, channel.key, e.target.checked)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

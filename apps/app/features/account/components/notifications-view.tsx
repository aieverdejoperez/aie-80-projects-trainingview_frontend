'use client';

// figma-frame: /settings/notifications
// notifications-view.tsx — visual PURO de settings/notifications. Recibe
// NotificationsViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { Button, Checkbox, Spinner, Text } from '@/shared/ui';
import type {
  NotifCategoryKey,
  NotifChannelKey,
  NotificationsViewProps,
} from './notifications-view-props';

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
  const t = useDict(ACCOUNT_DICTIONARIES).notifications;

  const CATEGORY_LABEL: Record<NotifCategoryKey, string> = {
    workout_reminders: t.category_workout_reminders,
    social_interactions: t.category_social_interactions,
    coach_messages: t.category_coach_messages,
    marketing: t.category_marketing,
    security_alerts: t.category_security_alerts,
    product_updates: t.category_product_updates,
  };

  const CHANNELS: { key: NotifChannelKey; label: string }[] = [
    { key: 'push', label: t.channel_push },
    { key: 'email', label: t.channel_email },
    { key: 'sms', label: t.channel_sms },
  ];

  return (
    <div data-page-id="PAGE-R049-Notifs" data-figma-frame="R049" className="flex flex-col gap-6">
      <SettingsSectionHeader
        title={t.section_title}
        frameId="R049"
        description={t.section_description}
        actions={
          <Button
            eventId="settings.notifications.save"
            size="sm"
            loading={saving}
            disabled={!dirty || loading || error}
            onClick={onSave}
          >
            {t.save}
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" aria-label={t.loading} />
        </div>
      ) : error || !preferences ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.load_error}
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
                    {t.column_category}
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

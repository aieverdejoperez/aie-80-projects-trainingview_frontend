'use client';

// figma-frame: /settings/integrations
// integrations-view.tsx — visual PURO de settings/integrations. Recibe
// IntegrationsViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Card, CardBody, Icon, Pill, Text } from '@/shared/ui';
import type { Integration } from '../api/contracts/integrations.contract';
import type { IntegrationsViewProps } from './integrations-view-props';

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function IntegrationsView({
  integrations,
  loading,
  error,
  pendingProvider,
  onConnect,
  onDisconnect,
}: IntegrationsViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).integrations;

  const PROVIDER_LABEL: Record<Integration['provider'], string> = {
    garmin: t.provider_garmin,
    strava: t.provider_strava,
    apple_health: t.provider_apple_health,
    google_fit: t.provider_google_fit,
    polar: t.provider_polar,
    wahoo: t.provider_wahoo,
  };

  return (
    <div
      data-page-id="PAGE-R050-Integrations"
      data-figma-frame="R050"
      className="flex flex-col gap-6"
    >
      <SettingsSectionHeader
        title={t.section_title}
        frameId="R050"
        description={t.section_description}
      />

      {loading ? (
        <AutoSkeleton variant="list" items={4} />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.load_error}
        </div>
      ) : integrations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.empty}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {integrations.map((integration) => {
            const lastSync = formatDate(integration.lastSyncAt);
            return (
              <li key={integration.provider}>
                <Card>
                  <CardBody className="flex items-center gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                      <Icon name="plug" size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                          {PROVIDER_LABEL[integration.provider]}
                        </Text>
                        <Pill
                          tone={integration.connected ? 'success' : 'neutral'}
                          variant="outline"
                        >
                          {integration.connected ? t.status_connected : t.status_disconnected}
                        </Pill>
                      </div>
                      <Text as="span" size="xs" tone="muted" className="mt-0.5 block truncate">
                        {integration.connected
                          ? lastSync
                            ? `${t.last_sync_prefix} ${lastSync}`
                            : t.connected_no_sync
                          : !integration.available
                            ? 'No disponible temporalmente'
                            : t.not_connected_hint}
                      </Text>
                    </div>
                    {integration.connected ? (
                      <Button
                        eventId="settings.integrations.disconnect"
                        eventProps={{ provider: integration.provider }}
                        variant="ghost"
                        size="sm"
                        loading={pendingProvider === integration.provider}
                        onClick={() => onDisconnect(integration)}
                      >
                        {t.disconnect}
                      </Button>
                    ) : (
                      <Button
                        eventId="settings.integrations.connect"
                        eventProps={{ provider: integration.provider }}
                        size="sm"
                        disabled={!integration.available}
                        loading={pendingProvider === integration.provider}
                        onClick={() => onConnect(integration)}
                      >
                        {t.connect}
                      </Button>
                    )}
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

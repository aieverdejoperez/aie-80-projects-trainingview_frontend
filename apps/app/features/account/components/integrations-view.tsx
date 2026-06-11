'use client';

// figma-frame: /settings/integrations
// integrations-view.tsx — visual PURO de settings/integrations. Recibe
// IntegrationsViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { Button, Card, CardBody, Icon, Pill, Spinner, Text } from '@/shared/ui';
import type { Integration } from '../api/contracts/integrations.contract';
import type { IntegrationsViewProps } from './integrations-view-props';

const PROVIDER_LABEL: Record<Integration['provider'], string> = {
  garmin: 'Garmin Connect',
  strava: 'Strava',
  apple_health: 'Apple Health',
  google_fit: 'Google Fit',
  polar: 'Polar Flow',
  wahoo: 'Wahoo',
};

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function IntegrationsView({
  integrations,
  loading,
  error,
  pendingProvider,
  onConnect,
  onDisconnect,
}: IntegrationsViewProps) {
  return (
    <div
      data-page-id="PAGE-R050-Integrations"
      data-figma-frame="R050"
      className="flex flex-col gap-6"
    >
      <SettingsSectionHeader
        title="Integraciones"
        frameId="R050"
        description="Conecta tus plataformas para sincronizar actividades y métricas automáticamente."
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" aria-label="Cargando integraciones" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar las integraciones. Reintenta en unos segundos.
        </div>
      ) : integrations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No hay integraciones disponibles.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {integrations.map((integration) => {
            const lastSync = formatDate(integration.last_sync_at);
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
                          {integration.connected ? 'Conectado' : 'Sin conectar'}
                        </Pill>
                      </div>
                      <Text as="span" size="xs" tone="muted" className="mt-0.5 block truncate">
                        {integration.connected
                          ? lastSync
                            ? `Última sincronización: ${lastSync}`
                            : 'Conectado'
                          : 'Vincula tu cuenta para sincronizar.'}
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
                        Desconectar
                      </Button>
                    ) : (
                      <Button
                        eventId="settings.integrations.connect"
                        eventProps={{ provider: integration.provider }}
                        size="sm"
                        loading={pendingProvider === integration.provider}
                        onClick={() => onConnect(integration)}
                      >
                        Conectar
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

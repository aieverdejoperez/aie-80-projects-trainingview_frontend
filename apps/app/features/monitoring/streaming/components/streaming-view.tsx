'use client';

// figma-frame: R022
// streaming-view.tsx — visual PURO de monitoring/streaming. Recibe StreamingViewProps;
// NO importa api/ (B8, salvo tipos). v0 estructura-antes-de-mockup: Laurent refina
// contra el contrato. El botón "Conectar" emite el evento monitoring.streaming.connect.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { StreamingViewProps } from './streaming-view-props';

export function StreamingView({
  config,
  loading,
  error,
  connecting,
  onConnect,
}: StreamingViewProps) {
  const available = config?.available ?? false;

  return (
    <div data-page-id="PAGE-R022-streaming" data-figma-frame="R022" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Monitoring
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R022
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Streaming
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Retransmite tu sesión en directo con seguimiento y comentarios del coach.
        </p>
      </header>

      {loading ? (
        <div className="h-[148px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudo cargar la configuración de streaming. Reintenta en unos segundos.
        </div>
      ) : (
        <Card>
          <CardBody className="gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                <Icon name="stream" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-[color:var(--color-text)]">
                    {available ? 'Streaming disponible' : 'Streaming no disponible'}
                  </span>
                  <Pill tone={available ? 'success' : 'neutral'} variant="outline">
                    {available ? 'Listo' : 'Inactivo'}
                  </Pill>
                </div>
                <p className="mt-1 text-[13px] text-[color:var(--color-text-muted)]">
                  {available
                    ? config?.provider
                      ? `Proveedor conectado: ${config.provider}.`
                      : 'Conéctate para empezar a retransmitir tu sesión en directo.'
                    : 'Configura un proveedor de streaming para habilitar la retransmisión.'}
                </p>
              </div>
            </div>
            {available ? (
              <div className="flex justify-end">
                <Button
                  eventId="monitoring.streaming.connect"
                  eventProps={config?.provider ? { provider: config.provider } : undefined}
                  size="sm"
                  loading={connecting}
                  onClick={onConnect}
                >
                  Conectar
                </Button>
              </div>
            ) : null}
          </CardBody>
        </Card>
      )}
    </div>
  );
}

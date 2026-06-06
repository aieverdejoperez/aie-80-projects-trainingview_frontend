'use client';

// figma-frame: R020
// test-view.tsx — visual PURO de monitoring/test. Recibe TestViewProps; NO importa
// api/ (B8, salvo tipos). v0 estructura-antes-de-mockup: Laurent refina contra el
// contrato. Cada acción "Iniciar" emite el evento monitoring.test.start.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { TestViewProps } from './test-view-props';

export function TestView({ protocols, loading, error, startingId, onStart }: TestViewProps) {
  return (
    <div data-page-id="PAGE-R020-test" data-figma-frame="R020" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Monitoring
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R020
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Tests y protocolos
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Protocolos de laboratorio: VO2max, FTP, lactato y tests escalonados.
        </p>
      </header>

      {loading ? (
        <ProtocolsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar los protocolos. Reintenta en unos segundos.
        </div>
      ) : protocols.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no hay protocolos disponibles.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {protocols.map((protocol) => (
            <li key={protocol.id}>
              <Card>
                <CardBody className="gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                      <Icon name="test" size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text)]">
                          {protocol.name}
                        </span>
                        <Pill tone="neutral" variant="outline">
                          {protocol.sport}
                        </Pill>
                      </div>
                      <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                        {protocol.description}
                      </p>
                      <span className="mt-1 block text-[12px] text-[color:var(--color-text-faint)]">
                        Duración aprox. {protocol.durationMin} min
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      eventId="monitoring.test.start"
                      eventProps={{ sport: protocol.sport }}
                      size="sm"
                      loading={startingId === protocol.id}
                      onClick={() => onStart(protocol)}
                    >
                      Iniciar
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProtocolsSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[128px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}

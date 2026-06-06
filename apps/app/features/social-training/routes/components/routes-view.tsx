'use client';

// figma-frame: R025
// routes-view.tsx — visual PURO de social-training/routes. Recibe RoutesViewProps; NO
// importa runtime de api/ (B8). v0 estructura-antes-de-mockup: Laurent refina contra
// el contrato. Tipos del contrato permitidos vía `import type`.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { RouteSurface } from '../api/contracts/routes.contract';
import type { RoutesViewProps } from './routes-view-props';

const SURFACE_LABEL: Record<RouteSurface, string> = {
  road: 'Asfalto',
  trail: 'Trail',
  mixed: 'Mixto',
};

/** metros → distancia legible (km con 1 decimal, o m si <1 km). */
function formatDistance(distanceM: number): string {
  if (distanceM < 1000) return `${Math.round(distanceM)} m`;
  return `${(distanceM / 1000).toFixed(1)} km`;
}

/** metros de desnivel → legible (entero + "D+"). */
function formatElevation(elevationGainM: number): string {
  return `${Math.round(elevationGainM)} m D+`;
}

export function RoutesView({
  routes,
  loading,
  error,
  pendingId,
  onSave,
  onUnsave,
}: RoutesViewProps) {
  return (
    <div data-page-id="PAGE-R025-Routes" data-figma-frame="R025" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Social Training
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R025
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Rutas
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Trazados compartidos por la comunidad. Guarda los que quieras repetir.
        </p>
      </header>

      {loading ? (
        <RoutesSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar las rutas. Reintenta en unos segundos.
        </div>
      ) : routes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no hay rutas compartidas.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {routes.map((route) => (
            <li key={route.id}>
              <Card>
                <CardBody className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                    <Icon name="route" size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text)]">
                        {route.name}
                      </span>
                      {route.surface ? (
                        <Pill tone="neutral" variant="outline">
                          {SURFACE_LABEL[route.surface]}
                        </Pill>
                      ) : null}
                    </div>
                    <div className="mt-0.5 truncate text-[12.5px] text-[color:var(--color-text-muted)]">
                      {formatDistance(route.distanceM)} · {formatElevation(route.elevationGainM)}
                    </div>
                  </div>
                  {route.savedByMe ? (
                    <Button
                      eventId="social.routes.save"
                      eventProps={{ sport: route.sport, action: 'unsave' }}
                      variant="ghost"
                      size="sm"
                      loading={pendingId === route.id}
                      onClick={() => onUnsave(route)}
                    >
                      Quitar
                    </Button>
                  ) : (
                    <Button
                      eventId="social.routes.save"
                      eventProps={{ sport: route.sport, action: 'save' }}
                      size="sm"
                      loading={pendingId === route.id}
                      onClick={() => onSave(route)}
                    >
                      Guardar
                    </Button>
                  )}
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RoutesSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[84px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}

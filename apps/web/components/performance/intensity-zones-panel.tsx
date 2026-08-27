'use client';

import { usePerformanceZonesProfileQuery } from '@/features/performance/api/queries';
import type { SportCode } from '@/features/onboarding/api/contracts';
import { Alert, Spinner } from '@/shared/ui';

export function IntensityZonesPanel({
  sport,
  availableSports,
}: { sport: SportCode; availableSports: SportCode[] }) {
  const { data, isLoading, isError, refetch } = usePerformanceZonesProfileQuery('me', sport);

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Alert tone="danger" title="Error al cargar zonas">
        <span className="flex flex-wrap items-center gap-3">
          <span>No se pudo cargar el perfil de zonas SIKU.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-md border border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/10 px-3 py-1.5 text-xs font-semibold text-[color:var(--color-danger)] hover:bg-[color:var(--color-danger)] hover:text-[color:var(--color-surface)]"
          >
            Reintentar
          </button>
        </span>
      </Alert>
    );
  }

  const bands = data.topological_bands;

  return (
    <section className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
      <header className="border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-4 py-3">
        <h3 className="text-sm font-semibold text-[color:var(--color-text-strong)]">
          Zonas Fisiológicas SIKU
        </h3>
        <p className="text-xs text-[color:var(--color-text-muted)]">
          Modelo de {bands.length} fases derivadas de tus hitos fisiológicos
        </p>
      </header>
      {bands.length === 0 ? (
        <div className="p-8 text-center text-sm text-[color:var(--color-text-muted)]">
          No hay bandas topológicas calculadas.
        </div>
      ) : (
        <div className="flex flex-col">
          {bands.map((band) => (
            <div
              key={band.id}
              className="flex items-center gap-4 border-b border-[color:var(--color-border-soft)] px-4 py-3 last:border-0"
            >
              <span
                className="inline-flex w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] py-1 text-xs font-black text-[color:var(--color-on-zone)]"
                style={{ backgroundColor: band.color_token }}
              >
                {band.id}
              </span>
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {band.label}
                </span>
                {band.description && (
                  <span className="text-xs text-[color:var(--color-text-muted)]">
                    {band.description}
                  </span>
                )}
              </div>
              <div className="text-right font-mono text-sm font-bold tabular-nums text-[color:var(--color-text-strong)]">
                {band.value_min !== null ? band.value_min : '0'} -{' '}
                {band.value_max !== null ? band.value_max : '∞'}
                <span className="ml-1 text-xs font-normal text-[color:var(--color-text-muted)]">
                  {band.unit}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

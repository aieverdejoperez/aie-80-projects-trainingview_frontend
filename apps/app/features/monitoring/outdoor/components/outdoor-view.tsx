'use client';

// figma-frame: R018
// outdoor-view.tsx — visual PURO de monitoring/outdoor. Recibe OutdoorViewProps; NO
// importa api/ (B8, salvo tipos). v0 estructura-antes-de-mockup: Laurent refina contra
// el contrato. Solo display (sin acciones → sin eventId).

import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { OutdoorViewProps } from './outdoor-view-props';

function formatElapsed(totalSec: number): string {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = Math.floor(totalSec % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatPace(paceMinKm: number): string {
  const m = Math.floor(paceMinKm);
  const s = Math.round((paceMinKm - m) * 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function OutdoorView({ live, loading, error }: OutdoorViewProps) {
  return (
    <div data-page-id="PAGE-R018-outdoor" data-figma-frame="R018" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Monitoring
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R018
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Outdoor
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          GPS, mapas y métricas en tiempo real de tu sesión al aire libre.
        </p>
      </header>

      {loading ? (
        <MetricsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudo cargar la sesión en vivo. Reintenta en unos segundos.
        </div>
      ) : live === null ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
            <Icon name="outdoor" size={22} />
          </span>
          <div className="text-[15px] font-semibold text-[color:var(--color-text)]">
            Sin sesión activa
          </div>
          <p className="max-w-sm text-[13px] text-[color:var(--color-text-muted)]">
            Inicia una actividad outdoor desde tu dispositivo para ver las métricas en directo.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Pill tone="success" variant="outline">
              En directo
            </Pill>
            {live.sessionId ? (
              <span className="font-mono text-[11px] text-[color:var(--color-text-faint)]">
                {live.sessionId}
              </span>
            ) : null}
          </div>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <MetricCard label="Tiempo" value={formatElapsed(live.metrics.elapsedSec)} />
            <MetricCard
              label="Distancia"
              value={(live.metrics.distanceM / 1000).toFixed(2)}
              unit="km"
            />
            {typeof live.metrics.hr === 'number' ? (
              <MetricCard label="Frecuencia cardíaca" value={String(live.metrics.hr)} unit="ppm" />
            ) : null}
            {typeof live.metrics.paceMinKm === 'number' ? (
              <MetricCard label="Ritmo" value={formatPace(live.metrics.paceMinKm)} unit="/km" />
            ) : null}
            {typeof live.metrics.speedKmh === 'number' ? (
              <MetricCard label="Velocidad" value={live.metrics.speedKmh.toFixed(1)} unit="km/h" />
            ) : null}
            {typeof live.metrics.powerW === 'number' ? (
              <MetricCard label="Potencia" value={String(live.metrics.powerW)} unit="W" />
            ) : null}
          </ul>
          {live.metrics.gps ? (
            <Card>
              <CardBody className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                  <Icon name="outdoor" size={18} />
                </span>
                <span className="font-mono text-[12.5px] text-[color:var(--color-text-muted)]">
                  {live.metrics.gps.lat.toFixed(5)}, {live.metrics.gps.lng.toFixed(5)}
                </span>
              </CardBody>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <li>
      <Card>
        <CardBody className="gap-1">
          <span className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
            {label}
          </span>
          <span className="text-[26px] font-semibold leading-none tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            {value}
            {unit ? (
              <span className="ml-1 text-[13px] font-medium text-[color:var(--color-text-muted)]">
                {unit}
              </span>
            ) : null}
          </span>
        </CardBody>
      </Card>
    </li>
  );
}

function MetricsSkeleton() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li
          key={i}
          className="h-[84px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}

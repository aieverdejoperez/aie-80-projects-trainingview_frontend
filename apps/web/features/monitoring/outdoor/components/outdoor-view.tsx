'use client';

// figma-frame: /monitoring/outdoor
// outdoor-view.tsx — visual PURO de monitoring/outdoor. Recibe OutdoorViewProps; NO
// importa api/ (B8, salvo tipos). v0 estructura-antes-de-mockup: Laurent refina contra
// el contrato. Solo display (sin acciones → sin eventId).

import { MONITORING_DICTIONARIES } from '@/lib/i18n/dictionaries/monitoring';
import { useDict } from '@/lib/i18n/provider';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { KpiStrip } from '@/shared/ui';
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
  const t = useDict(MONITORING_DICTIONARIES);
  return (
    <div data-page-id="PAGE-R018-outdoor" data-figma-frame="R018" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Monitoring
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R018
          </span>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          Outdoor
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">
          GPS, mapas y métricas en tiempo real de tu sesión al aire libre.
        </p>
      </header>

      {loading ? (
        <MetricsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudo cargar la sesión en vivo. Reintenta en unos segundos.
        </div>
      ) : live === null ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
            <Icon name="outdoor" size={22} />
          </span>
          <div className="text-md font-semibold text-[color:var(--color-text)]">
            Sin sesión activa
          </div>
          <p className="max-w-sm text-sm text-[color:var(--color-text-muted)]">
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
              <span className="font-mono text-2xs text-[color:var(--color-text-faint)]">
                {live.sessionId}
              </span>
            ) : null}
          </div>
          {/* Las métricas en vivo. ERA una tarjeta por métrica —borde, fondo y sombra propios,
              `md:grid-cols-3`—, y eso las pesaba igual que un objeto accionable cuando aquí no
              se puede hacer nada con ellas. Y el número de tarjetas depende de lo que mande el
              dispositivo (ritmo, velocidad y potencia son opcionales): con cuatro salía una
              fila de tres y otra de una, estirada a un tercio de pantalla. La banda reparte lo
              que haya y desliza si no cabe. Era código IDÉNTICO al de indoor, y ahora las dos
              pantallas comparten la pieza en vez de la copia. */}
          <KpiStrip
            ariaLabel="Métricas en directo"
            items={[
              {
                key: 'time',
                label: t.metric_time,
                value: formatElapsed(live.metrics.elapsedSec),
              },
              {
                key: 'distance',
                label: t.metric_distance,
                value: (live.metrics.distanceM / 1000).toFixed(2),
                unit: 'km',
              },
              ...(typeof live.metrics.hr === 'number'
                ? [
                    {
                      key: 'hr',
                      label: t.metric_heart_rate,
                      value: String(live.metrics.hr),
                      unit: 'ppm',
                    },
                  ]
                : []),
              ...(typeof live.metrics.paceMinKm === 'number'
                ? [
                    {
                      key: 'pace',
                      label: t.metric_pace,
                      value: formatPace(live.metrics.paceMinKm),
                      unit: t.unit_pace,
                    },
                  ]
                : []),
              ...(typeof live.metrics.speedKmh === 'number'
                ? [
                    {
                      key: 'speed',
                      label: t.metric_speed,
                      value: live.metrics.speedKmh.toFixed(1),
                      unit: 'km/h',
                    },
                  ]
                : []),
              ...(typeof live.metrics.powerW === 'number'
                ? [
                    {
                      key: 'power',
                      label: t.metric_power,
                      value: String(live.metrics.powerW),
                      unit: 'W',
                    },
                  ]
                : []),
            ]}
          />
          {live.metrics.gps ? (
            <Card>
              <CardBody className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                  <Icon name="outdoor" size={18} />
                </span>
                <span className="font-mono text-xs text-[color:var(--color-text-muted)]">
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

/** El esqueleto imita AHORA la banda —una caja, no seis tarjetas—, que es lo que aparece
 *  cuando llegan los datos. Un esqueleto con otra forma que el contenido produce un salto de
 *  maquetación en cada carga. */
function MetricsSkeleton() {
  return (
    <div className="h-[58px] animate-pulse rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)]" />
  );
}

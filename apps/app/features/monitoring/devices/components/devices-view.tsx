'use client';

// figma-frame: R021
// devices-view.tsx — visual PURO de monitoring/devices. Recibe DevicesViewProps; NO
// importa api/ (B8). v0 estructura-antes-de-mockup: Laurent refina contra el contrato.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { MonitoringDevice } from '../api/contracts/devices.contract';
import type { DevicesViewProps } from './devices-view-props';

const TYPE_LABEL: Record<MonitoringDevice['type'], string> = {
  watch: 'Reloj',
  hr_strap: 'Banda FC',
  power_meter: 'Potenciómetro',
  trainer: 'Rodillo',
  bike_computer: 'Ciclocomputador',
};

export function DevicesView({
  devices,
  loading,
  error,
  pendingId,
  onConnect,
  onDisconnect,
}: DevicesViewProps) {
  return (
    <div data-page-id="PAGE-R021-devices" data-figma-frame="R021" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Monitoring
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R021
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Dispositivos
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Conecta tus wearables y sensores. Garmin, Polar, Wahoo, Apple Health.
        </p>
      </header>

      {loading ? (
        <DevicesSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar los dispositivos. Reintenta en unos segundos.
        </div>
      ) : devices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no tienes dispositivos vinculados.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {devices.map((device) => (
            <li key={device.id}>
              <Card>
                <CardBody className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                    <Icon name="perf" size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text)]">
                        {device.name}
                      </span>
                      <Pill tone={device.connected ? 'success' : 'neutral'} variant="outline">
                        {device.connected ? 'Conectado' : 'Desconectado'}
                      </Pill>
                    </div>
                    <div className="mt-0.5 truncate text-[12.5px] text-[color:var(--color-text-muted)]">
                      {device.brand} · {TYPE_LABEL[device.type]}
                      {typeof device.batteryPct === 'number' ? ` · ${device.batteryPct}%` : ''}
                    </div>
                  </div>
                  {device.connected ? (
                    <Button
                      eventId="monitoring.devices.disconnect"
                      eventProps={{ type: device.type }}
                      variant="ghost"
                      size="sm"
                      loading={pendingId === device.id}
                      onClick={() => onDisconnect(device)}
                    >
                      Desconectar
                    </Button>
                  ) : (
                    <Button
                      eventId="monitoring.devices.connect"
                      eventProps={{ type: device.type }}
                      size="sm"
                      loading={pendingId === device.id}
                      onClick={() => onConnect(device)}
                    >
                      Conectar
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

function DevicesSkeleton() {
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

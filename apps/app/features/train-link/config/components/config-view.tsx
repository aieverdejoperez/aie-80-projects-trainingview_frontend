'use client';

// figma-frame: /train-link/config
// config-view.tsx — visual PURO de train-link/config (ajustes del coach). Form con
// valores planos in / callbacks out. Recibe ConfigViewProps; NO importa api/ (B8).
// v0 estructura-antes-de-mockup.

import { Button, Card, CardBody, Checkbox, Input, Label, Text } from '@/shared/ui';
import type { ConfigViewProps } from './config-view-props';

export function ConfigView({
  acceptingClients,
  hourlyRate,
  currency,
  sports,
  autoAcceptProposals,
  loading,
  error,
  saving,
  onAcceptingClientsChange,
  onHourlyRateChange,
  onSportsChange,
  onAutoAcceptProposalsChange,
  onSave,
}: ConfigViewProps) {
  return (
    <div data-page-id="PAGE-R041-config" data-figma-frame="R041" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Train-Link
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R041
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong">
          Configuración
        </Text>
        <Text size="sm" tone="muted">
          Disponibilidad, tarifa por hora y preferencias de tu marketplace de coaching.
        </Text>
      </header>

      {loading ? (
        <div className="h-[320px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudo cargar la configuración. Reintenta en unos segundos.
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
        >
          <Card>
            <CardBody className="flex items-start gap-3">
              <Checkbox
                id="tl-config-accepting"
                checked={acceptingClients}
                onChange={(e) => onAcceptingClientsChange(e.target.checked)}
                className="mt-0.5"
              />
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="tl-config-accepting">Aceptar nuevos clientes</Label>
                <Text size="xs" tone="muted">
                  Tu perfil aparece en la red de coaches cuando está activo.
                </Text>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-col gap-2">
              <Label htmlFor="tl-config-rate">Tarifa por hora ({currency})</Label>
              <Input
                id="tl-config-rate"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={hourlyRate}
                onChange={(e) => onHourlyRateChange(e.target.value)}
                placeholder="0.00"
              />
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-col gap-2">
              <Label htmlFor="tl-config-sports">Deportes</Label>
              <Input
                id="tl-config-sports"
                value={sports}
                onChange={(e) => onSportsChange(e.target.value)}
                placeholder="ciclismo, running, natación"
              />
              <Text size="xs" tone="muted">
                Separa los deportes por comas.
              </Text>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex items-start gap-3">
              <Checkbox
                id="tl-config-autoaccept"
                checked={autoAcceptProposals}
                onChange={(e) => onAutoAcceptProposalsChange(e.target.checked)}
                className="mt-0.5"
              />
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="tl-config-autoaccept">Aceptar propuestas automáticamente</Label>
                <Text size="xs" tone="muted">
                  Las propuestas entrantes se aceptan sin revisión manual.
                </Text>
              </div>
            </CardBody>
          </Card>

          <div className="flex justify-end">
            <Button eventId="trainlink.config.save" type="submit" loading={saving}>
              Guardar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

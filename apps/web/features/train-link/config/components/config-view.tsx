'use client';

// figma-frame: /train-link/config
// config-view.tsx — visual PURO de train-link/config (ajustes del coach). Form con
// valores planos in / callbacks out. Recibe ConfigViewProps; NO importa api/ (B8).
// v0 estructura-antes-de-mockup.

import { TRAIN_LINK_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/train-link';
import { useDict } from '@/lib/i18n/provider';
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
  const t = useDict(TRAIN_LINK_DICTIONARIES);
  return (
    <div data-page-id="PAGE-R041-config" data-figma-frame="R041" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            {t.brand}
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R041
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong">
          {t.config.title}
        </Text>
        <Text size="sm" tone="muted">
          {t.config.subtitle}
        </Text>
      </header>

      {loading ? (
        <div className="h-[320px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.config.error}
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
                <Label htmlFor="tl-config-accepting">{t.config.accepting_label}</Label>
                <Text size="xs" tone="muted">
                  {t.config.accepting_hint}
                </Text>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="flex flex-col gap-2">
              <Label htmlFor="tl-config-rate">
                {tInterpolate(t.config.rate_label, { currency })}
              </Label>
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
              <Label htmlFor="tl-config-sports">{t.config.sports_label}</Label>
              <Input
                id="tl-config-sports"
                value={sports}
                onChange={(e) => onSportsChange(e.target.value)}
                placeholder={t.config.sports_placeholder}
              />
              <Text size="xs" tone="muted">
                {t.config.sports_hint}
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
                <Label htmlFor="tl-config-autoaccept">{t.config.autoaccept_label}</Label>
                <Text size="xs" tone="muted">
                  {t.config.autoaccept_hint}
                </Text>
              </div>
            </CardBody>
          </Card>

          <div className="flex justify-end">
            <Button eventId="trainlink.config.save" type="submit" loading={saving}>
              {t.config.save}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

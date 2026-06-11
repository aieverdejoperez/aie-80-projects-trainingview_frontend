'use client';
// figma-frame: /onboarding/preferences

// StepPreferenciasView — presentación pura del Step 6 (Preferencias, FINAL).
//
// Combina: C050 frecuencia + duración · C051 disponibilidad · C060 salud consent ·
// C070 integraciones · C091 SIKU tono. Recibe estado + handlers desde el container.
// NO importa de api/ (regla B8); tipos type-only permitidos. Textos del diccionario.
//
// Migrado 1:1 de components/onboarding/step-preferencias.tsx (TV-526, split view/container).

import { Alert } from '@/components/ui/alert';
import type { IntegrationProvider, SessionDuration } from '@/features/onboarding/api/contracts';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/shared/utils/cn';
import { Apple, Cable, Check, ChevronRight, Heart, ShieldCheck, Sparkles } from 'lucide-react';

import type { IntegrationStatus, StepPreferenciasViewProps } from './step-preferencias-view-props';
import { WizardShell } from './wizard-shell';

export type { StepPreferenciasViewProps } from './step-preferencias-view-props';

const DURATIONS: ReadonlyArray<SessionDuration> = ['30', '45', '60', '90', '120', '150', '180+'];
const SLOT_KEYS = ['morning', 'midday', 'evening'] as const;
type SlotKey = (typeof SLOT_KEYS)[number];

export function StepPreferenciasView(props: StepPreferenciasViewProps) {
  const {
    weekly,
    duration,
    matrix,
    integrations,
    healthConsent,
    sikuTone,
    saving,
    errorMessage,
    onWeeklyChange,
    onDurationChange,
    onToggleSlot,
    onConnect,
    onHealthConsentChange,
    onSikuToneChange,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES);

  return (
    <WizardShell
      pageId="PAGE-R004.C050-onboarding-preferencias"
      figmaFrame="R004.C050"
      step="preferencias"
      canProceed={!saving}
      saving={saving}
      onNext={onNext}
      nextLabel={t.shell.finish}
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
          {t.preferencias.title}
        </h1>
        <p className="text-base leading-normal text-[color:var(--color-text-muted)]">
          {t.preferencias.subtitle}
        </p>
      </header>

      {/* Frecuencia semanal slider */}
      <section className="mb-7" data-component-id="CMP-R004.C050-OBR-FrequencySlider">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
            {t.preferencias.sessions_label}
          </span>
          <span className="font-mono text-base font-bold text-[color:var(--color-text-strong)]">
            {weekly}{' '}
            {weekly === 1
              ? t.preferencias.sessions_unit_singular
              : t.preferencias.sessions_unit_plural}
          </span>
        </div>
        <input
          type="range"
          min={1}
          max={7}
          step={1}
          value={weekly}
          onChange={(e) => onWeeklyChange(Number(e.target.value))}
          className="w-full accent-[color:var(--color-primary)]"
          aria-label={t.preferencias.sessions_label}
        />
        <div className="mt-1 flex justify-between font-mono text-2xs text-[color:var(--color-text-faint)]">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </section>

      {/* Duración media */}
      <section className="mb-7">
        <p className="mb-2 text-xs font-semibold text-[color:var(--color-text-strong)]">
          {t.preferencias.duration_label}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DURATIONS.map((d) => {
            const active = duration === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onDurationChange(d)}
                aria-pressed={active}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                  active
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)]/55',
                )}
              >
                {t.preferencias.duration_options[d]}
              </button>
            );
          })}
        </div>
      </section>

      {/* Disponibilidad horaria */}
      <section
        className="mb-7"
        data-component-id="CMP-R004.C051-OBR-AvailabilityGrid"
        data-figma-frame="R004.C051"
      >
        <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
          {t.preferencias.availability_eyebrow}
        </p>
        <p className="mt-1 mb-3 text-xs leading-normal text-[color:var(--color-text-muted)]">
          {t.preferencias.availability_help}
        </p>
        <div className="grid grid-cols-[80px_repeat(7,1fr)] gap-1 overflow-x-auto rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2">
          <span aria-hidden="true" />
          {t.preferencias.availability_days.map((d) => (
            <span
              key={d}
              className="text-center font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]"
            >
              {d}
            </span>
          ))}
          {SLOT_KEYS.map((slot) => (
            <RowSlot
              key={slot}
              label={
                slot === 'morning'
                  ? t.preferencias.availability_slots_morning
                  : slot === 'midday'
                    ? t.preferencias.availability_slots_midday
                    : t.preferencias.availability_slots_evening
              }
              days={t.preferencias.availability_days.length}
              hour={slot === 'morning' ? 9 : slot === 'midday' ? 14 : 19}
              matrix={matrix}
              onToggle={(day) => onToggleSlot(day, slot)}
            />
          ))}
        </div>
      </section>

      {/* Integraciones (R004.C070) */}
      <section className="mb-7">
        <p className="mb-3 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
          {t.preferencias.integrations_eyebrow}
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <IntegrationCard
            provider="garmin"
            icon={Cable}
            title={t.preferencias.integrations_garmin_title}
            body={t.preferencias.integrations_garmin_body}
            status={integrations.garmin}
            connectLabel={t.preferencias.integrations_connect}
            connectingLabel={t.preferencias.integrations_connecting}
            connectedLabel={t.preferencias.integrations_connected}
            onConnect={() => onConnect('garmin')}
          />
          <IntegrationCard
            provider="strava"
            icon={Cable}
            title={t.preferencias.integrations_strava_title}
            body={t.preferencias.integrations_strava_body}
            status={integrations.strava}
            connectLabel={t.preferencias.integrations_connect}
            connectingLabel={t.preferencias.integrations_connecting}
            connectedLabel={t.preferencias.integrations_connected}
            onConnect={() => onConnect('strava')}
          />
          <IntegrationCard
            provider="apple_health"
            icon={Apple}
            title={t.preferencias.integrations_apple_title}
            body={t.preferencias.integrations_apple_body}
            status={integrations.apple_health}
            connectLabel={t.preferencias.integrations_connect}
            connectingLabel={t.preferencias.integrations_connecting}
            connectedLabel={t.preferencias.integrations_connected}
            onConnect={() => onConnect('apple_health')}
            disabled
          />
        </div>
      </section>

      {/* Salud disclaimer + consent (R004.C060) */}
      <section
        className="mb-7"
        data-component-id="CMP-R004.C060-OBR-HealthConsent"
        data-figma-frame="R004.C060"
      >
        <p className="mb-3 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
          {t.preferencias.health_eyebrow}
        </p>
        <label className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 transition hover:border-[color:var(--color-primary)]/55 cursor-pointer">
          <span
            className={cn(
              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition',
              healthConsent
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
            )}
          >
            {healthConsent && <Check size={12} strokeWidth={3} aria-hidden="true" />}
          </span>
          <input
            type="checkbox"
            checked={healthConsent}
            onChange={(e) => onHealthConsentChange(e.target.checked)}
            className="sr-only"
          />
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-[color:var(--color-text-strong)]">
              <Heart size={13} className="text-[color:var(--color-danger)]" aria-hidden="true" />
              {t.preferencias.health_consent_label}
            </span>
            <span className="text-xs leading-normal text-[color:var(--color-text-muted)]">
              {t.preferencias.health_consent_body}
            </span>
          </div>
          <ShieldCheck
            size={14}
            className="ml-auto mt-0.5 text-[color:var(--color-text-muted)]"
            aria-hidden="true"
          />
        </label>
      </section>

      {/* SIKU tono (R004.C091) */}
      <section data-component-id="CMP-R004.C091-OBR-SikuTone" data-figma-frame="R004.C091">
        <p className="mb-3 flex items-center gap-1.5 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-accent)]">
          <Sparkles size={11} aria-hidden="true" />
          {t.preferencias.siku_eyebrow}
        </p>
        <p className="mb-2 text-xs font-semibold text-[color:var(--color-text-strong)]">
          {t.preferencias.siku_tone_label}
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(
            Object.keys(t.preferencias.siku_tone_options) as Array<'friendly' | 'pro' | 'strict'>
          ).map((tone) => {
            const active = sikuTone === tone;
            return (
              <button
                key={tone}
                type="button"
                onClick={() => onSikuToneChange(tone)}
                aria-pressed={active}
                className={cn(
                  'rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] px-3 py-2.5 text-left text-xs font-semibold transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]',
                  active
                    ? 'border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]'
                    : 'border-[color:var(--color-border)] text-[color:var(--color-text)] hover:border-[color:var(--color-accent)]/55',
                )}
              >
                {t.preferencias.siku_tone_options[tone]}
              </button>
            );
          })}
        </div>
      </section>
    </WizardShell>
  );
}

interface RowSlotProps {
  label: string;
  days: number;
  hour: number;
  matrix: Record<string, boolean>;
  onToggle: (day: number) => void;
}

function RowSlot({ label, days, hour, matrix, onToggle }: RowSlotProps) {
  return (
    <>
      <span className="self-center text-2xs font-medium text-[color:var(--color-text-muted)]">
        {label}
      </span>
      {Array.from({ length: days }).map((_, day) => {
        const active = matrix[`${day}-${hour}`];
        return (
          <button
            key={day}
            type="button"
            onClick={() => onToggle(day)}
            aria-pressed={!!active}
            aria-label={`${label} día ${day + 1}`}
            className={cn(
              'h-7 rounded-[var(--radius-sm)] border transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
              active
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)]'
                : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] hover:border-[color:var(--color-primary)]/55 hover:bg-[color:var(--color-primary-soft)]/45',
            )}
          />
        );
      })}
    </>
  );
}

interface IntegrationCardProps {
  provider: IntegrationProvider;
  icon: typeof Cable;
  title: string;
  body: string;
  status: IntegrationStatus;
  connectLabel: string;
  connectingLabel: string;
  connectedLabel: string;
  onConnect: () => void;
  disabled?: boolean;
}

function IntegrationCard({
  provider,
  icon: Icon,
  title,
  body,
  status,
  connectLabel,
  connectingLabel,
  connectedLabel,
  onConnect,
  disabled,
}: IntegrationCardProps) {
  const isConnected = status === 'connected';
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-[var(--radius-lg)] border bg-[color:var(--color-surface)] p-3.5 transition',
        isConnected
          ? 'border-[color:var(--color-accent)] shadow-[var(--shadow-sm)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-primary)]/55',
      )}
      data-component-id={`CMP-R004.C070-OBR-IntegrationCard-${provider}`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]"
          aria-hidden="true"
        >
          <Icon size={15} />
        </span>
        <span className="flex-1 text-sm font-semibold text-[color:var(--color-text-strong)]">
          {title}
        </span>
        {isConnected && (
          <Check size={15} className="text-[color:var(--color-accent)]" aria-hidden="true" />
        )}
      </div>
      <p className="text-xs leading-normal text-[color:var(--color-text-muted)]">{body}</p>
      <button
        type="button"
        onClick={onConnect}
        disabled={status === 'connecting' || disabled}
        className={cn(
          'mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-semibold transition',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
          isConnected
            ? 'border border-[color:var(--color-accent)] bg-[color:var(--color-surface)] text-[color:var(--color-accent)]'
            : 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[color:var(--color-primary-deep)]',
          (status === 'connecting' || disabled) && 'opacity-60',
        )}
      >
        {status === 'connecting' ? connectingLabel : isConnected ? connectedLabel : connectLabel}
        {!isConnected && status !== 'connecting' && <ChevronRight size={12} aria-hidden="true" />}
      </button>
    </div>
  );
}

'use client';

import { Alert } from '@/components/ui/alert';
import {
  type IntegrationProvider,
  PreferenciasStepSchema,
  type SessionDuration,
  completeOnboarding,
  saveOnboardingStep,
  startIntegrationOAuth,
} from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Apple, Cable, Check, ChevronRight, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { WizardShell } from './wizard-shell';

// CMP-R004.C050-OBR-Preferencias — Step 6 (final). Combina UIUX:
// - C050 Frecuencia semanal (slider 1-7)
// - C051 Disponibilidad horaria (grid 7×3 mañana/mediodía/tarde)
// - C060 Salud disclaimer + consent
// - C070 Integraciones hub (Garmin/Strava/Apple Health)
// - C091 SIKU tono preferencias
// Al pulsar "Finalizar configuración" → POST /onboarding/complete → /inicio.
//
// Skills: /ui-ux-pro-max + /frontend-design + /multi-agent-task-orchestrator + /impeccable.

type IntegrationStatus = 'idle' | 'connecting' | 'connected';

const DURATIONS: ReadonlyArray<SessionDuration> = ['30', '45', '60', '90', '120', '150', '180+'];
const SLOT_KEYS = ['morning', 'midday', 'evening'] as const;
type SlotKey = (typeof SLOT_KEYS)[number];

export function StepPreferencias() {
  const router = useRouter();
  const t = useDict(ONBOARDING_DICTIONARIES);
  const draft = useOnboardingStore((s) => s.responses.preferencias);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const resetOnboarding = useOnboardingStore((s) => s.reset);

  const [weekly, setWeekly] = useState<number>(draft?.weekly_sessions ?? 3);
  const [duration, setDuration] = useState<SessionDuration>(draft?.session_duration ?? '60');
  const [matrix, setMatrix] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    if (draft?.availability) {
      for (const slot of draft.availability) {
        m[`${slot.day}-${slot.hour}`] = true;
      }
    } else {
      // Default: tarde (17h) Lun-Vie + mañana (9h) Sáb-Dom
      for (let d = 0; d < 5; d++) m[`${d}-19`] = true;
      m['5-9'] = true;
      m['6-10'] = true;
    }
    return m;
  });
  const [integrations, setIntegrations] = useState<{
    garmin: IntegrationStatus;
    strava: IntegrationStatus;
    apple_health: IntegrationStatus;
  }>(() => ({
    garmin: draft?.integrations?.garmin ? 'connected' : 'idle',
    strava: draft?.integrations?.strava ? 'connected' : 'idle',
    apple_health: draft?.integrations?.apple_health ? 'connected' : 'idle',
  }));
  const [healthConsent, setHealthConsent] = useState<boolean>(
    draft?.health?.consent_given ?? false,
  );
  const [sikuTone, setSikuTone] = useState<'friendly' | 'pro' | 'strict'>(
    draft?.siku_tone ?? 'friendly',
  );
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function toggleSlot(day: number, slot: SlotKey) {
    const hour = slot === 'morning' ? 9 : slot === 'midday' ? 14 : 19;
    const key = `${day}-${hour}`;
    const next = { ...matrix, [key]: !matrix[key] };
    setMatrix(next);
    patchStep('preferencias', {
      availability: Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => {
          const [d, h] = k.split('-').map(Number) as [number, number];
          return { day: d, hour: h };
        }),
    });
  }

  async function handleConnect(provider: IntegrationProvider) {
    setIntegrations((p) => ({ ...p, [provider]: 'connecting' }));
    setErrorMessage(null);
    try {
      // Mock OAuth — backend real abriría popup. Aquí simulamos delay 800ms.
      await startIntegrationOAuth({ provider, return_to: ROUTES.onboarding.preferences() });
      await new Promise((r) => setTimeout(r, 700));
      const next = { ...integrations, [provider]: 'connected' as IntegrationStatus };
      setIntegrations(next);
      patchStep('preferencias', {
        integrations: {
          garmin: next.garmin === 'connected',
          strava: next.strava === 'connected',
          apple_health: next.apple_health === 'connected',
        },
      });
    } catch (error) {
      setIntegrations((p) => ({ ...p, [provider]: 'idle' }));
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido conectar la integración. Inténtalo de nuevo.',
      );
    }
  }

  async function handleNext(): Promise<boolean> {
    setSaving(true);
    setErrorMessage(null);
    try {
      const availability = Object.entries(matrix)
        .filter(([, v]) => v)
        .map(([k]) => {
          const [d, h] = k.split('-').map(Number) as [number, number];
          return { day: d, hour: h };
        });

      const payload = PreferenciasStepSchema.safeParse({
        weekly_sessions: weekly,
        session_duration: duration,
        availability,
        integrations: {
          garmin: integrations.garmin === 'connected',
          strava: integrations.strava === 'connected',
          apple_health: integrations.apple_health === 'connected',
        },
        health: { consent_given: healthConsent },
        siku_tone: sikuTone,
      });
      if (!payload.success) return false;
      await saveOnboardingStep({ step: 'preferencias', data: payload.data });
      saveStep('preferencias', payload.data);
      // Último paso del wizard → POST /onboarding/complete y redirect a Dashboard.
      // RN-01-041: tras completar onboarding, push a /inicio con flag de bienvenida tour.
      const result = await completeOnboarding();
      const target = result.redirect_to ?? ROUTES.app.home();
      resetOnboarding();
      router.push(`${target}?onboarding_completed=1`);
      router.refresh();
      return false; // evita doble navegación: WizardShell no debe push (no hay next).
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido completar el onboarding. Inténtalo de nuevo.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <WizardShell
      pageId="PAGE-R004.C050-onboarding-preferencias"
      figmaFrame="R004.C050"
      step="preferencias"
      canProceed={!saving}
      saving={saving}
      onNext={handleNext}
      nextLabel={t.shell.finish}
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {t.preferencias.title}
        </h1>
        <p className="text-[14px] leading-[1.5] text-[color:var(--color-text-muted)]">
          {t.preferencias.subtitle}
        </p>
      </header>

      {/* Frecuencia semanal slider */}
      <section className="mb-7" data-component-id="CMP-R004.C050-OBR-FrequencySlider">
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
            {t.preferencias.sessions_label}
          </span>
          <span className="font-mono text-[14px] font-bold text-[color:var(--color-primary)]">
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
          onChange={(e) => {
            const v = Number(e.target.value);
            setWeekly(v);
            patchStep('preferencias', { weekly_sessions: v });
          }}
          className="w-full accent-[color:var(--color-primary)]"
          aria-label={t.preferencias.sessions_label}
        />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-[color:var(--color-text-faint)]">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      </section>

      {/* Duración media */}
      <section className="mb-7">
        <p className="mb-2 text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
          {t.preferencias.duration_label}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {DURATIONS.map((d) => {
            const active = duration === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDuration(d);
                  patchStep('preferencias', { session_duration: d });
                }}
                aria-pressed={active}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[12px] font-semibold transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                  active
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white'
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
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
          {t.preferencias.availability_eyebrow}
        </p>
        <p className="mt-1 mb-3 text-[12.5px] leading-[1.45] text-[color:var(--color-text-muted)]">
          {t.preferencias.availability_help}
        </p>
        <div className="grid grid-cols-[80px_repeat(7,1fr)] gap-1 overflow-x-auto rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2">
          <span aria-hidden="true" />
          {t.preferencias.availability_days.map((d) => (
            <span
              key={d}
              className="text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-muted)]"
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
              onToggle={(day) => toggleSlot(day, slot)}
            />
          ))}
        </div>
      </section>

      {/* Integraciones (R004.C070) */}
      <section className="mb-7">
        <p className="mb-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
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
            onConnect={() => handleConnect('garmin')}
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
            onConnect={() => handleConnect('strava')}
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
            onConnect={() => handleConnect('apple_health')}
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
        <p className="mb-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
          {t.preferencias.health_eyebrow}
        </p>
        <label className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 transition hover:border-[color:var(--color-primary)]/55 cursor-pointer">
          <span
            className={cn(
              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition',
              healthConsent
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
            )}
          >
            {healthConsent && <Check size={12} strokeWidth={3} aria-hidden="true" />}
          </span>
          <input
            type="checkbox"
            checked={healthConsent}
            onChange={(e) => {
              setHealthConsent(e.target.checked);
              patchStep('preferencias', { health: { consent_given: e.target.checked } });
            }}
            className="sr-only"
          />
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[color:var(--color-text-strong)]">
              <Heart size={13} className="text-[color:var(--color-danger)]" aria-hidden="true" />
              {t.preferencias.health_consent_label}
            </span>
            <span className="text-[11.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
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
        <p className="mb-3 flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
          <Sparkles size={11} aria-hidden="true" />
          {t.preferencias.siku_eyebrow}
        </p>
        <p className="mb-2 text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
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
                onClick={() => {
                  setSikuTone(tone);
                  patchStep('preferencias', { siku_tone: tone });
                }}
                aria-pressed={active}
                className={cn(
                  'rounded-[var(--radius-md)] border bg-[color:var(--color-surface)] px-3 py-2.5 text-left text-[12.5px] font-semibold transition',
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
      <span className="self-center text-[11px] font-medium text-[color:var(--color-text-muted)]">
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
        <span className="flex-1 text-[13px] font-semibold text-[color:var(--color-text-strong)]">
          {title}
        </span>
        {isConnected && (
          <Check size={15} className="text-[color:var(--color-accent)]" aria-hidden="true" />
        )}
      </div>
      <p className="text-[11.5px] leading-[1.45] text-[color:var(--color-text-muted)]">{body}</p>
      <button
        type="button"
        onClick={onConnect}
        disabled={status === 'connecting' || disabled}
        className={cn(
          'mt-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-[var(--radius-md)] px-3 text-[12.5px] font-semibold transition',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
          isConnected
            ? 'border border-[color:var(--color-accent)] bg-[color:var(--color-surface)] text-[color:var(--color-accent)]'
            : 'bg-[color:var(--color-primary)] text-white hover:bg-[color:var(--color-primary-deep)]',
          (status === 'connecting' || disabled) && 'opacity-60',
        )}
      >
        {status === 'connecting' ? connectingLabel : isConnected ? connectedLabel : connectLabel}
        {!isConnected && status !== 'connecting' && <ChevronRight size={12} aria-hidden="true" />}
      </button>
    </div>
  );
}

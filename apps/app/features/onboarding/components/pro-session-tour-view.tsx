'use client';
// figma-frame: R005.C008

// ProSessionTourView — R005.C008 Tour de una sesión. Preview NO interactivo del
// editor SIKU AI: tarjeta con bloques warmup/principal/cooldown + mini-chart de
// la pirámide, fila de métricas, acciones de ejemplo, nota y 3 features del editor.
// Pantalla informativa (no persiste). Visual puro: tokens + primitivas, copy del
// diccionario i18n (pro.session_tour). NO api/ (B8).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Alert } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { Copy, Gauge, LayoutTemplate, Sparkles, UserPlus } from 'lucide-react';
import type { ReactNode } from 'react';

import type { ProSessionTourViewProps } from './pro-session-tour-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProSessionTourViewProps } from './pro-session-tour-view-props';

// Alturas (px) de las barras de la pirámide 6×400m del frame (Figma C008).
const PYRAMID_BARS = [34, 46, 58, 58, 46, 34];
const FEATURE_ICONS = [Gauge, Sparkles, LayoutTemplate] as const;

export function ProSessionTourView(props: ProSessionTourViewProps) {
  const { onBack, onSkip, onNext } = props;
  const t = useDict(ONBOARDING_DICTIONARIES).pro.session_tour;

  return (
    <ProWizardShell
      pageId="PAGE-R005.C008-onboarding-pro-session-tour"
      figmaFrame="R005.C008"
      progressStep={7}
      onBack={onBack}
      onSkip={onSkip}
      onNext={onNext}
      contentClassName="flex flex-col items-center gap-6 max-w-[1120px]"
    >
      <header className="flex flex-col items-center gap-1.5 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-[15px] text-[var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {/* Preview card */}
      <div className="flex w-full flex-col gap-5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] px-7 py-6">
        <div className="flex items-center justify-between gap-3">
          <p className="font-[family-name:var(--font-display)] text-[15px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
            {t.session_name}
          </p>
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--color-text-strong)]">
              <span
                className="size-[7px] rounded-full bg-[var(--color-primary)]"
                aria-hidden="true"
              />
              {t.saved_badge}
            </span>
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-4 py-2 text-[13px] font-semibold text-[var(--color-surface)]">
              {t.assign_btn}
            </span>
          </div>
        </div>

        {/* Segmentos */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TourSegment label={t.warmup_label} value={t.warmup_value} desc={t.warmup_desc} />
          <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-[18px]">
            <p className="text-[11px] font-semibold tracking-[0.5px] text-[var(--color-text-muted)]">
              {t.main_label}
            </p>
            <p className="font-[family-name:var(--font-display)] text-[22px] font-[number:var(--text-display-hero-weight)] text-[var(--color-text-strong)]">
              {t.main_value}
            </p>
            <p className="text-[13px] text-[var(--color-text-muted)]">{t.main_desc}</p>
            <div className="mt-1 flex items-end gap-1.5" aria-hidden="true">
              {PYRAMID_BARS.map((h, i) => (
                <span
                  key={`${h}-${i}`}
                  className="w-7 rounded-[var(--radius-sm)] bg-[var(--color-primary)]"
                  style={{ height: `${h}px` }}
                />
              ))}
            </div>
          </div>
          <TourSegment label={t.cool_label} value={t.cool_value} desc={t.cool_desc} />
        </div>

        {/* Métricas */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] px-[22px] py-4">
          <Metric label={t.metrics.duration} value="45 min" />
          <Metric label={t.metrics.tss} value="72" />
          <Metric label={t.metrics.atl} value="+4.3" />
          <Metric label={t.metrics.zone} value="Z4 VO2" />
          <Metric label={t.metrics.sport} value="Running" />
          <Metric label={t.metrics.assignments} value="0" muted />
        </div>

        {/* Acciones */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <TourAction icon={<Copy size={17} aria-hidden="true" />} label={t.action_duplicate} />
          <span className="flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-[18px] py-3 text-sm font-semibold text-[var(--color-on-primary)]">
            <UserPlus size={17} aria-hidden="true" />
            {t.action_assign}
          </span>
          <TourAction icon={<Sparkles size={17} aria-hidden="true" />} label={t.action_siku} />
        </div>

        {/* Nota */}
        <Alert tone="info">{t.preview_note}</Alert>
      </div>

      {/* Features del editor */}
      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
        {t.features.map((feature, i) => {
          const Icon = FEATURE_ICONS[i] ?? Gauge;
          return (
            <div
              key={feature.title}
              className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[18px] py-4"
            >
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
                aria-hidden="true"
              >
                <Icon size={20} />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="font-[family-name:var(--font-display)] text-[13.5px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                  {feature.title}
                </p>
                <p className="text-[12px] text-[var(--color-text-muted)]">{feature.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ProWizardShell>
  );
}

function TourSegment({ label, value, desc }: { label: string; value: string; desc: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] p-[18px]">
      <p className="text-[11px] font-semibold tracking-[0.5px] text-[var(--color-text-muted)]">
        {label}
      </p>
      <p className="font-[family-name:var(--font-display)] text-[20px] font-[number:var(--text-display-hero-weight)] text-[var(--color-text-strong)]">
        {value}
      </p>
      <p className="text-[13px] text-[var(--color-text-muted)]">{desc}</p>
    </div>
  );
}

function Metric({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-[11px] tracking-[0.3px] text-[var(--color-text-muted)]">{label}</p>
      <p
        className={cn(
          'font-[family-name:var(--font-display)] text-base font-[number:var(--text-title-h1-weight)]',
          muted ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text-strong)]',
        )}
      >
        {value}
      </p>
    </div>
  );
}

function TourAction({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[18px] py-3 text-sm font-semibold text-[var(--color-text-strong)]">
      {icon}
      {label}
    </span>
  );
}

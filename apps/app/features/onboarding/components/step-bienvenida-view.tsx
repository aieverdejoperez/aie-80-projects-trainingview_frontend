'use client';
// figma-frame: R004.C001

// StepBienvenidaView — presentación pura del Step 1 (Bienvenida) del wizard atleta.
//
// Recibe headline + textos + value props + handlers desde el container.
// NO importa de api/ (regla B8). Usa primitivas @/shared/ui + tokens var(--*).
// Estado de UI puro permitido en el view: ninguno. El CTA propio reemplaza el footer.
//
// Migrado 1:1 de components/onboarding/step-bienvenida.tsx (TV-526, split view/container).

import { Link } from '@/lib/i18n/link';
import { Button } from '@/shared/ui';
import { ArrowRight, Sparkles } from 'lucide-react';

import type { StepBienvenidaViewProps } from './step-bienvenida-view-props';
import { ValueProp } from './value-prop';
import { WizardShell } from './wizard-shell';

export type { StepBienvenidaViewProps } from './step-bienvenida-view-props';

export function StepBienvenidaView(props: StepBienvenidaViewProps) {
  const {
    headline,
    eyebrow,
    subtitle,
    valueProps,
    ctaStartLabel,
    laterSettingsLabel,
    durationMicrocopy,
    laterSettingsHref,
    submitting,
    onStart,
  } = props;

  return (
    <WizardShell
      pageId="PAGE-R004.C001-onboarding-bienvenida"
      figmaFrame="R004.C001"
      step="bienvenida"
      canProceed={!submitting}
      onNext={() => {
        onStart();
        return false;
      }}
      hideFooter
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-full"
          style={{
            background: 'color-mix(in oklch, var(--color-accent) 16%, var(--color-surface))',
          }}
        >
          <Sparkles size={20} className="text-[color:var(--color-accent)]" aria-hidden="true" />
        </span>
        <p className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-accent)]">
          {eyebrow}
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none tracking-tight text-[color:var(--color-text-strong)] sm:text-4xl">
          {headline}
        </h1>
        <p className="max-w-[520px] text-base leading-normal text-[color:var(--color-text-muted)]">
          {subtitle}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {valueProps.map((vp, i) => (
          <ValueProp
            key={vp.title}
            icon={vp.icon}
            title={vp.title}
            body={vp.body}
            delay={(i + 1) as 1 | 2 | 3 | 4}
          />
        ))}
      </div>

      <div className="mt-8 flex flex-col items-center gap-3">
        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          eventId="onboarding.step.next"
          eventProps={{ step: 'bienvenida' }}
          loading={submitting}
          onClick={onStart}
          iconRight={!submitting ? <ArrowRight size={16} aria-hidden="true" /> : undefined}
          className="group max-w-[420px] rounded-[var(--radius-md)] shadow-[var(--shadow-cta)] normal-case tracking-normal"
          data-component-id="CMP-R004.C001-OBR-StartCTA"
        >
          {ctaStartLabel}
        </Button>
        <Link
          href={laterSettingsHref}
          className="text-sm font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          {laterSettingsLabel}
        </Link>
        <p className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
          {durationMicrocopy}
        </p>
      </div>
    </WizardShell>
  );
}

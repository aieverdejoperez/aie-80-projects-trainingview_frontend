'use client';

import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { ArrowRight, BarChart3, Brain, Cable, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { ValueProp } from './value-prop';
import { WizardShell } from './wizard-shell';

// CMP-R004.C001-OBR-Welcome — Step 1 Bienvenida. Sin footer estándar (CTA propio).
//
// Skills: /ui-ux-pro-max + /frontend-design + /brand-guidelines + /impeccable.

const VALUE_ICONS = [Brain, Cable, Users, BarChart3];

export function StepBienvenida() {
  const router = useLocalizedRouter();
  const t = useDict(ONBOARDING_DICTIONARIES);
  const goTo = useOnboardingStore((s) => s.goTo);
  const authEmail = useAuthStore((s) => s.email);
  const registerName = useRegisterStore((s) => s.username);
  const [submitting, setSubmitting] = useState(false);

  const greetingName = registerName?.split(' ')[0] ?? authEmail?.split('@')[0] ?? null;
  const headline = greetingName
    ? `Hola ${greetingName}, bienvenido a TrainingView`
    : t.bienvenida.title;

  function handleStart() {
    setSubmitting(true);
    goTo('perfil');
    router.push(ROUTES.onboarding.profile());
  }

  return (
    <WizardShell
      pageId="PAGE-R004.C001-onboarding-bienvenida"
      figmaFrame="R004.C001"
      step="bienvenida"
      canProceed={!submitting}
      onNext={() => {
        handleStart();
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
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-accent)]">
          {t.bienvenida.eyebrow}
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-[30px] font-bold leading-[1.08] tracking-[-0.02em] text-[color:var(--color-text-strong)] sm:text-[34px]">
          {headline}
        </h1>
        <p className="max-w-[520px] text-[14.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
          {t.bienvenida.subtitle}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {t.bienvenida.value_props.map((vp, i) => (
          <ValueProp
            key={vp.title}
            icon={VALUE_ICONS[i] ?? Sparkles}
            title={vp.title}
            body={vp.body}
            delay={(i + 1) as 1 | 2 | 3 | 4}
          />
        ))}
      </div>

      <div className="mt-8 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={handleStart}
          disabled={submitting}
          className={cn(
            'group inline-flex h-12 w-full max-w-[420px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[15px] font-semibold text-white shadow-[var(--shadow-cta)] transition',
            'hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
            'disabled:opacity-70',
          )}
          data-component-id="CMP-R004.C001-OBR-StartCTA"
        >
          {submitting ? t.shell.saving : t.bienvenida.cta_start}
          {!submitting && (
            <ArrowRight
              size={16}
              className="transition group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </button>
        <Link
          href={`${ROUTES.app.home()}?onboarding_skipped=1`}
          className="text-[13px] font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          {t.shell.later_settings}
        </Link>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
          {t.bienvenida.duration_microcopy}
        </p>
      </div>
    </WizardShell>
  );
}

'use client';

import { LocaleSwitcher } from '@/components/auth/locale-switcher';
import { Logo } from '@/components/ui/logo';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import {
  MANDATORY_STEPS,
  ONBOARDING_STEPS,
  STEP_INDEX,
  nextStepOf,
  prevStepOf,
  useOnboardingStore,
} from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/shared/utils/cn';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useMemo, useState } from 'react';

import type { OnboardingStep } from '../api/contracts';
import { SkipModal } from './skip-modal';
import { SkipStepWarningModal } from './skip-step-warning-modal';

// CMP-R004-OBR-WizardShell — shell canónico onboarding atleta. Focus Page (sin sidebar
// ni TopHeader app principal). Header propio 72px con logo + stepper compacto en el centro
// + locale switcher + link "Saltar por ahora" derecha. Footer fijo con botones Anterior/
// Siguiente + variante destructiva si el paso es mandatorio. Inspirado en Figma R004.C001.
//
// Presentacional shell — migrado de components/onboarding/wizard-shell.tsx (TV-526).
// Lo consumen los *-view de cada paso (envuelve su contenido). No es un *-view, así
// que puede leer el store/router del flujo (navegación entre pasos del wizard).

// El step-id (OnboardingStep) es identificador interno en español; el slug de la
// URL es inglés y sale del registro (routing-002). Mapeo id→builder, desacoplado.
const STEP_ROUTE: Record<OnboardingStep, string> = {
  bienvenida: ROUTES.onboarding.welcome(),
  perfil: ROUTES.onboarding.profile(),
  deportes: ROUTES.onboarding.sports(),
  nivel: ROUTES.onboarding.level(),
  objetivos: ROUTES.onboarding.goals(),
  preferencias: ROUTES.onboarding.preferences(),
};

interface WizardShellProps {
  /** PAGE-R004.Cnnn-… */
  pageId: string;
  /** Frame Figma exacto (R004.C001 / R004.C010 / etc) */
  figmaFrame: string;
  /** Step actual del wizard */
  step: OnboardingStep;
  /** Render del contenido del paso (children completos del card). */
  children: ReactNode;
  /** Habilita botón "Siguiente" — false bloquea avance (ej. campos perfil incompletos). */
  canProceed: boolean;
  /** Loading mientras se hace PUT /onboarding/step/{n}. */
  saving?: boolean;
  /** Handler que dispara la persistencia + avance. Si devuelve false, no navega. */
  onNext: () => Promise<boolean> | boolean;
  /** Override de label del botón Siguiente (paso final = "Finalizar configuración"). */
  nextLabel?: string;
  /** Si el paso es opcional, permite saltarlo individualmente. */
  showSkipStep?: boolean;
  /** Bienvenida no muestra footer estándar — usa CTA propio dentro del card. */
  hideFooter?: boolean;
}

export function WizardShell({
  pageId,
  figmaFrame,
  step,
  children,
  canProceed,
  saving = false,
  onNext,
  nextLabel,
  showSkipStep,
  hideFooter,
}: WizardShellProps) {
  const router = useRouter();
  const t = useDict(ONBOARDING_DICTIONARIES);
  const goTo = useOnboardingStore((s) => s.goTo);
  const skipStep = useOnboardingStore((s) => s.skipStep);
  const skipped = useOnboardingStore((s) => s.skipped_steps);

  const [skipWizardOpen, setSkipWizardOpen] = useState(false);
  const [skipStepOpen, setSkipStepOpen] = useState(false);

  useEffect(() => {
    goTo(step);
  }, [step, goTo]);

  const idx = STEP_INDEX[step];
  const isMandatory = MANDATORY_STEPS.includes(step);
  const prev = prevStepOf(step);
  const next = nextStepOf(step);
  const totalSteps = ONBOARDING_STEPS.length;

  const stepLabel = useMemo(
    () =>
      ONBOARDING_STEPS.map((s, i) => ({
        slug: s,
        label: t.steps[s],
        order: i,
        completed: i < idx,
        active: i === idx,
        skipped: skipped.includes(s),
      })),
    [idx, skipped, t.steps],
  );

  async function handleNext() {
    if (!canProceed || saving) return;
    const ok = await onNext();
    if (ok && next) router.push(STEP_ROUTE[next]);
  }

  function handleBack() {
    if (prev) router.push(STEP_ROUTE[prev]);
  }

  function handleSkipStepConfirm() {
    skipStep(step);
    setSkipStepOpen(false);
    if (next) router.push(STEP_ROUTE[next]);
  }

  return (
    <div
      data-page-id={pageId}
      className="flex min-h-screen flex-col"
      style={{
        background:
          'linear-gradient(180deg, var(--color-surface) 0%, var(--color-surface-muted) 100%)',
      }}
    >
      {/* HEADER 72px: logo · stepper centrado · locale switcher + skip-now */}
      <header
        className="flex h-[72px] items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/85 px-6 backdrop-blur-sm lg:px-12"
        data-component-id="CMP-R004-OBR-TopBar"
      >
        <Link
          href="/"
          aria-label="TrainingView"
          className="rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Logo variant="horizontal" tone="brand" size={28} />
        </Link>

        {/* Stepper desktop — oculto < md (los pasos se ven en stepper compact arriba del card) */}
        <nav
          className="hidden flex-1 items-center justify-center px-12 md:flex"
          aria-label={`Paso ${idx + 1} de ${totalSteps}`}
          data-component-id="CMP-R004-OBR-Stepper"
          role="navigation"
        >
          <ol className="flex w-full max-w-[640px] items-center gap-0">
            {stepLabel.map((s, i) => (
              <li key={s.slug} className="flex flex-1 items-center">
                <div className="flex flex-1 flex-col items-center gap-1">
                  <span
                    className={cn(
                      'flex h-3.5 w-3.5 items-center justify-center rounded-full transition',
                      s.active &&
                        'bg-[color:var(--color-primary)] ring-4 ring-[color:var(--color-primary)]/15',
                      s.completed && 'bg-[color:var(--color-accent)]',
                      !s.active &&
                        !s.completed &&
                        'bg-[color:var(--color-surface)] ring-1 ring-inset ring-[color:var(--color-border)]',
                    )}
                    aria-hidden="true"
                  />
                  <span
                    aria-current={s.active ? 'step' : undefined}
                    className={cn(
                      'hidden text-2xs font-medium tracking-normal transition lg:inline',
                      s.active && 'font-semibold text-[color:var(--color-text-strong)]',
                      s.completed && 'text-[color:var(--color-text-muted)]',
                      !s.active && !s.completed && 'text-[color:var(--color-text-faint)]',
                    )}
                  >
                    {s.label}
                  </span>
                </div>
                {i < stepLabel.length - 1 && (
                  <span
                    className={cn(
                      'h-[2px] w-8 shrink-0 rounded-full transition lg:w-12',
                      s.completed
                        ? 'bg-[color:var(--color-accent)]'
                        : 'bg-[color:var(--color-border)]',
                    )}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex items-center gap-3">
          <LocaleSwitcher />
          <button
            type="button"
            onClick={() => setSkipWizardOpen(true)}
            className="hidden rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] sm:inline-flex"
            data-component-id="CMP-R004-OBR-SkipNowLink"
          >
            {t.shell.skip_now}
          </button>
        </div>
      </header>

      {/* MOBILE STEPPER COMPACT — visible < md, debajo del header */}
      <div className="border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/70 px-4 py-3 md:hidden">
        <div className="flex items-center justify-between">
          <span className="text-2xs font-mono uppercase tracking-widest text-[color:var(--color-text-muted)]">
            Paso {idx + 1}/{totalSteps}
          </span>
          <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
            {t.steps[step]}
          </span>
        </div>
        <div className="mt-2 flex h-1 w-full gap-1">
          {ONBOARDING_STEPS.map((s, i) => (
            <span
              key={s}
              className={cn(
                'h-1 flex-1 rounded-full',
                i < idx && 'bg-[color:var(--color-accent)]',
                i === idx && 'bg-[color:var(--color-primary)]',
                i > idx && 'bg-[color:var(--color-border)]',
              )}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      {/* CONTENT — card centrada */}
      <main className="flex flex-1 items-start justify-center px-4 py-10 lg:py-14">
        <div
          className="tv-fade-up relative w-full max-w-[720px] rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-7 shadow-[var(--shadow-lg)] sm:p-10"
          data-component-id={`CMP-R004-OBR-Card-${step}`}
          data-figma-frame={figmaFrame}
        >
          {/* Pill obligatorio/opcional + step number — el pill solo aplica a steps de datos
              (perfil/deportes/nivel/objetivos/preferencias). En bienvenida es ruido visual. */}
          <div className="mb-5 flex items-center justify-between">
            <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-muted)]">
              {`0${idx + 1} · ${t.steps[step]}`}
            </span>
            {step !== 'bienvenida' && (
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-2xs font-semibold uppercase tracking-widest',
                  isMandatory
                    ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
                )}
              >
                {isMandatory ? t.shell.mandatory_badge : t.shell.optional_badge}
              </span>
            )}
          </div>

          {children}
        </div>
      </main>

      {/* FOOTER — Anterior / Saltar paso / Siguiente */}
      {!hideFooter && (
        <footer
          className="sticky bottom-0 z-10 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/90 px-4 py-4 backdrop-blur-sm lg:px-12"
          data-component-id="CMP-R004-OBR-NavBar"
        >
          <div className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={!prev || saving}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-base font-semibold text-[color:var(--color-text)] transition',
                'hover:bg-[color:var(--color-surface-muted)]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                'disabled:cursor-not-allowed disabled:opacity-40',
              )}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              {t.shell.back}
            </button>

            <div className="flex items-center gap-3">
              {showSkipStep && !isMandatory && (
                <button
                  type="button"
                  onClick={() => setSkipStepOpen(true)}
                  disabled={saving}
                  className="rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
                >
                  {t.shell.skip_step}
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                disabled={!canProceed || saving}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[color:var(--color-primary)] px-5 text-base font-semibold text-[var(--color-on-primary)] shadow-[var(--shadow-cta)] transition',
                  'hover:bg-[color:var(--color-primary-deep)] hover:-translate-y-px active:translate-y-0',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                  'disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0',
                )}
              >
                {saving ? t.shell.saving : (nextLabel ?? (next ? t.shell.next : t.shell.finish))}
                {!saving && <ChevronRight size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </footer>
      )}

      <SkipModal open={skipWizardOpen} onOpenChange={setSkipWizardOpen} />
      <SkipStepWarningModal
        open={skipStepOpen}
        step={step}
        onCancel={() => setSkipStepOpen(false)}
        onConfirm={handleSkipStepConfirm}
      />
    </div>
  );
}

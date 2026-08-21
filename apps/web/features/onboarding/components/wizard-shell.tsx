'use client';

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { Link } from '@/lib/i18n/link';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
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
import { LocaleSwitcher } from '@/shared/i18n';
import { BrandLockup } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';

import type { OnboardingStep } from '../api/contracts';
import { SkipModal } from './skip-modal';
import { SkipStepWarningModal } from './skip-step-warning-modal';

// CMP-R004-OBR-WizardShell — shell canónico onboarding atleta. Focus Page (sin sidebar
// ni TopHeader app principal). Header 64px con logo + barra de progreso segmentada
// "PASO X DE 5" en el centro + locale switcher + link "Saltar por ahora" a la derecha.
// Contenido centrado directo sobre fondo gris (cada paso aporta su propia tarjeta).
// Footer fijo con botones pill Atrás / Continuar + microcopy de tranquilidad central.
// Rediseño Figma R004.C010-C050.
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

// Pasos de datos contados en el progreso (bienvenida es intro split-screen, no usa este
// shell). Figma muestra "PASO X DE 5" sobre estos 5.
const DATA_STEPS = ONBOARDING_STEPS.filter((s) => s !== 'bienvenida');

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
  /** Paso INTRO (bienvenida): oculta el stepper de progreso (no cuenta como dato),
   *  manteniendo el mismo header/footer que el resto para consistencia visual. */
  intro?: boolean;
  /** Reemplaza el microcopy central del footer (autosave) por contenido propio
   *  (ej. enlace "Configurar más tarde desde Ajustes" en la bienvenida). */
  footerNote?: ReactNode;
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
  intro,
  footerNote,
}: WizardShellProps) {
  const router = useLocalizedRouter();
  const t = useDict(ONBOARDING_DICTIONARIES);
  const goTo = useOnboardingStore((s) => s.goTo);
  const skipStep = useOnboardingStore((s) => s.skipStep);

  const [skipWizardOpen, setSkipWizardOpen] = useState(false);
  const [skipStepOpen, setSkipStepOpen] = useState(false);

  useEffect(() => {
    goTo(step);
  }, [step, goTo]);

  const isMandatory = MANDATORY_STEPS.includes(step);
  const prev = prevStepOf(step);
  const next = nextStepOf(step);

  // Posición dentro de los 5 pasos de datos (perfil = 0 … preferencias = 4).
  // STEP_INDEX cuenta bienvenida=0, así que restamos 1 para el offset de datos.
  const dataIdx = Math.max(0, STEP_INDEX[step] - 1);
  const dataTotal = DATA_STEPS.length;
  const stepCounter = t.branch_shell.step_label
    .replace('{current}', String(dataIdx + 1))
    .replace('{total}', String(dataTotal));

  const segments = useMemo(
    () => DATA_STEPS.map((s, i) => ({ slug: s, filled: i <= dataIdx })),
    [dataIdx],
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
      className="flex min-h-screen flex-col bg-[color:var(--color-surface-muted)]"
    >
      {/* HEADER 64px: logo · progreso segmentado + "PASO X DE 5" · locale + skip-now */}
      <header
        className="flex h-16 items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-5 lg:px-8"
        data-component-id="CMP-R004-OBR-TopBar"
      >
        <Link
          href="/"
          aria-label="TrainingView"
          className="rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <BrandLockup />
        </Link>

        {/* Progreso desktop — segmentos + contador, oculto < md (y en intro) */}
        {!intro && (
          <nav
            className="hidden flex-1 items-center justify-center gap-3 px-8 md:flex"
            aria-label={stepCounter}
            data-component-id="CMP-R004-OBR-Stepper"
          >
            <ol className="flex items-center gap-1.5">
              {segments.map((s) => (
                <li
                  key={s.slug}
                  className={cn(
                    'h-1.5 w-7 rounded-full transition lg:w-9',
                    s.filled ? 'bg-[color:var(--color-primary)]' : 'bg-[color:var(--color-border)]',
                  )}
                  aria-hidden="true"
                />
              ))}
            </ol>
            <span className="whitespace-nowrap font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
              {stepCounter}
            </span>
          </nav>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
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

      {/* MOBILE STEPPER COMPACT — visible < md, debajo del header (oculto en intro) */}
      {!intro && (
        <div className="border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-3 md:hidden">
          <div className="flex items-center justify-between">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
              {stepCounter}
            </span>
            <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
              {t.steps[step]}
            </span>
          </div>
          <div className="mt-2 flex h-1 w-full gap-1">
            {segments.map((s) => (
              <span
                key={s.slug}
                className={cn(
                  'h-1 flex-1 rounded-full',
                  s.filled ? 'bg-[color:var(--color-primary)]' : 'bg-[color:var(--color-border)]',
                )}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      )}

      {/* CONTENT — centrado directo sobre el gris; cada paso aporta su tarjeta */}
      <main className="flex flex-1 justify-center px-4 py-8 sm:px-6 sm:py-10 lg:py-12">
        <div
          className="tv-fade-up w-full max-w-[960px]"
          data-component-id={`CMP-R004-OBR-Content-${step}`}
          data-figma-frame={figmaFrame}
        >
          {children}
        </div>
      </main>

      {/* FOOTER — Atrás · microcopy · Saltar paso / Continuar */}
      {!hideFooter && (
        <footer
          className="sticky bottom-0 z-10 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-3.5 lg:px-8"
          data-component-id="CMP-R004-OBR-NavBar"
        >
          <div className="mx-auto flex w-full max-w-[960px] items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              disabled={!prev || saving}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5 text-xs font-bold uppercase tracking-wide text-[color:var(--color-text)] transition',
                'hover:bg-[color:var(--color-surface-muted)]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                'disabled:cursor-not-allowed disabled:opacity-40',
              )}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              {t.shell.back}
            </button>

            {footerNote ?? (
              <span className="hidden text-2xs text-[color:var(--color-text-faint)] sm:block">
                {t.shell.autosave_hint}
              </span>
            )}

            <div className="flex items-center gap-2">
              {intro && (
                <button
                  type="button"
                  onClick={() => setSkipWizardOpen(true)}
                  disabled={saving}
                  className="rounded-[var(--radius-sm)] px-3 py-2 text-xs font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
                >
                  {t.shell.skip_now}
                </button>
              )}

              {showSkipStep && !intro && !isMandatory && (
                <button
                  type="button"
                  onClick={() => setSkipStepOpen(true)}
                  disabled={saving}
                  className="rounded-[var(--radius-sm)] px-3 py-2 text-xs font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
                >
                  {t.shell.skip_step}
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                disabled={!canProceed || saving}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-6 text-xs font-bold uppercase tracking-wide text-[var(--color-on-primary)] shadow-[var(--shadow-cta)] transition',
                  'hover:bg-[color:var(--color-primary-deep)]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
              >
                <ArrowRight size={15} aria-hidden="true" />
                {saving ? t.shell.saving : (nextLabel ?? (next ? t.shell.next : t.shell.finish))}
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

'use client';

// CMP-R005-OBR-ProWizardShell — chrome compartido de los pasos del wizard coach
// (R005.C002-C009). Reusa BranchTopBar (logo + "PASO X DE 8" segmentado + saltar)
// arriba y un BottomBar propio (Anterior / CTA primaria) abajo, fiel a los frames.
// El contenido de cada paso va como children, centrado sobre el fondo canvas.
//
// Presentacional shell (como WizardShell del atleta): no es un *-view, así que puede
// leer router/store del flujo. Los pasos sin BottomBar (processing/verified) usan
// `hideFooter` y aportan su propia CTA dentro del contenido.

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { BranchTopBar } from './branch-topbar';

interface ProWizardShellProps {
  /** PAGE-R005.Cnnn-… */
  pageId: string;
  /** Frame Figma exacto (R005.C002 / etc). */
  figmaFrame: string;
  /** Posición en la barra "PASO X DE 8" (1-based). */
  progressStep: number;
  /** Contenido del paso. */
  children: ReactNode;
  /** Skip total del wizard (TopBar "Saltar por ahora"). */
  onSkip: () => void;
  /** Si no hay paso previo, oculta/deshabilita Atrás. */
  onBack?: () => void;
  /** Handler de la CTA primaria. Si devuelve false (o Promise<false>), no navega. */
  onNext?: () => void;
  /** Etiqueta de la CTA primaria (default "Siguiente"). */
  nextLabel?: string;
  /** Etiqueta del botón Atrás (default "Anterior"). */
  backLabel?: string;
  /** Persistencia en curso. */
  saving?: boolean;
  /** Deshabilita la CTA primaria (validación incompleta). */
  nextDisabled?: boolean;
  /** Oculta el BottomBar (pasos con CTA propia: processing / verified). */
  hideFooter?: boolean;
  /** Texto alternativo del botón secundario izquierdo del footer (ej. "Saltar invitación"). */
  secondaryLabel?: string;
  /** Handler del secundario izquierdo. Cuando se pasa, sustituye a "Anterior". */
  onSecondary?: () => void;
  /** id del data-component del contenido. */
  contentClassName?: string;
}

const TOTAL_SEGMENTS = 8;

export function ProWizardShell(props: ProWizardShellProps) {
  const {
    pageId,
    figmaFrame,
    progressStep,
    children,
    onSkip,
    onBack,
    onNext,
    nextLabel,
    backLabel,
    saving = false,
    nextDisabled = false,
    hideFooter = false,
    secondaryLabel,
    onSecondary,
    contentClassName,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES).pro;
  const branch = useDict(ONBOARDING_DICTIONARIES).branch_shell;
  const stepLabel = branch.step_label
    .replace('{current}', String(progressStep))
    .replace('{total}', String(TOTAL_SEGMENTS));

  return (
    <div
      data-page-id={pageId}
      className="flex min-h-screen flex-col bg-[color:var(--color-surface-muted)]"
    >
      <BranchTopBar
        stepLabel={stepLabel}
        totalSegments={TOTAL_SEGMENTS}
        activeSegment={progressStep - 1}
        onSkip={onSkip}
        skipDisabled={saving}
      />

      <main
        className="flex flex-1 flex-col items-center px-[var(--space-mobile-x)] py-8 sm:px-6 lg:px-8 lg:py-10"
        data-figma-frame={figmaFrame}
      >
        <div className={cn('tv-fade-up w-full', contentClassName)}>{children}</div>
      </main>

      {!hideFooter && (
        <footer
          className="sticky bottom-0 z-10 border-t border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[var(--space-mobile-x)] py-4 lg:px-12"
          data-component-id="CMP-R005-OBR-ProNavBar"
        >
          <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onSecondary ?? onBack}
              disabled={(!onSecondary && !onBack) || saving}
              eventId="onboarding.pro.back"
              className="rounded-[var(--radius-pill)]"
              iconLeft={<ArrowLeft size={16} aria-hidden="true" />}
            >
              {secondaryLabel ?? backLabel ?? t.shell.back}
            </Button>

            <Button
              type="button"
              variant="primary"
              onClick={onNext}
              loading={saving}
              disabled={nextDisabled}
              eventId="onboarding.pro.next"
              className="rounded-[var(--radius-pill)]"
              iconLeft={<ArrowRight size={16} aria-hidden="true" />}
            >
              {saving ? t.shell.saving : (nextLabel ?? t.shell.next)}
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
}

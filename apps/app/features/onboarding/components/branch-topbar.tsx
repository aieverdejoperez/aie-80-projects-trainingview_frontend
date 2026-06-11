'use client';

// CMP-OBR-BranchTopBar — TopBar compartido de las ramas de onboarding R005 (pro)
// y R006 (empresa). Fiel al patrón de Figma 8530:2 / 8530:981: logo horizontal +
// "PASO X DE N" con segmentos (activo lima 22px, resto 14px) + "Saltar por ahora".
// El wizard atleta (R004) usa su propio WizardShell; este TopBar es exclusivo de
// las ramas nuevas, que traen su layout propio en el frame.
// Copy del diccionario i18n (sección branch_shell). El `stepLabel` ya llega
// interpolado por el view consumidor.

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { BrandLockup, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

export interface BranchTopBarProps {
  /** Texto del centro, p. ej. "Paso 1 de 8". */
  stepLabel: string;
  /** Número total de segmentos del progreso. */
  totalSegments: number;
  /** Índice (0-based) del segmento activo. */
  activeSegment: number;
  onSkip: () => void;
  skipDisabled?: boolean;
}

export function BranchTopBar(props: BranchTopBarProps) {
  const { stepLabel, totalSegments, activeSegment, onSkip, skipDisabled } = props;
  const t = useDict(ONBOARDING_DICTIONARIES).branch_shell;

  return (
    <header
      className="flex items-center justify-between gap-6 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-4 lg:px-10"
      data-component-id="CMP-OBR-BranchTopBar"
    >
      <Link
        href="/"
        aria-label={t.brand_aria}
        className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
      >
        <BrandLockup />
      </Link>

      <div className="hidden flex-1 items-center justify-center gap-[var(--space-progress-hint)] sm:flex">
        <Text
          as="span"
          className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] font-semibold uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
        >
          {stepLabel}
        </Text>
        <div className="flex items-center gap-[5px]" aria-hidden="true">
          {Array.from({ length: totalSegments }, (_, i) => (
            <span
              key={`seg-${
                // biome-ignore lint/suspicious/noArrayIndexKey: segmentos estáticos
                i
              }`}
              className={cn(
                'h-1.5 rounded-[var(--radius-pill)]',
                i === activeSegment
                  ? 'w-[22px] bg-[var(--color-primary)]'
                  : 'w-3.5 bg-[var(--color-border)]',
              )}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onSkip}
        disabled={skipDisabled}
        className="font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-60"
        data-component-id="CMP-OBR-BranchTopBar-Skip"
      >
        {t.skip_now}
      </button>
    </header>
  );
}

'use client';

// figma-frame: R006.C001 - TipoOrg-Default (8530:981)
// OrgTipoView — paso 1 del onboarding de empresa: elegir tipo de organización.
// Pantalla propia (NO usa WizardShell de R004): TopBar de rama + grid 2×2 de
// org-cards (seleccionada = lima soft + borde lima + checks lima) + BottomBar
// Anterior/Siguiente. Copy ES hardcodeada. NO importa api/ (regla B8).

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  GraduationCap,
  Landmark,
  type LucideIcon,
  Users,
} from 'lucide-react';

import { Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import { BranchTopBar } from './branch-topbar';
import type { OrgTipo, OrgTipoViewProps } from './org-tipo-view-props';

const ORG_CARDS: ReadonlyArray<{
  tipo: OrgTipo;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  features: readonly [string, string, string];
}> = [
  {
    tipo: 'club',
    icon: Users,
    title: 'Club deportivo',
    subtitle: 'Club amateur o federado · Gestión de socios',
    features: [
      'Multi-equipos por categoría',
      'Categorías por edad',
      'Cuotas mensuales automáticas',
    ],
  },
  {
    tipo: 'centro',
    icon: Dumbbell,
    title: 'Centro deportivo',
    subtitle: 'Gym, box o centro privado · Reservas',
    features: [
      'Reservas online desde la app',
      'Múltiples instalaciones',
      'Bonos de acceso flexibles',
    ],
  },
  {
    tipo: 'academia',
    icon: GraduationCap,
    title: 'Academia formativa',
    subtitle: 'Escuela técnica · Cursos y certificaciones',
    features: ['Planes formativos por nivel', 'Alumnos por cohort', 'Evaluaciones y certificados'],
  },
  {
    tipo: 'federacion',
    icon: Landmark,
    title: 'Federación / Asociación',
    subtitle: 'Organismo regulador · Clubs afiliados',
    features: ['Jerarquía de clubs', 'Competiciones y ligas', 'Ránkings federados'],
  },
];

export function OrgTipoView(props: OrgTipoViewProps) {
  const { selected, submitting, onSelect, onBack, onContinue, onSkip } = props;

  return (
    <div
      data-page-id="PAGE-R006.C001-onboarding-org-tipo"
      className="flex min-h-screen flex-col bg-[var(--color-surface-muted)]"
    >
      <BranchTopBar
        stepLabel="Paso 1 de 6"
        totalSegments={6}
        activeSegment={0}
        onSkip={onSkip}
        skipDisabled={submitting}
      />

      <main className="flex flex-1 flex-col items-center justify-center gap-[var(--space-form-stack)] px-[var(--space-mobile-x)] py-10 lg:px-10">
        <div className="flex flex-col items-center gap-1.5 text-center">
          <h1 className="font-[family-name:var(--font-display)] text-[1.5rem] font-[number:var(--text-display-hero-weight)] text-[var(--color-text-strong)] lg:text-[1.75rem]">
            ¿Qué tipo de organización estás creando?
          </h1>
          <p className="font-[family-name:var(--font-body)] text-[15px] text-[var(--color-text-muted)]">
            Adaptamos la configuración según tu modelo de negocio
          </p>
        </div>

        <div
          className="grid w-full max-w-[1080px] grid-cols-1 gap-5 lg:grid-cols-2"
          data-component-id="CMP-R006.C001-OBR-OrgCards"
        >
          {ORG_CARDS.map((card) => {
            const Icon = card.icon;
            const active = selected === card.tipo;
            return (
              <button
                key={card.tipo}
                type="button"
                onClick={() => onSelect(card.tipo)}
                aria-pressed={active}
                className={cn(
                  'flex flex-col gap-4 rounded-[var(--radius-xl)] p-6 text-left transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                  active
                    ? 'border-[1.6px] border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]',
                )}
                data-component-id={`CMP-R006.C001-OBR-OrgCard-${card.tipo}`}
              >
                <span className="flex w-full items-center gap-3.5">
                  <span
                    className={cn(
                      'flex size-[52px] shrink-0 items-center justify-center rounded-[13px] text-[var(--color-text-strong)]',
                      active ? 'bg-[var(--color-surface)]' : 'bg-[var(--color-surface-muted)]',
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="font-[family-name:var(--font-display)] text-lg font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                      {card.title}
                    </span>
                    <span className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]">
                      {card.subtitle}
                    </span>
                  </span>
                  {active && (
                    <span
                      className="flex size-[26px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
                      aria-hidden="true"
                    >
                      <Check className="size-3.5 text-[var(--color-text-strong)]" />
                    </span>
                  )}
                </span>

                <span aria-hidden="true" className="h-px w-full bg-[var(--color-border)]" />

                <span className="flex flex-col gap-[11px]">
                  {card.features.map((feature) => (
                    <span key={feature} className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex size-5 shrink-0 items-center justify-center rounded-[var(--radius-pill)]',
                          active ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-surface-muted)]',
                        )}
                        aria-hidden="true"
                      >
                        <Check className="size-3 text-[var(--color-text-strong)]" />
                      </span>
                      <span className="font-[family-name:var(--font-body)] text-[13.5px] text-[var(--color-text-strong)]">
                        {feature}
                      </span>
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </main>

      {/* BOTTOM BAR — Anterior / Siguiente. */}
      <footer
        className="flex items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-4 lg:px-12"
        data-component-id="CMP-R006.C001-OBR-BottomBar"
      >
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          disabled={submitting}
          eventId="onboarding.business.back"
          className="h-auto rounded-[var(--radius-pill)] border-0 bg-[var(--color-surface-muted)] px-[var(--space-button-px)] py-[var(--space-input-py)] font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] uppercase tracking-wide text-[var(--color-text-strong)] shadow-none hover:bg-[var(--color-surface-muted)] hover:opacity-90"
          iconLeft={
            <ArrowLeft
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
              aria-hidden="true"
            />
          }
          data-component-id="CMP-R006.C001-OBR-BackButton"
        >
          Anterior
        </Button>

        <Button
          type="button"
          variant="primary"
          onClick={onContinue}
          loading={submitting}
          eventId="onboarding.business.continue"
          className="h-auto rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-[var(--space-button-px)] py-[var(--space-input-py)] font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] uppercase tracking-wide text-[var(--color-text-strong)] shadow-none hover:bg-[var(--color-primary)] hover:opacity-95"
          iconRight={
            <ArrowRight
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
              aria-hidden="true"
            />
          }
          data-component-id="CMP-R006.C001-OBR-ContinueButton"
        >
          Siguiente
        </Button>
      </footer>
    </div>
  );
}

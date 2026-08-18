'use client';
// figma-frame: /onboarding/sports

// StepDeportesView — presentación pura del Step 3 (Deportes) del wizard atleta.
//
// Recibe selección + primary + handlers desde el container. NO importa de api/
// (regla B8); los tipos de slug se importan type-only (permitido). Los textos
// estáticos salen del diccionario i18n (no es capa de datos/red). Tokens var(--*).
//
// Rediseño Figma R004.C020: cabecera centrada + contador + grid 4-col de tarjetas
// verticales. El panel de sugerencia SIKU (estado C021) queda como banner bajo el grid.

import { LAURENT_PENDING_DICTIONARIES } from '@/lib/i18n/dictionaries/laurent-pending';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
// AVISO DEL SISTEMA, NO EL LEGACY. `components/ui/alert` pinta sus colores con RGB
// escritos a mano; el de `@/shared/ui` usa los tokens del tema. Mismo API (`tone`,
// `title`), asi que el aviso de error del onboarding pasa a verse igual que los otros 16
// sitios de la app que ya usaban el del sistema.
import { Alert, Button, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { Sparkles } from 'lucide-react';

import { SportChip } from './sport-chip';
import type { StepDeportesViewProps } from './step-deportes-view-props';
import { WizardShell } from './wizard-shell';

export type { StepDeportesViewProps } from './step-deportes-view-props';

/** Tarjetas fantasma mientras llega el catálogo: la rejilla nunca aparece vacía. */
const SKELETON_CARDS = [0, 1, 2, 3, 4, 5, 6, 7];

export function StepDeportesView(props: StepDeportesViewProps) {
  const {
    sports,
    catalogPending,
    catalogError,
    catalogEmpty,
    onRetryCatalog,
    selected,
    primary,
    suggestedSportNames,
    errorEmpty,
    errorMessage,
    saving,
    canProceed,
    onToggle,
    onMakePrimary,
    onApplyAiSuggestion,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES);
  const tp = useDict(LAURENT_PENDING_DICTIONARIES);
  const showSuggestion = suggestedSportNames.length > 0;

  return (
    <WizardShell
      pageId="PAGE-R004.C020-onboarding-deportes"
      figmaFrame="R004.C020"
      step="deportes"
      canProceed={canProceed && !saving}
      saving={saving}
      onNext={onNext}
      showSkipStep
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <header className="mb-7 flex flex-col items-center gap-2 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight tracking-tight text-[color:var(--color-text-strong)]">
          {t.deportes.title}
        </h1>
        <p className="max-w-[560px] text-base leading-normal text-[color:var(--color-text-muted)]">
          {t.deportes.subtitle}
        </p>
        <span className="mt-1 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
          {t.shell.selected_counter
            .replace('{n}', String(selected.length))
            .replace('{total}', String(sports.length))}
        </span>
      </header>

      {/* CATÁLOGO CAÍDO — estado dibujado, nunca una excepción ni una rejilla vacía.
          El wizard sigue en pie: el paso es opcional y se puede saltar. */}
      {catalogError && (
        <Alert tone="danger" className="mb-4">
          <span className="flex flex-wrap items-center gap-3">
            {t.deportes.catalog_error}
            <Button
              variant="secondary"
              size="sm"
              eventId="onboarding.catalog.retry"
              onClick={onRetryCatalog}
            >
              {t.deportes.catalog_retry}
            </Button>
          </span>
        </Alert>
      )}

      {/* Catálogo vivo pero sin deportes activos: se dice, no se calla. */}
      {catalogEmpty && (
        <Alert tone="warn" className="mb-4">
          {t.deportes.catalog_empty}
        </Alert>
      )}

      {/* Grid 4x2 (desktop) / 2x4 (mobile) */}
      {catalogPending ? (
        <div
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          role="status"
          aria-busy="true"
          aria-label={t.deportes.catalog_loading}
        >
          {SKELETON_CARDS.map((slot) => (
            <Skeleton key={slot} className="h-[168px] rounded-[var(--radius-xl)]" />
          ))}
        </div>
      ) : (
        <div
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          role="group"
          aria-label={tp.sports_available}
        >
          {sports.map((sport) => (
            <SportChip
              key={sport.code}
              sport={sport}
              primaryLabel={t.deportes.primary_badge}
              makePrimaryLabel={t.deportes.make_primary}
              makePrimaryAriaLabel={t.deportes.make_primary_aria.replace('{sport}', sport.name)}
              selected={selected.includes(sport.code)}
              isPrimary={primary === sport.code}
              onToggle={() => onToggle(sport.code)}
              onMakePrimary={() => onMakePrimary(sport.code)}
            />
          ))}
        </div>
      )}

      {errorEmpty && (
        <p
          role="alert"
          className="mt-4 rounded-[var(--radius-md)] border border-[color:var(--color-danger)]/30 px-3 py-2 text-center text-xs font-medium text-[color:var(--color-danger)]"
          data-component-id="CMP-R004.C022-OBR-NoSelectionError"
          data-figma-frame="R004.C022"
          style={{
            background: 'color-mix(in oklch, var(--color-danger) 8%, var(--color-surface))',
          }}
        >
          {t.deportes.select_at_least_one}
        </p>
      )}

      {/* AI panel R004.C021 — sugerencia SIKU bajo el grid. Solo se pinta si los
          deportes que sugiere existen HOY en el catálogo: prometer un deporte que la
          rejilla no ofrece es el defecto que este cambio viene a quitar. */}
      {showSuggestion && (
        <div
          className="mt-6 flex items-start gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)] p-3.5"
          data-component-id="CMP-R004.C021-OBR-AISuggestionPanel"
          data-figma-frame="R004.C021"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-accent)]"
            aria-hidden="true"
          >
            <Sparkles size={15} className="text-[color:var(--color-on-primary)]" />
          </span>
          <div className="flex flex-1 flex-col gap-1">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-accent)]">
              {t.deportes.ai_suggestion_eyebrow}
            </span>
            <p className="text-sm leading-normal text-[color:var(--color-text)]">
              {t.deportes.ai_suggestion_body.replace('{sports}', suggestedSportNames.join(' + '))}
            </p>
          </div>
          <button
            type="button"
            onClick={onApplyAiSuggestion}
            className={cn(
              'shrink-0 rounded-[var(--radius-pill)] border border-[color:var(--color-accent)]/40 bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[color:var(--color-accent)] transition',
              'hover:bg-[color:var(--color-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]',
            )}
          >
            {t.deportes.ai_suggestion_cta}
          </button>
        </div>
      )}
    </WizardShell>
  );
}

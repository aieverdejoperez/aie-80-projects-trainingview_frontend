'use client';

import { Alert } from '@/components/ui/alert';
import {
  DeportesStepSchema,
  type SportSlug,
  saveOnboardingStep,
} from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { SPORTS_CATALOG } from '@/lib/onboarding/sports-catalog';
import { cn } from '@/lib/utils/cn';
import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SportChip } from './sport-chip';
import { WizardShell } from './wizard-shell';

// CMP-R004.C020-OBR-Deportes — Step 3 selección deportes (multi-select).
// Variantes: C020 grid · C021 panel SIKU IA suggestion · C022 sin selección error.
//
// Skills: /ui-ux-pro-max + /frontend-design + /brand-guidelines + /impeccable.

const AI_SUGGESTION: ReadonlyArray<SportSlug> = ['running', 'strength'];

export function StepDeportes() {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const draft = useOnboardingStore((s) => s.responses.deportes);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);

  const [selected, setSelected] = useState<SportSlug[]>(draft?.sports ?? []);
  const [primary, setPrimary] = useState<SportSlug | null>(draft?.primary_sport ?? null);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function toggle(slug: SportSlug) {
    const wasSelected = selected.includes(slug);
    const next = wasSelected ? selected.filter((s) => s !== slug) : [...selected, slug];
    // Auto-asigna principal al primero seleccionado.
    const newPrimary = wasSelected
      ? primary === slug
        ? (next[0] ?? null)
        : primary
      : selected.length === 0
        ? slug
        : primary;
    setSelected(next);
    setPrimary(newPrimary);
    patchStep('deportes', { sports: next, primary_sport: newPrimary });
  }

  function setAsPrimary(slug: SportSlug) {
    setPrimary(slug);
    patchStep('deportes', { sports: selected, primary_sport: slug });
  }

  function applyAiSuggestion() {
    const sports = Array.from(AI_SUGGESTION);
    const primarySport = AI_SUGGESTION[0] ?? null;
    setSelected(sports);
    setPrimary(primarySport);
    patchStep('deportes', { sports, primary_sport: primarySport });
  }

  const errorEmpty = useMemo(() => touched && selected.length === 0, [touched, selected]);
  const canProceed = selected.length > 0;

  async function handleNext(): Promise<boolean> {
    setTouched(true);
    if (!canProceed) return false;
    const parsed = DeportesStepSchema.safeParse({ sports: selected, primary_sport: primary });
    if (!parsed.success) return false;
    setSaving(true);
    setErrorMessage(null);
    try {
      await saveOnboardingStep({ step: 'deportes', data: parsed.data });
      saveStep('deportes', parsed.data);
      return true;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido guardar tus deportes. Inténtalo de nuevo.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <WizardShell
      pageId="PAGE-R004.C020-onboarding-deportes"
      figmaFrame="R004.C020"
      step="deportes"
      canProceed={canProceed && !saving}
      saving={saving}
      onNext={handleNext}
      showSkipStep
    >
      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {t.deportes.title}
        </h1>
        <p className="text-[14px] leading-[1.5] text-[color:var(--color-text-muted)]">
          {t.deportes.subtitle}
        </p>
      </header>

      {/* AI panel R004.C021 — sugerencia SIKU lateral */}
      <div
        className="mb-5 flex items-start gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)] p-3"
        data-component-id="CMP-R004.C021-OBR-AISuggestionPanel"
        data-figma-frame="R004.C021"
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-accent)]"
          aria-hidden="true"
        >
          <Sparkles size={15} className="text-white" />
        </span>
        <div className="flex flex-1 flex-col gap-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            {t.deportes.ai_suggestion_eyebrow}
          </span>
          <p className="text-[13px] leading-[1.45] text-[color:var(--color-text)]">
            {t.deportes.ai_suggestion_body}
          </p>
        </div>
        <button
          type="button"
          onClick={applyAiSuggestion}
          className="rounded-[var(--radius-sm)] border border-[color:var(--color-accent)]/40 bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-accent)] transition hover:bg-[color:var(--color-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
        >
          {t.deportes.ai_suggestion_cta}
        </button>
      </div>

      {/* Grid 2x4 (desktop) / 1x8 (mobile) */}
      <div
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        role="group"
        aria-label="Deportes disponibles"
      >
        {SPORTS_CATALOG.map((sport) => (
          <SportChip
            key={sport.slug}
            sport={sport}
            label={t.deportes.sport_labels[sport.slug]}
            selected={selected.includes(sport.slug)}
            isPrimary={primary === sport.slug}
            onToggle={() => toggle(sport.slug)}
            onMakePrimary={() => setAsPrimary(sport.slug)}
          />
        ))}
      </div>

      {errorEmpty && (
        <p
          role="alert"
          className={cn(
            'mt-4 rounded-[var(--radius-md)] border border-[color:var(--color-danger)]/30 bg-[color:var(--color-danger)]/8 px-3 py-2 text-[12.5px] font-medium text-[color:var(--color-danger)]',
          )}
          data-component-id="CMP-R004.C022-OBR-NoSelectionError"
          data-figma-frame="R004.C022"
          style={{
            background: 'color-mix(in oklch, var(--color-danger) 8%, var(--color-surface))',
          }}
        >
          {t.deportes.select_at_least_one}
        </p>
      )}
    </WizardShell>
  );
}

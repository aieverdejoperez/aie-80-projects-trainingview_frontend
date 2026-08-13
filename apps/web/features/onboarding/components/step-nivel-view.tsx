'use client';
// figma-frame: /onboarding/level

// StepNivelView — presentación pura del Step 4 (Nivel) del wizard atleta.
//
// Variantes: C030 nivel por deporte (slider) · C031 ai intro · C032 quiz · C033 result.
// Recibe entries + mode + quiz state + handlers desde el container. NO importa de
// api/ (regla B8); tipos type-only permitidos. Textos del diccionario i18n.
//
// Rediseño Figma R004.C030: cabecera centrada + tarjeta por deporte con slider de nivel
// + badge de nivel; la calibración IA pasa a un CTA (no a un selector de modo previo).

import { SportIcon } from '@/components/ui/sport-icon';
import type { ExperienceLevel } from '@/features/onboarding/api/contracts';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/shared/utils/cn';
import { ChevronRight, Sparkles } from 'lucide-react';

import type { StepNivelViewProps } from './step-nivel-view-props';
import { WizardShell } from './wizard-shell';

export type { StepNivelViewProps } from './step-nivel-view-props';

const LEVELS: ReadonlyArray<ExperienceLevel> = ['beginner', 'intermediate', 'advanced', 'elite'];

const QUIZ_QUESTIONS = [
  '¿Cuántos km/sesión semanales acumulas habitualmente?',
  '¿Sabes tu FTP / VAM / pace de umbral aproximado?',
  '¿Cuántos años llevas entrenando con regularidad?',
  '¿Has competido oficialmente en los últimos 12 meses?',
];

const QUIZ_OPTIONS: ReadonlyArray<{ score: number; label: string }> = [
  { score: 0, label: 'Aún no / no aplica' },
  { score: 1, label: 'Poco — empezando' },
  { score: 2, label: 'Bastante / regularmente' },
  { score: 3, label: 'Mucho / a buen nivel' },
];

export function StepNivelView(props: StepNivelViewProps) {
  const {
    sports,
    sportNames,
    entries,
    mode,
    quizSport,
    quizIdx,
    aiResult,
    saving,
    canProceed,
    onSetMode,
    onUpdateEntry,
    onSetQuizSport,
    onBeginQuiz,
    onAnswerQuiz,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES);
  const isAiFlow = mode === 'ai_intro' || mode === 'ai_quiz' || mode === 'ai_result';
  /** Nombre del catálogo; si no lo resuelve, el propio `code`. Nunca el de otro deporte. */
  const nameOf = (code: string) => sportNames[code] ?? code;

  return (
    <WizardShell
      pageId="PAGE-R004.C030-onboarding-nivel"
      figmaFrame="R004.C030"
      step="nivel"
      canProceed={canProceed && !saving}
      saving={saving}
      onNext={onNext}
      showSkipStep
    >
      <header className="mb-7 flex flex-col items-center gap-2 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold leading-tight tracking-tight text-[color:var(--color-text-strong)]">
          {t.nivel.title}
        </h1>
        <p className="max-w-[560px] text-base leading-normal text-[color:var(--color-text-muted)]">
          {t.nivel.subtitle}
        </p>
      </header>

      {sports.length === 0 ? (
        <p
          className="rounded-[var(--radius-md)] border border-[color:var(--color-warn)]/25 px-3 py-2 text-center text-xs text-[color:var(--color-text)]"
          style={{
            background: 'color-mix(in oklch, var(--color-warn) 8%, var(--color-surface))',
          }}
        >
          Selecciona algún deporte en el paso anterior para definir nivel.
        </p>
      ) : null}

      {/* Nivel por deporte (slider) — default y modo manual */}
      {!isAiFlow && sports.length > 0 && (
        <div className="flex flex-col gap-3" data-component-id="CMP-R004.C030-OBR-LevelCards">
          {entries.map((entry) => {
            // Se pinta SIEMPRE: el deporte lo eligió el atleta en el paso anterior y
            // saltárselo por no encontrarlo en una lista le borraría el nivel sin avisar.
            const levelIdx = Math.max(0, LEVELS.indexOf(entry.level));
            return (
              <div
                key={entry.sport}
                className="rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                    <SportIcon sport={entry.sport} size={22} />
                  </span>
                  <div className="flex flex-1 flex-col">
                    <h3 className="text-base font-semibold text-[color:var(--color-text-strong)]">
                      {nameOf(entry.sport)}
                    </h3>
                    <span className="text-xs text-[color:var(--color-text-muted)]">
                      {entry.experience_years} {t.nivel.experience_unit}
                    </span>
                  </div>
                  <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3 py-1 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)]">
                    {t.nivel.level_options[entry.level]}
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={LEVELS.length - 1}
                  step={1}
                  value={levelIdx}
                  onChange={(e) =>
                    onUpdateEntry(
                      entry.sport,
                      'level',
                      LEVELS[Number(e.target.value)] ?? entry.level,
                    )
                  }
                  className="w-full accent-[color:var(--color-primary)]"
                  aria-label={`${nameOf(entry.sport)} — ${t.nivel.title}`}
                />
                <div className="mt-1 flex justify-between text-2xs text-[color:var(--color-text-faint)]">
                  {LEVELS.map((lvl) => (
                    <span
                      key={lvl}
                      className={cn(
                        lvl === entry.level &&
                          'font-semibold text-[color:var(--color-text-strong)]',
                      )}
                    >
                      {t.nivel.level_options[lvl]}
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs">
                  <label
                    className="text-[color:var(--color-text-muted)]"
                    htmlFor={`exp-${entry.sport}`}
                  >
                    {t.nivel.experience_label}:
                  </label>
                  <input
                    id={`exp-${entry.sport}`}
                    type="number"
                    min={0}
                    max={60}
                    value={entry.experience_years}
                    onChange={(e) =>
                      onUpdateEntry(
                        entry.sport,
                        'experience_years',
                        Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                      )
                    }
                    className="h-8 w-16 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-xs focus-visible:border-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25"
                  />
                  {entry.ai_calibrated && (
                    <span className="ml-auto rounded-[var(--radius-pill)] bg-[color:var(--color-accent-soft)] px-2 py-0.5 text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-accent)]">
                      Calibrado SIKU
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* CTA calibración IA */}
          <div className="mt-2 flex justify-center">
            <button
              type="button"
              onClick={() => onSetMode('ai_intro')}
              className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-[color:var(--color-text-strong)] px-5 py-2.5 text-sm font-semibold text-[color:var(--color-surface)] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            >
              <Sparkles
                size={15}
                className="text-[color:var(--color-primary)]"
                aria-hidden="true"
              />
              {t.nivel.ai_card_title}
            </button>
          </div>
        </div>
      )}

      {mode === 'ai_intro' && (
        <div
          className="mx-auto max-w-[560px] rounded-[var(--radius-xl)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)] p-6 text-center"
          data-component-id="CMP-R004.C031-OBR-AIIntro"
          data-figma-frame="R004.C031"
        >
          <span
            className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--color-accent)]"
            aria-hidden="true"
          >
            <Sparkles size={20} className="text-[color:var(--color-on-primary)]" />
          </span>
          <h3 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-normal text-[color:var(--color-text-strong)]">
            {t.nivel.ai_intro_title}
          </h3>
          <p className="mx-auto mt-2 max-w-[420px] text-sm leading-normal text-[color:var(--color-text)]">
            {t.nivel.ai_intro_body}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <select
              value={quizSport ?? ''}
              onChange={(e) =>
                onSetQuizSport(e.target.value as StepNivelViewProps['sports'][number])
              }
              className="h-10 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm"
            >
              {sports.map((s) => (
                <option key={s} value={s}>
                  {nameOf(s)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onBeginQuiz}
              className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-on-primary)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
            >
              {t.nivel.ai_intro_cta}
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSetMode('choose')}
            className="mt-3 text-xs font-medium text-[color:var(--color-text-muted)] underline-offset-4 hover:underline"
          >
            ← Volver
          </button>
        </div>
      )}

      {mode === 'ai_quiz' && (
        <div
          className="mx-auto max-w-[560px] rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R004.C032-OBR-AIQuiz"
          data-figma-frame="R004.C032"
        >
          <p className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-accent)]">
            {t.nivel.ai_quiz_progress.replace('{n}', String(quizIdx + 1))}
          </p>
          <h3 className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-[color:var(--color-text-strong)]">
            {QUIZ_QUESTIONS[quizIdx]}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {QUIZ_OPTIONS.map((opt) => (
              <button
                key={opt.score}
                type="button"
                onClick={() => onAnswerQuiz(opt.score)}
                className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-left text-sm font-medium text-[color:var(--color-text)] transition hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-accent-soft)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'ai_result' && aiResult && (
        <div
          className="mx-auto max-w-[560px] rounded-[var(--radius-xl)] border border-[color:var(--color-accent)]/30 bg-[color:var(--color-accent-soft)] p-6 text-center"
          data-component-id="CMP-R004.C033-OBR-AIResult"
          data-figma-frame="R004.C033"
        >
          <p className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-accent)]">
            SIKU calibración
          </p>
          <h3 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-normal text-[color:var(--color-text-strong)]">
            {t.nivel.ai_result_title}{' '}
            <span className="text-[color:var(--color-accent)]">
              {t.nivel.level_options[aiResult]}
            </span>
          </h3>
          <p className="mt-2 text-sm leading-normal text-[color:var(--color-text)]">
            {t.nivel.ai_result_body}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => onSetMode('choose')}
              className="rounded-[var(--radius-pill)] bg-[color:var(--color-accent)] px-4 py-2 text-xs font-semibold text-[var(--color-on-primary)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
            >
              Aceptar y continuar
            </button>
          </div>
        </div>
      )}
    </WizardShell>
  );
}

'use client';

import { SportIcon } from '@/components/ui/sport-icon';
import {
  type ExperienceLevel,
  ExperienceLevelSchema,
  NivelStepSchema,
  type SportSlug,
  saveOnboardingStep,
} from '@/features/onboarding/api/contracts';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { SPORTS_CATALOG } from '@/lib/onboarding/sports-catalog';
import { cn } from '@/lib/utils/cn';
import { Brain, ChevronRight, Hand, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { z } from 'zod';
import { WizardShell } from './wizard-shell';

// CMP-R004.C030-OBR-Nivel — Step 4 nivel por deporte. Variantes:
// C030 manual selector · C031 auto-calibración intro · C032 quiz · C033 result.
// El user puede mezclar — calibrar 1 deporte con IA y otros manualmente.
//
// Skills: /ui-ux-pro-max + /frontend-design + /multi-agent-brainstorming.

type Mode = 'choose' | 'manual' | 'ai_intro' | 'ai_quiz' | 'ai_result';

interface NivelEntry {
  sport: SportSlug;
  level: ExperienceLevel;
  experience_years: number;
  ai_calibrated: boolean;
}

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

function scoreToLevel(score: number): ExperienceLevel {
  if (score <= 3) return 'beginner';
  if (score <= 6) return 'intermediate';
  if (score <= 9) return 'advanced';
  return 'elite';
}

const EMPTY_SPORTS: ReadonlyArray<SportSlug> = [];

export function StepNivel() {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const deportesDraft = useOnboardingStore((s) => s.responses.deportes);
  const sports = deportesDraft?.sports ?? EMPTY_SPORTS;
  const draft = useOnboardingStore((s) => s.responses.nivel);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);

  const initialEntries: NivelEntry[] =
    draft?.entries?.map((e) => ({
      sport: e.sport,
      level: e.level,
      experience_years: e.experience_years ?? 0,
      ai_calibrated: e.ai_calibrated ?? false,
    })) ??
    sports.map((s) => ({
      sport: s,
      level: 'intermediate' as ExperienceLevel,
      experience_years: 1,
      ai_calibrated: false,
    }));

  const [mode, setMode] = useState<Mode>('choose');
  const [entries, setEntries] = useState<NivelEntry[]>(initialEntries);
  const [quizSport, setQuizSport] = useState<SportSlug | null>(sports[0] ?? null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScores, setQuizScores] = useState<number[]>([]);
  const [aiResult, setAiResult] = useState<ExperienceLevel | null>(null);
  const [saving, setSaving] = useState(false);

  function updateEntry<K extends keyof NivelEntry>(sport: SportSlug, key: K, value: NivelEntry[K]) {
    const next = entries.map((e) => (e.sport === sport ? { ...e, [key]: value } : e));
    setEntries(next);
    patchStep('nivel', { entries: next });
  }

  function startAi() {
    setMode('ai_intro');
  }
  function beginQuiz() {
    setQuizIdx(0);
    setQuizScores([]);
    setMode('ai_quiz');
  }
  function answerQuiz(score: number) {
    const next = [...quizScores, score];
    setQuizScores(next);
    if (quizIdx < QUIZ_QUESTIONS.length - 1) {
      setQuizIdx((i) => i + 1);
    } else {
      const total = next.reduce((s, x) => s + x, 0);
      const lvl = scoreToLevel(total);
      setAiResult(lvl);
      if (quizSport) updateEntry(quizSport, 'level', lvl);
      if (quizSport) updateEntry(quizSport, 'ai_calibrated', true);
      setMode('ai_result');
    }
  }

  const canProceed = entries.length > 0 || sports.length === 0;

  async function handleNext(): Promise<boolean> {
    if (sports.length === 0) {
      // Sin deportes seleccionados, no hay nivel — saltar paso.
      return true;
    }
    const payload: z.infer<typeof NivelStepSchema> = {
      entries: entries.map((e) => ({
        sport: e.sport,
        level: ExperienceLevelSchema.parse(e.level),
        experience_years: e.experience_years,
        ai_calibrated: e.ai_calibrated,
      })),
    };
    const parsed = NivelStepSchema.safeParse(payload);
    if (!parsed.success) return false;
    setSaving(true);
    try {
      await saveOnboardingStep({ step: 'nivel', data: parsed.data });
      saveStep('nivel', parsed.data);
      return true;
    } finally {
      setSaving(false);
    }
  }

  return (
    <WizardShell
      pageId="PAGE-R004.C030-onboarding-nivel"
      figmaFrame="R004.C030"
      step="nivel"
      canProceed={canProceed && !saving}
      saving={saving}
      onNext={handleNext}
      showSkipStep
    >
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {t.nivel.title}
        </h1>
        <p className="text-[14px] leading-[1.5] text-[color:var(--color-text-muted)]">
          {t.nivel.subtitle}
        </p>
      </header>

      {sports.length === 0 ? (
        <p
          className="rounded-[var(--radius-md)] border border-[color:var(--color-warn)]/25 bg-[color:var(--color-warn)]/8 px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
          style={{ background: 'color-mix(in oklch, var(--color-warn) 8%, var(--color-surface))' }}
        >
          Selecciona algún deporte en el paso anterior para definir nivel.
        </p>
      ) : mode === 'choose' ? (
        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          data-component-id="CMP-R004.C030-OBR-ModeSelector"
        >
          <ModeCard
            icon={Hand}
            title={t.nivel.manual_card_title}
            body={t.nivel.manual_card_body}
            onSelect={() => setMode('manual')}
            tone="primary"
          />
          <ModeCard
            icon={Brain}
            title={t.nivel.ai_card_title}
            body={t.nivel.ai_card_body}
            onSelect={startAi}
            tone="accent"
            badge="SIKU"
          />
        </div>
      ) : null}

      {mode === 'manual' && sports.length > 0 && (
        <div className="flex flex-col gap-4" data-component-id="CMP-R004.C030-OBR-ManualLevels">
          {entries.map((entry) => {
            const sport = SPORTS_CATALOG.find((s) => s.slug === entry.sport)!;
            return (
              <div
                key={entry.sport}
                className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4"
                style={{ borderLeftColor: sport.cssVar, borderLeftWidth: 4 }}
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)]"
                    style={{
                      background: `color-mix(in oklch, ${sport.cssVar} 16%, var(--color-surface))`,
                    }}
                  >
                    <SportIcon sport={entry.sport} size={15} style={{ color: sport.cssVar }} />
                  </span>
                  <h3 className="text-[14px] font-semibold text-[color:var(--color-text-strong)]">
                    {t.deportes.sport_labels[entry.sport]}
                  </h3>
                  {entry.ai_calibrated && (
                    <span className="ml-auto rounded-full bg-[color:var(--color-accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-accent)]">
                      Calibrado SIKU
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {(Object.keys(t.nivel.level_options) as ExperienceLevel[]).map((lvl) => {
                    const active = entry.level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => updateEntry(entry.sport, 'level', lvl)}
                        aria-pressed={active}
                        className={cn(
                          'rounded-[var(--radius-sm)] border px-2.5 py-2 text-[12px] font-semibold transition',
                          active
                            ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
                            : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-primary)]/55 hover:text-[color:var(--color-text-strong)]',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                        )}
                      >
                        {t.nivel.level_options[lvl]}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex items-center gap-2 text-[12px]">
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
                      updateEntry(
                        entry.sport,
                        'experience_years',
                        Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                      )
                    }
                    className="h-8 w-16 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12.5px] focus-visible:border-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25"
                  />
                  <span className="text-[color:var(--color-text-muted)]">
                    {t.nivel.experience_unit}
                  </span>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setMode('choose')}
            className="self-start rounded-[var(--radius-sm)] px-2 py-1 text-[12px] font-medium text-[color:var(--color-text-muted)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            ← Cambiar de modo
          </button>
        </div>
      )}

      {mode === 'ai_intro' && (
        <div
          className="rounded-[var(--radius-lg)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)] p-5 text-center"
          data-component-id="CMP-R004.C031-OBR-AIIntro"
          data-figma-frame="R004.C031"
        >
          <span
            className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--color-accent)]"
            aria-hidden="true"
          >
            <Sparkles size={20} className="text-white" />
          </span>
          <h3 className="font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.01em] text-[color:var(--color-text-strong)]">
            {t.nivel.ai_intro_title}
          </h3>
          <p className="mx-auto mt-2 max-w-[420px] text-[13.5px] leading-[1.5] text-[color:var(--color-text)]">
            {t.nivel.ai_intro_body}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <select
              value={quizSport ?? ''}
              onChange={(e) => setQuizSport(e.target.value as SportSlug)}
              className="h-10 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px]"
            >
              {sports.map((s) => (
                <option key={s} value={s}>
                  {t.deportes.sport_labels[s]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={beginQuiz}
              className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-accent)] px-4 text-[13px] font-semibold text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
            >
              {t.nivel.ai_intro_cta}
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMode('choose')}
            className="mt-3 text-[12px] font-medium text-[color:var(--color-text-muted)] underline-offset-4 hover:underline"
          >
            ← Cambiar de modo
          </button>
        </div>
      )}

      {mode === 'ai_quiz' && (
        <div
          className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5"
          data-component-id="CMP-R004.C032-OBR-AIQuiz"
          data-figma-frame="R004.C032"
        >
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            {t.nivel.ai_quiz_progress.replace('{n}', String(quizIdx + 1))}
          </p>
          <h3 className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-[1.3] text-[color:var(--color-text-strong)]">
            {QUIZ_QUESTIONS[quizIdx]}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {QUIZ_OPTIONS.map((opt) => (
              <button
                key={opt.score}
                type="button"
                onClick={() => answerQuiz(opt.score)}
                className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-left text-[13px] font-medium text-[color:var(--color-text)] transition hover:border-[color:var(--color-accent)] hover:bg-[color:var(--color-accent-soft)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'ai_result' && aiResult && (
        <div
          className="rounded-[var(--radius-lg)] border border-[color:var(--color-accent)]/30 bg-[color:var(--color-accent-soft)] p-5"
          data-component-id="CMP-R004.C033-OBR-AIResult"
          data-figma-frame="R004.C033"
        >
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            SIKU calibración
          </p>
          <h3 className="mt-1 font-[family-name:var(--font-display)] text-[24px] font-bold tracking-[-0.01em] text-[color:var(--color-text-strong)]">
            {t.nivel.ai_result_title}{' '}
            <span className="text-[color:var(--color-accent)]">
              {t.nivel.level_options[aiResult]}
            </span>
          </h3>
          <p className="mt-2 text-[13px] leading-[1.5] text-[color:var(--color-text)]">
            {t.nivel.ai_result_body}
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setMode('manual')}
              className="rounded-[var(--radius-sm)] border border-[color:var(--color-accent)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] font-semibold text-[color:var(--color-accent)] transition hover:bg-[color:var(--color-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
            >
              Revisar manualmente
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className="rounded-[var(--radius-sm)] bg-[color:var(--color-accent)] px-3 py-1.5 text-[12.5px] font-semibold text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)]"
            >
              Aceptar y continuar
            </button>
          </div>
        </div>
      )}
    </WizardShell>
  );
}

interface ModeCardProps {
  icon: typeof Hand;
  title: string;
  body: string;
  onSelect: () => void;
  tone: 'primary' | 'accent';
  badge?: string;
}

function ModeCard({ icon: Icon, title, body, onSelect, tone, badge }: ModeCardProps) {
  const tonePrimary = tone === 'primary';
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border bg-[color:var(--color-surface)] p-5 text-left transition',
        'hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2',
        tonePrimary
          ? 'border-[color:var(--color-border)] hover:border-[color:var(--color-primary)] focus-visible:outline-[color:var(--color-primary)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-accent)] focus-visible:outline-[color:var(--color-accent)]',
      )}
    >
      <span
        className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)]"
        style={{
          background: tonePrimary
            ? 'var(--color-primary-soft)'
            : 'color-mix(in oklch, var(--color-accent) 16%, var(--color-surface))',
          color: tonePrimary ? 'var(--color-primary)' : 'var(--color-accent)',
        }}
        aria-hidden="true"
      >
        <Icon size={18} />
      </span>
      {badge && (
        <span
          className="absolute right-4 top-4 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{
            background: 'var(--color-accent)',
            color: 'white',
          }}
        >
          {badge}
        </span>
      )}
      <span className="text-[15px] font-bold text-[color:var(--color-text-strong)]">{title}</span>
      <span className="text-[12.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
        {body}
      </span>
      <span
        className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold"
        style={{ color: tonePrimary ? 'var(--color-primary)' : 'var(--color-accent)' }}
      >
        Elegir
        <ChevronRight
          size={13}
          aria-hidden="true"
          className="transition group-hover:translate-x-0.5"
        />
      </span>
    </button>
  );
}

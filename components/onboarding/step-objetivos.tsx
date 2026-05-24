'use client';

import {
  ObjetivosStepSchema,
  type SportSlug,
  type TargetEventSchema,
  type TrainingGoal,
  saveOnboardingStep,
} from '@/features/onboarding/api/contracts';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { cn } from '@/lib/utils/cn';
import { CalendarDays, MessageSquare, Plus, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { z } from 'zod';
import { WizardShell } from './wizard-shell';

// CMP-R004.C040-OBR-Objetivos — Step 5 objetivos. Variantes:
// C040 chips multi-select · C041 IA chat refinement · C042 target event form.
//
// Skills: /ui-ux-pro-max + /frontend-design + /multi-agent-brainstorming.

type TargetEvent = z.infer<typeof TargetEventSchema>;

const GOAL_ORDER: ReadonlyArray<TrainingGoal> = [
  'performance',
  'competition_prep',
  'weight_loss',
  'strength_gain',
  'maintenance',
  'injury_recovery',
  'fun',
];

const EMPTY_SPORTS_OBJ: ReadonlyArray<SportSlug> = [];

export function StepObjetivos() {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const deportesDraft = useOnboardingStore((s) => s.responses.deportes);
  const sports = deportesDraft?.sports ?? EMPTY_SPORTS_OBJ;
  const draft = useOnboardingStore((s) => s.responses.objetivos);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);

  const [goals, setGoals] = useState<TrainingGoal[]>(draft?.goals ?? []);
  const [event, setEvent] = useState<TargetEvent | null>(draft?.target_event ?? null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleGoal(g: TrainingGoal) {
    const next = goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g];
    setGoals(next);
    patchStep('objetivos', { goals: next, target_event: event });
  }

  function commitEvent(next: TargetEvent | null) {
    setEvent(next);
    patchStep('objetivos', { goals, target_event: next });
  }

  function refineWithAi() {
    if (!aiMessage.trim()) return;
    // Stub IA: respuesta determinista para demo. Backend SIKU real conectará.
    setAiResponse(
      'Perfecto. Apuntaré tu objetivo en SIKU y, cuando definamos la frecuencia, planificaré bloques de carga progresiva con un tapering de 2 semanas antes del evento.',
    );
  }

  const recommendedGoals = useMemo<ReadonlyArray<TrainingGoal>>(() => {
    if (event) return ['competition_prep', 'performance'];
    if (sports.includes('strength')) return ['strength_gain', 'performance'];
    if (sports.length === 0) return ['fun', 'maintenance'];
    return ['performance', 'maintenance'];
  }, [event, sports]);

  const canProceed = goals.length > 0;

  async function handleNext(): Promise<boolean> {
    if (!canProceed) return false;
    const payload = ObjetivosStepSchema.safeParse({ goals, target_event: event });
    if (!payload.success) return false;
    setSaving(true);
    try {
      await saveOnboardingStep({ step: 'objetivos', data: payload.data });
      saveStep('objetivos', payload.data);
      return true;
    } finally {
      setSaving(false);
    }
  }

  return (
    <WizardShell
      pageId="PAGE-R004.C040-onboarding-objetivos"
      figmaFrame="R004.C040"
      step="objetivos"
      canProceed={canProceed && !saving}
      saving={saving}
      onNext={handleNext}
      showSkipStep
    >
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {t.objetivos.title}
        </h1>
        <p className="text-[14px] leading-[1.5] text-[color:var(--color-text-muted)]">
          {t.objetivos.subtitle}
        </p>
      </header>

      {/* Goal chips */}
      <div
        className="mb-6 flex flex-wrap gap-2"
        role="group"
        aria-label="Objetivos"
        data-component-id="CMP-R004.C040-OBR-GoalChips"
      >
        {GOAL_ORDER.map((g) => {
          const active = goals.includes(g);
          const recommended = recommendedGoals.includes(g);
          return (
            <button
              key={g}
              type="button"
              onClick={() => toggleGoal(g)}
              aria-pressed={active}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                active
                  ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white shadow-[var(--shadow-sm)]'
                  : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)]/55 hover:bg-[color:var(--color-primary-soft)]/45',
              )}
            >
              {t.objetivos.goal_options[g]}
              {recommended && !active && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em]"
                  style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}
                >
                  ★ Sugerido
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Target event panel — R004.C042 */}
      <div
        className="mb-5 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/65 p-4"
        data-component-id="CMP-R004.C042-OBR-TargetEvent"
        data-figma-frame="R004.C042"
      >
        <div className="mb-2 flex items-start gap-2">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary)]">
            {t.objetivos.target_event_eyebrow}
          </span>
        </div>
        {!event && !showEventForm ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="text-[14px] font-semibold text-[color:var(--color-text-strong)]">
                {t.objetivos.target_event_title}
              </h3>
              <p className="text-[12.5px] leading-[1.45] text-[color:var(--color-text-muted)]">
                {t.objetivos.target_event_body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEventForm(true)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-[color:var(--color-primary)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold text-[color:var(--color-primary)] transition hover:bg-[color:var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            >
              <Plus size={13} aria-hidden="true" />
              {t.objetivos.target_event_cta_add}
            </button>
          </div>
        ) : event && !showEventForm ? (
          <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-primary)]/35 bg-[color:var(--color-surface)] px-3 py-2.5">
            <div className="flex items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{ background: 'var(--color-primary-soft)' }}
              >
                <CalendarDays
                  size={15}
                  className="text-[color:var(--color-primary)]"
                  aria-hidden="true"
                />
              </span>
              <div className="flex flex-col">
                <span className="text-[13.5px] font-semibold text-[color:var(--color-text-strong)]">
                  {event.name}
                </span>
                <span className="text-[11.5px] text-[color:var(--color-text-muted)]">
                  {event.date} · {t.deportes.sport_labels[event.sport]}{' '}
                  {event.distance_km ? `· ${event.distance_km} km` : ''}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowEventForm(true)}
                className="rounded-[var(--radius-sm)] px-2 py-1 text-[11.5px] font-medium text-[color:var(--color-primary)] hover:underline"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => commitEvent(null)}
                className="rounded-[var(--radius-sm)] p-1 text-[color:var(--color-text-muted)] hover:text-[color:var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
                aria-label="Quitar competición"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <EventForm
            initial={event}
            sports={sports.length ? sports : (['running'] as SportSlug[])}
            sportLabels={t.deportes.sport_labels}
            labels={{
              name: t.objetivos.target_event_form_name,
              date: t.objetivos.target_event_form_date,
              sport: t.objetivos.target_event_form_sport,
              distance: t.objetivos.target_event_form_distance,
            }}
            onCancel={() => setShowEventForm(false)}
            onSave={(next) => {
              commitEvent(next);
              setShowEventForm(false);
            }}
          />
        )}
      </div>

      {/* AI chat refinement — R004.C041 */}
      <div
        className="rounded-[var(--radius-lg)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)]/55 p-4"
        data-component-id="CMP-R004.C041-OBR-AIChat"
        data-figma-frame="R004.C041"
      >
        <div className="mb-2 flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[color:var(--color-accent)]"
            aria-hidden="true"
          >
            <Sparkles size={12} className="text-white" />
          </span>
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            {t.objetivos.ai_chat_eyebrow}
          </span>
        </div>
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={aiMessage}
            onChange={(e) => setAiMessage(e.target.value)}
            placeholder={t.objetivos.ai_chat_placeholder}
            className="flex-1 resize-none rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] placeholder:text-[color:var(--color-text-faint)] focus-visible:border-[color:var(--color-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent)]/25"
          />
          <button
            type="button"
            onClick={refineWithAi}
            disabled={!aiMessage.trim()}
            className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-accent)] px-3 text-[12.5px] font-semibold text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-accent)] disabled:opacity-50"
          >
            <MessageSquare size={13} aria-hidden="true" />
            Pedir
          </button>
        </div>
        {aiResponse && (
          <p className="mt-3 rounded-[var(--radius-md)] border border-[color:var(--color-accent)]/30 bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] leading-[1.5] text-[color:var(--color-text)]">
            <span className="font-semibold text-[color:var(--color-accent)]">SIKU: </span>
            {aiResponse}
          </p>
        )}
      </div>
    </WizardShell>
  );
}

interface EventFormProps {
  initial: TargetEvent | null;
  sports: ReadonlyArray<SportSlug>;
  sportLabels: Record<SportSlug, string>;
  labels: { name: string; date: string; sport: string; distance: string };
  onCancel: () => void;
  onSave: (event: TargetEvent) => void;
}

function EventForm({ initial, sports, sportLabels, labels, onCancel, onSave }: EventFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [date, setDate] = useState(initial?.date ?? '');
  const [sport, setSport] = useState<SportSlug>(initial?.sport ?? sports[0] ?? 'running');
  const [distance, setDistance] = useState<number | ''>(initial?.distance_km ?? '');

  const valid = name.trim().length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(date);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="flex flex-col gap-1 text-[12px]">
        <span className="font-semibold text-[color:var(--color-text-strong)]">{labels.name}</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Maratón Valencia 2026"
          className="h-10 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[13px] focus-visible:border-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25"
        />
      </label>
      <label className="flex flex-col gap-1 text-[12px]">
        <span className="font-semibold text-[color:var(--color-text-strong)]">{labels.date}</span>
        <input
          type="date"
          value={date}
          min="2026-04-26"
          onChange={(e) => setDate(e.target.value)}
          className="h-10 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[13px] focus-visible:border-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25"
        />
      </label>
      <label className="flex flex-col gap-1 text-[12px]">
        <span className="font-semibold text-[color:var(--color-text-strong)]">{labels.sport}</span>
        <select
          value={sport}
          onChange={(e) => setSport(e.target.value as SportSlug)}
          className="h-10 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[13px] focus-visible:border-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25"
        >
          {sports.map((s) => (
            <option key={s} value={s}>
              {sportLabels[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-[12px]">
        <span className="font-semibold text-[color:var(--color-text-strong)]">
          {labels.distance}
        </span>
        <input
          type="number"
          min={0}
          step={0.5}
          value={distance}
          onChange={(e) => setDistance(e.target.value === '' ? '' : Number(e.target.value))}
          placeholder="42.195"
          className="h-10 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[13px] focus-visible:border-[color:var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/25"
        />
      </label>
      <div className="col-span-full mt-1 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[12.5px] font-medium text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={!valid}
          onClick={() =>
            onSave({
              name: name.trim(),
              date,
              sport,
              distance_km: distance === '' ? undefined : Number(distance),
            })
          }
          className="rounded-[var(--radius-md)] bg-[color:var(--color-primary)] px-3 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          Guardar competición
        </button>
      </div>
    </div>
  );
}

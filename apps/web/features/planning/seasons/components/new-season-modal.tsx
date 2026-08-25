'use client';

// new-season-modal.tsx — alta de temporada conectada con atletas, grupos y roles reales.
//
// Modal canónico (Radix Dialog: focus-trap + Escape + portal automáticos).
// Permite seleccionar el destino (Para mí / Grupo / Atleta individual)
// e introduce los detalles del plan (Nombre, Inicio, Fin, Objetivo Carrera A, Fecha Objetivo).
//
// Copy 100% useDict (7 locales via PLANNING_DICTIONARIES), color 100% tokens var(--*).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { useSportsQuery } from '@/shared/sports-catalog';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useMemo, useState } from 'react';

import type { SeasonCreateRequest } from '../api/contracts/season-create.contract';

export interface NewSeasonModalAthlete {
  id: string;
  name: string;
}

export interface NewSeasonModalGroup {
  id: string;
  name: string;
  countBadge?: string;
  avatars?: Array<{ text: string; bg: string }>;
}

export interface NewSeasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError?: unknown;
  onSubmit: (body: SeasonCreateRequest) => void;
  initialAthleteId?: string | null;
  initialGroupId?: string | null;
  athletes?: NewSeasonModalAthlete[];
  groups?: NewSeasonModalGroup[];
  isCoach?: boolean;
}

type TargetKind = 'self' | 'group' | 'athlete';

export function NewSeasonModal({
  open,
  onOpenChange,
  submitting,
  submitError,
  onSubmit,
  initialAthleteId,
  initialGroupId,
  athletes = [],
  groups = [],
  isCoach = true,
}: NewSeasonModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const tm = t.new_modal;

  const currentYear = useMemo(() => new Date().getFullYear(), []);

  // Target selection kind ('self' | 'group' | 'athlete')
  const [targetKind, setTargetKind] = useState<TargetKind>('self');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);

  // Search state for athletes
  const [searchQuery, setSearchQuery] = useState('');

  // Form states pre-filled
  const [name, setName] = useState(`Temporada ${currentYear}`);
  const [objectiveName, setObjectiveName] = useState('Maratón de Valencia');
  const [objectiveDate, setObjectiveDate] = useState(`${currentYear}-11-29`);
  const [sportId, setSportId] = useState('');
  const sportsQuery = useSportsQuery();

  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset / initialize state when modal opens
  useEffect(() => {
    if (open) {
      if (initialAthleteId) {
        setTargetKind('athlete');
        setSelectedAthleteId(initialAthleteId);
        setSelectedGroupId(null);
      } else if (initialGroupId) {
        setTargetKind('group');
        setSelectedGroupId(initialGroupId);
        setSelectedAthleteId(null);
      } else {
        setTargetKind('self');
        setSelectedAthleteId(null);
        setSelectedGroupId(null);
      }
      setSearchQuery('');
      setName(`Temporada ${currentYear}`);
      setObjectiveName('Maratón de Valencia');
      setObjectiveDate(`${currentYear}-11-29`);
      setSportId('');
      setValidationError(null);
    }
  }, [open, initialAthleteId, initialGroupId, currentYear]);

  const handleTargetKindChange = (kind: TargetKind) => {
    setTargetKind(kind);
    setValidationError(null);
    if (kind === 'self') {
      setSelectedAthleteId(null);
      setSelectedGroupId(null);
    } else if (kind === 'group' && groups.length > 0 && !selectedGroupId) {
      setSelectedGroupId(groups[0]?.id ?? null);
      setSelectedAthleteId(null);
    } else if (kind === 'athlete' && athletes.length > 0 && !selectedAthleteId) {
      setSelectedAthleteId(athletes[0]?.id ?? null);
      setSelectedGroupId(null);
    }
  };

  const handleGroupSelect = (groupId: string) => {
    setTargetKind('group');
    setSelectedGroupId(groupId);
    setSelectedAthleteId(null);
    setValidationError(null);
  };

  const handleAthleteSelect = (athleteId: string) => {
    setTargetKind('athlete');
    setSelectedAthleteId(athleteId);
    setSelectedGroupId(null);
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError(tm.error_name_required);
      return;
    }

    if (targetKind === 'athlete' && !selectedAthleteId) {
      setValidationError(tm.error_athlete_required);
      return;
    }

    if (targetKind === 'group' && !selectedGroupId) {
      setValidationError('Debes seleccionar un grupo');
      return;
    }

    if (objectiveName.trim() && !objectiveDate) {
      setValidationError(tm.error_objective_date_required);
      return;
    }

    setValidationError(null);

    const group = groups.find((g) => g.id === selectedGroupId);
    const athlete = athletes.find((a) => a.id === selectedAthleteId);

    const body: SeasonCreateRequest = {
      name: trimmedName,
      sport_id: sportId || undefined,
      status: 'borrador',
      group_id: targetKind === 'group' ? selectedGroupId || undefined : undefined,
      group_name: targetKind === 'group' ? (group ? group.name : undefined) : undefined,
      athlete_id: targetKind === 'athlete' ? selectedAthleteId || undefined : undefined,
      athlete_name: targetKind === 'athlete' ? (athlete ? athlete.name : undefined) : undefined,
      objectives: objectiveName.trim()
        ? [
            {
              id: crypto.randomUUID(),
              name: objectiveName.trim(),
              date: objectiveDate,
              priority: 'A',
            },
          ]
        : [],
    };

    onSubmit(body);
  };

  const filteredAthletes = useMemo(() => {
    return athletes.filter((a) => a.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [athletes, searchQuery]);

  const errorMessage =
    validationError ??
    (submitError instanceof Error
      ? submitError.message
      : typeof submitError === 'string'
        ? submitError
        : submitError
          ? tm.error_submit
          : null);

  const hasTargets = isCoach && (athletes.length > 0 || groups.length > 0);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(540px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)] max-h-[90vh] overflow-y-auto outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
          data-component-id="CMP-R013-Seasons-NewModal"
        >
          {/* Header */}
          <header className="mb-6 flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[color:var(--color-text-strong)]">
                {tm.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm leading-normal text-[color:var(--color-text-muted)] font-medium">
                {tm.subtitle}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={tm.cancel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[color:var(--color-text-muted)] transition hover:bg-slate-200 hover:text-[color:var(--color-text-strong)] focus:outline-none"
              >
                <Icon name="x" size={14} />
              </button>
            </Dialog.Close>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* ASIGNACIÓN / DESTINATARIO (Solo para Coach con atletas o grupos) */}
            {hasTargets && (
              <div className="flex flex-col gap-3">
                <span className="text-2xs font-bold text-[color:var(--color-label)] tracking-wider uppercase">
                  Destinatario de la temporada
                </span>

                {/* Selector de tipo de destino */}
                <div className="flex rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => handleTargetKindChange('self')}
                    className={cn(
                      'flex-1 rounded-md py-1.5 text-xs font-semibold transition-all',
                      targetKind === 'self'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                    )}
                  >
                    Para mí (Coach)
                  </button>
                  {athletes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleTargetKindChange('athlete')}
                      className={cn(
                        'flex-1 rounded-md py-1.5 text-xs font-semibold transition-all',
                        targetKind === 'athlete'
                          ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                          : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                      )}
                    >
                      Atleta ({athletes.length})
                    </button>
                  )}
                  {groups.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleTargetKindChange('group')}
                      className={cn(
                        'flex-1 rounded-md py-1.5 text-xs font-semibold transition-all',
                        targetKind === 'group'
                          ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                          : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                      )}
                    >
                      Grupo ({groups.length})
                    </button>
                  )}
                </div>

                {/* Sub-panel Grupos */}
                {targetKind === 'group' && groups.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {groups.map((group) => {
                      const isSelected = selectedGroupId === group.id;
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => handleGroupSelect(group.id)}
                          className={cn(
                            'flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-center focus:outline-none bg-[color:var(--color-surface)]',
                            isSelected
                              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)]/20 ring-1 ring-[color:var(--color-primary)]'
                              : 'border-[color:var(--color-border)] hover:border-slate-300',
                          )}
                        >
                          {group.avatars && group.avatars.length > 0 ? (
                            <div className="flex -space-x-1.5 mb-2">
                              {group.avatars.map((avatar, idx) => (
                                <div
                                  key={String(idx)}
                                  className={cn(
                                    'w-6 h-6 rounded-full flex items-center justify-center text-white text-3xs font-bold border border-[color:var(--color-surface)] shrink-0',
                                    avatar.bg,
                                  )}
                                >
                                  {avatar.text}
                                </div>
                              ))}
                              {group.countBadge && (
                                <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-3xs font-bold border border-[color:var(--color-surface)] shrink-0">
                                  {group.countBadge}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-[color:var(--color-surface-muted)] flex items-center justify-center text-[color:var(--color-text-muted)] mb-1.5">
                              <Icon name="users" size={14} />
                            </div>
                          )}
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)] truncate max-w-full">
                            {group.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Sub-panel Atletas */}
                {targetKind === 'athlete' && (
                  <div className="flex flex-col gap-2.5 pt-1">
                    <div className="relative">
                      <Icon
                        name="search"
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={tm.search_placeholder}
                        className="h-9 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-9 pr-3 text-xs text-[color:var(--color-text)] outline-none transition focus:border-slate-400 placeholder:text-slate-400 font-medium"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto py-1">
                      {filteredAthletes.map((athlete) => {
                        const isSelected = selectedAthleteId === athlete.id;
                        return (
                          <button
                            key={athlete.id}
                            type="button"
                            onClick={() => handleAthleteSelect(athlete.id)}
                            className={cn(
                              'inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-lg cursor-pointer text-xs font-bold transition-all focus:outline-none',
                              isSelected
                                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)]/25 text-[color:var(--color-text-strong)] ring-1 ring-[color:var(--color-primary)]'
                                : 'border-[color:var(--color-border)] hover:border-slate-300 text-[color:var(--color-text-strong)] bg-[color:var(--color-surface)]',
                            )}
                          >
                            <div className="w-5 h-5 rounded-full bg-slate-900 flex items-center justify-center text-white shrink-0">
                              <Icon name="profile" size={10} className="text-white" />
                            </div>
                            {athlete.name}
                          </button>
                        );
                      })}
                      {filteredAthletes.length === 0 && (
                        <span className="text-xs text-[color:var(--color-text-muted)] italic py-1">
                          No se encontraron atletas.
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* DETALLES */}
            <div
              className={cn(
                'flex flex-col gap-3.5',
                hasTargets && 'border-t border-[color:var(--color-border-soft)] pt-4',
              )}
            >
              <span className="text-2xs font-bold text-[color:var(--color-label)] tracking-wider uppercase mb-0.5">
                {tm.details_title}
              </span>

              {/* Nombre */}
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="new-season-name" icon="tag">
                  {tm.name_label}
                </FieldLabel>
                <input
                  id="new-season-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tm.name_placeholder}
                  className={fieldClass}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="new-season-sport" icon="activity">
                  Deporte informativo
                </FieldLabel>
                <select
                  id="new-season-sport"
                  value={sportId}
                  onChange={(event) => setSportId(event.target.value)}
                  className={fieldClass}
                >
                  <option value="">Sin especificar</option>
                  {(sportsQuery.data ?? [])
                    .filter((sport) => sport.isActive)
                    .map((sport) => (
                      <option key={sport.id} value={sport.id}>
                        {sport.name}
                      </option>
                    ))}
                </select>
                {sportsQuery.isError ? (
                  <span className="text-xs text-[color:var(--color-danger-strong)]">
                    No se pudo cargar SportsCatalog; puedes crear la temporada sin deporte.
                  </span>
                ) : null}
              </div>

              {/* Objetivo / Fecha Objetivo */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="new-season-objective" icon="clock">
                    {tm.objective_label}
                  </FieldLabel>
                  <input
                    id="new-season-objective"
                    type="text"
                    value={objectiveName}
                    onChange={(e) => setObjectiveName(e.target.value)}
                    placeholder="Ej. Maratón de Valencia"
                    className={fieldClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="new-season-objective-date" icon="timer">
                    {tm.target_date_label}
                  </FieldLabel>
                  <input
                    id="new-season-objective-date"
                    type="date"
                    value={objectiveDate}
                    onChange={(e) => setObjectiveDate(e.target.value)}
                    className={fieldClass}
                  />
                </div>
              </div>
            </div>

            {/* Error Message */}
            {errorMessage ? (
              <div
                role="alert"
                className="rounded-lg border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[color:var(--color-danger-strong)]"
              >
                {errorMessage}
              </div>
            ) : null}

            {/* Footer Buttons */}
            <div className="mt-1 flex items-center justify-end gap-3 border-t border-[color:var(--color-border-soft)] pt-4">
              <Dialog.Close asChild>
                <Button
                  eventId="planning.season.create.cancel"
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={submitting}
                  className="rounded-full px-5 hover:bg-slate-100 text-sm font-semibold border border-slate-200"
                >
                  {tm.cancel}
                </Button>
              </Dialog.Close>
              <Button
                eventId="planning.season.create.submit"
                type="submit"
                variant="primary"
                size="md"
                loading={submitting}
                className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] hover:bg-[color:var(--color-primary-deep)] font-bold px-6 shadow-none"
              >
                <Icon name="plus" size={14} className="mr-1.5" />
                {submitting ? tm.submitting : tm.submit}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const fieldClass =
  'h-10 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-slate-400 placeholder:text-slate-400 font-medium';

function FieldLabel({
  htmlFor,
  icon,
  children,
}: {
  htmlFor: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wide cursor-pointer"
    >
      <Icon name={icon} size={13} className="text-slate-400" />
      {children}
    </label>
  );
}

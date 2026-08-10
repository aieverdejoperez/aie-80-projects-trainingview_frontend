// @ts-nocheck
'use client';

// new-season-modal.tsx — alta de temporada rediseñada según Figma.
//
// Modal canónico (Radix Dialog: focus-trap + Escape + portal automáticos).
// Permite seleccionar un grupo (Team) o un atleta individual (con buscador),
// e introduce los detalles del plan (Nombre, Inicio, Fin, Objetivo Carrera A, Fecha Objetivo).
//
// Copy 100% useDict (7 locales via PLANNING_DICTIONARIES), color 100% tokens var(--*).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { useSportsQuery } from '@/shared/sports-catalog';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';

import type { SeasonCreateRequest } from '../api/contracts/season-create.contract';

// Sport por defecto del alta.
interface GroupItem {
  id: string;
  name: string;
  countBadge: string;
  avatars: Array<{ text: string; bg: string }>;
}

const GROUPS_DATA: GroupItem[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Team 1',
    countBadge: '+5',
    avatars: [
      { text: 'MV', bg: 'bg-blue-600' },
      { text: 'LS', bg: 'bg-emerald-600' },
      { text: 'CR', bg: 'bg-orange-600' },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Team 2',
    countBadge: '+3',
    avatars: [
      { text: 'AP', bg: 'bg-emerald-600' },
      { text: 'JG', bg: 'bg-amber-800' },
      { text: 'NB', bg: 'bg-blue-600' },
    ],
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Team 3',
    countBadge: '+1',
    avatars: [
      { text: 'DR', bg: 'bg-orange-600' },
      { text: 'EM', bg: 'bg-emerald-600' },
    ],
  },
];

interface AthleteItem {
  id: string;
  name: string;
}

const ATHLETES_DATA: AthleteItem[] = [
  { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', name: 'Marc Vidal' },
  { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', name: 'Laura Sanz' },
  { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', name: 'Carlos Ruiz' },
  { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', name: 'Ana Pérez' },
];

const DEFAULT_ATHLETE_ID = ATHLETES_DATA[0]?.id ?? null;

export interface NewSeasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (body: SeasonCreateRequest) => void;
}

export function NewSeasonModal({
  open,
  onOpenChange,
  submitting,
  submitError,
  onSubmit,
}: NewSeasonModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const tm = t.new_modal;

  // Selected state
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(DEFAULT_ATHLETE_ID);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  // Form states pre-filled with Figma defaults or dynamic defaults
  const [name, setName] = useState('Temporada 2026');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState('2026-12-31');
  const [objectiveName, setObjectiveName] = useState('Maratón de Valencia');
  const [objectiveDate, setObjectiveDate] = useState('2026-11-29');
  const [sportId, setSportId] = useState('');
  const sportsQuery = useSportsQuery('selectable');

  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset to Figma defaults when opened
  useEffect(() => {
    if (open) {
      setSelectedGroupId(null);
      setSelectedAthleteId(DEFAULT_ATHLETE_ID);
      setSearchQuery('');
      setName('Temporada 2026');
      setStartDate(format(new Date(), 'yyyy-MM-dd'));
      setEndDate('2026-12-31');
      setObjectiveName('Maratón de Valencia');
      setObjectiveDate('2026-11-29');
      setSportId('');
      setValidationError(null);
    }
  }, [open]);

  const handleGroupSelect = (groupId: string) => {
    setSelectedGroupId(groupId);
    setSelectedAthleteId(null);
  };

  const handleAthleteSelect = (athleteId: string) => {
    setSelectedAthleteId(athleteId);
    setSelectedGroupId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError(tm.error_name_required);
      return;
    }
    if (!startDate || !endDate || endDate <= startDate) {
      setValidationError(tm.error_dates_order);
      return;
    }
    if (!selectedGroupId && !selectedAthleteId) {
      setValidationError(tm.error_athlete_required);
      return;
    }
    if (objectiveName.trim() && !objectiveDate) {
      setValidationError(tm.error_objective_date_required);
      return;
    }

    setValidationError(null);

    const group = GROUPS_DATA.find((g) => g.id === selectedGroupId);
    const athlete = ATHLETES_DATA.find((a) => a.id === selectedAthleteId);

    const body: SeasonCreateRequest = {
      name: trimmedName,
      sport_id: sportId || undefined,
      start_date: startDate,
      end_date: endDate,
      status: 'borrador',
      group_id: selectedGroupId || undefined,
      group_name: group ? group.name : undefined,
      athlete_id: selectedAthleteId || undefined,
      athlete_name: athlete ? athlete.name : undefined,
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

  const filteredAthletes = ATHLETES_DATA.filter((a) =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const errorMessage = validationError ?? (submitError ? tm.error_submit : null);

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
            {/* GRUPOS */}
            <div className="flex flex-col gap-2">
              <span className="text-2xs font-bold text-[color:var(--color-label)] tracking-wider uppercase">
                {tm.groups_title}
              </span>
              <div className="grid grid-cols-3 gap-3">
                {GROUPS_DATA.map((group) => {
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
                      {/* Overlapping Avatars */}
                      <div className="flex -space-x-1.5 mb-2.5">
                        {group.avatars.map((avatar, idx) => (
                          <div
                            key={idx}
                            className={cn(
                              'w-6 h-6 rounded-full flex items-center justify-center text-white text-3xs font-bold border border-[color:var(--color-surface)] shrink-0',
                              avatar.bg,
                            )}
                          >
                            {avatar.text}
                          </div>
                        ))}
                        <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-3xs font-bold border border-[color:var(--color-surface)] shrink-0">
                          {group.countBadge}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                        {group.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* INDIVIDUAL */}
            <div className="flex flex-col gap-2.5">
              <span className="text-2xs font-bold text-[color:var(--color-label)] tracking-wider uppercase">
                {tm.individual_title}
              </span>
              {/* Search Bar */}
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
                  className="h-10 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-10 pr-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-slate-400 placeholder:text-slate-400 font-medium"
                />
              </div>

              {/* Athletes Chips */}
              <div className="flex flex-wrap gap-2">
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
              </div>
            </div>

            {/* DETALLES */}
            <div className="flex flex-col gap-3.5 border-t border-slate-100 pt-4">
              <span className="text-2xs font-bold text-[color:var(--color-label)] tracking-wider uppercase mb-1">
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

              {/* Inicio / Fin */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="new-season-start" icon="clock">
                    {tm.start_label}
                  </FieldLabel>
                  <input
                    id="new-season-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={fieldClass}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="new-season-end" icon="fork">
                    {tm.end_label}
                  </FieldLabel>
                  <input
                    id="new-season-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={fieldClass}
                  />
                </div>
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
            <div className="mt-2 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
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

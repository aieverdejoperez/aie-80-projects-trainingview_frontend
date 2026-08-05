'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';
import {
  type AthleteIntensityZone,
  athleteIntensityZoneCode,
  useAthleteProfileQuery,
} from '@/shared/athlete-profile';
import { useSportDisciplinesQuery, useSportsQuery } from '@/shared/sports-catalog';
import { AutoSkeleton, Input } from '@/shared/ui';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Activity, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  MacrocycleCreator as Macrocycle,
  MesocycleCreator as Mesocycle,
  MicrocycleCreator as Microcycle,
  Session,
} from '../api/contracts/planning-creator.contract';
import type { PlanningPersistence } from '../use-planning-persistence';

// Acentos de los TIPOS de sesión (resistencia, fuerza, velocidad…). No son deportes
// y su color nunca salió del catálogo: son tokens semánticos del tema. Antes tres de
// ellos usaban la paleta de deportes duplicada que se retiró de theme.css.
const SESSION_TYPES: Array<{ value: string; label: string; color: string }> = [
  { value: 'endurance', label: 'Resistencia', color: 'var(--color-planning-pill)' },
  { value: 'strength', label: 'Fuerza', color: 'var(--color-bussines)' },
  { value: 'speed', label: 'Velocidad', color: 'var(--color-warn)' },
  { value: 'technique', label: 'Técnica', color: 'var(--color-info)' },
  { value: 'recovery', label: 'Recuperación', color: 'var(--color-success)' },
  { value: 'test', label: 'Test', color: 'var(--color-primary)' },
];

const INTENSITY_LABELS: Record<Session['intensity'], string> = {
  low: 'Baja',
  moderate: 'Media',
  high: 'Alta',
  maximal: 'Máxima',
};

const INTENSITY_DOT: Record<Session['intensity'], string> = {
  low: 'bg-[color:var(--color-success)]',
  moderate: 'bg-[color:var(--color-info)]',
  high: 'bg-[color:var(--color-warn)]',
  maximal: 'bg-[color:var(--color-danger)]',
};

export function MicroDayBoard({
  macro,
  meso,
  micro,
  persistence,
  onClose,
}: {
  macro: Macrocycle;
  meso: Mesocycle;
  micro: Microcycle;
  persistence: PlanningPersistence;
  onClose?: () => void;
}) {
  const { createSession: addSession, updateSession, deleteSession: removeSession } = persistence;
  const sportsQuery = useSportsQuery('selectable');
  const disciplinesQuery = useSportDisciplinesQuery('selectable');
  const athleteProfileQuery = useAthleteProfileQuery();
  const sportNames = new Map((sportsQuery.data ?? []).map((sport) => [sport.id, sport.name]));
  const disciplineOptions = (disciplinesQuery.data ?? [])
    .filter((discipline) => discipline.isActive)
    .map((discipline) => ({
      id: discipline.id,
      label: `${sportNames.get(discipline.sportId) ?? 'Deporte'} · ${discipline.name}`,
    }));

  const totalSessions = micro.days.reduce((acc, d) => acc + d.sessions.length, 0);
  const totalMin = micro.days.reduce(
    (acc, d) => acc + d.sessions.reduce((a, s) => a + s.duration_min, 0),
    0,
  );

  return (
    <section
      key={micro.id}
      className="tv-fade-up overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border)] px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]">
            <Activity className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h4 className="truncate text-sm font-semibold leading-tight text-[color:var(--color-text-strong)]">
              {micro.name}
            </h4>
            <p className="text-2xs tabular-nums text-[color:var(--color-text-muted)]">
              {micro.days.length} días
              <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
              <strong className="font-semibold text-[color:var(--color-text)]">
                {totalSessions}
              </strong>{' '}
              sesiones
              <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
              <strong className="font-semibold text-[color:var(--color-text)]">
                {Math.round(totalMin / 60)}h {totalMin % 60}m
              </strong>
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tablero"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 gap-px bg-[color:var(--color-border-soft)] sm:grid-cols-7">
        {micro.days.map((day) => {
          const date = parseISO(day.date);
          return (
            <div
              key={day.id}
              className="tv-row-in flex min-h-[180px] flex-col gap-2 bg-[color:var(--color-surface)] p-3"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]">
                  {format(date, 'EEE', { locale: es })}
                </span>
                <span className="text-lg font-semibold tabular-nums leading-none text-[color:var(--color-text-strong)]">
                  {format(date, 'd')}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-1.5">
                {day.sessions.length === 0 ? (
                  <p className="mt-1 text-2xs text-[color:var(--color-text-faint)]">Sin sesiones</p>
                ) : (
                  day.sessions.map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      disciplineOptions={disciplineOptions}
                      athleteZones={
                        athleteProfileQuery.data?.disciplines.find(
                          (discipline) => discipline.disciplineId === session.sport_discipline_id,
                        )?.zones
                      }
                      zonesPending={athleteProfileQuery.isPending}
                      onUpdate={(patch) =>
                        updateSession(macro.id, meso.id, micro.id, day.id, session.id, patch)
                      }
                      onRemove={() =>
                        removeSession(macro.id, meso.id, micro.id, day.id, session.id)
                      }
                    />
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => addSession(macro.id, meso.id, micro.id, day.id)}
                className="mt-auto inline-flex h-8 items-center justify-center gap-1 rounded-md border border-dashed border-[color:var(--color-border)] text-2xs font-medium text-[color:var(--color-text-muted)] transition-[border-color,color,background-color] duration-150 hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-primary)]"
                aria-label={`Añadir sesión al ${format(date, 'EEE d', { locale: es })}`}
              >
                <Plus className="h-3 w-3" /> Sesión
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SessionCard({
  session,
  disciplineOptions,
  athleteZones,
  zonesPending,
  onUpdate,
  onRemove,
}: {
  session: Session;
  disciplineOptions: Array<{ id: string; label: string }>;
  athleteZones: AthleteIntensityZone[] | undefined;
  zonesPending: boolean;
  onUpdate: (patch: Partial<Session>) => void;
  onRemove: () => void;
}) {
  const typeMeta = SESSION_TYPES.find((t) => t.value === session.type) ?? SESSION_TYPES[0]!;
  const [nameDraft, setNameDraft] = useState(session.name);
  const [durationDraft, setDurationDraft] = useState(String(session.duration_min));

  useEffect(() => setNameDraft(session.name), [session.name]);
  useEffect(() => setDurationDraft(String(session.duration_min)), [session.duration_min]);

  const commitName = () => {
    const name = nameDraft.trim() || session.name;
    setNameDraft(name);
    if (name !== session.name) onUpdate({ name });
  };
  const commitDuration = () => {
    const duration = Math.min(600, Math.max(0, Number.parseInt(durationDraft, 10) || 0));
    setDurationDraft(String(duration));
    if (duration !== session.duration_min) onUpdate({ duration_min: duration });
  };

  return (
    <div className="group/sess tv-pop-in relative flex flex-col gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-2 transition-[border-color,box-shadow] duration-150 hover:border-[color:var(--color-text-faint)] hover:shadow-[var(--shadow-sm)]">
      <div className="flex items-start gap-1.5">
        <span
          className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: typeMeta.color }}
          aria-hidden="true"
        />
        <Input
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={commitName}
          aria-label="Nombre de la sesión"
          className="h-6 flex-1 border-0 bg-transparent p-0 text-xs font-medium leading-tight text-[color:var(--color-text-strong)] focus:ring-0"
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label="Eliminar sesión"
          className="inline-flex h-5 w-5 items-center justify-center rounded text-[color:var(--color-text-faint)] opacity-0 transition group-hover/sess:opacity-100 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-danger)]"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      <div className="flex items-center gap-1">
        <Select value={session.type} onValueChange={(v: string) => onUpdate({ type: v })}>
          <SelectTrigger className="h-6 flex-1 border-0 bg-[color:var(--color-surface-muted)] px-1.5 text-2xs [&>svg]:h-3 [&>svg]:w-3">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SESSION_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="number"
          min={0}
          max={600}
          value={durationDraft}
          onChange={(event) => setDurationDraft(event.target.value)}
          onBlur={commitDuration}
          aria-label="Duración en minutos"
          className="h-6 w-14 border-0 bg-[color:var(--color-surface-muted)] px-1.5 text-center text-2xs tabular-nums focus:ring-0"
        />
        <span className="text-2xs text-[color:var(--color-text-muted)]">min</span>
      </div>

      <Select
        value={session.sport_discipline_id}
        onValueChange={(value: string) => onUpdate({ sport_discipline_id: value, zones: [] })}
      >
        <SelectTrigger
          aria-label="Disciplina"
          className={cn(
            'h-6 w-full bg-[color:var(--color-surface-muted)] px-1.5 text-2xs',
            !session.sport_discipline_id && 'border-[color:var(--color-danger)]',
          )}
        >
          <SelectValue placeholder="Selecciona disciplina" />
        </SelectTrigger>
        <SelectContent>
          {disciplineOptions.map((discipline) => (
            <SelectItem key={discipline.id} value={discipline.id}>
              {discipline.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {session.sport_discipline_id && (
        <SessionZonePicker
          availableZones={athleteZones}
          selectedZones={session.zones ?? []}
          durationMinutes={session.duration_min}
          pending={zonesPending}
          onChange={(zones) => onUpdate({ zones })}
        />
      )}

      <div className="flex items-center justify-between">
        <Select
          value={session.intensity}
          onValueChange={(v: string) => onUpdate({ intensity: v as Session['intensity'] })}
        >
          <SelectTrigger
            aria-label="Intensidad"
            className="h-5 gap-1 border-0 bg-transparent px-0 text-2xs [&>svg]:hidden"
          >
            <span
              className={cn(
                'inline-block h-1.5 w-1.5 shrink-0 rounded-full',
                INTENSITY_DOT[session.intensity],
              )}
              aria-hidden="true"
            />
            <span>{INTENSITY_LABELS[session.intensity]}</span>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(INTENSITY_LABELS) as Session['intensity'][]).map((key) => (
              <SelectItem key={key} value={key}>
                {INTENSITY_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="inline-flex items-center rounded px-1.5 py-0.5 text-3xs font-medium bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
          {typeMeta.label}
        </span>
      </div>
    </div>
  );
}

function distributeZoneMinutes(codes: string[], durationMinutes: number) {
  if (codes.length === 0) return [];
  const base = Math.floor(durationMinutes / codes.length);
  const remainder = durationMinutes % codes.length;
  return codes.map((zone, index) => ({
    zone,
    minutes: base + (index < remainder ? 1 : 0),
  }));
}

function SessionZonePicker({
  availableZones,
  selectedZones,
  durationMinutes,
  pending,
  onChange,
}: {
  availableZones: AthleteIntensityZone[] | undefined;
  selectedZones: NonNullable<Session['zones']>;
  durationMinutes: number;
  pending: boolean;
  onChange: (zones: NonNullable<Session['zones']>) => void;
}) {
  if (pending) {
    return <AutoSkeleton variant="text" lines={1} className="h-3 w-20" />;
  }

  if (!availableZones?.length) {
    return (
      <p className="text-2xs text-[color:var(--color-warn)]">
        Configura esta disciplina y sus zonas en Perfil → Deporte.
      </p>
    );
  }

  const selectedCodes = new Set(selectedZones.map((zone) => zone.zone));
  const toggle = (code: string) => {
    const codes = selectedCodes.has(code)
      ? [...selectedCodes].filter((item) => item !== code)
      : [...selectedCodes, code];
    onChange(distributeZoneMinutes(codes, durationMinutes));
  };

  return (
    <div className="space-y-1.5">
      <span className="text-2xs font-medium text-[color:var(--color-text-muted)]">
        Zonas propias
      </span>
      <div className="flex flex-wrap gap-1">
        {availableZones.map((zone) => {
          const code = athleteIntensityZoneCode(zone);
          const selected = selectedCodes.has(code);
          return (
            <button
              key={zone.zoneId}
              type="button"
              aria-pressed={selected}
              title={zone.label}
              onClick={() => toggle(code)}
              className={cn(
                'rounded-md border px-1.5 py-1 text-2xs font-semibold',
                selected
                  ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)]',
              )}
            >
              {code}
            </button>
          );
        })}
      </div>
      {selectedZones.map((selected) => {
        const label =
          availableZones.find((zone) => athleteIntensityZoneCode(zone) === selected.zone)?.label ??
          selected.zone;
        return (
          <label key={selected.zone} className="flex items-center justify-between gap-2 text-2xs">
            <span className="truncate text-[color:var(--color-text-muted)]">{label}</span>
            <span className="flex items-center gap-1">
              <Input
                type="number"
                min={0}
                max={600}
                aria-label={`Minutos en ${label}`}
                value={selected.minutes ?? 0}
                onChange={(event) =>
                  onChange(
                    selectedZones.map((zone) =>
                      zone.zone === selected.zone
                        ? {
                            ...zone,
                            minutes: Math.min(
                              600,
                              Math.max(0, Number.parseInt(event.target.value, 10) || 0),
                            ),
                          }
                        : zone,
                    ),
                  )
                }
                className="h-6 w-14 px-1.5 text-center text-2xs"
              />
              min
            </span>
          </label>
        );
      })}
    </div>
  );
}

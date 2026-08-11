'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { Activity, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
  {
    value: 'endurance',
    label: 'Resistencia',
    color: 'var(--color-planning-pill)',
  },
  { value: 'strength', label: 'Fuerza', color: 'var(--color-bussines)' },
  { value: 'speed', label: 'Velocidad', color: 'var(--color-warn)' },
  { value: 'technique', label: 'Técnica', color: 'var(--color-info)' },
  { value: 'recovery', label: 'Recuperación', color: 'var(--color-success)' },
  { value: 'test', label: 'Test', color: 'var(--color-primary)' },
];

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
  const sportsQuery = useSportsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();
  const athleteProfileQuery = useAthleteProfileQuery();
  const sportById = new Map((sportsQuery.data ?? []).map((sport) => [sport.id, sport]));
  const disciplineOptions = (disciplinesQuery.data ?? [])
    .filter((discipline) => discipline.isActive)
    .map((discipline) => {
      const sport = sportById.get(discipline.sportId);
      return {
        id: discipline.id,
        label: discipline.name,
        sportName: sport?.name ?? 'Deporte',
        // Un deporte sin color en el catálogo cae al gris del tema, no a un hex a mano:
        // en oscuro un #888888 fijo se queda flotando sobre el fondo.
        color: sport?.colorHex ?? 'var(--color-text-faint)',
      };
    });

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
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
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
                  {format(date, 'd')}{' '}
                  <span className="text-sm font-normal text-[color:var(--color-text-muted)]">
                    {format(date, 'MMM', { locale: es })}
                  </span>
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
                      athleteDiscipline={athleteProfileQuery.data?.disciplines.find(
                        (discipline) => discipline.disciplineId === session.sport_discipline_id,
                      )}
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
                onClick={() => {
                  const defaultDisciplineId =
                    athleteProfileQuery.data?.disciplines?.[0]?.disciplineId;
                  addSession(macro.id, meso.id, micro.id, day.id, defaultDisciplineId);
                }}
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
  athleteDiscipline,
  zonesPending,
  onUpdate,
  onRemove,
}: {
  session: Session;
  disciplineOptions: Array<{ id: string; label: string; sportName: string; color: string }>;
  athleteDiscipline: import('@/shared/athlete-profile').AthleteDiscipline | undefined;
  zonesPending: boolean;
  onUpdate: (patch: Partial<Session>) => void;
  onRemove: () => void;
}) {
  const [nameDraft, setNameDraft] = useState(session.name);
  const [selectedMetricId, setSelectedMetricId] = useState<string>('');
  const [modalityOpen, setModalityOpen] = useState(false);
  const [modalitySearch, setModalitySearch] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setNameDraft(session.name), [session.name]);
  useEffect(() => {
    if (athleteDiscipline && athleteDiscipline.metrics.length > 0 && !selectedMetricId) {
      setSelectedMetricId(athleteDiscipline.metrics[0]!.metricId);
    }
  }, [athleteDiscipline, selectedMetricId]);

  const commitName = () => {
    const name = nameDraft.trim() || session.name;
    setNameDraft(name);
    if (name !== session.name) onUpdate({ name });
  };

  return (
    <div className="group/sess tv-pop-in relative flex flex-col gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-2 transition-[border-color,box-shadow] duration-150 hover:border-[color:var(--color-text-faint)] hover:shadow-[var(--shadow-sm)]">
      <div className="flex items-start gap-1.5">
        <Input
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={commitName}
          aria-label="Nombre de la sesión"
          className="h-6 flex-1 border-0 bg-transparent p-0 text-xs font-semibold leading-tight text-[color:var(--color-text-strong)] focus:ring-0"
          placeholder="Nombre de sesión"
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

      <Popover open={modalityOpen} onOpenChange={setModalityOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Modalidad"
            className={cn(
              'flex h-7 w-full items-center justify-between rounded-md border border-transparent bg-[color:var(--color-surface-muted)] px-2 text-xs hover:bg-[color:var(--color-surface-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]',
              !session.sport_discipline_id && 'border-[color:var(--color-danger)]',
            )}
          >
            {(() => {
              const selectedModality = disciplineOptions.find(
                (d) => d.id === session.sport_discipline_id,
              );
              if (selectedModality) {
                return (
                  <div className="flex items-center gap-2 overflow-hidden">
                    <span
                      className="h-2.5 w-2.5 flex-shrink-0 rounded-sm"
                      style={{ backgroundColor: selectedModality.color }}
                    />
                    <span className="truncate">{selectedModality.label}</span>
                  </div>
                );
              }
              return (
                <span className="text-[color:var(--color-text-faint)]">Selecciona modalidad</span>
              );
            })()}
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] min-w-[200px] p-0"
          align="start"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            searchInputRef.current?.focus();
          }}
        >
          <div className="flex items-center gap-1.5 border-b border-[color:var(--color-border)] px-2 py-1.5">
            <Search className="h-3.5 w-3.5 text-[color:var(--color-text-faint)]" />
            <Input
              ref={searchInputRef}
              value={modalitySearch}
              onChange={(e) => setModalitySearch(e.target.value)}
              placeholder="Buscar modalidad..."
              className="h-6 flex-1 border-0 bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="max-h-60 overflow-auto py-1">
            {(() => {
              const filtered = disciplineOptions.filter(
                (d) =>
                  d.label.toLowerCase().includes(modalitySearch.toLowerCase()) ||
                  d.sportName.toLowerCase().includes(modalitySearch.toLowerCase()),
              );

              if (filtered.length === 0) {
                return (
                  <p className="p-2 text-center text-xs text-[color:var(--color-text-faint)]">
                    No se encontraron resultados.
                  </p>
                );
              }

              return filtered.map((discipline) => (
                <button
                  key={discipline.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ sport_discipline_id: discipline.id, zones: [] });
                    setSelectedMetricId('');
                    setModalityOpen(false);
                    setModalitySearch('');
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs transition-colors hover:bg-[color:var(--color-surface-muted)]',
                    session.sport_discipline_id === discipline.id &&
                      'bg-[color:var(--color-surface-muted)] font-medium',
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-sm"
                    style={{ backgroundColor: discipline.color }}
                  />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate">{discipline.label}</span>
                    <span className="truncate text-[10px] leading-tight text-[color:var(--color-text-faint)]">
                      {discipline.sportName}
                    </span>
                  </div>
                </button>
              ));
            })()}
          </div>
        </PopoverContent>
      </Popover>

      {session.sport_discipline_id && athleteDiscipline && athleteDiscipline.metrics.length > 0 && (
        <Select value={selectedMetricId} onValueChange={setSelectedMetricId}>
          <SelectTrigger
            aria-label="Perfil de intensidad"
            className="h-7 w-full bg-[color:var(--color-surface-muted)] px-2 text-xs"
          >
            <SelectValue placeholder="Perfil de intensidad" />
          </SelectTrigger>
          <SelectContent>
            {athleteDiscipline.metrics.map((metric) => (
              <SelectItem key={metric.metricId} value={metric.metricId}>
                {metric.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {session.sport_discipline_id && (
        <SessionZonePicker
          availableZones={athleteDiscipline?.zones}
          selectedZones={session.zones ?? []}
          pending={zonesPending}
          onChange={(zones) => {
            const totalMin = zones.reduce((acc, z) => acc + (z.minutes ?? 0), 0);
            onUpdate({ zones, duration_min: totalMin });
          }}
        />
      )}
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
  pending,
  onChange,
}: {
  availableZones: AthleteIntensityZone[] | undefined;
  selectedZones: NonNullable<Session['zones']>;
  pending: boolean;
  onChange: (zones: NonNullable<Session['zones']>) => void;
}) {
  if (pending) {
    return <AutoSkeleton variant="text" lines={1} className="h-3 w-20" />;
  }

  const defaultZones = ['Z1', 'Z2', 'Z3'];
  const zonesToRender = availableZones?.length
    ? availableZones.map((z) => ({ code: athleteIntensityZoneCode(z), label: z.label }))
    : defaultZones.map((z) => ({ code: z, label: z }));

  const getMinutesForZone = (code: string) => {
    return selectedZones.find((z) => z.zone === code)?.minutes ?? 0;
  };

  const updateZoneTime = (code: string, hours: number, minutes: number) => {
    const totalMin = hours * 60 + minutes;

    const newZones = [...selectedZones];
    const existing = newZones.findIndex((z) => z.zone === code);

    if (existing >= 0) {
      if (totalMin === 0) {
        newZones.splice(existing, 1);
      } else {
        newZones[existing] = {
          zone: newZones[existing]!.zone,
          minutes: totalMin,
          distance_km: newZones[existing]!.distance_km,
        };
      }
    } else if (totalMin > 0) {
      // `code` viene de la lista de zonas que pinta este mismo componente, así que es
      // una zona válida; el estrechamiento se escribe con el tipo del contrato y no con
      // `any`, que apagaría la comprobación de las otras dos propiedades del objeto.
      newZones.push({
        zone: code as NonNullable<Session['zones']>[number]['zone'],
        minutes: totalMin,
        distance_km: undefined,
      });
    }

    onChange(newZones);
  };

  return (
    <div className="mt-1 space-y-1">
      <div className="flex items-center text-[10px] font-medium text-[color:var(--color-text-muted)]">
        <div className="w-10 flex-shrink-0">Zona</div>
        <div className="flex flex-1 justify-end gap-3 pr-1">
          <span className="w-10 text-center">hh</span>
          <span className="w-10 text-center">mm</span>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {zonesToRender.map((z) => {
          const totalMin = getMinutesForZone(z.code);
          const h = Math.floor(totalMin / 60);
          const m = totalMin % 60;
          return (
            <div key={z.code} className="flex items-center gap-2">
              <span
                className="w-10 flex-shrink-0 truncate text-xs font-medium text-[color:var(--color-text)]"
                title={z.label}
              >
                {z.code}
              </span>
              <div className="flex flex-1 justify-end gap-3">
                <Input
                  type="number"
                  min={0}
                  max={24}
                  value={h || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateZoneTime(z.code, Number.parseInt(e.target.value, 10) || 0, m)
                  }
                  className="h-7 w-10 px-1 text-center text-xs tabular-nums"
                />
                <Input
                  type="number"
                  min={0}
                  max={59}
                  value={m || ''}
                  placeholder="0"
                  onChange={(e) =>
                    updateZoneTime(z.code, h, Number.parseInt(e.target.value, 10) || 0)
                  }
                  className="h-7 w-10 px-1 text-center text-xs tabular-nums"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

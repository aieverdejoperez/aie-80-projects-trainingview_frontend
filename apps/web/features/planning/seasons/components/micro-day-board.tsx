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
import { AutoSkeleton, Input, SportTile } from '@/shared/ui';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Activity, Check, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  MacrocycleCreator as Macrocycle,
  MesocycleCreator as Mesocycle,
  MicrocycleCreator as Microcycle,
  Session,
} from '../api/contracts/planning-creator.contract';
import { useDisciplineSystemZonesQuery } from '../api/queries/use-discipline-system-zones';
import type { PlanningPersistence } from '../use-planning-persistence';

/** «1h 30m», «45m». Sin ceros a la izquierda ni «0h» delante de los minutos. */
function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/**
 * Pastilla de la zona con SU color, el mismo de `--color-zone-1..5` que usan el board de
 * temporada, el calendario y el panel de zonas. Fuera de ese rango —Z0, o una Z6 que el
 * backend numere de más— gris honesto: reciclar un color que en el resto del producto
 * significa otra intensidad es peor que no tener color.
 *
 * La tinta es SIEMPRE la invariante (`--color-on-zone`, negro), nunca la del tema: sobre
 * el verde de Z1, `--color-text-strong` se vuelve blanco en los temas oscuros y la
 * etiqueta desaparece. Es la regla que persigue `scripts/audit-ink-on-color.mjs`.
 */
function zoneChipStyle(code: string): React.CSSProperties {
  // «Z3A» → 3. Las subzonas comparten el color de su zona madre, que es lo correcto: la
  // letra distingue la subzona, el color sigue diciendo la intensidad.
  const n = Number.parseInt(code.replace(/[^0-9]/g, ''), 10);
  const hasToken = n >= 1 && n <= 5;
  return {
    backgroundColor: hasToken ? `var(--color-zone-${n})` : 'var(--color-border)',
    color: 'var(--color-on-zone)',
  };
}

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
        // El CÓDIGO del deporte, para poder pintar su pictograma. Antes sólo viajaba el
        // color, que es lo que obligaba a representar el deporte con un cuadrado.
        sportCode: sport?.code ?? '',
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

      <div className="grid grid-cols-1 items-start gap-px bg-[color:var(--color-border-soft)] sm:grid-cols-7">
        {micro.days.map((day) => {
          const date = parseISO(day.date);
          const dayMinutes = day.sessions.reduce((sum, s) => sum + s.duration_min, 0);
          return (
            <div
              key={day.id}
              className="tv-row-in flex min-h-[180px] flex-col gap-2 bg-[color:var(--color-surface)] p-3"
            >
              {/* La cabecera del día dice el día Y SU CARGA. Sin la cifra, las siete
                  columnas no se pueden comparar entre sí: había que abrir cada tarjeta y
                  sumar zonas a ojo para saber si el martes pesaba más que el jueves, que
                  es LA pregunta que se hace uno mirando una semana. */}
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]">
                  {format(date, 'EEE', { locale: es })}
                </span>
                <div className="flex items-baseline gap-2">
                  {dayMinutes > 0 && (
                    <span className="rounded-[var(--radius-sm)] bg-[color:var(--color-surface-inset)] px-1.5 py-0.5 text-3xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
                      {formatMinutes(dayMinutes)}
                    </span>
                  )}
                  <span className="text-lg font-semibold tabular-nums leading-none text-[color:var(--color-text-strong)]">
                    {format(date, 'd')}{' '}
                    <span className="text-sm font-normal text-[color:var(--color-text-muted)]">
                      {format(date, 'MMM', { locale: es })}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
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
                      athleteDisciplines={athleteProfileQuery.data?.disciplines}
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
                  let lastModality = '';
                  for (let i = micro.days.length - 1; i >= 0; i--) {
                    const day = micro.days[i];
                    if (!day) continue;
                    const sessions = day.sessions;
                    for (let j = sessions.length - 1; j >= 0; j--) {
                      const session = sessions[j];
                      if (session?.sport_discipline_id) {
                        lastModality = session.sport_discipline_id;
                        break;
                      }
                    }
                    if (lastModality) break;
                  }

                  const defaultDisciplineId =
                    lastModality || athleteProfileQuery.data?.disciplines?.[0]?.disciplineId || '';

                  const newName = lastModality
                    ? (disciplineOptions.find((d) => d.id === lastModality)?.label ??
                      'Nueva sesión')
                    : 'Nueva sesión';

                  addSession(macro.id, meso.id, micro.id, day.id, defaultDisciplineId, newName);
                }}
                className="mt-auto inline-flex h-8 items-center justify-center gap-1 rounded-md border border-dashed border-[color:var(--color-border)] text-2xs font-medium text-[color:var(--color-on-primary)] transition-[border-color,color,background-color] duration-150 hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary)] hover:text-[color:var(--color-on-primary)]"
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
  athleteDisciplines,
  zonesPending,
  onUpdate,
  onRemove,
}: {
  session: Session;
  disciplineOptions: Array<{
    id: string;
    label: string;
    sportName: string;
    sportCode: string;
    color: string;
  }>;
  athleteDiscipline: import('@/shared/athlete-profile').AthleteDiscipline | undefined;
  /** Todas las disciplinas del atleta: son las que suben arriba del selector. */
  athleteDisciplines:
    | ReadonlyArray<import('@/shared/athlete-profile').AthleteDiscipline>
    | undefined;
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
      setSelectedMetricId(athleteDiscipline.metrics[0]?.metricId ?? '');
    }
  }, [athleteDiscipline, selectedMetricId]);

  const commitName = () => {
    const name = nameDraft.trim() || session.name;
    setNameDraft(name);
    if (name !== session.name) onUpdate({ name });
  };

  return (
    <div className="group/sess tv-pop-in relative flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-2.5 transition-[border-color,box-shadow] duration-150 hover:border-[color:var(--color-text-faint)] hover:shadow-[var(--shadow-sm)]">
      <div className="flex items-start gap-1">
        {/* El nombre es EL dato de la tarjeta y era lo más ligero que había: sin borde,
            sin fondo, sin foco visible (`focus:ring-0`) y en el mismo tamaño que todo lo
            demás. No parecía editable ni cuando lo era. Ahora sube de peso y el foco se
            ve: al enfocarlo aparece su fondo, que es la señal de «esto se escribe». */}
        <Input
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          onBlur={commitName}
          aria-label="Nombre de la sesión"
          className="h-6 flex-1 rounded-[var(--radius-sm)] border-0 bg-transparent px-1 text-xs font-bold leading-tight text-[color:var(--color-text-strong)] focus:ring-0 focus-visible:bg-[color:var(--color-surface-muted)]"
          placeholder="Nombre de sesión"
        />
        {/* Aparecía sólo al pasar el ratón: invisible con teclado y en táctil, y ocupaba
            el hueco igualmente. Ahora también se ve al enfocarlo. */}
        <button
          type="button"
          onClick={onRemove}
          aria-label="Eliminar sesión"
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[color:var(--color-text-faint)] opacity-0 transition group-hover/sess:opacity-100 focus-visible:opacity-100 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-danger)]"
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
                    {/* Baldosa de deporte, como en calendario, biblioteca y atletas. Era
                        un cuadrado de 10 px: la única señal que permite escanear la
                        semana de un vistazo, emitida al tamaño más pequeño del sistema y
                        sin decir QUÉ deporte es — cuatro azules parecidos no se
                        distinguen; un pictograma sí. */}
                    <SportTile
                      sport={selectedModality.sportCode}
                      colorHex={selectedModality.color}
                      size={18}
                      label={selectedModality.sportName}
                    />
                    <span className="truncate font-medium">{selectedModality.label}</span>
                  </div>
                );
              }
              // Un borde rojo sin texto no dice QUÉ pasa ni por qué importa. Y aquí
              // importa mucho: una sesión sin modalidad BLOQUEA el guardado del plan
              // entero (`use-planning-persistence.ts`). Así que se dice.
              return (
                <span className="flex items-center gap-1.5 text-[color:var(--color-danger)]">
                  <span
                    aria-hidden
                    className="size-1.5 shrink-0 rounded-full bg-[color:var(--color-danger)]"
                  />
                  <span className="truncate font-semibold">Falta la modalidad</span>
                </span>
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
          <div className="max-h-64 overflow-auto py-1">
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

              const pick = (id: string) => {
                const newModality = disciplineOptions.find((d) => d.id === id);
                const oldModality = disciplineOptions.find(
                  (d) => d.id === session.sport_discipline_id,
                );

                const shouldUpdateName =
                  !session.name ||
                  session.name === 'Nueva sesión' ||
                  (oldModality && session.name === oldModality.label);

                onUpdate({
                  sport_discipline_id: id,
                  zones: [],
                  ...(shouldUpdateName && newModality ? { name: newModality.label } : {}),
                });
                setSelectedMetricId('');
                setModalityOpen(false);
                setModalitySearch('');
              };

              /** Una fila: el nombre de la modalidad y nada más. El deporte lo dice su grupo. */
              const row = (d: (typeof disciplineOptions)[number]) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => pick(d.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs transition-colors hover:bg-[color:var(--color-surface-muted)]',
                    session.sport_discipline_id === d.id && 'font-bold',
                  )}
                >
                  <span className="truncate">{d.label}</span>
                  {/* La marca de elegido es un CHECK, no un fondo gris: el fondo gris era
                      el mismo que el hover, así que con el ratón encima no se sabía cuál
                      estaba seleccionada. */}
                  {session.sport_discipline_id === d.id && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-strong)]" />
                  )}
                </button>
              );

              /** Encabezado de grupo: la baldosa del deporte y su nombre. */
              const groupHeader = (key: string, code: string, name: string, color: string) => (
                <div
                  key={`h-${key}`}
                  className="flex items-center gap-1.5 px-2 pb-0.5 pt-2 first:pt-1"
                >
                  <SportTile sport={code} colorHex={color} size={16} label={name} />
                  <span className="truncate text-3xs font-bold uppercase tracking-wide text-[color:var(--color-label)]">
                    {name}
                  </span>
                </div>
              );

              // Las modalidades QUE EL ATLETA PRACTICA, arriba del todo. Son dos o tres y
              // cubren casi todas las elecciones: el resto de la lista y el buscador pasan
              // a ser la salida de emergencia, no la vía principal.
              const athleteIds = new Set((athleteDisciplines ?? []).map((d) => d.disciplineId));
              const mine = filtered.filter((d) => athleteIds.has(d.id));
              const rest = filtered.filter((d) => !athleteIds.has(d.id));

              // El resto, AGRUPADO POR DEPORTE. Antes el deporte iba de sufijo en cada
              // fila —cuatro cuadraditos azules seguidos y el nombre repetido a 10 px—,
              // usando como adorno justo la clave por la que había que agrupar.
              const bySport = new Map<string, typeof rest>();
              for (const d of rest) {
                const list = bySport.get(d.sportName) ?? [];
                list.push(d);
                bySport.set(d.sportName, list);
              }

              return (
                <>
                  {mine.length > 0 && (
                    <>
                      <div className="flex items-center gap-1.5 px-2 pb-0.5 pt-1">
                        <span className="truncate text-3xs font-bold uppercase tracking-wide text-[color:var(--color-label)]">
                          Lo que entrena
                        </span>
                      </div>
                      {mine.map(row)}
                      <div aria-hidden className="my-1 h-px bg-[color:var(--color-border-soft)]" />
                    </>
                  )}
                  {[...bySport.entries()].map(([sportName, list]) => (
                    <div key={sportName}>
                      {groupHeader(
                        sportName,
                        list[0]?.sportCode ?? '',
                        sportName,
                        list[0]?.color ?? '',
                      )}
                      {list.map(row)}
                    </div>
                  ))}
                </>
              );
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
          disciplineId={session.sport_discipline_id}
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
  disciplineId,
  selectedZones,
  pending,
  onChange,
}: {
  availableZones: AthleteIntensityZone[] | undefined;
  /** UUID de la disciplina — se usa para consultar las zonas del catálogo del
   *  sistema cuando el atleta no tiene la disciplina en su perfil. */
  disciplineId: string;
  selectedZones: NonNullable<Session['zones']>;
  pending: boolean;
  onChange: (zones: NonNullable<Session['zones']>) => void;
}) {
  // Zonas del catálogo del sistema: sólo se activa cuando el atleta NO tiene
  // la disciplina configurada en su perfil (availableZones vacía/undefined).
  const needsSystemZones = !availableZones?.length;
  const systemZonesQuery = useDisciplineSystemZonesQuery(needsSystemZones ? disciplineId : null);

  if (pending || (needsSystemZones && systemZonesQuery.isPending)) {
    return <AutoSkeleton variant="text" lines={1} className="h-3 w-20" />;
  }

  // Prioridad: 1) zonas del perfil del atleta  2) zonas del sistema  3) fallback
  const hardcodedFallback = ['Z1', 'Z2', 'Z3'];
  const zonesToRender = availableZones?.length
    ? availableZones.map((z) => ({
        code: athleteIntensityZoneCode(z),
        label: z.label,
      }))
    : systemZonesQuery.data?.zones?.length
      ? systemZonesQuery.data.zones.map((z) => ({
          code: `Z${z.zoneNumber}${z.subzoneCode?.trim().toUpperCase() ?? ''}`,
          label: z.label,
        }))
      : hardcodedFallback.map((z) => ({ code: z, label: z }));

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
          zone: code as NonNullable<Session['zones']>[number]['zone'],
          minutes: totalMin,
          distance_km: newZones[existing]?.distance_km,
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

  // El TOTAL de la sesión: se calculaba para guardarlo (`duration_min`) y no se enseñaba
  // en ninguna parte, así que el entrenador metía horas y minutos zona a zona a ciegas.
  const sessionMinutes = selectedZones.reduce((sum, z) => sum + (z.minutes ?? 0), 0);

  return (
    <div className="mt-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] p-1.5">
      {/* Cabecera UNA vez por tarjeta, y con el total al lado. Antes decía «Zona · hh · mm»
          en cada sesión: con siete días y dos sesiones por día, catorce repeticiones de la
          misma fila. Se lee una vez; las trece siguientes son ruido. */}
      <div className="mb-1 flex items-baseline justify-between px-0.5">
        <span className="text-3xs font-bold uppercase tracking-wide text-[color:var(--color-label)]">
          Zonas
        </span>
        <span className="text-3xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
          {sessionMinutes > 0 ? formatMinutes(sessionMinutes) : '—'}
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        {zonesToRender.map((z) => {
          const totalMin = getMinutesForZone(z.code);
          const h = Math.floor(totalMin / 60);
          const m = totalMin % 60;
          const filled = totalMin > 0;
          return (
            <div key={z.code} className="flex items-center gap-1.5">
              {/* La zona con SU color, como en el resto del producto. Era texto gris de
                  12 px en una columna de 40 px que truncaba las subzonas (Z3A/Z3B),
                  mientras el sistema ya tiene una paleta de zona con nombre propio. */}
              <span
                className="flex h-6 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-3xs font-black leading-none"
                style={zoneChipStyle(z.code)}
                title={z.label}
              >
                {z.code}
              </span>
              {/* Las cifras se atenúan cuando la zona está vacía: así, de un vistazo, se
                  ve DÓNDE hay trabajo puesto sin tener que leer cada número. */}
              <div
                className={cn(
                  'flex flex-1 items-center justify-end gap-1',
                  !filled && 'opacity-55',
                )}
              >
                <Input
                  type="number"
                  min={0}
                  max={24}
                  value={h || ''}
                  placeholder="0"
                  aria-label={`Horas · ${z.code}`}
                  onChange={(e) =>
                    updateZoneTime(z.code, Number.parseInt(e.target.value, 10) || 0, m)
                  }
                  className="h-6 w-9 px-0 text-center text-xs tabular-nums"
                />
                <span aria-hidden className="text-3xs font-bold text-[color:var(--color-label)]">
                  :
                </span>
                <Input
                  type="number"
                  min={0}
                  max={59}
                  value={m || ''}
                  placeholder="0"
                  aria-label={`Minutos · ${z.code}`}
                  onChange={(e) =>
                    updateZoneTime(z.code, h, Number.parseInt(e.target.value, 10) || 0)
                  }
                  className="h-6 w-9 px-0 text-center text-xs tabular-nums"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

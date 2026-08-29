'use client';

// library-container.tsx — cablea la Biblioteca (R017).
//
// Aquí se deriva TODO lo agregado: totales de la sesión, tiempo en zona y reparto por
// deporte salen de las mismas actividades que se pintan arriba, nunca de campos aparte que
// puedan contradecirlas. El view sólo recibe cadenas ya formateadas.
//
// Fuentes: sesiones reutilizables (`GET planning/library/sessions`, front-first · G10),
// catálogo plano (`GET planning/library`) para la pestaña Actividades, y plantillas de
// planificación para la pestaña Planes, que conserva su flujo de aplicar a una temporada.

import { useSeasonListQuery } from '@/features/planning/seasons/api/queries';
import { buildSeasonSlug, withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { orderSessionFields } from '@/shared/session-format';
import {
  defaultSportColor,
  sportGlyphForCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useMemo, useState } from 'react';
import type {
  LibraryActivity,
  LibraryItem,
  LibrarySession,
  LibraryWorkLine,
  LibraryWorkNode,
  LibraryWorkSet,
} from '../api/contracts/library.contract';
import {
  useApplyPlanningTemplateMutation,
  useLibraryQuery,
  useLibrarySessionsQuery,
  usePlanningTemplatesQuery,
} from '../api/queries';
import { LibraryView } from './library-view';
import type {
  LibraryMetricVM,
  LibrarySessionVM,
  LibrarySportVM,
  LibraryTab,
  LibraryWorkLineVM,
  LibraryWorkNodeVM,
  LibraryZoneVM,
} from './library-view-props';
import type { TemplateApplyTarget } from './template-apply-dialog';

/**
 * Colores de zona: los tokens del tema (`--color-zone-1…5`), nunca un hex a mano — es la
 * misma rampa que usan la tabla de zonas y el editor de sesión, así que Z3 es el mismo Z3
 * en toda la app.
 */
const ZONE_FALLBACK_COLOR = 'var(--color-zone-1)';
const ZONE_COLORS: Record<string, string> = {
  Z1: ZONE_FALLBACK_COLOR,
  Z2: 'var(--color-zone-2)',
  Z3: 'var(--color-zone-3)',
  Z4: 'var(--color-zone-4)',
  Z5: 'var(--color-zone-5)',
};

const EM_DASH = '—';

/**
 * Color de una zona con subzona: Z2A y Z2B son el MISMO ámbar. La letra matiza el trabajo
 * (técnica, cadencia), no cambia la intensidad — y por tanto no puede cambiar el color.
 */
function zoneColorOf(zone?: string): string | undefined {
  if (!zone) return undefined;
  return ZONE_COLORS[zone.slice(0, 2).toUpperCase()] ?? ZONE_FALLBACK_COLOR;
}

/** Prefijo común de un puñado de rótulos: `d./20"` + `d./30"` → `d./`. */
function commonPrefix(values: string[]): string {
  if (values.length === 0) return '';
  let prefix = values[0] as string;
  for (const value of values.slice(1)) {
    while (prefix && !value.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix;
}

/**
 * Al colapsar un bloque, dos descansos distintos son UN RANGO, no dos filas:
 * `d./20"` + `d./30"` → `d./20"-30"` (Figma 19524:5).
 */
function mergeRest(values: (string | undefined)[]): string | undefined {
  const unique = [...new Set(values.filter((v): v is string => Boolean(v)))];
  if (unique.length <= 1) return unique[0];
  const prefix = commonPrefix(unique);
  return prefix + unique.map((v) => v.slice(prefix.length)).join('-');
}

/** Z2A + Z2B → `Z2` · Z3 + Z4 → `Z3-Z4`. La subzona se pierde al colapsar; la zona nunca. */
function mergeZone(values: (string | undefined)[]): string | undefined {
  const bases = [
    ...new Set(
      values.filter((v): v is string => Boolean(v)).map((z) => z.slice(0, 2).toUpperCase()),
    ),
  ].sort();
  if (bases.length === 0) return undefined;
  return bases.length === 1 ? bases[0] : `${bases[0]}-${bases[bases.length - 1]}`;
}

/** Todas las hojas del árbol, en orden de ejecución. Es la lectura lineal del bloque. */
function flattenSets(nodes: LibraryWorkNode[]): LibraryWorkSet[] {
  return nodes.flatMap((node) => (node.type === 'set' ? [node] : flattenSets(node.children)));
}

/**
 * Total de un subárbol contando las repeticiones de cada bloque. Sale de las MISMAS filas
 * que se pintan debajo: un total que pudiera contradecirlas no sería un total, sería un dato
 * suelto esperando a mentir.
 */
function totalsOf(nodes: LibraryWorkNode[], factor = 1): { metres: number; seconds: number } {
  return nodes.reduce(
    (acc, node) => {
      if (node.type === 'block') {
        const inner = totalsOf(node.children, factor * (node.repeat ?? 1));
        return {
          metres: acc.metres + inner.metres,
          seconds: acc.seconds + inner.seconds,
        };
      }
      return {
        metres: acc.metres + (node.distanceM ?? 0) * factor,
        seconds: acc.seconds + (node.durationSec ?? 0) * factor,
      };
    },
    { metres: 0, seconds: 0 },
  );
}

function formatDistance(m?: number): string {
  if (m === undefined) return EM_DASH;
  return m >= 1000 ? `${(m / 1000).toFixed(1).replace('.0', '')} km` : `${m} m`;
}

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const rest = Math.round(min % 60);
  return h > 0 ? `${h}h ${String(rest).padStart(2, '0')}` : `${rest}:00`;
}

export function LibraryContainer() {
  const router = useLocalizedRouter();
  const t = useDict(PLANNING_DICTIONARIES).library;

  const [tab, setTab] = useState<LibraryTab>('all');
  const [query, setQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [expandedActivityIds, setExpandedActivityIds] = useState<string[]>([]);
  // Vacío a propósito: un bloque arranca SIMPLIFICADO (Figma 19524:5) y se abre al detalle
  // (19520:16) sólo si lo piden. Abrir todo de golpe entierra la sesión en filas.
  const [expandedWorkIds, setExpandedWorkIds] = useState<string[]>([]);
  const [applyTarget, setApplyTarget] = useState<TemplateApplyTarget | null>(null);

  const sessionsQuery = useLibrarySessionsQuery();
  const catalogQuery = useLibraryQuery();
  const templatesQuery = usePlanningTemplatesQuery();
  const sportsQuery = useSportsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();
  const { data: seasonData } = useSeasonListQuery();
  const apply = useApplyPlanningTemplateMutation();

  /** Código de deporte → presentación. El nombre sale del catálogo, jamás de una lista local. */
  const sportOf = useMemo(() => {
    const byCode = new Map((sportsQuery.data ?? []).map((sport) => [sport.code, sport]));
    return (code: string): LibrarySportVM => ({
      code,
      label: byCode.get(code)?.name ?? code,
      glyph: sportGlyphForCode(code),
      color: defaultSportColor(code),
    });
  }, [sportsQuery.data]);

  const sessions = useMemo<LibrarySessionVM[]>(() => {
    const raw = sessionsQuery.data?.sessions ?? [];
    const needle = query.trim().toLowerCase();

    /**
     * Tira de métricas de una actividad de biblioteca.
     *
     * El ORDEN y qué entra salen de `shared/session-format`, que lo deriva de cómo
     * escribe el entrenador (ejemplos.txt): volumen → descanso → ritmo. Antes eran ocho
     * métricas fijas —con FC, %Carga y RPE— y las que faltaban se rellenaban con "—".
     *
     * FC, %Carga y RPE se han ido: no son datos de prescripción, son de ejecución. Siguen
     * viajando al `title` de la fila (ver `detailOf`), así que no se pierde nada.
     */
    const metricsOf = (a: LibraryActivity): LibraryMetricVM[] => {
      const prescripcion = orderSessionFields<string>({
        volume: a.series ?? null,
        rest: a.rest ?? null,
        pace: a.pace ?? null,
      }).map((f) => ({ id: f.field, label: f.label, value: f.value }));

      // Distancia y duración son TOTALES de la actividad, no campos de la serie: van
      // delante y con su propio rótulo.
      return [
        { id: 'dist', label: t.m_distance, value: formatDistance(a.distanceM) },
        { id: 'dur', label: t.m_duration, value: formatMinutes(a.durationMin) },
        ...prescripcion,
      ];
    };

    // Ritmo/FC/%Carga/RPE de una serie. El Figma los deja FUERA de la línea a propósito (la
    // fila de la actividad ya los lleva y repetirlos convierte el bloque en una tabla), pero
    // tampoco se tiran: viajan al `title` de la fila.
    const detailOf = (line: LibraryWorkLine | LibraryWorkSet): string | undefined =>
      [
        line.pace && `${t.m_pace} ${line.pace}`,
        line.hrRange && `${t.m_hr} ${line.hrRange}`,
        line.loadShare !== undefined && `${t.m_tss} ${line.loadShare}`,
        line.rpe !== undefined && `${t.m_rpe} ${line.rpe}`,
      ]
        .filter(Boolean)
        .join(' · ') || undefined;

    const lineOf = (line: LibraryWorkLine | LibraryWorkSet): LibraryWorkLineVM => ({
      id: line.id,
      amount: line.amount,
      note: line.note,
      zone: line.zone,
      zoneColor: zoneColorOf(line.zone),
      rest: line.rest,
      detail: detailOf(line),
    });

    /** La misma serie, pero fundida con sus variantes para el resumen de una línea. */
    const collapsedLineOf = (set: LibraryWorkSet): LibraryWorkLineVM => {
      const zone = mergeZone([set.zone, ...set.variants.map((v) => v.zone)]);
      return {
        ...lineOf(set),
        zone,
        zoneColor: zoneColorOf(zone),
        rest: mergeRest([set.rest, ...set.variants.map((v) => v.rest)]),
      };
    };

    const nodeOf = (node: LibraryWorkNode): LibraryWorkNodeVM => {
      if (node.type === 'set') {
        return {
          type: 'set',
          ...lineOf(node),
          variants: node.variants.map(lineOf),
        };
      }
      const { metres, seconds } = totalsOf([node]);
      return {
        type: 'block',
        id: node.id,
        repeatLabel: node.repeat && node.repeat > 1 ? `${node.repeat}x` : undefined,
        restLabel: node.rest,
        children: node.children.map(nodeOf),
        summary: flattenSets(node.children).map(collapsedLineOf),
        totalLabel:
          metres > 0
            ? `${metres.toLocaleString('es-ES')} m`
            : `${Math.round(seconds / 60)} ${t.min_suffix}`,
      };
    };

    const zonesOf = (slices: { zone: string; minutes: number }[]): LibraryZoneVM[] => {
      const total = slices.reduce((acc, s) => acc + s.minutes, 0);
      if (total === 0) return [];
      return slices.map((s) => ({
        zone: s.zone,
        minutes: Math.round(s.minutes),
        pct: (s.minutes / total) * 100,
        color: ZONE_COLORS[s.zone] ?? ZONE_FALLBACK_COLOR,
      }));
    };

    return raw
      .filter((session: LibrarySession) => {
        if (needle && !session.name.toLowerCase().includes(needle)) return false;
        if (selectedSport && !session.activities.some((a) => a.sport === selectedSport)) {
          return false;
        }
        return true;
      })
      .map((session: LibrarySession) => {
        const durationMin = session.activities.reduce((acc, a) => acc + a.durationMin, 0);
        const load = session.activities.reduce(
          (acc, a) => acc + (a.cardiovascular ?? a.neuromuscular ?? a.metabolic ?? 0),
          0,
        );
        const sportCodes = [...new Set(session.activities.map((a) => a.sport))];

        // Zonas de la sesión = suma de las zonas de sus actividades, sin duplicar la cuenta.
        const zoneMinutes = new Map<string, number>();
        for (const activity of session.activities) {
          for (const slice of activity.zones) {
            zoneMinutes.set(slice.zone, (zoneMinutes.get(slice.zone) ?? 0) + slice.minutes);
          }
        }
        const zoneSlices: { zone: string; minutes: number }[] = [...zoneMinutes.entries()]
          .map(([zone, minutes]) => ({ zone, minutes }))
          .sort((a, b) => a.zone.localeCompare(b.zone));
        const zones = zonesOf(zoneSlices);

        const splits = sportCodes.map((code) => {
          const own = session.activities.filter((a) => a.sport === code);
          const minutes = own.reduce((acc, a) => acc + a.durationMin, 0);
          const ownTss = own.reduce(
            (acc, a) => acc + (a.cardiovascular ?? a.neuromuscular ?? a.metabolic ?? 0),
            0,
          );
          return {
            sport: sportOf(code),
            minutesLabel: `${Math.round(minutes)} ${t.min_suffix}`,
            loadLabel: ownTss > 0 ? `${Math.round(ownTss)} Carga` : undefined,
            pct: durationMin > 0 ? (minutes / durationMin) * 100 : 0,
          };
        });

        const first = session.activities[0];

        return {
          id: session.id,
          name: session.name,
          sports: sportCodes.map(sportOf),
          badges: [
            { id: 'kind', label: t.kind_session, tone: 'neutral' as const },
            ...(sportCodes.length > 1
              ? [{ id: 'multi', label: t.multisport, tone: 'accent' as const }]
              : []),
            {
              id: 'scope',
              label: session.scope === 'team' ? t.scope_team : t.scope_own,
              tone: 'info' as const,
            },
          ],
          totals: [
            {
              id: 'activities',
              label: t.total_activities,
              value: `${session.activities.length}`,
            },
            {
              id: 'duration',
              label: t.total_duration,
              value: `${Math.round(durationMin)} ${t.min_suffix}`,
            },
            {
              id: 'load',
              label: t.total_load,
              value: load > 0 ? `${Math.round(load)} Carga` : EM_DASH,
            },
            {
              id: 'transitions',
              label: t.total_transitions,
              value: `${session.transitions.length}`,
            },
            {
              id: 'shape',
              label: t.total_shape,
              value: session.shape ?? EM_DASH,
            },
          ],
          activities: session.activities.map((activity, index) => {
            const transition = session.transitions.find((tr) => tr.afterActivityId === activity.id);
            return {
              id: activity.id,
              index: index + 1,
              sport: sportOf(activity.sport),
              metrics: metricsOf(activity),
              zones: zonesOf(activity.zones),
              progression: activity.progression,
              durationLabel: `${Math.round(activity.durationMin)} ${t.min_suffix}`,
              loadLabel:
                (activity.cardiovascular ?? activity.neuromuscular ?? activity.metabolic) !==
                undefined
                  ? `${Math.round((activity.cardiovascular ?? activity.neuromuscular ?? activity.metabolic)!)} Carga`
                  : undefined,
              work: activity.work.map(nodeOf),
              transitionAfter: transition
                ? `${t.transition} · ${transition.minutes} ${t.min_suffix} · ${transition.label}`
                : undefined,
            };
          }),
          totalLabel: `${t.session_total} · ${session.activities.length} ${t.tab_activities.toLowerCase()} + ${session.transitions.length} ${t.total_transitions.toLowerCase()}`,
          durationLabel: `${Math.round(durationMin)} ${t.min_suffix}`,
          loadLabel: load > 0 ? `${Math.round(load)} Carga` : undefined,
          compactMetrics: first ? metricsOf(first) : [],
          zones,
          splits,
        };
      });
  }, [sessionsQuery.data, query, selectedSport, sportOf, t]);

  /** Chips de deporte: el recuento es el REAL de la biblioteca, no un número de maqueta. */
  const sportFilters = useMemo(() => {
    const all = sessionsQuery.data?.sessions ?? [];
    const counts = new Map<string, number>();
    for (const session of all) {
      for (const code of new Set(session.activities.map((a) => a.sport))) {
        counts.set(code, (counts.get(code) ?? 0) + 1);
      }
    }
    return [
      {
        code: '',
        label: t.filter_all,
        color: 'transparent',
        count: all.length,
      },
      ...[...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([code, count]) => ({ ...sportOf(code), count })),
    ];
  }, [sessionsQuery.data, sportOf, t.filter_all]);

  // Pestaña Actividades: el catálogo plano que ya servía `GET planning/library`.
  const needle = query.trim().toLowerCase();
  const activityItems: LibraryItem[] = (catalogQuery.data?.items ?? []).filter(
    (item) => item.kind !== 'plan' && (!needle || item.name.toLowerCase().includes(needle)),
  );

  // Pestaña Planes: plantillas de planificación, con su flujo de aplicar a una temporada.
  const planItems: LibraryItem[] = (templatesQuery.data?.items ?? [])
    .filter((template) => !needle || template.name.toLowerCase().includes(needle))
    .map((template) => ({
      id: template.id,
      name: template.name,
      kind: 'plan' as const,
      sport:
        template.disciplineSummary
          .map(
            (summary) =>
              disciplinesQuery.data?.find(
                (discipline) => discipline.id === summary.sportDisciplineId,
              )?.name,
          )
          .filter((name): name is string => Boolean(name))
          .join(', ') || 'Sin modalidades',
      durationMin: template.durationDays * 24 * 60,
      description: `${template.plan.macros.length} macrociclos · plantilla relativa`,
      tags: ['template'],
      updatedAtUtc: template.updatedAtUtc,
    }));

  const handleOpen = (item: LibraryItem) => {
    const template = templatesQuery.data?.items.find((candidate) => candidate.id === item.id);
    if (template) {
      setApplyTarget({
        id: template.id,
        name: template.name,
        durationDays: template.durationDays,
      });
    }
  };

  const handleApply = (templateId: string, seasonId: string, startDate: string, name: string) => {
    apply.mutate(
      { templateId, seasonId, startDate, name },
      { onSuccess: () => setApplyTarget(null) },
    );
  };

  const toggle = (id: string, list: string[]) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  /**
   * Abrir una sesión abre TAMBIÉN sus actividades.
   *
   * Con la lista de actividades desplegadas vacía, al abrir una sesión sólo se veían tres
   * cabeceras y ningún bloque: la estructura —que es lo que se viene a leer, y lo único
   * que lleva el carril teñido con el color del deporte— quedaba detrás de un segundo clic
   * por actividad. Una sesión abierta enseña su contenido; si no, no está abierta.
   *
   * Los BLOQUES siguen arrancando en su forma simplificada (`expandedWorkIds` vacío): esa
   * fila ya lo cuenta todo en una línea y es el nivel de detalle que se aprobó.
   */
  const abrirSesion = (id: string) => {
    const abrir = expandedSessionId !== id;
    setExpandedSessionId(abrir ? id : null);
    setExpandedActivityIds(
      abrir ? (sessions.find((s) => s.id === id)?.activities.map((a) => a.id) ?? []) : [],
    );
  };

  const loading =
    tab === 'all'
      ? sessionsQuery.isPending || templatesQuery.isPending || catalogQuery.isPending
      : tab === 'sessions'
        ? sessionsQuery.isPending
        : tab === 'plans'
          ? templatesQuery.isPending
          : catalogQuery.isPending;
  const error =
    tab === 'all'
      ? sessionsQuery.isError || templatesQuery.isError || catalogQuery.isError || apply.isError
      : tab === 'sessions'
        ? sessionsQuery.isError
        : tab === 'plans'
          ? templatesQuery.isError || apply.isError
          : catalogQuery.isError;

  return (
    <LibraryView
      tab={tab}
      tabCounts={{
        all: activityItems.length + sessions.length + planItems.length,
        activities: activityItems.length,
        sessions: sessions.length,
        plans: planItems.length,
      }}
      onTabChange={setTab}
      sportFilters={sportFilters}
      selectedSport={selectedSport}
      onSelectSport={setSelectedSport}
      sessions={sessions}
      expandedSessionId={expandedSessionId}
      onToggleSession={abrirSesion}
      expandedActivityIds={expandedActivityIds}
      onToggleActivity={(id) => setExpandedActivityIds((prev) => toggle(id, prev))}
      expandedWorkIds={expandedWorkIds}
      onToggleWork={(id) => setExpandedWorkIds((prev) => toggle(id, prev))}
      // Programar, asignar, duplicar, compartir y "usar" necesitan el endpoint de biblioteca
      // (G10) para hacer algo de verdad. Hasta entonces despliegan la sesión en vez de fingir
      // que hicieron algo: es preferible que no pase nada visible a que mienta.
      onUseSession={(id) => setExpandedSessionId(id)}
      onEditActivity={(id) => setExpandedSessionId(id)}
      onSchedule={(id) => setExpandedSessionId(id)}
      onAssign={(id) => setExpandedSessionId(id)}
      onDuplicate={(id) => setExpandedSessionId(id)}
      onShare={(id) => setExpandedSessionId(id)}
      onGenerateWithSiku={() => {
        const defaultSeason = seasonData?.seasons?.[0];
        if (defaultSeason) {
          router.push(
            withSeasonSlug(
              ROUTES.app.season.bySeason.sessions.create.assistant(),
              buildSeasonSlug({
                id: defaultSeason.id,
                name: defaultSeason.name,
              }),
            ),
          );
        }
      }}
      onNewSession={() => {
        const defaultSeason = seasonData?.seasons?.[0];
        if (defaultSeason) {
          router.push(
            withSeasonSlug(
              ROUTES.app.season.bySeason.sessions.create.assistant(),
              buildSeasonSlug({
                id: defaultSeason.id,
                name: defaultSeason.name,
              }),
            ),
          );
        }
      }}
      items={
        tab === 'plans'
          ? planItems
          : tab === 'activities'
            ? activityItems
            : [...activityItems, ...planItems]
      }
      loading={loading}
      error={error}
      query={query}
      onQueryChange={setQuery}
      onOpen={handleOpen}
      seasons={(seasonData?.seasons ?? []).map((season) => ({
        id: season.id,
        name: season.name,
        startDate: season.start_date ?? '',
        endDate: season.end_date ?? '',
      }))}
      applyTarget={applyTarget}
      applyPending={apply.isPending}
      onApplyClose={(open) => !open && setApplyTarget(null)}
      onApply={handleApply}
    />
  );
}

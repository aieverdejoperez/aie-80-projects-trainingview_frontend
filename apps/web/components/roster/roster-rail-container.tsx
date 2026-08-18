'use client';

// roster-rail-container.tsx — cableado del carril de roster.
//
// Vive en `components/` (capa de composición) y NO en `features/`: necesita datos de
// `features/athletes` y lo consumen las pantallas de `features/planning`. Una feature
// no puede importar de otra (guard B1), así que este es el sitio correcto — el mismo
// patrón que `components/planning/calendar/new-session-modal.tsx`, que ya comparten
// calendario y sesiones.
//
// SIN ENDPOINTS NUEVOS: `GET athletes` y `GET athletes/groups` ya devuelven lo que el
// carril necesita, y `GET athletes/groups/{id}` trae los miembros. Añadir un
// `GET coach/roster/rail` sería un endpoint más que mantener para servir un
// subconjunto de algo que ya viaja.
//
// La selección se escribe en la URL (ver lib/coaching/subject.ts), no en un store:
// sobrevive a recargas, funciona con atrás/adelante y se puede compartir.

import {
  useAthleteGroupDetailQuery,
  useAthleteGroupsQuery,
  useAthletesQuery,
} from '@/features/athletes';
import { type Subject, readSubject, subjectHref } from '@/lib/coaching/subject';
import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { ROSTER_RAIL_DICTIONARIES } from '@/lib/i18n/dictionaries/roster-rail';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { buildEntitySlug } from '@/lib/slug/entity-slug';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { RosterRail } from './roster-rail';
import type { RailAthlete, RailGroup, RailTab } from './roster-rail-props';

/**
 * Puerta de rol. El componente con las queries se monta SÓLO si quien mira gestiona
 * a otros; así un atleta no dispara dos peticiones de roster en cada pantalla de
 * temporada para tirar el resultado. La separación en dos componentes es lo que
 * permite hacerlo sin llamadas condicionales a hooks.
 */
export function RosterRailContainer() {
  const { isCoach } = useViewerRole();
  if (!isCoach) return null;
  return <RosterRailData />;
}

function RosterRailData() {
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useDict(ROSTER_RAIL_DICTIONARIES);

  const [tab, setTab] = useState<RailTab>('individual');
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const athletesQuery = useAthletesQuery();
  const groupsQuery = useAthleteGroupsQuery();
  // Los miembros sólo se piden al desplegar un grupo: traerlos de los seis grupos al
  // entrar en el calendario sería pagar seis peticiones para no enseñar ninguna.
  const groupDetailQuery = useAthleteGroupDetailQuery(expandedGroupId);

  const subject = readSubject(searchParams);

  const athletes: RailAthlete[] = useMemo(
    () => (athletesQuery.data?.athletes ?? []).map(toRailAthlete),
    [athletesQuery.data],
  );

  const groups: RailGroup[] = useMemo(() => {
    const members = groupDetailQuery.data?.members ?? [];
    return (groupsQuery.data?.groups ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      sport: g.sport,
      memberCount: g.memberCount,
      // Sólo el grupo desplegado tiene miembros cargados. Y de ellos, sólo los que
      // son atletas TUYOS son navegables: de un miembro externo no puedes abrir una
      // temporada que no gestionas, así que ofrecer el clic sería mentir.
      members:
        g.id === expandedGroupId
          ? members
              .filter((m) => m.athleteId)
              .map((m) => ({
                id: m.athleteId as string,
                name: m.name,
                initials: initialsOf(m.name),
                sport: m.sport,
                metaLabel: `${m.completedSessions}/${m.plannedSessions}`,
                attention: false,
              }))
          : [],
    }));
  }, [groupsQuery.data, groupDetailQuery.data, expandedGroupId]);

  const go = (next: Subject) => {
    router.push(subjectHref(pathname ?? '', new URLSearchParams(searchParams?.toString()), next));
  };

  return (
    <RosterRail
      athletes={athletes}
      groups={groups}
      tab={tab}
      selected={subject}
      expandedGroupId={expandedGroupId}
      expanded={expanded}
      loading={athletesQuery.isPending || groupsQuery.isPending}
      membersLoading={groupDetailQuery.isPending && expandedGroupId !== null}
      t={t}
      onTabChange={setTab}
      onSelectAthlete={(id) => {
        const found = athletes.find((a) => a.id === id);
        const slug = found ? buildEntitySlug({ id: found.id, name: found.name }) : id;
        go({ kind: 'athlete', id: slug });
      }}
      onSelectGroup={(id) => {
        const found = groups.find((g) => g.id === id);
        const slug = found ? buildEntitySlug({ id: found.id, name: found.name }) : id;
        go({ kind: 'group', id: slug });
      }}
      onToggleGroup={(id) => {
        // Abrir un grupo despliega el carril: los miembros se pintan sólo con el
        // panel ancho, así que sin esto pulsar un grupo recogido no haría nada visible.
        setExpandedGroupId((prev) => {
          const next = prev === id ? null : id;
          if (next) setExpanded(true);
          return next;
        });
      }}
      onExpandedChange={setExpanded}
    />
  );
}

/**
 * `AthleteSummary` → lo poco que el carril pinta.
 *
 * `attention` reutiliza el criterio del roster (`status === 'risk'` o cuota vencida)
 * en vez de inventar un umbral nuevo: si /athletes dice que alguien está en riesgo, el
 * carril tiene que decir lo mismo o el entrenador deja de fiarse de los dos.
 */
function toRailAthlete(a: {
  id: string;
  name: string;
  sport: string;
  status: string;
  completedSessions: number;
  plannedSessions: number;
  paymentOverdue: boolean;
}): RailAthlete {
  return {
    id: a.id,
    name: a.name,
    initials: initialsOf(a.name),
    sport: a.sport,
    metaLabel: `${a.completedSessions}/${a.plannedSessions}`,
    attention: a.status === 'risk' || a.paymentOverdue,
  };
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();
}

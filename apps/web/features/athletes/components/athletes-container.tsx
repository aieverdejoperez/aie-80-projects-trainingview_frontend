// Contenedor de Atletas · Todos: queries, filtro, orden y fila desplegada.

'use client';

import { ROUTES } from '@/lib/routes/gen';
import { normalizeSportCode, sportGlyphForCode } from '@/shared/sports-catalog';
import { useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import {
  useAthleteDetailQuery,
  useAthleteGroupsQuery,
  useAthleteRequestsQuery,
  useAthleteWeekQuery,
  useAthletesQuery,
} from '../api/queries';
import { buildAttentionList } from '../lib/athlete-attention';
import { compliancePct } from '../lib/athlete-health';
import { AthletesView } from './athletes-view';
import type { AthleteSort, SportFilterOption } from './athletes-view-props';

/** Nombre visible del deporte a partir de su glifo, sin listas escritas a mano. */
const SPORT_LABEL: Record<string, string> = {
  swimming: 'Natación',
  cycling: 'Ciclismo',
  running: 'Carrera',
  trail: 'Trail',
  triathlon: 'Triatlón',
  strength: 'Fuerza',
};

/** Cuántas solicitudes y grupos caben en la barra lateral antes de mandar a su pantalla. */
const SIDEBAR_PREVIEW = 3;

/**
 * Mismo empalme que usa la pantalla de solicitudes: el builder da la raíz y el id se
 * cuelga detrás. La ruta literal no se escribe en ningún sitio (regla B9).
 */
function groupHref(groupId: string): string {
  return `${ROUTES.app.athletes.groups()}/${groupId}`;
}

export function AthletesContainer() {
  const list = useAthletesQuery();
  const requests = useAthleteRequestsQuery();
  const groups = useAthleteGroupsQuery();
  const [activeSport, setActiveSport] = useState<string | null>(null);
  const [sort, setSort] = useState<AthleteSort>('load');

  /**
   * `?athlete=<id>` abre esa ficha al entrar. Es lo que hace que el enlace desde un
   * miembro de un grupo lleve a algún sitio: el roster despliega en la propia lista, así
   * que "abrir su ficha" es abrir ESTA pantalla con esa fila ya desplegada. Solo se lee
   * como valor inicial: a partir de ahí manda lo que pulses.
   */
  const initialAthleteId = useSearchParams().get('athlete');
  const [expandedId, setExpandedId] = useState<string | null>(initialAthleteId);

  const detail = useAthleteDetailQuery(expandedId);
  // La semana solo se pide cuando hay una ficha abierta: es una petición por atleta y
  // nadie la mira con la fila cerrada.
  const week = useAthleteWeekQuery(expandedId ? 'athlete' : null, expandedId, null);

  const athletes = useMemo(() => list.data?.athletes ?? [], [list.data]);

  /**
   * `now` se calcula UNA vez por render del contenedor y baja como prop. Si cada fila
   * llamara a `new Date()` por su cuenta, dos filas pintadas en el mismo render podrían
   * caer a distinto lado de la medianoche y una diría "Hoy" y otra "Mañana".
   */
  const now = useMemo(() => new Date(), []);

  const sportFilters = useMemo<SportFilterOption[]>(() => {
    const counts = new Map<string, number>();
    for (const a of athletes) {
      const key = normalizeSportCode(a.sport);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const options: SportFilterOption[] = [{ code: null, label: 'Todos', count: athletes.length }];
    for (const [code, count] of counts) {
      options.push({
        code,
        label: SPORT_LABEL[sportGlyphForCode(code) ?? ''] ?? code,
        count,
      });
    }
    return options;
  }, [athletes]);

  const visible = useMemo(() => {
    const filtered = activeSport
      ? athletes.filter((a) => normalizeSportCode(a.sport) === activeSport)
      : athletes.slice();
    // El orden por defecto es por carga descendente: arriba quien más se está pasando,
    // que es a quien hay que mirar primero.
    return filtered.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'es');
      if (sort === 'compliance') {
        return (
          compliancePct(a.completedSessions, a.plannedSessions) -
          compliancePct(b.completedSessions, b.plannedSessions)
        );
      }
      if (sort === 'next') {
        // Sin próxima sesión se va al final: no tener plan no es "lo más urgente".
        const av = a.nextSessionAtUtc ?? '9999';
        const bv = b.nextSessionAtUtc ?? '9999';
        return av.localeCompare(bv);
      }
      return b.weeklyLoad / b.plannedLoad - a.weeklyLoad / a.plannedLoad;
    });
  }, [athletes, activeSport, sort]);

  /**
   * La lista de trabajo se calcula sobre el roster COMPLETO, no sobre lo que deja ver el
   * filtro. Filtrar por natación no hace que el ciclista sobrecargado deje de estarlo, y
   * una barra lateral que se vacía al tocar un filtro esconde justo lo que hay que ver.
   */
  const attention = useMemo(() => buildAttentionList(athletes), [athletes]);

  const pendingRequests = useMemo(
    () =>
      (requests.data?.incoming ?? [])
        .filter((r) => r.status === 'pending')
        .slice(0, SIDEBAR_PREVIEW),
    [requests.data],
  );

  const ownedGroups = useMemo(
    () =>
      (groups.data?.groups ?? []).filter((g) => g.membership === 'owner').slice(0, SIDEBAR_PREVIEW),
    [groups.data],
  );

  /** Pulsar la fila abierta la cierra: el mismo gesto abre y cierra. */
  const toggle = useCallback((athleteId: string) => {
    setExpandedId((current) => (current === athleteId ? null : athleteId));
  }, []);

  return (
    <AthletesView
      athletes={visible}
      stats={list.data?.stats ?? null}
      sportFilters={sportFilters}
      activeSport={activeSport}
      sort={sort}
      expandedAthleteId={expandedId}
      detail={detail.data ?? null}
      week={week.data ?? null}
      attention={attention}
      pendingRequests={pendingRequests}
      ownedGroups={ownedGroups}
      isLoading={list.isPending}
      isError={list.isError}
      isDetailLoading={Boolean(expandedId) && detail.isPending}
      isWeekLoading={Boolean(expandedId) && week.isPending}
      isFiltered={Boolean(activeSport) && athletes.length > 0}
      now={now}
      requestsHref={ROUTES.app.athletes.requests()}
      groupsHref={ROUTES.app.athletes.groups()}
      billingHref={ROUTES.app.business.billing()}
      groupHref={groupHref}
      onToggleAthlete={toggle}
      onChangeSport={setActiveSport}
      onChangeSort={setSort}
      onRetry={() => void list.refetch()}
    />
  );
}

// Contenedor de Atletas · Todos: queries, filtro, orden y fila desplegada.

'use client';

import { subjectHref } from '@/lib/coaching/subject';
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
import type { AthleteSort, SportFilterOption, WeekRange } from './athletes-view-props';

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

/**
 * Editor de una sesión. Se usa el builder SIN slug de temporada —el que redirige a la
 * temporada activa— porque desde Atletas no se sabe en qué temporada vive esa sesión: el
 * roster es transversal a las temporadas y forzar un slug aquí sería inventárselo. La
 * sesión se identifica por `?id`, que es lo que lee el editor.
 *
 * El path no se escribe ni en el comentario: el guard B9 también lo caza ahí (CLAUDE.md §2).
 */
function sessionHref(sessionId: string): string {
  return `${ROUTES.app.season.sessions.editor()}?id=${encodeURIComponent(sessionId)}`;
}

/**
 * Las tres pantallas a las que lleva la fila de acciones de la ficha, con el atleta
 * como SUJETO (`?athlete=<id>`, lib/coaching/subject.ts).
 *
 * SIN ENDPOINTS NUEVOS y sin pantallas nuevas: plan de temporada, calendario y
 * rendimiento ya leen ese parámetro y pintan los datos de esa persona. Lo único que
 * hace falta desde aquí es abrirlas apuntando a quien toca.
 *
 * Builders SIN slug de temporada, igual que `sessionHref` y por el mismo motivo: el
 * roster es transversal a las temporadas y desde Atletas no se sabe en cuál vive el
 * atleta. Los puentes sin slug redirigen a la temporada activa CONSERVANDO el query
 * string, así que el sujeto sobrevive al salto.
 */
function subjectSearchHref(pathname: string, athleteId: string, extra?: URLSearchParams): string {
  return subjectHref(pathname, extra ?? new URLSearchParams(), {
    kind: 'athlete',
    id: athleteId,
  });
}

function assignPlanHref(athleteId: string): string {
  return subjectSearchHref(ROUTES.app.season.plan(), athleteId);
}

/**
 * Calendario del atleta CON el modal de nueva sesión ya abierto: `new=1` es lo que el
 * board mira para montarlo y `date` la fecha que precarga (los mismos dos parámetros
 * que usa su propio botón "+", ver calendar-container). Se manda hoy porque es la
 * suposición que el propio calendario hace cuando no hay `date`, y así el modal abre
 * con una fecha visible en vez de vacío.
 */
function scheduleHref(athleteId: string, todayISO: string): string {
  return subjectSearchHref(
    ROUTES.app.season.calendar(),
    athleteId,
    new URLSearchParams({ new: '1', date: todayISO }),
  );
}

function reportHref(athleteId: string): string {
  return subjectSearchHref(ROUTES.app.season.performance(), athleteId);
}

/**
 * Lunes de la semana SIGUIENTE a la que contiene `from`, en `YYYY-MM-DD`.
 *
 * Se calcula en UTC igual que lo hace el contrato (`weekStartUtc`): con horas locales, un
 * domingo por la noche en Madrid ya es lunes en UTC y la "semana siguiente" se saltaría una.
 */
function nextMondayISO(from: Date): string {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  d.setUTCDate(d.getUTCDate() - dow + 7);
  return d.toISOString().slice(0, 10);
}

export interface AthletesContainerProps {
  /**
   * Abre la conversación con un atleta. Lo inyecta la capa de composición
   * (`components/athletes/athletes-with-messaging.tsx`) porque vive en OTRA feature y
   * una feature no puede importar de otra (guard B1). Las demás acciones de la ficha
   * no lo necesitan: son navegación por URL y se resuelven aquí mismo.
   *
   * Opcional para que la pantalla siga montando sin mensajería (tests, storybook):
   * en ese caso el botón "Mensaje" aparece deshabilitado, que es la verdad.
   */
  onMessageAthlete?: (athleteId: string) => void;
  isMessageBusy?: boolean;
  messageError?: boolean;
}

export function AthletesContainer({
  onMessageAthlete,
  isMessageBusy = false,
  messageError = false,
}: AthletesContainerProps = {}) {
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

  /**
   * `now` se calcula UNA vez por render del contenedor y baja como prop. Si cada fila
   * llamara a `new Date()` por su cuenta, dos filas pintadas en el mismo render podrían
   * caer a distinto lado de la medianoche y una diría "Hoy" y otra "Mañana".
   */
  const now = useMemo(() => new Date(), []);

  /**
   * Horizonte de la tira semanal. Arranca en UNA porque es la pregunta habitual («¿qué le
   * toca esta semana?»); la segunda se pide sólo cuando el entrenador la abre, y entonces se
   * dispara su propia consulta. Pedir siempre dos semanas duplicaría el tráfico de una
   * pantalla que se despliega y se pliega constantemente.
   */
  const [weekCount, setWeekCount] = useState<WeekRange>(1);

  // La semana solo se pide cuando hay una ficha abierta: es una petición por atleta y
  // nadie la mira con la fila cerrada.
  const week = useAthleteWeekQuery(expandedId ? 'athlete' : null, expandedId, null);
  const nextWeek = useAthleteWeekQuery(
    expandedId && weekCount === 2 ? 'athlete' : null,
    expandedId,
    nextMondayISO(now),
  );

  /**
   * Las semanas que la vista pinta, ya en orden y sin huecos. Filtrar aquí lo que todavía no
   * ha llegado evita que la tira tenga que distinguir entre «no la he pedido» y «está en
   * vuelo»: si no está, no se pinta.
   */
  const weeks = useMemo(() => {
    const loaded = [week.data];
    if (weekCount === 2) loaded.push(nextWeek.data);
    return loaded.filter((w) => w !== undefined);
  }, [week.data, nextWeek.data, weekCount]);

  const athletes = useMemo(() => list.data?.athletes ?? [], [list.data]);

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
      weeks={weeks}
      weekCount={weekCount}
      attention={attention}
      pendingRequests={pendingRequests}
      ownedGroups={ownedGroups}
      isLoading={list.isPending}
      isError={list.isError}
      isDetailLoading={Boolean(expandedId) && detail.isPending}
      isWeekLoading={
        Boolean(expandedId) && (week.isPending || (weekCount === 2 && nextWeek.isPending))
      }
      isFiltered={Boolean(activeSport) && athletes.length > 0}
      now={now}
      requestsHref={ROUTES.app.athletes.requests()}
      groupsHref={ROUTES.app.athletes.groups()}
      billingHref={ROUTES.app.business.billing()}
      groupHref={groupHref}
      sessionHref={sessionHref}
      assignPlanHref={assignPlanHref}
      // `now` es el mismo instante que usa el resto de la pantalla: la fecha que
      // precarga el modal no puede caer en otro día que la tira semanal de al lado.
      scheduleHref={(athleteId) => scheduleHref(athleteId, now.toISOString().slice(0, 10))}
      reportHref={reportHref}
      onMessageAthlete={onMessageAthlete ?? null}
      isMessageBusy={isMessageBusy}
      messageError={messageError}
      onToggleAthlete={toggle}
      onChangeSport={setActiveSport}
      onChangeSort={setSort}
      onChangeWeekCount={setWeekCount}
      onRetry={() => void list.refetch()}
    />
  );
}

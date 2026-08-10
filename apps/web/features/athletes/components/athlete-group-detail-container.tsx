// Contenedor del detalle de grupo: query, búsqueda y orden de la tabla de miembros.

'use client';

import { ROUTES } from '@/lib/routes/gen';
import { useCallback, useMemo, useState } from 'react';
import {
  useAthleteDetailQuery,
  useAthleteGroupDetailQuery,
  useAthleteWeekQuery,
} from '../api/queries';
import { compliancePct } from '../lib/athlete-health';
import {
  assignPlanHref,
  athleteHref,
  nextMondayISO,
  reportHref,
  scheduleHref,
  sessionHref,
} from '../lib/athlete-links';
import { AthleteGroupDetailView } from './athlete-group-detail-view';
import type { MemberSort } from './athlete-group-detail-view-props';
import { AthleteInviteDialog } from './athlete-invite-dialog';
import type { WeekRange } from './athletes-view-props';

/** Normaliza para buscar sin tildes ni mayúsculas. */
function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export interface AthleteGroupDetailContainerProps {
  groupId: string;
  /**
   * Abre la conversación con un miembro. Lo inyecta la capa de composición porque
   * mensajería vive en otra feature y una feature no importa de otra (guard B1). Sin él
   * el botón aparece deshabilitado, que es la verdad.
   */
  onMessageAthlete?: (athleteId: string) => void;
  isMessageBusy?: boolean;
  messageError?: boolean;
}

export function AthleteGroupDetailContainer({
  groupId,
  onMessageAthlete,
  isMessageBusy = false,
  messageError = false,
}: AthleteGroupDetailContainerProps) {
  const query = useAthleteGroupDetailQuery(groupId);
  const [sort, setSort] = useState<MemberSort>('volume');
  const [search, setSearch] = useState('');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const now = useMemo(() => new Date(), []);

  const all = query.data?.members ?? [];

  const members = useMemo(() => {
    const needle = fold(search.trim());
    const filtered = needle ? all.filter((m) => fold(m.name).includes(needle)) : all.slice();
    return filtered.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'es');
      if (sort === 'compliance') {
        return (
          compliancePct(b.completedSessions, b.plannedSessions) -
          compliancePct(a.completedSessions, a.plannedSessions)
        );
      }
      if (sort === 'recent') {
        // Sin actividad al final: "nunca" no es "hace mucho", es otra categoría.
        const av = a.lastActivityAtUtc ?? '';
        const bv = b.lastActivityAtUtc ?? '';
        if (!av) return 1;
        if (!bv) return -1;
        return bv.localeCompare(av);
      }
      return b.weeklyVolume - a.weeklyVolume;
    });
  }, [all, search, sort]);

  // La tabla del club NO depende del filtro ni del orden de la tabla de al lado: es la
  // clasificación de la semana y tiene que decir lo mismo mientras buscas a alguien.
  const leaderboard = useMemo(
    () =>
      all
        .slice()
        .sort((a, b) => b.weeklyVolume - a.weeklyVolume)
        .slice(0, 5),
    [all],
  );

  /** Pulsar la fila abierta la cierra: el mismo gesto abre y cierra. */
  const toggleMember = useCallback((memberId: string) => {
    setExpandedMemberId((current) => (current === memberId ? null : memberId));
  }, []);

  /**
   * El miembro desplegado, y su `athleteId` si además entrena contigo. Es lo que decide si
   * se puede pedir su ficha completa: un miembro externo no tiene detalle que pedir, y
   * lanzar `athletes/undefined` sería un 404 garantizado.
   */
  const expandido = useMemo(
    () => all.find((m) => m.id === expandedMemberId) ?? null,
    [all, expandedMemberId],
  );
  const athleteId = expandido?.athleteId ?? null;

  const [memberWeekCount, setMemberWeekCount] = useState<WeekRange>(1);

  // Detalle y semana SÓLO del miembro abierto y sólo si es atleta tuyo: son dos peticiones
  // por persona y nadie las mira con la fila cerrada.
  const memberDetail = useAthleteDetailQuery(athleteId);
  const memberWeek = useAthleteWeekQuery(athleteId ? 'athlete' : null, athleteId, null);
  const memberNextWeek = useAthleteWeekQuery(
    athleteId && memberWeekCount === 2 ? 'athlete' : null,
    athleteId,
    nextMondayISO(now),
  );

  const memberWeeks = useMemo(() => {
    const cargadas = [memberWeek.data];
    if (memberWeekCount === 2) cargadas.push(memberNextWeek.data);
    return cargadas.filter((w) => w !== undefined);
  }, [memberWeek.data, memberNextWeek.data, memberWeekCount]);

  const status = (query.error as { response?: { status?: number } } | null)?.response?.status;

  return (
    <>
      <AthleteGroupDetailView
        group={query.data ?? null}
        members={members}
        leaderboard={leaderboard}
        sort={sort}
        query={search}
        isLoading={query.isPending}
        isError={query.isError && status !== 404}
        isNotFound={status === 404}
        now={now}
        backHref={ROUTES.app.athletes.groups()}
        expandedMemberId={expandedMemberId}
        athleteHref={athleteHref}
        memberDetail={memberDetail.data ?? null}
        memberWeeks={memberWeeks}
        memberWeekCount={memberWeekCount}
        isMemberDetailLoading={Boolean(athleteId) && memberDetail.isPending}
        isMemberWeekLoading={Boolean(athleteId) && memberWeek.isPending}
        sessionHref={sessionHref}
        assignPlanHref={assignPlanHref}
        scheduleHref={(id) => scheduleHref(id, now.toISOString().slice(0, 10))}
        reportHref={reportHref}
        onMessageAthlete={onMessageAthlete ?? null}
        isMessageBusy={isMessageBusy}
        messageError={messageError}
        onChangeMemberWeekCount={setMemberWeekCount}
        onToggleMember={toggleMember}
        onChangeSort={setSort}
        onChangeQuery={setSearch}
        onRetry={() => void query.refetch()}
        onOpenInvite={() => setInviteOpen(true)}
      />
      {/* Precargado con ESTE grupo: quien pulsa "Invitar" desde aquí quiere meter a
          alguien en él, no en el roster general. */}
      <AthleteInviteDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        groups={query.data ? [query.data] : []}
        initialGroupId={groupId}
      />
    </>
  );
}

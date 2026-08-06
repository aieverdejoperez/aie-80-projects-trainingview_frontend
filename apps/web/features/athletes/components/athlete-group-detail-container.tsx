// Contenedor del detalle de grupo: query, búsqueda y orden de la tabla de miembros.

'use client';

import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';
import { useAthleteGroupDetailQuery } from '../api/queries';
import { compliancePct } from '../lib/athlete-health';
import { AthleteGroupDetailView } from './athlete-group-detail-view';
import type { MemberSort } from './athlete-group-detail-view-props';

/** Normaliza para buscar sin tildes ni mayúsculas. */
function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function AthleteGroupDetailContainer({ groupId }: { groupId: string }) {
  const query = useAthleteGroupDetailQuery(groupId);
  const [sort, setSort] = useState<MemberSort>('volume');
  const [search, setSearch] = useState('');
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

  const status = (query.error as { response?: { status?: number } } | null)?.response?.status;

  return (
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
      onChangeSort={setSort}
      onChangeQuery={setSearch}
      onRetry={() => void query.refetch()}
    />
  );
}

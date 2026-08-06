// Contenedor de Atletas · Todos: queries, filtro, orden y selección.

'use client';

import { normalizeSportCode, sportGlyphForCode } from '@/shared/sports-catalog';
import { useMemo, useState } from 'react';
import { useAthleteDetailQuery, useAthletesQuery } from '../api/queries';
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

export function AthletesContainer() {
  const list = useAthletesQuery();
  const [activeSport, setActiveSport] = useState<string | null>(null);
  const [sort, setSort] = useState<AthleteSort>('load');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const detail = useAthleteDetailQuery(selectedId);

  const athletes = list.data?.athletes ?? [];

  /**
   * `now` se calcula UNA vez por render del contenedor y baja como prop. Si cada tarjeta
   * llamara a `new Date()` por su cuenta, dos tarjetas pintadas en el mismo render
   * podrían caer a distinto lado de la medianoche y una diría "Hoy" y otra "Mañana".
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

  return (
    <AthletesView
      athletes={visible}
      stats={list.data?.stats ?? null}
      sportFilters={sportFilters}
      activeSport={activeSport}
      sort={sort}
      selectedAthleteId={selectedId}
      detail={detail.data ?? null}
      isLoading={list.isPending}
      isError={list.isError}
      isDetailLoading={Boolean(selectedId) && detail.isPending}
      isFiltered={Boolean(activeSport) && athletes.length > 0}
      now={now}
      onSelectAthlete={setSelectedId}
      onChangeSport={setActiveSport}
      onChangeSort={setSort}
      onRetry={() => void list.refetch()}
    />
  );
}

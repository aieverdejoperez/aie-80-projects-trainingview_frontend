'use client';

import type { SportCode } from '@/features/onboarding/api/contracts';
import { ZonesTab } from '@/features/performance';
import { useActivePlanQuery } from '@/features/planning/seasons';
import { extractSlugHash } from '@/features/planning/seasons';
import { tabPanelProps } from '@/shared/ui/patterns/tab-bar';
import { useParams } from 'next/navigation';
import { parseAsString, useQueryState } from 'nuqs';
import { useMemo } from 'react';

export default function ZonesProfilePage() {
  const params = useParams<{ seasonSlug: string }>();
  const seasonId = params.seasonSlug ? extractSlugHash(params.seasonSlug) : null;
  const { data: activePlan, isLoading } = useActivePlanQuery(seasonId || '');

  const availableSports = useMemo(() => {
    if (!activePlan?.discipline_summary) return [];
    return activePlan.discipline_summary.map((d) => d.sport_discipline_id as SportCode);
  }, [activePlan]);

  const defaultSport = availableSports[0] ?? 'running';
  const [sport, setSport] = useQueryState('sport', parseAsString.withDefault(defaultSport));

  if (isLoading) {
    return (
      <div className="p-4 text-sm text-[color:var(--color-text-muted)]">Cargando perfil...</div>
    );
  }

  if (availableSports.length === 0) {
    return (
      <div {...tabPanelProps('performance', 'zones')} className="flex flex-col gap-4">
        <div className="p-4 text-sm text-[color:var(--color-text-muted)]">
          No hay deportes planificados en la temporada activa.
        </div>
      </div>
    );
  }

  return (
    <div {...tabPanelProps('performance', 'zones')} className="flex flex-col gap-4">
      <ZonesTab
        sport={sport as SportCode}
        availableSports={availableSports}
        onSportChange={(s: SportCode) => setSport(s)}
      />
    </div>
  );
}

'use client';

import { ROUTES } from '@/lib/routes/gen';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

// SIKU S3 vive en components/ (capa de composición) para cablear features/siku + el store
// de planning sin cruzar el límite B1 features↔features (igual que el panel S1 en
// components/sesiones/).
import { SikuPlanChat } from '@/components/seasons/siku-plan-chat';
import { useCreateSeasonMutation } from '../api/queries';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useSeasonStore } from '../season-store';
import { NewSeasonModal } from './new-season-modal';
import { SeasonDetailContainer } from './season-detail-container';
import { SeasonsCreatorView } from './seasons-creator';

export function SeasonsContainer() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');

  const content =
    id && id !== 'list' ? <SeasonDetailContainer id={id} /> : <SeasonsCreatorContainer />;

  return (
    <>
      {content}
      {/* SIKU S3 — chat flotante que razona y muta el plan de la temporada activa. */}
      <SikuPlanChat />
    </>
  );
}

function SeasonsCreatorContainer() {
  const router = useRouter();
  const [newModalOpen, setNewModalOpen] = useState(false);
  const upsertSeason = useSeasonStore((s) => s.upsertSeason);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);

  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      // La recién creada pasa a ser la activa y se navega a SU slug. El upsert
      // la mete en la caché antes de navegar: sin él, el layout no resolvería su
      // slug (el refetch del listado aún no ha llegado) y rebotaría a la anterior.
      upsertSeason({ id: created.id, name: created.name, sport: created.sport });
      setActiveSeason(created.id);
      const base = withSeasonSlug(ROUTES.app.season.bySeason.plan(), buildSeasonSlug(created));
      router.push(`${base}?id=${encodeURIComponent(created.id)}`);
    },
  });

  return (
    <>
      <SeasonsCreatorView />
      <NewSeasonModal
        open={newModalOpen}
        onOpenChange={setNewModalOpen}
        submitting={createMutation.isPending}
        submitError={createMutation.isError}
        onSubmit={(body) => createMutation.mutate(body)}
      />
    </>
  );
}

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
import { usePlanningCreatorStore } from '../store';
import { NewSeasonModal } from './new-season-modal';
import { SeasonDetailContainer } from './season-detail-container';
import { SeasonsCreatorView } from './seasons-creator';

export function SeasonsContainer() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  if (id && id !== 'list') return <SeasonDetailContainer id={id} />;
  return <SeasonsCreatorContainer />;
}

function SeasonsCreatorContainer() {
  const router = useRouter();
  const [newModalOpen, setNewModalOpen] = useState(false);
  const activeId = usePlanningCreatorStore((s) => s.active.id);
  const activeName = usePlanningCreatorStore((s) => s.active.name);

  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      setNewModalOpen(false);
      // URL con slug de la temporada activa del creator; el detalle creado va en ?id=.
      const base = withSeasonSlug(
        ROUTES.app.season.bySeason.seasons(),
        buildSeasonSlug({ id: activeId, name: activeName }),
      );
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
      {/* SIKU S3 — chat flotante que razona y muta el plan de la temporada activa. */}
      <SikuPlanChat />
    </>
  );
}

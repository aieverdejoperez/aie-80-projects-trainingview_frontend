'use client';

import { ROUTES } from '@/lib/routes/gen';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useCreateSeasonMutation } from '../api/queries';
import { NewSeasonModal } from './new-season-modal';
import { SeasonDetailContainer } from './season-detail-container';
import { SeasonsCreatorView } from './seasons-creator-view';

export function SeasonsContainer() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  if (id && id !== 'list') return <SeasonDetailContainer id={id} />;
  return <SeasonsCreatorContainer />;
}

function SeasonsCreatorContainer() {
  const router = useRouter();
  const [newModalOpen, setNewModalOpen] = useState(false);

  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      setNewModalOpen(false);
      router.push(`${ROUTES.app.season.seasons()}?id=${encodeURIComponent(created.id)}`);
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

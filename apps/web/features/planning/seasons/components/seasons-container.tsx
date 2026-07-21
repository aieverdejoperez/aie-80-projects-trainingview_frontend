'use client';

import { useSearchParams } from 'next/navigation';

// SIKU S3 vive en components/ (capa de composición) para cablear features/siku + el store
// de planning sin cruzar el límite B1 features↔features (igual que el panel S1 en
// components/sesiones/).
import { SeasonsCreatorWithAuth } from '@/components/seasons/seasons-creator-with-auth';
import { SikuPlanChat } from '@/components/seasons/siku-plan-chat';
import { SeasonDetailContainer } from './season-detail-container';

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
  return (
    <>
      <SeasonsCreatorWithAuth />
    </>
  );
}

'use client';

// my-coaches-container.tsx — wiring de planning/my-coaches. Cablea
// useMyCoachesQuery y renderiza <MyCoachesView/>. El flujo de invitar se cableará
// cuando exista el frame; el evento ya se emite desde el <Button>.

import { useMyCoachesQuery } from '../api/queries';
import { MyCoachesView } from './my-coaches-view';

export function MyCoachesContainer() {
  const { data, isPending, isError } = useMyCoachesQuery();

  const handleInvite = () => {
    // v0 estructura-antes-de-mockup: el flujo de invitación llega con el diseño.
  };

  return (
    <MyCoachesView
      coaches={data?.coaches ?? []}
      loading={isPending}
      error={isError}
      onInvite={handleInvite}
    />
  );
}

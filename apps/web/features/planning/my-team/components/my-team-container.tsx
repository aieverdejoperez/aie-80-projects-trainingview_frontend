'use client';

// my-team-container.tsx — wiring de planning/my-team. Cablea useMyTeamQuery y
// renderiza <MyTeamView/>. El flujo de invitar se cableará cuando exista el frame;
// el evento ya se emite desde el <Button>.

import { useMyTeamQuery } from '../api/queries';
import { MyTeamView } from './my-team-view';

export function MyTeamContainer() {
  const { data, isPending, isError } = useMyTeamQuery();

  const handleInvite = () => {
    // v0 estructura-antes-de-mockup: el flujo de invitación llega con el diseño.
  };

  return (
    <MyTeamView
      members={data?.members ?? []}
      teamName={data?.teamName}
      loading={isPending}
      error={isError}
      onInvite={handleInvite}
    />
  );
}

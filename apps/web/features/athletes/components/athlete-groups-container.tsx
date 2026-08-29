// Contenedor de Atletas · Grupos: query, pestaña y recuentos.

'use client';

import { useMemo, useState } from 'react';
import { useAthleteGroupsQuery } from '../api/queries';
import { AthleteGroupsView } from './athlete-groups-view';
import type { GroupScope } from './athlete-groups-view-props';
import { CrearGrupoDialog } from './crear-grupo-dialog';

export function AthleteGroupsContainer() {
  const query = useAthleteGroupsQuery();
  const [scope, setScope] = useState<GroupScope>('mine');
  const now = useMemo(() => new Date(), []);

  const all = query.data?.groups ?? [];
  // "Mis grupos" es donde eres dueño o miembro; "Descubre", el resto. La pantalla no
  // pide dos listas: parte una por `membership`, que es lo que el dato ya dice.
  const mine = useMemo(() => all.filter((g) => g.membership !== 'none'), [all]);
  const discover = useMemo(() => all.filter((g) => g.membership === 'none'), [all]);

  const [creando, setCreando] = useState(false);

  return (
    <>
      <AthleteGroupsView
        groups={scope === 'mine' ? mine : discover}
        scope={scope}
        counts={{ mine: mine.length, discover: discover.length }}
        totalMembers={query.data?.totalMembers ?? 0}
        isLoading={query.isPending}
        isError={query.isError}
        now={now}
        onChangeScope={setScope}
        onRetry={() => void query.refetch()}
        onCrearGrupo={() => setCreando(true)}
      />
      <CrearGrupoDialog open={creando} onClose={() => setCreando(false)} />
    </>
  );
}

'use client';

// Cableado del detalle de un reto (S8).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ SE SACA DE LA LISTA Y NO DE UN `GET challenges/{id}`
//
// El backend tiene `GET /social-training/challenges` (lista) y NO tiene detalle por id
// (`SocialTrainingEndpoints.cs:37`). Se puede resolver de dos formas:
//
//   a) Declarar `GET challenges/{id}` y servirlo desde MSW. Es un endpoint inventado más
//      que alguien tendrá que construir.
//   b) Buscar el reto en la lista que YA se pide, que trae los diez campos que el detalle
//      necesita — no falta ni uno.
//
// Se elige (b): cero endpoints inventados y cero datos que el servidor no conozca. Y como
// la lista y el detalle comparten `queryKey`, abrir un reto desde la lista no dispara
// ninguna petición nueva.
//
// LO QUE ESTO NO CUBRE, Y SE DICE: la lista viene topada (`limit` por defecto 100 en el
// backend). Con más de 100 retos, uno que no esté en la primera página se leería como «no
// existe». El día que eso pase hará falta `GET challenges/{id}` de verdad.

import { useQueryClient } from '@tanstack/react-query';

import {
  useJoinChallengeMutation,
  useTrainingChallengesQuery,
} from '../api/queries/use-challenges';
import { ChallengeDetailView } from './challenge-detail-view';

export function ChallengeDetailContainer({ challengeId }: { challengeId: string }) {
  const queryClient = useQueryClient();
  const query = useTrainingChallengesQuery();
  const unirse = useJoinChallengeMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'challenges'],
      }),
  });

  const reto = query.data?.items.find((c) => c.id === challengeId);

  return (
    <ChallengeDetailView
      reto={reto}
      loading={query.isPending}
      error={query.isError}
      // NO ENCONTRADO sólo cuando la lista SÍ llegó y el reto no está. Mientras carga
      // o si falla, `reto` también es `undefined` y decir «este reto ya no está» sería
      // afirmar algo que todavía no se sabe.
      noEncontrado={query.isSuccess && !reto}
      uniendose={unirse.isPending}
      onUnirse={(id) => unirse.mutate(id)}
      onRetry={() => void query.refetch()}
    />
  );
}

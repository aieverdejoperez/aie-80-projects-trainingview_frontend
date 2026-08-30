'use client';

// challenges-container.tsx — el cableado de «Retos y ligas» (S7, `19150:7769`).
//
// Aquí viven TODAS las consultas y mutaciones de la pantalla, y aquí sólo. La vista es pura
// (guard B8) y recibe datos y acciones por prop.
//
// Cuatro consultas y cuatro mutaciones:
//   retos          · listado + apuntarse + crear
//   liga           · la mía + salir
//   patrocinados   · listado + apuntarse
//
// CADA MUTACIÓN INVALIDA LO QUE HA CAMBIADO Y NADA MÁS. Invalidar todo «por si acaso» hace
// que pulsar «Apuntarme» en un reto con premio recargue también la liga y la lista entera:
// tres peticiones donde iba una, y la pantalla parpadeando.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { CreateChallengeInput, TrainingChallenge } from '../api/contracts/challenges.contract';
import type { SponsoredChallenge } from '../api/contracts/sponsored.contract';
import {
  CLAVE_LIGA,
  CLAVE_PATROCINADOS,
  useCreateChallengeMutation,
  useJoinChallengeMutation,
  useJoinSponsoredMutation,
  useLeaveLeagueMutation,
  useMyLeagueQuery,
  useSponsoredChallengesQuery,
  useTrainingChallengesQuery,
} from '../api/queries';
import { ChallengesView } from './challenges-view';

const CLAVE_RETOS = ['social-training', 'challenges'];

export function ChallengesContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useTrainingChallengesQuery();
  const liga = useMyLeagueQuery();
  const patrocinados = useSponsoredChallengesQuery();

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [patrocinadoPendienteId, setPatrocinadoPendienteId] = useState<string | null>(null);
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [historicoAbierto, setHistoricoAbierto] = useState(false);

  const recargarRetos = () => queryClient.invalidateQueries({ queryKey: CLAVE_RETOS });

  const join = useJoinChallengeMutation({ onSuccess: recargarRetos });
  const crear = useCreateChallengeMutation({
    onSuccess: () => {
      recargarRetos();
      // Se cierra SOLO cuando el servidor ha respondido. Cerrarlo al pulsar deja la
      // duda de si se creó, y si falla no queda dónde enseñar el error.
      setCrearAbierto(false);
    },
  });
  const salir = useLeaveLeagueMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_LIGA }),
  });
  const apuntarsePatrocinado = useJoinSponsoredMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CLAVE_PATROCINADOS }),
  });

  const handleJoin = (challenge: TrainingChallenge) => {
    setPendingId(challenge.id);
    join.mutate(challenge.id, { onSettled: () => setPendingId(null) });
  };

  const handleApuntarsePatrocinado = (item: SponsoredChallenge) => {
    setPatrocinadoPendienteId(item.id);
    apuntarsePatrocinado.mutate(item.id, {
      onSettled: () => setPatrocinadoPendienteId(null),
    });
  };

  const handleCrear = (input: CreateChallengeInput) => crear.mutate(input);

  return (
    <ChallengesView
      challenges={data?.items ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onJoin={handleJoin}
      liga={liga.data?.league ?? null}
      ligaCargando={liga.isPending}
      saliendoDeLaLiga={salir.isPending}
      onSalirDeLaLiga={() => salir.mutate()}
      patrocinados={patrocinados.data?.items ?? []}
      patrocinadoPendienteId={patrocinadoPendienteId}
      onApuntarsePatrocinado={handleApuntarsePatrocinado}
      crearAbierto={crearAbierto}
      creando={crear.isPending}
      onAbrirCrear={() => setCrearAbierto(true)}
      onCerrarCrear={() => setCrearAbierto(false)}
      onCrear={handleCrear}
      historicoAbierto={historicoAbierto}
      onAlternarHistorico={() => setHistoricoAbierto((v) => !v)}
    />
  );
}

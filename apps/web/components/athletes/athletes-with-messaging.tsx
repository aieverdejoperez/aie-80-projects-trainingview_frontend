// @ts-nocheck
'use client';

// athletes-with-messaging.tsx — Atletas + Mensajería.
//
// Vive en `components/` (capa de composición) y NO dentro de `features/athletes`:
// necesita el hook de mensajería y una feature no puede importar de otra (guard B1).
// Mismo patrón y mismo motivo que `components/roster/roster-rail-container.tsx`, que
// cruza Atletas con las pantallas de planificación.
//
// POR QUÉ ESTA ACCIÓN NECESITA CÓDIGO Y LAS OTRAS TRES NO
// "Asignar plan", "Programar sesión" y "Ver informe" se resuelven con una URL: las
// pantallas de destino ya saben mirar a otra persona (`?athlete=<id>`), así que son
// enlaces y se cablean dentro de la propia feature. "Mensaje" no puede: quien pulsa
// sabe A QUIÉN quiere escribir, no en qué hilo, y averiguarlo es una llamada al
// servidor. De ahí `POST messaging/threads` (buscar-o-crear) y de ahí este envoltorio.
//
// El hilo se pasa a la bandeja por la URL (`?thread=<id>`) y no por un store: llegar a
// /messages con la conversación abierta tiene que sobrevivir a un F5 y funcionar si
// alguien pega el enlace, igual que el sujeto de las pantallas de temporada.

import { AthletesContainer } from '@/features/athletes';
import { useOpenThreadMutation } from '@/features/messaging';
import { ROUTES } from '@/lib/routes/gen';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

export function AthletesWithMessaging() {
  const router = useRouter();

  const openThread = useOpenThreadMutation({
    onSuccess: ({ thread }) => {
      // `push` y no `replace`: el entrenador venía de la ficha del atleta y "atrás"
      // tiene que devolverlo ahí, no a la pantalla anterior a Atletas.
      router.push(`${ROUTES.app.messages()}?thread=${encodeURIComponent(thread.id)}`);
    },
  });

  const handleMessageAthlete = useCallback(
    (athleteId: string) => {
      // Sin guarda de "ya está en vuelo": el botón se deshabilita mientras
      // `isMessageBusy`, y aunque llegaran dos peticiones el endpoint es idempotente
      // por participante, así que las dos devolverían el MISMO hilo.
      openThread.mutate({ participantId: athleteId });
    },
    [openThread],
  );

  return (
    <AthletesContainer
      onMessageAthlete={handleMessageAthlete}
      isMessageBusy={openThread.isPending}
      messageError={openThread.isError}
    />
  );
}

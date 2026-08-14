'use client';

// my-coaches-with-messaging.tsx — CABLEADO entre Personal (R014) y Mensajería (R010).
//
// EL BOTÓN QUE MENTÍA
//
// Cada fila de Personal lleva un botón «Mensaje» con el nombre de una persona al lado, y
// llevaba a `/messages` a secas: la lista de TODAS las conversaciones. Pulsar «Mensaje» en
// la fila de Ana y aterrizar en una bandeja donde hay que volver a buscar a Ana es la
// definición de un botón que promete de más.
//
// Ahora abre —o crea— el hilo con esa persona y aterriza EN ÉL.
//
// POR QUÉ VIVE AQUÍ Y NO EN LA FEATURE
//
// `features/planning/my-coaches` no puede importar `features/messaging` (guard B1), y con
// razón: son dos dominios distintos. El sitio donde dos features se juntan es la capa de
// composición. Es el mismo patrón, endpoint y navegación que
// `components/athletes/athletes-with-messaging.tsx`, que resolvió esto mismo para el
// roster del entrenador — y se escribe igual a propósito: dos cableados distintos para la
// misma acción acaban divergiendo (uno con `push`, otro con `replace`) en un mes.

import { useOpenThreadMutation } from '@/features/messaging';
import { MyCoachesContainer } from '@/features/planning/my-coaches';
import { ROUTES } from '@/lib/routes/gen';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useCallback } from 'react';

export function MyCoachesWithMessaging() {
  const router = useLocalizedRouter();

  const openThread = useOpenThreadMutation({
    onSuccess: ({ thread }) => {
      // El hilo viaja por la URL (`?thread=<id>`) y no por un store: así el enlace se
      // puede compartir y el «atrás» del navegador devuelve a Personal, que es de donde
      // venía. `push` y no `replace` por lo mismo.
      router.push(`${ROUTES.app.messages()}?thread=${encodeURIComponent(thread.id)}`);
    },
  });

  const onMessageCoach = useCallback(
    (coachId: string) => {
      // El endpoint es idempotente por participante: dos pulsaciones seguidas devuelven
      // el MISMO hilo, así que no hace falta guarda de "ya está en vuelo" más allá de
      // deshabilitar la fila mientras tanto.
      openThread.mutate({ participantId: coachId });
    },
    [openThread],
  );

  return (
    <MyCoachesContainer
      onMessageCoach={onMessageCoach}
      messagingBusy={openThread.isPending}
      messagingError={openThread.isError}
    />
  );
}

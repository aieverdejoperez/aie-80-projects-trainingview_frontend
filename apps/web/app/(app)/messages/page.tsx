import { MessagingContainer } from '@/features/messaging';
import { Spinner } from '@/shared/ui';
import { Suspense } from 'react';

export const metadata = {
  title: 'Mensajes · TrainingView',
};

// La bandeja lee `?thread=<id>` para abrir una conversación concreta (es como llega
// el botón "Mensaje" desde la ficha de un atleta), y `useSearchParams` exige frontera
// de Suspense para no arrastrar la página entera a render dinámico.
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner size="lg" />
        </div>
      }
    >
      <MessagingContainer />
    </Suspense>
  );
}

// messaging-view-props.ts — contrato visual de la pantalla messaging (R010).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. El view es PURO: NADA de estado ni de wiring vive aquí, solo
// la forma de los datos + los callbacks que el container cablea.

import type { Message } from '../api/contracts/messages.contract';
import type { Thread } from '../api/contracts/threads.contract';

export interface MessagingViewProps {
  /** Hilos de la bandeja (panel izquierdo). */
  threads: Thread[];
  /** id del hilo seleccionado (estado en el container) o null si ninguno. */
  selectedThreadId: string | null;
  /** Mensajes del hilo seleccionado (panel derecho). */
  messages: Message[];

  /** Carga de la lista de hilos. */
  threadsLoading: boolean;
  threadsError: boolean;
  /** Carga del histórico del hilo seleccionado. */
  messagesLoading: boolean;
  messagesError: boolean;

  /** Borrador del composer (controlado por el container). */
  draft: string;
  /** true mientras una mutación de envío está en curso. */
  sending: boolean;

  onSelectThread: (thread: Thread) => void;
  onDraftChange: (value: string) => void;
  onSend: () => void;
}

// messaging-view-props.ts — contrato visual de la pantalla messaging (R010).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. El view es PURO: NADA de estado ni de wiring vive aquí, solo
// la forma de los datos + los callbacks que el container cablea.

import type { SendAttachment } from '../api/contracts/messages.contract';
import type { Thread } from '../api/contracts/threads.contract';
import type { ChatMessage } from '../lib/outbox';

// Re-export para que el view NO importe de api/ (guard B8).
export type {
  Message,
  MessageKind,
  SendAttachment,
} from '../api/contracts/messages.contract';
export type { Thread } from '../api/contracts/threads.contract';
/** El view pinta ChatMessage (mensaje del contrato + estado de entrega), no Message. */
export type { ChatMessage, DeliveryState } from '../lib/outbox';

/** Filtro activo de la lista de conversaciones. */
export type ThreadFilter = 'all' | 'groups' | 'athletes' | 'archived';

/**
 * Estado de la grabación de voz. Vive en el container (es wiring: temporizador +
 * permisos de micrófono); el view solo lo pinta.
 */
export interface RecordingState {
  active: boolean;
  /** Segundos transcurridos, para el contador "0:14". */
  elapsedSec: number;
  /** Amplitudes 0–100 acumuladas mientras se graba: alimentan la onda en vivo. */
  waveform: number[];
}

export interface MessagingViewProps {
  /** Hilos de la bandeja (panel izquierdo), YA filtrados por búsqueda y filtro. */
  threads: Thread[];
  /** Número de hilos con no leídos, para el contador de la pestaña. */
  unreadThreadCount: number;
  /** id del hilo seleccionado (estado en el container) o null si ninguno. */
  selectedThreadId: string | null;
  /**
   * Mensajes del hilo seleccionado (panel derecho), YA fundidos con la bandeja de
   * salida y ordenados: cada uno trae su `deliveryState`.
   */
  messages: ChatMessage[];
  /** Id del usuario autenticado: decide qué burbuja va a la derecha. */
  currentUserId: string | null;
  /** "Ana está escribiendo…" o null. */
  peerTypingLabel: string | null;

  /** Carga de la lista de hilos. */
  threadsLoading: boolean;
  threadsError: boolean;
  /** Carga de la PRIMERA página del hilo seleccionado. */
  messagesLoading: boolean;
  messagesError: boolean;
  /** ¿Queda histórico más antiguo por cargar? */
  hasOlderMessages: boolean;
  /** Trayendo la página anterior (el hilo actual sigue visible mientras tanto). */
  loadingOlderMessages: boolean;

  /** Texto del buscador de conversaciones. */
  search: string;
  /** Filtro activo de la lista. */
  filter: ThreadFilter;

  /** Borrador del composer (controlado por el container). */
  draft: string;
  /** Adjunto pendiente de enviar (ya elegido, aún no mandado). */
  pendingAttachment: SendAttachment | null;
  /** Estado de la grabación de voz. */
  recording: RecordingState;
  /** true mientras una mutación de envío está en curso. */
  sending: boolean;
  /** true mientras se está silenciando o reactivando el hilo abierto. */
  mutingThread: boolean;

  onSelectThread: (thread: Thread) => void;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: ThreadFilter) => void;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  /** Carga la página anterior del histórico. */
  onLoadOlderMessages: () => void;
  /** Reintenta un envío fallido (mismo clientMessageId → el backend no duplica). */
  onRetryMessage: (clientMessageId: string) => void;
  /** Descarta un envío fallido sin reintentarlo. */
  onDiscardMessage: (clientMessageId: string) => void;
  /**
   * Silenciar / reactivar el hilo abierto. Es la acción que le faltaba a `Thread.muted`,
   * que hasta ahora se pintaba sin que nadie pudiera escribirlo.
   */
  onToggleMuted: (thread: Thread) => void;
  /** Adjuntar: el container abre el selector, SUBE el fichero y deja el descriptor. */
  onAttach: (kind: 'image' | 'file') => void;
  onRemoveAttachment: () => void;
  onStartRecording: () => void;
  onCancelRecording: () => void;
  onSendRecording: () => void;
  /** Limpia la selección, útil para volver a la lista en móvil. */
  onClearSelection: () => void;
}

// outbox.ts — bandeja de salida del chat: lógica PURA, sin React ni red.
//
// EL PROBLEMA QUE RESUELVE
// Si al pulsar Enter esperamos la respuesta del servidor para pintar la burbuja, el
// chat se siente roto: escribes, no pasa nada durante 300 ms, y aparece. Peor con
// red mala. La solución estándar —y la que espera cualquiera que haya usado
// WhatsApp— es pintar el mensaje AL INSTANTE en estado "enviando" y reconciliarlo
// cuando el servidor confirma.
//
// POR QUÉ VIVE FUERA DE LA CACHÉ DE REACT-QUERY
// La caché guarda VERDAD DEL SERVIDOR y nada más. Un mensaje que aún no existe en el
// servidor, o que falló al enviarse, no es verdad del servidor: es estado local de
// esta pestaña. Mezclarlos obliga a inventar campos que el contrato `.strict()` no
// tiene y ensucia justo la capa que queremos poder enchufar al backend sin tocar.
// Aquí van separados y se funden SOLO al pintar, con `mergeOutbox`.
//
// CÓMO SE RECONCILIA SIN PARPADEO
// Cada envío nace con un `clientMessageId` (UUID). El servidor lo persiste y lo
// devuelve. Cuando el mensaje real aparece en la lista del servidor —por la
// respuesta del POST o por el canal en vivo—, `mergeOutbox` ve el mismo
// `clientMessageId` y descarta la entrada local: la burbuja no se duplica ni
// desaparece, simplemente pasa de "enviando" a "enviado". Sin ese id habría que
// adivinar por texto+timestamp, que falla con dos mensajes iguales seguidos.

import type { Message } from '../api/contracts/messages.contract';

export type SendAttachment = any; // Stub for missing contract feature

/**
 * Estado de entrega de un mensaje MÍO. Los ajenos no tienen: llegan ya entregados.
 *
 * `sending` → en vuelo · `failed` → el POST falló, se puede reintentar
 * `sent`    → el servidor lo tiene · `read` → el otro lo abrió
 */
export type DeliveryState = 'sending' | 'failed' | 'sent' | 'read';

/** Un mensaje tal y como lo pinta la vista: el del contrato + su estado de entrega. */
export interface ChatMessage extends Message {
  deliveryState: DeliveryState;
  /** true si es una entrada local aún no confirmada (no tiene id de servidor). */
  pending: boolean;
  clientMessageId?: string;
  authorKind?: string;
  authorName?: string | null;
  authorInitials?: string | null;
  kind?: string;
  image?: any;
  voice?: any;
  file?: any;
  plan?: any;
}

/** Un envío en vuelo o fallido, retenido hasta que el servidor lo confirme. */
export interface OutboxEntry {
  clientMessageId: string;
  threadId: string;
  text: string;
  attachment: SendAttachment | null;
  /** Hora local del envío: es la que ordena la burbuja mientras no hay confirmación. */
  createdAtUtc: string;
  state: 'sending' | 'failed';
}

/** Estado de entrega de un mensaje ya confirmado por el servidor. */
function serverDeliveryState(message: Message): DeliveryState {
  if ((message as any).authorKind && (message as any).authorKind !== 'me') return 'sent';
  if (message.senderId !== 'me') return 'sent';
  return message.readAtUtc ? 'read' : 'sent';
}

/**
 * Convierte una entrada de la bandeja de salida en algo pintable.
 *
 * El `id` local lleva prefijo `local:` a propósito: si alguna vez se colara en una
 * petición, revienta de forma evidente en vez de parecer un id de servidor válido.
 */
export function outboxEntryToMessage(entry: OutboxEntry): ChatMessage {
  const attachment = entry.attachment;
  return {
    id: `local:${entry.clientMessageId}`,
    threadId: entry.threadId,
    senderId: 'me',
    clientMessageId: entry.clientMessageId,
    authorKind: 'me',
    authorName: null,
    authorInitials: null,
    kind: attachment ? attachment.kind : 'text',
    text: entry.text,
    sentAtUtc: entry.createdAtUtc,
    image: attachment?.kind === 'image' ? { url: null, aspect: 2 } : null,
    voice:
      attachment?.kind === 'voice'
        ? {
            durationLabel: formatDuration(attachment.durationSec ?? 0),
            durationSec: Math.max(1, attachment.durationSec ?? 1),
            waveform: attachment.waveform?.length ? attachment.waveform : [40, 60, 35, 70, 45],
          }
        : null,
    file:
      attachment?.kind === 'file'
        ? { name: attachment.name, metaLabel: attachment.metaLabel, url: null }
        : null,
    plan: null,
    deliveryState: entry.state,
    pending: true,
  };
}

/**
 * Funde el histórico del servidor con la bandeja de salida de un hilo.
 *
 * Reglas, en este orden:
 *  1. Todo lo del servidor entra, con su estado de entrega calculado.
 *  2. Una entrada local se descarta si el servidor ya trae su `clientMessageId`
 *     (ya está confirmada: pintarla otra vez la duplicaría).
 *  3. El resto se añade al final y se ordena por fecha de envío.
 *
 * Es pura y determinista a propósito: es la regla más fácil de romper de toda la
 * pantalla y la que más barato sale testear.
 */
export function mergeOutbox(
  serverMessages: readonly Message[],
  outbox: readonly OutboxEntry[],
  threadId: string | null,
): ChatMessage[] {
  const confirmed = new Set(
    serverMessages.map((m) => (m as any).clientMessageId).filter((id): id is string => Boolean(id)),
  );

  const merged: ChatMessage[] = serverMessages.map((message) => ({
    ...message,
    deliveryState: serverDeliveryState(message),
    pending: false,
  }));

  for (const entry of outbox) {
    if (threadId && entry.threadId !== threadId) continue;
    if (confirmed.has(entry.clientMessageId)) continue;
    merged.push(outboxEntryToMessage(entry));
  }

  // localeCompare sobre ISO-8601 en UTC ordena cronológicamente (todos comparten
  // formato y zona). El desempate por id mantiene el orden estable entre renders.
  merged.sort((a, b) => a.sentAtUtc.localeCompare(b.sentAtUtc) || a.id.localeCompare(b.id));
  return merged;
}

/** Quita de la bandeja las entradas ya confirmadas por el servidor. */
export function pruneConfirmed(
  outbox: readonly OutboxEntry[],
  serverMessages: readonly Message[],
): OutboxEntry[] {
  const confirmed = new Set(
    serverMessages.map((m: any) => m.clientMessageId).filter((id): id is string => Boolean(id)),
  );
  return outbox.filter((entry) => !confirmed.has(entry.clientMessageId));
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

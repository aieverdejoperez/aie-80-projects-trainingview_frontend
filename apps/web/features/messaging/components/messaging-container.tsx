'use client';

// messaging-container.tsx — wiring de la bandeja de mensajería (R010).
//
// Posee TODO el estado y el cableado; <MessagingView/> es puro y sólo pinta.
// Aquí viven: hilo seleccionado, buscador, filtro, borrador, adjunto pendiente,
// grabación de voz, la BANDEJA DE SALIDA (envíos en vuelo o fallidos) y la
// sincronización en vivo.
//
// Los tres comportamientos que hacen que esto se sienta un chat y no un formulario:
//   · Enviar pinta la burbuja AL INSTANTE (bandeja de salida, lib/outbox.ts).
//   · Si el envío falla, el mensaje NO desaparece: queda marcado y se puede reintentar
//     (el POST es idempotente por clientMessageId, así que reintentar es seguro).
//   · Lo que llega de fuera entra solo (canal en vivo o sondeo, use-messaging-stream).
//
// 📘 Guía de integración: `apps/web/docs/specs/MESSAGING_BACKEND_ALIGNMENT.md`.

import { ROUTES } from '@/lib/routes/gen';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams, useSelectedLayoutSegment } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  type SendAttachment,
  TYPING_PING_MS,
  newClientMessageId,
} from '../api/contracts/messages.contract';
import type { Thread } from '../api/contracts/threads.contract';
import {
  currentUserIdOf,
  flattenMessages,
  messagingKeys,
  peerTypingLabelOf,
  upsertMessageInCache,
  useMarkThreadReadMutation,
  useMessagingLiveSync,
  useSendMessageMutation,
  useSetThreadMutedMutation,
  useThreadMessagesQuery,
  useThreadsQuery,
  useTypingMutation,
  useUploadAttachmentMutation,
} from '../api/queries';
import { type OutboxEntry, mergeOutbox, pruneConfirmed } from '../lib/outbox';
import { MessagingView } from './messaging-view';
import type { RecordingState, ThreadFilter } from './messaging-view-props';

const IDLE_RECORDING: RecordingState = {
  active: false,
  elapsedSec: 0,
  waveform: [],
};

/** Tope de barras de la onda en vivo: más allá no cabe y solo cuesta renders. */
const LIVE_WAVE_MAX = 120;
/** Muestras por segundo. A 1/s una nota de 4 s daba 4 barras enormes, no una onda. */
const SAMPLES_PER_SEC = 5;
const TICK_MS = 1000 / SAMPLES_PER_SEC;

export function MessagingContainer() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const currentFilter = (segment as ThreadFilter) || 'all';

  /**
   * `?thread=<id>` abre esa conversación al entrar.
   *
   * Es lo que hace que "Mensaje" desde la ficha de un atleta (Atletas) aterrice en la
   * conversación con ESA persona y no en la primera de la bandeja. Se lee UNA vez, como
   * valor inicial: a partir de ahí manda lo que el usuario pulse en la lista, y no se
   * reescribe la URL en cada selección —la bandeja no es una pantalla por hilo—.
   */
  const initialThreadId = useSearchParams().get('thread');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(initialThreadId);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<SendAttachment | null>(null);
  const [recording, setRecording] = useState<RecordingState>(IDLE_RECORDING);
  const [outbox, setOutbox] = useState<OutboxEntry[]>([]);
  const recordingTimer = useRef<number | null>(null);
  const lastTypingPing = useRef(0);

  const threadsQuery = useThreadsQuery();
  const messagesQuery = useThreadMessagesQuery(selectedThreadId ?? '');
  const typing = useTypingMutation();
  const setMuted = useSetThreadMutedMutation();
  const uploadAttachment = useUploadAttachmentMutation();

  const allThreads = useMemo(() => threadsQuery.data ?? [], [threadsQuery.data]);

  const live = useMessagingLiveSync({
    threads: allThreads,
    activeThreadId: selectedThreadId,
  });

  // Primer hilo seleccionado por defecto: entrar en /messages y ver un panel vacío
  // no aporta nada cuando ya hay conversaciones.
  useEffect(() => {
    if (selectedThreadId) return;
    const first = allThreads[0];
    if (first) setSelectedThreadId(first.id);
  }, [allThreads, selectedThreadId]);

  const threads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allThreads.filter((thread) => {
      // NOTE: Filtering logic based on `ThreadFilter`
      if (currentFilter === 'groups' && thread.kind !== 'group') return false;
      if (currentFilter === 'athletes' && thread.kind !== 'dm') return false;
      // Archived threads are not currently supported by backend, assuming none are archived.
      if (currentFilter === 'archived') return false;

      if (!q) return true;
      // Un hilo recién abierto no tiene último mensaje: se busca solo por el nombre.
      return (
        thread.participant.name.toLowerCase().includes(q) ||
        (thread.lastMessage?.text.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allThreads, currentFilter, search]);

  const unreadThreadCount = useMemo(
    () => allThreads.filter((thread) => thread.unreadCount > 0).length,
    [allThreads],
  );

  const serverMessages = useMemo(() => flattenMessages(messagesQuery.data), [messagesQuery.data]);

  /**
   * Un envío puede confirmarse por dos caminos: la respuesta del POST o el eco del
   * canal en vivo. En el segundo caso nadie limpió la bandeja, así que se poda aquí
   * contra la verdad del servidor. Se compara la longitud antes de escribir para no
   * entrar en bucle de renders (pruneConfirmed devuelve siempre un array nuevo).
   */
  useEffect(() => {
    setOutbox((prev) => {
      const next = pruneConfirmed(prev, serverMessages);
      return next.length === prev.length ? prev : next;
    });
  }, [serverMessages]);

  const messages = useMemo(
    () => mergeOutbox(serverMessages, outbox, selectedThreadId),
    [serverMessages, outbox, selectedThreadId],
  );

  const markRead = useMarkThreadReadMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagingKeys.threads() });
    },
  });

  const sendMessage = useSendMessageMutation({
    onSuccess: (created, variables) => {
      // El mensaje confirmado entra en la caché a mano: esperar a un refetch dejaría
      // un hueco visible entre que la burbuja deja de estar "enviando" y reaparece.
      upsertMessageInCache(queryClient, variables.threadId, created);
      setOutbox((prev) =>
        prev.filter((entry) => entry.clientMessageId !== variables.body.clientMessageId),
      );
      queryClient.invalidateQueries({ queryKey: messagingKeys.threads() });
    },
    onError: (_error, variables) => {
      // NO se borra la burbuja: se marca. Perder lo que el usuario acaba de escribir
      // porque la red parpadeó es el peor fallo posible en un chat.
      setOutbox((prev) =>
        prev.map((entry) =>
          entry.clientMessageId === variables.body.clientMessageId
            ? { ...entry, state: 'failed' }
            : entry,
        ),
      );
    },
  });

  const stopTimer = useCallback(() => {
    if (recordingTimer.current !== null) {
      window.clearInterval(recordingTimer.current);
      recordingTimer.current = null;
    }
  }, []);

  // Un intervalo vivo tras desmontar sigue llamando a setState sobre un componente
  // muerto: se limpia siempre.
  useEffect(() => stopTimer, [stopTimer]);

  const handleSelectThread = (thread: Thread) => {
    setSelectedThreadId(thread.id);
    setDraft('');
    setPendingAttachment(null);
    stopTimer();
    setRecording(IDLE_RECORDING);
    // La bandeja de salida NO se limpia: un envío fallido en otro hilo sigue ahí
    // esperando su reintento (mergeOutbox ya lo filtra por hilo).
    if (thread.unreadCount > 0) {
      markRead.mutate({ threadId: thread.id });
    }
  };

  /**
   * Señal de "escribiendo", con throttle. Mandarla en cada tecla sería una petición
   * por pulsación; se manda como mucho una cada TYPING_PING_MS.
   */
  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!selectedThreadId || value.trim().length === 0) return;
    const now = Date.now();
    if (now - lastTypingPing.current < TYPING_PING_MS) return;
    lastTypingPing.current = now;
    typing.mutate({ threadId: selectedThreadId });
  };

  /** Alta en la bandeja de salida + disparo del POST. */
  const enqueue = (threadId: string, text: string, attachment: SendAttachment | null) => {
    const clientMessageId = newClientMessageId();
    const entry: OutboxEntry = {
      clientMessageId,
      threadId,
      text,
      attachment,
      createdAtUtc: new Date().toISOString(),
      state: 'sending',
    };
    setOutbox((prev) => [...prev, entry]);
    sendMessage.mutate({
      threadId,
      body: { clientMessageId, text, attachment },
    });
  };

  const handleSend = () => {
    if (!selectedThreadId) return;
    const text = draft.trim();
    if (text.length === 0 && !pendingAttachment) return;
    // El composer se vacía YA: el contenido vive ahora en la burbuja de la conversación.
    setDraft('');
    setPendingAttachment(null);
    enqueue(selectedThreadId, text, pendingAttachment);
  };

  /**
   * Reintento de un envío fallido. Reutiliza el MISMO `clientMessageId`: por eso el
   * backend tiene que ser idempotente, y por eso reintentar no puede duplicar nada.
   */
  const handleRetryMessage = (clientMessageId: string) => {
    const entry = outbox.find((e) => e.clientMessageId === clientMessageId);
    if (!entry || entry.state !== 'failed') return;
    setOutbox((prev) =>
      prev.map((e) => (e.clientMessageId === clientMessageId ? { ...e, state: 'sending' } : e)),
    );
    sendMessage.mutate({
      threadId: entry.threadId,
      body: {
        clientMessageId: entry.clientMessageId,
        text: entry.text,
        attachment: entry.attachment,
      },
    });
  };

  /** Descarta un envío fallido sin reintentarlo. */
  const handleDiscardMessage = (clientMessageId: string) => {
    setOutbox((prev) => prev.filter((e) => e.clientMessageId !== clientMessageId));
  };

  /**
   * Silenciar / reactivar el hilo abierto.
   *
   * Se manda el valor CONTRARIO al que se ve, no un "alterna": el servidor recibe el
   * estado final y un reintento tras un timeout no lo deja al revés. Ver
   * `thread-settings.contract.ts`.
   */
  const handleToggleMuted = (thread: Thread) => {
    setMuted.mutate({ threadId: thread.id, muted: !thread.muted });
  };

  /**
   * Adjuntar: elegir fichero → SUBIRLO → guardar el descriptor con su `uploadId`.
   *
   * Antes el binario no salía de la máquina: el descriptor se componía aquí a mano y
   * viajaba con `uploadId: null` siempre, así que la burbuja enseñaba el nombre del
   * fichero y detrás no había nada. Ahora sube por `POST messaging/uploads` y el
   * `uploadId` que devuelve el servidor es lo que se adjunta al mensaje.
   *
   * El nombre y la etiqueta vienen del SERVIDOR, no del `File` local: es él quien decide
   * qué es el fichero de verdad (ver `uploads.contract.ts`). Si la subida falla no se
   * deja un adjunto a medias —sería un envío que el usuario cree hecho y no lo está—:
   * se limpia y el usuario vuelve a elegir.
   */
  const handleAttach = (kind: 'image' | 'file') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = kind === 'image' ? 'image/*' : '.pdf,.csv,.fit,.gpx,.tcx,.xlsx,.doc,.docx';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      uploadAttachment.mutate(
        { file },
        {
          onSuccess: (uploaded) => {
            setPendingAttachment({
              kind: uploaded.kind,
              name: uploaded.name,
              metaLabel: uploaded.metaLabel,
              uploadId: uploaded.uploadId,
            });
          },
          onError: () => setPendingAttachment(null),
        },
      );
    };
    input.click();
  };

  const handleStartRecording = () => {
    stopTimer();
    setRecording({ active: true, elapsedSec: 0, waveform: [] });
    // Sin permisos de micrófono todavía: el tick alimenta la onda para que el estado
    // de grabación sea real de cara al usuario. Al cablear MediaRecorder, esta onda
    // pasará a venir del AnalyserNode y el resto del flujo no cambia.
    recordingTimer.current = window.setInterval(() => {
      setRecording((prev) => {
        if (!prev.active) return prev;
        const next = [...prev.waveform, 25 + Math.round(Math.random() * 70)];
        return {
          active: true,
          // El contador avanza por muestras, no por tick: 5 muestras = 1 segundo.
          elapsedSec: Math.floor((prev.waveform.length + 1) / SAMPLES_PER_SEC),
          waveform: next.slice(-LIVE_WAVE_MAX),
        };
      });
    }, TICK_MS);
  };

  const handleCancelRecording = () => {
    stopTimer();
    setRecording(IDLE_RECORDING);
  };

  const handleSendRecording = () => {
    stopTimer();
    const { elapsedSec, waveform } = recording;
    setRecording(IDLE_RECORDING);
    if (elapsedSec < 1 || !selectedThreadId) return;
    enqueue(selectedThreadId, '', {
      kind: 'voice',
      name: 'Nota de voz',
      metaLabel: '',
      uploadId: null,
      durationSec: elapsedSec,
      waveform,
    });
  };

  return (
    <MessagingView
      threads={threads}
      unreadThreadCount={unreadThreadCount}
      selectedThreadId={selectedThreadId}
      messages={messages}
      currentUserId={currentUserIdOf(messagesQuery.data)}
      peerTypingLabel={live.typingLabel ?? peerTypingLabelOf(messagesQuery.data)}
      threadsLoading={threadsQuery.isPending}
      threadsError={threadsQuery.isError}
      // Sólo es "cargando" la PRIMERA página: traer histórico antiguo no puede
      // vaciar la conversación que el usuario está leyendo.
      messagesLoading={Boolean(selectedThreadId) && messagesQuery.isPending}
      messagesError={messagesQuery.isError}
      hasOlderMessages={Boolean(messagesQuery.hasNextPage)}
      loadingOlderMessages={messagesQuery.isFetchingNextPage}
      search={search}
      filter={currentFilter}
      draft={draft}
      pendingAttachment={pendingAttachment}
      recording={recording}
      sending={sendMessage.isPending}
      mutingThread={setMuted.isPending}
      onToggleMuted={handleToggleMuted}
      onSelectThread={handleSelectThread}
      onSearchChange={setSearch}
      onFilterChange={(f) => {
        if (f === 'all') router.push(ROUTES.app.messages());
        else if (f === 'groups') router.push(ROUTES.app.messages.groups());
        else if (f === 'athletes') router.push(ROUTES.app.messages.athletes());
        else if (f === 'archived') router.push(ROUTES.app.messages.archived());
      }}
      onDraftChange={handleDraftChange}
      onSend={handleSend}
      onLoadOlderMessages={() => messagesQuery.fetchNextPage()}
      onRetryMessage={handleRetryMessage}
      onDiscardMessage={handleDiscardMessage}
      onAttach={handleAttach}
      onRemoveAttachment={() => setPendingAttachment(null)}
      onStartRecording={handleStartRecording}
      onCancelRecording={handleCancelRecording}
      onSendRecording={handleSendRecording}
      onClearSelection={() => setSelectedThreadId(null)}
    />
  );
}

// `formatBytes` vivía aquí y se ha retirado: la etiqueta del adjunto ("PDF · 1,2 MB")
// la escribe ahora el servidor al subir el fichero (`uploads.contract.ts`). Dos clientes
// formateando el mismo peso por su cuenta acaban escribiendo dos etiquetas distintas
// para el mismo fichero.

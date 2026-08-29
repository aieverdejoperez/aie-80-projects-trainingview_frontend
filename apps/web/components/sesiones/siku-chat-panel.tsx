'use client';

// CMP-R012.C001-CHAT-Panel — panel de conversación con SIKU AI.
// Lista mensajes (user vs siku) + composer con send.
// Sugerencias rápidas (chips) cuando el chat está vacío.

import { sendSikuFeedback } from '@/features/siku/api/feedback';
import { useLocalSikuStream } from '@/features/siku/api/queries/use-local-siku-stream';
import { useSikuStream } from '@/features/siku/api/queries/use-siku-stream';
import { SikuConfirmModal } from '@/features/siku/components/siku-confirm-modal';
import { executeFrontendTool } from '@/features/siku/tool-bridge';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { SIKU_QUICK_PROMPTS } from '@/lib/data/session-editor-mocks';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { ChatMessage } from '@/lib/data/session-editor-types';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { cn } from '@/lib/utils/cn';
import { BrandLogo } from '@/shared/ui';
import type { IRDiff, SessionBlock, SikuContext } from '@tv/siku-contracts';
import { diffBlocks } from '@tv/siku-contracts';
import { ArrowUp, Loader2, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function nowHHmm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function MessageBubble({
  msg,
  rating,
  onRate,
}: {
  msg: ChatMessage;
  /** Valoración ya emitida para este mensaje (pinta el icono activo). */
  rating?: 1 | -1;
  /** [F1 §2.1 'rating'] Presente solo en mensajes de SIKU con turno conocido. */
  onRate?: (value: 1 | -1) => void;
}) {
  const isUser = msg.author === 'user';
  return (
    <div
      className={cn(
        'group/msg flex w-full items-end gap-2',
        isUser ? 'flex-row-reverse' : 'flex-row',
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-2xs font-semibold ring-2 ring-[color:var(--color-surface-muted)]',
          isUser
            ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
            : 'bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]',
        )}
        aria-hidden
      >
        {isUser ? 'M' : <BrandLogo className="h-4 w-4" />}
      </div>
      <div className="flex max-w-[78%] flex-col gap-1">
        <div
          className={cn(
            'px-3.5 py-2.5 text-sm leading-relaxed',
            // Las dos burbujas son NEUTRAS y se distinguen solo por el tono de gris: la del
            // usuario en `border` (#e0e0e5) y la de SIKU en `surface-muted` (#f5f3f3), las
            // dos con texto onyx. Nada de color de marca aquí: un mensaje puede ser una
            // sesión entera (calentamiento, series, descansos…) y con lima o con onyx a
            // sangre son diez líneas de mancha que se comen la pantalla.
            // Sin sombra ni elevación al pasar por encima: un mensaje es contenido, no un
            // control. Tail asimétrica: el lado del avatar más afilado.
            isUser
              ? 'rounded-[var(--radius-lg)] rounded-br-[6px] bg-[color:var(--color-border)] text-[color:var(--color-text-strong)]'
              : 'rounded-[var(--radius-lg)] rounded-bl-[6px] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)]',
            msg.status === 'thinking' && 'animate-pulse',
          )}
        >
          {msg.status === 'thinking' ? (
            <span className="flex items-center gap-2 text-[color:var(--color-text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              {msg.text}
            </span>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 last:[&>p]:mb-0 [&>ul]:list-disc [&>ul]:ml-4 [&>ul]:mb-2 [&>ol]:list-decimal [&>ol]:ml-4 [&>ol]:mb-2 [&_strong]:font-bold [&_a]:text-[color:var(--color-primary)] [&_a]:underline [&_code]:bg-[color:var(--color-surface)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded-md [&_pre]:bg-[color:var(--color-surface)] [&_pre]:p-2 [&_pre]:rounded-md [&_pre]:overflow-x-auto">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
            </div>
          )}
        </div>
        <span
          className={cn(
            'flex items-center gap-1 text-2xs text-[color:var(--color-text-faint)]',
            isUser ? 'self-end' : 'self-start',
          )}
        >
          <span className="font-semibold tracking-wide">{isUser ? 'Tú' : 'SIKU'}</span>
          <span aria-hidden>·</span>
          <span className="font-mono">{msg.time}</span>
          {onRate && (
            <span className="ml-1 flex items-center gap-0.5">
              <button
                type="button"
                aria-label="Valorar respuesta de SIKU como útil"
                aria-pressed={rating === 1}
                disabled={rating !== undefined}
                onClick={() => onRate(1)}
                className={cn(
                  'rounded-full p-1 transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-success)] disabled:cursor-default disabled:hover:bg-transparent',
                  rating === 1 && 'text-[color:var(--color-success)]',
                )}
              >
                <ThumbsUp className="h-3 w-3" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Valorar respuesta de SIKU como poco útil"
                aria-pressed={rating === -1}
                disabled={rating !== undefined}
                onClick={() => onRate(-1)}
                className={cn(
                  'rounded-full p-1 transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-danger)] disabled:cursor-default disabled:hover:bg-transparent',
                  rating === -1 && 'text-[color:var(--color-danger)]',
                )}
              >
                <ThumbsDown className="h-3 w-3" aria-hidden />
              </button>
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

type PendingConfirm =
  | { variant: 'diff'; diff: IRDiff[]; resolve: (confirmed: boolean) => void }
  | {
      variant: 'info';
      title: string;
      body: string;
      resolve: (confirmed: boolean) => void;
    };

export function SikuChatPanel({
  contextSessionId,
  contextSessionTitle,
  contextElement,
  onClearContext,
  variant = 'standalone',
}: {
  contextSessionId?: string | null;
  contextSessionTitle?: string;
  contextElement?: React.ReactNode;
  onClearContext?: () => void;
  variant?: 'standalone' | 'embedded';
} = {}) {
  // El panel sólo se monta cuando el chat está abierto, así que alternar aquí = cerrar.
  const closeChat = useSessionEditorStore((s) => s.toggleChat);
  const chat = useSessionEditorStore((s) => s.draft.chat);
  const sendUser = useSessionEditorStore((s) => s.sendUserMessage);
  const receiveSiku = useSessionEditorStore((s) => s.receiveSikuMessage);
  const setSelectedNode = useSessionEditorStore((s) => s.setSelectedNode);
  const applyGeneratedBlocks = useSessionEditorStore((s) => s.applyGeneratedBlocks);

  const [input, setInput] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useLocalizedRouter();
  const pathname = usePathname();

  // ── Feedback capture F1 (SIKU_LEARNING_SPEC.md §2.1) ──────────────────────
  // getLastTurnId del hook llega DESPUÉS de construir onFrontendTool (dependencia
  // circular hook↔bridge) — se puentea con un ref que se rellena tras crear el hook.
  const getTurnIdRef = useRef<() => string | null>(() => null);
  // Snapshot post-apply de los bloques (turnId + blocks): al guardar la sesión se
  // compara con el estado actual vía diffBlocks() → evento `accepted_with_edits`.
  const appliedSnapshotRef = useRef<{
    turnId: string;
    blocks: SessionBlock[];
  } | null>(null);
  // turnId por mensaje de SIKU en el chat (para el rating por mensaje).
  const [msgTurnIds, setMsgTurnIds] = useState<Record<string, string>>({});
  const [msgRatings, setMsgRatings] = useState<Record<string, 1 | -1>>({});

  const reportFeedback = useCallback((kind: 'accepted' | 'rejected') => {
    const turnId = getTurnIdRef.current();
    if (!turnId) return;
    sendSikuFeedback({ turn_id: turnId, surface: 'sesiones', kind });
    if (kind === 'accepted') {
      // Blocks POST-apply desde el store (el apply ya ocurrió en el tool-bridge):
      // la base contra la que se detectan ediciones manuales antes de guardar.
      appliedSnapshotRef.current = {
        turnId,
        blocks: useSessionEditorStore.getState().draft.blocks as SessionBlock[],
      };
    }
  }, []);

  const requestApplyConfirmation = useCallback((_blocks: unknown, diff: IRDiff[]) => {
    return new Promise<boolean>((resolve) => setPendingConfirm({ variant: 'diff', diff, resolve }));
  }, []);

  const openInfoModal = useCallback((title: string, body: string) => {
    return new Promise<boolean>((resolve) =>
      setPendingConfirm({ variant: 'info', title, body, resolve }),
    );
  }, []);

  const buildContext = useCallback((): SikuContext => {
    const token = getAccessToken();
    const userId = (token && getAccessTokenUserId(token)) || 'unknown';
    // Estado FRESCO del store (no la snapshot del render): la continuación tras
    // aplicar `session.apply_blocks` debe enviar los bloques POST-apply; cerrar
    const state = useSessionEditorStore.getState();
    const { sportId, blocks, id, title, date, time, status } = state.draft;
    const { topologicalBands } = state;

    // Cuando nos pasan contextSessionId por props, SikuChatPanel está incrustado en el calendario
    // y el usuario interactúa con la sesión seleccionada, no con la que esté abierta en el editor.
    const isEditorMode = !contextSessionId;

    return {
      surface: 'sesiones',
      userId,
      sport: sportId,
      currentRoute: pathname ?? '',
      activeSessionBlocks: isEditorMode ? blocks : undefined,
      topologicalBands: topologicalBands,
      activeSessionId: contextSessionId || id,
      activeSessionTitle: contextSessionTitle || title,
      ...(isEditorMode && {
        activeSessionDate: date,
        activeSessionTime: time,
        activeSessionStatus: status,
      }),
    };
  }, [pathname, contextSessionId, contextSessionTitle]);

  const onFrontendTool = useCallback(
    (event: { id: string; name: string; input: unknown }) =>
      executeFrontendTool(event, {
        setSelectedNode,
        applyGeneratedBlocks,
        requestApplyConfirmation,
        navigate: (path) => router.push(path),
        openInfoModal,
        reportFeedback,
      }),
    [
      setSelectedNode,
      applyGeneratedBlocks,
      requestApplyConfirmation,
      openInfoModal,
      router,
      reportFeedback,
    ],
  );

  const [isLocalMode, setIsLocalMode] = useState(false);
  const [localGpuFailed, setLocalGpuFailed] = useState(false);
  const [isWebGPUSupported, setIsWebGPUSupported] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkGPU() {
      if (typeof navigator !== 'undefined' && (navigator as any).gpu) {
        try {
          const adapter = await (navigator as any).gpu.requestAdapter();
          setIsWebGPUSupported(!!adapter);
        } catch {
          setIsWebGPUSupported(false);
          setIsLocalMode(false);
        }
      } else {
        setIsWebGPUSupported(false);
        setIsLocalMode(false);
      }
    }
    void checkGPU();
  }, []);

  useEffect(() => {
    const handleOffline = () => {
      if (isWebGPUSupported !== false) setIsLocalMode(true);
    };
    window.addEventListener('offline', handleOffline);
    if (typeof navigator !== 'undefined' && !navigator.onLine) handleOffline();
    return () => window.removeEventListener('offline', handleOffline);
  }, [isWebGPUSupported]);

  const cloudStream = useSikuStream({
    surface: 'sesiones',
    buildContext,
    onFrontendTool,
  });

  const localStream = useLocalSikuStream({
    surface: 'sesiones',
    buildContext,
    enabled: isLocalMode,
    onFrontendTool,
  });

  useEffect(() => {
    if (localStream.error && isLocalMode && !localGpuFailed) {
      setLocalGpuFailed(true);
      setIsLocalMode(false);
    }
  }, [localStream.error, isLocalMode, localGpuFailed]);

  useEffect(() => {
    if (cloudStream.error && !isLocalMode) {
      setIsLocalMode(true);
    }
  }, [cloudStream.error, isLocalMode]);

  const sikuStream = isLocalMode ? localStream : cloudStream;

  getTurnIdRef.current = sikuStream.getLastTurnId;

  // [F1 §2.1 'accepted_with_edits'] Al guardar la sesión (save() → dirty pasa a false)
  // con un snapshot post-apply pendiente: si el usuario editó los bloques aplicados,
  // se emite el evento con el diff de lo que tocó. Con 0 ediciones no se emite nada
  // (el 'accepted' del apply ya quedó registrado).
  const draftDirty = useSessionEditorStore((s) => s.draft.dirty);
  useEffect(() => {
    if (draftDirty || !appliedSnapshotRef.current) return;
    const { turnId, blocks } = appliedSnapshotRef.current;
    appliedSnapshotRef.current = null;
    const editDiff = diffBlocks(
      blocks,
      useSessionEditorStore.getState().draft.blocks as SessionBlock[],
    );
    if (editDiff.length === 0) return;
    sendSikuFeedback({
      turn_id: turnId,
      surface: 'sesiones',
      kind: 'accepted_with_edits',
      edit_diff: editDiff.slice(0, 200),
    });
  }, [draftDirty]);

  // Sincroniza los mensajes assistant del stream con el chat visible (draft.chat).
  const syncedCountRef = useRef(0);
  useEffect(() => {
    const newMessages = sikuStream.messages.slice(syncedCountRef.current);
    for (const msg of newMessages) {
      if (msg.role !== 'assistant') continue;
      const text =
        typeof msg.content === 'string'
          ? msg.content
          : msg.content
              .filter((block: any) => block.type === 'text')
              .map((block: any) => block.text)
              .join('');
      if (text) {
        receiveSiku(text);
        // [F1 'rating'] Ancla el mensaje recién añadido al chat con el turnId vigente
        // para que sus botones de valoración voten el turno correcto.
        const turnId = sikuStream.getLastTurnId();
        if (turnId) {
          const added = useSessionEditorStore.getState().draft.chat.at(-1);
          if (added && added.author === 'siku') {
            setMsgTurnIds((prev) => ({ ...prev, [added.id]: turnId }));
          }
        }
      }
    }
    syncedCountRef.current = sikuStream.messages.length;
  }, [sikuStream.messages, sikuStream.getLastTurnId, receiveSiku]);

  useEffect(() => {
    // sikuStream.error is already a complete, user-facing Spanish sentence
    // (friendlySikuErrorMessage in use-siku-stream.ts) — never a raw error string.
    if (sikuStream.error) receiveSiku(sikuStream.error);
  }, [sikuStream.error, receiveSiku]);

  // Auto-scroll al final cuando llega mensaje nuevo o avanza el texto en vivo.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [chat.length, sikuStream.streamingText]);

  // Burbuja assistant "en vivo" con los deltas acumulados del stream: sustituye
  // al placeholder estático "Procesando…" del store mientras llega texto. Al
  // terminar el stream desaparece y el mensaje final entra por el sync de arriba.
  const liveStreamingMsg: ChatMessage | null =
    sikuStream.isStreaming && sikuStream.streamingText
      ? {
          id: 'siku-live-stream',
          author: 'siku',
          text: sikuStream.streamingText,
          time: nowHHmm(),
        }
      : null;

  function send(text: string) {
    // Guard de doble envío: mientras hay un turno en curso no se admite otro.
    if (sikuStream.isStreaming) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    sendUser(trimmed);
    setInput('');
    sikuStream.sendMessage(trimmed);
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (sikuStream.isStreaming) return;
      send(input);
    }
  }

  return (
    <section
      data-component-id="CMP-R012.C001-CHAT-Panel"
      aria-label="Conversación con SIKU AI"
      // Figma 18869:31823 — el chat es una tarjeta BLANCA independiente, hermana de la
      // tarjeta de la sesión, sobre el lienzo gris de la app (antes iba en gris y se
      // fundía con el fondo).
      className={cn(
        'flex h-full min-h-0 flex-col overflow-hidden',
        variant === 'standalone' &&
          'rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]',
      )}
    >
      {/* Header del panel chat */}
      <header className="flex items-center justify-between gap-2 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
            aria-hidden
          >
            <BrandLogo className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
              SIKU
            </span>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              Asistente IA · respuesta &lt; 2s
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-success)]/10 px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-success)]">
            <span
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--color-success)]"
              aria-hidden
            />
            ONLINE
          </span>
          {/* Cerrar: el chat no desaparece, se REPLIEGA a la barra de SIKU del pie de la
              sesión, que es desde donde se vuelve a abrir. Nunca se pierde el hilo. */}
          {variant !== 'embedded' && (
            <button
              type="button"
              onClick={closeChat}
              title="Cerrar el chat"
              aria-label="Cerrar el chat"
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      </header>

      {/* Selected Session Context Badge */}
      {contextSessionId && (
        <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-2">
          <div className="flex flex-col">
            <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-faint)]">
              Estamos editando:
            </span>
            {contextElement ? (
              contextElement
            ) : (
              <span className="truncate text-sm font-medium text-[color:var(--color-text-strong)]">
                {contextSessionTitle || 'Sesión seleccionada'}
              </span>
            )}
          </div>
          {onClearContext && (
            <button
              type="button"
              onClick={onClearContext}
              className="flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
              title="Quitar selección"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {isLocalMode && localStream.isModelLoading && (
        <div className="bg-blue-500/10 p-2 border-b border-blue-500/20 flex-shrink-0">
          <div className="text-xs text-blue-500 text-center animate-pulse">
            {localStream.modelLoadingProgress || 'Cargando modelo local en WebGPU...'}
          </div>
        </div>
      )}

      {isLocalMode && !localStream.isModelLoading && (
        <div className="flex justify-center my-2 flex-shrink-0">
          <div className="bg-[color:var(--color-surface-muted)] border border-[color:var(--color-border-soft)] text-[color:var(--color-text-faint)] text-[10px] px-3 py-1.5 rounded-lg text-center max-w-[90%] shadow-sm leading-tight">
            Siku está operando en Modo Sin Conexión (WebGPU). Las respuestas pueden presentar una
            menor precisión.
          </div>
        </div>
      )}

      {/* 2) Historial de mensajes (scrollable) */}
      <div
        ref={scrollRef}
        className="relative flex-1 overflow-y-auto px-4 py-4"
        role="log"
        aria-live="polite"
      >
        <div className="flex flex-col gap-4">
          {chat
            .filter((m) => !(liveStreamingMsg && m.status === 'thinking'))
            .map((m) => (
              <MessageBubble
                key={m.id}
                msg={m}
                rating={msgRatings[m.id]}
                onRate={
                  m.author === 'siku' && msgTurnIds[m.id]
                    ? (value) => {
                        setMsgRatings((prev) => ({ ...prev, [m.id]: value }));
                        sendSikuFeedback({
                          turn_id: msgTurnIds[m.id] as string,
                          surface: 'sesiones',
                          kind: 'rating',
                          rating: value,
                        });
                      }
                    : undefined
                }
              />
            ))}
          {liveStreamingMsg && <MessageBubble msg={liveStreamingMsg} />}
          {chat.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <BrandLogo className="h-8 w-8 opacity-80 grayscale" aria-hidden />
              <p className="text-sm text-[color:var(--color-text-muted)]">
                Cuéntale a SIKU cómo quieres tu sesión y la generaremos respetando tus zonas y
                material.
              </p>
              <div className="flex flex-wrap justify-center gap-2 px-2">
                {SIKU_QUICK_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => send(p)}
                    disabled={sikuStream.isStreaming}
                    className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 text-xs text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-text-strong)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[color:var(--color-border)] disabled:hover:bg-[color:var(--color-surface)] disabled:hover:text-[color:var(--color-text)]"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <form
        className="flex flex-col gap-2 border-t border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        {/* Al enfocar, el marco se pone NEGRO (onyx) y no lima, y sin halo alrededor: el
            recuadro verde de dos píxeles se comía la caja entera. El lima es señal, no
            decoración de foco — la marca manda en el CTA, no en cada borde que se toca. */}
        <div className="group/composer flex items-end gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 transition-[border-color] focus-within:border-[color:var(--color-text-strong)]">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            rows={1}
            placeholder="Escribe a SIKU… (Enter para enviar · Shift+Enter salto)"
            aria-label="Mensaje para SIKU"
            className="flex-1 resize-none bg-transparent px-1 py-1.5 text-sm leading-relaxed text-[color:var(--color-text)] outline-none placeholder:text-[color:var(--color-text-muted)]"
            style={{ maxHeight: 120 }}
          />
          <button
            type="submit"
            disabled={!input.trim() || sikuStream.isStreaming}
            aria-label="Enviar mensaje"
            // Botón NEGRO sobre superficie clara. Enviar un mensaje al chat no es la
            // acción principal de la pantalla —programar lo es—, así que no se lleva el
            // lima: se queda con la tinta de la marca, que además contrasta más.
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] outline-none transition-[transform,background-color] hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[color:var(--color-text-strong)] focus-visible:ring-offset-1 active:scale-[0.94] disabled:cursor-not-allowed disabled:bg-[color:var(--color-text-faint)] disabled:opacity-50"
          >
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <p className="text-center text-2xs text-[color:var(--color-text-faint)]">
          SIKU puede equivocarse. Revisa los datos críticos antes de planificar.
        </p>
      </form>

      {pendingConfirm?.variant === 'diff' && (
        <SikuConfirmModal
          variant="diff"
          open
          title="SIKU propone estos cambios"
          diff={pendingConfirm.diff}
          onConfirm={() => {
            pendingConfirm.resolve(true);
            setPendingConfirm(null);
          }}
          onCancel={() => {
            pendingConfirm.resolve(false);
            setPendingConfirm(null);
          }}
        />
      )}
      {pendingConfirm?.variant === 'info' && (
        <SikuConfirmModal
          variant="info"
          open
          title={pendingConfirm.title}
          body={pendingConfirm.body}
          onConfirm={() => {
            pendingConfirm.resolve(true);
            setPendingConfirm(null);
          }}
          onCancel={() => {
            pendingConfirm.resolve(false);
            setPendingConfirm(null);
          }}
        />
      )}
    </section>
  );
}

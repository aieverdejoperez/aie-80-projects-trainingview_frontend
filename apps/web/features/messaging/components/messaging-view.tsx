'use client';

// figma-frame: /messages
// messaging-view.tsx — visual PURO de la bandeja de mensajería (Figma 11591:2760).
// Recibe MessagingViewProps; NO importa api/ runtime (B8, solo tipos del contrato).
//
// Medidas tomadas del frame, no a ojo: lista 360 · fila 68 (avatar 40 en 16,14,
// texto en x=68, meta en x=300) · cabecera de hilo 72 · composer 88 con input de 48.
//
// CORRECCIONES sobre el Figma (pedidas por Laurent):
//   · La conversación activa iba con fondo lima y un rectángulo blanco encima que se
//     comía la fila. Aquí es superficie gris + barra de acento onyx de 3px.
//   · El doble check de "leído" era verde chillón; va en gris, como el resto de meta.
//   · El plan compartido usaba un EMOJI (🏊) como icono. Los emojis son contenido del
//     usuario, nunca iconografía de interfaz: va con el Icon del sistema.
//   · SIKU tenía avatar lima. Va en onyx como los demás; lo que lo distingue es su
//     etiqueta, no un color de marca repartido por el chat.
// AÑADIDO que el Figma no cubría: grabación de voz en vivo y adjunto pendiente.

import { Icon } from '@/components/ui/icon';
import { MESSAGING_DICTIONARIES } from '@/lib/i18n/dictionaries/messaging';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Spinner, TabBar, Text, tabPanelProps } from '@/shared/ui';
import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import type {
  ChatMessage,
  MessagingViewProps,
  SendAttachment,
  Thread,
  ThreadFilter,
} from './messaging-view-props';

// El shell deja 114px de cromo (top-nav + sub-nav) y padding propio en <main>; se
// cancela con márgenes negativos para que la pantalla vaya a sangre, igual que
// components/settings/settings-shell.tsx.
const SHELL = '-mx-4 -my-5 flex h-[calc(100vh-114px)] overflow-hidden lg:-mx-6';

export function MessagingView(props: MessagingViewProps) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const selectedThread = props.threads.find((x) => x.id === props.selectedThreadId) ?? null;

  return (
    <div
      className={cn(SHELL, 'bg-[color:var(--color-surface)] relative')}
      data-page-id="PAGE-R010-messages"
      data-figma-frame="R010"
    >
      <ThreadListPane
        {...props}
        className={cn(
          'w-full md:w-[360px] md:flex shrink-0 flex-col border-r border-[color:var(--color-card-border)]',
          props.selectedThreadId ? 'hidden' : 'flex',
        )}
      />

      <section
        className={cn(
          'min-w-0 flex-1 flex-col bg-[color:var(--color-surface)]',
          props.selectedThreadId ? 'flex' : 'hidden md:flex',
        )}
      >
        {selectedThread ? (
          <>
            <ChatHeader
              thread={selectedThread}
              onToggleMuted={props.onToggleMuted}
              mutingThread={props.mutingThread}
              onBack={props.onClearSelection}
            />
            <MessageList
              messages={props.messages}
              loading={props.messagesLoading}
              error={props.messagesError}
              hasOlder={props.hasOlderMessages}
              loadingOlder={props.loadingOlderMessages}
              onLoadOlder={props.onLoadOlderMessages}
              onRetry={props.onRetryMessage}
              onDiscard={props.onDiscardMessage}
            />
            {props.peerTypingLabel && <TypingIndicator label={props.peerTypingLabel} />}
            <Composer {...props} />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-xl)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-label)]">
              <Icon name="message" size={24} />
            </span>
            <Text as="p" size="base" weight="semibold" tone="strong">
              {t.no_selection}
            </Text>
            <Text as="p" size="sm" className="text-[color:var(--color-label)]">
              {t.no_selection_hint}
            </Text>
          </div>
        )}
      </section>
    </div>
  );
}

// ─── Panel izquierdo: lista de conversaciones (360) ───────────────────────

function ThreadListPane({
  threads,
  unreadThreadCount,
  selectedThreadId,
  threadsLoading,
  threadsError,
  search,
  filter,
  onSelectThread,
  onSearchChange,
  onFilterChange,
  className,
}: MessagingViewProps & { className?: string }) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const FILTERS: Array<{ key: ThreadFilter; label: string; count?: number }> = [
    { key: 'all', label: t.filter_all },
    // El contador sólo aparece si hay algo que contar: «Sin leer 0» es una cifra que
    // ocupa sitio para decir que no hay nada.
    {
      key: 'unread',
      label: t.filter_unread,
      count: unreadThreadCount || undefined,
    },
    { key: 'groups', label: t.filter_groups },
  ];

  return (
    <aside
      className={
        className ||
        'flex w-[360px] shrink-0 flex-col border-r border-[color:var(--color-card-border)]'
      }
    >
      {/* Buscador — 72 de alto, input de 40 (Figma) */}
      <div className="flex h-[72px] shrink-0 items-center px-4">
        <div className="flex h-10 w-full items-center gap-2.5 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-4">
          <Icon name="search" size={16} className="text-[color:var(--color-label)]" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.search_placeholder}
            aria-label={t.search_placeholder}
            className="min-w-0 flex-1 bg-transparent text-sm text-[color:var(--color-text-strong)] placeholder:text-[color:var(--color-label)] focus:outline-none"
          />
        </div>
      </div>

      {/* TODAS / SIN LEER / GRUPOS. Tres píldoras con la activa en TINTA INVERTIDA —fondo
          onyx, texto en color de superficie— dentro de un panel donde ese mismo negro es la
          barra de acento que marca la conversación abierta: dos negros a 40 px de distancia
          señalando cosas distintas, y el de la pestaña, que es el menos importante, era el
          más grande. El contador cambiaba además de COLOR según el estado —lima sobre la
          inactiva, blanco sobre la activa—, así que el número de sin leer se pintaba de
          marca justo mientras no lo miras y se apagaba al entrar. Con la cápsula, el negro
          vuelve a ser sólo del hilo abierto y el contador es siempre el mismo.
          `aria-pressed` tampoco valía: esto no es un conmutador, cambia la lista entera. */}
      <div className="flex h-[43px] shrink-0 items-center px-4">
        <TabBar
          id="messaging"
          // Rótulo del grupo, literal: el diccionario de mensajería sólo tiene las tres
          // etiquetas y no una que nombre la barra entera, y ese fichero vive fuera de
          // esta feature.
          ariaLabel="Conversaciones"
          eventId="messaging.tab.select"
          value={filter}
          onChange={onFilterChange}
          tabs={FILTERS}
        />
      </div>

      <div {...tabPanelProps('messaging', filter)} className="min-h-0 flex-1 overflow-y-auto">
        {threadsLoading ? (
          <ul className="flex flex-col">
            {[0, 1, 2, 3, 4].map((i) => (
              <li
                key={i}
                className="h-[68px] animate-pulse border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
              />
            ))}
          </ul>
        ) : threadsError ? (
          <p className="px-4 py-10 text-center text-sm text-[color:var(--color-label)]">
            {t.error_threads}
          </p>
        ) : threads.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[color:var(--color-label)]">
            {search.trim() ? t.empty_search : t.empty_threads}
          </p>
        ) : (
          <ul className="flex flex-col">
            {threads.map((thread) => (
              <li key={thread.id}>
                <ThreadRow
                  thread={thread}
                  active={thread.id === selectedThreadId}
                  onSelect={() => onSelectThread(thread)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

/** Icono que precede a la vista previa según el tipo del último mensaje. */
const PREVIEW_ICON: Record<NonNullable<Thread['lastMessage']>['kind'], string | null> = {
  text: null,
  image: 'image',
  voice: 'mic',
  file: 'report',
  plan: 'calendar-check',
};

function ThreadRow({
  thread,
  active,
  onSelect,
}: {
  thread: Thread;
  active: boolean;
  onSelect: () => void;
}) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const { participant, lastMessage } = thread;
  // Hilo recién abierto desde otra pantalla: existe pero nadie ha escrito aún. La fila
  // lo dice con palabras en vez de dejar la línea de vista previa en blanco, que se
  // leería como "se ha perdido el último mensaje".
  const previewIcon = lastMessage ? PREVIEW_ICON[lastMessage.kind] : null;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'relative flex w-full items-start gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3.5 text-left transition',
        // Figma pintaba la activa en lima con un recuadro blanco encima. Superficie
        // gris + acento onyx: se lee igual de claro y no gasta el color de marca.
        active
          ? 'bg-[color:var(--color-surface-muted)]'
          : 'hover:bg-[color:var(--color-border-soft)]',
      )}
    >
      {active && (
        <span
          className="absolute inset-y-0 left-0 w-[3px] bg-[color:var(--color-text-strong)]"
          aria-hidden="true"
        />
      )}

      <ThreadAvatar thread={thread} size={40} />

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-1.5">
          <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
            {participant.name}
          </Text>
          {thread.kind === 'assistant' && participant.roleLabel && (
            <span className="shrink-0 rounded-[var(--radius-sm)] bg-[color:var(--color-surface-muted)] px-1.5 py-px text-3xs font-semibold uppercase tracking-[0.5px] text-[color:var(--color-text-muted)]">
              {participant.roleLabel}
            </span>
          )}
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          {lastMessage?.fromMe && (
            // Doble check en GRIS. En el Figma era verde chillón y competía con todo.
            <Icon
              name={lastMessage?.readByPeer ? 'check-double' : 'check'}
              size={13}
              className="shrink-0 text-[color:var(--color-label)]"
            />
          )}
          {previewIcon && (
            <Icon
              name={previewIcon}
              size={13}
              className="shrink-0 text-[color:var(--color-label)]"
            />
          )}
          <Text as="span" size="xs" className="truncate text-[color:var(--color-label)]">
            {lastMessage ? lastMessage.text : t.thread_empty_preview}
          </Text>
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1.5">
        {thread.muted && (
          <Icon
            name="bell-off"
            size={14}
            className="text-[color:var(--color-text-faint)]"
            aria-label={t.muted_aria}
          />
        )}
        <Text as="span" size="xs" className="text-3xs text-[color:var(--color-label)]">
          <RelativeDay iso={thread.updatedAtUtc} />
        </Text>
        {thread.unreadCount > 0 && (
          <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[color:var(--color-primary)] px-1 text-3xs font-bold text-[var(--color-on-primary)]">
            {thread.unreadCount}
          </span>
        )}
      </span>
    </button>
  );
}

function ThreadAvatar({ thread, size }: { thread: Thread; size: number }) {
  const { participant } = thread;
  return (
    <span className="relative shrink-0" style={{ width: size, height: size }}>
      <span
        className="flex h-full w-full items-center justify-center rounded-full bg-[color:var(--color-text-strong)] font-semibold text-[color:var(--color-surface)]"
        style={{ fontSize: Math.round(size * 0.32) }}
      >
        {thread.kind === 'assistant' ? (
          <Icon name="sparkles" size={Math.round(size * 0.5)} />
        ) : thread.kind === 'group' ? (
          <Icon name="users" size={Math.round(size * 0.5)} />
        ) : (
          participant.initials
        )}
      </span>
      {participant.online && (
        <span
          className="absolute bottom-0 right-0 h-[11px] w-[11px] rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-success)]"
          aria-hidden="true"
        />
      )}
    </span>
  );
}

// ─── Cabecera del hilo (72) ───────────────────────────────────────────────

function ChatHeader({
  thread,
  onToggleMuted,
  mutingThread,
  onBack,
}: {
  thread: Thread;
  onToggleMuted: (thread: Thread) => void;
  mutingThread: boolean;
  onBack?: () => void;
}) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const { participant } = thread;
  return (
    <header className="flex h-[72px] shrink-0 items-center gap-3 border-b border-[color:var(--color-card-border)] px-4 md:px-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={t.back_to_list || 'Back'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[color:var(--color-label)] transition-colors hover:bg-[color:var(--color-surface-muted)] md:hidden -ml-2 mr-1"
        >
          <Icon name="arrow-left" size={20} />
        </button>
      )}
      <ThreadAvatar thread={thread} size={40} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <Text as="h1" size="base" weight="semibold" tone="strong" truncate>
            {participant.name}
          </Text>
          {participant.verifiedLabel && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-3xs font-semibold text-[color:var(--color-text-muted)]">
              <Icon name="check" size={11} />
              {participant.verifiedLabel}
            </span>
          )}
        </div>
        {participant.presenceLabel && (
          <div className="flex items-center gap-1.5">
            {participant.online && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-[color:var(--color-success)]"
                aria-hidden="true"
              />
            )}
            <Text as="span" size="xs" className="truncate text-[color:var(--color-label)]">
              {participant.presenceLabel}
            </Text>
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {/*
          Silenciar. Es la ÚNICA acción viva de esta cabecera y está aquí porque
          `thread.muted` se pintaba —campana tachada en la fila— sin que nadie pudiera
          escribirlo: un club silenciado lo estaba para siempre. Ver
          `api/contracts/thread-settings.contract.ts`.
        */}
        <button
          type="button"
          onClick={() => onToggleMuted(thread)}
          disabled={mutingThread}
          aria-pressed={thread.muted}
          aria-label={thread.muted ? t.action_unmute : t.action_mute}
          title={thread.muted ? t.action_unmute : t.action_mute}
          data-event-id="messaging.thread.mute"
          className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-lg)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] disabled:opacity-50"
        >
          <Icon name={thread.muted ? 'bell-off' : 'bell'} size={18} />
        </button>
        {[
          { icon: 'video', label: t.action_call },
          { icon: 'search', label: t.action_search },
          { icon: 'more', label: t.action_more },
        ].map((a) => (
          <button
            key={a.icon}
            type="button"
            aria-label={a.label}
            title={a.label}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-lg)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name={a.icon} size={18} />
          </button>
        ))}
      </div>
    </header>
  );
}

// ─── Lista de mensajes ────────────────────────────────────────────────────

function MessageList({
  messages,
  loading,
  error,
  hasOlder,
  loadingOlder,
  onLoadOlder,
  onRetry,
  onDiscard,
}: {
  messages: ChatMessage[];
  loading: boolean;
  error: boolean;
  hasOlder: boolean;
  loadingOlder: boolean;
  onLoadOlder: () => void;
  onRetry: (clientMessageId: string) => void;
  onDiscard: (clientMessageId: string) => void;
}) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const scroller = useRef<HTMLDivElement>(null);
  /**
   * Distancia al FONDO guardada justo antes de pedir histórico antiguo. Al insertarse
   * mensajes por arriba el navegador conserva `scrollTop`, así que la conversación se
   * desplazaría sola bajo el dedo del usuario; restaurando esta distancia, lo que se
   * está leyendo se queda exactamente donde estaba.
   */
  const restoreFromBottom = useRef<number | null>(null);

  // Un chat siempre arranca abajo, y al enviar hay que ver lo enviado. Los efectos
  // corren antes de los returns tempranos para no romper el orden de hooks.
  const lastId = messages.length > 0 ? messages[messages.length - 1]?.id : null;
  useEffect(() => {
    const el = scroller.current;
    // Si venimos de cargar histórico, manda el anclaje: no saltar al final.
    if (el && restoreFromBottom.current === null) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  // useLayoutEffect: hay que corregir el scroll ANTES de que el navegador pinte, o
  // se ve el salto.
  useLayoutEffect(() => {
    const el = scroller.current;
    const anchor = restoreFromBottom.current;
    if (!el || anchor === null || loadingOlder) return;
    el.scrollTop = el.scrollHeight - anchor;
    restoreFromBottom.current = null;
  }, [loadingOlder]);

  const handleLoadOlder = () => {
    const el = scroller.current;
    if (el) restoreFromBottom.current = el.scrollHeight - el.scrollTop;
    onLoadOlder();
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center text-[color:var(--color-text-faint)]">
        <Spinner size="md" aria-label={t.loading_aria} />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <Text as="p" size="sm" className="text-[color:var(--color-label)]">
          {t.error_messages}
        </Text>
      </div>
    );
  }
  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center">
        <Text as="p" size="sm" className="text-[color:var(--color-label)]">
          {t.empty_messages}
        </Text>
      </div>
    );
  }

  // Los mensajes llegan por hilo, no necesariamente ordenados: el histórico se
  // ordena aquí para que las separaciones por día y el agrupado por autor sean fiables.
  const ordered = [...messages].sort((a, b) => a.sentAtUtc.localeCompare(b.sentAtUtc));

  return (
    <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-8 py-6">
      {hasOlder && (
        <div className="flex justify-center pb-1">
          <button
            type="button"
            onClick={handleLoadOlder}
            disabled={loadingOlder}
            className="rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-60"
          >
            {loadingOlder ? t.load_older_loading : t.load_older}
          </button>
        </div>
      )}

      {ordered.map((m, i) => {
        const prev = i > 0 ? ordered[i - 1] : null;
        const newDay = !prev || !sameLocalDay(prev.sentAtUtc, m.sentAtUtc);
        // Se repite el avatar solo cuando cambia quien habla: seguidas de la misma
        // persona no necesitan repetirlo.
        const showAvatar = !prev || prev.authorKind !== m.authorKind || newDay;
        return (
          <div key={m.id} className="flex flex-col gap-3">
            {newDay && <DaySeparator iso={m.sentAtUtc} />}
            <MessageRow
              message={m}
              showAvatar={showAvatar}
              onRetry={onRetry}
              onDiscard={onDiscard}
            />
          </div>
        );
      })}
    </div>
  );
}

function DaySeparator({ iso }: { iso: string }) {
  return (
    <div className="flex justify-start">
      <span className="rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-3 py-1 text-3xs font-semibold uppercase tracking-[0.8px] text-[color:var(--color-text-muted)]">
        <RelativeDay iso={iso} />
      </span>
    </div>
  );
}

function MessageRow({
  message,
  showAvatar,
  onRetry,
  onDiscard,
}: {
  message: ChatMessage;
  showAvatar: boolean;
  onRetry: (clientMessageId: string) => void;
  onDiscard: (clientMessageId: string) => void;
}) {
  const t = useDict(MESSAGING_DICTIONARIES);

  if (message.kind === 'system') {
    return (
      <div className="flex justify-start">
        <span className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-3.5 py-1.5 text-xs text-[color:var(--color-text-muted)]">
          <Icon name="check-circle" size={14} />
          {message.text}
        </span>
      </div>
    );
  }

  const mine = message.authorKind === 'me';

  // items-start: el avatar se alinea con el ARRANQUE de la burbuja. Con items-end
  // caía a la altura de la hora y quedaba suelto bajo el mensaje.
  return (
    <div className={cn('flex items-start gap-2', mine ? 'justify-end' : 'justify-start')}>
      {!mine &&
        (showAvatar ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-3xs font-bold text-[color:var(--color-surface)]">
            {message.authorKind === 'assistant' ? (
              <Icon name="sparkles" size={15} />
            ) : (
              message.authorInitials
            )}
          </span>
        ) : (
          <span className="h-8 w-8 shrink-0" aria-hidden="true" />
        ))}

      <div className={cn('flex max-w-[560px] flex-col gap-1', mine ? 'items-end' : 'items-start')}>
        {message.authorKind === 'assistant' && showAvatar && (
          <span className="flex items-center gap-2">
            <Text as="span" size="xs" weight="semibold" tone="strong">
              {message.authorName}
            </Text>
            <span className="rounded-[var(--radius-sm)] bg-[color:var(--color-surface-muted)] px-1.5 py-px text-3xs font-semibold uppercase tracking-[0.5px] text-[color:var(--color-text-muted)]">
              Asistente IA
            </span>
          </span>
        )}

        {/* Un mensaje en vuelo se atenúa: comunica "aún no está" sin ocupar sitio. */}
        <div className={cn(message.deliveryState === 'sending' && 'opacity-60')}>
          <MessageBubble message={message} mine={mine} />
        </div>

        <span className="flex items-center gap-1.5 px-1">
          <Text as="span" size="xs" className="text-3xs text-[color:var(--color-label)]">
            <ClockTime iso={message.sentAtUtc} />
          </Text>
          {mine && message.deliveryState === 'sending' && (
            <Text as="span" size="xs" className="text-3xs text-[color:var(--color-label)]">
              · {t.delivery_sending}
            </Text>
          )}
          {mine && message.deliveryState === 'read' && (
            <Text as="span" size="xs" className="text-3xs text-[color:var(--color-label)]">
              · {t.read_receipt}
            </Text>
          )}
        </span>

        {/* Fallo de envío: el mensaje sigue ahí y la salida es del usuario, no un
            reintento automático a su espalda. */}
        {mine && message.deliveryState === 'failed' && message.clientMessageId && (
          <span className="flex items-center gap-2 px-1">
            <Text as="span" size="xs" className="text-3xs text-[color:var(--color-danger)]">
              {t.delivery_failed}
            </Text>
            <button
              type="button"
              onClick={() => onRetry(message.clientMessageId as string)}
              className="text-3xs font-semibold text-[color:var(--color-text-strong)] underline underline-offset-2"
            >
              {t.delivery_retry}
            </button>
            <button
              type="button"
              onClick={() => onDiscard(message.clientMessageId as string)}
              className="text-3xs font-semibold text-[color:var(--color-label)] underline underline-offset-2"
            >
              {t.delivery_discard}
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

function MessageBubble({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const surface = mine
    ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
    : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]';

  if (message.kind === 'plan' && message.plan) {
    const p = message.plan;
    return (
      <div className="w-[340px] overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]">
        <div className="px-4 pt-3.5">
          <span className="inline-flex rounded-[var(--radius-sm)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-3xs font-semibold uppercase tracking-[0.8px] text-[color:var(--color-text-muted)]">
            {p.eyebrow}
          </span>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          {/* Icono del sistema. El Figma tenía un emoji aquí. */}
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
            <Icon name={p.icon} size={20} />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
              {p.title}
            </Text>
            <Text as="span" size="xs" className="truncate text-[color:var(--color-label)]">
              {p.subtitle}
            </Text>
          </span>
        </div>
        <div className="border-t border-[color:var(--color-card-border)] px-4 py-3">
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-text-strong)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--color-surface)]">
            {p.ctaLabel}
            <Icon name="arrow-right" size={13} />
          </span>
        </div>
      </div>
    );
  }

  if (message.kind === 'image') {
    return (
      <div className="w-[260px] overflow-hidden rounded-[var(--radius-xl)] bg-[color:var(--color-surface-muted)]">
        <div
          className="flex items-center justify-center bg-[color:var(--color-border)] text-[color:var(--color-text-faint)]"
          style={{ aspectRatio: String(message.image?.aspect ?? 2) }}
        >
          <Icon name="image" size={26} />
        </div>
        {message.text && (
          <div className="flex items-center gap-2 px-3 py-2.5">
            <Icon name="image" size={15} className="shrink-0 text-[color:var(--color-label)]" />
            <Text as="span" size="xs" className="truncate text-[color:var(--color-text-muted)]">
              {message.text}
            </Text>
          </div>
        )}
      </div>
    );
  }

  if (message.kind === 'voice' && message.voice) {
    return (
      <div
        className={cn('flex items-center gap-3 rounded-[var(--radius-xl)] px-3 py-2.5', surface)}
      >
        <span
          className={cn(
            'flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full',
            mine
              ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]'
              : 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]',
          )}
          aria-label={t.play_voice_aria}
        >
          <Icon name="play" size={15} />
        </span>
        <Waveform
          values={message.voice.waveform}
          className="h-[30px] w-[130px]"
          tone={mine ? 'onDark' : 'onLight'}
        />
        <Text
          as="span"
          size="xs"
          className={cn(
            'shrink-0 tabular-nums',
            mine ? 'text-[color:var(--color-surface)]' : 'text-[color:var(--color-label)]',
          )}
        >
          {message.voice.durationLabel}
        </Text>
      </div>
    );
  }

  if (message.kind === 'file' && message.file) {
    return (
      <div
        className={cn('flex items-center gap-3 rounded-[var(--radius-xl)] px-3.5 py-3', surface)}
      >
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)]',
            mine
              ? 'bg-[color:var(--color-surface)]/15 text-[color:var(--color-surface)]'
              : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]',
          )}
        >
          <Icon name="report" size={17} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <Text as="span" size="sm" weight="semibold" truncate className="text-inherit">
            {message.file.name}
          </Text>
          <span className={cn('text-xs', mine ? 'opacity-70' : 'text-[color:var(--color-label)]')}>
            {message.file.metaLabel}
          </span>
        </span>
      </div>
    );
  }

  return (
    <div className={cn('rounded-[var(--radius-xl)] px-3.5 py-2.5', surface)}>
      <p className="whitespace-pre-wrap text-sm leading-5">{message.text}</p>
    </div>
  );
}

/** Onda de una nota de voz. Gris/onyx — el lima no pinta datos. */
function Waveform({
  values,
  className,
  tone = 'onLight',
}: {
  values: number[];
  className?: string;
  tone?: 'onLight' | 'onDark' | 'live';
}) {
  const color =
    tone === 'onDark'
      ? 'bg-[color:var(--color-surface)]'
      : tone === 'live'
        ? 'bg-[color:var(--color-danger)]'
        : 'bg-[color:var(--color-text-muted)]';
  // Reproducción: el número de muestras se conoce, así que las barras reparten el
  // ancho (con 3px fijos la onda se salía y pisaba la duración).
  // Grabación: las muestras van llegando; ancho fijo y pegadas a la derecha, para
  // que crezca de izquierda a derecha y no se deforme cuando solo hay dos.
  const live = tone === 'live';
  return (
    <div
      className={cn(
        'flex items-center gap-[2px] overflow-hidden',
        live && 'justify-end',
        className,
      )}
      aria-hidden="true"
    >
      {values.map((v, i) => (
        <span
          key={i}
          className={cn(
            'rounded-full',
            color,
            // max-w tope: con pocas muestras (una nota de 3 s) las barras flexibles
            // se convertían en bloques anchos en vez de leerse como onda.
            live ? 'w-[3px] shrink-0' : 'min-w-[2px] max-w-[3px] flex-1',
          )}
          style={{ height: `${Math.max(12, v)}%` }}
        />
      ))}
    </div>
  );
}

function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5 px-8 pb-2">
      <span className="flex items-center gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--color-text-faint)]"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </span>
      <Text as="span" size="xs" className="text-[color:var(--color-label)]">
        {label}
      </Text>
    </div>
  );
}

// ─── Composer ─────────────────────────────────────────────────────────────

function Composer({
  draft,
  sending,
  pendingAttachment,
  recording,
  onDraftChange,
  onSend,
  onAttach,
  onRemoveAttachment,
  onStartRecording,
  onCancelRecording,
  onSendRecording,
}: MessagingViewProps) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const canSend = !sending && (draft.trim().length > 0 || Boolean(pendingAttachment));

  // Grabando: la barra entera se sustituye. No tiene sentido dejar el input y los
  // adjuntos activos mientras corre el micrófono.
  if (recording.active) {
    return (
      <div className="shrink-0 border-t border-[color:var(--color-card-border)] px-6 py-4">
        <div className="flex h-12 items-center gap-3 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] pl-4 pr-1.5">
          <span
            className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[color:var(--color-danger)]"
            aria-hidden="true"
          />
          <Text as="span" size="sm" weight="semibold" tone="strong" className="shrink-0">
            {t.recording_label}
          </Text>
          <Text
            as="span"
            size="sm"
            className="shrink-0 tabular-nums text-[color:var(--color-label)]"
          >
            {formatDuration(recording.elapsedSec)}
          </Text>
          <Waveform values={recording.waveform} tone="live" className="h-6 min-w-0 flex-1" />
          <button
            type="button"
            onClick={onCancelRecording}
            aria-label={t.recording_cancel}
            title={t.recording_cancel}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-border-soft)]"
          >
            <Icon name="trash" size={17} />
          </button>
          <button
            type="button"
            onClick={onSendRecording}
            aria-label={t.recording_send}
            title={t.recording_send}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] transition hover:opacity-90"
          >
            <Icon name="arrow-right" size={17} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="shrink-0 border-t border-[color:var(--color-card-border)] px-6 py-4">
      {pendingAttachment && (
        <AttachmentChip attachment={pendingAttachment} onRemove={onRemoveAttachment} />
      )}
      <div className="flex items-center gap-2.5">
        <div className="flex h-12 min-w-0 flex-1 items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] pl-2 pr-2">
          <ComposerIconButton icon="plus" label={t.attach_file} onClick={() => onAttach('file')} />
          <ComposerIconButton
            icon="image"
            label={t.attach_image}
            onClick={() => onAttach('image')}
          />
          <ComposerIconButton icon="mic" label={t.record_voice} onClick={onStartRecording} />
          <input
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && canSend) {
                e.preventDefault();
                onSend();
              }
            }}
            placeholder={t.composer_placeholder}
            aria-label={t.message_aria}
            className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[color:var(--color-text-strong)] placeholder:text-[color:var(--color-label)] focus:outline-none"
          />
          <ComposerIconButton icon="sparkles" label={t.ask_siku} />
        </div>
        <button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          aria-label={t.send_aria}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] transition hover:opacity-90 disabled:opacity-30"
        >
          <Icon name="send" size={18} />
        </button>
      </div>
    </div>
  );
}

function ComposerIconButton({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-border-soft)] hover:text-[color:var(--color-text-strong)]"
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: SendAttachment;
  onRemove: () => void;
}) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const icon =
    attachment.kind === 'image' ? 'image' : attachment.kind === 'voice' ? 'mic' : 'report';
  return (
    <div className="mb-2.5 inline-flex max-w-full items-center gap-2.5 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] py-2 pl-3 pr-2">
      <Icon name={icon} size={16} className="shrink-0 text-[color:var(--color-text-muted)]" />
      <span className="flex min-w-0 flex-col">
        <Text as="span" size="xs" weight="semibold" tone="strong" truncate>
          {attachment.name}
        </Text>
        {attachment.metaLabel && (
          <Text as="span" size="xs" className="text-3xs text-[color:var(--color-label)]">
            {attachment.metaLabel}
          </Text>
        )}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t.attachment_remove}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-border)]"
      >
        <Icon name="x" size={13} />
      </button>
    </div>
  );
}

// ─── Formato de fechas ────────────────────────────────────────────────────
// Se formatea en cliente con la locale del navegador: el contrato manda ISO, no
// etiquetas ya cocinadas. El componente es 'use client' y los datos llegan tras
// montar, así que no hay desajuste de hidratación.

function sameLocalDay(a: string, b: string): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

function ClockTime({ iso }: { iso: string }): ReactNode {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "Hoy" · "Ayer" · día de la semana si es de esta semana · fecha corta si no. */
function RelativeDay({ iso }: { iso: string }): ReactNode {
  const t = useDict(MESSAGING_DICTIONARIES);
  const date = new Date(iso);
  const now = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(date)) / 86_400_000);
  if (days <= 0) return t.day_today;
  if (days === 1) return t.day_yesterday;
  if (days < 7) return date.toLocaleDateString(undefined, { weekday: 'short' });
  return date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: '2-digit',
  });
}

function formatDuration(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

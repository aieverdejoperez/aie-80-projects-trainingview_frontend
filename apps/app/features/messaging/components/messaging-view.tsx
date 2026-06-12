'use client';

// figma-frame: /messages
// messaging-view.tsx — visual PURO de la bandeja de mensajería (coach ↔ atleta).
// Recibe MessagingViewProps; NO importa api/ runtime (B8, solo tipos del contrato).
// v0 estructura-antes-de-mockup: Laurent refina contra el contrato. Layout: lista
// de hilos (izq) + mensajes del hilo + composer (der).

import { MESSAGING_DICTIONARIES } from '@/lib/i18n/dictionaries/messaging';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { Card } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Input } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Spinner } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { MessagingViewProps } from './messaging-view-props';

export function MessagingView({
  threads,
  selectedThreadId,
  messages,
  threadsLoading,
  threadsError,
  messagesLoading,
  messagesError,
  draft,
  sending,
  onSelectThread,
  onDraftChange,
  onSend,
}: MessagingViewProps) {
  const selectedThread = threads.find((t) => t.id === selectedThreadId) ?? null;

  return (
    <div data-page-id="PAGE-R010-messages" data-figma-frame="R010" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <Text
            as="span"
            family="mono"
            size="xs"
            tone="faint"
            weight="semibold"
            className="uppercase tracking-widest"
          >
            Mensajería
          </Text>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[length:var(--text-2xs,0.625rem)] font-medium text-[color:var(--color-text-strong)]">
            R010
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong" className="tracking-tight">
          Mensajes
        </Text>
        <Text as="p" size="sm" tone="muted">
          Chat 1:1 con tus coaches y atletas. Selecciona un hilo para ver la conversación.
        </Text>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(240px,320px)_1fr]">
        {/* ── Panel izquierdo: lista de hilos ───────────────────────────── */}
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-[color:var(--color-border)] px-4 py-3">
            <Text
              as="span"
              size="xs"
              weight="semibold"
              tone="muted"
              className="uppercase tracking-wide"
            >
              Conversaciones
            </Text>
          </div>
          <ThreadList
            threads={threads}
            loading={threadsLoading}
            error={threadsError}
            selectedThreadId={selectedThreadId}
            onSelectThread={onSelectThread}
          />
        </Card>

        {/* ── Panel derecho: mensajes + composer ────────────────────────── */}
        <Card padding="none" className="flex min-h-[420px] flex-col overflow-hidden">
          {selectedThread ? (
            <div className="flex items-center gap-3 border-b border-[color:var(--color-border)] px-4 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                <Icon name="profile" size={18} />
              </span>
              <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                {selectedThread.participant.name}
              </Text>
            </div>
          ) : null}

          <div className="flex flex-1 flex-col">
            <MessagePanel
              hasSelection={Boolean(selectedThread)}
              messages={messages}
              loading={messagesLoading}
              error={messagesError}
            />
          </div>

          <Composer
            disabled={!selectedThread}
            draft={draft}
            sending={sending}
            onDraftChange={onDraftChange}
            onSend={onSend}
          />
        </Card>
      </div>
    </div>
  );
}

// ── Lista de hilos (panel izquierdo) ─────────────────────────────────────────

interface ThreadListProps {
  threads: MessagingViewProps['threads'];
  loading: boolean;
  error: boolean;
  selectedThreadId: string | null;
  onSelectThread: MessagingViewProps['onSelectThread'];
}

function ThreadList({
  threads,
  loading,
  error,
  selectedThreadId,
  onSelectThread,
}: ThreadListProps) {
  if (loading) {
    return (
      <ul className="flex flex-col">
        {[0, 1, 2, 3].map((i) => (
          <li
            key={i}
            className="h-[68px] animate-pulse border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </ul>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-10 text-center">
        <Text as="p" size="sm" tone="muted">
          No se pudieron cargar los hilos. Reintenta en unos segundos.
        </Text>
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="px-4 py-10 text-center">
        <Text as="p" size="sm" tone="muted">
          Aún no tienes conversaciones.
        </Text>
      </div>
    );
  }

  return (
    <ul className="flex flex-col">
      {threads.map((thread) => {
        const isActive = thread.id === selectedThreadId;
        return (
          <li key={thread.id}>
            <Button
              eventId="messaging.thread.open"
              eventProps={{ threadId: thread.id }}
              variant="ghost"
              onClick={() => onSelectThread(thread)}
              className={[
                'h-auto w-full items-start justify-start gap-3 rounded-none border-b px-4 py-3 text-left',
                'border-[color:var(--color-border-soft)]',
                isActive ? 'bg-[color:var(--color-primary-soft)]' : '',
              ].join(' ')}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                <Icon name="profile" size={18} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-center justify-between gap-2">
                  <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                    {thread.participant.name}
                  </Text>
                  {thread.unreadCount > 0 ? (
                    <Pill tone="primary" variant="solid">
                      {thread.unreadCount}
                    </Pill>
                  ) : null}
                </span>
                <Text as="span" size="xs" tone="muted" truncate className="max-w-full">
                  {thread.lastMessage.text}
                </Text>
              </span>
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

// ── Panel de mensajes (derecho) ──────────────────────────────────────────────

interface MessagePanelProps {
  hasSelection: boolean;
  messages: MessagingViewProps['messages'];
  loading: boolean;
  error: boolean;
}

function MessagePanel({ hasSelection, messages, loading, error }: MessagePanelProps) {
  const t = useDict(MESSAGING_DICTIONARIES);
  if (!hasSelection) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]">
          <Icon name="message" size={22} />
        </span>
        <Text as="p" size="sm" tone="muted">
          Selecciona un hilo para ver la conversación.
        </Text>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12 text-[color:var(--color-text-faint)]">
        <Spinner size="md" aria-label={t.loading_aria} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12 text-center">
        <Text as="p" size="sm" tone="muted">
          No se pudieron cargar los mensajes. Reintenta en unos segundos.
        </Text>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12 text-center">
        <Text as="p" size="sm" tone="muted">
          No hay mensajes en este hilo todavía. Escribe el primero.
        </Text>
      </div>
    );
  }

  return (
    <ul className="flex flex-1 flex-col gap-2 px-4 py-4">
      {messages.map((message) => (
        <li
          key={message.id}
          className="max-w-[80%] self-start rounded-lg bg-[color:var(--color-surface-muted)] px-3 py-2"
        >
          <Text as="p" size="sm" tone="base">
            {message.text}
          </Text>
        </li>
      ))}
    </ul>
  );
}

// ── Composer ─────────────────────────────────────────────────────────────────

interface ComposerProps {
  disabled: boolean;
  draft: string;
  sending: boolean;
  onDraftChange: MessagingViewProps['onDraftChange'];
  onSend: MessagingViewProps['onSend'];
}

function Composer({ disabled, draft, sending, onDraftChange, onSend }: ComposerProps) {
  const t = useDict(MESSAGING_DICTIONARIES);
  const canSend = !disabled && !sending && draft.trim().length > 0;
  return (
    <div className="flex items-center gap-2 border-t border-[color:var(--color-border)] px-4 py-3">
      <Input
        value={draft}
        disabled={disabled || sending}
        placeholder={disabled ? 'Selecciona un hilo para escribir' : 'Escribe un mensaje…'}
        aria-label={t.message_aria}
        onChange={(e) => onDraftChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && canSend) {
            e.preventDefault();
            onSend();
          }
        }}
      />
      <Button
        eventId="messaging.thread.send"
        loading={sending}
        disabled={!canSend}
        onClick={onSend}
      >
        Enviar
      </Button>
    </div>
  );
}

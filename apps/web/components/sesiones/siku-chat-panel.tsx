'use client';

// CMP-R012.C001-CHAT-Panel — panel de conversación con SIKU AI.
// Lista mensajes (user vs siku) + composer con attachments + send.
// Sugerencias rápidas (chips) cuando el chat está vacío.

import { useSikuStream } from '@/features/siku/api/queries';
import { SikuConfirmModal } from '@/features/siku/components/siku-confirm-modal';
import { executeFrontendTool } from '@/features/siku/tool-bridge';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { SIKU_QUICK_PROMPTS } from '@/lib/data/session-editor-mocks';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { ChatMessage } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import type { IRDiff, SikuContext } from '@tv/siku';
import { ArrowUp, Loader2, Paperclip, Sparkles, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

function MessageBubble({ msg }: { msg: ChatMessage }) {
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
          isUser ? 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)]' : 'text-white',
        )}
        style={
          isUser
            ? undefined
            : {
                background:
                  'linear-gradient(135deg, var(--color-accent), color-mix(in oklch, var(--color-accent) 60%, var(--color-primary-deep)))',
              }
        }
        aria-hidden
      >
        {isUser ? 'M' : <Sparkles className="h-3.5 w-3.5" />}
      </div>
      <div className="flex max-w-[78%] flex-col gap-1">
        <div
          className={cn(
            'px-3.5 py-2.5 text-sm leading-relaxed shadow-[var(--shadow-sm)] transition-shadow duration-150',
            // tail asimétrica: lado del avatar más afilado, lado contrario más redondeado.
            isUser
              ? 'rounded-[var(--radius-lg)] rounded-br-[6px] bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
              : 'rounded-[var(--radius-lg)] rounded-bl-[6px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)]',
            msg.status === 'thinking' && 'animate-pulse',
            'group-hover/msg:shadow-[var(--shadow-md)]',
          )}
        >
          {msg.status === 'thinking' ? (
            <span className="flex items-center gap-2 text-[color:var(--color-text-muted)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              {msg.text}
            </span>
          ) : (
            <span className="block whitespace-pre-wrap break-words">{msg.text}</span>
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
        </span>
      </div>
    </div>
  );
}

type PendingConfirm =
  | { variant: 'diff'; diff: IRDiff[]; resolve: (confirmed: boolean) => void }
  | { variant: 'info'; title: string; body: string; resolve: (confirmed: boolean) => void };

export function SikuChatPanel() {
  const chat = useSessionEditorStore((s) => s.draft.chat);
  const sendUser = useSessionEditorStore((s) => s.sendUserMessage);
  const receiveSiku = useSessionEditorStore((s) => s.receiveSikuMessage);
  const sportId = useSessionEditorStore((s) => s.draft.sportId);
  const blocks = useSessionEditorStore((s) => s.draft.blocks);
  const setSelectedNode = useSessionEditorStore((s) => s.setSelectedNode);
  const applyGeneratedBlocks = useSessionEditorStore((s) => s.applyGeneratedBlocks);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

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
    return {
      surface: 'session_generator',
      userId,
      sport: sportId,
      currentRoute: pathname ?? '',
      activeSessionBlocks: blocks,
    };
  }, [sportId, pathname, blocks]);

  const onFrontendTool = useCallback(
    (event: { id: string; name: string; input: unknown }) =>
      executeFrontendTool(event, {
        setSelectedNode,
        applyGeneratedBlocks,
        requestApplyConfirmation,
        navigate: (path) => router.push(path),
        openInfoModal,
      }),
    [setSelectedNode, applyGeneratedBlocks, requestApplyConfirmation, openInfoModal, router],
  );

  const sikuStream = useSikuStream({
    surface: 'session_generator',
    buildContext,
    onFrontendTool,
  });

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
              .filter((block) => block.type === 'text')
              .map((block) => block.text)
              .join('');
      if (text) receiveSiku(text);
    }
    syncedCountRef.current = sikuStream.messages.length;
  }, [sikuStream.messages, receiveSiku]);

  useEffect(() => {
    // sikuStream.error is already a complete, user-facing Spanish sentence
    // (friendlySikuErrorMessage in use-siku-stream.ts) — never a raw error string.
    if (sikuStream.error) receiveSiku(sikuStream.error);
  }, [sikuStream.error, receiveSiku]);

  // Auto-scroll al final cuando llega mensaje nuevo.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendUser(trimmed);
    setInput('');
    setAttachments([]);
    sikuStream.sendMessage(trimmed);
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <section
      data-component-id="CMP-R012.C001-CHAT-Panel"
      aria-label="Conversación con SIKU AI"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] shadow-[var(--shadow-sm)]"
    >
      {/* Header del panel chat */}
      <header className="flex items-center justify-between gap-2 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-full text-white shadow-[var(--shadow-sm)]"
            style={{
              background:
                'linear-gradient(135deg, var(--color-accent), color-mix(in oklch, var(--color-accent) 60%, var(--color-primary-deep)))',
            }}
            aria-hidden
          >
            <Sparkles className="h-3.5 w-3.5" />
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
        <span className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-success)]/10 px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-success)]">
          <span
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--color-success)]"
            aria-hidden
          />
          ONLINE
        </span>
      </header>

      {/* Lista de mensajes */}
      <div
        ref={scrollRef}
        className="relative flex-1 overflow-y-auto px-4 py-4"
        role="log"
        aria-live="polite"
      >
        <div className="flex flex-col gap-4">
          {chat.map((m) => (
            <MessageBubble key={m.id} msg={m} />
          ))}
          {chat.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <Sparkles className="h-6 w-6 text-[color:var(--color-accent)]" aria-hidden />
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
                    className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 text-xs text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-text-strong)]"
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
        {attachments.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {attachments.map((a, idx) => (
              <li
                key={`${a}-${idx}`}
                className="flex items-center gap-1 rounded-full bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-2xs text-[color:var(--color-text-strong)]"
              >
                <Paperclip className="h-3 w-3" aria-hidden />
                {a}
                <button
                  type="button"
                  aria-label={`Quitar adjunto ${a}`}
                  onClick={() => setAttachments((s) => s.filter((_, i) => i !== idx))}
                  className="rounded-full hover:bg-[color:var(--color-primary)]/10"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="group/composer flex items-end gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 transition-[border-color,box-shadow] focus-within:border-[color:var(--color-primary)] focus-within:ring-2 focus-within:ring-[color:var(--color-primary-soft)]">
          <button
            type="button"
            onClick={() => setAttachments((s) => [...s, `archivo-${s.length + 1}.pdf`])}
            aria-label="Adjuntar archivo"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-[transform,background-color,color] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-text-strong)] focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)] active:scale-[0.94]"
          >
            <Paperclip className="h-4 w-4" aria-hidden />
          </button>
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
            disabled={!input.trim()}
            aria-label="Enviar mensaje"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-cta)] outline-none transition-[transform,background-color,box-shadow] hover:bg-[color:var(--color-primary-deep)] hover:shadow-[0_6px_18px_color-mix(in_oklch,var(--color-primary)_35%,transparent)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)] focus-visible:ring-offset-1 active:scale-[0.94] disabled:cursor-not-allowed disabled:bg-[color:var(--color-text-faint)] disabled:opacity-50 disabled:shadow-none"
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

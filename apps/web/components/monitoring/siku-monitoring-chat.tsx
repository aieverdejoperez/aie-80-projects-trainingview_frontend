'use client';

// SIKU · superficie S4 (Monitoring Reader) — chat flotante de Q&A sobre la forma/carga
// del atleta (CTL/ATL/TSB, volumen). A diferencia de S3 (plan_mutator), es READ-ONLY: no
// muta nada. Los tools de lectura (monitoring.get_load_metrics) son SERVER tools — se
// resuelven en apps/siku-service y llegan como tool_result por el stream; el único tool
// frontend posible aquí es la navegación. Vive en components/ (capa de composición) para
// poder cablear features/siku sin cruzar el límite B1 features↔features.

import { useSikuStream } from '@/features/siku/api/queries';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { cn } from '@/shared/utils/cn';
import type { SikuContext, SikuMessage } from '@tv/siku';
import { Activity, ArrowUp, Loader2, Sparkles, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Texto plano de un mensaje del stream (string o bloques `text`). Ignora tool_use/result. */
function messageText(msg: SikuMessage): string {
  if (typeof msg.content === 'string') return msg.content;
  return msg.content
    .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

function Bubble({ author, text }: { author: 'user' | 'siku'; text: string }) {
  const isUser = author === 'user';
  return (
    <div className={cn('flex w-full items-end gap-2', isUser ? 'flex-row-reverse' : 'flex-row')}>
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
        {isUser ? 'Tú' : <Sparkles className="h-3.5 w-3.5" />}
      </div>
      <div
        className={cn(
          'max-w-[80%] whitespace-pre-wrap break-words px-3.5 py-2.5 text-sm leading-relaxed shadow-[var(--shadow-sm)]',
          isUser
            ? 'rounded-[var(--radius-lg)] rounded-br-[6px] bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
            : 'rounded-[var(--radius-lg)] rounded-bl-[6px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)]',
        )}
      >
        {text}
      </div>
    </div>
  );
}

const QUICK_PROMPTS = [
  '¿Cómo está mi forma ahora mismo?',
  '¿Estoy fatigado? ¿Qué dice mi TSB?',
  '¿Cuánto he entrenado esta semana?',
];

export function SikuMonitoringChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const buildContext = useCallback((): SikuContext => {
    const token = getAccessToken();
    const userId = (token && getAccessTokenUserId(token)) || 'unknown';
    // monitoring_reader no depende del deporte: la carga (CTL/ATL/TSB) es transversal.
    return {
      surface: 'monitoring_reader',
      userId,
      sport: 'running',
      currentRoute: pathname ?? '',
    };
  }, [pathname]);

  // S4 es read-only: los tools de lectura se resuelven en el servidor (tool_result). El
  // único tool frontend posible es la navegación; cualquier otro se ignora con honestidad.
  const onFrontendTool = useCallback(
    async (event: { id: string; name: string; input: unknown }) => {
      if (event.name === 'nav.navigate') {
        router.push((event.input as { path: string }).path);
        return null;
      }
      return {
        error: `Unsupported frontend tool in monitoring_reader: ${event.name}`,
      };
    },
    [router],
  );

  const sikuStream = useSikuStream({
    surface: 'monitoring_reader',
    buildContext,
    onFrontendTool,
  });

  // Auto-scroll al final con cada mensaje o delta (sikuStream.error ya se renderiza en JSX).
  // biome-ignore lint/correctness/useExhaustiveDependencies: messages/streamingText son disparadores del scroll, no se leen en el cuerpo.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sikuStream.messages, sikuStream.streamingText]);

  const send = useCallback(
    (text: string) => {
      if (sikuStream.isStreaming) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      setInput('');
      sikuStream.sendMessage(trimmed);
    },
    [sikuStream],
  );

  const visibleMessages = sikuStream.messages.filter(
    (m) => (m.role === 'user' || m.role === 'assistant') && messageText(m).trim().length > 0,
  );

  return (
    <>
      {/* Botón burbuja */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir SIKU para consultar tu forma y carga"
          className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[var(--shadow-lg)] transition-transform hover:scale-105 active:scale-95"
          style={{
            background:
              'linear-gradient(135deg, var(--color-accent), color-mix(in oklch, var(--color-accent) 60%, var(--color-primary-deep)))',
          }}
        >
          <Sparkles className="h-6 w-6" aria-hidden />
        </button>
      )}

      {/* Panel */}
      {open && (
        <section
          aria-label="SIKU · asistente de rendimiento"
          className="fixed bottom-5 right-5 z-30 flex h-[min(560px,80vh)] w-[min(400px,92vw)] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] shadow-[var(--shadow-lg)]"
        >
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
                  Asistente de rendimiento
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar SIKU"
              className="rounded-full p-1.5 text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </header>

          <div
            ref={scrollRef}
            className="relative flex-1 overflow-y-auto px-4 py-4"
            role="log"
            aria-live="polite"
          >
            <div className="flex flex-col gap-4">
              {visibleMessages.map((m, i) => (
                <Bubble
                  key={`${m.role}-${i}`}
                  author={m.role === 'user' ? 'user' : 'siku'}
                  text={messageText(m)}
                />
              ))}
              {sikuStream.isStreaming && sikuStream.streamingText && (
                <Bubble author="siku" text={sikuStream.streamingText} />
              )}
              {sikuStream.isStreaming && !sikuStream.streamingText && (
                <span className="flex items-center gap-2 text-sm text-[color:var(--color-text-muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> SIKU está pensando…
                </span>
              )}
              {sikuStream.error && (
                <p className="text-sm text-[color:var(--color-danger)]">{sikuStream.error}</p>
              )}
              {visibleMessages.length === 0 && !sikuStream.isStreaming && (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                  <Activity className="h-6 w-6 text-[color:var(--color-accent)]" aria-hidden />
                  <p className="text-sm text-[color:var(--color-text-muted)]">
                    Pregúntale a SIKU por tu forma y tu carga: CTL, ATL, TSB y cuánto has entrenado.
                  </p>
                  <div className="flex flex-col gap-2">
                    {QUICK_PROMPTS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => send(p)}
                        disabled={sikuStream.isStreaming}
                        className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 text-xs text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] disabled:opacity-50"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <form
            className="flex flex-col gap-2 border-t border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <div className="flex items-end gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 focus-within:border-[color:var(--color-primary)] focus-within:ring-2 focus-within:ring-[color:var(--color-primary-soft)]">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="Escribe a SIKU… (Enter para enviar)"
                aria-label="Mensaje para SIKU"
                className="flex-1 resize-none bg-transparent px-1 py-1.5 text-sm leading-relaxed text-[color:var(--color-text)] outline-none placeholder:text-[color:var(--color-text-muted)]"
                style={{ maxHeight: 120 }}
              />
              <button
                type="submit"
                disabled={!input.trim() || sikuStream.isStreaming}
                aria-label="Enviar mensaje"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-cta)] transition-transform hover:bg-[color:var(--color-primary-deep)] active:scale-[0.94] disabled:cursor-not-allowed disabled:bg-[color:var(--color-text-faint)] disabled:opacity-50"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <p className="text-center text-2xs text-[color:var(--color-text-faint)]">
              SIKU puede equivocarse. Contrasta los datos críticos.
            </p>
          </form>
        </section>
      )}
    </>
  );
}

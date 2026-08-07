'use client';

import { resolveSeasonIdFromSlug, useSeasonListQuery } from '@/features/planning/seasons';
import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { buildNewSessionRequest, useCreateSessionMutation } from '@/features/planning/sessions';
import type { SessionBlock } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useSikuStream } from '@/features/siku/api/queries';
import { SIKU_QUICK_PROMPTS } from '@/lib/data/session-editor-mocks';
import type { ChatMessage } from '@/lib/data/session-editor-types';
import { useAthleteProfileQuery } from '@/shared/athlete-profile';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Button, Card, Heading, Icon, Text } from '@/shared/ui';
import { ArrowUp, Loader2 } from 'lucide-react';
import { BrandLogo } from '@/shared/ui/primitives/brand-logo';
import { usePathname, useRouter } from 'next/navigation';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

function nowHHmm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.author === 'user';
  return (
    <div
      className={cn(
        'group/msg flex w-full items-end gap-2',
        isUser ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-2xs font-semibold ring-2 ring-[color:var(--color-surface-muted)]',
          isUser ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]' : 'bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]'
        )}
        aria-hidden
      >
        {isUser ? 'M' : <BrandLogo className="h-4 w-4" />}
      </div>
      <div className="flex max-w-[78%] flex-col gap-1">
        <div
          className={cn(
            'px-3.5 py-2.5 text-sm leading-relaxed',
            isUser
              ? 'rounded-[var(--radius-lg)] rounded-br-[6px] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
              : 'rounded-[var(--radius-lg)] rounded-bl-[6px] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)]',
            msg.status === 'thinking' && 'animate-pulse'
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
            isUser ? 'self-end' : 'self-start'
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

interface SessionAssistantContainerProps {
  seasonSlug: string;
}

export function SessionAssistantContainer({ seasonSlug }: SessionAssistantContainerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const scrollRef = useRef<HTMLDivElement>(null);

  const seasonList = useSeasonListQuery();
  const seasonId = useMemo(
    () => resolveSeasonIdFromSlug(seasonSlug, seasonList.data?.seasons ?? []),
    [seasonSlug, seasonList.data]
  );

  const createSession = useCreateSessionMutation({
    onSuccess: (session) => {
      // Redirigimos al editor con los bloques recien aplicados por la mutacion de creación
      router.push(
        `${withSeasonSlug(ROUTES.app.season.bySeason.sessions.editor(), seasonSlug)}?id=${session.id}`
      );
    },
  });

  const athleteProfileQuery = useAthleteProfileQuery();

  const sikuStream = useSikuStream({
    surface: 'session_generator',
    buildContext: () => ({
      surface: 'session_generator',
      userId: 'unknown',
      sport: 'swimming', // Todo: Permitir elegir deporte
      currentRoute: pathname ?? '',
      activeSessionBlocks: [],
    }),
    onFrontendTool: async (event) => {
      if (event.name === 'session.apply_blocks') {
        if (!seasonId) return { applied: false, error: 'No season id' };
        const input = event.input as { blocks?: SessionBlock[] };
        const defaultDisciplineId = athleteProfileQuery.data?.disciplines?.[0]?.disciplineId;
        const req = buildNewSessionRequest(seasonId, defaultDisciplineId);
        req.blocks = input.blocks || [];
        // Optional: req.title = "Sesión generada por SIKU"
        createSession.mutate(req);
        return { applied: true };
      }
      return { skipped: true };
    },
  });

  const [input, setInput] = useState('');
  // Combine internal SikuStream messages into chat representation
  const [chat, setChat] = useState<ChatMessage[]>([]);

  const syncedCountRef = useRef(0);
  useEffect(() => {
    const newMessages = sikuStream.messages.slice(syncedCountRef.current);
    let added = false;
    for (const msg of newMessages) {
      if (msg.role !== 'assistant') continue;
      const text =
        typeof msg.content === 'string'
          ? msg.content
          : msg.content
              .filter((block) => block.type === 'text')
              .map((block) => (block as { type: 'text'; text: string }).text)
              .join('');
      if (text) {
        setChat((prev) => [
          ...prev,
          { id: Math.random().toString(), author: 'siku', text, time: nowHHmm() },
        ]);
        added = true;
      }
    }
    if (added) {
      syncedCountRef.current = sikuStream.messages.length;
    }
  }, [sikuStream.messages]);

  useEffect(() => {
    if (sikuStream.error) {
      setChat((prev) => [
        ...prev,
        { id: Math.random().toString(), author: 'siku', text: sikuStream.error!, time: nowHHmm() },
      ]);
    }
  }, [sikuStream.error]);

  const liveStreamingMsg: ChatMessage | null =
    sikuStream.isStreaming && sikuStream.streamingText
      ? {
          id: 'siku-live-stream',
          author: 'siku',
          text: sikuStream.streamingText,
          time: nowHHmm(),
          status: 'thinking',
        }
      : null;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [chat.length, sikuStream.streamingText]);

  function send(text: string) {
    if (sikuStream.isStreaming) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    setChat((prev) => [
      ...prev,
      { id: Math.random().toString(), author: 'user', text: trimmed, time: nowHHmm() },
    ]);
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
    <div className="mx-auto flex h-full max-w-4xl flex-col gap-6 p-4 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          eventId="planning.session.assistant.back"
          onClick={() => router.back()}
          className="shrink-0"
        >
          <Icon name="arrow-left" className="h-5 w-5" />
        </Button>
        <div>
          <Heading level={3} className="flex items-center gap-2">
            Asistente SIKU <BrandLogo className="h-5 w-5 opacity-80" />
          </Heading>
          <Text tone="muted">
            Describe qué tipo de sesión quieres hacer y SIKU generará la estructura por ti.
          </Text>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col overflow-hidden border-border/50 bg-card/50 shadow-sm backdrop-blur-sm lg:col-span-2">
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
              {liveStreamingMsg && <MessageBubble msg={liveStreamingMsg} />}
              {chat.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <BrandLogo className="h-8 w-8 opacity-80 grayscale" aria-hidden />
                  <p className="text-sm text-[color:var(--color-text-muted)]">
                    Cuéntale a SIKU cómo quieres tu sesión y la generaremos respetando tus zonas y
                    material.
                  </p>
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
            <div className="group/composer flex items-end gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 transition-[border-color,box-shadow] focus-within:border-[color:var(--color-primary)] focus-within:ring-2 focus-within:ring-[color:var(--color-primary-soft)]">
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-[var(--shadow-cta)] outline-none transition-[transform,background-color,box-shadow] hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)] focus-visible:ring-offset-1 active:scale-[0.94] disabled:cursor-not-allowed disabled:bg-[color:var(--color-text-faint)] disabled:opacity-50 disabled:shadow-none"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <p className="text-center text-2xs text-[color:var(--color-text-faint)]">
              SIKU puede equivocarse. Revisa los datos críticos antes de planificar.
            </p>
          </form>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-4 shadow-sm">
            <Heading level={5} className="mb-3">
              Sugerencias rápidas
            </Heading>
            <div className="flex flex-col gap-2">
              {SIKU_QUICK_PROMPTS.map((p) => (
                <Button
                  key={p}
                  eventId="planning.session.assistant.suggestion"
                  variant="secondary"
                  size="sm"
                  className="justify-start text-left font-normal"
                  onClick={() => send(p)}
                  disabled={sikuStream.isStreaming}
                >
                  {p}
                </Button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

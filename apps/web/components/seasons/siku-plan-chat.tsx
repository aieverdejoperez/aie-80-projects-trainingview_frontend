'use client';

// SIKU · superficie S3 (Plan Mutator) — chat flotante sobre /season/[slug].
// Botón burbuja fijo abajo-derecha que abre un panel de conversación con SIKU para
// razonar y mutar el plan de la temporada activa. A diferencia de S1 (SikuChatPanel,
// que vive dentro del editor de sesiones y tiene store de chat propio), este renderiza
// directamente desde sikuStream.messages y ejecuta los tools frontend `planning.*` contra
// usePlanningCreatorStore vía plan-tool-bridge.ts. Mutaciones con confirmación (modal info).

import { usePlanningCreatorStore } from '@/features/planning/seasons/store';
import { sendSikuFeedback } from '@/features/siku/api/feedback';
import { useSikuStream } from '@/features/siku/api/queries';
import { SikuConfirmModal } from '@/features/siku/components/siku-confirm-modal';
import {
  type PlanChangeSummary,
  type PlanStateSnapshot,
  executePlanTool,
} from '@/features/siku/plan-tool-bridge';
import { getAccessToken, getAccessTokenUserId } from '@/lib/auth/session';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useNavLayoutStore } from '@/lib/nav/layout-store';
import { BrandLogo } from '@/shared/ui/primitives/brand-logo';
import { cn } from '@/shared/utils/cn';
import type { SikuContext, SikuMessage } from '@tv/siku-contracts';
import { ArrowUp, Loader2, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

// El motor usa SportCode (calendar-types) y el store de temporadas usa Sport (contrato
// de planning). No son 1:1: triatlón/yoga/escalada no existen como slug — se mapean al
// deporte representativo más cercano (solo afecta a qué sección de KB de deporte entra
// en el prompt; para plan_mutator el deporte es contexto, no gatea metodología aún).
function buildPlanSnapshot(): PlanStateSnapshot {
  const { active } = usePlanningCreatorStore.getState();
  return {
    planning_id: active.id,
    name: active.name,
    start_date: active.start_date,
    end_date: active.end_date,
    macrocycles: active.macrocycles.map((macro) => ({
      id: macro.id,
      name: macro.name,
      mesocycles: macro.mesocycles.map((meso) => ({
        id: meso.id,
        name: meso.name,
        type: meso.type,
        microcycles: meso.microcycles.map((micro) => ({
          id: micro.id,
          name: micro.name,
          focus: micro.focus,
          start_date: micro.start_date,
          end_date: micro.end_date,
          days: micro.days.map((day) => ({
            id: day.id,
            date: day.date,
            sessions: day.sessions.map((s) => ({
              id: s.id,
              name: s.name,
              type: s.type,
              duration_min: s.duration_min,
              intensity: s.intensity,
            })),
          })),
        })),
      })),
    })),
  };
}

/** Texto plano de un mensaje del stream (string o bloques `text`). Ignora tool_use/result. */
function messageText(msg: SikuMessage): string {
  if (typeof msg.content === 'string') return msg.content;
  return msg.content
    .filter((b: any): b is { type: 'text'; text: string } => b.type === 'text')
    .map((b: any) => b.text)
    .join('');
}

function Bubble({ author, text }: { author: 'user' | 'siku'; text: string }) {
  const isUser = author === 'user';
  return (
    <div className={cn('flex w-full items-end gap-2', isUser ? 'flex-row-reverse' : 'flex-row')}>
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-2xs font-semibold ring-2 ring-[color:var(--color-surface-muted)]',
          isUser
            ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
            : 'bg-[color:var(--color-surface)] shadow-sm',
        )}
        aria-hidden
      >
        {isUser ? 'Tú' : <BrandLogo className="h-4 w-4" />}
      </div>
      <div
        className={cn(
          'max-w-[80%] whitespace-pre-wrap break-words px-3.5 py-2.5 text-sm leading-relaxed shadow-[var(--shadow-sm)]',
          isUser
            ? 'rounded-[var(--radius-lg)] rounded-br-[6px] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
            : 'rounded-[var(--radius-lg)] rounded-bl-[6px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)]',
        )}
      >
        {text}
      </div>
    </div>
  );
}

type PendingConfirm = {
  summary: PlanChangeSummary;
  resolve: (ok: boolean) => void;
};

const QUICK_PROMPTS = [
  '¿Cómo está repartida la carga de esta temporada?',
  'Sube la intensidad del último microciclo',
  'Añade una sesión de recuperación esta semana',
];

export function SikuPlanChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const isSeasonRoute = pathname ? /^\/([a-z]{2}\/)?season\//.test(pathname) : false;

  const hasSubNav = useNavLayoutStore((s) => s.hasSubNav);
  const setIsSikuActive = useNavLayoutStore((s) => s.setIsSikuActive);

  useEffect(() => {
    setIsSikuActive(isSeasonRoute);
    return () => setIsSikuActive(false);
  }, [isSeasonRoute, setIsSikuActive]);

  // turnId vigente para el feedback capture (puenteado por ref: el hook se crea después).
  const getTurnIdRef = useRef<() => string | null>(() => null);

  const reportFeedback = useCallback((kind: 'accepted' | 'rejected') => {
    const turnId = getTurnIdRef.current();
    if (!turnId) return;
    sendSikuFeedback({ turn_id: turnId, surface: 'planificacion', kind });
  }, []);

  const requestConfirmation = useCallback((summary: PlanChangeSummary) => {
    return new Promise<boolean>((resolve) => setPendingConfirm({ summary, resolve }));
  }, []);

  const openInfoModal = useCallback((title: string, body: string) => {
    return new Promise<boolean>((resolve) =>
      setPendingConfirm({ summary: { title, body }, resolve }),
    );
  }, []);

  const buildContext = useCallback((): SikuContext => {
    const token = getAccessToken();
    const userId = (token && getAccessTokenUserId(token)) || 'unknown';
    const { active, selectedMicroId } = usePlanningCreatorStore.getState();
    return {
      surface: 'planificacion',
      userId,
      sport: 'running',
      currentRoute: pathname ?? '',
      activePlanningId: active.id,
      ...(selectedMicroId ? { activeMicroId: selectedMicroId } : {}),
      seasonDateRange: { start: active.start_date, end: active.end_date },
    };
  }, [pathname]);

  const onFrontendTool = useCallback(
    (event: { id: string; name: string; input: unknown }) =>
      executePlanTool(event, {
        getPlanState: buildPlanSnapshot,
        updateSession: (loc, patch) =>
          usePlanningCreatorStore
            .getState()
            .updateSession(loc.macroId, loc.mesoId, loc.microId, loc.dayId, loc.sessionId, patch),
        addSession: (loc, session) => {
          const store = usePlanningCreatorStore.getState();
          store.addSession(loc.macroId, loc.mesoId, loc.microId, loc.dayId);
          if (!session) return;
          // addSession genera el id internamente y añade al final del día: localiza la
          // última sesión del día y aplícale el contenido propuesto (sin tocar el store).
          const day = usePlanningCreatorStore
            .getState()
            .active.macrocycles.find((m) => m.id === loc.macroId)
            ?.mesocycles.find((me) => me.id === loc.mesoId)
            ?.microcycles.find((mi) => mi.id === loc.microId)
            ?.days.find((d) => d.id === loc.dayId);
          const created = day?.sessions.at(-1);
          if (created) {
            usePlanningCreatorStore
              .getState()
              .updateSession(loc.macroId, loc.mesoId, loc.microId, loc.dayId, created.id, session);
          }
        },
        removeSession: (loc) =>
          usePlanningCreatorStore
            .getState()
            .removeSession(loc.macroId, loc.mesoId, loc.microId, loc.dayId, loc.sessionId),
        requestConfirmation,
        navigate: (path) => router.push(path),
        openInfoModal,
        reportFeedback,
      }),
    [requestConfirmation, openInfoModal, router, reportFeedback],
  );

  const sikuStream = useSikuStream({
    surface: 'planificacion',
    buildContext,
    onFrontendTool,
  });
  getTurnIdRef.current = sikuStream.getLastTurnId;

  // Auto-scroll al final con cada mensaje o delta (sikuStream.error ya se renderiza en JSX).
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

  if (!isSeasonRoute) return null;

  return (
    <>
      {/* Botón burbuja */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir SIKU para planificar la temporada"
          // LA BURBUJA TENÍA QUE VERSE Y NO SE VEÍA.
          //
          // Era `--color-surface` (#FFF) sobre `--color-bg` (#f9f9fb) con un borde
          // `--color-border` (#E0E0E5): un círculo blanco sobre casi blanco con el canto
          // apenas insinuado. La sombra SÍ se aplicaba —lo medí— pero una sombra al 25 %
          // difuminada 12 px no dibuja un borde: da profundidad a algo que ya se distingue,
          // y aquí no había nada que distinguir.
          //
          // El arreglo es el CANTO, no más sombra: borde onyx de 1,5 px, que es el mismo
          // recurso que usa «Añadir zona» en el panel de intensidad. El fondo se queda
          // claro a propósito: el isotipo es una imagen multicolor de marca y no se
          // recolorea, así que sobre onyx pleno se perdería.
          className={cn(
            'fixed right-4 sm:right-6 md:bottom-6 z-[35] flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-[color:var(--color-text-strong)] bg-[color:var(--color-surface)] shadow-[var(--shadow-cta)] transition-all hover:scale-105 active:scale-95',
            hasSubNav
              ? 'bottom-[calc(126px+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(72px+env(safe-area-inset-bottom))]',
          )}
        >
          <BrandLogo className="h-7 w-7" aria-hidden />
        </button>
      )}

      {/* Panel */}
      {open && (
        <section
          aria-label="SIKU · asistente de temporadas"
          className={cn(
            'fixed right-4 sm:right-6 md:bottom-6 z-[38] flex h-[min(560px,75vh)] w-[min(400px,92vw)] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] shadow-[var(--shadow-lg)]',
            hasSubNav
              ? 'bottom-[calc(126px+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(72px+env(safe-area-inset-bottom))]',
          )}
        >
          <header className="flex items-center justify-between gap-2 border-b border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
                aria-hidden
              >
                <BrandLogo className="h-6 w-6" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                  SIKU
                </span>
                <span className="text-2xs text-[color:var(--color-text-muted)]">
                  Asistente de temporada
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
                  <BrandLogo className="h-8 w-8 opacity-80 grayscale" aria-hidden />
                  <p className="text-sm text-[color:var(--color-text-muted)]">
                    Pídele a SIKU que ajuste tu temporada: reequilibrar carga, cambiar la intensidad
                    de un microciclo o añadir sesiones.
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
            <div className="flex items-end gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 focus-within:border-[color:var(--color-text-strong)]">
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
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] outline-none transition-[transform,background-color,box-shadow] hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[color:var(--color-text-strong)] focus-visible:ring-offset-1 active:scale-[0.94] disabled:cursor-not-allowed disabled:bg-[color:var(--color-text-faint)] disabled:opacity-50 disabled:shadow-none"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <p className="text-center text-2xs text-[color:var(--color-text-faint)]">
              SIKU puede equivocarse. Revisa los cambios antes de confirmarlos.
            </p>
          </form>
        </section>
      )}

      {pendingConfirm && (
        <SikuConfirmModal
          variant="info"
          open
          title={pendingConfirm.summary.title}
          body={pendingConfirm.summary.body}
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
    </>
  );
}

// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=18308-12948
// weekly-planner-view.tsx — Planificador Semanal / Mensual 1:1 Figma (Micro-Animaciones Premium + Drag & Drop Interactivo + Reordenación de Tarjetas entre Días)

'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, SportGlyph } from '@/shared/ui';
import { Bell, CalendarCheck, Clock, Columns3, Layers, Plus, Trash2, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SeasonSelector } from '../../seasons/components/season-selector';
import type { WeeklyPlannerViewProps } from './weekly-planner-view-props';

import { cn } from '@/lib/utils/cn';
import { DayBarsChart } from './weekly-planner/day-bars-chart';
import { DayColumn } from './weekly-planner/day-column';
import { LibraryPanel } from './weekly-planner/library-panel';
import { MonthPlannerGrid } from './weekly-planner/month-planner-grid';
import {
  WeekNavButton,
  getSportGlyph,
  useSportColorResolver,
} from './weekly-planner/planner-atoms';

const WEEKDAY_LABELS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

// ─── Tirar una sesión (arrastrar fuera del calendario) ────────────────────────

type PlannerSession = WeeklyPlannerViewProps['sessions'][number];

/**
 * Marca de "zona de día" (columna de la semana o celda del mes). Soltar aquí MUEVE la
 * sesión; soltar en cualquier otro sitio de la ventana la tira. Se comprueba con
 * `elementFromPoint` + `closest`, que es exacto y no depende de dónde monte React sus
 * listeners ni de temporizadores.
 */
const DAY_ZONE_ATTR = 'data-planner-dayzone';

/** ¿Las coordenadas de pantalla caen dentro de una zona de día? */
function isPointOverDayZone(x: number, y: number): boolean {
  // La capa oscura va con `pointer-events-none`, así que `elementFromPoint` la ignora y ve
  // lo que hay debajo.
  const el = document.elementFromPoint(x, y);
  return Boolean(el?.closest(`[${DAY_ZONE_ATTR}]`));
}

/** Preferencia local "no volver a mostrar esta ventana" al tirar una sesión. */
const DISCARD_SKIP_CONFIRM_KEY = 'tv.planner.discardSession.skipConfirm';

function readSkipDiscardConfirm(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DISCARD_SKIP_CONFIRM_KEY) === '1';
  } catch {
    // Safari en privado y navegadores con storage bloqueado: preguntar siempre es el
    // lado seguro de fallar cuando la acción borra datos.
    return false;
  }
}

function writeSkipDiscardConfirm(): void {
  try {
    window.localStorage.setItem(DISCARD_SKIP_CONFIRM_KEY, '1');
  } catch {
    // Sin persistencia se seguirá preguntando: es el comportamiento seguro.
  }
}

/** Confirmación de borrado: "¿tirar?" + casilla para no volver a preguntar. */
function DiscardSessionDialog({
  session,
  onCancel,
  onConfirm,
}: {
  session: PlannerSession;
  onCancel: () => void;
  onConfirm: (dontAskAgain: boolean) => void;
}) {
  const dict = useDict(PLANNING_DICTIONARIES);
  const [dontAskAgain, setDontAskAgain] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Foco en "No": la acción destructiva nunca es la que se dispara con Enter.
    cancelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label={dict.calendar.discard_cancel}
        onClick={onCancel}
        className="absolute inset-0 cursor-default bg-[color:var(--color-text-strong)]/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discard-session-title"
        className="relative w-full max-w-[400px] rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-lg"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-[color:var(--color-danger)]/10 text-[color:var(--color-danger)]">
            <Trash2 size={18} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <h2
              id="discard-session-title"
              className="text-sm font-extrabold text-[color:var(--color-text-strong)]"
            >
              {dict.calendar.discard_title}
            </h2>
            <p className="mt-1 text-xs font-medium text-[color:var(--color-text-muted)]">
              <span className="font-bold text-[color:var(--color-text-strong)]">
                {session.title}
              </span>{' '}
              {dict.calendar.discard_body}
            </p>
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer select-none items-center gap-2 text-2xs font-semibold text-[color:var(--color-text-muted)]">
          <input
            type="checkbox"
            checked={dontAskAgain}
            onChange={(e) => setDontAskAgain(e.target.checked)}
            className="size-3.5 accent-[color:var(--color-primary)]"
          />
          {dict.calendar.discard_dont_ask}
        </label>

        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="flex h-8 items-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-xs font-extrabold text-[color:var(--color-text-strong)] transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)]"
          >
            {dict.calendar.discard_cancel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(dontAskAgain)}
            className="flex h-8 items-center gap-1.5 rounded-full bg-[color:var(--color-danger)] px-4 text-xs font-extrabold text-white transition-opacity duration-150 hover:opacity-90"
          >
            <Trash2 size={13} strokeWidth={2.25} />
            {dict.calendar.discard_confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main View ─────────────────────────────────────────────────────────────────

export function WeeklyPlannerView({
  currentSeasonName,
  seasons,
  nextSession,
  load,
  sessions,
  todayIndex,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  onMoveSession,
  creating,
  weekDays,
  libraryItems,
  selectedLibrarySportId,
  onSelectLibrarySport,
  librarySportsList,
  onPrevPeriod,
  onNextPeriod,
  onDiscardSession,
  monthSessions,
  monthAnchorISO,
  onMoveSessionToDate,
}: WeeklyPlannerViewProps) {
  const resolveColor = useSportColorResolver();
  const dict = useDict(PLANNING_DICTIONARIES);
  const [plannerViewMode, setPlannerViewMode] = useState<'week' | 'month'>('week');
  const [libraryOpen, setLibraryOpen] = useState(true);

  // ── Tirar arrastrando fuera de los días ─────────────────────────────────────
  /** Sesión que se está arrastrando ahora mismo (null = no hay arrastre). */
  const [draggingSession, setDraggingSession] = useState<PlannerSession | null>(null);
  /** El puntero está fuera de cualquier columna de día → modo papelera. */
  const [outsideDay, setOutsideDay] = useState(false);
  /** Posición del puntero dentro de la rejilla, para clavar la papelera sobre la tarjeta. */
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(null);
  /** Sesión pendiente de confirmar el borrado. */
  const [pendingDiscard, setPendingDiscard] = useState<PlannerSession | null>(null);
  /** Rectángulo de la zona de días: es el hueco que se deja SIN oscurecer. */
  const daysAreaRef = useRef<HTMLDivElement>(null);
  const [holeRect, setHoleRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const discardMode = Boolean(draggingSession) && outsideDay;

  // Se mide una sola vez al entrar en modo papelera: durante un arrastre la rejilla no se
  // mueve, y medir en cada `dragover` provocaría un re-render por cada píxel del ratón.
  useEffect(() => {
    if (!discardMode) {
      setHoleRect(null);
      return;
    }
    const rect = daysAreaRef.current?.getBoundingClientRect();
    setHoleRect(
      rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null,
    );
  }, [discardMode]);

  const resetDragState = useCallback(() => {
    setDraggingSession(null);
    setOutsideDay(false);
    setDragPoint(null);
  }, []);

  const handleDragStateChange = useCallback(
    (dragging: boolean, session?: PlannerSession) => {
      if (dragging && session) {
        setDraggingSession(session);
        return;
      }
      resetDragState();
    },
    [resetDragState],
  );

  /** Soltada fuera de un día: confirmar, salvo que ya dijera "no volver a mostrar". */
  const requestDiscard = useCallback(
    (session: PlannerSession) => {
      resetDragState();
      if (readSkipDiscardConfirm()) {
        onDiscardSession?.(session.id);
        return;
      }
      setPendingDiscard(session);
    },
    [resetDragState, onDiscardSession],
  );

  /*
   * Mientras se arrastra una sesión, TODA la ventana es zona de papelera menos las zonas de
   * día. Los listeners van en `document` (no en el div de la rejilla) porque el arrastre se
   * sale del planificador: el efecto tiene que aparecer nada más dejar los días, esté el
   * puntero donde esté — sobre la cabecera, sobre el editor de abajo o sobre el hueco gris.
   *
   * `preventDefault` sólo se llama FUERA de un día: dentro, quien lo hace es la propia
   * columna, y así el navegador ya distingue mover de tirar.
   */
  useEffect(() => {
    if (!draggingSession) return;

    const onDocumentDragOver = (e: DragEvent) => {
      if (isPointOverDayZone(e.clientX, e.clientY)) {
        setOutsideDay(false);
        return;
      }
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      setOutsideDay(true);
      setDragPoint({ x: e.clientX, y: e.clientY });
    };

    const onDocumentDrop = (e: DragEvent) => {
      // Si se suelta dentro de una zona de día, manda la columna: mover, nunca tirar.
      const target = e.target as Element | null;
      if (target?.closest(`[${DAY_ZONE_ATTR}]`)) return;
      if (isPointOverDayZone(e.clientX, e.clientY)) return;
      e.preventDefault();
      requestDiscard(draggingSession);
    };

    document.addEventListener('dragover', onDocumentDragOver);
    document.addEventListener('drop', onDocumentDrop);
    return () => {
      document.removeEventListener('dragover', onDocumentDragOver);
      document.removeEventListener('drop', onDocumentDrop);
    };
  }, [draggingSession, requestDiscard]);

  return (
    // Figma 18869:31539 — el planificador es UNA tarjeta blanca (radio 16, borde, 18 de
    // padding, 14 de separación interna) sobre el lienzo gris de la app. Antes se pintaba
    // a sangre con `-mx-4 -my-5` + fondo blanco, tapando el gris: por eso ni esta tarjeta
    // ni las de abajo se distinguían del fondo.
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-[18px]">
      {/* ══════════════════════════════════════════════════════════════════
          HEADER — Figma SVG2 (Idéntica posición en Programación, Semana y Mes)
      ═══════════════════════════════════════════════════════════════════ */}
      <header className="relative flex flex-wrap items-center justify-between gap-4 py-2">
        {/* Left */}
        <div className="flex items-center gap-4 w-full md:w-auto">
          <h1 className="text-xl font-extrabold text-[color:var(--color-text-strong)] tracking-tight">
            {plannerViewMode === 'month' ? 'Planificador mensual' : 'Planificador semanal'}
          </h1>
        </div>

        {/* Center: SeasonSelector + View mode tabs (Semana | Mes) perfectamente centrados */}
        <div className="flex w-full justify-center md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-auto z-10">
          <div className="flex items-center gap-2">
            <SeasonSelector
              currentSeasonName={currentSeasonName ?? 'TRIATLON 2026'}
              seasons={seasons}
            />

            <div
              className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-2xs"
              role="tablist"
              aria-label={dict.calendar.view_tabs_label}
            >
              <Button
                type="button"
                variant="ghost"
                eventId="planning.calendar.change_tab"
                onClick={() => setPlannerViewMode('week')}
                role="tab"
                aria-selected={plannerViewMode === 'week'}
                className={cn(
                  'relative inline-flex items-center justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                  plannerViewMode === 'week'
                    ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                    : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50 bg-transparent',
                )}
              >
                <Columns3 size={14} strokeWidth={1.75} className="shrink-0" />
                Semana
              </Button>

              <Button
                type="button"
                variant="ghost"
                eventId="planning.calendar.change_tab"
                onClick={() => setPlannerViewMode('month')}
                role="tab"
                aria-selected={plannerViewMode === 'month'}
                className={cn(
                  'relative inline-flex items-center justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                  plannerViewMode === 'month'
                    ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                    : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50 bg-transparent',
                )}
              >
                <CalendarCheck size={14} strokeWidth={1.75} className="shrink-0" />
                Mes
              </Button>
            </div>
          </div>
        </div>

        {/* Right: Nueva sesión */}
        <div className="flex items-center gap-3 w-full justify-center md:w-auto md:justify-end">
          <Button
            variant="primary"
            eventId="planning.session.create"
            onClick={() => onCreateSession?.()}
            disabled={!onCreateSession || creating}
            className="flex h-[36px] items-center justify-center gap-1.5 rounded-[8px] bg-[color:var(--color-primary)] px-4 text-[color:var(--color-on-primary)] transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 shadow-xs"
          >
            <Plus size={15} strokeWidth={2} className="text-[color:var(--color-on-primary)]" />
            <span className="text-xs font-bold">{creating ? 'Creando…' : 'Nueva sesión'}</span>
          </Button>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════════════════
          HERO BAR (84px) — Figma 18869:31557. Va DENTRO de la tarjeta del
          planificador: sin fondo ni sombra propios (era blanco sobre blanco).
      ═══════════════════════════════════════════════════════════════════ */}
      <div className="flex h-[84px] shrink-0 items-center justify-between px-6 py-3">
        {/* LEFT: próxima sesión REAL — el chip lleva el icono y el color de su deporte.
            Si no hay ninguna pendiente no se inventa: se dice que no hay. */}
        <div className="flex shrink-0 items-center gap-3">
          {nextSession ? (
            <span
              className="flex size-[34px] shrink-0 items-center justify-center rounded-[11px] text-white"
              style={{ backgroundColor: resolveColor(nextSession.sportId ?? 'running') }}
            >
              <SportGlyph
                name={getSportGlyph(nextSession.sportId ?? 'running') as never}
                size={19}
                className="text-white"
              />
            </span>
          ) : (
            <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[11px] bg-[color:var(--color-surface-inset)]">
              <Bell size={17} strokeWidth={1.75} className="text-[color:var(--color-label)]" />
            </span>
          )}
          <div className="flex flex-col">
            <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
              {nextSession?.title ?? dict.calendar.no_next_session}
            </span>
            <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              PRÓXIMA SESIÓN
            </span>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              {nextSession?.meta ?? dict.calendar.no_next_session_hint}
            </span>
          </div>
        </div>

        {/* CENTER: flecha ← · gráfico de los 7 días · flecha →. Las flechas cambian de
            semana de verdad: mueven el lunes visible en el container, y con él el filtro de
            sesiones, los números de día y el día de hoy. */}
        <div className="flex items-center justify-center gap-3">
          <WeekNavButton direction="prev" label={dict.calendar.week_prev} onClick={onPrevPeriod} />
          <DayBarsChart weekDays={weekDays} sessions={sessions} todayIndex={todayIndex} />
          <WeekNavButton direction="next" label={dict.calendar.week_next} onClick={onNextPeriod} />
        </div>

        {/* RIGHT: Stats */}
        <div className="flex shrink-0 items-center gap-6">
          {/* Completadas */}
          <div className="flex items-center gap-2.5">
            <Clock
              size={18}
              strokeWidth={1.5}
              className="shrink-0 text-[color:var(--color-text-strong)]"
            />
            <div className="flex flex-col">
              {/* Sin literales de relleno: si el dato no está, no se pinta un número
                  bonito. Los minutos y el recuento salen de las sesiones de la semana. */}
              <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {load?.done ?? '—'}
              </span>
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                {dict.calendar.week_completed}
              </span>
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                {load?.completedCount ?? 0} / {load?.totalCount ?? 0} planificadas
              </span>
            </div>
          </div>

          {/* Carga semanal / TSS */}
          <div className="flex items-center gap-2.5">
            <Zap
              size={18}
              strokeWidth={1.5}
              className="shrink-0 text-[color:var(--color-text-strong)]"
            />
            <div className="flex flex-col">
              <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {load?.hint ?? '—'}
              </span>
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                {dict.calendar.week_load}
              </span>
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                {load?.hintSubLabel ?? ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── PHASE BAR ──────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-3 px-2">
        {/* Progreso REAL de la semana: sesiones completadas sobre planificadas.
            Aquí había cuatro cápsulas de mesociclo, "FASE DE CARGA · SEMANA 3 DE 4",
            "420 / 450 Uds" y "al ritmo actual lo cierras el sábado" — todo escrito a mano.
            Nada de eso existe en el contrato: el mesociclo y la carga objetivo no llegan del
            backend, así que se quitan hasta que lleguen en vez de enseñar un dato falso. */}
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)] transition-all duration-500 ease-out"
            style={{ width: `${load?.percent ?? 0}%` }}
          />
        </div>
        <span className="shrink-0 text-2xs font-semibold text-[color:var(--color-text-strong)]">
          {load?.completedCount ?? 0} / {load?.totalCount ?? 0}
        </span>
        <span className="shrink-0 text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
          {dict.calendar.week_completed}
        </span>
      </div>

      {/* ── GRID (WEEKLY / MONTHLY) + LIBRARY ───────────────────────── */}
      {/* La altura de la rejilla vive AQUÍ (Figma 18869:31621 = 300px), no en el wrapper de
          la página: así la tarjeta del planificador mide lo que pide su contenido y ninguna
          columna queda recortada. */}
      {/* El modo papelera ya NO se detecta aquí: vive en `document` (ver el efecto de
          arriba) para que funcione en toda la ventana, no sólo dentro de la rejilla. */}
      <div className="flex min-h-[300px] flex-1 gap-3">
        {plannerViewMode !== 'month' ? (
          /* 7-day grid — `daysAreaRef` marca el hueco que el modo papelera deja sin
             oscurecer: la semana se sigue viendo con normalidad. */
          <div ref={daysAreaRef} className="flex min-w-0 flex-1 gap-2">
            {WEEKDAY_LABELS.map((dayLabel, i) => {
              const dayData = weekDays?.[i];
              const daySessions = sessions.filter((s) => s.dayIndex === i);
              return (
                <DayColumn
                  key={dayLabel}
                  dayLabel={dayLabel}
                  dayNumber={dayData?.dayNumber}
                  dayIndex={i}
                  isToday={i === todayIndex}
                  tss={dayData?.tss}
                  sessions={daySessions}
                  selectedSessionId={selectedSessionId}
                  onSelectSession={onSelectSession}
                  onCreateSession={onCreateSession}
                  onMoveSession={onMoveSession}
                  onDragOverDay={() => {
                    if (outsideDay) setOutsideDay(false);
                  }}
                  onDragStateChange={handleDragStateChange}
                />
              );
            })}
          </div>
        ) : (
          /* Full Month Grid (35 cells) — mismo hueco para el modo papelera. */
          <div ref={daysAreaRef} className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <MonthPlannerGrid
              // El mes recibe las sesiones del MES, no las de la semana visible.
              sessions={monthSessions ?? sessions}
              monthAnchorISO={monthAnchorISO}
              todayIndex={todayIndex}
              onSelectSession={onSelectSession}
              onCreateSession={onCreateSession}
              onMoveSessionToDate={onMoveSessionToDate}
              onDragOverDay={() => {
                if (outsideDay) setOutsideDay(false);
              }}
              onDragStateChange={handleDragStateChange}
            />
          </div>
        )}

        {/* Library sidebar */}
        {libraryOpen ? (
          <LibraryPanel
            libraryItems={libraryItems ?? []}
            selectedSportId={selectedLibrarySportId ?? ''}
            onSelectSport={onSelectLibrarySport ?? (() => {})}
            sportsList={librarySportsList ?? []}
            onClose={() => setLibraryOpen(false)}
            onCreateSession={onCreateSession}
          />
        ) : (
          <Button
            variant="ghost"
            eventId="planning.session.create"
            onClick={() => setLibraryOpen(true)}
            title="Abrir Biblioteca de Sesiones"
            /* Figma 18879:31468 — rail colapsado: 28px de ancho, altura completa de la
               fila (igual que las columnas de día) e icono de 20px centrado. `h-auto p-0`
               anulan el `h-10 px-4` del size del Button, que dejaba el rail a 40px de
               alto arriba a la derecha en vez de centrado. */
            className="flex h-auto w-[28px] shrink-0 self-stretch flex-col items-center justify-center gap-0 rounded-[8px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface-inset)] transition-all duration-200 cursor-pointer shadow-2xs"
          >
            <Layers
              size={20}
              className="text-[color:var(--color-text-strong)] transition-transform hover:scale-110"
            />
          </Button>
        )}
      </div>

      {/* MODO PAPELERA — va en un portal a `document.body` con posición fija: al salir de
          los días se oscurece TODA la ventana (no sólo la rejilla) y la papelera queda
          clavada al puntero, encima de la tarjeta que arrastras. `pointer-events-none` es
          imprescindible por dos motivos: si la capa capturase el ratón mataría el propio
          `drop`, y `elementFromPoint` dejaría de ver las zonas de día que hay debajo. */}
      {discardMode && draggingSession && typeof document !== 'undefined'
        ? createPortal(
            <div className="pointer-events-none fixed inset-0 z-[60]">
              {/* El oscurecido se pinta como una sombra ENORME alrededor del rectángulo de
                  la semana: así queda un hueco limpio con los días a la vista y todo lo
                  demás en negro, que es donde se suelta para tirar. Un `div` oscuro con
                  otro encima no serviría: taparía los días o dejaría un borde sucio. */}
              {holeRect ? (
                <div
                  className="absolute rounded-[12px]"
                  style={{
                    left: holeRect.left,
                    top: holeRect.top,
                    width: holeRect.width,
                    height: holeRect.height,
                    boxShadow:
                      '0 0 0 9999px color-mix(in oklch, var(--color-text-strong) 62%, transparent)',
                  }}
                />
              ) : (
                <div className="absolute inset-0 bg-[color:var(--color-text-strong)]/60" />
              )}
              {dragPoint && (
                <span
                  className="absolute flex size-[46px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[color:var(--color-danger)] text-white shadow-lg ring-4 ring-white/25"
                  style={{ left: dragPoint.x, top: dragPoint.y }}
                >
                  <Trash2 size={22} strokeWidth={2.25} />
                </span>
              )}
              <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-1 px-4 text-center">
                <span className="text-base font-extrabold text-white">
                  {dict.calendar.discard_hint}
                </span>
                <span className="max-w-[80vw] truncate text-sm font-semibold text-white/75">
                  {draggingSession.title}
                </span>
              </div>
            </div>,
            document.body,
          )
        : null}

      {pendingDiscard && (
        <DiscardSessionDialog
          session={pendingDiscard}
          onCancel={() => setPendingDiscard(null)}
          onConfirm={(dontAskAgain) => {
            if (dontAskAgain) writeSkipDiscardConfirm();
            onDiscardSession?.(pendingDiscard.id);
            setPendingDiscard(null);
          }}
        />
      )}
    </div>
  );
}

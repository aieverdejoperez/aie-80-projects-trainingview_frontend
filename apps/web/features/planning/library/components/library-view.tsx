'use client';

// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=18879-26680
// library-view.tsx — visual PURO de planning/library (biblioteca de recursos reutilizables).
//
// Recibe LibraryViewProps ya formateados; NO importa api/ runtime (B8) ni suma nada: los
// totales, el tiempo en zona y el reparto por deporte los calcula el container a partir de
// las MISMAS actividades que se pintan arriba, para que no puedan contradecirse.
//
// Estructura del frame: cabecera con acciones · pestañas Actividades/Sesiones/Planes ·
// chips de deporte con recuento · tarjeta de sesión (abierta = detalle por actividad con
// transiciones y panel de resumen a la derecha; cerrada = una fila).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import {
  RepeatRail,
  WorkSet as SharedWorkSet,
  WorkLine,
  railTint,
} from '@/shared/session-format/work-line';
import { Button, Input, SportGlyph, TabBar, Text, tabPanelProps } from '@/shared/ui';
import { ChevronDown, GripVertical, Plus, Repeat2, Sparkles } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import type { LibraryItem } from '../api/contracts/library.contract';
import { type WorkSummaryNode, groupWork, workSummaryText } from '../lib/work-summary';
import type {
  LibraryActivityVM,
  LibraryMetricVM,
  LibrarySessionVM,
  LibrarySportVM,
  LibraryTab,
  LibraryViewProps,
  LibraryWorkNodeVM,
  LibraryWorkSetVM,
  LibraryZoneVM,
} from './library-view-props';
import { TemplateApplyDialog } from './template-apply-dialog';

/** Diccionario de esta pantalla, para poder pasarlo a los subcomponentes. */
type LibraryDict = (typeof PLANNING_DICTIONARIES)['es']['library'];

/** Cuadrado de deporte: color del catálogo de fondo y pictograma en blanco. */
function SportTile({ sport, size = 34 }: { sport: LibrarySportVM; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[10px] text-white"
      style={{ width: size, height: size, backgroundColor: sport.color }}
      title={sport.label}
    >
      <SportGlyph name={sport.glyph} size={Math.round(size * 0.58)} className="text-white" />
    </span>
  );
}

/** Celda de métrica: micro-etiqueta arriba, valor debajo. */
function Metric({ metric }: { metric: LibraryMetricVM }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="truncate text-3xs font-semibold uppercase tracking-[0.6px] text-[color:var(--color-label)]">
        {metric.label}
      </span>
      <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
        {metric.value}
      </span>
    </div>
  );
}

/** Barra de intensidad: un tramo por zona, proporcional a sus minutos. */
function ZoneBar({ zones, className }: { zones: LibraryZoneVM[]; className?: string }) {
  if (zones.length === 0) return null;
  return (
    <div className={cn('flex h-1.5 w-full overflow-hidden rounded-full', className)}>
      {zones.map((z) => (
        <span
          key={z.zone}
          className="h-full first:rounded-l-full last:rounded-r-full"
          style={{ width: `${z.pct}%`, backgroundColor: z.color }}
          title={`${z.zone} · ${z.minutes} min`}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ÁRBOL DE BLOQUES de una actividad — Figma 19520:16 (detalle) y 19524:5 (simplificado).
//
// Un bloque no es una lista de series: es una caja que REPITE lo que tiene dentro, y puede
// contener otras cajas. La estructura la lleva el carril izquierdo (el "2x" y su descanso),
// y ese carril va teñido con el color del DEPORTE de la actividad — el bloque es suyo, no de
// la zona, que ya tiene su propio chip en cada fila.
// ─────────────────────────────────────────────────────────────────────────────

// El lenguaje visual —carril, línea, separador, serie— vive en `shared/session-format`.
// Estaba DUPLICADO aquí y en el editor de sesiones, así que el ajuste del Figma 19520-16
// (carril sin asa, sin tinte cuando no repite, letra mayor) habría cambiado una pantalla y
// dejado la otra atrás. Un cambio, un sitio, las dos iguales.
//
// El adaptador de abajo existe sólo porque el VM de la biblioteca lleva las variantes
// DENTRO de la serie y el compartido las recibe aparte: es el mismo dato con otra forma.
function WorkSet({ set }: { set: LibraryWorkSetVM }) {
  return <SharedWorkSet set={set} variants={set.variants} />;
}

/** El `+` que separa dos tramos consecutivos del resumen. */
function SummaryPlus() {
  return (
    <span aria-hidden className="shrink-0 text-xs text-[color:var(--color-label)]">
      +
    </span>
  );
}

/**
 * Una caja del resumen: la marca de repetición del bloque y, DENTRO, lo que multiplica.
 *
 * El `2x` iba suelto al principio de la tira, como un tramo más y despegado de las líneas
 * que multiplica: no había forma de saber si multiplicaba la serie siguiente o las cinco.
 *
 * `max-w-full` + `flex-wrap` es lo que impide que la caja se salga: cuando su contenido no
 * cabe salta de línea DENTRO de la caja, así que la unidad se conserva aunque ocupe dos
 * filas. La caja anidada se distingue por su filo, no por otro fondo: encima del mismo
 * hundido, un segundo hundido no se ve.
 */
function SummaryGroup({
  node,
  depth,
}: {
  node: Extract<WorkSummaryNode, { kind: 'group' }>;
  depth: number;
}) {
  return (
    <span
      className={cn(
        'flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-1 rounded-[var(--radius-sm)] px-2 py-1',
        depth === 0
          ? 'bg-[color:var(--color-surface-inset)]'
          : 'bg-[color:var(--color-surface)] ring-1 ring-inset ring-[color:var(--color-border)]',
      )}
    >
      {node.repeatLabel && (
        <span className="shrink-0 rounded-[5px] bg-[color:var(--color-text-strong)] px-2 text-[11px] font-black leading-4 text-[color:var(--color-surface)]">
          {node.repeatLabel}
        </span>
      )}
      {node.restLabel && (
        <span className="shrink-0 text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
          {node.restLabel}
        </span>
      )}
      {summaryNodes(node.children, depth + 1)}
    </span>
  );
}

/**
 * Pinta una lista de nodos del resumen como HERMANOS del flujo que los envuelve (devuelve
 * un array, no un contenedor propio): si cada lista abriera su propio `flex`, sus tramos no
 * podrían repartirse entre las líneas del `wrap` de fuera y volveríamos a desbordar.
 */
function summaryNodes(nodes: ReadonlyArray<WorkSummaryNode>, depth: number): ReactNode[] {
  return nodes.flatMap((node, index) => {
    const pieza =
      node.kind === 'group' ? (
        <SummaryGroup key={node.id} node={node} depth={depth} />
      ) : node.variants.length > 0 ? (
        // Serie con variantes: la caja hundida es la MISMA del bloque desplegado, así que
        // "estas variantes son de esta serie" se lee igual esté el bloque abierto o no.
        <SharedWorkSet key={node.id} set={node.line} variants={node.variants} dense />
      ) : (
        <WorkLine key={node.id} line={node.line} dense />
      );
    const primero = index === 0;
    return primero ? [pieza] : [<SummaryPlus key={`${node.id}-mas`} />, pieza];
  });
}

/**
 * Resumen de la estructura de una sesión, con el MISMO lenguaje que el bloque desplegado:
 * cantidad · técnica · zona · descanso, `+` entre tramos y cada bloque que repite metido en
 * su caja con la marca delante de lo que multiplica.
 *
 * El contenedor ENVUELVE. Era `overflow-x-auto` con la barra de scroll oculta, y lo que no
 * cabía se salía sin dejar rastro: la primera fila terminaba literalmente en una "E" a media
 * palabra, y encima un scroll horizontal escondido no se alcanza con teclado. La fila crece
 * a lo alto, que es exactamente lo que hacía antes y lo que hace el bloque colapsado de más
 * abajo.
 */
function WorkSummary({ nodes }: { nodes: ReadonlyArray<LibraryWorkNodeVM> }) {
  const items = groupWork(nodes);
  if (items.length === 0) return null;

  return (
    <span
      role="img"
      aria-label={workSummaryText(items)}
      className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1"
    >
      {summaryNodes(items, 0)}
    </span>
  );
}

interface WorkNodeProps {
  node: LibraryWorkNodeVM;
  sportColor: string;
  /** 0 = hijo directo de la actividad. Fija el ancho del carril y la fuerza del tinte. */
  depth: number;
  expandedWorkIds: string[];
  onToggleWork: (id: string) => void;
  t: LibraryDict;
}

function WorkNode({ node, sportColor, depth, expandedWorkIds, onToggleWork, t }: WorkNodeProps) {
  // Una serie suelta en los dos primeros niveles sigue siendo una tarjeta con su carril
  // vacío: sin él se descolgaría de sus hermanos que sí repiten. Más adentro es fila pelada.
  if (node.type === 'set') {
    if (depth >= 2) {
      return <WorkSet set={node} />;
    }
    return (
      <div className="flex items-stretch overflow-hidden rounded-[8px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]">
        <RepeatRail block={null} sportColor={sportColor} depth={depth} />
        <div className="min-w-0 flex-1 py-1">
          <WorkSet set={node} />
        </div>
      </div>
    );
  }

  const expanded = expandedWorkIds.includes(node.id);

  // Sólo el bloque de primer nivel se colapsa: es el que tiene forma de tarjeta con total.
  if (depth === 0 && !expanded) {
    return (
      <div className="flex items-stretch overflow-hidden rounded-[14px] border-2 border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
        <span
          aria-hidden
          className="flex w-6 shrink-0 items-center justify-center self-stretch"
          style={{ backgroundColor: railTint(sportColor, 0) }}
        >
          <GripVertical size={14} className="text-[color:var(--color-label)]" />
        </span>
        {(node.repeatLabel || node.restLabel) && (
          <RepeatRail block={node} sportColor={sportColor} depth={0} dense />
        )}
        <button
          type="button"
          data-event-id="planning.library.open"
          onClick={() => onToggleWork(node.id)}
          aria-expanded={false}
          aria-label={t.work_expand}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 px-2.5 py-2 text-left"
        >
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
            {node.summary.map((line, index) => (
              <Fragment key={line.id}>
                {index > 0 && (
                  <span aria-hidden className="shrink-0 text-2xs text-[color:var(--color-label)]">
                    +
                  </span>
                )}
                <WorkLine line={line} dense />
              </Fragment>
            ))}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <span className="text-xs font-black text-[color:var(--color-text-strong)]">
              {node.totalLabel}
            </span>
            <ChevronDown size={15} className="text-[color:var(--color-text-muted)]" />
          </span>
        </button>
      </div>
    );
  }

  const root = depth === 0;
  return (
    <div
      className={cn(
        'flex items-stretch overflow-hidden bg-[color:var(--color-surface)]',
        root
          ? 'rounded-[14px] border-2 border-[color:var(--color-border)]'
          : 'rounded-[10px] border border-[color:var(--color-card-border)]',
      )}
    >
      <RepeatRail block={node} sportColor={sportColor} depth={depth} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2">
        {root && (
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-xs font-black text-[color:var(--color-text-strong)]">
              {node.totalLabel}
            </span>
            <button
              type="button"
              data-event-id="planning.library.open"
              onClick={() => onToggleWork(node.id)}
              aria-expanded={true}
              aria-label={t.work_collapse}
              className="flex size-6 shrink-0 items-center justify-center rounded-[6px] text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              <ChevronDown size={15} className="rotate-180" />
            </button>
          </div>
        )}
        {node.children.map((child) => (
          <WorkNode
            key={child.id}
            node={child}
            sportColor={sportColor}
            depth={depth + 1}
            expandedWorkIds={expandedWorkIds}
            onToggleWork={onToggleWork}
            t={t}
          />
        ))}
      </div>
    </div>
  );
}

function ActivityRow({
  activity,
  expanded,
  onToggle,
  onEdit,
  expandedWorkIds,
  onToggleWork,
  t,
}: {
  activity: LibraryActivityVM;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  expandedWorkIds: string[];
  onToggleWork: (id: string) => void;
  t: LibraryDict;
}) {
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-2xs font-extrabold text-white"
            style={{ backgroundColor: activity.sport.color }}
          >
            {activity.index}
          </span>
          <SportTile sport={activity.sport} />

          {/* La cabecera NOMBRA la actividad y ya está. Llevaba una tira técnica —Distancia,
              Duración, Volumen, Ritmo objetivo, barra de zonas y chip de progresión— que
              sobra por dos motivos: DURACIÓN se repetía tres divs más a la derecha
              (`durationLabel`, en grande), y VOLUMEN ("2×(2×100 + 300)") y DISTANCIA eran un
              resumen peor del que la fila del bloque ya da en detalle y remata con su total
              ("3800 m"). Cada dato en un único sitio, y el sitio bueno es el bloque.

              Además ocupaba el alto que necesitaban los bloques: la cabecera pesaba más que
              el contenido que encabeza. */}
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-[color:var(--color-text-strong)]">
            {activity.sport.label}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-lg font-extrabold leading-none text-[color:var(--color-text-strong)]">
              {activity.durationLabel}
            </span>
            {activity.loadLabel && (
              <span className="rounded-full bg-[color:var(--color-accent-soft)] px-1.5 py-0.5 text-3xs font-bold text-[color:var(--color-text-strong)]">
                {activity.loadLabel}
              </span>
            )}
          </div>

          {activity.work.length > 0 && (
            <button
              type="button"
              data-event-id="planning.library.open"
              onClick={onToggle}
              aria-expanded={expanded}
              aria-label={activity.sport.label}
              className="flex size-7 shrink-0 items-center justify-center rounded-[8px] text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              <ChevronDown
                size={16}
                className={cn('transition-transform', expanded && 'rotate-180')}
              />
            </button>
          )}

          <Button
            variant="secondary"
            eventId="planning.library.open"
            onClick={onEdit}
            className="shrink-0 rounded-[999px] px-4 py-1.5 text-xs"
          >
            {t.edit}
          </Button>
        </div>
      </div>

      {/* Bloques de la actividad: cuelgan de ella con sangrado, alineados bajo el pictograma. */}
      {expanded && activity.work.length > 0 && (
        <div className="ml-2 sm:ml-9 mt-1.5 flex flex-col gap-1.5">
          {activity.work.map((node) => (
            <WorkNode
              key={node.id}
              node={node}
              sportColor={activity.sport.color}
              depth={0}
              expandedWorkIds={expandedWorkIds}
              onToggleWork={onToggleWork}
              t={t}
            />
          ))}
        </div>
      )}

      {activity.transitionAfter && (
        <div className="flex justify-center py-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-3 py-1 text-xs font-semibold text-[color:var(--color-text-muted)]">
            <Repeat2 size={13} strokeWidth={2} />
            {activity.transitionAfter}
          </span>
        </div>
      )}
    </div>
  );
}

function SessionCard({
  session,
  expanded,
  expandedActivityIds,
  expandedWorkIds,
  onToggle,
  onToggleActivity,
  onToggleWork,
  onUse,
  onEditActivity,
  onSchedule,
  onAssign,
  onDuplicate,
  onShare,
  t,
}: {
  session: LibrarySessionVM;
  expanded: boolean;
  expandedActivityIds: string[];
  expandedWorkIds: string[];
  onToggle: () => void;
  onToggleActivity: (id: string) => void;
  onToggleWork: (id: string) => void;
  onUse: () => void;
  onEditActivity: (activityId: string) => void;
  onSchedule: () => void;
  onAssign: () => void;
  onDuplicate: () => void;
  onShare: () => void;
  t: LibraryDict;
}) {
  // Cerrada: UNA fila. Es el estado por defecto para poder barrer el catálogo.
  if (!expanded) {
    return (
      // La FILA ENTERA abre la sesión: el chevron es la señal, no el único sitio donde se
      // puede pulsar. Es un `role="button"` de verdad (foco y Intro/Espacio), no un div con
      // onClick, y por eso el chevron de dentro deja de ser botón: anidar interactivos
      // rompe el teclado y los lectores de pantalla.
      <article
        aria-expanded={false}
        data-event-id="planning.library.open"
        onClick={onToggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onToggle();
          }
        }}
        className="flex cursor-pointer flex-col md:flex-row md:items-center gap-3 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 md:px-4 md:py-3.5 text-left shadow-2xs transition-colors hover:border-[color:var(--color-label)] hover:bg-[color:var(--color-surface-inset)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <div className="flex items-center gap-3">
          <GripVertical
            size={16}
            className="hidden md:block shrink-0 text-[color:var(--color-label)]"
          />
          <div className="flex shrink-0 items-center gap-1.5">
            {session.sports.map((sport) => (
              <SportTile key={sport.code} sport={sport} size={38} />
            ))}
          </div>
          {/* El NOMBRE deja de ser un titular de 18 px. Es una etiqueta —"Carrera · Series
              6×800" repite lo que la baldosa del deporte y el propio resumen ya dicen—, así
              que se queda en una línea sobria y le cede el ancho a lo que de verdad
              identifica la sesión: su estructura. */}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 md:w-[190px] md:shrink-0 md:flex-none">
            <span className="truncate text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
              {session.name}
            </span>
            {session.badges[0] && (
              <span className="truncate text-2xs text-[color:var(--color-text-muted)]">
                {session.badges[0].label}
              </span>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-0.5 md:hidden ml-auto">
            <span className="text-lg font-extrabold leading-none text-[color:var(--color-text-strong)]">
              {session.durationLabel}
            </span>
            {session.loadLabel && (
              <span className="rounded-full bg-[color:var(--color-accent-soft)] px-1.5 py-0.5 text-3xs font-bold text-[color:var(--color-text-strong)]">
                {session.loadLabel}
              </span>
            )}
          </div>
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-[8px] text-[color:var(--color-text-muted)] md:hidden"
          >
            <ChevronDown size={18} />
          </span>
        </div>

        <div className="flex min-w-0 flex-1 md:items-center">
          <WorkSummary nodes={session.activities.flatMap((a) => a.work)} />
        </div>

        <div className="hidden md:flex shrink-0 flex-col items-end gap-0.5 ml-auto">
          <span className="text-xl font-extrabold leading-none text-[color:var(--color-text-strong)]">
            {session.durationLabel}
          </span>
          {session.loadLabel && (
            <span className="rounded-full bg-[color:var(--color-accent-soft)] px-1.5 py-0.5 text-3xs font-bold text-[color:var(--color-text-strong)]">
              {session.loadLabel}
            </span>
          )}
        </div>
        <span
          aria-hidden
          className="hidden md:flex size-8 shrink-0 items-center justify-center rounded-[8px] text-[color:var(--color-text-muted)]"
        >
          <ChevronDown size={18} />
        </span>
      </article>
    );
  }

  // Abierta: detalle a la izquierda, resumen y acciones a la derecha.
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <article className="flex flex-col gap-3 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-2xs">
        {/* La cabecera cierra la sesión. Sólo la cabecera: dentro de la tarjeta abierta hay
            botones propios (Editar, Usar sesión) y un clic global se los comería. */}
        <header
          role="button"
          tabIndex={0}
          aria-expanded={true}
          data-event-id="planning.library.open"
          onClick={onToggle}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onToggle();
            }
          }}
          className="flex cursor-pointer items-start gap-3 rounded-[10px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <GripVertical size={16} className="mt-2 shrink-0 text-[color:var(--color-label)]" />
          <div className="flex shrink-0 items-center gap-1.5">
            {session.sports.map((sport) => (
              <SportTile key={sport.code} sport={sport} size={38} />
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
              {session.name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {session.badges.map((badge) => (
                <span
                  key={badge.id}
                  className={cn(
                    'rounded-full px-2 py-0.5 text-2xs font-semibold',
                    badge.tone === 'accent'
                      ? 'bg-[color:var(--color-accent-soft)] text-[color:var(--color-text-strong)]'
                      : badge.tone === 'info'
                        ? 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)]'
                        : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]',
                  )}
                >
                  {badge.label}
                </span>
              ))}
            </div>
          </div>
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-[8px] text-[color:var(--color-text-muted)]"
          >
            <ChevronDown size={18} className="rotate-180" />
          </span>
        </header>

        {/* Cinta de totales */}
        <div className="flex flex-wrap items-start gap-x-10 gap-y-3 rounded-[12px] bg-[color:var(--color-surface-inset)] px-4 py-3">
          {session.totals.map((total) => (
            <Metric key={total.id} metric={total} />
          ))}
        </div>

        <div className="flex flex-col">
          {session.activities.map((activity) => (
            <ActivityRow
              key={activity.id}
              activity={activity}
              expanded={expandedActivityIds.includes(activity.id)}
              onToggle={() => onToggleActivity(activity.id)}
              onEdit={() => onEditActivity(activity.id)}
              expandedWorkIds={expandedWorkIds}
              onToggleWork={onToggleWork}
              t={t}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[12px] bg-[color:var(--color-surface-inset)] px-4 py-3">
          <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
            {session.totalLabel}
          </span>
          <span className="flex items-center gap-2">
            <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
              {session.durationLabel}
            </span>
            {session.loadLabel && (
              <span className="rounded-full bg-[color:var(--color-accent-soft)] px-2 py-0.5 text-2xs font-bold text-[color:var(--color-text-strong)]">
                {session.loadLabel}
              </span>
            )}
          </span>
        </div>

        <div className="flex justify-center">
          <Button
            variant="secondary"
            eventId="planning.library.open"
            onClick={onUse}
            className="rounded-[999px] px-6"
          >
            {t.use_session}
          </Button>
        </div>
      </article>

      {/* Resumen + acciones */}
      <aside className="flex flex-col gap-5 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-2xs">
        <h4 className="font-[family-name:var(--font-display)] text-lg font-bold text-[color:var(--color-text-strong)]">
          {t.summary_title}
        </h4>

        <section className="flex flex-col gap-2">
          <h5 className="text-2xs font-semibold uppercase tracking-[0.6px] text-[color:var(--color-label)]">
            {t.zone_time}
          </h5>
          <ZoneBar zones={session.zones} className="h-2.5" />
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {session.zones.map((z) => (
              <span key={z.zone} className="flex items-center gap-1.5 text-xs">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: z.color }}
                />
                <span className="font-bold text-[color:var(--color-text-strong)]">{z.zone}</span>
                <span className="text-[color:var(--color-text-muted)]">
                  {z.minutes} {t.min_suffix}
                </span>
              </span>
            ))}
          </div>
        </section>

        {session.splits.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h5 className="text-2xs font-semibold uppercase tracking-[0.6px] text-[color:var(--color-label)]">
              {t.by_sport}
            </h5>
            {session.splits.map((split) => (
              <div key={split.sport.code} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <SportTile sport={split.sport} size={26} />
                  <span className="flex-1 truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
                    {split.sport.label}
                  </span>
                  <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    {split.minutesLabel}
                  </span>
                  {split.loadLabel && (
                    <span className="rounded-full bg-[color:var(--color-accent-soft)] px-1.5 py-0.5 text-3xs font-bold text-[color:var(--color-text-strong)]">
                      {split.loadLabel}
                    </span>
                  )}
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${split.pct}%`,
                      backgroundColor: split.sport.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-4">
          <h5 className="text-2xs font-semibold uppercase tracking-[0.6px] text-[color:var(--color-label)]">
            {t.actions}
          </h5>
          <Button variant="primary" eventId="planning.library.open" onClick={onSchedule}>
            {t.action_schedule}
          </Button>
          <Button variant="secondary" eventId="planning.library.open" onClick={onAssign}>
            {t.action_assign}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" eventId="planning.library.open" onClick={onDuplicate}>
              {t.action_duplicate}
            </Button>
            <Button variant="secondary" eventId="planning.library.open" onClick={onShare}>
              {t.action_share}
            </Button>
          </div>
        </section>
      </aside>
    </div>
  );
}

export function LibraryView({
  tab,
  tabCounts,
  onTabChange,
  sportFilters,
  selectedSport,
  onSelectSport,
  sessions,
  expandedSessionId,
  onToggleSession,
  expandedActivityIds,
  onToggleActivity,
  expandedWorkIds,
  onToggleWork,
  onUseSession,
  onEditActivity,
  onSchedule,
  onAssign,
  onDuplicate,
  onShare,
  onGenerateWithSiku,
  onNewSession,
  items,
  loading,
  error,
  query,
  onQueryChange,
  onOpen,
  seasons,
  applyTarget,
  applyPending,
  onApplyClose,
  onApply,
}: LibraryViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).library;
  const kindLabel: Record<LibraryItem['kind'], string> = {
    activity: t.kind_activity,
    session: t.kind_session,
    workout: t.kind_workout,
    plan: t.kind_plan,
  };
  const tabs: { key: LibraryTab; label: string; count: number }[] = [
    { key: 'all', label: t.filter_all, count: tabCounts.all },
    { key: 'activities', label: t.tab_activities, count: tabCounts.activities },
    { key: 'sessions', label: t.tab_sessions, count: tabCounts.sessions },
    { key: 'plans', label: t.tab_plans, count: tabCounts.plans },
  ];

  return (
    <div data-page-id="PAGE-R017-Library" data-figma-frame="R017" className="flex flex-col gap-5">
      {/* Cabecera */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h1>
          <Text tone="muted" className="text-sm">
            {t.subtitle}
          </Text>
        </div>
        <div className="flex w-full sm:w-auto flex-wrap sm:flex-nowrap items-center gap-2.5">
          <Button
            variant="secondary"
            eventId="planning.library.open"
            onClick={onGenerateWithSiku}
            className="flex-1 justify-center sm:flex-none"
          >
            <Sparkles size={15} strokeWidth={2} />
            {t.generate_with_siku}
          </Button>
          <Button
            variant="primary"
            eventId="planning.library.open"
            onClick={onNewSession}
            className="flex-1 justify-center sm:flex-none"
          >
            <Plus size={15} strokeWidth={2} />
            {t.new_session}
          </Button>
        </div>
      </header>

      {/* PESTAÑAS. Eran cuatro píldoras sueltas —sin contenedor— y la activa se pintaba
          invirtiendo la tinta: fondo negro y texto en color de superficie. Esa inversión es
          la que en esta app marca lo IRREVERSIBLE (el botón de borrar de los diálogos), así
          que la pestaña donde ya estabas pesaba más que el botón «Nueva sesión» de arriba.
          El contador tampoco se leía igual en las dos: iba en chapa translúcida sobre negro
          y en chapa gris sobre blanco, o sea que la misma cifra cambiaba de forma al
          seleccionar. Con la cápsula, el activo se marca por relieve y el contador es uno.
          El `data-event-id` a mano tampoco medía nada: era `planning.library.open` —el mismo
          que abrir un elemento— y no llevaba cuál de las cuatro. */}
      <TabBar
        id="library"
        ariaLabel={t.title}
        eventId="planning.library.tab.select"
        value={tab}
        onChange={onTabChange}
        tabs={tabs}
      />

      {/* El panel envuelve TODO lo que cambia al conmutar —filtros, buscador, listas y
          estados de carga/error/vacío—, no sólo la lista: si el `tabpanel` empezara en la
          lista, el lector de pantalla no anunciaría como parte del panel el buscador que
          también cambia. Lleva las clases de la columna porque el padre reparte el hueco
          con `gap-5` y ahora hay un nivel más entre medias. */}
      <div {...tabPanelProps('library', tab)} className="flex flex-col gap-5">
        {/* --- SPORT FILTERS (Only for sessions) --- */}
        {tab === 'sessions' && (
          <div className="flex flex-wrap items-center gap-2">
            {sportFilters.map((sport) => {
              const active = sport.code === selectedSport;
              return (
                <button
                  key={sport.code || 'all'}
                  type="button"
                  aria-pressed={active}
                  data-event-id="planning.library.open"
                  onClick={() => onSelectSport(sport.code)}
                  className={cn(
                    'flex items-center gap-2 rounded-[999px] border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold transition-colors',
                    active
                      ? 'border-transparent bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                      : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
                  )}
                >
                  {sport.code ? <SportTile sport={sport} size={26} /> : <span className="pl-2" />}
                  {sport.label}
                  <span
                    className={cn(
                      'text-xs font-bold',
                      active
                        ? 'text-[color:var(--color-surface)]/70'
                        : 'text-[color:var(--color-label)]',
                    )}
                  >
                    {sport.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* --- SEARCH INPUT --- */}
        {(tab === 'activities' || tab === 'plans' || tab === 'all') && (
          <Input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t.search_placeholder}
            aria-label={t.search_label}
            className="max-w-md w-full"
          />
        )}

        {/* --- LOADING --- */}
        {loading &&
          (tab === 'sessions' ? (
            <div className="flex flex-col gap-3">
              {['a', 'b'].map((k) => (
                <div
                  key={k}
                  className="h-[86px] animate-pulse rounded-[18px] bg-[color:var(--color-surface-inset)]"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {['a', 'b', 'c'].map((k) => (
                <div
                  key={k}
                  className="h-[124px] animate-pulse rounded-[14px] bg-[color:var(--color-surface-inset)]"
                />
              ))}
            </div>
          ))}

        {/* --- ERROR --- */}
        {!loading && error && (
          <Text tone="muted" className="text-sm text-[color:var(--color-danger)]">
            {t.error}
          </Text>
        )}

        {/* --- EMPTY STATE --- */}
        {!loading && !error && sessions.length === 0 && items.length === 0 && (
          <Text tone="muted" className="text-sm">
            {query ? t.empty_search : t.empty}
          </Text>
        )}

        {/* --- SESSIONS LIST --- */}
        {!loading && !error && (tab === 'sessions' || tab === 'all') && sessions.length > 0 && (
          <div className="flex flex-col gap-3">
            {sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                expanded={session.id === expandedSessionId}
                expandedActivityIds={expandedActivityIds}
                expandedWorkIds={expandedWorkIds}
                onToggle={() => onToggleSession(session.id)}
                onToggleActivity={onToggleActivity}
                onToggleWork={onToggleWork}
                onUse={() => onUseSession(session.id)}
                onEditActivity={(activityId) => onEditActivity(session.id, activityId)}
                onSchedule={() => onSchedule(session.id)}
                onAssign={() => onAssign(session.id)}
                onDuplicate={() => onDuplicate(session.id)}
                onShare={() => onShare(session.id)}
                t={t}
              />
            ))}
          </div>
        )}

        {/* --- ITEMS GRID --- */}
        {!loading &&
          !error &&
          (tab === 'activities' || tab === 'plans' || tab === 'all') &&
          items.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-2 rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[color:var(--color-text-strong)]">
                      {item.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-[color:var(--color-surface-inset)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
                      {kindLabel[item.kind]}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-[color:var(--color-border)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
                      {item.sport}
                    </span>
                    {item.durationMin !== undefined && (
                      <span className="rounded-full border border-[color:var(--color-border)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
                        {item.durationMin} {t.min_suffix}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <Text tone="muted" className="text-xs">
                      {item.description}
                    </Text>
                  )}
                  <Button
                    variant="secondary"
                    eventId="planning.library.open"
                    onClick={() => onOpen(item)}
                    className="mt-auto self-start"
                  >
                    {t.open}
                  </Button>
                </article>
              ))}
            </div>
          )}
      </div>

      <TemplateApplyDialog
        open={applyTarget !== null}
        template={applyTarget}
        seasons={seasons}
        pending={applyPending}
        onOpenChange={onApplyClose}
        onApply={onApply}
      />
    </div>
  );
}

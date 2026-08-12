'use client';

// Hoja de cálculo "VOLUMEN / TIEMPO" — fuente de diseño: Figma nodo 17643:17757
// ("R7 Hoja de cálculo"). Panel interno del creator (como PlanningChartFrame):
// lee el planning activo del store y deriva la tabla meso → micro → zonas.
// Mapeo determinista de zonas: Zona 1 = sesiones 'low' · Zona 2 = 'moderate' ·
// Zona 3 = 'high' + 'maximal'. Colores de chips en lib/planning-palette.ts
// (lib/ queda fuera del scan de hex de features/).
// Las celdas de zona son EDITABLES: el commit escribe en el store vía
// setMicroZoneTime, así la gráfica, el editor y la línea temporal (mismo store)
// lo reflejan al instante. Σ Zona, % y la fila Total son derivadas (read-only).

import { SHEET_ZONE_COLORS } from '@/lib/planning-palette';
import { cn } from '@/lib/utils/cn';
import { useEffect, useMemo, useRef, useState } from 'react';
import { mesoColor, microColor } from '../lib/planning-colors';
import { type SheetZone, usePlanningCreatorStore } from '../store';
import { MICRO_FOCUS_LABELS } from './planning-editor';

interface MicroColumn {
  id: string;
  name: string;
  focusLabel: string;
  macroIdx: number;
  mesoIdx: number;
  microIdx: number;
  /** Minutos por zona (Z1 low · Z2 moderate · Z3 high+maximal). */
  zones: [number, number, number];
  total: number;
  /** Sin días no hay dónde colgar sesiones nuevas → celda no editable. */
  daysCount: number;
}

interface MesoSpan {
  id: string;
  name: string;
  macroIdx: number;
  mesoIdx: number;
  /** Nº de columnas de micro que abarca la pill. */
  microCount: number;
}

const ZONE_ROWS: Array<{ label: string; color: string }> = [
  { label: 'Zona 1', color: SHEET_ZONE_COLORS.z1 },
  { label: 'Zona 2', color: SHEET_ZONE_COLORS.z2 },
  { label: 'Zona 3', color: SHEET_ZONE_COLORS.z3 },
];

export function VolumeTimeSheet() {
  const planning = usePlanningCreatorStore((s) => s.active);
  const setMicroZoneTime = usePlanningCreatorStore((s) => s.setMicroZoneTime);

  const { mesoSpans, microCols } = useMemo(() => {
    const spans: MesoSpan[] = [];
    const cols: MicroColumn[] = [];
    planning.macrocycles.forEach((macro, macroIdx) => {
      macro.mesocycles.forEach((meso, mesoIdx) => {
        if (meso.microcycles.length === 0) return;
        spans.push({
          id: meso.id,
          name: meso.name,
          macroIdx,
          mesoIdx,
          microCount: meso.microcycles.length,
        });
        meso.microcycles.forEach((micro, microIdx) => {
          const zones: [number, number, number] = [0, 0, 0];
          for (const day of micro.days) {
            for (const session of day.sessions) {
              const zoneIdx =
                session.intensity === 'low' ? 0 : session.intensity === 'moderate' ? 1 : 2;
              zones[zoneIdx] += session.duration_min;
            }
          }
          cols.push({
            id: micro.id,
            name: micro.name,
            focusLabel: MICRO_FOCUS_LABELS[micro.focus],
            macroIdx,
            mesoIdx,
            microIdx,
            zones,
            total: zones[0] + zones[1] + zones[2],
            daysCount: micro.days.length,
          });
        });
      });
    });
    return { mesoSpans: spans, microCols: cols };
  }, [planning.macrocycles]);

  const zoneTotals = useMemo(
    () =>
      [0, 1, 2].map((z) => microCols.reduce((acc, col) => acc + (col.zones[z] ?? 0), 0)) as [
        number,
        number,
        number,
      ],
    [microCols],
  );
  const grandTotal = zoneTotals[0] + zoneTotals[1] + zoneTotals[2];

  return (
    <div
      className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
      data-component-id="CMP-R013-VOLUME-SHEET"
    >
      <header className="flex items-center gap-3 border-b border-[color:var(--color-border)] px-4 py-2">
        <span className="text-xs font-bold uppercase tracking-wide text-[color:var(--color-text-strong)]">
          VOLUMEN / TIEMPO
        </span>
      </header>

      <div className="tv-fade-up p-5">
        {planning.macrocycles.length === 0 || microCols.length === 0 ? (
          <EmptySheet />
        ) : (
          <div className="overflow-x-auto">
            <div
              className="grid items-center gap-x-2 gap-y-2"
              style={{
                // 1ª col: labels con ancho contenido · N cols de micro iguales ·
                // Σ y % al final. Con muchos micros el scroll queda dentro del panel.
                gridTemplateColumns: `minmax(max-content, auto) repeat(${microCols.length}, minmax(0, 1fr)) max-content max-content`,
                minWidth: `${microCols.length * 64 + 240}px`,
              }}
            >
              {/* Fila 1 — Mesociclo: pill ancha por meso, abarca sus micros */}
              <RowLabel>Mesociclo</RowLabel>
              {mesoSpans.map((meso) => (
                <div
                  key={meso.id}
                  className="flex h-7 min-w-0 items-center justify-center truncate rounded-[var(--radius-md)] px-2 text-xs font-semibold text-white"
                  style={{
                    gridColumn: `span ${meso.microCount}`,
                    backgroundColor: mesoColor(meso.macroIdx, meso.mesoIdx),
                  }}
                  title={meso.name}
                >
                  <span className="truncate">{meso.name}</span>
                </div>
              ))}
              <span aria-hidden />
              <span aria-hidden />

              {/* Fila 2 — Microciclo: una pill por micro */}
              <RowLabel>Microciclo</RowLabel>
              {microCols.map((col) => (
                <div
                  key={col.id}
                  className="flex h-7 min-w-0 items-center justify-center truncate rounded-[var(--radius-md)] px-1.5 text-xs font-semibold text-white"
                  style={{
                    backgroundColor: microColor(col.macroIdx, col.mesoIdx, col.microIdx),
                  }}
                  title={col.name}
                >
                  <span className="truncate">{col.name}</span>
                </div>
              ))}
              <span aria-hidden />
              <span aria-hidden />

              {/* Fila 3 — Tipo de micro + cabeceras Σ / % */}
              <RowLabel>Tipo micro</RowLabel>
              {microCols.map((col) => (
                <span
                  key={col.id}
                  className="truncate text-center text-2xs text-[color:var(--color-text-muted)]"
                  title={col.focusLabel}
                >
                  {col.focusLabel}
                </span>
              ))}
              <span className="px-1 text-center text-2xs font-semibold text-[color:var(--color-text-muted)]">
                Σ Zona
              </span>
              <span className="px-1 text-center text-2xs font-semibold text-[color:var(--color-text-muted)]">
                %
              </span>

              {/* Filas 4-6 — Zonas 1/2/3 */}
              {ZONE_ROWS.map((zone, zoneIdx) => (
                <ZoneRow
                  key={zone.label}
                  label={zone.label}
                  color={zone.color}
                  zoneIdx={zoneIdx}
                  cols={microCols}
                  zoneTotal={zoneTotals[zoneIdx] ?? 0}
                  grandTotal={grandTotal}
                  onCommit={(microId, minutes) =>
                    setMicroZoneTime(microId, (zoneIdx + 1) as SheetZone, minutes)
                  }
                />
              ))}

              {/* Separador */}
              <div
                className="h-px bg-[color:var(--color-border-soft)]"
                style={{ gridColumn: '1 / -1' }}
                aria-hidden
              />

              {/* Fila Total */}
              <RowLabel strong>Total</RowLabel>
              {microCols.map((col) => (
                <SheetChip key={col.id} minutes={col.total} muted />
              ))}
              <div className="flex h-7 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-zone-grand-total)] px-2 text-xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
                {formatHM(grandTotal)}
              </div>
              <span className="px-1 text-center text-xs font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                100%
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ZoneRow({
  label,
  color,
  zoneIdx,
  cols,
  zoneTotal,
  grandTotal,
  onCommit,
}: {
  label: string;
  color: string;
  zoneIdx: number;
  cols: MicroColumn[];
  zoneTotal: number;
  grandTotal: number;
  onCommit: (microId: string, minutes: number) => void;
}) {
  const pct = grandTotal > 0 ? Math.round((zoneTotal / grandTotal) * 100) : 0;
  return (
    <>
      <span className="flex items-center gap-1.5 pr-2 text-xs font-semibold text-[color:var(--color-text-strong)]">
        <span
          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden
        />
        {label}
      </span>
      {cols.map((col) => (
        <EditableZoneChip
          key={col.id}
          minutes={col.zones[zoneIdx] ?? 0}
          color={color}
          zoneLabel={label}
          microName={col.name}
          canEdit={col.daysCount > 0}
          onCommit={(minutes) => onCommit(col.id, minutes)}
        />
      ))}
      <div className="flex h-7 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] px-2 text-xs font-semibold tabular-nums text-[color:var(--color-text-strong)]">
        {formatHM(zoneTotal)}
      </div>
      <span className="px-1 text-center text-xs tabular-nums text-[color:var(--color-text-muted)]">
        {pct}%
      </span>
    </>
  );
}

// Celda de zona editable: click/Enter → input inline H:MM (o minutos sueltos),
// commit en Enter/blur, Escape cancela; entrada inválida → revert silencioso.
function EditableZoneChip({
  minutes,
  color,
  zoneLabel,
  microName,
  canEdit,
  onCommit,
}: {
  minutes: number;
  color: string;
  zoneLabel: string;
  microName: string;
  canEdit: boolean;
  onCommit: (minutes: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const startEditing = () => {
    if (!canEdit) return;
    cancelledRef.current = false;
    setDraft(formatHM(minutes));
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    if (cancelledRef.current) return;
    const parsed = parseHM(draft);
    if (parsed === null || parsed === minutes) return; // inválido o sin cambio → revert
    onCommit(parsed);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelledRef.current = true;
            setEditing(false);
          }
        }}
        aria-label={`Editar tiempo ${zoneLabel} de ${microName}`}
        className="h-7 w-full min-w-0 rounded-[var(--radius-md)] border border-[color:var(--color-primary)] bg-[color:var(--color-surface)] px-1 text-center text-xs font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEditing}
      disabled={!canEdit}
      aria-label={`Editar tiempo ${zoneLabel} de ${microName}`}
      title={canEdit ? undefined : 'Añade días al microciclo para editar su volumen'}
      className={cn(
        'flex h-7 items-center justify-center rounded-[var(--radius-md)] px-1.5 text-xs font-semibold tabular-nums text-[color:var(--color-text-strong)]',
        canEdit &&
          'cursor-pointer transition-shadow hover:ring-2 hover:ring-[color:var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]',
        // Sin tiempo en la zona → chip atenuado (más limpio que dejar hueco).
        minutes === 0 && 'opacity-40 hover:opacity-100',
      )}
      style={{ backgroundColor: color }}
    >
      {formatHM(minutes)}
    </button>
  );
}

function SheetChip({
  minutes,
  color,
  muted,
}: {
  minutes: number;
  color?: string;
  muted?: boolean;
}) {
  const isZero = minutes === 0;
  return (
    <div
      className={cn(
        'flex h-7 items-center justify-center rounded-[var(--radius-md)] px-1.5 text-xs font-semibold tabular-nums text-[color:var(--color-text-strong)]',
        muted && 'bg-[color:var(--color-surface-muted)]',
        // Sin tiempo en la zona → chip atenuado (más limpio que dejar hueco).
        isZero && 'opacity-40',
      )}
      style={color ? { backgroundColor: color } : undefined}
    >
      {formatHM(minutes)}
    </div>
  );
}

function RowLabel({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <span
      className={cn(
        'pr-2 text-xs text-[color:var(--color-text-muted)]',
        strong && 'font-semibold text-[color:var(--color-text-strong)]',
      )}
    >
      {children}
    </span>
  );
}

function EmptySheet() {
  return (
    <div className="flex min-h-[180px] items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-4 py-8 text-center">
      <p className="max-w-[320px] text-xs leading-snug text-[color:var(--color-text-muted)]">
        Crea un macrociclo con microciclos para ver la hoja de volumen por zonas.
      </p>
    </div>
  );
}

function formatHM(min: number): string {
  const hours = Math.floor(min / 60);
  const rem = Math.round(min % 60);
  return `${hours}:${String(rem).padStart(2, '0')}`;
}

// Acepta "H:MM" (2:30) o minutos sueltos ("90" → 1:30). Inválido → null.
function parseHM(raw: string): number | null {
  const t = raw.trim();
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(\d+):([0-5]?\d)$/.exec(t);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return null;
}

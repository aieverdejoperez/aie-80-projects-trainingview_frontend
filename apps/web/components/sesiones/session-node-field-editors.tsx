'use client';

// Editores de campo de un nodo V6 (zona, volumen, descanso, ritmo, estilo, material,
// intención, nota) — extraídos de `session-block-tree.tsx` (donde vivían mezclados con
// el renderer del árbol) para que los reutilice también `session-node-create-form.tsx`.
//
// Mismo lenguaje visual en todos: borde solo cuando el campo está activo
// (`focus-within`), sin steppers -/+ (se escribe la cifra), confirma al salir del campo
// o con Intro. Los nuevos (`StyleEditor`, `GearEditor`, `IntentEditor`, `NoteEditor`)
// siguen el mismo patrón que los que ya existían.

import type { ActivityType } from '@/lib/data/calendar-types';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseType, V6RestMode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import {
  findZoneForMetric,
  formatRangeForZone,
  parseMetricValue,
} from '@/shared/athlete-profile/zone-mapping';
import { resolveSportFieldConfig } from '@/shared/session-format';
import { getZoneColorInfo } from '@/shared/ui';
import * as Popover from '@radix-ui/react-popover';
import { Check } from 'lucide-react';
import { useState } from 'react';

/**
 * Zona: relleno SÓLIDO del color de la zona con tinta onyx, igual que en el cuerpo del
 * árbol y que en el Figma — un mismo Z2 no puede verse "fuerte" en un sitio y "lavado"
 * en otro.
 */
export function resolveZone(zone: string) {
  const info = getZoneColorInfo(zone);
  return {
    fg: 'var(--color-text-strong)',
    bg: info.token,
    ring: 'transparent',
  };
}

const FIELD_LABEL_CLASS =
  'px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]';

/** Wrapper popover compartido para todos los editores de chip. */
export function EditPopover({
  trigger,
  children,
  align = 'center',
  width = 220,
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  width?: number;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          className="z-50 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-2 shadow-[var(--shadow-lg)]"
          style={{ minWidth: width }}
        >
          {children}
          <Popover.Arrow className="fill-[color:var(--color-border)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Editor de Zona · las CINCO zonas del tema (Z1-Z5). Z0 no existe en la app. */
export function ZoneEditor({
  current,
  onChange,
}: {
  current: string;
  onChange: (zone: string, autoFillPace?: string | null) => void;
}) {
  const ZONES: Array<{ id: string; label: string }> = [
    { id: 'Z1', label: 'Suave · conv.' },
    { id: 'Z2', label: 'Aeróbico fondo' },
    { id: 'Z3', label: 'Tempo' },
    { id: 'Z4', label: 'Umbral' },
    { id: 'Z5', label: 'VO2max' },
  ];
  const baseCurrent = (current.match(/Z\d/) ?? [''])[0];

  // Auto-fill logic
  const topologicalBands = useSessionEditorStore((s) => s.topologicalBands);

  const handleSelect = (zoneId: string) => {
    let autoFillPace: string | null = null;
    if (topologicalBands && topologicalBands.length > 0) {
      const range = formatRangeForZone(zoneId, topologicalBands);
      if (range) {
        autoFillPace = range;
      }
    }
    onChange(zoneId, autoFillPace);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>Zona de intensidad</p>
      <div className="grid grid-cols-3 gap-1">
        {ZONES.map((z) => {
          const c = resolveZone(z.id);
          const active = baseCurrent === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => handleSelect(z.id)}
              aria-pressed={active}
              className={cn(
                'relative flex flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-[transform,box-shadow] duration-100',
                'hover:brightness-95 focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]',
                active
                  ? 'scale-[1.03] ring-2 ring-[color:var(--color-text-strong)] ring-offset-1 ring-offset-[color:var(--color-surface)]'
                  : 'ring-1 ring-inset ring-black/5',
              )}
              style={{
                backgroundColor: c.bg,
                color: c.fg,
                boxShadow: `inset 0 0 0 1px ${c.ring}`,
              }}
            >
              <span className="font-mono text-xs font-bold tabular-nums">{z.id}</span>
              <span className="text-3xs font-medium opacity-80">{z.label}</span>
              {active && (
                <span
                  aria-hidden
                  className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Editor numérico de Volumen y Repeticiones.
 *
 * SIN botones -/+, que es regla del proyecto y no un capricho: para pasar de 4×100 a
 * 12×100 hacían falta ocho clics, y con `step = 25` en metros llegar a 800 desde 100 eran
 * veintiocho. Se escribe la cifra y ya está — que es lo que hace cualquiera que sepa
 * cuánto quiere nadar.
 *
 * El valor se confirma al SALIR del campo o con Intro, no en cada tecla: tecleando "12" un
 * `onChange` por pulsación grabaría primero un "1" y el árbol entero parpadearía a 1×100.
 */
export function NumberEditor({
  label,
  ariaLabel,
  current,
  unit,
  min = 1,
  max = 9999,
  onChange,
}: {
  label: string;
  /**
   * Cuando `label` va vacío (la llamada ya pinta su propia cabecera, p. ej. Volumen con
   * selector de unidad en `SessionNodeCreateForm`) el `aria-label` del input NO puede
   * quedarse vacío también: sería un campo sin nombre para lectores de pantalla.
   */
  ariaLabel?: string;
  current: string;
  unit: string;
  /** Aceptado y no usado: lo pasan las llamadas de volumen. Sin steppers no hay paso. */
  step?: number;
  min?: number;
  max?: number;
  onChange: (value: string) => void;
}) {
  const numericMatch = current.match(/^(\d+(?:\.\d+)?)/);
  const initial = numericMatch ? numericMatch[1] : String(min);
  const [value, setValue] = useState<string>(initial ?? String(min));

  const commit = () => {
    const parsed = Number.parseFloat(value);
    if (Number.isNaN(parsed)) {
      setValue(initial ?? String(min));
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    setValue(String(clamped));
    onChange(`${clamped}${unit}`);
  };

  return (
    <div className="flex flex-col gap-2">
      {label && <p className={FIELD_LABEL_CLASS}>{label}</p>}
      <div className="flex items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] focus-within:border-[color:var(--color-text-strong)]">
        <input
          type="text"
          inputMode="decimal"
          value={value}
          aria-label={ariaLabel || label}
          onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ''))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          className="w-full bg-transparent px-2 py-1.5 text-right text-base font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none"
        />
        <span className="px-2 text-xs font-medium text-[color:var(--color-text-muted)]">
          {unit}
        </span>
      </div>
    </div>
  );
}

/** Editor de descanso · toggle d./c. + valor en seg/min. */
export function RestEditor({
  current,
  onChange,
}: {
  current: { mode: V6RestMode; value: string };
  onChange: (rest: { mode: V6RestMode; value: string }) => void;
}) {
  const [mode, setMode] = useState<V6RestMode>(current.mode);
  const [value, setValue] = useState(current.value);
  const commit = (next: { mode?: V6RestMode; value?: string }) => {
    const m = next.mode ?? mode;
    const v = next.value ?? value;
    if (next.mode !== undefined) setMode(next.mode);
    if (next.value !== undefined) setValue(next.value);
    onChange({ mode: m, value: v });
  };
  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>Descanso</p>
      <div className="flex gap-1 rounded-md bg-[color:var(--color-surface-muted)] p-0.5">
        {(['d', 'c'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => commit({ mode: m })}
            className={cn(
              'flex-1 rounded-sm px-2 py-1 font-mono text-2xs font-semibold transition-colors',
              mode === m
                ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
            )}
            title={m === 'd' ? 'Descanso pasivo' : 'Ciclo (trabajo+descanso)'}
          >
            {m}./
          </button>
        ))}
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => commit({ value: e.target.value })}
        placeholder="30''  o  1'30''"
        className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-label)]"
      />
      <p className="px-1 text-2xs text-[color:var(--color-text-faint)]">
        Formato: <code className="font-mono">30''</code> · <code className="font-mono">1'</code> ·{' '}
        <code className="font-mono">1'30''</code>
      </p>
    </div>
  );
}

/** Editor de ritmo objetivo (o potencia/carga, según el rótulo que pase el catálogo del
 *  deporte) · texto libre con hint de formato. */
export function PaceEditor({
  label = 'Ritmo objetivo',
  hint = "1'35/100 · 3:05-3:10",
  current,
  onChange,
}: {
  label?: string;
  hint?: string;
  current: string;
  onChange: (pace: string, autoFillZone?: string | null) => void;
}) {
  const [value, setValue] = useState(current);
  const topologicalBands = useSessionEditorStore((s) => s.topologicalBands);

  const handleBlur = () => {
    let autoFillZone: string | null = null;
    if (value && topologicalBands && topologicalBands.length > 0) {
      // Find primary unit from bands (assume the first band's unit is representative for pace/power)
      const unit = topologicalBands[0]?.unit;
      const numeric = unit ? parseMetricValue(value, unit) : null;
      if (numeric !== null && unit) {
        const matchedBand = findZoneForMetric(numeric, unit, topologicalBands);
        if (matchedBand) {
          // Extraemos la parte Z de la label (ej: "Z2 - Aerobico" -> "Z2")
          const match = matchedBand.label.match(/Z\d/i);
          if (match) autoFillZone = match[0].toUpperCase();
        }
      }
    }
    onChange(value, autoFillZone);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>{label}</p>
      <input
        type="text"
        value={value}
        aria-label={label}
        onChange={(e) => {
          setValue(e.target.value);
        }}
        onBlur={handleBlur}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleBlur();
          }
        }}
        placeholder={hint}
        className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-label)]"
      />
      <p className="px-1 text-2xs text-[color:var(--color-text-faint)]">
        Formato: <code className="font-mono">{hint}</code>
      </p>
    </div>
  );
}

/**
 * Editor de Estilo/Detalle/Ejercicio — select cerrado cuando el deporte trae catálogo
 * (natación: Crol/Esp/Bra…), texto libre cuando no lo tiene (running: terreno; fuerza:
 * nombre del ejercicio). El campo es el mismo slot (`detail` de `session-field-order`)
 * en los 8 deportes; lo que cambia es si hay opciones cerradas o no.
 */
export function StyleEditor({
  label,
  current,
  options,
  onChange,
}: {
  label: string;
  current: string;
  options: readonly string[] | null;
  onChange: (value: string) => void;
}) {
  if (options === null) {
    return (
      <div className="flex flex-col gap-2">
        <p className={FIELD_LABEL_CLASS}>{label}</p>
        <input
          type="text"
          defaultValue={current}
          aria-label={label}
          onBlur={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onChange(e.currentTarget.value);
            }
          }}
          className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-sm font-medium text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]"
        />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>{label}</p>
      <div className="grid grid-cols-2 gap-1">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'rounded-md border px-2 py-1.5 text-left text-xs font-semibold transition-colors',
              current === opt
                ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)]',
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Editor de Material/Equipo — multi-selección por chip, cero jerarquía entre opciones. */
export function GearEditor({
  current,
  options,
  onChange,
}: {
  current: ReadonlyArray<string>;
  options: readonly string[];
  onChange: (value: string[]) => void;
}) {
  const toggle = (opt: string) => {
    onChange(current.includes(opt) ? current.filter((o) => o !== opt) : [...current, opt]);
  };
  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>Material</p>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const active = current.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              aria-pressed={active}
              className={cn(
                'rounded-full border px-2.5 py-1 text-2xs font-semibold transition-colors',
                active
                  ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                  : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)]',
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const INTENT_OPTIONS: ReadonlyArray<V6ExerciseType> = ['Suave', 'Tec', 'Prog', 'Sprint'];

/** Editor de Intención (matiz de la serie) — igual en los 8 deportes. */
export function IntentEditor({
  current,
  onChange,
}: {
  current?: V6ExerciseType;
  onChange: (value: V6ExerciseType) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>Intención</p>
      <div className="grid grid-cols-4 gap-1">
        {INTENT_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'rounded-md border px-1.5 py-1.5 text-2xs font-semibold transition-colors',
              current === opt
                ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)]',
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Editor compuesto de "cantidad" — repeticiones + volumen juntos en un solo popover.
 * En la línea son UN chip ("4×100m"), no dos: partirlo en dos popovers separados abriría
 * fricción para editar lo que se lee como una sola cifra. Cada mitad es opt-in por si el
 * nodo solo tiene una de las dos (una Ronda con repeticiones y sin volumen propio).
 */
export function AmountEditor({
  multiplier,
  volume,
  onChangeMultiplier,
  onChangeVolume,
}: {
  multiplier?: string;
  volume?: string;
  onChangeMultiplier?: (value: string) => void;
  onChangeVolume?: (value: string) => void;
}) {
  const volUnit = volume?.match(/[a-z'']+$/i)?.[0] ?? 'm';
  return (
    <div className="flex flex-col gap-3">
      {onChangeMultiplier && (
        <NumberEditor
          label="Repeticiones"
          current={multiplier ?? '1x'}
          unit="x"
          min={1}
          max={50}
          onChange={onChangeMultiplier}
        />
      )}
      {onChangeVolume && volume !== undefined && (
        <NumberEditor
          label="Volumen"
          current={volume}
          unit={volUnit}
          min={0}
          max={99999}
          onChange={onChangeVolume}
        />
      )}
    </div>
  );
}

/**
 * Editor compuesto de "técnica" — Estilo/Detalle + Material + Intención juntos en un solo
 * popover. En la línea viajan pegados en una sola frase ("Pull - Palas - Suave"): abrir
 * tres popovers para tres palabras de la misma frase sería más fricción que la propia
 * edición. Resuelve el catálogo del DEPORTE de la sesión — natación ofrece un `<select>`
 * de estilos, running texto libre de terreno, etc. (`sport-field-catalog.ts`).
 */
export function TechniqueEditor({
  sportId,
  style,
  material,
  exerciseType,
  onChange,
}: {
  sportId: ActivityType;
  style?: string;
  material?: ReadonlyArray<string>;
  exerciseType?: V6ExerciseType;
  onChange: (patch: {
    style?: string;
    material?: string[];
    exerciseType?: V6ExerciseType;
  }) => void;
}) {
  const catalog = resolveSportFieldConfig(sportId);
  return (
    <div className="flex flex-col gap-3">
      <StyleEditor
        label={catalog.detailLabel}
        current={style ?? ''}
        options={catalog.detailOptions}
        onChange={(value) => onChange({ style: value || undefined })}
      />
      {catalog.gearOptions.length > 0 && (
        <GearEditor
          current={material ?? []}
          options={catalog.gearOptions}
          onChange={(value) => onChange({ material: value.length > 0 ? value : undefined })}
        />
      )}
      <IntentEditor
        current={exerciseType}
        onChange={(value) => onChange({ exerciseType: value })}
      />
    </div>
  );
}

/** Editor de Nota (opcional) — texto libre corto, indicación técnica del entrenador. */
export function NoteEditor({
  current,
  onChange,
}: {
  current: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>Nota (opcional)</p>
      <textarea
        defaultValue={current}
        rows={2}
        aria-label="Nota (opcional)"
        placeholder="Indicación para el atleta…"
        onBlur={(e) => onChange(e.target.value)}
        className="w-full resize-none rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-xs text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]"
      />
    </div>
  );
}

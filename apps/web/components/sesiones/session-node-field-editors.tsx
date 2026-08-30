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
import { interpretarDuracion } from '@/shared/session-format/duracion';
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
    // `info.ink`, no onyx fijo: Z5 con onyx da 2,89:1 y suspende AA. El relleno NO se toca
    // —eso es regla escrita del proyecto—; lo que cambia es la tinta, y sólo en Z5.
    fg: info.ink,
    bg: info.token,
    ring: 'transparent',
  };
}

/**
 * Rótulo de campo. Estaba a `text-2xs` (10,5 px) EN MAYÚSCULAS con `tracking-wider`, y con
 * catorce campos desplegados a la vez el formulario entero se leía como la letra pequeña de
 * un contrato: nada destacaba porque todo gritaba igual.
 *
 * OJO CON EL COLOR, que ya se rompió una vez. La primera versión usaba `--color-label`
 * (#71717a): ese token está elegido para leerse sobre BLANCO (4,83:1) y este formulario va
 * sobre `--color-surface-muted` (#f5f3f3), donde da **4,37:1** — por debajo del 4,5 de WCAG
 * AA. Lo cazó un axe sobre el panel a 430 px: nueve rótulos en rojo, con el fallo repartido
 * por todo el formulario. Con `--color-text-muted` (#454934) da 8,42:1.
 *
 * La lección, que es la que importa: **el rótulo susurra por TAMAÑO y PESO, no lavándole el
 * color al texto.** Guardado en `tests/unit/session/rotulos-legibles-en-el-editor.test.ts`.
 *
 * Ahora susurra — caja de oración, peso medio, gris de tinta apagada (el mismo de los
 * rótulos secundarios de las tarjetas del inicio) — y quien habla es el VALOR, que va a 13-14
 * px en tinta onyx. Es la jerarquía de un formulario de Google: la etiqueta acompaña, el dato
 * manda. Ningún rótulo se ha quitado: sólo han dejado de competir entre ellos.
 */
export const FIELD_LABEL_CLASS =
  'text-xs font-medium leading-none text-[color:var(--color-text-muted)]';

/**
 * Caja de campo COMPUESTA (input + sufijo/toggle dentro del mismo marco). Un solo alto —
 * 36 px— en todos: antes cada campo elegía su `py-*` y una fila de dos columnas salía con
 * los dos lados a distinta altura.
 */
export const FIELD_BOX_CLASS =
  'flex h-9 items-center rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] transition-colors duration-150 focus-within:border-[color:var(--color-text-strong)]';

/** Lo mismo para un `<input>`/`<select>` SUELTO, que es su propia caja. */
export const FIELD_INPUT_CLASS =
  'h-9 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] transition-colors duration-150 outline-none focus:border-[color:var(--color-text-strong)]';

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

  const seleccionada = ZONES.find((z) => z.id === baseCurrent);

  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>Zona de intensidad</p>
      {/*
			  Cinco zonas en una rejilla de TRES columnas dejaban dos huérfanas en una segunda
			  fila: la escala Z1→Z5 no se leía como escala, se leía como un cajón desordenado.
			  En rampa de cinco columnas el orden ES el dato — de suave a máximo, de izquierda a
			  derecha— y ocupa la mitad de alto.

			  El relleno sigue siendo SÓLIDO en las cinco, que es regla escrita del proyecto (un
			  mismo Z2 no puede verse fuerte en el árbol y lavado aquí). Lo que marca la elegida
			  es tinta onyx alrededor: aro de 2 px con separación, y el punto de confirmación
			  arriba. Sin sombra y sin lima, que están reservados.
			*/}
      <div className="grid max-w-[460px] grid-cols-5 gap-1">
        {ZONES.map((z) => {
          const c = resolveZone(z.id);
          const active = baseCurrent === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => handleSelect(z.id)}
              aria-pressed={active}
              title={`${z.id} · ${z.label}`}
              // El nombre accesible NO puede ser solo «Z4»: el texto visible se quedo en la
              // sigla al mover la descripcion a la linea de abajo, asi que un lector de
              // pantalla oiria cinco botones llamados Z1..Z5 y nada mas.
              aria-label={`${z.id} · ${z.label}`}
              className={cn(
                'relative flex h-11 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] transition-[box-shadow,outline] duration-100',
                'hover:brightness-95 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-[color:var(--color-text-strong)]',
                active
                  ? 'ring-[3px] ring-inset ring-[color:var(--color-text-strong)]'
                  : 'ring-1 ring-inset ring-black/10',
              )}
              style={{ backgroundColor: c.bg, color: c.fg }}
            >
              <span
                className={cn(
                  'font-mono text-sm tabular-nums leading-none',
                  active ? 'font-bold' : 'font-semibold',
                )}
              >
                {z.id}
              </span>
              {active && (
                <span
                  aria-hidden
                  className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {/* Los cinco nombres («Suave · conv.», «Aeróbico fondo»…) no caben bajo cinco celdas
			    de 60 px sin partirse en tres líneas cada uno. Van aquí, en una sola línea que
			    dice la elegida — y cada celda los lleva en su `title` para verlos al pasar. */}
      <p className="text-xs leading-none text-[color:var(--color-text-muted)]">
        {seleccionada ? (
          <>
            <span className="font-semibold text-[color:var(--color-text-strong)]">
              {seleccionada.id}
            </span>{' '}
            · {seleccionada.label}
          </>
        ) : (
          <span className="text-[color:var(--color-text-faint)]">
            Sin zona · elige una para fijar la intensidad
          </span>
        )}
      </p>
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
      {/* Tope de ancho: el panel se usa TAMBIEN empotrado a 1.300 px, y sin tope una
			    caja para escribir «12» ocupaba media pantalla. */}
      <div className={cn(FIELD_BOX_CLASS, 'max-w-[180px]')}>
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
          className="min-w-0 w-full bg-transparent px-2.5 text-right text-base font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none"
        />
        <span className="shrink-0 pr-2.5 text-xs font-medium text-[color:var(--color-text-muted)]">
          {unit}
        </span>
      </div>
    </div>
  );
}

/**
 * Editor de descanso · toggle d./c. + el tiempo, que ahora AVISA.
 *
 * Laurent: «error al introducir en el tiempo letras, o si ponen solo números que avise que
 * falta indicar tiempo con comillas». Antes era un `<input type="text">` a pelo: `treinta` se
 * guardaba tal cual y `30` se guardaba sin unidad, así que el árbol pintaba `d./30` — que no
 * dice si son 30 segundos o 30 minutos.
 *
 * Ahora `interpretarDuracion` lee lo escrito y pasan tres cosas distintas:
 *   · se entiende y ya estaba bien  → nada, silencio;
 *   · se entiende pero hay que completarlo (`30`) → se dice qué se ha entendido, en verde
 *     oliva, y al salir del campo se escribe la forma buena;
 *   · no se entiende (`treinta`)   → borde de aviso y el motivo debajo, y NO se guarda.
 *
 * Se avisa mientras se teclea pero sólo se ESCRIBE al salir del campo o con Intro: avisar al
 * vuelo ayuda; reescribirle el texto a alguien que está a mitad de teclear, no.
 */
export function RestEditor({
  current,
  onChange,
}: {
  current: { mode: V6RestMode; value: string };
  onChange: (rest: { mode: V6RestMode; value: string }) => void;
}) {
  const [mode, setMode] = useState<V6RestMode>(current.mode);
  const [value, setValue] = useState(current.value);
  const lectura = interpretarDuracion(value);
  const hayError = lectura.estado === 'error';
  const seVaANormalizar = lectura.estado === 'ok' && lectura.valor !== value.trim();

  const commit = (next: { mode?: V6RestMode; value?: string }) => {
    const m = next.mode ?? mode;
    if (next.mode !== undefined) setMode(next.mode);
    if (next.value !== undefined) setValue(next.value);
    const crudo = next.value ?? value;
    const leido = interpretarDuracion(crudo);
    // Un valor que no se entiende NO viaja al modelo: se queda en pantalla, en rojo, para
    // que se arregle. Guardar «treinta» y seguir es exactamente el fallo que esto arregla.
    if (leido.estado === 'error') return;
    const limpio = leido.estado === 'ok' ? leido.valor : '';
    if (leido.estado === 'ok' && limpio !== crudo) setValue(limpio);
    onChange({ mode: m, value: limpio });
  };

  return (
    <div className="flex flex-col gap-1.5">
      <p className={FIELD_LABEL_CLASS}>Descanso</p>
      <div
        className={cn(
          FIELD_BOX_CLASS,
          'max-w-[220px]',
          // El aviso se marca OSCURECIENDO EL PROPIO BORDE, nunca con un aro suelto alrededor
          // (norma de Laurent, 29-08-2026). Y el color no es la única señal: debajo va el
          // motivo escrito, que es lo que exige WCAG 1.4.1.
          hayError &&
            'border-[color:var(--color-danger)] focus-within:border-[color:var(--color-danger)]',
        )}
      >
        <div className="ml-1 flex shrink-0 gap-0.5 rounded-[var(--radius-sm)] bg-[color:var(--color-surface-muted)] p-0.5">
          {(['d', 'c'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => commit({ mode: m })}
              aria-pressed={mode === m}
              className={cn(
                'rounded-[var(--radius-sm)] px-1.5 py-1 font-mono text-2xs font-semibold transition-colors',
                mode === m
                  ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
              )}
              title={
                m === 'd'
                  ? 'Descanso pasivo entre series'
                  : 'Ciclo: trabajo + descanso dentro del mismo tiempo'
              }
            >
              {m}.
            </button>
          ))}
        </div>
        <input
          type="text"
          value={value}
          aria-label="Descanso"
          aria-invalid={hayError}
          aria-describedby={hayError ? 'descanso-aviso' : undefined}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => commit({})}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit({});
            }
          }}
          placeholder="30'' · 1' · 1'30''"
          className="min-w-0 w-full bg-transparent px-2 text-right font-mono text-sm font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none placeholder:font-normal placeholder:text-[color:var(--color-text-faint)]"
        />
      </div>
      {hayError && (
        <p
          id="descanso-aviso"
          role="alert"
          className="text-xs font-medium leading-tight text-[color:var(--color-danger-strong)]"
        >
          {lectura.motivo}
        </p>
      )}
      {!hayError && seVaANormalizar && lectura.estado === 'ok' && (
        // Se dice lo que se ha ENTENDIDO antes de guardarlo. Sin esto, teclear «30» guarda
        // algo distinto de lo escrito sin que nadie lo vea.
        <p className="text-xs font-medium leading-tight text-[color:var(--color-olive)]">
          Se guardará como <span className="font-mono font-bold">{lectura.valor}</span>
        </p>
      )}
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
        // El pie «Formato: 4'30/km» decía exactamente lo mismo que el `placeholder` que
        // tiene justo encima: una línea de texto por campo, catorce campos, para repetir
        // lo ya escrito. El ejemplo vive en el propio hueco del campo, que es donde se
        // mira al ir a escribir.
        className={cn(
          FIELD_INPUT_CLASS,
          'w-full max-w-[200px] px-2.5 text-center font-mono text-sm font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none placeholder:font-normal placeholder:text-[color:var(--color-text-faint)]',
        )}
      />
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
          placeholder="Asfalto, pista, cuesta…"
          className={cn(
            FIELD_INPUT_CLASS,
            'w-full max-w-[320px] px-2.5 text-sm font-medium text-[color:var(--color-text-strong)] outline-none placeholder:font-normal placeholder:text-[color:var(--color-text-faint)]',
          )}
        />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p className={FIELD_LABEL_CLASS}>{label}</p>
      {/*
			  Diez estilos de natacion en una rejilla de DOS columnas ocupaban cinco filas a
			  todo lo ancho del panel — la mitad del formulario para elegir una palabra. Fichas
			  que fluyen: cada una mide lo que mide su palabra, caben las diez en dos lineas, y
			  es el mismo control que Material justo debajo (una sola gramatica, no dos).
			*/}
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-semibold transition-colors duration-150',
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
                'rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-150',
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
      <div className="grid max-w-[380px] grid-cols-4 gap-1">
        {INTENT_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'rounded-[var(--radius-md)] border px-1.5 py-2 text-xs font-semibold transition-colors duration-150',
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
        className="w-full resize-none rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-2 text-sm leading-relaxed text-[color:var(--color-text-strong)] outline-none transition-colors duration-150 placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-text-strong)]"
      />
    </div>
  );
}

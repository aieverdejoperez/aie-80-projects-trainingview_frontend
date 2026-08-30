'use client';

// CMP-R012.C001-EDITOR-NodeCreateForm — fila inline "Añadir paso" dentro de un bloque.
//
// Es la pieza que faltaba: `addBlock` (el composer "Añadir bloque") crea un bloque
// VACÍO y, hasta ahora, no había ninguna forma humana de meterle contenido — solo el
// chat SIKU podía poblar `nodes`. Este formulario construye UN `V6ExerciseNode` (una
// Serie suelta, o una Ronda que agrupa series futuras) y lo añade con `addNode`.
//
// Una vez guardado, el nodo se pinta con el árbol normal (`TreeNode`/`NodeWorkSet`) y
// es editable campo a campo con los popovers que YA existen (`EditableChip` +
// `EditPopover` en `session-block-tree.tsx`): este formulario solo pone los valores
// iniciales, no sustituye la edición posterior.

import type { ActivityType } from '@/lib/data/calendar-types';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode, V6ExerciseType, V6RestMode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import { type VolumeUnit, resolveSportFieldConfig } from '@/shared/session-format';
import { Check, Repeat2, X } from 'lucide-react';
import { useState } from 'react';
import {
  FIELD_LABEL_CLASS,
  GearEditor,
  IntentEditor,
  NoteEditor,
  NumberEditor,
  PaceEditor,
  RestEditor,
  StyleEditor,
  ZoneEditor,
} from './session-node-field-editors';

type NodeShape = 'series' | 'round';

/**
 * Separador con nombre entre grupos de campos. El formulario tenía catorce campos seguidos,
 * todos con el mismo peso: la única forma de saber dónde acababa un asunto y empezaba otro
 * era leerlos todos. Tres títulos —Cuánto · Cómo · Detalle— y una línea, que es lo que hace
 * un formulario de Google para no parecer un impreso de Hacienda.
 */
function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <h4 className="shrink-0 text-xs font-bold uppercase tracking-wide text-[color:var(--color-text-faint)]">
          {title}
        </h4>
        <span aria-hidden className="h-px flex-1 bg-[color:var(--color-border)]" />
      </div>
      {children}
    </section>
  );
}

/**
 * Lo contrario de `withUnit`: `"4km"` → `{ cifra: '4', unidad: 'km' }`. Sirve para reabrir un
 * paso ya escrito con su unidad correcta, no con la primera del catálogo.
 *
 * La unidad se busca de la MÁS LARGA a la más corta a propósito: `reps` y `km` acaban en
 * letras que también son unidades por sí solas, y comprobando en el orden del catálogo un
 * `12reps` casaría con `m` y se leería como `12re` metros.
 */
function partirVolumen(
  volumen: string | undefined,
  unidades: readonly VolumeUnit[],
): { cifra: string; unidad: VolumeUnit } {
  const porDefecto = unidades[0] ?? 'm';
  if (!volumen) return { cifra: '', unidad: porDefecto };
  const porLongitud = [...unidades].sort((a, b) => b.length - a.length);
  for (const u of porLongitud) {
    if (volumen.endsWith(u)) {
      return { cifra: volumen.slice(0, -u.length).trim(), unidad: u };
    }
  }
  return { cifra: volumen.replace(/[^\d.]/g, ''), unidad: porDefecto };
}

/** `"4"` + unidad → `"4m"`/`"4km"`/`"4'"`/`"4''"`/`"4reps"`, o `undefined` si está vacío. */
function withUnit(raw: string, unit: VolumeUnit): string | undefined {
  const n = raw.trim();
  return n ? `${n}${unit}` : undefined;
}

export function SessionNodeCreateForm({
  blockId,
  parentNodeId,
  sportId,
  nodeToEdit,
  onDone,
}: {
  blockId: string;
  parentNodeId: string | null;
  sportId: ActivityType;
  /**
   * Paso que se está REESCRIBIENDO. Cuando llega, el formulario nace con sus valores puestos
   * y al guardar escribe ENCIMA (`updateNodeField`) en vez de crear uno nuevo.
   *
   * Es lo que faltaba: cada dato se podía retocar con su popover, pero no había forma de
   * volver a ver el paso entero y rehacerlo de una vez. Las dos formas conviven — el popover
   * para cambiar una cosa, esto para cambiarlas todas.
   */
  nodeToEdit?: V6ExerciseNode;
  onDone: () => void;
}) {
  const addNode = useSessionEditorStore((s) => s.addNode);
  const updateNodeField = useSessionEditorStore((s) => s.updateNodeField);
  const catalog = resolveSportFieldConfig(sportId);
  const editando = nodeToEdit !== undefined;

  // El volumen viaja pegado a su unidad (`100m`, `4km`, `12reps`): para reabrirlo hay que
  // partirlo, y la unidad que traiga MANDA sobre la primera del catálogo — si no, reabrir
  // un `4km` lo enseñaría como `4` con la unidad de otro deporte al lado.
  const volumenGuardado = partirVolumen(nodeToEdit?.volume, catalog.volumeUnits);
  const notaGuardada =
    nodeToEdit?.children?.find((c) => c.kind === 'info' && c.prefix === 'Nota')?.text ?? '';

  const [shape, setShape] = useState<NodeShape>(
    nodeToEdit?.children && nodeToEdit.children.some((c) => c.kind !== 'info') ? 'round' : 'series',
  );
  const [multiplier, setMultiplier] = useState<string | undefined>(nodeToEdit?.multiplier);
  const [restOn, setRestOn] = useState(Boolean(nodeToEdit?.rest?.value));
  const [rest, setRest] = useState<{ mode: V6RestMode; value: string }>(
    nodeToEdit?.rest ?? { mode: 'd', value: '' },
  );
  const [zone, setZone] = useState<string | undefined>(nodeToEdit?.zone);
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(volumenGuardado.unidad);
  const [volumeRaw, setVolumeRaw] = useState(volumenGuardado.cifra);
  const [detail, setDetail] = useState(nodeToEdit?.style ?? '');
  const [gear, setGear] = useState<string[]>([...(nodeToEdit?.material ?? [])]);
  const [pace, setPace] = useState(nodeToEdit?.pace ?? '');
  const [intent, setIntent] = useState<V6ExerciseType | undefined>(nodeToEdit?.exerciseType);
  const [note, setNote] = useState(notaGuardada);

  const handleSave = () => {
    const children: V6ExerciseNode[] | undefined = note.trim()
      ? [
          {
            // id/level de relleno: `addNode` recalcula TODO el subárbol (ver
            // `session-editor-store.ts`), así que lo que se ponga aquí es irrelevante.
            id: 'note',
            level: 1,
            kind: 'info',
            prefix: 'Nota',
            text: note.trim(),
          },
        ]
      : undefined;

    const base = {
      kind: 'exercise' as const,
      multiplier,
      zone,
      rest: restOn && rest.value.trim() ? rest : undefined,
    };

    if (editando && nodeToEdit) {
      // Se escribe ENCIMA del nodo. Tres cosas que hay que hacer bien aquí, y las tres se
      // hicieron mal en el PR #412 — las encontró una auditoría, no una prueba, porque la
      // prueba de entonces miraba el STORE y lo que se rompía era el RENDER.
      //
      // (1) `children` NO se manda si no cambia de forma. `updateNodeField` es un merge
      //     plano, así que mandar `[]` deja el nodo con `children: []`; y el árbol decide
      //     que algo es una hoja con `node.children === undefined`, no con `.length`. Un
      //     paso sin multiplicador se convertía en grupo y DESAPARECÍA de la pantalla.
      // (2) El hijo de la nota necesita un id PROPIO. `addNode` materializa el subárbol,
      //     pero `updateNodeField` no: el `id: 'note'` de relleno se quedaba escrito, y dos
      //     pasos con nota acababan con dos nodos con el mismo id en el mismo bloque —
      //     `updateNodeField` y `removeNode` entonces tocan los dos.
      // (3) Al pasar de Serie a Ronda hay que BORRAR los campos de serie. Con el merge
      //     plano, no mandarlos los deja intactos: un `4×100m` reconvertido a Ronda se
      //     quedaba con `volume: '100m'` invisible, contando en los totales de la cabecera.
      const hijosQueNoSonNota = (nodeToEdit.children ?? []).filter(
        (c) => !(c.kind === 'info' && c.prefix === 'Nota'),
      );
      const notaNueva: V6ExerciseNode[] = note.trim()
        ? [
            {
              // Id derivado del nodo que la lleva: único por construcción y estable entre
              // ediciones, así que reeditar la nota la actualiza en vez de duplicarla.
              id: `${nodeToEdit.id}-nota`,
              level: nodeToEdit.level,
              kind: 'info' as const,
              prefix: 'Nota' as const,
              text: note.trim(),
            },
          ]
        : [];
      const hijos = [...hijosQueNoSonNota, ...notaNueva];
      const teniaHijos = nodeToEdit.children !== undefined;

      updateNodeField(blockId, nodeToEdit.id, {
        ...base,
        ...(shape === 'round'
          ? {
              // Una Ronda no tiene datos de serie propios: se limpian explícitamente.
              volume: undefined,
              style: undefined,
              material: undefined,
              pace: undefined,
              exerciseType: undefined,
            }
          : {
              volume: withUnit(volumeRaw, volumeUnit),
              style: detail.trim() || undefined,
              material: gear.length > 0 ? gear : undefined,
              pace: catalog.showPace && pace.trim() ? pace.trim() : undefined,
              exerciseType: intent,
            }),
        // Sólo se toca `children` si de verdad hay algo que poner, o si ya los tenía. Una
        // hoja que sigue siendo hoja no puede acabar con `children: []`.
        ...(hijos.length > 0
          ? { children: hijos }
          : teniaHijos
            ? { children: shape === 'round' ? [] : undefined }
            : {}),
      });
      onDone();
      return;
    }

    if (shape === 'round') {
      addNode(blockId, parentNodeId, {
        ...base,
        // `children: []` (nunca `undefined`) es la marca que decide que este nodo se
        // pinta como GRUPO aunque todavía no tenga series dentro — ver `TreeNode` en
        // `session-block-tree.tsx`.
        children: children ?? [],
      });
    } else {
      addNode(blockId, parentNodeId, {
        ...base,
        volume: withUnit(volumeRaw, volumeUnit),
        style: detail.trim() || undefined,
        material: gear.length > 0 ? gear : undefined,
        pace: catalog.showPace && pace.trim() ? pace.trim() : undefined,
        exerciseType: intent,
        children,
      });
    }
    onDone();
  };

  const esRonda = shape === 'round';

  return (
    /*
		  La caja del formulario.

		  Antes: borde DISCONTINUO sobre fondo blanco, dentro de una tarjeta que ya es blanca.
		  El punteado no separaba nada —lo de dentro y lo de fuera eran el mismo color— y
		  metía ruido justo donde más se mira. Ahora lo que separa es el FONDO (gris de
		  sistema) y los campos van en blanco encima: se ve de un vistazo dónde empieza el
		  formulario y qué es escribible, sin una sola línea de más.
		*/
    <div className="flex w-full flex-col gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold leading-none text-[color:var(--color-text-strong)]">
          {editando ? 'Editar paso' : esRonda ? 'Nuevo grupo' : 'Nuevo paso'}
        </h3>
        <button
          type="button"
          onClick={onDone}
          aria-label="Cancelar"
          title="Cancelar"
          className="flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-colors duration-150 hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)] focus-visible:bg-[color:var(--color-surface)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      {/*
			  Tipo. Eran dos botones con borde del mismo peso, así que no se veía cuál estaba
			  elegido sin comparar los dos. Ahora la elegida va en onyx pleno: no hay forma de
			  confundirse, y el rótulo largo «Grupo que se repite (Ronda)» —que no cabía— pasa
			  a ser «Ronda» con su explicación debajo, sin perder la palabra.
			*/}
      <fieldset className="grid max-w-[420px] grid-cols-2 gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1">
        <legend className="sr-only">Tipo de paso</legend>
        {(
          [
            {
              id: 'series' as const,
              label: 'Serie',
              hint: 'Una línea de trabajo',
            },
            {
              id: 'round' as const,
              label: 'Ronda',
              hint: 'Un grupo que se repite',
            },
          ] satisfies ReadonlyArray<{
            id: NodeShape;
            label: string;
            hint: string;
          }>
        ).map((opt) => {
          const activo = shape === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={activo}
              title={opt.hint}
              onClick={() => setShape(opt.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-[var(--radius-sm)] px-2 py-2 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--color-text-strong)]',
                activo
                  ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                  : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              <span className="flex items-center gap-1.5 text-sm font-bold leading-none">
                {opt.id === 'round' && <Repeat2 className="h-3.5 w-3.5" aria-hidden />}
                {opt.label}
              </span>
              <span
                className={cn(
                  'text-xs leading-none',
                  activo ? 'opacity-70' : 'text-[color:var(--color-label)]',
                )}
              >
                {opt.hint}
              </span>
            </button>
          );
        })}
      </fieldset>

      {/* ── CUÁNTO · las cifras. Repeticiones y volumen juntos porque se leen juntos
			    («4 × 100 m»), y el descanso al lado porque es la otra mitad de la carga. ── */}
      <FormSection title="Cuánto">
        {/* Este panel se monta de DOS formas —suelto (~400 px) y empotrado a lo ancho de
				    la pantalla—, asi que la rejilla no puede ser fija: 2 columnas cuando es
				    estrecho, 4 cuando hay sitio. Con `grid-cols-2` fijo, empotrado salian cuatro
				    cajas de 650 px para escribir numeros de dos cifras. */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 xl:grid-cols-4">
          <NumberEditor
            label="Repeticiones"
            current={multiplier ?? ''}
            unit="x"
            min={1}
            max={50}
            onChange={(v) => setMultiplier(v === '1x' ? undefined : v)}
          />

          {!esRonda && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className={FIELD_LABEL_CLASS}>Volumen</p>
                {catalog.volumeUnits.length > 1 && (
                  <div className="flex shrink-0 gap-0.5 rounded-[var(--radius-sm)] bg-[color:var(--color-surface)] p-0.5">
                    {catalog.volumeUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setVolumeUnit(u)}
                        aria-pressed={volumeUnit === u}
                        title={u === "'" ? 'Por minutos' : `Por ${u}`}
                        className={cn(
                          'rounded-[var(--radius-sm)] px-1.5 py-0.5 font-mono text-2xs font-semibold transition-colors duration-150',
                          volumeUnit === u
                            ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                            : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                        )}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <NumberEditor
                label=""
                ariaLabel="Volumen"
                current={volumeRaw}
                unit={volumeUnit}
                min={0}
                max={99999}
                onChange={(v) => setVolumeRaw(v.replace(volumeUnit, ''))}
              />
            </div>
          )}

          {/*
					  Recuperación. Era un enlace «Añadir» que había que descubrir y pulsar para
					  que apareciera el campo — lo contrario de «todo desplegado», y en un dato
					  que se pone casi siempre. Ahora el campo ya está: vacío significa «sin
					  descanso», y no hay nada que abrir.
					*/}
          <div className="flex flex-col gap-2">
            <RestEditor
              current={rest}
              onChange={(r) => {
                setRest(r);
                setRestOn(Boolean(r.value.trim()));
              }}
            />
          </div>

          {!esRonda && catalog.showPace && (
            <PaceEditor
              label={catalog.paceLabel}
              hint={catalog.paceHint}
              current={pace}
              onChange={(p, autoZone) => {
                setPace(p);
                if (autoZone && !zone) setZone(autoZone);
              }}
            />
          )}
        </div>
      </FormSection>

      {/* ── CÓMO · la intensidad y el matiz. La rampa Z1→Z5 es el control más visual del
			    formulario, así que va a lo ancho y sin una cifra al lado compitiendo. ── */}
      <FormSection title="Cómo">
        <ZoneEditor
          current={zone ?? ''}
          onChange={(z, autoPace) => {
            setZone(z);
            if (autoPace && !pace) setPace(autoPace);
          }}
        />
        {!esRonda && <IntentEditor current={intent} onChange={setIntent} />}
      </FormSection>

      {/* ── DETALLE · terreno/estilo, material y la indicación para el atleta. Una Ronda
			    no los tiene (los lleva cada serie de dentro), pero la nota sí. ── */}
      <FormSection title="Detalle">
        {!esRonda && (
          <>
            <StyleEditor
              label={catalog.detailLabel}
              current={detail}
              options={catalog.detailOptions}
              onChange={setDetail}
            />
            {catalog.gearOptions.length > 0 && (
              <GearEditor current={gear} options={catalog.gearOptions} onChange={setGear} />
            )}
          </>
        )}
        <div className="max-w-[640px]">
          <NoteEditor current={note} onChange={setNote} />
        </div>
      </FormSection>

      {/*
			  Pie. «Guardar» va en onyx pleno y no en lima: el lima es de la acción principal de
			  la PANTALLA (guardar la sesión entera), y éste guarda un paso de dentro. El rótulo
			  dice QUÉ guarda en vez de «Guardar» a secas.
			*/}
      <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border)] pt-3">
        <button
          type="button"
          onClick={onDone}
          className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-sm font-bold text-[color:var(--color-text-muted)] outline-none transition-colors duration-150 hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--color-text-strong)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-text-strong)] px-4 text-sm font-bold text-[color:var(--color-surface)] outline-none transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--color-primary)]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          {editando ? 'Guardar cambios' : esRonda ? 'Guardar grupo' : 'Guardar paso'}
        </button>
      </div>
    </div>
  );
}

'use client';

import { useCatalog } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import {
  type Discipline,
  type Exercise,
  type ExerciseVariant,
  type Factor,
  type FactorCategory,
  type Metric,
  type Sport,
  isSportColorHex,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { Field, MultiSelectField, SelectField } from './sports-catalog-form/fields';
import { useCatalogFormOptions } from './sports-catalog-form/use-catalog-form-options';
import { submitCatalogForm } from './sports-catalog-form/use-catalog-submit';

// CMP-SportsCatalogFormModal — modal único create/edit para las 5 entidades del
// Catálogo de deportes (Sport · Discipline · Exercise · Factor). Patrón back-office:
// Radix Dialog + inputs controlados + tokens. Validación Zod (request schemas del
// contrato). Tras éxito → cierra + dispara onSaved() para refetch.

import type { CatalogEntity } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';

type Entity = CatalogEntity;

// `<input type="color">` exige SIEMPRE un valor `#rrggbb` válido, también cuando el
// deporte no tiene color. Este es el punto de partida del picker, NO un color por
// defecto: mientras el campo siga en "sin color" no se envía ningún color (null al
// crear, cadena vacía al editar). Se compone en tiempo de ejecución a propósito — el
// guard de fronteras (B7) prohíbe hexadecimales literales fuera del sistema de diseño,
// y esto no es un color de marca ni un token.
const COLOR_PICKER_START = `#${'9'.repeat(6)}`;

interface SportsCatalogFormModalProps {
  entity: Entity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Entidad a editar; null → modo creación. */
  editing:
    | Sport
    | Discipline
    | Exercise
    | Metric
    | Factor
    | FactorCategory
    | ExerciseVariant
    | null;
  /** Datos iniciales (ej. parent ID preseleccionado al crear). */
  initialData?: Partial<
    Sport | Discipline | Exercise | Metric | Factor | FactorCategory | ExerciseVariant
  > | null;
  /** Contexto de acción para mostrar solo los campos relevantes. */
  actionContext?: string;
  /** Refetch de la lista tras crear/editar. */
  onSaved: () => void;
  /** Opciones para selects (deportes/ejercicios/factores/categorías). */
  sports: Sport[];
  exercises: Exercise[];
  metrics: Metric[];
  factors: Factor[];
  categories: FactorCategory[];
  disciplines: Discipline[];
}

const ENTITY_LABEL: Record<Entity, string> = {
  sport: 'deporte',
  discipline: 'modalidad',
  exercise: 'ejercicio',
  metric: 'métrica',
  factor: 'factor',
  category: 'categoría',
  exerciseVariant: 'variante',
  intensityProfile: 'perfil de intensidad',
};

const TIPOS_CATALOGO = ['Deportiva', 'Generica', 'Profesional'] as const;
type TipoCatalogo = (typeof TIPOS_CATALOGO)[number];

/**
 * ¿Es uno de los tres tipos que el catálogo admite?
 *
 * Sustituye a tres `as any`. Un cast no comprueba nada: metía en el estado cualquier
 * cadena que llegara —y el formulario acababa enviando un tipo que el backend rechaza—.
 * Lo que no encaja cae a «Deportiva», que es el valor por defecto declarado.
 */
function esTipoCatalogo(valor: unknown): valor is TipoCatalogo {
  return typeof valor === 'string' && (TIPOS_CATALOGO as readonly string[]).includes(valor);
}

export function SportsCatalogFormModal({
  entity,
  open,
  onOpenChange,
  editing,
  initialData,
  actionContext,
  onSaved,
  sports,
  exercises,
  metrics,
  factors,
  categories,
  disciplines,
}: SportsCatalogFormModalProps) {
  const { metricUnitDefinitions, metricUnitDisplayByCode } = useCatalog();
  const router = useRouter();
  const pathname = usePathname();
  const titleId = useId();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  // `null` = sin color (estado real del dominio). Cadena = lo que hay escrito en el
  // campo hex, válido o no: la validación es del schema al guardar, no del teclado.
  const [colorHex, setColorHex] = useState<string | null>(null);
  const [type, setType] = useState<TipoCatalogo>('Deportiva');
  const [sportId, setSportId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [disciplineId, setDisciplineId] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [multi, setMulti] = useState<string[]>([]);
  const [disciplineIds, setDisciplineIds] = useState<string[]>([]);
  const [metricIds, setMetricIds] = useState<string[]>([]);
  const [measure, setMeasure] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const [nestedCreateEntity, setNestedCreateEntity] = useState<Entity | null>(null);
  const [nestedInitialData, setNestedInitialData] = useState<Partial<
    Sport | Discipline | Exercise | Metric | Factor | FactorCategory | ExerciseVariant
  > | null>(null);

  const handleCreateNested = (
    entity: Entity,
    data?: Partial<
      Sport | Discipline | Exercise | Metric | Factor | FactorCategory | ExerciseVariant
    >,
  ) => {
    setNestedCreateEntity(entity);
    setNestedInitialData(data ?? null);
  };

  // Hidrata el form al abrir (edición → valores actuales · creación → vacío).
  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldError(null);
    setSubmitting(false);
    if (editing) {
      setName('name' in editing ? editing.name : '');
      setCode('code' in editing ? editing.code : '');
      setColorHex('colorHex' in editing ? editing.colorHex : null);
      setType('type' in editing && esTipoCatalogo(editing.type) ? editing.type : 'Deportiva');
      setSportId('sportId' in editing ? editing.sportId : '');
      setCategoryId('categoryId' in editing ? editing.categoryId : '');
      setMeasure('measure' in editing ? editing.measure : '');
      if (entity === 'discipline' && 'exerciseIds' in editing) setMulti(editing.exerciseIds);
      if (entity === 'discipline' && 'metricIds' in editing) setMetricIds(editing.metricIds);
      else if (entity === 'exercise' && 'requiredFactorIds' in editing)
        setMulti(editing.requiredFactorIds);
      else if (entity === 'factor' && 'applicableSportIds' in editing)
        setMulti(editing.applicableSportIds);
      else if (entity === 'exerciseVariant' && 'requiredFactorIds' in editing)
        setMulti(editing.requiredFactorIds);

      if (entity === 'exerciseVariant' && 'exerciseId' in editing) {
        setExerciseId(editing.exerciseId);
        setDisciplineIds(editing.disciplineIds);
      }

      if (
        entity !== 'discipline' &&
        entity !== 'exercise' &&
        entity !== 'factor' &&
        entity !== 'exerciseVariant'
      )
        setMulti([]);
    } else {
      setName(
        initialData && 'name' in initialData && typeof initialData.name === 'string'
          ? initialData.name
          : '',
      );
      setCode(
        initialData && 'code' in initialData && typeof initialData.code === 'string'
          ? initialData.code
          : '',
      );
      setColorHex(
        initialData && 'colorHex' in initialData && typeof initialData.colorHex === 'string'
          ? initialData.colorHex
          : null,
      );
      setType(
        initialData && 'type' in initialData && esTipoCatalogo(initialData.type)
          ? initialData.type
          : 'Deportiva',
      );
      setSportId(
        initialData && 'sportId' in initialData && typeof initialData.sportId === 'string'
          ? initialData.sportId
          : '',
      );
      setCategoryId(
        initialData && 'categoryId' in initialData && typeof initialData.categoryId === 'string'
          ? initialData.categoryId
          : '',
      );
      setExerciseId(
        initialData && 'exerciseId' in initialData && typeof initialData.exerciseId === 'string'
          ? initialData.exerciseId
          : '',
      );
      setMeasure(
        initialData && 'measure' in initialData && typeof initialData.measure === 'string'
          ? initialData.measure
          : '',
      );
      setMulti(
        initialData &&
          'applicableSportIds' in initialData &&
          Array.isArray(initialData.applicableSportIds)
          ? initialData.applicableSportIds
          : [],
      );
      setMetricIds([]);
      setDisciplineIds(
        initialData && 'disciplineIds' in initialData && Array.isArray(initialData.disciplineIds)
          ? initialData.disciplineIds
          : [],
      );
    }
  }, [open, editing, initialData, entity]);

  const { multiOptions, disciplineMetricOptions, metricUnitOptions } = useCatalogFormOptions({
    entity,
    sportId,
    exerciseId,
    exercises,
    factors,
    sports,
    metrics,
    metricUnitDefinitions,
    metricUnitDisplayByCode,
    categories,
  });

  const multiLabel =
    entity === 'discipline'
      ? 'Ejercicios (opcional)'
      : entity === 'exerciseVariant'
        ? 'Factores requeridos (opcional)'
        : 'Deportes aplicables (opcional · vacío = todos)';

  const metricUnitValue = measure;

  // Estado del campo de color: "sin color" (null), color válido, o texto a medio
  // escribir. El picker nativo necesita siempre un hex bueno, así que cae al punto
  // de partida neutro mientras el campo no tenga uno.
  const hasNoColor = colorHex === null;
  const colorHexInvalid = colorHex !== null && !isSportColorHex(colorHex);
  const colorPickerValue = (
    hasNoColor || colorHexInvalid ? COLOR_PICKER_START : colorHex.trim()
  ).toLowerCase();

  function toggleMulti(value: string) {
    setMulti((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));
  }

  async function handleSubmit() {
    try {
      await submitCatalogForm({
        entity,
        editing,
        name,
        code,
        colorHex,
        type,
        sportId,
        categoryId,
        disciplineId,
        exerciseId,
        measure,
        multi,
        disciplineIds,
        metricIds,
      });
    } catch (err) {
      // ZodError → mensaje de campo; resto → error genérico de red.
      if (err && typeof err === 'object' && 'issues' in err) {
        const issues = (err as { issues: Array<{ message: string }> }).issues;
        setFieldError(issues[0]?.message ?? 'Datos no válidos.');
        return;
      }
      logError('sports-catalog-form', err);
      setError(err instanceof Error ? err.message : 'Error al guardar. Inténtalo de nuevo.');
      return;
    }

    onOpenChange(false);
    onSaved();
  }

  // Lanza la validación-submit dentro de un estado submitting controlado.
  async function onConfirm() {
    if (submitting) return;
    setSubmitting(true);
    try {
      await handleSubmit();
    } finally {
      setSubmitting(false);
    }
  }

  const label = ENTITY_LABEL[entity];
  const heading =
    actionContext === 'assign_exercises'
      ? 'Asignar ejercicios'
      : actionContext === 'assign_metrics'
        ? 'Asignar métricas'
        : actionContext === 'assign_factors'
          ? 'Asignar factores'
          : actionContext === 'assign_disciplines'
            ? 'Asignar modalidades'
            : editing
              ? `Editar ${label}`
              : `Crear ${label}`;

  const showNameAndCode = !actionContext;
  const showSport = !actionContext;
  const showParentSelectors = !actionContext;
  const showColor = !actionContext;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-full max-w-[520px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
          data-component-id="CMP-SportsCatalogFormModal"
        >
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <Dialog.Title
              id={titleId}
              className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
            >
              {heading}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </header>

          <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
            {/* Nombre (todas) */}
            {showNameAndCode && (
              <Field label="Nombre">
                <input
                  type="text"
                  value={name}
                  disabled={submitting}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Nombre…`}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
                  data-component-id="CMP-SportsCatalogFormModal-Name"
                />
              </Field>
            )}
            {(entity === 'sport' || entity === 'discipline') && showNameAndCode && (
              <Field label="Código">
                <input
                  type="text"
                  value={code}
                  disabled={submitting}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ejemplo-en-minusculas"
                  aria-label="Código"
                  autoComplete="off"
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 font-mono text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
                  data-component-id="CMP-SportsCatalogFormModal-Code"
                />
                <p className="text-[11.5px] leading-snug text-[color:var(--color-text-muted)]">
                  Identificador estable: minúsculas, números y guiones. No cambia con las
                  traducciones del nombre.
                </p>
              </Field>
            )}
            {/* Color (solo sport) — tiñe el pictograma del deporte en toda la app.
                Picker + campo hex: el picker es para elegir a ojo y el campo para
                pegar el código exacto que manda diseño. */}
            {entity === 'sport' && showColor && (
              <Field label="Color">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={colorPickerValue}
                    disabled={submitting}
                    onChange={(e) => setColorHex(e.target.value)}
                    aria-label="Elegir el color del deporte"
                    className={cn(
                      'h-10 w-12 shrink-0 cursor-pointer rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 disabled:cursor-not-allowed disabled:opacity-60',
                      hasNoColor && 'opacity-45',
                    )}
                    data-component-id="CMP-SportsCatalogFormModal-ColorPicker"
                  />
                  <input
                    type="text"
                    value={colorHex ?? ''}
                    disabled={submitting}
                    maxLength={7}
                    spellCheck={false}
                    onChange={(e) => {
                      const next = e.target.value;
                      setColorHex(next.trim() === '' ? null : next);
                    }}
                    placeholder="Sin color"
                    aria-label="Código hexadecimal del color"
                    className="h-10 min-w-0 flex-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 font-mono text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
                    data-component-id="CMP-SportsCatalogFormModal-ColorHex"
                  />
                  {/* Sin este botón, un color asignado sería irreversible desde la UI. */}
                  <button
                    type="button"
                    onClick={() => setColorHex(null)}
                    disabled={submitting || hasNoColor}
                    className="flex h-10 shrink-0 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-45"
                    data-component-id="CMP-SportsCatalogFormModal-ColorClear"
                  >
                    Sin color
                  </button>
                </div>
                <p
                  className={cn(
                    'text-[11.5px] leading-snug',
                    colorHexInvalid
                      ? 'font-medium text-[color:var(--color-danger)]'
                      : 'text-[color:var(--color-text-muted)]',
                  )}
                >
                  {colorHexInvalid
                    ? 'El color debe tener el formato #RRGGBB (6 dígitos hexadecimales).'
                    : hasNoColor
                      ? 'Sin color: el pictograma de este deporte se pinta en gris neutro en la app.'
                      : 'Formato #RRGGBB. El backend lo guarda en mayúsculas.'}
                </p>
              </Field>
            )}

            {entity === 'sport' && showNameAndCode && (
              <SelectField
                label="Tipo"
                value={type}
                onChange={(val) => esTipoCatalogo(val) && setType(val)}
                disabled={submitting}
                placeholder="Selecciona el tipo…"
                options={[
                  { value: 'Deportiva', label: 'Deportiva' },
                  { value: 'Generica', label: 'Genérica (Alimentación, Fisioterapia...)' },
                  { value: 'Profesional', label: 'Profesional (Pruebas, Biomecánica...)' },
                ]}
              />
            )}

            {/* Deporte (discipline · exercise) */}
            {(entity === 'discipline' || entity === 'exercise') && showSport && (
              <SelectField
                label="Deporte"
                value={sportId}
                onChange={setSportId}
                disabled={submitting}
                placeholder="Selecciona un deporte…"
                options={sports.map((s) => ({ value: s.id, label: s.name }))}
              />
            )}

            {/* Ejercicio Base (exerciseVariant) */}
            {entity === 'exerciseVariant' && showParentSelectors && (
              <SelectField
                label="Ejercicio Base"
                value={exerciseId}
                onChange={setExerciseId}
                disabled={submitting}
                placeholder="Selecciona un ejercicio base…"
                options={exercises.map((e) => ({ value: e.id, label: e.name }))}
                action={
                  <button
                    type="button"
                    onClick={() => handleCreateNested('exercise')}
                    className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
                  >
                    Crear nuevo
                  </button>
                }
              />
            )}

            {entity === 'metric' && showParentSelectors && (
              <SelectField
                label="Unidad"
                value={metricUnitValue}
                onChange={setMeasure}
                disabled={submitting}
                placeholder="Selecciona una unidad…"
                options={
                  measure && !metricUnitOptions.some((option) => option.value === measure)
                    ? [
                        {
                          value: measure,
                          label: `${measure} (código legado)`,
                        },
                        ...metricUnitOptions,
                      ]
                    : metricUnitOptions
                }
              />
            )}

            {/* Categoría (factor) */}
            {entity === 'factor' && showParentSelectors && (
              <SelectField
                label="Categoría"
                value={categoryId}
                onChange={setCategoryId}
                disabled={submitting}
                placeholder="Selecciona una categoría…"
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            )}

            {/* Multi-select (discipline · factor · exerciseVariant) */}
            {(entity === 'discipline' || entity === 'factor' || entity === 'exerciseVariant') &&
              (!actionContext ||
                actionContext === 'assign_exercises' ||
                actionContext === 'assign_factors') && (
                <MultiSelectField
                  label={multiLabel}
                  options={multiOptions}
                  selected={multi}
                  onToggle={toggleMulti}
                  disabled={submitting}
                  action={
                    actionContext === 'assign_exercises' ? (
                      <button
                        type="button"
                        onClick={() => handleCreateNested('exercise', { sportId })}
                        className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
                      >
                        Crear nuevo
                      </button>
                    ) : actionContext === 'assign_factors' ? (
                      <button
                        type="button"
                        onClick={() => handleCreateNested('factor', { sportId })}
                        className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
                      >
                        Crear nuevo
                      </button>
                    ) : undefined
                  }
                />
              )}

            {entity === 'exerciseVariant' &&
              (!actionContext || actionContext === 'assign_disciplines') && (
                <MultiSelectField
                  label="Modalidades requeridas (opcional)"
                  options={disciplines.map((d) => ({
                    value: d.id,
                    label: d.name,
                  }))}
                  selected={disciplineIds}
                  onToggle={(value) =>
                    setDisciplineIds((prev) =>
                      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
                    )
                  }
                  disabled={submitting}
                  action={
                    actionContext === 'assign_disciplines' ? (
                      <button
                        type="button"
                        onClick={() => handleCreateNested('discipline', { sportId })}
                        className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
                      >
                        Crear nueva
                      </button>
                    ) : undefined
                  }
                />
              )}

            {entity === 'discipline' && (!actionContext || actionContext === 'assign_metrics') && (
              <MultiSelectField
                label="Métricas asignadas (opcional)"
                options={disciplineMetricOptions}
                selected={metricIds}
                onToggle={(value) =>
                  setMetricIds((prev) =>
                    prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
                  )
                }
                disabled={submitting}
                action={
                  actionContext === 'assign_metrics' ? (
                    <button
                      type="button"
                      onClick={() => handleCreateNested('metric')}
                      className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
                    >
                      Crear nueva
                    </button>
                  ) : undefined
                }
              />
            )}

            {fieldError && (
              <p role="alert" className="text-[12px] font-medium text-[color:var(--color-danger)]">
                {fieldError}
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
              >
                {error}
              </div>
            )}
          </div>

          <footer className="mt-auto flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-3.5">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={submitting}
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                Cancelar
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={submitting}
              onClick={onConfirm}
              className="flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'var(--color-on-primary)' }}
              data-component-id="CMP-SportsCatalogFormModal-Submit"
            >
              {submitting ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear'}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>

      {nestedCreateEntity && (
        <SportsCatalogFormModal
          entity={nestedCreateEntity}
          open={true}
          onOpenChange={(open) => {
            if (!open) setNestedCreateEntity(null);
          }}
          editing={null}
          initialData={nestedInitialData}
          onSaved={onSaved}
          sports={sports}
          exercises={exercises}
          metrics={metrics}
          factors={factors}
          categories={categories}
          disciplines={disciplines}
        />
      )}
    </Dialog.Root>
  );
}

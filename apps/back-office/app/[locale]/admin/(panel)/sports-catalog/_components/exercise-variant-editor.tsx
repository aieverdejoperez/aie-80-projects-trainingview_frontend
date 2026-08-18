'use client';

import { fetchIntensityZones } from '@/features/admin/api/contracts/intensity-zones.contract';
import type { SportsCatalogDict } from '@/lib/i18n-admin';
import { apiClient } from '@shared/api';
import { Icon } from '@shared/ui';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { useCatalog } from './catalog-context';
import {
  ActionsCell,
  CatalogTable,
  CountBadge,
  NameCell,
  RelationCell,
  RowActionButton,
  Th,
} from './catalog-table';

type Definition = { id: string; disciplineId: string; name: string };
type Variant = {
  id: string;
  exerciseId: string;
  name: string;
  description?: string | null;
  requiredFactorIds: string[];
  requiredFactors?: { id: string; metadata: Record<string, unknown> | null }[];
  disciplineIds: string[];
};
type Discipline = { id: string; name: string; isActive?: boolean };

const emptyVariant = {
  exerciseId: '',
  name: '',
  description: '',
  requiredFactorIds: [] as string[],
  requiredFactors: [] as { id: string; metadata: Record<string, unknown> }[],
  disciplineIds: [] as string[],
};
const emptyParent = { disciplineId: '', name: '' };

export function ExerciseVariantEditor({ t }: { t: SportsCatalogDict }) {
  const { factors, categories, openCreate } = useCatalog();
  const [definitions, setDefinitions] = useState<Definition[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [selected, setSelected] = useState<Variant | null>(null);
  const [selectedParent, setSelectedParent] = useState<Definition | null>(null);
  const [form, setForm] = useState(emptyVariant);
  const [parentForm, setParentForm] = useState(emptyParent);
  const [parentFormOpen, setParentFormOpen] = useState(false);
  const [variantFormOpen, setVariantFormOpen] = useState(false);
  const [expandedVariants, setExpandedVariants] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => ({ ...prev, [id]: !prev[id] }));
  };
  const [intensityOpen, setIntensityOpen] = useState(false);
  const [intensityExerciseId, setIntensityExerciseId] = useState<string | null>(null);
  const [intensityRows, setIntensityRows] = useState<
    Array<{
      zoneId: string;
      metricId: string;
      zoneLabel: string;
      metricName: string;
      lowerValue: number;
      upperValue: number;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search queries for main tables
  const [parentQuery, setParentQuery] = useState('');
  const [variantQuery, setVariantQuery] = useState('');

  // Search queries for checkbox fieldsets in variant form
  const [factorFilter, setFactorFilter] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('');

  const inheritedDisciplineId =
    definitions.find((definition) => definition.id === form.exerciseId)?.disciplineId ?? '';

  function toggleVariantExpanded(id: string) {
    setExpandedVariants((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function load() {
    setLoading(true);
    try {
      const [d, v, ds] = await Promise.all([
        apiClient.get('backoffice/sports-catalog/exercise-definitions').json<Definition[]>(),
        apiClient.get('backoffice/sports-catalog/exercise-variants').json<Variant[]>(),
        apiClient.get('backoffice/sports-catalog/disciplines').json<Discipline[]>(),
      ]);
      setDefinitions(d);
      setVariants(v);
      setDisciplines(ds.filter((item) => item.isActive !== false));
      setError(null);
    } catch {
      setError('No se pudo cargar el catálogo de ejercicios.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function saveParent() {
    if (!parentForm.disciplineId || !parentForm.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (selectedParent)
        await apiClient.put(`backoffice/sports-catalog/exercise-definitions/${selectedParent.id}`, {
          json: parentForm,
        });
      else
        await apiClient.post('backoffice/sports-catalog/exercise-definitions', {
          json: parentForm,
        });
      setSelectedParent(null);
      setParentForm(emptyParent);
      setParentFormOpen(false);
      await load();
    } catch {
      setError('No se pudo guardar el ejercicio padre.');
    } finally {
      setSaving(false);
    }
  }

  async function saveVariant() {
    if (!form.exerciseId || !form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        exerciseId: form.exerciseId,
        name: form.name.trim(),
        description: form.description?.trim() || null,
        requiredFactorIds: form.requiredFactorIds,
        requiredFactors: form.requiredFactors,
        disciplineIds: [...new Set([...form.disciplineIds, inheritedDisciplineId])],
      };
      if (selected)
        await apiClient.put(`backoffice/sports-catalog/exercise-variants/${selected.id}`, {
          json: { ...payload, id: selected.id },
        });
      else
        await apiClient.post('backoffice/sports-catalog/exercise-variants', {
          json: payload,
        });
      setSelected(null);
      setVariantFormOpen(false);
      setForm(emptyVariant);
      setFactorFilter('');
      setDisciplineFilter('');
      await load();
    } catch {
      setError('No se pudo guardar la variante de ejercicio.');
    } finally {
      setSaving(false);
    }
  }

  async function openIntensity(definition: Definition) {
    setError(null);
    try {
      const [disciplineView, configured] = await Promise.all([
        fetchIntensityZones(definition.disciplineId),
        apiClient
          .get(`backoffice/sports-catalog/exercise-definitions/${definition.id}/intensity`)
          .json<
            Array<{
              zoneId: string;
              metricId: string;
              lowerValue: number;
              upperValue: number;
            }>
          >(),
      ]);
      const overrides = new Map(
        configured.map((value) => [`${value.zoneId}:${value.metricId}`, value]),
      );
      const rows = disciplineView.zones.flatMap((zone) =>
        disciplineView.metrics.map((metric) => {
          const base = zone.metricValues.find((value) => value.metricId === metric.id) ?? {
            lowerValue: 0,
            upperValue: 0,
          };
          const value = overrides.get(`${zone.id}:${metric.id}`) ?? base;
          return {
            zoneId: zone.id,
            metricId: metric.id,
            zoneLabel: zone.label,
            metricName: metric.name,
            lowerValue: Number(value.lowerValue ?? 0),
            upperValue: Number(value.upperValue ?? 0),
          };
        }),
      );
      setIntensityRows(rows);
      setIntensityExerciseId(definition.id);
      setIntensityOpen(true);
    } catch {
      setError('No se pudieron cargar las zonas de intensidad.');
    }
  }

  async function saveIntensity() {
    if (!intensityExerciseId) return;
    setSaving(true);
    setError(null);
    try {
      const values = intensityRows.map(({ zoneId, metricId, lowerValue, upperValue }) => ({
        zoneId,
        metricId,
        lowerValue,
        upperValue,
      }));
      await apiClient.put(
        `backoffice/sports-catalog/exercise-definitions/${intensityExerciseId}/intensity`,
        { json: { values } },
      );
      setIntensityOpen(false);
    } catch {
      setError('El formato de zonas no es válido o no se pudo guardar.');
    } finally {
      setSaving(false);
    }
  }

  // Filtered definitions
  const pq = parentQuery.trim().toLowerCase();
  const filteredDefinitions = pq
    ? definitions.filter((d) => {
        const discName = disciplines.find((x) => x.id === d.disciplineId)?.name.toLowerCase() ?? '';
        return d.name.toLowerCase().includes(pq) || discName.includes(pq);
      })
    : definitions;

  // Filtered variants
  const vq = variantQuery.trim().toLowerCase();
  const filteredVariants = vq
    ? variants.filter((v) => {
        const parentName = definitions.find((d) => d.id === v.exerciseId)?.name.toLowerCase() ?? '';
        const variantName = v.name.toLowerCase();
        const factorNames = v.requiredFactorIds
          .map(
            (id) => factors.rows.find((f) => f.id === id)?.name.toLowerCase() ?? id.toLowerCase(),
          )
          .join(' ');
        const discNames = v.disciplineIds
          .map((id) => disciplines.find((d) => d.id === id)?.name.toLowerCase() ?? id.toLowerCase())
          .join(' ');
        return (
          variantName.includes(vq) ||
          parentName.includes(vq) ||
          factorNames.includes(vq) ||
          discNames.includes(vq)
        );
      })
    : variants;

  // Form fieldset filters
  const ffq = factorFilter.trim().toLowerCase();
  const filteredFormFactors = ffq
    ? factors.rows.filter((f) => f.name.toLowerCase().includes(ffq))
    : factors.rows;

  const groupedFactors = useMemo(() => {
    const groups: {
      id: string;
      label: string;
      options: typeof factors.rows;
    }[] = [];
    const categoryMap = new Map<string, typeof factors.rows>();
    const ungrouped: typeof factors.rows = [];

    for (const f of filteredFormFactors) {
      if (f.categoryId) {
        let list = categoryMap.get(f.categoryId);
        if (!list) {
          list = [];
          categoryMap.set(f.categoryId, list);
          const catName = categories.rows.find((c) => c.id === f.categoryId)?.name || 'Categoría';
          groups.push({ id: f.categoryId, label: catName, options: list });
        }
        list.push(f);
      } else {
        ungrouped.push(f);
      }
    }

    if (ungrouped.length > 0) {
      groups.push({
        id: 'ungrouped',
        label: 'Sin categoría',
        options: ungrouped,
      });
    }
    groups.forEach((g) => {
      g.options.sort((a, b) => {
        const aSel = form.requiredFactorIds.includes(a.id);
        const bSel = form.requiredFactorIds.includes(b.id);
        if (aSel && !bSel) return -1;
        if (!aSel && bSel) return 1;
        return a.name.localeCompare(b.name);
      });
    });

    return groups.sort((a, b) => {
      const aSel = a.options.some((f) => form.requiredFactorIds.includes(f.id));
      const bSel = b.options.some((f) => form.requiredFactorIds.includes(f.id));
      if (aSel && !bSel) return -1;
      if (!aSel && bSel) return 1;
      return a.label.localeCompare(b.label);
    });
  }, [filteredFormFactors, categories.rows, form.requiredFactorIds]);

  const dfq = disciplineFilter.trim().toLowerCase();
  const filteredFormDisciplines = [
    ...(dfq ? disciplines.filter((d) => d.name.toLowerCase().includes(dfq)) : disciplines),
  ].sort((a, b) => {
    const aSel = form.disciplineIds.includes(a.id);
    const bSel = form.disciplineIds.includes(b.id);
    if (aSel && !bSel) return -1;
    if (!aSel && bSel) return 1;
    return a.name.localeCompare(b.name);
  });

  return (
    <div
      className="flex flex-col gap-6"
      data-component-id="CMP-SportsCatalog-ExerciseVariantEditor"
    >
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {/* ── SECCIÓN 1: EJERCICIOS PADRE ── */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Ejercicios padre
            </h2>
            <p className="text-xs text-[color:var(--color-text-muted)]">
              Define la disciplina de origen y la configuración de zonas de intensidad.
            </p>
          </div>
        </div>

        {/* Formulario de creación/edición de Ejercicio Padre */}
        {(parentFormOpen || selectedParent) && (
          <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-all">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-text-strong)]">
              {selectedParent ? 'Editar ejercicio padre' : 'Nuevo ejercicio padre'}
            </h3>
            <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto_auto]">
              <select
                aria-label="Disciplina de origen"
                className="h-9 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
                value={parentForm.disciplineId}
                onChange={(e) => setParentForm({ ...parentForm, disciplineId: e.target.value })}
              >
                <option value="">Selecciona disciplina de origen</option>
                {disciplines.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input
                aria-label="Nombre de ejercicio padre"
                className="h-9 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                placeholder="Nombre de ejercicio"
                value={parentForm.name}
                onChange={(e) => setParentForm({ ...parentForm, name: e.target.value })}
              />
              <button
                type="button"
                disabled={saving || !parentForm.disciplineId || !parentForm.name.trim()}
                onClick={() => void saveParent()}
                className="flex h-9 items-center justify-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12px] font-semibold shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50"
                style={{ color: 'var(--color-on-primary)' }}
              >
                {selectedParent ? 'Guardar' : 'Crear ejercicio'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedParent(null);
                  setParentForm(emptyParent);
                  setParentFormOpen(false);
                }}
                className="flex h-9 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        <CatalogTable
          t={t}
          count={filteredDefinitions.length}
          searchValue={parentQuery}
          onSearchChange={setParentQuery}
          searchPlaceholder="Buscar ejercicios padre..."
          loading={loading}
          error={error !== null}
          errorMessage={error}
          createLabel="Crear ejercicio padre"
          onCreate={() => {
            setSelectedParent(null);
            setParentForm(emptyParent);
            setParentFormOpen(true);
          }}
          head={
            <>
              <Th>Disciplina de origen</Th>
              <Th>Ejercicio</Th>
              <Th>Variantes</Th>
              <Th>Zonas de intensidad</Th>
              <Th align="right">Acciones</Th>
            </>
          }
        >
          {filteredDefinitions.map((d) => {
            const discName = disciplines.find((x) => x.id === d.disciplineId)?.name ?? '—';
            const varCount = variants.filter((v) => v.exerciseId === d.id).length;
            return (
              <tr
                key={d.id}
                className="border-t border-[color:var(--color-border-soft)] transition-colors hover:bg-[color:var(--color-surface-muted)]/30"
              >
                <RelationCell>{discName}</RelationCell>
                <NameCell
                  onClick={() => {
                    setSelectedParent(d);
                    setParentForm({
                      disciplineId: d.disciplineId,
                      name: d.name,
                    });
                    setParentFormOpen(true);
                  }}
                >
                  {d.name}
                </NameCell>
                <td className="px-3 py-2">
                  <CountBadge value={varCount} />
                </td>
                <td className="px-3 py-2">
                  <RowActionButton onClick={() => void openIntensity(d)} label="Configurar zonas" />
                </td>
                <ActionsCell>
                  <RowActionButton
                    onClick={() => {
                      setSelectedParent(d);
                      setParentForm({
                        disciplineId: d.disciplineId,
                        name: d.name,
                      });
                    }}
                    label={t.actions.edit}
                  />
                </ActionsCell>
              </tr>
            );
          })}
        </CatalogTable>
      </section>

      {/* ── SECCIÓN 2: VARIANTES DE EJERCICIO ── */}
      <section className="flex flex-col gap-3 pt-2">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            Variantes de ejercicio
          </h2>
          <p className="text-xs text-[color:var(--color-text-muted)]">
            Elige un ejercicio padre y las disciplinas donde estará disponible. La disciplina de
            origen siempre se incluye.
          </p>
        </div>

        <CatalogTable
          t={t}
          count={filteredVariants.length}
          searchValue={variantQuery}
          onSearchChange={setVariantQuery}
          searchPlaceholder="Buscar variantes..."
          loading={loading}
          error={error !== null}
          errorMessage={error}
          createLabel="Nueva variante"
          toolbarActions={
            <>
              <button
                type="button"
                onClick={() => openCreate('factor')}
                className="flex h-9 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="plus" size={13} strokeWidth={2.5} />
                Añadir factor
              </button>
              <button
                type="button"
                onClick={() => openCreate('discipline')}
                className="flex h-9 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="plus" size={13} strokeWidth={2.5} />
                Añadir modalidad
              </button>
            </>
          }
          onCreate={() => {
            const exerciseId = definitions[0]?.id ?? '';
            const origin = definitions.find(
              (definition) => definition.id === exerciseId,
            )?.disciplineId;
            setSelected(null);
            setForm({
              ...emptyVariant,
              exerciseId,
              disciplineIds: origin ? [origin] : [],
            });
            setFactorFilter('');
            setDisciplineFilter('');
            setVariantFormOpen(true);
          }}
          head={
            <>
              <Th> </Th>
              <Th>Ejercicio padre</Th>
              <Th>Variante</Th>
              <Th>Factores</Th>
              <Th>Modalidades</Th>
              <Th align="right">Acciones</Th>
            </>
          }
        >
          {filteredVariants.map((item) => {
            const parentName = definitions.find((d) => d.id === item.exerciseId)?.name ?? '—';
            const isExpanded = expandedVariants.has(item.id);

            return (
              <Fragment key={item.id}>
                <tr className="border-t border-[color:var(--color-border-soft)] transition-colors hover:bg-[color:var(--color-surface-muted)]/30">
                  <td className="px-3 py-2 w-10">
                    <button
                      type="button"
                      onClick={() => toggleVariantExpanded(item.id)}
                      aria-label={isExpanded ? 'Contraer fila' : 'Expandir fila'}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)]"
                    >
                      <Icon
                        name={isExpanded ? 'chevron-down' : 'chevron-right'}
                        size={14}
                        strokeWidth={2.5}
                      />
                    </button>
                  </td>
                  <RelationCell>{parentName}</RelationCell>
                  <NameCell
                    onClick={() => {
                      setSelected(item);
                      setForm({
                        exerciseId: item.exerciseId,
                        name: item.name,
                        description: item.description ?? '',
                        requiredFactorIds: [...item.requiredFactorIds],
                        requiredFactors: item.requiredFactors
                          ? JSON.parse(JSON.stringify(item.requiredFactors))
                          : item.requiredFactorIds.map((id) => ({
                              id,
                              metadata: {},
                            })),
                        disciplineIds: [...item.disciplineIds],
                      });
                      setFactorFilter('');
                      setDisciplineFilter('');
                      setVariantFormOpen(true);
                    }}
                  >
                    {item.name}
                  </NameCell>
                  <td className="px-3 py-2">
                    <CountBadge value={item.requiredFactorIds.length} />
                  </td>
                  <td className="px-3 py-2">
                    <CountBadge value={item.disciplineIds.length} />
                  </td>
                  <ActionsCell>
                    <RowActionButton
                      onClick={() => {
                        setSelected(item);
                        setForm({
                          exerciseId: item.exerciseId,
                          name: item.name,
                          description: item.description ?? '',
                          requiredFactorIds: [...item.requiredFactorIds],
                          requiredFactors: item.requiredFactors
                            ? JSON.parse(JSON.stringify(item.requiredFactors))
                            : item.requiredFactorIds.map((id) => ({
                                id,
                                metadata: {},
                              })),
                          disciplineIds: [...item.disciplineIds],
                        });
                        setFactorFilter('');
                        setDisciplineFilter('');
                        setVariantFormOpen(true);
                      }}
                      label={t.actions.edit}
                    />
                  </ActionsCell>
                </tr>
                {isExpanded && (
                  <tr className="border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/30 shadow-inner">
                    <td colSpan={6} className="px-6 py-4">
                      <div className="grid grid-cols-2 gap-8 pl-8">
                        {/* Columna Factores */}
                        <div className="flex flex-col gap-2">
                          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                            Factores Requeridos
                          </h4>
                          {item.requiredFactorIds.length === 0 ? (
                            <p className="text-[12.5px] text-[color:var(--color-text-faint)] italic">
                              Ninguno
                            </p>
                          ) : (
                            <ul className="flex flex-col gap-1.5">
                              {item.requiredFactorIds.map((id) => (
                                <li
                                  key={id}
                                  className="flex items-center gap-2 text-[13px] text-[color:var(--color-text-strong)]"
                                >
                                  <div className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-border-strong)]" />
                                  {factors.rows.find((f) => f.id === id)?.name ?? id}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        {/* Columna Modalidades */}
                        <div className="flex flex-col gap-2">
                          <h4 className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                            Modalidades
                          </h4>
                          {item.disciplineIds.length === 0 ? (
                            <p className="text-[12.5px] text-[color:var(--color-text-faint)] italic">
                              Ninguna
                            </p>
                          ) : (
                            <ul className="flex flex-col gap-1.5">
                              {item.disciplineIds.map((id) => (
                                <li
                                  key={id}
                                  className="flex items-center gap-2 text-[13px] text-[color:var(--color-text-strong)]"
                                >
                                  <div className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-border-strong)]" />
                                  {disciplines.find((d) => d.id === id)?.name ?? id}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </CatalogTable>
      </section>

      {/* ── FORMULARIO / MODAL DE VARIANTE ── */}
      {variantFormOpen && (
        <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-3">
            <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[color:var(--color-text-strong)]">
              {selected ? 'Editar variante' : 'Nueva variante'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setVariantFormOpen(false);
                setForm(emptyVariant);
                setFactorFilter('');
                setDisciplineFilter('');
              }}
              aria-label="Cerrar"
              className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
            >
              <Icon name="x" size={16} />
            </button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <select
              aria-label="Ejercicio padre"
              className="h-9 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
              value={form.exerciseId}
              onChange={(e) => {
                const exerciseId = e.target.value;
                const origin = definitions.find(
                  (definition) => definition.id === exerciseId,
                )?.disciplineId;
                setForm((current) => ({
                  ...current,
                  exerciseId,
                  disciplineIds: [
                    ...new Set([
                      ...current.disciplineIds.filter((id) => id !== inheritedDisciplineId),
                      ...(origin ? [origin] : []),
                    ]),
                  ],
                }));
              }}
            >
              <option value="">Selecciona ejercicio padre</option>
              {definitions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <div className="grid gap-2">
              <input
                aria-label="Nombre de variante"
                className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                placeholder="Nombre de variante"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                aria-label="Descripción / Ejecución técnica (Opcional)"
                className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                placeholder="Descripción de la ejecución de esta variante (Opcional)..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {/* Fieldset Factores Requeridos con Buscador */}
            <fieldset className="flex flex-col gap-2.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-3">
              <legend className="px-1 text-xs font-semibold text-[color:var(--color-text-strong)]">
                Factores requeridos
              </legend>
              <div className="relative w-full">
                <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 text-[color:var(--color-text-faint)]">
                  <Icon name="search" size={13} strokeWidth={2} />
                </span>
                <input
                  type="search"
                  value={factorFilter}
                  onChange={(e) => setFactorFilter(e.target.value)}
                  placeholder="Filtrar factores..."
                  aria-label="Filtrar factores requeridos"
                  className="h-8 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pr-2.5 pl-8 text-[11.5px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                />
              </div>
              <div className="flex max-h-52 flex-col gap-1 overflow-y-auto pr-1">
                {groupedFactors.length === 0 ? (
                  <p className="py-2 text-center text-xs italic text-[color:var(--color-text-faint)]">
                    No se encontraron factores
                  </p>
                ) : (
                  groupedFactors.map((group) => {
                    const isExpanded = ffq.length > 0 || expandedCategories[group.id] || false;
                    const hasSelected = group.options.some((f) =>
                      form.requiredFactorIds.includes(f.id),
                    );
                    return (
                      <div key={group.id} className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => toggleCategory(group.id)}
                          className="flex items-center gap-1.5 rounded-md px-1 py-1 text-left text-[11.5px] font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-border-soft)]"
                        >
                          <Icon
                            name="chevron-right"
                            size={12}
                            strokeWidth={2.5}
                            className={`text-[color:var(--color-text-muted)] transition-transform ${
                              isExpanded ? 'rotate-90' : ''
                            }`}
                          />
                          {group.label}
                          {hasSelected && !isExpanded && (
                            <span className="ml-auto flex h-1.5 w-1.5 rounded-full bg-[color:var(--color-primary)]" />
                          )}
                        </button>
                        {isExpanded && (
                          <div className="flex flex-col gap-1 pl-4 pt-1 pb-1">
                            {group.options.map((factor) => {
                              const isSelected = form.requiredFactorIds.includes(factor.id);
                              const factorMeta = isSelected
                                ? form.requiredFactors.find((f) => f.id === factor.id)
                                : null;
                              return (
                                <div key={factor.id} className="flex flex-col">
                                  <label className="flex items-center gap-2 text-xs text-[color:var(--color-text)] cursor-pointer py-0.5">
                                    <input
                                      type="checkbox"
                                      className="accent-[color:var(--color-primary)]"
                                      checked={isSelected}
                                      onChange={(e) => {
                                        const checked = e.target.checked;
                                        setForm((current) => {
                                          const newIds = checked
                                            ? [
                                                ...new Set([
                                                  ...current.requiredFactorIds,
                                                  factor.id,
                                                ]),
                                              ]
                                            : current.requiredFactorIds.filter(
                                                (id) => id !== factor.id,
                                              );

                                          let newFactors = [...current.requiredFactors];
                                          if (
                                            checked &&
                                            !newFactors.some((f) => f.id === factor.id)
                                          ) {
                                            newFactors.push({
                                              id: factor.id,
                                              metadata: {},
                                            });
                                          } else if (!checked) {
                                            newFactors = newFactors.filter(
                                              (f) => f.id !== factor.id,
                                            );
                                          }

                                          return {
                                            ...current,
                                            requiredFactorIds: newIds,
                                            requiredFactors: newFactors,
                                          };
                                        });
                                      }}
                                    />
                                    {factor.name}
                                  </label>
                                  {isSelected && (
                                    <div className="ml-6 mt-1 mb-2 flex flex-col gap-1.5 border-l-2 border-[color:var(--color-primary)] pl-2">
                                      <select
                                        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
                                        value={String(factorMeta?.metadata?.role ?? '')}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setForm((curr) => {
                                            const nf = curr.requiredFactors.map((f) => {
                                              if (f.id === factor.id) {
                                                return {
                                                  ...f,
                                                  metadata: {
                                                    ...f.metadata,
                                                    role: val,
                                                  },
                                                };
                                              }
                                              return f;
                                            });
                                            return {
                                              ...curr,
                                              requiredFactors: nf,
                                            };
                                          });
                                        }}
                                      >
                                        <option value="">-- Selecciona el rol --</option>
                                        <option value="agonist">Agonista</option>
                                        <option value="antagonist">Antagonista</option>
                                        <option value="synergist">Sinergista</option>
                                        <option value="stabilizer">Estabilizador</option>
                                      </select>

                                      <select
                                        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
                                        value={String(factorMeta?.metadata?.contraction ?? '')}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setForm((curr) => {
                                            const nf = curr.requiredFactors.map((f) => {
                                              if (f.id === factor.id) {
                                                return {
                                                  ...f,
                                                  metadata: {
                                                    ...f.metadata,
                                                    contraction: val,
                                                  },
                                                };
                                              }
                                              return f;
                                            });
                                            return {
                                              ...curr,
                                              requiredFactors: nf,
                                            };
                                          });
                                        }}
                                      >
                                        <option value="">-- Contracción --</option>
                                        <option value="concentric">Concéntrica</option>
                                        <option value="eccentric">Excéntrica</option>
                                        <option value="isometric">Isométrica</option>
                                      </select>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </fieldset>

            {/* Fieldset Disciplinas de Uso con Buscador */}
            <fieldset className="flex flex-col gap-2.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-3">
              <legend className="px-1 text-xs font-semibold text-[color:var(--color-text-strong)]">
                Disciplinas de uso
              </legend>
              <div className="relative w-full">
                <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 text-[color:var(--color-text-faint)]">
                  <Icon name="search" size={13} strokeWidth={2} />
                </span>
                <input
                  type="search"
                  value={disciplineFilter}
                  onChange={(e) => setDisciplineFilter(e.target.value)}
                  placeholder="Filtrar disciplinas..."
                  aria-label="Filtrar disciplinas de uso"
                  className="h-8 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pr-2.5 pl-8 text-[11.5px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                />
              </div>
              <div className="grid max-h-52 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredFormDisciplines.map((discipline) => {
                  const inherited = discipline.id === inheritedDisciplineId;
                  return (
                    <label
                      key={discipline.id}
                      className="flex items-center gap-2 text-xs text-[color:var(--color-text)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        className="accent-[color:var(--color-primary)]"
                        checked={form.disciplineIds.includes(discipline.id) || inherited}
                        disabled={inherited}
                        onChange={(e) =>
                          setForm((current) => ({
                            ...current,
                            disciplineIds: e.target.checked
                              ? [...new Set([...current.disciplineIds, discipline.id])]
                              : current.disciplineIds.filter((id) => id !== discipline.id),
                          }))
                        }
                      />
                      {discipline.name}
                      {inherited && (
                        <span className="text-[color:var(--color-text-muted)]">(origen)</span>
                      )}
                    </label>
                  );
                })}
                {filteredFormDisciplines.length === 0 && (
                  <p className="col-span-full py-2 text-center text-xs italic text-[color:var(--color-text-faint)]">
                    No se encontraron disciplinas
                  </p>
                )}
              </div>
            </fieldset>
          </div>

          <div className="mt-4 flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setVariantFormOpen(false);
                setForm(emptyVariant);
                setFactorFilter('');
                setDisciplineFilter('');
              }}
              className="flex h-9 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void saveVariant()}
              disabled={saving || !form.exerciseId || !form.name.trim()}
              className="flex h-9 items-center justify-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12px] font-semibold shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50"
              style={{ color: 'var(--color-on-primary)' }}
            >
              Guardar
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL DE ZONAS DE INTENSIDAD ── */}
      {intensityOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-3xl rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-3">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-[16px] font-semibold text-[color:var(--color-text-strong)]">
                  Valores de zonas del ejercicio
                </h3>
                <p className="mt-0.5 text-xs text-[color:var(--color-text-muted)]">
                  Estructura heredada de la disciplina de origen; puedes ajustar sus valores para
                  este ejercicio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIntensityOpen(false)}
                aria-label="Cerrar"
                className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
              >
                <Icon name="x" size={18} />
              </button>
            </div>

            <div className="mt-3 overflow-x-auto rounded-lg border border-[color:var(--color-border-soft)]">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[color:var(--color-surface-muted)]">
                  <tr>
                    <Th>Zona</Th>
                    <Th>Métrica</Th>
                    <Th>Mínimo</Th>
                    <Th>Máximo</Th>
                  </tr>
                </thead>
                <tbody>
                  {intensityRows.map((row, index) => (
                    <tr
                      key={`${row.zoneId}-${row.metricId}`}
                      className="border-t border-[color:var(--color-border-soft)] transition-colors hover:bg-[color:var(--color-surface-muted)]/30"
                    >
                      <NameCell>{row.zoneLabel}</NameCell>
                      <RelationCell>{row.metricName}</RelationCell>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="any"
                          className="h-8 w-32 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)]"
                          value={row.lowerValue}
                          onChange={(e) =>
                            setIntensityRows((current) =>
                              current.map((item, i) =>
                                i === index
                                  ? {
                                      ...item,
                                      lowerValue: Number(e.target.value),
                                    }
                                  : item,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          step="any"
                          className="h-8 w-32 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)]"
                          value={row.upperValue}
                          onChange={(e) =>
                            setIntensityRows((current) =>
                              current.map((item, i) =>
                                i === index
                                  ? {
                                      ...item,
                                      upperValue: Number(e.target.value),
                                    }
                                  : item,
                              ),
                            )
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
              <button
                type="button"
                onClick={() => setIntensityOpen(false)}
                className="flex h-9 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveIntensity()}
                className="flex h-9 items-center justify-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12px] font-semibold shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50"
                style={{ color: 'var(--color-on-primary)' }}
              >
                Guardar zonas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

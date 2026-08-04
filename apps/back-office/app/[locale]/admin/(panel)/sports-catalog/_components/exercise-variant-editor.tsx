'use client';

import { fetchIntensityZones } from '@/features/admin/api/contracts/intensity-zones.contract';
import type { SportsCatalogDict } from '@/lib/i18n-admin';
import { apiClient } from '@shared/api';
import { useEffect, useState } from 'react';
import { useCatalog } from './catalog-context';

type Definition = { id: string; disciplineId: string; name: string };
type Variant = {
  id: string;
  exerciseId: string;
  name: string;
  requiredFactorIds: string[];
  disciplineIds: string[];
};
type Discipline = { id: string; name: string; isActive?: boolean };

const emptyVariant = {
  exerciseId: '',
  name: '',
  requiredFactorIds: [] as string[],
  disciplineIds: [] as string[],
};
const emptyParent = { disciplineId: '', name: '' };

export function ExerciseVariantEditor({ t: _t }: { t: SportsCatalogDict }) {
  const { factors } = useCatalog();
  const [definitions, setDefinitions] = useState<Definition[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [selected, setSelected] = useState<Variant | null>(null);
  const [selectedParent, setSelectedParent] = useState<Definition | null>(null);
  const [form, setForm] = useState(emptyVariant);
  const [parentForm, setParentForm] = useState(emptyParent);
  const [variantFormOpen, setVariantFormOpen] = useState(false);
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inheritedDisciplineId =
    definitions.find((definition) => definition.id === form.exerciseId)?.disciplineId ?? '';

  async function load() {
    try {
      const [d, v, ds] = await Promise.all([
        apiClient.get('backoffice/sports-catalog/exercise-definitions').json<Definition[]>(),
        apiClient.get('backoffice/sports-catalog/exercise-variants').json<Variant[]>(),
        apiClient.get('backoffice/sports-catalog/disciplines').json<Discipline[]>(),
      ]);
      setDefinitions(d);
      setVariants(v);
      setDisciplines(ds.filter((item) => item.isActive !== false));
    } catch {
      setError('No se pudo cargar el catálogo de ejercicios.');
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
        requiredFactorIds: form.requiredFactorIds,
        disciplineIds: [...new Set([...form.disciplineIds, inheritedDisciplineId])],
      };
      if (selected)
        await apiClient.put(`backoffice/sports-catalog/exercise-variants/${selected.id}`, {
          json: { ...payload, id: selected.id },
        });
      else await apiClient.post('backoffice/sports-catalog/exercise-variants', { json: payload });
      setSelected(null);
      setVariantFormOpen(false);
      setForm(emptyVariant);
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
            Array<{ zoneId: string; metricId: string; lowerValue: number; upperValue: number }>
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

  return (
    <div
      className="flex flex-col gap-4"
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
      <section className="rounded-xl border bg-[color:var(--color-surface)] p-4">
        <h2 className="text-sm font-semibold">Ejercicios padre</h2>
        <p className="mt-1 text-xs text-[color:var(--color-text-muted)]">
          Define el origen de zonas y métricas.
        </p>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto_auto]">
          <select
            aria-label="Disciplina de origen"
            className="h-9 rounded-md border px-2 text-xs"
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
            className="h-9 rounded-md border px-2 text-xs"
            placeholder="Nombre de ejercicio"
            value={parentForm.name}
            onChange={(e) => setParentForm({ ...parentForm, name: e.target.value })}
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveParent()}
            className="rounded-md bg-[color:var(--color-primary)] px-3 text-xs font-semibold"
          >
            {selectedParent ? 'Guardar' : 'Crear ejercicio'}
          </button>
          {selectedParent && (
            <button
              type="button"
              onClick={() => {
                setSelectedParent(null);
                setParentForm(emptyParent);
              }}
              className="rounded-md border px-3 text-xs"
            >
              Cancelar
            </button>
          )}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b">
                <th className="p-2">Disciplina de origen</th>
                <th className="p-2">Ejercicio</th>
                <th className="p-2">Variantes</th>
                <th className="p-2">Zonas</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {definitions.map((d) => (
                <tr key={d.id} className="border-b">
                  <td className="p-2">
                    {disciplines.find((x) => x.id === d.disciplineId)?.name ?? '—'}
                  </td>
                  <td className="p-2 font-semibold">{d.name}</td>
                  <td className="p-2">{variants.filter((v) => v.exerciseId === d.id).length}</td>
                  <td className="p-2">
                    <button
                      type="button"
                      className="underline"
                      onClick={() => void openIntensity(d)}
                    >
                      Configurar zonas
                    </button>
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        setSelectedParent(d);
                        setParentForm({ disciplineId: d.disciplineId, name: d.name });
                      }}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-xl border bg-[color:var(--color-surface)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Variantes de ejercicio</h2>
            <p className="text-xs text-[color:var(--color-text-muted)]">
              Elige un ejercicio padre y las disciplinas donde estará disponible. La disciplina de
              origen siempre se incluye.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const exerciseId = definitions[0]?.id ?? '';
              const origin = definitions.find(
                (definition) => definition.id === exerciseId,
              )?.disciplineId;
              setSelected(null);
              setForm({ ...emptyVariant, exerciseId, disciplineIds: origin ? [origin] : [] });
              setVariantFormOpen(true);
            }}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-xs font-semibold"
          >
            Nueva variante
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b">
                <th className="p-2">Ejercicio padre</th>
                <th className="p-2">Variante</th>
                <th className="p-2">Factores requeridos</th>
                <th className="p-2">Disciplinas de uso</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {variants.map((item) => (
                <tr key={item.id} className="border-b">
                  <td className="p-2">
                    {definitions.find((d) => d.id === item.exerciseId)?.name ?? '—'}
                  </td>
                  <td className="p-2 font-semibold">{item.name}</td>
                  <td className="p-2">
                    {item.requiredFactorIds
                      .map((id) => factors.rows.find((f) => f.id === id)?.name ?? id)
                      .join(', ') || '—'}
                  </td>
                  <td className="p-2">
                    {item.disciplineIds
                      .map((id) => disciplines.find((d) => d.id === id)?.name ?? id)
                      .join(', ') || '—'}
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        setSelected(item);
                        setForm({
                          exerciseId: item.exerciseId,
                          name: item.name,
                          requiredFactorIds: [...item.requiredFactorIds],
                          disciplineIds: [...item.disciplineIds],
                        });
                        setVariantFormOpen(true);
                      }}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {variantFormOpen && (
        <section className="rounded-xl border bg-[color:var(--color-surface)] p-4">
          <h3 className="text-sm font-semibold">
            {selected ? 'Editar variante' : 'Nueva variante'}
          </h3>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <select
              aria-label="Ejercicio padre"
              className="h-9 rounded-md border px-2 text-xs"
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
            <input
              aria-label="Nombre de variante"
              className="h-9 rounded-md border px-2 text-xs"
              placeholder="Nombre de variante"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <fieldset className="rounded-md border p-3">
              <legend className="px-1 text-xs font-semibold">Factores requeridos</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {factors.rows.map((factor) => (
                  <label key={factor.id} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={form.requiredFactorIds.includes(factor.id)}
                      onChange={(e) =>
                        setForm((current) => ({
                          ...current,
                          requiredFactorIds: e.target.checked
                            ? [...new Set([...current.requiredFactorIds, factor.id])]
                            : current.requiredFactorIds.filter((id) => id !== factor.id),
                        }))
                      }
                    />
                    {factor.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="rounded-md border p-3">
              <legend className="px-1 text-xs font-semibold">Disciplinas de uso</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {disciplines.map((discipline) => {
                  const inherited = discipline.id === inheritedDisciplineId;
                  return (
                    <label key={discipline.id} className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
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
              </div>
            </fieldset>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void saveVariant()}
              disabled={saving || !form.exerciseId || !form.name.trim()}
              className="rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-xs font-semibold"
            >
              Guardar
            </button>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setVariantFormOpen(false);
                setForm(emptyVariant);
              }}
              className="rounded-md border px-3 py-2 text-xs"
            >
              Cancelar
            </button>
          </div>
        </section>
      )}
      {intensityOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-3xl rounded-xl bg-[color:var(--color-surface)] p-5">
            <div className="flex justify-between">
              <h3 className="font-semibold">Valores de zonas del ejercicio</h3>
              <button type="button" onClick={() => setIntensityOpen(false)} aria-label="Cerrar">
                ×
              </button>
            </div>
            <p className="mt-1 text-xs text-[color:var(--color-text-muted)]">
              Estructura heredada de la disciplina de origen; puedes ajustar sus valores para este
              ejercicio.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="p-2">Zona</th>
                    <th className="p-2">Métrica</th>
                    <th className="p-2">Mínimo</th>
                    <th className="p-2">Máximo</th>
                  </tr>
                </thead>
                <tbody>
                  {intensityRows.map((row, index) => (
                    <tr key={`${row.zoneId}-${row.metricId}`} className="border-b">
                      <td className="p-2 font-semibold">{row.zoneLabel}</td>
                      <td className="p-2">{row.metricName}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="any"
                          className="h-8 w-32 rounded-md border px-2"
                          value={row.lowerValue}
                          onChange={(e) =>
                            setIntensityRows((current) =>
                              current.map((item, i) =>
                                i === index
                                  ? { ...item, lowerValue: Number(e.target.value) }
                                  : item,
                              ),
                            )
                          }
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="any"
                          className="h-8 w-32 rounded-md border px-2"
                          value={row.upperValue}
                          onChange={(e) =>
                            setIntensityRows((current) =>
                              current.map((item, i) =>
                                i === index
                                  ? { ...item, upperValue: Number(e.target.value) }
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
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIntensityOpen(false)}
                className="rounded-md border px-3 py-2 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveIntensity()}
                className="rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-xs font-semibold"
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

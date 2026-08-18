'use client';

import { apiClient } from '@shared/api';
import { useEffect, useState } from 'react';

type Definition = { id: string; disciplineId: string; name: string };
type Variant = {
  id: string;
  exerciseId: string;
  name: string;
  requiredFactorIds: string[];
  disciplineIds: string[];
};

export function ExerciseDefinitionEditor() {
  const [definitions, setDefinitions] = useState<Definition[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [disciplineId, setDisciplineId] = useState('');
  const [name, setName] = useState('');
  const [variantName, setVariantName] = useState('');
  const [selectedExercise, setSelectedExercise] = useState('');
  const [message, setMessage] = useState('');
  const load = async () => {
    const [d, v] = await Promise.all([
      apiClient.get('backoffice/sports-catalog/exercise-definitions').json<Definition[]>(),
      apiClient.get('backoffice/sports-catalog/exercise-variants').json<Variant[]>(),
    ]);
    setDefinitions(d);
    setVariants(v);
  };
  useEffect(() => {
    void load();
  }, []);
  async function createDefinition() {
    if (!disciplineId.trim() || !name.trim()) return;
    await apiClient.post('backoffice/sports-catalog/exercise-definitions', {
      json: { disciplineId, name },
    });
    setName('');
    setMessage('Definición guardada');
    await load();
  }
  async function createVariant() {
    if (!selectedExercise || !variantName.trim()) return;
    await apiClient.post('backoffice/sports-catalog/exercise-variants', {
      json: {
        exerciseId: selectedExercise,
        name: variantName,
        disciplineIds: [],
      },
    });
    setVariantName('');
    setMessage('Variante guardada');
    await load();
  }
  return (
    <section
      className="mb-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4"
      data-component-id="CMP-SportsCatalog-ExerciseDefinitions"
    >
      <h2 className="text-sm font-semibold">Definiciones y variantes reutilizables</h2>
      <p className="mt-1 text-xs text-[color:var(--color-text-muted)]">
        La disciplina de origen define la estructura de zonas; las variantes pueden usarse en otras
        disciplinas.
      </p>
      <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
        <input
          aria-label="ID de disciplina de origen"
          placeholder="ID disciplina de origen"
          value={disciplineId}
          onChange={(e) => setDisciplineId(e.target.value)}
          className="h-9 rounded-md border px-2 text-xs"
        />
        <input
          aria-label="Nombre de definición"
          placeholder="Nombre de definición"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-9 rounded-md border px-2 text-xs"
        />
        <button
          type="button"
          onClick={() => void createDefinition()}
          className="rounded-md bg-[color:var(--color-primary)] px-3 text-xs font-semibold"
        >
          Crear definición
        </button>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
        <select
          aria-label="Definición"
          value={selectedExercise}
          onChange={(e) => setSelectedExercise(e.target.value)}
          className="h-9 rounded-md border px-2 text-xs"
        >
          <option value="">Selecciona definición</option>
          {definitions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <input
          aria-label="Nombre de variante"
          placeholder="Nombre de variante"
          value={variantName}
          onChange={(e) => setVariantName(e.target.value)}
          className="h-9 rounded-md border px-2 text-xs"
        />
        <button
          type="button"
          onClick={() => void createVariant()}
          className="rounded-md border px-3 text-xs font-semibold"
        >
          Crear variante
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-[color:var(--color-success)]">{message}</p>}
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {definitions.map((d) => (
          <div key={d.id} className="rounded-md bg-[color:var(--color-surface-muted)] p-2 text-xs">
            <strong>{d.name}</strong>
            <span className="ml-2 text-[color:var(--color-text-muted)]">
              {variants.filter((v) => v.exerciseId === d.id).length} variantes
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

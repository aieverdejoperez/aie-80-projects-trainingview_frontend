'use client';

import { SettingsCard, SettingsSectionHeader } from '@/components/settings/settings-shell';
import { useCatalogExercisesQuery, useSportDisciplinesQuery } from '@/shared/sports-catalog';
import { Alert, AutoSkeleton, Button, Input } from '@/shared/ui';
import { useEffect, useMemo, useState } from 'react';

import {
  type AthleteDiscipline,
  type AthleteExerciseIntensityValue,
  type AthleteIntensityZone,
  useAthleteProfileMutations,
  useAthleteProfileQuery,
} from '@/shared/athlete-profile';
import { athleteProfileMutationMessage } from './athlete-profile-error';

const SELECT_CLASS =
  'h-11 w-full rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-base outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]';

function DisciplineCard({
  discipline,
  onRemove,
  onSave,
  onUpdateFromSystem,
  onKeepAsCustom,
  onSaveExercise,
  pending,
}: {
  discipline: AthleteDiscipline;
  onRemove: () => void;
  onSave: (zones: AthleteIntensityZone[]) => void;
  onUpdateFromSystem: () => void;
  onKeepAsCustom: () => void;
  onSaveExercise: (
    exerciseId: string,
    variantId: string | null,
    values: AthleteExerciseIntensityValue[],
  ) => void;
  pending: boolean;
}) {
  const [zones, setZones] = useState(discipline.zones);
  const [exerciseId, setExerciseId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setZones(discipline.zones);
    setDirty(false);
  }, [discipline]);

  const metricById = useMemo(
    () => new Map(discipline.metrics.map((metric) => [metric.metricId, metric])),
    [discipline.metrics],
  );

  const updateRange = (
    zoneIndex: number,
    metricId: string,
    field: 'lowerValue' | 'upperValue',
    value: number,
  ) => {
    setZones((current) => {
      const next = current.map((zone) => ({
        ...zone,
        metricRanges: zone.metricRanges.map((range) => ({ ...range })),
      }));
      const target = next[zoneIndex]?.metricRanges.find((range) => range.metricId === metricId);
      if (!target) return current;
      target[field] = value;

      if (field === 'upperValue') {
        const following = next[zoneIndex + 1]?.metricRanges.find(
          (range) => range.metricId === metricId,
        );
        if (following) following.lowerValue = value;
      } else if (zoneIndex > 0) {
        const previous = next[zoneIndex - 1]?.metricRanges.find(
          (range) => range.metricId === metricId,
        );
        if (previous) previous.upperValue = value;
      }
      return next;
    });
    setDirty(true);
  };

  return (
    <SettingsCard
      title={discipline.disciplineName}
      description={`Configuración ${discipline.configurationMode === 'system' ? 'del sistema' : 'personalizada'} · copiada el ${new Date(discipline.copiedAtUtc).toLocaleDateString('es-ES')}`}
    >
      {discipline.isSystemDivergent && (
        <Alert tone="warn" title="Hay una configuración nueva del sistema" className="mb-4">
          <p className="mb-3">
            Tus zonas actuales no han cambiado. Puedes aplicar la versión vigente o conservar
            exactamente estos valores como configuración personalizada.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              eventId="settings.profile.athlete.zones.update_system"
              onClick={onUpdateFromSystem}
              disabled={pending}
            >
              Actualizar desde el sistema
            </Button>
            <Button
              type="button"
              eventId="settings.profile.athlete.zones.keep_custom"
              variant="ghost"
              onClick={onKeepAsCustom}
              disabled={pending}
            >
              Mantener como personalizada
            </Button>
          </div>
        </Alert>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[color:var(--color-border)] text-left">
              <th className="px-2 py-3 font-semibold">Zona</th>
              {discipline.metrics.map((metric) => (
                <th key={metric.metricId} className="px-2 py-3 font-semibold">
                  {metric.name} ({metric.measureType})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {zones.map((zone, zoneIndex) => (
              <tr key={zone.zoneId} className="border-b border-[color:var(--color-border)]">
                <td className="px-2 py-3 font-medium">{zone.label}</td>
                {discipline.metrics.map((metric) => {
                  const range = zone.metricRanges.find((item) => item.metricId === metric.metricId);
                  if (!range) {
                    return (
                      <td
                        key={metric.metricId}
                        className="px-2 py-3 text-[color:var(--color-danger)]"
                      >
                        Métrica incompleta
                      </td>
                    );
                  }
                  return (
                    <td key={metric.metricId} className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <Input
                          aria-label={`${zone.label} ${metricById.get(metric.metricId)?.name} mínimo`}
                          type="number"
                          min={0}
                          step="any"
                          value={range.lowerValue}
                          disabled={zoneIndex === 0 || pending}
                          onChange={(event) =>
                            updateRange(
                              zoneIndex,
                              metric.metricId,
                              'lowerValue',
                              Number(event.target.value),
                            )
                          }
                        />
                        <span aria-hidden>–</span>
                        <Input
                          aria-label={`${zone.label} ${metricById.get(metric.metricId)?.name} máximo`}
                          type="number"
                          min={0}
                          step="any"
                          value={range.upperValue}
                          disabled={pending}
                          onChange={(event) =>
                            updateRange(
                              zoneIndex,
                              metric.metricId,
                              'upperValue',
                              Number(event.target.value),
                            )
                          }
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          eventId="settings.profile.athlete.discipline.remove"
          variant="ghost"
          onClick={onRemove}
          disabled={pending}
        >
          Retirar disciplina
        </Button>
        <div className="flex gap-2">
          <Button
            type="button"
            eventId="settings.profile.athlete.zones.discard"
            variant="ghost"
            disabled={!dirty || pending}
            onClick={() => {
              setZones(discipline.zones);
              setDirty(false);
            }}
          >
            Descartar
          </Button>
          <Button
            type="button"
            eventId="settings.profile.athlete.zones.save"
            disabled={!dirty || pending}
            onClick={() => onSave(zones)}
          >
            Guardar como personalizada
          </Button>
        </div>
      </div>
      {/* Exercise and variant configuration is rendered by the three-level editor below. */}
      <div className="hidden">
        <div className="mb-2 text-sm font-semibold">Override personal de ejercicio o variante</div>
        <p className="mb-3 text-xs text-[color:var(--color-text-muted)]">
          Se aplica antes que la definición de ejercicio. Introduce los identificadores del
          catálogo.
        </p>
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
          <Input
            aria-label="ID de ejercicio"
            placeholder="ID ejercicio"
            value={exerciseId}
            onChange={(event) => setExerciseId(event.target.value)}
            disabled={pending}
          />
          <Input
            aria-label="ID de variante opcional"
            placeholder="ID variante (opcional)"
            value={variantId}
            onChange={(event) => setVariantId(event.target.value)}
            disabled={pending}
          />
          <Button
            type="button"
            eventId="settings.profile.athlete.zones.save"
            disabled={!exerciseId || pending}
            onClick={() =>
              onSaveExercise(
                exerciseId,
                variantId || null,
                zones.flatMap((zone) =>
                  zone.metricRanges.map((range) => ({
                    zoneId: zone.zoneId,
                    metricId: range.metricId,
                    lowerValue: range.lowerValue,
                    upperValue: range.upperValue,
                  })),
                ),
              )
            }
          >
            Guardar override
          </Button>
        </div>
        {discipline.exerciseOverrides.length > 0 && (
          <div className="mt-3 space-y-1 text-xs text-[color:var(--color-text-muted)]">
            {discipline.exerciseOverrides.map((item) => (
              <div key={item.configurationId}>
                {item.exerciseVariantId ? 'Variante' : 'Ejercicio'} ·{' '}
                {item.exerciseVariantId ?? item.exerciseId} · {item.values.length} valores
              </div>
            ))}
          </div>
        )}
      </div>
    </SettingsCard>
  );
}

function ZoneEditor({
  zones,
  metrics,
  onSave,
  pending,
}: {
  zones: AthleteIntensityZone[];
  metrics: AthleteDiscipline['metrics'];
  onSave: (values: AthleteExerciseIntensityValue[]) => void;
  pending: boolean;
}) {
  const [draft, setDraft] = useState(
    zones.flatMap((zone) =>
      zone.metricRanges.map((range) => ({
        zoneId: zone.zoneId,
        metricId: range.metricId,
        lowerValue: range.lowerValue,
        upperValue: range.upperValue,
      })),
    ),
  );
  useEffect(
    () =>
      setDraft(
        zones.flatMap((zone) =>
          zone.metricRanges.map((range) => ({
            zoneId: zone.zoneId,
            metricId: range.metricId,
            lowerValue: range.lowerValue,
            upperValue: range.upperValue,
          })),
        ),
      ),
    [zones],
  );
  return (
    <div>
      <div className="max-h-56 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b">
              <th className="p-1">Zona</th>
              <th className="p-1">Métrica</th>
              <th className="p-1">Mínimo</th>
              <th className="p-1">Máximo</th>
            </tr>
          </thead>
          <tbody>
            {zones.flatMap((zone) =>
              zone.metricRanges.map((range) => {
                const index = draft.findIndex(
                  (item) => item.zoneId === zone.zoneId && item.metricId === range.metricId,
                );
                const value = draft[index] ?? range;
                return (
                  <tr key={`${zone.zoneId}-${range.metricId}`} className="border-b">
                    <td className="p-1 font-medium">{zone.label}</td>
                    <td className="p-1">
                      {metrics.find((metric) => metric.metricId === range.metricId)?.name ??
                        'Métrica'}
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        step="any"
                        value={value.lowerValue}
                        disabled={pending}
                        onChange={(event) =>
                          setDraft((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? {
                                    ...item,
                                    lowerValue: Number(event.target.value),
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        step="any"
                        value={value.upperValue}
                        disabled={pending}
                        onChange={(event) =>
                          setDraft((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? {
                                    ...item,
                                    upperValue: Number(event.target.value),
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </div>
      <Button
        type="button"
        eventId="settings.profile.athlete.zones.save"
        className="mt-3"
        disabled={pending}
        onClick={() => onSave(draft)}
      >
        Guardar valores
      </Button>
    </div>
  );
}

export function AthleteProfileContainer() {
  const profileQuery = useAthleteProfileQuery();
  // `selectable`: este catálogo solo alimenta la lista de modalidades que el atleta
  // puede AÑADIR. Las que ya tiene configuradas se nombran desde su propio perfil, así
  // que aquí no hace falta resolver bajas.
  const catalogQuery = useSportDisciplinesQuery();
  const exercisesQuery = useCatalogExercisesQuery();
  const mutations = useAthleteProfileMutations();
  const [selectedDisciplineId, setSelectedDisciplineId] = useState('');
  const [operationError, setOperationError] = useState<string | null>(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedProfileDisciplineId, setSelectedProfileDisciplineId] = useState<string | null>(
    null,
  );

  const configuredIds = useMemo(
    () => new Set(profileQuery.data?.disciplines.map((item) => item.disciplineId) ?? []),
    [profileQuery.data],
  );
  const availableDisciplines = useMemo(
    () =>
      (catalogQuery.data ?? []).filter(
        (discipline) => discipline.isActive && !configuredIds.has(discipline.id),
      ),
    [catalogQuery.data, configuredIds],
  );
  const selectedDisciplineIds = useMemo(
    () => new Set(profileQuery.data?.disciplines.map((item) => item.disciplineId) ?? []),
    [profileQuery.data],
  );
  const availableExercises = useMemo(
    () =>
      (exercisesQuery.data?.exercises ?? []).filter((exercise) =>
        selectedDisciplineIds.has(exercise.disciplineId),
      ),
    [exercisesQuery.data, selectedDisciplineIds],
  );
  const availableVariants = useMemo(
    () =>
      (exercisesQuery.data?.variants ?? []).filter((variant) =>
        variant.disciplineIds.some((id) => selectedDisciplineIds.has(id)),
      ),
    [exercisesQuery.data, selectedDisciplineIds],
  );
  const selectedDiscipline =
    profileQuery.data?.disciplines.find(
      (item) => item.disciplineId === selectedProfileDisciplineId,
    ) ?? profileQuery.data?.disciplines[0];
  const selectedExercise =
    availableExercises.find((item) => item.id === selectedExerciseId) ?? availableExercises[0];
  const selectedVariant =
    availableVariants.find((item) => item.id === selectedVariantId) ?? availableVariants[0];
  const pending =
    mutations.add.isPending ||
    mutations.remove.isPending ||
    mutations.replaceZones.isPending ||
    mutations.updateFromSystem.isPending ||
    mutations.keepAsCustom.isPending ||
    mutations.replaceExerciseConfiguration.isPending;

  const run = (promise: Promise<unknown>) => {
    setOperationError(null);
    promise.catch((error) => setOperationError(athleteProfileMutationMessage(error)));
  };

  if (profileQuery.isPending) {
    return <AutoSkeleton variant="profile" />;
  }
  if (profileQuery.isError) {
    return (
      <Alert tone="danger" title="No se ha podido cargar el perfil de atleta">
        Reintenta la operación o comprueba la conexión con el servicio.
      </Alert>
    );
  }

  return (
    <div data-page-id="PAGE-R047-athlete-profile">
      <SettingsSectionHeader
        title="Perfil de atleta"
        description="Configura tus disciplinas y conserva una copia estable de las zonas que utilizas."
      />

      {operationError && (
        <Alert tone="danger" title="No se ha guardado el cambio" className="mb-4">
          {operationError}
        </Alert>
      )}

      <SettingsCard
        title="Añadir disciplina"
        description="La configuración inicial se copia desde SportsCatalog y no cambiará sin tu confirmación."
      >
        <div className="flex flex-col gap-3 md:flex-row">
          <select
            aria-label="Disciplina"
            className={SELECT_CLASS}
            value={selectedDisciplineId}
            disabled={catalogQuery.isPending || pending}
            onChange={(event) => setSelectedDisciplineId(event.target.value)}
          >
            <option value="">Selecciona una disciplina</option>
            {availableDisciplines.map((discipline) => (
              <option key={discipline.id} value={discipline.id}>
                {discipline.name}
              </option>
            ))}
          </select>
          <Button
            type="button"
            eventId="settings.profile.athlete.discipline.add"
            disabled={!selectedDisciplineId || pending}
            onClick={() => {
              const disciplineId = selectedDisciplineId;
              setSelectedDisciplineId('');
              run(mutations.add.mutateAsync(disciplineId));
            }}
          >
            Añadir
          </Button>
        </div>
      </SettingsCard>

      {profileQuery.data?.disciplines.length === 0 ? (
        <Alert tone="info" title="Todavía no has añadido disciplinas">
          Selecciona una disciplina para copiar sus zonas del sistema y poder personalizarlas.
        </Alert>
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          <SettingsCard
            title="Disciplinas"
            description="Selecciona una disciplina para editar sus zonas."
          >
            <div className="space-y-2">
              {profileQuery.data?.disciplines.map((item) => (
                <Button
                  key={item.athleteDisciplineId}
                  type="button"
                  eventId="settings.profile.athlete.discipline.select"
                  onClick={() => setSelectedProfileDisciplineId(item.disciplineId)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${selectedDiscipline?.disciplineId === item.disciplineId ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]' : 'border-[color:var(--color-border)]'}`}
                >
                  {item.disciplineName}
                </Button>
              ))}
            </div>
            {selectedDiscipline && (
              <DisciplineCard
                discipline={selectedDiscipline}
                pending={pending}
                onRemove={() =>
                  run(mutations.remove.mutateAsync(selectedDiscipline.athleteDisciplineId))
                }
                onSave={(zones) =>
                  run(
                    mutations.replaceZones.mutateAsync({
                      athleteDisciplineId: selectedDiscipline.athleteDisciplineId,
                      zones,
                    }),
                  )
                }
                onUpdateFromSystem={() =>
                  run(
                    mutations.updateFromSystem.mutateAsync(selectedDiscipline.athleteDisciplineId),
                  )
                }
                onKeepAsCustom={() =>
                  run(mutations.keepAsCustom.mutateAsync(selectedDiscipline.athleteDisciplineId))
                }
                onSaveExercise={() => undefined}
              />
            )}
          </SettingsCard>
          <SettingsCard
            title="Ejercicios"
            description="Padres disponibles en las disciplinas seleccionadas."
          >
            <div className="space-y-2">
              {availableExercises.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  eventId="settings.profile.athlete.exercise.select"
                  onClick={() => setSelectedExerciseId(item.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${selectedExercise?.id === item.id ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]' : 'border-[color:var(--color-border)]'}`}
                >
                  {item.name}
                </Button>
              ))}
            </div>
            {selectedExercise && selectedDiscipline && (
              <div className="mt-4 rounded-lg border p-3">
                <p className="mb-2 text-xs text-[color:var(--color-text-muted)]">
                  Valores de la disciplina seleccionada: {selectedDiscipline.disciplineName}
                </p>
                <ZoneEditor
                  zones={selectedDiscipline.zones}
                  metrics={selectedDiscipline.metrics}
                  pending={pending}
                  onSave={(values) =>
                    run(
                      mutations.replaceExerciseConfiguration.mutateAsync({
                        athleteDisciplineId: selectedDiscipline.athleteDisciplineId,
                        exerciseId: selectedExercise.id,
                        exerciseVariantId: null,
                        values,
                      }),
                    )
                  }
                />
              </div>
            )}
          </SettingsCard>
          <SettingsCard
            title="Variantes de uso"
            description="Variantes disponibles para las disciplinas seleccionadas."
          >
            <div className="space-y-2">
              {availableVariants.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  eventId="settings.profile.athlete.variant.select"
                  onClick={() => setSelectedVariantId(item.id)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm ${selectedVariant?.id === item.id ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]' : 'border-[color:var(--color-border)]'}`}
                >
                  <span className="font-medium">{item.name}</span>
                  <span className="mt-1 block text-xs text-[color:var(--color-text-muted)]">
                    {availableExercises.find((exercise) => exercise.id === item.exerciseId)?.name ??
                      ''}
                  </span>
                </Button>
              ))}
            </div>
            {selectedVariant && selectedDiscipline && (
              <div className="mt-4 rounded-lg border p-3">
                <p className="mb-2 text-xs text-[color:var(--color-text-muted)]">
                  Valores de la disciplina seleccionada: {selectedDiscipline.disciplineName}
                </p>
                <ZoneEditor
                  zones={selectedDiscipline.zones}
                  metrics={selectedDiscipline.metrics}
                  pending={pending}
                  onSave={(values) =>
                    run(
                      mutations.replaceExerciseConfiguration.mutateAsync({
                        athleteDisciplineId: selectedDiscipline.athleteDisciplineId,
                        exerciseId: selectedVariant.exerciseId,
                        exerciseVariantId: selectedVariant.id,
                        values,
                      }),
                    )
                  }
                />
              </div>
            )}
          </SettingsCard>
        </div>
      )}
    </div>
  );
}

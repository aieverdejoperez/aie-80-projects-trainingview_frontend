'use client';

import { SettingsCard, SettingsSectionHeader } from '@/components/settings/settings-shell';
import { useSportDisciplinesQuery } from '@/shared/sports-catalog';
import { Alert, Button, Input, Text } from '@/shared/ui';
import { useEffect, useMemo, useState } from 'react';

import {
  type AthleteDiscipline,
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
  pending,
}: {
  discipline: AthleteDiscipline;
  onRemove: () => void;
  onSave: (zones: AthleteIntensityZone[]) => void;
  onUpdateFromSystem: () => void;
  onKeepAsCustom: () => void;
  pending: boolean;
}) {
  const [zones, setZones] = useState(discipline.zones);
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
    </SettingsCard>
  );
}

export function AthleteProfileContainer() {
  const profileQuery = useAthleteProfileQuery();
  // `selectable`: este catálogo solo alimenta la lista de modalidades que el atleta
  // puede AÑADIR. Las que ya tiene configuradas se nombran desde su propio perfil, así
  // que aquí no hace falta resolver bajas.
  const catalogQuery = useSportDisciplinesQuery('selectable');
  const mutations = useAthleteProfileMutations();
  const [selectedDisciplineId, setSelectedDisciplineId] = useState('');
  const [operationError, setOperationError] = useState<string | null>(null);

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
  const pending =
    mutations.add.isPending ||
    mutations.remove.isPending ||
    mutations.replaceZones.isPending ||
    mutations.updateFromSystem.isPending ||
    mutations.keepAsCustom.isPending;

  const run = (promise: Promise<unknown>) => {
    setOperationError(null);
    promise.catch((error) => setOperationError(athleteProfileMutationMessage(error)));
  };

  if (profileQuery.isPending) {
    return <Text tone="muted">Cargando perfil de atleta…</Text>;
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
        profileQuery.data?.disciplines.map((discipline) => (
          <DisciplineCard
            key={discipline.athleteDisciplineId}
            discipline={discipline}
            pending={pending}
            onRemove={() => run(mutations.remove.mutateAsync(discipline.athleteDisciplineId))}
            onSave={(zones) =>
              run(
                mutations.replaceZones.mutateAsync({
                  athleteDisciplineId: discipline.athleteDisciplineId,
                  zones,
                }),
              )
            }
            onUpdateFromSystem={() =>
              run(mutations.updateFromSystem.mutateAsync(discipline.athleteDisciplineId))
            }
            onKeepAsCustom={() =>
              run(mutations.keepAsCustom.mutateAsync(discipline.athleteDisciplineId))
            }
          />
        ))
      )}
    </div>
  );
}

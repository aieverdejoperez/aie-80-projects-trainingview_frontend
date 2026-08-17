'use client';

import { SportsCatalogIntensityZonesPanel } from '@/components/admin/sports-catalog-intensity-zones-panel';
import {
  type IntensityProfile,
  deleteIntensityProfile,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { logError } from '@/lib/log-error';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  NameCell,
  RowActionButton,
  Th,
} from '../_components/catalog-table';

export default function IntensityProfilesTabPage() {
  const t = useDict(sportsCatalogDict);
  const {
    intensityProfiles,
    openCreate,
    openEdit,
    openIntensityZones,
    intensityZonesModalState,
    closeIntensityZonesModal,
  } = useCatalog();
  const { rows, loading, error, errorMessage } = intensityProfiles;
  const router = useRouter();
  const pathname = usePathname();

  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter(
        (profile) =>
          profile.name.toLowerCase().includes(q) ||
          (profile.description?.toLowerCase().includes(q) ?? false),
      )
    : rows;

  async function handleDelete(profile: IntensityProfile) {
    if (!window.confirm(`Eliminar el perfil "${profile.name}"?`)) return;
    try {
      await deleteIntensityProfile(profile.id);
      intensityProfiles.reload();
      if (!pathname.endsWith('/pro')) {
        const base = pathname.split('/sports-catalog')[0];
        router.push(base + '/sports-catalog/pro');
      }
    } catch (err) {
      logError('sports-catalog-intensity-profiles-delete', err);
      window.alert(err instanceof Error ? err.message : 'No se pudo eliminar el perfil.');
    }
  }

  return (
    <CatalogTable
      t={t}
      count={filtered.length}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={t.search.placeholder}
      loading={loading}
      error={error}
      errorMessage={errorMessage}
      createLabel={t.create.intensityProfile}
      onCreate={() => openCreate('intensityProfile')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>Descripción</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((profile) => {
        const isZonesExpanded =
          intensityZonesModalState.target?.id === profile.id &&
          intensityZonesModalState.type === 'intensityProfile';

        return (
          <Fragment key={profile.id}>
            <tr className="border-t border-[color:var(--color-border-soft)]">
              <NameCell onClick={() => openEdit('intensityProfile', profile)}>
                {profile.name}
              </NameCell>
              <td className="px-3 py-2 text-[color:var(--color-text-muted)]">
                {profile.description || '—'}
              </td>
              <ActionsCell>
                <div className="flex justify-end gap-2">
                  <RowActionButton
                    onClick={() => openEdit('intensityProfile', profile)}
                    label={t.actions.edit}
                  />
                  <RowActionButton
                    onClick={() => {
                      if (isZonesExpanded) {
                        closeIntensityZonesModal();
                      } else {
                        openIntensityZones(profile, 'intensityProfile');
                      }
                    }}
                    label={isZonesExpanded ? 'Ocultar zonas' : t.actions.zones}
                  />
                  <RowActionButton
                    onClick={() => void handleDelete(profile)}
                    label={t.actions.delete}
                  />
                </div>
              </ActionsCell>
            </tr>
            {isZonesExpanded && (
              <tr className="border-t border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/20">
                <td colSpan={3} className="p-3 sm:p-5 max-w-0">
                  <div className="w-full max-w-full overflow-hidden">
                    <SportsCatalogIntensityZonesPanel
                      target={profile}
                      type="intensityProfile"
                      onClose={closeIntensityZonesModal}
                    />
                  </div>
                </td>
              </tr>
            )}
          </Fragment>
        );
      })}
    </CatalogTable>
  );
}

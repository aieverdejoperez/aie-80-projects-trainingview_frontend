'use client';

// privacy-container.tsx — wiring de settings/privacy + Danger Zone. Cablea
// usePrivacyQuery + update + data-export + delete-account. Mantiene drafts locales
// (settings + formulario de borrado). Renderiza <PrivacyView/>.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { PrivacySettings } from '../api/contracts/privacy.contract';
import {
  DATA_EXPORT_QUERY_KEY,
  PRIVACY_QUERY_KEY,
  useDataExportQuery,
  useDeleteAccountMutation,
  usePrivacyQuery,
  useRequestDataExportMutation,
  useUpdatePrivacyMutation,
} from '../api/queries';
import { PrivacyView } from './privacy-view';
import type { PrivacyKey } from './privacy-view-props';

export function PrivacyContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = usePrivacyQuery();
  const dataExportQuery = useDataExportQuery();
  const [draft, setDraft] = useState<PrivacySettings | null>(null);

  useEffect(() => {
    if (data) setDraft(data);
  }, [data]);

  const updateMutation = useUpdatePrivacyMutation({
    onSuccess: (next) => {
      queryClient.setQueryData(PRIVACY_QUERY_KEY, next);
      setDraft(next);
    },
  });

  const exportMutation = useRequestDataExportMutation({
    onSuccess: (next) => {
      queryClient.setQueryData(DATA_EXPORT_QUERY_KEY, next);
    },
  });

  // Danger zone: formulario de borrado local.
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const deleteMutation = useDeleteAccountMutation();

  const handleChange = <K extends PrivacyKey>(key: K, value: PrivacySettings[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const dirty = !!draft && !!data && JSON.stringify(draft) !== JSON.stringify(data);

  const handleDeleteAccount = () => {
    if (deleteConfirmation !== 'ELIMINAR' || !deletePassword) return;
    deleteMutation.mutate({
      current_password: deletePassword,
      confirmation: 'ELIMINAR',
    });
  };

  return (
    <PrivacyView
      settings={draft}
      loading={isPending}
      error={isError}
      saving={updateMutation.isPending}
      dirty={dirty}
      onChange={handleChange}
      onSave={() => draft && updateMutation.mutate(draft)}
      dataExport={dataExportQuery.data ?? null}
      exportPending={exportMutation.isPending}
      onRequestExport={() => exportMutation.mutate()}
      deletePassword={deletePassword}
      deleteConfirmation={deleteConfirmation}
      deletePending={deleteMutation.isPending}
      deleteErrorMessage={
        deleteMutation.isError ? 'No se pudo eliminar la cuenta. Revisa la contraseña.' : undefined
      }
      onDeletePasswordChange={setDeletePassword}
      onDeleteConfirmationChange={setDeleteConfirmation}
      onDeleteAccount={handleDeleteAccount}
    />
  );
}

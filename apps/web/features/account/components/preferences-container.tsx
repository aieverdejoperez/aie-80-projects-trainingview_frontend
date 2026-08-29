'use client';

// preferences-container.tsx — wiring de settings/preferences. Cablea
// usePreferencesQuery + useUpdatePreferencesMutation. Draft local editable que se
// sincroniza con el servidor al guardar. Renderiza <PreferencesView/>.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { UserPreferences } from '../api/contracts/preferences.contract';
import {
  PREFERENCES_QUERY_KEY,
  usePreferencesQuery,
  useUpdatePreferencesMutation,
} from '../api/queries';
import { PreferencesView } from './preferences-view';
import type { PreferenceKey } from './preferences-view-props';

export function PreferencesContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = usePreferencesQuery();
  const [draft, setDraft] = useState<UserPreferences | null>(null);

  useEffect(() => {
    if (data) setDraft(data);
  }, [data]);

  const mutation = useUpdatePreferencesMutation({
    onSuccess: (next) => {
      queryClient.setQueryData(PREFERENCES_QUERY_KEY, next);
      setDraft(next);
    },
  });

  const handleChange = <K extends PreferenceKey>(key: K, value: UserPreferences[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const dirty = !!draft && !!data && JSON.stringify(draft) !== JSON.stringify(data);

  return (
    <PreferencesView
      preferences={draft}
      loading={isPending}
      error={isError}
      saving={mutation.isPending}
      dirty={dirty}
      onChange={handleChange}
      onSave={() => draft && mutation.mutate(draft)}
    />
  );
}

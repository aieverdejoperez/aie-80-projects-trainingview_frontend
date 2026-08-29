'use client';

// notifications-container.tsx — wiring de settings/notifications. Cablea
// useNotificationsQuery + useUpdateNotificationsMutation. Mantiene un draft local
// editable y lo sincroniza con el servidor al guardar. Renderiza <NotificationsView/>.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { NotifPreferences } from '../api/contracts/notifications.contract';
import {
  NOTIFICATIONS_QUERY_KEY,
  useNotificationsQuery,
  useUpdateNotificationsMutation,
} from '../api/queries';
import { NotificationsView } from './notifications-view';
import type { NotifCategoryKey, NotifChannelKey } from './notifications-view-props';

export function NotificationsContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useNotificationsQuery();
  const [draft, setDraft] = useState<NotifPreferences | null>(null);

  // Sincroniza el draft cuando llegan/cambian los datos del servidor.
  useEffect(() => {
    if (data) setDraft(data);
  }, [data]);

  const mutation = useUpdateNotificationsMutation({
    onSuccess: (next) => {
      queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, next);
      setDraft(next);
    },
  });

  const handleToggle = (category: NotifCategoryKey, channel: NotifChannelKey, next: boolean) => {
    setDraft((prev) =>
      prev ? { ...prev, [category]: { ...prev[category], [channel]: next } } : prev,
    );
  };

  const dirty = !!draft && !!data && JSON.stringify(draft) !== JSON.stringify(data);

  return (
    <NotificationsView
      preferences={draft}
      loading={isPending}
      error={isError}
      saving={mutation.isPending}
      dirty={dirty}
      onToggle={handleToggle}
      onSave={() => draft && mutation.mutate(draft)}
    />
  );
}

'use client';

// messaging-container.tsx — wiring de la bandeja de mensajería (R010). Posee el
// estado de UI (hilo seleccionado + borrador del composer), cablea los 4 hooks del
// contrato y renderiza <MessagingView/>. El view es PURO; aquí vive todo el wiring.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { Thread } from '../api/contracts/threads.contract';
import {
  useMarkThreadReadMutation,
  useSendMessageMutation,
  useThreadMessagesQuery,
  useThreadsQuery,
} from '../api/queries';
import { MessagingView } from './messaging-view';

export function MessagingContainer() {
  const queryClient = useQueryClient();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const threadsQuery = useThreadsQuery();
  const messagesQuery = useThreadMessagesQuery(selectedThreadId ?? '');

  const markRead = useMarkThreadReadMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['messaging', 'threads', 'list'],
      });
    },
  });

  const sendMessage = useSendMessageMutation({
    onSuccess: () => {
      setDraft('');
      if (selectedThreadId) {
        queryClient.invalidateQueries({
          queryKey: ['messaging', 'threads', 'messages', selectedThreadId],
        });
      }
      queryClient.invalidateQueries({
        queryKey: ['messaging', 'threads', 'list'],
      });
    },
  });

  const handleSelectThread = (thread: Thread) => {
    setSelectedThreadId(thread.id);
    setDraft('');
    if (thread.unreadCount > 0) {
      markRead.mutate({ threadId: thread.id });
    }
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!selectedThreadId || text.length === 0 || sendMessage.isPending) return;
    sendMessage.mutate({ threadId: selectedThreadId, body: { text } });
  };

  return (
    <MessagingView
      threads={threadsQuery.data ?? []}
      selectedThreadId={selectedThreadId}
      messages={messagesQuery.data?.messages ?? []}
      threadsLoading={threadsQuery.isPending}
      threadsError={threadsQuery.isError}
      messagesLoading={Boolean(selectedThreadId) && messagesQuery.isPending}
      messagesError={messagesQuery.isError}
      draft={draft}
      sending={sendMessage.isPending}
      onSelectThread={handleSelectThread}
      onDraftChange={setDraft}
      onSend={handleSend}
    />
  );
}

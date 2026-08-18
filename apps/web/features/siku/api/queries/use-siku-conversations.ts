'use client';

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export interface SikuConversation {
  id: string;
  surface: string;
  title: string | null;
  status: 'open' | 'archived';
  created_at: string;
  updated_at: string;
  message_count: number;
}

export function useSikuConversationsQuery() {
  return useQuery({
    queryKey: ['siku', 'conversations'],
    queryFn: async (): Promise<SikuConversation[]> => {
      const token = getAccessToken();
      const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/conversations`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch SIKU conversations');
      }
      const data = await response.json();
      return data.conversations;
    },
  });
}

export function useDeleteSikuConversationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const token = getAccessToken();
      const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/conversations/${id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!response.ok) {
        throw new Error('Failed to delete SIKU conversation');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siku', 'conversations'] });
    },
  });
}

import type { SikuMessage } from '@tv/siku-contracts';

export function useSikuConversationMessagesQuery(conversationId: string | null) {
  return useQuery({
    queryKey: ['siku', 'conversations', conversationId, 'messages'],
    queryFn: async (): Promise<SikuMessage[]> => {
      if (!conversationId) return [];
      const token = getAccessToken();
      const response = await fetch(`${SIKU_SERVICE_URL}/api/siku/conversations/${conversationId}`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch SIKU conversation messages');
      }
      const data = await response.json();
      return data.messages;
    },
    enabled: !!conversationId,
  });
}

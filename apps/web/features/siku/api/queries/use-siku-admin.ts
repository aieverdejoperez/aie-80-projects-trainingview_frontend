import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface AgentConfigData {
  llm_primary: string;
  llm_fallback_1: string | null;
  llm_fallback_2: string | null;
  llm_fallback_3: string | null;
  priority: string;
  max_tokens_per_agent: number;
}

export interface AgentConfigResponse {
  config: AgentConfigData;
  updated_at: string;
  updated_reason: string;
}

export interface KillSwitchResponse {
  kill_switch: boolean;
  updated_at: string;
  updated_reason: string;
}

const getHeaders = async () => {
  const token = await getAccessToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    'x-admin-key': env.NEXT_PUBLIC_SIKU_ADMIN_KEY,
  };
};

export const useAgentConfigQuery = () => {
  return useQuery<AgentConfigResponse>({
    queryKey: ['siku-agent-config'],
    queryFn: async () => {
      const res = await fetch(`${env.NEXT_PUBLIC_SIKU_SERVICE_URL}/api/siku/admin/agent-config`, {
        headers: await getHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch agent config');
      return res.json();
    },
  });
};

export const useAgentConfigMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { reason: string } & AgentConfigData) => {
      const res = await fetch(`${env.NEXT_PUBLIC_SIKU_SERVICE_URL}/api/siku/admin/agent-config`, {
        method: 'PUT',
        headers: await getHeaders(),
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update agent config');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siku-agent-config'] });
    },
  });
};

export const useKillSwitchQuery = () => {
  return useQuery<KillSwitchResponse>({
    queryKey: ['siku-kill-switch'],
    queryFn: async () => {
      const res = await fetch(`${env.NEXT_PUBLIC_SIKU_SERVICE_URL}/api/siku/admin/settings`, {
        headers: await getHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch kill switch');
      return res.json();
    },
  });
};

export const useKillSwitchMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { kill_switch: boolean; reason: string }) => {
      const res = await fetch(`${env.NEXT_PUBLIC_SIKU_SERVICE_URL}/api/siku/admin/settings`, {
        method: 'PUT',
        headers: await getHeaders(),
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update kill switch');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['siku-kill-switch'] });
    },
  });
};

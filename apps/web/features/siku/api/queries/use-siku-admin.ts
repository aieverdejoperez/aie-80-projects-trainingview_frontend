import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface AgentSlotConfig {
  model: string;
  provider: 'nvidia' | 'gemini' | 'openai-compatible';
}

export interface AgentConfigData {
  llm_primary: AgentSlotConfig;
  llm_fallback_1: AgentSlotConfig | null;
  llm_fallback_2: AgentSlotConfig | null;
  llm_fallback_3: AgentSlotConfig | null;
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

export interface AdminOverviewResponse {
  today: {
    turns: number;
    input_tokens: number;
    output_tokens: number;
    cache_hits: number;
    active_users: number;
  };
  budgets: {
    per_user_limit: number;
    global_limit: number | null;
    global_spent_today: number;
  };
  kill_switch: boolean;
  patterns: {
    active: number;
    candidate: number;
    retired: number;
  };
  memory: {
    enabled: boolean;
    athletes: number;
  };
}

export interface TurnListItem {
  id: string;
  user_id: string;
  surface: string;
  request_kind: string;
  tier: string | null;
  model: string | null;
  escalated: boolean;
  validator_errors: number;
  validator_warnings: number;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  sport: string | null;
  pattern_key: string | null;
  created_at: string | null;
}

export interface AdminTurnsResponse {
  total: number;
  items: TurnListItem[];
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

export const useSikuAdminOverviewQuery = () => {
  return useQuery<AdminOverviewResponse>({
    queryKey: ['siku-admin-overview'],
    queryFn: async () => {
      const res = await fetch(`${env.NEXT_PUBLIC_SIKU_SERVICE_URL}/api/siku/admin/overview`, {
        headers: await getHeaders(),
      });
      if (!res.ok) throw new Error('Failed to fetch admin overview');
      return res.json();
    },
    refetchInterval: 15000, // Refetch every 15s to keep dashboard live
  });
};

export interface TurnsQueryParams {
  days?: number;
  limit?: number;
  offset?: number;
  user_id?: string;
  surface?: string;
}

export const useSikuAdminTurnsQuery = (params: TurnsQueryParams = {}) => {
  return useQuery<AdminTurnsResponse>({
    queryKey: ['siku-admin-turns', params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.days !== undefined) search.set('days', String(params.days));
      if (params.limit !== undefined) search.set('limit', String(params.limit));
      if (params.offset !== undefined) search.set('offset', String(params.offset));
      if (params.user_id) search.set('user_id', params.user_id);
      if (params.surface) search.set('surface', params.surface);

      const res = await fetch(
        `${env.NEXT_PUBLIC_SIKU_SERVICE_URL}/api/siku/admin/turns?${search.toString()}`,
        {
          headers: await getHeaders(),
        },
      );
      if (!res.ok) throw new Error('Failed to fetch admin turns');
      return res.json();
    },
    placeholderData: keepPreviousData,
  });
};

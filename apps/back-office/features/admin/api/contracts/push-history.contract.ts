import { z } from 'zod';
import { apiClient } from '@/lib/api/client';

export const PushBroadcastMetricSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  body: z.string(),
  channel: z.string(),
  scope: z.string(),
  estimatedRecipients: z.number(),
  deliveredCount: z.number(),
  readCount: z.number(),
  clickCount: z.number(),
  createdAt: z.string().datetime({ offset: true }),
});

export type PushBroadcastMetric = z.infer<typeof PushBroadcastMetricSchema>;

export const PushBroadcastHistoryResponseSchema = z.object({
  items: z.array(PushBroadcastMetricSchema),
  totalCount: z.number(),
});

export type PushBroadcastHistoryResponse = z.infer<typeof PushBroadcastHistoryResponseSchema>;

export async function fetchPushBroadcastHistory(skip: number = 0, take: number = 50): Promise<PushBroadcastHistoryResponse> {
  const payload = await apiClient.get('backoffice/notifications/push/history', {
    searchParams: { skip, take },
  });

  return PushBroadcastHistoryResponseSchema.parse(payload);
}

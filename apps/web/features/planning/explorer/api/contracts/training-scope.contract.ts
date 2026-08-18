import { z } from 'zod';

export const TrainingReadScopeSchema = z.enum(['own', 'public', 'all']);
export type TrainingReadScope = z.infer<typeof TrainingReadScopeSchema>;

export const AccessModeSchema = z.enum(['owner', 'public']);
export const OwnerUserIdSchema = z.string().uuid();
export type AccessMode = z.infer<typeof AccessModeSchema>;

export const CursorPageSchema = z
  .object({
    items: z.array(z.unknown()),
    next_cursor: z.string().nullable(),
  })
  .strict();

export function normalizeTrainingScope(value: string | null | undefined): TrainingReadScope {
  if (!value) return 'own';
  const parsed = TrainingReadScopeSchema.safeParse(value.toLowerCase());
  return parsed.success ? parsed.data : 'own';
}

export function normalizeOwnerUserId(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  return OwnerUserIdSchema.safeParse(value).success ? value : undefined;
}

export interface TrainingListParams {
  scope?: TrainingReadScope;
  ownerUserId?: string;
  cursor?: string;
  limit?: number;
  from?: string;
  to?: string;
}

export function toTrainingSearchParams(params: TrainingListParams): Record<string, string> {
  const searchParams: Record<string, string> = { scope: params.scope ?? 'own' };
  if (params.ownerUserId) searchParams.owner_user_id = params.ownerUserId;
  if (params.cursor) searchParams.cursor = params.cursor;
  if (params.limit) searchParams.limit = String(params.limit);
  if (params.from) searchParams.from = params.from;
  if (params.to) searchParams.to = params.to;
  return searchParams;
}

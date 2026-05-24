// API contract — Privacidad + Danger Zone (data-export + delete-account).
// R048 + R24.C03.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// Privacy settings
// ═══════════════════════════════════════════════════════════════════════════

export const PrivacySettingsSchema = z.object({
  profile_visibility: z.enum(['public', 'followers', 'private']),
  activity_visibility: z.enum(['public', 'followers', 'private']),
  searchable_by_email: z.boolean(),
  show_real_name: z.boolean(),
  allow_coach_requests: z.boolean(),
  allow_dm_from: z.enum(['everyone', 'followers', 'none']),
});
export type PrivacySettings = z.infer<typeof PrivacySettingsSchema>;

export async function getPrivacySettings(): Promise<PrivacySettings> {
  const response = await apiClient.get('users/me/privacy').json();
  return PrivacySettingsSchema.parse(response);
}

export async function updatePrivacySettings(
  body: Partial<PrivacySettings>,
): Promise<PrivacySettings> {
  const response = await apiClient.patch('users/me/privacy', { json: body }).json();
  return PrivacySettingsSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// Data export (RGPD)
// ═══════════════════════════════════════════════════════════════════════════

export const DataExportRequestSchema = z.object({
  status: z.enum(['idle', 'pending', 'ready', 'expired']),
  requested_at: z.string().datetime().nullable(),
  ready_at: z.string().datetime().nullable(),
  expires_at: z.string().datetime().nullable(),
  download_url: z.string().url().nullable(),
});
export type DataExportRequest = z.infer<typeof DataExportRequestSchema>;

export async function getDataExport(): Promise<DataExportRequest> {
  const response = await apiClient.get('users/me/data-export').json();
  return DataExportRequestSchema.parse(response);
}

export async function requestDataExport(): Promise<DataExportRequest> {
  const response = await apiClient.post('users/me/data-export').json();
  return DataExportRequestSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// Delete account (Danger Zone)
// ═══════════════════════════════════════════════════════════════════════════

export const DeleteAccountRequestSchema = z.object({
  current_password: z.string().min(1),
  confirmation: z.literal('ELIMINAR'),
  reason: z.string().max(500).optional(),
});
export type DeleteAccountRequest = z.infer<typeof DeleteAccountRequestSchema>;

export async function requestDeleteAccount(
  body: DeleteAccountRequest,
): Promise<{ ok: true; effective_at: string }> {
  const parsed = DeleteAccountRequestSchema.parse(body);
  return (await apiClient.post('users/me/delete', { json: parsed }).json()) as {
    ok: true;
    effective_at: string;
  };
}

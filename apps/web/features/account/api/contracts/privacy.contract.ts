// API contract — Privacidad + Danger Zone (data-export + delete-account).
// R048 + R24.C03.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. `.strict()`, casing único, mock alineado.
//
// FE-first, transport-mock: NINGUNO de estos endpoints existe en el backend hoy
// (verificado read-only: privacy / data-export / users/me/delete no aparecen en
// backend/src/apps/webApi/Endpoints/**). El mock MSW + fixtures SON la spec ejecutable.
// Casing snake_case (campos con underscore semántico + coherencia del feature).
// Cuando el backend los implemente, este shape es el contrato a cumplir. Ver findings.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// Privacy settings — FE-first. STRICT.
// ═══════════════════════════════════════════════════════════════════════════

export const PrivacySettingsSchema = z
  .object({
    profile_visibility: z.enum(['public', 'followers', 'private']),
    activity_visibility: z.enum(['public', 'followers', 'private']),
    searchable_by_email: z.boolean(),
    show_real_name: z.boolean(),
    allow_coach_requests: z.boolean(),
    allow_dm_from: z.enum(['everyone', 'followers', 'none']),
  })
  .strict();
export type PrivacySettings = z.infer<typeof PrivacySettingsSchema>;

export async function getPrivacySettings(): Promise<PrivacySettings> {
  const response = await apiClient.get('users/me/privacy').json();
  return PrivacySettingsSchema.parse(response);
}

export const PrivacySettingsUpdateSchema = PrivacySettingsSchema.partial();
export type PrivacySettingsUpdate = z.infer<typeof PrivacySettingsUpdateSchema>;

export async function updatePrivacySettings(body: PrivacySettingsUpdate): Promise<PrivacySettings> {
  const parsed = PrivacySettingsUpdateSchema.parse(body);
  const response = await apiClient.patch('users/me/privacy', { json: parsed }).json();
  return PrivacySettingsSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// Data export (RGPD)
// ═══════════════════════════════════════════════════════════════════════════

export const DataExportRequestSchema = z
  .object({
    status: z.enum(['idle', 'pending', 'ready', 'expired']),
    requested_at: z.string().datetime().nullable(),
    ready_at: z.string().datetime().nullable(),
    expires_at: z.string().datetime().nullable(),
    download_url: z.string().url().nullable(),
  })
  .strict();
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

export const DeleteAccountRequestSchema = z
  .object({
    current_password: z.string().min(1),
    confirmation: z.literal('ELIMINAR'),
    reason: z.string().max(500).optional(),
  })
  .strict();
export type DeleteAccountRequest = z.infer<typeof DeleteAccountRequestSchema>;

export const DeleteAccountResponseSchema = z
  .object({ ok: z.literal(true), effective_at: z.string().datetime() })
  .strict();
export type DeleteAccountResponse = z.infer<typeof DeleteAccountResponseSchema>;

export async function requestDeleteAccount(
  body: DeleteAccountRequest,
): Promise<DeleteAccountResponse> {
  const parsed = DeleteAccountRequestSchema.parse(body);
  const response = await apiClient.post('users/me/delete', { json: parsed }).json();
  return DeleteAccountResponseSchema.parse(response);
}

'use client';

// Query hooks — account/privacy + Danger Zone (R048 + R24.C03).
//
// Cubre: privacy settings (get + update), data-export (get + request) y
// delete-account. Hooks puros: solo la network call + el state de query/mutación.
// Los side effects de UI (invalidación de cache, redirect post-delete, tracking)
// viven en el container, vía onSuccess / onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type DataExportRequest,
  type DeleteAccountRequest,
  type DeleteAccountResponse,
  type PrivacySettings,
  type PrivacySettingsUpdate,
  getDataExport,
  getPrivacySettings,
  requestDataExport,
  requestDeleteAccount,
  updatePrivacySettings,
} from '../contracts/privacy.contract';

export const PRIVACY_QUERY_KEY = ['users', 'me', 'privacy'] as const;
export const DATA_EXPORT_QUERY_KEY = ['users', 'me', 'data-export'] as const;

export function usePrivacyQuery() {
  return useQuery({
    queryKey: PRIVACY_QUERY_KEY,
    queryFn: () => getPrivacySettings(),
    staleTime: 60 * 1000,
  });
}

export interface UseUpdatePrivacyOptions {
  onSuccess?: (data: PrivacySettings) => void;
  onError?: (error: unknown) => void;
}

export function useUpdatePrivacyMutation(options: UseUpdatePrivacyOptions = {}) {
  return useMutation<PrivacySettings, unknown, PrivacySettingsUpdate>({
    mutationFn: (body) => updatePrivacySettings(body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export function useDataExportQuery() {
  return useQuery({
    queryKey: DATA_EXPORT_QUERY_KEY,
    queryFn: () => getDataExport(),
    staleTime: 60 * 1000,
  });
}

export interface UseDataExportOptions {
  onSuccess?: (data: DataExportRequest) => void;
  onError?: (error: unknown) => void;
}

export function useRequestDataExportMutation(options: UseDataExportOptions = {}) {
  return useMutation<DataExportRequest, unknown, void>({
    mutationFn: () => requestDataExport(),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseDeleteAccountOptions {
  onSuccess?: (data: DeleteAccountResponse) => void;
  onError?: (error: unknown) => void;
}

export function useDeleteAccountMutation(options: UseDeleteAccountOptions = {}) {
  return useMutation<DeleteAccountResponse, unknown, DeleteAccountRequest>({
    mutationFn: (body) => requestDeleteAccount(body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

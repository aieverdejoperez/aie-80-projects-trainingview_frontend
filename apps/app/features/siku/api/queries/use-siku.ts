'use client';

// Query hooks del feature SIKU — wrappers TanStack `useMutation` de las fns de
// contrato (postSikuGenerate / postSikuRefine / postSaveSession).
//
// Hooks puros: solo la network call + el state de mutación. Los side effects de UI
// (router, invalidación de cache, mapping de errores, tracking) viven en el container
// que consuma el hook, vía las opciones `onSuccess` / `onError`.

import { useMutation } from '@tanstack/react-query';

import {
  type SaveSessionRequest,
  type SaveSessionResponse,
  type SikuGenerateRequest,
  type SikuGenerateResponse,
  type SikuRefineRequest,
  type SikuRefineResponse,
  postSaveSession,
  postSikuGenerate,
  postSikuRefine,
} from '../contracts';

export interface UseSikuGenerateMutationOptions {
  onSuccess?: (data: SikuGenerateResponse) => void;
  onError?: (error: unknown) => void;
}

export function useSikuGenerateMutation(options: UseSikuGenerateMutationOptions = {}) {
  return useMutation<SikuGenerateResponse, unknown, SikuGenerateRequest>({
    mutationFn: (input) => postSikuGenerate(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseSikuRefineMutationOptions {
  onSuccess?: (data: SikuRefineResponse) => void;
  onError?: (error: unknown) => void;
}

export function useSikuRefineMutation(options: UseSikuRefineMutationOptions = {}) {
  return useMutation<SikuRefineResponse, unknown, SikuRefineRequest>({
    mutationFn: (input) => postSikuRefine(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseSaveSessionMutationOptions {
  onSuccess?: (data: SaveSessionResponse) => void;
  onError?: (error: unknown) => void;
}

export function useSaveSessionMutation(options: UseSaveSessionMutationOptions = {}) {
  return useMutation<SaveSessionResponse, unknown, SaveSessionRequest>({
    mutationFn: (input) => postSaveSession(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

'use client';

// Query hooks del sub-feature train-link/proposals — GET listado (query) +
// crear/responder (mutations).
//
// Hooks puros: solo la network call + el state de la query/mutación. Los side
// effects de UI (invalidación de cache, router, tracking) viven en el container
// vía las opciones `onSuccess` / `onError`.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type CreateProposalRequest,
  type CreateProposalResponse,
  type UpdateProposalRequest,
  type UpdateProposalResponse,
  getProposals,
  patchProposal,
  postProposal,
} from '../contracts/proposals.contract';

export function useProposalsQuery() {
  return useQuery({
    queryKey: ['train-link', 'proposals'],
    queryFn: () => getProposals(),
    staleTime: 60 * 1000,
  });
}

export interface UseCreateProposalMutationOptions {
  onSuccess?: (data: CreateProposalResponse) => void;
  onError?: (error: unknown) => void;
}

export function useCreateProposalMutation(options: UseCreateProposalMutationOptions = {}) {
  return useMutation<CreateProposalResponse, unknown, CreateProposalRequest>({
    mutationFn: (input) => postProposal(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseUpdateProposalMutationOptions {
  onSuccess?: (data: UpdateProposalResponse) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateProposalMutation(options: UseUpdateProposalMutationOptions = {}) {
  return useMutation<UpdateProposalResponse, unknown, { id: string; body: UpdateProposalRequest }>({
    mutationFn: ({ id, body }) => patchProposal(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

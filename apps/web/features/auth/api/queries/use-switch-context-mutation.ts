import { type UseMutationOptions, useMutation } from '@tanstack/react-query';

import type { NormalizedApiError } from '@/lib/api/api-error';

import {
  type SwitchContextRequest,
  type SwitchContextResponse,
  switchContextRequest,
} from '../contracts/switch-context.contract';

export function useSwitchContextMutation(
  options?: UseMutationOptions<SwitchContextResponse, NormalizedApiError, SwitchContextRequest>,
) {
  return useMutation({
    mutationFn: switchContextRequest,
    ...options,
  });
}

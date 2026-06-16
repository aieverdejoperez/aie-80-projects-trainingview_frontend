'use client';

// Hooks TanStack Query para el enrollment/gestión de 2FA (R24.C02 §2).
// Consumen security.contract.ts (FE-first, transport-mock listo en MSW).

import { useMutation } from '@tanstack/react-query';

import {
  twoFaDisable,
  twoFaEnrollStart,
  twoFaEnrollVerify,
  twoFaRegenerateRecoveryCodes,
} from '../contracts/security.contract';

export function useTwoFaEnrollStart() {
  return useMutation({ mutationFn: twoFaEnrollStart });
}

export function useTwoFaEnrollVerify() {
  return useMutation({ mutationFn: twoFaEnrollVerify });
}

export function useTwoFaDisable() {
  return useMutation({ mutationFn: twoFaDisable });
}

export function useTwoFaRegenerateRecoveryCodes() {
  return useMutation({ mutationFn: twoFaRegenerateRecoveryCodes });
}

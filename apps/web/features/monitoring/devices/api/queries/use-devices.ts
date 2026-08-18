'use client';

// Query hooks — monitoring/devices (pantalla pivote R021).
//
// Hooks puros: solo la network call + el state de query/mutación. Los side effects de
// UI (router, invalidación de cache, tracking) viven en el container que consuma el
// hook, vía las opciones onSuccess / onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type DeviceConnectionResponse,
  connectDevice,
  disconnectDevice,
  getDevices,
} from '../contracts/devices.contract';

export function useDevicesQuery() {
  return useQuery({
    queryKey: ['monitoring', 'devices'],
    queryFn: () => getDevices(),
    staleTime: 30 * 1000,
  });
}

export interface UseDeviceMutationOptions {
  onSuccess?: (data: DeviceConnectionResponse) => void;
  onError?: (error: unknown) => void;
}

export function useConnectDeviceMutation(options: UseDeviceMutationOptions = {}) {
  return useMutation<DeviceConnectionResponse, unknown, string>({
    mutationFn: (id) => connectDevice(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export function useDisconnectDeviceMutation(options: UseDeviceMutationOptions = {}) {
  return useMutation<DeviceConnectionResponse, unknown, string>({
    mutationFn: (id) => disconnectDevice(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

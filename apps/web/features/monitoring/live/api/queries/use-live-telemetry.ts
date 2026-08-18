'use client';

// useLiveTelemetryQuery — TanStack Query hook para GET monitoring/live/{pin}.
//
// Polling ~1 Hz (refetchInterval 1000): la app de escritorio publica telemetría
// cada segundo y el visor la refleja. `staleTime: 0` para que cada tick sea
// fresco. `retry: false`: un fallo real de red no debe apilar reintentos con
// backoff encima del intervalo de 1 s (el 404 ya se traduce a `null` en el
// contrato, así que no cuenta como error).

import { useQuery } from '@tanstack/react-query';

import { getLiveTelemetry } from '../contracts/live-telemetry.contract';

export function useLiveTelemetryQuery(pin: string) {
  return useQuery({
    queryKey: ['monitoring', 'live', pin],
    queryFn: () => getLiveTelemetry(pin),
    enabled: pin.length > 0,
    refetchInterval: 1000,
    refetchIntervalInBackground: true,
    staleTime: 0,
    retry: false,
  });
}

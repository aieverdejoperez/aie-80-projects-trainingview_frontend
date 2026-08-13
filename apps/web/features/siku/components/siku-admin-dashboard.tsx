'use client';

import { Card, Heading, Spinner, Text } from '@/shared/ui';
import { useState } from 'react';
import { useSikuAdminOverviewQuery, useSikuAdminTurnsQuery } from '../api/queries/use-siku-admin';

export function SikuAdminDashboard() {
  const { data: overview, isLoading: isOverviewLoading } = useSikuAdminOverviewQuery();
  const [days] = useState(7);
  const { data: turnsData, isLoading: isTurnsLoading } = useSikuAdminTurnsQuery({
    days,
    limit: 10,
    offset: 0,
  });

  if (isOverviewLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!overview) {
    return <Text tone="danger">Error cargando métricas</Text>;
  }

  const { today } = overview;

  return (
    <div className="flex flex-col gap-6 p-4">
      <Heading level={2} className="text-xl font-bold">
        Métricas (Hoy)
      </Heading>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card className="flex flex-col p-4 shadow-sm">
          <Text tone="faint" className="text-xs uppercase tracking-wider font-semibold">
            Turnos Resueltos
          </Text>
          <Text className="text-2xl font-black">{today.turns}</Text>
        </Card>

        <Card className="flex flex-col p-4 shadow-sm">
          <Text tone="faint" className="text-xs uppercase tracking-wider font-semibold">
            Usuarios Activos
          </Text>
          <Text className="text-2xl font-black">{today.active_users}</Text>
        </Card>

        <Card className="flex flex-col p-4 shadow-sm">
          <Text tone="faint" className="text-xs uppercase tracking-wider font-semibold">
            Tokens (Output)
          </Text>
          <Text className="text-2xl font-black">{today.output_tokens.toLocaleString()}</Text>
        </Card>

        <Card className="flex flex-col p-4 shadow-sm">
          <Text tone="faint" className="text-xs uppercase tracking-wider font-semibold">
            Aciertos Caché
          </Text>
          <Text className="text-2xl font-black">{today.cache_hits}</Text>
        </Card>
      </div>

      <Heading level={3} className="mt-4 text-lg font-bold">
        Últimas Conversaciones
      </Heading>

      <Card className="overflow-hidden">
        {isTurnsLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Spinner />
          </div>
        ) : turnsData?.items && turnsData.items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]">
                <tr>
                  <th className="p-3 font-semibold">Hora</th>
                  <th className="p-3 font-semibold">Superficie</th>
                  <th className="p-3 font-semibold">Intención</th>
                  <th className="p-3 font-semibold">Modelo</th>
                  <th className="p-3 font-semibold">Tokens</th>
                  <th className="p-3 font-semibold">Latencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--color-border-soft)]">
                {turnsData.items.map((turn) => (
                  <tr key={turn.id} className="hover:bg-[color:var(--color-surface-hover)]">
                    <td className="p-3 text-[color:var(--color-text-muted)]">
                      {turn.created_at ? new Date(turn.created_at).toLocaleTimeString() : '-'}
                    </td>
                    <td className="p-3">{turn.surface}</td>
                    <td className="p-3">
                      <span className="inline-flex rounded-md bg-[color:var(--color-surface-muted)] px-2 py-1 text-xs">
                        {turn.request_kind}
                      </span>
                    </td>
                    <td className="p-3">{turn.model || 'Caché'}</td>
                    <td className="p-3 text-[color:var(--color-text-muted)]">
                      {turn.output_tokens > 0 ? turn.output_tokens : '-'}
                    </td>
                    <td className="p-3 text-[color:var(--color-text-muted)]">
                      {turn.latency_ms > 0 ? `${turn.latency_ms}ms` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 text-center">
            <Text tone="muted">No hay conversaciones recientes.</Text>
          </div>
        )}
      </Card>
    </div>
  );
}

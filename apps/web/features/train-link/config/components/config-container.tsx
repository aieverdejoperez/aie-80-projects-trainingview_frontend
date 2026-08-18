'use client';

// config-container.tsx — wiring de train-link/config. Cablea useTrainLinkConfigQuery
// + mutation actualizar. Renderiza <ConfigView/>.
//
// Mantiene el form local sembrado desde la query (al llegar los datos). Convierte
// euros↔céntimos (dinero en *Cents en el contrato) y el string de deportes↔array al
// guardar. Invalida la query al completar el PATCH.

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTrainLinkConfigQuery, useUpdateTrainLinkConfigMutation } from '../api/queries';
import { ConfigView } from './config-view';

export function ConfigContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useTrainLinkConfigQuery();

  const [acceptingClients, setAcceptingClients] = useState(false);
  const [hourlyRate, setHourlyRate] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [sports, setSports] = useState('');
  const [autoAcceptProposals, setAutoAcceptProposals] = useState(false);

  // Siembra el form cuando llega la config del servidor.
  useEffect(() => {
    if (!data) return;
    setAcceptingClients(data.acceptingClients);
    setHourlyRate((data.hourlyRateCents / 100).toString());
    setCurrency(data.currency);
    setSports(data.sports.join(', '));
    setAutoAcceptProposals(data.autoAcceptProposals);
  }, [data]);

  const update = useUpdateTrainLinkConfigMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['train-link', 'config'] }),
  });

  const handleSave = () => {
    const parsedRate = Number.parseFloat(hourlyRate);
    const hourlyRateCents = Number.isFinite(parsedRate) ? Math.round(parsedRate * 100) : 0;
    const sportsList = sports
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    update.mutate({
      acceptingClients,
      hourlyRateCents,
      currency,
      sports: sportsList,
      autoAcceptProposals,
    });
  };

  return (
    <ConfigView
      acceptingClients={acceptingClients}
      hourlyRate={hourlyRate}
      currency={currency}
      sports={sports}
      autoAcceptProposals={autoAcceptProposals}
      loading={isPending}
      error={isError}
      saving={update.isPending}
      onAcceptingClientsChange={setAcceptingClients}
      onHourlyRateChange={setHourlyRate}
      onSportsChange={setSports}
      onAutoAcceptProposalsChange={setAutoAcceptProposals}
      onSave={handleSave}
    />
  );
}

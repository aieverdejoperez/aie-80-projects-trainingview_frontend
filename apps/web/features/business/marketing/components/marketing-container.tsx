'use client';

// marketing-container.tsx — wiring de business/marketing. Cablea useBusinessMarketingQuery
// (solo lectura) y renderiza <MarketingView/>. "Nueva campaña" emite su analítica vía el
// <Button> del view; el formulario completo llega con el mockup.

import { useBusinessMarketingQuery } from '../api/queries';
import { MarketingView } from './marketing-view';

export function MarketingContainer() {
  const { data, isPending, isError } = useBusinessMarketingQuery();

  const handleCreateCampaign = () => {
    // Alta de campaña: el formulario completo llega con el mockup. La analítica
    // (business.marketing.campaign.create) ya la emite el <Button> del view.
  };

  return (
    <MarketingView
      campaigns={data?.campaigns ?? []}
      referralCode={data?.referralCode ?? null}
      loading={isPending}
      error={isError}
      onCreateCampaign={handleCreateCampaign}
    />
  );
}

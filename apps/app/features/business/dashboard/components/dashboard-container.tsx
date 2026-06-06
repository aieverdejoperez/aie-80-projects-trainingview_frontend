'use client';

// dashboard-container.tsx — wiring de business/dashboard. Cablea
// useBusinessDashboardQuery (solo lectura) y renderiza <DashboardView/>.

import { useBusinessDashboardQuery } from '../api/queries';
import { DashboardView } from './dashboard-view';

export function DashboardContainer() {
  const { data, isPending, isError } = useBusinessDashboardQuery();

  return <DashboardView data={data ?? null} loading={isPending} error={isError} />;
}

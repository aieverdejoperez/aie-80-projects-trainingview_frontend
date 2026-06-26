'use client';

// home-container.tsx — wiring del dashboard de inicio. Cablea el contrato
// GET home/dashboard (vía useHomeDashboardQuery) y renderiza <HomeView/>.
// Autocontenido: el saludo viene de dashboard.userName (no importa account → B1 limpio).

import { useHomeDashboardQuery } from '../api/queries';
import { HomeView } from './home-view';

export function HomeContainer() {
  const { data: dashboard, isPending } = useHomeDashboardQuery();
  return <HomeView dashboard={dashboard} loading={isPending} />;
}

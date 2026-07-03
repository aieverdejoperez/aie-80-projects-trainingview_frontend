'use client';

// home-container.tsx — wiring del dashboard de inicio. Cablea el contrato
// GET home/dashboard (vía useHomeDashboardQuery) y renderiza <HomeView/>.
// Autocontenido: el saludo viene de dashboard.userName (no importa account → B1 limpio).
//
// [S2, SIKU_SPEC.md §4.2/§9.3] El banner SIKU se cablea a la fuente REAL
// (GET /api/siku/daily del siku-service, vía useSikuDailyQuery): cuando la query
// resuelve, su recomendación SOBREESCRIBE el campo `siku` del dashboard (que queda
// como passthrough/fallback). Si el servicio no responde (beta sin ANTHROPIC_API_KEY
// → 503), el widget sigue mostrando el `siku` del dashboard — cero fallo visible.
// El view no cambia: recibe el mismo shape HomeSiku de siempre.

import { useMemo } from 'react';
import { useHomeDashboardQuery, useSikuDailyQuery } from '../api/queries';
import { HomeView } from './home-view';

export function HomeContainer() {
  const { data: dashboard, isPending } = useHomeDashboardQuery();
  const { data: daily } = useSikuDailyQuery();

  const dashboardWithDaily = useMemo(() => {
    if (!dashboard || !daily) return dashboard;
    return {
      ...dashboard,
      siku: {
        message: daily.message,
        basis: daily.basis,
        ctaApply: daily.ctaApply,
        ctaWhy: daily.ctaWhy,
      },
    };
  }, [dashboard, daily]);

  return <HomeView dashboard={dashboardWithDaily} loading={isPending} />;
}

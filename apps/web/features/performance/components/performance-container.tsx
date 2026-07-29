'use client';

// performance-container.tsx — wiring estable de la pantalla performance (R016).
//
// Concentra TODA la lógica de UI: estado de pestaña activa, deporte, ventana temporal
// (período) y toggle de comparación. Cablea el contrato GET performance/summary vía
// usePerformanceQuery (capa API-ready) y renderiza <PerformanceView/> (visual puro).
//
// Nota de migración (HONESTIDAD): el render rico (KPIs, charts SVG, zonas, objetivos,
// logros) sigue alimentándose de los mocks LOCALES `lib/data/performance-mocks` desde
// dentro del view y sus sub-componentes. El contrato performance EXISTE y su shape
// deriva de esos mismos mocks, pero el swap store/mock-local → contrato no es 1:1:
// el contrato entrega un único `PerformanceSummaryResponse` agregado por (deporte,
// período), mientras que la UI consume helpers locales con más granularidad
// (buildWeeklySeries/buildPMC/buildEvolutionSeries por selección interactiva, matrices
// de zonas editables, catálogos de logros cross-sport). Conectar el contrato a la UI
// real requiere o bien enriquecer el contrato (series por selección) o refactor de los
// sub-componentes para recibir los datos por props. Hasta entonces, el hook se cablea
// aquí y verifica contra MSW (expone apiSync + nº de KPIs); NO se falsea un swap lossy.

import { useState } from 'react';

// SIKU S4 (Monitoring Reader) vive en components/ (capa de composición) para cablear
// features/siku sin cruzar el límite B1 features↔features (igual que S3 en components/seasons/).
import { SikuMonitoringChat } from '@/components/monitoring/siku-monitoring-chat';
import type { PerformancePeriodId, SportCode } from '@/lib/data/performance-mocks';

import { usePerformanceQuery } from '../api/queries';
import { PerformanceView } from './performance-view';
import type { PerformanceApiSync, PerformanceTabId } from './performance-view-props';

export function PerformanceContainer() {
  const [tab, setTab] = useState<PerformanceTabId>('performance');
  const [sport, setSport] = useState<SportCode>('running');
  const [period, setPeriod] = useState<PerformancePeriodId>('28d');
  const [compare, setCompare] = useState(false);

  // Contrato GET performance/summary (MSW en dev, backend real con NEXT_PUBLIC_MOCK_API=false).
  // Los params siguen el estado de UI (deporte + período) para que la sincronización sea
  // coherente cuando se conecte la respuesta real a la vista.
  const performanceApi = usePerformanceQuery({ sport, period });
  const apiSync: PerformanceApiSync = performanceApi.isPending
    ? 'loading'
    : performanceApi.isError
      ? 'error'
      : 'ready';
  const apiKpiCount = performanceApi.data?.kpis.length ?? 0;

  return (
    <>
      <PerformanceView
        tab={tab}
        sport={sport}
        period={period}
        compare={compare}
        apiSync={apiSync}
        apiKpiCount={apiKpiCount}
        onTabChange={setTab}
        onSportChange={setSport}
        onPeriodChange={setPeriod}
        onCompareChange={setCompare}
      />
      {/* SIKU S4 — chat flotante de Q&A sobre forma/carga del atleta. */}
      <SikuMonitoringChat />
    </>
  );
}

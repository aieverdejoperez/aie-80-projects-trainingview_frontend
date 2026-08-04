'use client';

import { SportsCatalogFormModal } from '@/components/admin/sports-catalog-form-modal';
import { SportsCatalogIntensityMetricsModal } from '@/components/admin/sports-catalog-intensity-metrics-modal';
import { SportsCatalogIntensityZonesModal } from '@/components/admin/sports-catalog-intensity-zones-modal';
import { SportsCatalogTranslationsModal } from '@/components/admin/sports-catalog-translations-modal';
import type { ReactNode } from 'react';
import { CatalogProvider } from './_components/catalog-context';
import { CatalogTabs } from './_components/catalog-tabs';

// Layout (chrome) del Catálogo de deportes. Carga las 4 listas + categorías UNA vez
// vía CatalogProvider y las expone (con lookups id→nombre + estado/acciones del
// modal create/edit) a las 4 sub-rutas reales (sports/disciplines/exercises/factors).
// Renderiza la nav de tabs como <Link> (activo por URL) + {children} + el modal
// controlado por el context. Las sub-páginas consumen el context y renderizan SOLO
// su tabla. El `<page.tsx>` de este segmento solo redirige a `.sports`.
export default function SportsCatalogLayout({ children }: { children: ReactNode }) {
  return (
    <CatalogProvider
      renderModal={(modal) => (
        <>
          {modal.entity && (
            <SportsCatalogFormModal
              entity={modal.entity}
              open={modal.open}
              onOpenChange={(o) => {
                if (!o) modal.close();
              }}
              editing={modal.editing}
              initialData={modal.initialData}
              actionContext={modal.actionContext}
              onSaved={modal.onSaved}
              sports={modal.sports}
              exercises={modal.exercises}
              metrics={modal.metrics}
              factors={modal.factors}
              categories={modal.categories}
              disciplines={modal.disciplines}
              exerciseDefinitions={modal.exerciseDefinitions}
            />
          )}
          {modal.translationEntity && modal.translationRow && (
            <SportsCatalogTranslationsModal
              entity={modal.translationEntity}
              row={modal.translationRow}
              open={modal.translationOpen}
              onOpenChange={(o) => {
                if (!o) modal.closeTranslation();
              }}
              onSaved={modal.onTranslationSaved}
            />
          )}
          {modal.intensityMetricsDiscipline && (
            <SportsCatalogIntensityMetricsModal
              discipline={modal.intensityMetricsDiscipline}
              open={modal.intensityMetricsOpen}
              onOpenChange={(o) => {
                if (!o) modal.closeIntensityMetrics();
              }}
              onSaved={modal.onIntensityMetricsSaved}
            />
          )}
          {modal.intensityZonesDiscipline && (
            <SportsCatalogIntensityZonesModal
              discipline={modal.intensityZonesDiscipline}
              open={modal.intensityZonesOpen}
              onOpenChange={(o) => {
                if (!o) modal.closeIntensityZones();
              }}
            />
          )}
        </>
      )}
    >
      <div className="flex flex-col gap-4">
        <CatalogTabs />
        {children}
      </div>
    </CatalogProvider>
  );
}

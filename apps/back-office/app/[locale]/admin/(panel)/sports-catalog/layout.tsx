"use client";

import { SportsCatalogFormModal } from "@/components/admin/sports-catalog-form-modal";
import { SportsCatalogIntensityMetricsModal } from "@/components/admin/sports-catalog-intensity-metrics-modal";
import { SportsCatalogIntensityZonesModal } from "@/components/admin/sports-catalog-intensity-zones-modal";
import { SportsCatalogTranslationsModal } from "@/components/admin/sports-catalog-translations-modal";
import type { ReactNode } from "react";
import { CatalogProvider } from "./_components/catalog-context";
import { CatalogTabs } from "./_components/catalog-tabs";
import { SportsCatalogModals } from "./_components/sports-catalog-modals";

// Layout (chrome) del Catálogo de deportes. Carga las 4 listas + categorías UNA vez
// vía CatalogProvider y las expone (con lookups id→nombre + estado/acciones del
// modal create/edit) a las 4 sub-rutas reales (sports/disciplines/exercises/factors).
// Renderiza la nav de tabs como <Link> (activo por URL) + {children} + el modal
// controlado por el context. Las sub-páginas consumen el context y renderizan SOLO
// su tabla. El `<page.tsx>` de este segmento solo redirige a `.sports`.
export default function SportsCatalogLayout({
	children,
}: { children: ReactNode }) {
	return (
		<CatalogProvider>
			<div className="flex flex-col gap-4">
				<CatalogTabs />
				{children}
			</div>
			<SportsCatalogModals />
		</CatalogProvider>
	);
}

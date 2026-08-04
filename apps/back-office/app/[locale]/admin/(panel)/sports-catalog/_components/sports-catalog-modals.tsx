"use client";

import { SportsCatalogFormModal } from "@/components/admin/sports-catalog-form-modal";
import { SportsCatalogIntensityMetricsModal } from "@/components/admin/sports-catalog-intensity-metrics-modal";
import { SportsCatalogIntensityZonesModal } from "@/components/admin/sports-catalog-intensity-zones-modal";
import { SportsCatalogTranslationsModal } from "@/components/admin/sports-catalog-translations-modal";
import { useCatalog } from "./catalog-context";

export function SportsCatalogModals() {
	const catalog = useCatalog();

	return (
		<>
			{catalog.modalState.entity && (
				<SportsCatalogFormModal
					entity={catalog.modalState.entity}
					open={catalog.modalState.entity !== null}
					onOpenChange={(o) => {
						if (!o) catalog.closeModal();
					}}
					editing={catalog.modalState.editing}
					initialData={catalog.modalState.initialData}
					actionContext={catalog.modalState.actionContext}
					onSaved={catalog.handleSaved}
					sports={catalog.sports.rows}
					exercises={catalog.exercises.rows}
					metrics={catalog.metrics.rows}
					factors={catalog.factors.rows}
					categories={catalog.categories.rows}
					disciplines={catalog.disciplines.rows}
					exerciseDefinitions={catalog.exerciseDefinitions.rows}
				/>
			)}
			{catalog.translationModalState.entity &&
				catalog.translationModalState.row && (
					<SportsCatalogTranslationsModal
						entity={catalog.translationModalState.entity}
						row={catalog.translationModalState.row}
						open={catalog.translationModalState.entity !== null}
						onOpenChange={(o) => {
							if (!o) catalog.closeTranslationModal();
						}}
						onSaved={catalog.handleSaved}
					/>
				)}
			{catalog.intensityMetricsModalState.discipline && (
				<SportsCatalogIntensityMetricsModal
					discipline={catalog.intensityMetricsModalState.discipline}
					open={catalog.intensityMetricsModalState.discipline !== null}
					onOpenChange={(o) => {
						if (!o) catalog.closeIntensityMetricsModal();
					}}
					onSaved={catalog.handleSaved}
				/>
			)}
			{catalog.intensityZonesModalState.discipline && (
				<SportsCatalogIntensityZonesModal
					discipline={catalog.intensityZonesModalState.discipline}
					open={catalog.intensityZonesModalState.discipline !== null}
					onOpenChange={(o) => {
						if (!o) catalog.closeIntensityZonesModal();
					}}
				/>
			)}
		</>
	);
}

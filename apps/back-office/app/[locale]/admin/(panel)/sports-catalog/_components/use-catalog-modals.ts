import type { Discipline } from "@/features/admin/api/contracts/sports-catalog.contract";
import { useCallback, useState } from "react";
import type { CatalogEntity, CatalogRow } from "./catalog-context";

export interface CatalogModalState {
	entity: CatalogEntity | null;
	editing: CatalogRow | null;
	initialData?: Partial<CatalogRow> | null;
	actionContext?: string;
}

export interface CatalogTranslationModalState {
	entity: CatalogEntity | null;
	row: CatalogRow | null;
}

export interface CatalogIntensityMetricsModalState {
	discipline: Discipline | null;
}

export interface CatalogIntensityZonesModalState {
	discipline: Discipline | null;
}

export function useCatalogModals() {
	const [modal, setModal] = useState<CatalogModalState>({
		entity: null,
		editing: null,
	});
	const [translationModal, setTranslationModal] =
		useState<CatalogTranslationModalState>({
			entity: null,
			row: null,
		});
	const [intensityMetricsModal, setIntensityMetricsModal] =
		useState<CatalogIntensityMetricsModalState>({
			discipline: null,
		});
	const [intensityZonesModal, setIntensityZonesModal] =
		useState<CatalogIntensityZonesModalState>({
			discipline: null,
		});

	const openCreate = useCallback(
		(entity: CatalogEntity, initialData?: Partial<CatalogRow>) => {
			setTranslationModal({ entity: null, row: null });
			setModal({ entity, editing: null, initialData });
		},
		[],
	);

	const openEdit = useCallback(
		(entity: CatalogEntity, row: CatalogRow, actionContext?: string) => {
			setTranslationModal({ entity: null, row: null });
			setModal({ entity, editing: row, actionContext });
		},
		[],
	);

	const openTranslations = useCallback(
		(entity: CatalogEntity, row: CatalogRow) => {
			setModal({ entity: null, editing: null });
			setTranslationModal({ entity, row });
		},
		[],
	);

	const openIntensityMetrics = useCallback((discipline: Discipline) => {
		setModal({ entity: null, editing: null });
		setTranslationModal({ entity: null, row: null });
		setIntensityZonesModal({ discipline: null });
		setIntensityMetricsModal({ discipline });
	}, []);

	const openIntensityZones = useCallback((discipline: Discipline) => {
		setModal({ entity: null, editing: null });
		setTranslationModal({ entity: null, row: null });
		setIntensityMetricsModal({ discipline: null });
		setIntensityZonesModal({ discipline });
	}, []);

	const close = useCallback(() => {
		setModal((prev) => ({ entity: null, editing: prev.editing }));
	}, []);

	const closeTranslation = useCallback(() => {
		setTranslationModal({ entity: null, row: null });
	}, []);

	const closeIntensityMetrics = useCallback(() => {
		setIntensityMetricsModal({ discipline: null });
	}, []);

	const closeIntensityZones = useCallback(() => {
		setIntensityZonesModal({ discipline: null });
	}, []);

	return {
		modal,
		translationModal,
		intensityMetricsModal,
		intensityZonesModal,
		openCreate,
		openEdit,
		openTranslations,
		openIntensityMetrics,
		openIntensityZones,
		close,
		closeTranslation,
		closeIntensityMetrics,
		closeIntensityZones,
	};
}

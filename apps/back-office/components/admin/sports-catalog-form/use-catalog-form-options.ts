import { useMemo } from "react";
import type {
	Entity,
	Exercise,
	Factor,
	Metric,
	MetricUnitDefinition,
	Sport,
} from "../../api/contracts/sports-catalog";
import type { Option } from "./fields";

export function useCatalogFormOptions({
	entity,
	sportId,
	exerciseId,
	exercises,
	factors,
	sports,
	metrics,
	metricUnitDefinitions,
	metricUnitDisplayByCode,
}: {
	entity: Entity;
	sportId: string;
	exerciseId: string;
	exercises: Exercise[];
	factors: Factor[];
	sports: Sport[];
	metrics: Metric[];
	metricUnitDefinitions: { rows: MetricUnitDefinition[] };
	metricUnitDisplayByCode: Map<string, string>;
}) {
	const multiOptions: Option[] = useMemo(() => {
		if (entity === "discipline")
			return exercises
				.filter((e) => !sportId || e.sportId === sportId)
				.map((e) => ({ value: e.id, label: e.name }));
		if (entity === "exercise")
			return factors.map((f) => ({ value: f.id, label: f.name }));
		if (entity === "factor")
			return sports.map((s) => ({ value: s.id, label: s.name }));
		if (entity === "exerciseVariant") {
			const exercise = exercises.find((e) => e.id === exerciseId);
			const eSportId = exercise?.sportId;
			return factors
				.filter(
					(f) =>
						!eSportId ||
						f.appliesToAllSports ||
						f.applicableSportIds.includes(eSportId),
				)
				.map((f) => ({ value: f.id, label: f.name }));
		}
		return [];
	}, [entity, exercises, factors, sports, sportId, exerciseId]);

	const disciplineMetricOptions: Option[] = useMemo(() => {
		if (entity !== "discipline") return [];
		return metrics.map((metric) => ({
			value: metric.id,
			label: `${metric.name} · ${metricUnitDisplayByCode.get(metric.measure) ?? metric.measure}`,
		}));
	}, [entity, metricUnitDisplayByCode, metrics]);

	const metricUnitOptions: Option[] = useMemo(
		() =>
			metricUnitDefinitions.rows.map((unit) => ({
				value: unit.unitCode,
				label: `${unit.displayUnit}`,
			})),
		[metricUnitDefinitions.rows],
	);

	return {
		multiOptions,
		disciplineMetricOptions,
		metricUnitOptions,
	};
}

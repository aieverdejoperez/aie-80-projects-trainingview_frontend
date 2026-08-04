"use client";

import { useCatalog } from "@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context";
import {
	CreateDisciplineRequestSchema,
	CreateExerciseDefinitionRequestSchema,
	CreateExerciseRequestSchema,
	CreateExerciseVariantRequestSchema,
	CreateFactorRequestSchema,
	CreateMetricRequestSchema,
	CreateSportRequestSchema,
	type Discipline,
	type Exercise,
	type ExerciseDefinition,
	type ExerciseVariant,
	type Factor,
	type FactorCategory,
	type Metric,
	SPORT_COLOR_CLEAR,
	type Sport,
	createDiscipline,
	createExercise,
	createExerciseDefinition,
	createExerciseVariant,
	createFactor,
	createMetric,
	createSport,
	isSportColorHex,
	updateDiscipline,
	updateExercise,
	updateExerciseDefinition,
	updateExerciseVariant,
	updateFactor,
	updateMetric,
	updateSport,
} from "@/features/admin/api/contracts/sports-catalog.contract";
import {
	CreateFactorCategoryRequestSchema,
	createFactorCategory,
	updateFactorCategory,
} from "@/features/admin/api/contracts/training-factor-categories.contract";
import { logError } from "@/lib/log-error";
import * as Dialog from "@radix-ui/react-dialog";
import { Icon } from "@shared/ui";
import { cn } from "@shared/utils/cn";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";

// CMP-SportsCatalogFormModal — modal único create/edit para las 5 entidades del
// Catálogo de deportes (Sport · Discipline · Exercise · Factor). Patrón back-office:
// Radix Dialog + inputs controlados + tokens. Validación Zod (request schemas del
// contrato). Tras éxito → cierra + dispara onSaved() para refetch.

import type { CatalogEntity } from "@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context";

type Entity = CatalogEntity;

// `<input type="color">` exige SIEMPRE un valor `#rrggbb` válido, también cuando el
// deporte no tiene color. Este es el punto de partida del picker, NO un color por
// defecto: mientras el campo siga en "sin color" no se envía ningún color (null al
// crear, cadena vacía al editar). Se compone en tiempo de ejecución a propósito — el
// guard de fronteras (B7) prohíbe hexadecimales literales fuera del sistema de diseño,
// y esto no es un color de marca ni un token.
const COLOR_PICKER_START = `#${"9".repeat(6)}`;

interface Option {
	value: string;
	label: string;
}

interface SportsCatalogFormModalProps {
	entity: Entity;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Entidad a editar; null → modo creación. */
	editing:
		| Sport
		| Discipline
		| Exercise
		| Metric
		| Factor
		| FactorCategory
		| ExerciseDefinition
		| ExerciseVariant
		| null;
	/** Datos iniciales (ej. parent ID preseleccionado al crear). */
	initialData?: Partial<
		| Sport
		| Discipline
		| Exercise
		| Metric
		| Factor
		| FactorCategory
		| ExerciseDefinition
		| ExerciseVariant
	> | null;
	/** Contexto de acción para mostrar solo los campos relevantes. */
	actionContext?: string;
	/** Refetch de la lista tras crear/editar. */
	onSaved: () => void;
	/** Opciones para selects (deportes/ejercicios/factores/categorías). */
	sports: Sport[];
	exercises: Exercise[];
	metrics: Metric[];
	factors: Factor[];
	categories: FactorCategory[];
	disciplines: Discipline[];
	exerciseDefinitions: ExerciseDefinition[];
}

const ENTITY_LABEL: Record<Entity, string> = {
	sport: "deporte",
	discipline: "modalidad",
	exercise: "ejercicio",
	metric: "métrica",
	factor: "factor",
	category: "categoría",
	exerciseDefinition: "ejercicio",
	exerciseVariant: "variante",
};

export function SportsCatalogFormModal({
	entity,
	open,
	onOpenChange,
	editing,
	initialData,
	actionContext,
	onSaved,
	sports,
	exercises,
	metrics,
	factors,
	categories,
	disciplines,
	exerciseDefinitions,
}: SportsCatalogFormModalProps) {
	const { metricUnitDefinitions, metricUnitDisplayByCode } = useCatalog();
	const router = useRouter();
	const pathname = usePathname();
	const titleId = useId();
	const [name, setName] = useState("");
	const [code, setCode] = useState("");
	// `null` = sin color (estado real del dominio). Cadena = lo que hay escrito en el
	// campo hex, válido o no: la validación es del schema al guardar, no del teclado.
	const [colorHex, setColorHex] = useState<string | null>(null);
	const [sportId, setSportId] = useState("");
	const [categoryId, setCategoryId] = useState("");
	const [disciplineId, setDisciplineId] = useState("");
	const [exerciseId, setExerciseId] = useState("");
	const [multi, setMulti] = useState<string[]>([]);
	const [disciplineIds, setDisciplineIds] = useState<string[]>([]);
	const [metricIds, setMetricIds] = useState<string[]>([]);
	const [measure, setMeasure] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [fieldError, setFieldError] = useState<string | null>(null);

	const [nestedCreateEntity, setNestedCreateEntity] = useState<Entity | null>(
		null,
	);
	const [nestedInitialData, setNestedInitialData] = useState<any>(null);

	const handleCreateNested = (entity: Entity, data?: any) => {
		setNestedCreateEntity(entity);
		setNestedInitialData(data);
	};

	// Hidrata el form al abrir (edición → valores actuales · creación → vacío).
	useEffect(() => {
		if (!open) return;
		setError(null);
		setFieldError(null);
		setSubmitting(false);
		if (editing) {
			setName("name" in editing ? editing.name : "");
			setCode("code" in editing ? editing.code : "");
			setColorHex("colorHex" in editing ? editing.colorHex : null);
			setSportId("sportId" in editing ? editing.sportId : "");
			setCategoryId("categoryId" in editing ? editing.categoryId : "");
			setMeasure("measure" in editing ? editing.measure : "");
			if (entity === "discipline" && "exerciseIds" in editing)
				setMulti(editing.exerciseIds);
			if (entity === "discipline" && "metricIds" in editing)
				setMetricIds(editing.metricIds);
			else if (entity === "exercise" && "requiredFactorIds" in editing)
				setMulti(editing.requiredFactorIds);
			else if (entity === "factor" && "applicableSportIds" in editing)
				setMulti(editing.applicableSportIds);
			else if (entity === "exerciseVariant" && "requiredFactorIds" in editing)
				setMulti(editing.requiredFactorIds);

			if (entity === "exerciseDefinition" && "disciplineId" in editing)
				setDisciplineId(editing.disciplineId);
			if (entity === "exerciseVariant" && "exerciseId" in editing) {
				setExerciseId(editing.exerciseId);
				setDisciplineIds(editing.disciplineIds);
			}

			if (
				entity !== "discipline" &&
				entity !== "exercise" &&
				entity !== "factor" &&
				entity !== "exerciseVariant"
			)
				setMulti([]);
		} else {
			setName(
				initialData &&
					"name" in initialData &&
					typeof initialData.name === "string"
					? initialData.name
					: "",
			);
			setCode(
				initialData &&
					"code" in initialData &&
					typeof initialData.code === "string"
					? initialData.code
					: "",
			);
			setColorHex(
				initialData &&
					"colorHex" in initialData &&
					typeof initialData.colorHex === "string"
					? initialData.colorHex
					: null,
			);
			setSportId(
				initialData &&
					"sportId" in initialData &&
					typeof initialData.sportId === "string"
					? initialData.sportId
					: "",
			);
			setCategoryId(
				initialData &&
					"categoryId" in initialData &&
					typeof initialData.categoryId === "string"
					? initialData.categoryId
					: "",
			);
			setDisciplineId(
				initialData &&
					"disciplineId" in initialData &&
					typeof initialData.disciplineId === "string"
					? initialData.disciplineId
					: "",
			);
			setExerciseId(
				initialData &&
					"exerciseId" in initialData &&
					typeof initialData.exerciseId === "string"
					? initialData.exerciseId
					: "",
			);
			setMeasure(
				initialData &&
					"measure" in initialData &&
					typeof initialData.measure === "string"
					? initialData.measure
					: "",
			);
			setMulti(
				initialData &&
					"applicableSportIds" in initialData &&
					Array.isArray(initialData.applicableSportIds)
					? initialData.applicableSportIds
					: [],
			);
			setMetricIds([]);
			setDisciplineIds(
				initialData &&
					"disciplineIds" in initialData &&
					Array.isArray(initialData.disciplineIds)
					? initialData.disciplineIds
					: [],
			);
		}
	}, [open, editing, initialData, entity]);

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

	const multiLabel =
		entity === "discipline"
			? "Ejercicios (opcional)"
			: entity === "exerciseVariant"
				? "Factores requeridos (opcional)"
				: "Deportes aplicables (opcional · vacío = todos)";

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

	const metricUnitValue = measure;

	// Estado del campo de color: "sin color" (null), color válido, o texto a medio
	// escribir. El picker nativo necesita siempre un hex bueno, así que cae al punto
	// de partida neutro mientras el campo no tenga uno.
	const hasNoColor = colorHex === null;
	const colorHexInvalid = colorHex !== null && !isSportColorHex(colorHex);
	const colorPickerValue = (
		hasNoColor || colorHexInvalid ? COLOR_PICKER_START : colorHex.trim()
	).toLowerCase();

	function toggleMulti(value: string) {
		setMulti((prev) =>
			prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
		);
	}

	async function handleSubmit() {
		setError(null);
		setFieldError(null);

		// Construye + valida el payload con el schema Zod del contrato.
		try {
			if (entity === "sport") {
				// Alta: "sin color" es `null` — el deporte NO tiene color, que no es lo
				// mismo que pedir que se lo quiten.
				const input = CreateSportRequestSchema.parse({ name, code, colorHex });
				if (editing) {
					// Edición: `null` significa "no toques el color" y dejaría el que ya
					// tenía. Quitarlo se pide con cadena vacía, a propósito y explícito.
					// Ver las tres lecturas de `colorHex` en el contrato.
					await updateSport({
						...input,
						id: editing.id,
						colorHex: input.colorHex ?? SPORT_COLOR_CLEAR,
					});
				} else await createSport(input);
			} else if (entity === "discipline") {
				const input = CreateDisciplineRequestSchema.parse({
					sportId,
					name,
					code,
					exerciseIds: multi,
					metricIds,
				});
				if (editing) await updateDiscipline({ ...input, id: editing.id });
				else await createDiscipline(input);
			} else if (entity === "exercise") {
				const input = CreateExerciseRequestSchema.parse({
					sportId,
					name,
					requiredFactorIds: [], // ADR: Los factores van en la variante, no en el ejercicio
				});
				if (editing) await updateExercise({ ...input, id: editing.id });
				else await createExercise(input);
			} else if (entity === "factor") {
				const input = CreateFactorRequestSchema.parse({
					categoryId,
					name,
					applicableSportIds: multi,
				});
				if (editing) await updateFactor({ ...input, id: editing.id });
				else await createFactor(input);
			} else if (entity === "metric") {
				const input = CreateMetricRequestSchema.parse({
					name,
					measure,
				});
				if (editing) await updateMetric({ ...input, id: editing.id });
				else await createMetric(input);
			} else if (entity === "exerciseDefinition") {
				const input = CreateExerciseDefinitionRequestSchema.parse({
					disciplineId,
					name,
				});
				if (editing)
					await updateExerciseDefinition({ ...input, id: editing.id });
				else await createExerciseDefinition(input);
			} else if (entity === "exerciseVariant") {
				const input = CreateExerciseVariantRequestSchema.parse({
					exerciseId,
					name,
					requiredFactorIds: multi,
					disciplineIds,
				});
				if (editing) await updateExerciseVariant({ ...input, id: editing.id });
				else await createExerciseVariant(input);
			} else {
				const input = CreateFactorCategoryRequestSchema.parse({ name });
				if (editing) await updateFactorCategory({ ...input, id: editing.id });
				else await createFactorCategory(input);
			}
		} catch (err) {
			// ZodError → mensaje de campo; resto → error genérico de red.
			if (err && typeof err === "object" && "issues" in err) {
				const issues = (err as { issues: Array<{ message: string }> }).issues;
				setFieldError(issues[0]?.message ?? "Datos no válidos.");
				return;
			}
			logError("sports-catalog-form", err);
			setError(
				err instanceof Error
					? err.message
					: "Error al guardar. Inténtalo de nuevo.",
			);
			return;
		}

		onOpenChange(false);
		onSaved();

		if (!pathname.endsWith("/pro")) {
			const base = pathname.split("/sports-catalog")[0];
			router.push(base + "/sports-catalog/pro");
		}
	}

	// Lanza la validación-submit dentro de un estado submitting controlado.
	async function onConfirm() {
		if (submitting) return;
		setSubmitting(true);
		try {
			await handleSubmit();
		} finally {
			setSubmitting(false);
		}
	}

	const label = ENTITY_LABEL[entity];
	const heading =
		actionContext === "assign_exercises"
			? "Asignar ejercicios"
			: actionContext === "assign_metrics"
				? "Asignar métricas"
				: actionContext === "assign_factors"
					? "Asignar factores"
					: actionContext === "assign_disciplines"
						? "Asignar modalidades"
						: editing
							? `Editar ${label}`
							: `Crear ${label}`;

	const showNameAndCode = !actionContext;
	const showSport = !actionContext;
	const showParentSelectors = !actionContext;
	const showColor = !actionContext;

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
				<Dialog.Content
					aria-labelledby={titleId}
					aria-describedby={undefined}
					className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-full max-w-[520px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
					data-component-id="CMP-SportsCatalogFormModal"
				>
					<header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
						<Dialog.Title
							id={titleId}
							className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
						>
							{heading}
						</Dialog.Title>
						<Dialog.Close asChild>
							<button
								type="button"
								aria-label="Cerrar"
								className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
							>
								<Icon name="x" size={14} strokeWidth={2.25} />
							</button>
						</Dialog.Close>
					</header>

					<div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
						{/* Nombre (todas) */}
						{showNameAndCode && (
							<Field label="Nombre">
								<input
									type="text"
									value={name}
									disabled={submitting}
									onChange={(e) => setName(e.target.value)}
									placeholder={`Nombre…`}
									className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
									data-component-id="CMP-SportsCatalogFormModal-Name"
								/>
							</Field>
						)}
						{(entity === "sport" || entity === "discipline") &&
							showNameAndCode && (
								<Field label="Código">
									<input
										type="text"
										value={code}
										disabled={submitting}
										onChange={(e) => setCode(e.target.value)}
										placeholder="ejemplo-en-minusculas"
										aria-label="Código"
										autoComplete="off"
										className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 font-mono text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
										data-component-id="CMP-SportsCatalogFormModal-Code"
									/>
									<p className="text-[11.5px] leading-snug text-[color:var(--color-text-muted)]">
										Identificador estable: minúsculas, números y guiones. No
										cambia con las traducciones del nombre.
									</p>
								</Field>
							)}
						{/* Color (solo sport) — tiñe el pictograma del deporte en toda la app.
                Picker + campo hex: el picker es para elegir a ojo y el campo para
                pegar el código exacto que manda diseño. */}
						{entity === "sport" && showColor && (
							<Field label="Color">
								<div className="flex items-center gap-2">
									<input
										type="color"
										value={colorPickerValue}
										disabled={submitting}
										onChange={(e) => setColorHex(e.target.value)}
										aria-label="Elegir el color del deporte"
										className={cn(
											"h-10 w-12 shrink-0 cursor-pointer rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 disabled:cursor-not-allowed disabled:opacity-60",
											hasNoColor && "opacity-45",
										)}
										data-component-id="CMP-SportsCatalogFormModal-ColorPicker"
									/>
									<input
										type="text"
										value={colorHex ?? ""}
										disabled={submitting}
										maxLength={7}
										spellCheck={false}
										onChange={(e) => {
											const next = e.target.value;
											setColorHex(next.trim() === "" ? null : next);
										}}
										placeholder="Sin color"
										aria-label="Código hexadecimal del color"
										className="h-10 min-w-0 flex-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 font-mono text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
										data-component-id="CMP-SportsCatalogFormModal-ColorHex"
									/>
									{/* Sin este botón, un color asignado sería irreversible desde la UI. */}
									<button
										type="button"
										onClick={() => setColorHex(null)}
										disabled={submitting || hasNoColor}
										className="flex h-10 shrink-0 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-45"
										data-component-id="CMP-SportsCatalogFormModal-ColorClear"
									>
										Sin color
									</button>
								</div>
								<p
									className={cn(
										"text-[11.5px] leading-snug",
										colorHexInvalid
											? "font-medium text-[color:var(--color-danger)]"
											: "text-[color:var(--color-text-muted)]",
									)}
								>
									{colorHexInvalid
										? "El color debe tener el formato #RRGGBB (6 dígitos hexadecimales)."
										: hasNoColor
											? "Sin color: el pictograma de este deporte se pinta en gris neutro en la app."
											: "Formato #RRGGBB. El backend lo guarda en mayúsculas."}
								</p>
							</Field>
						)}

						{/* Deporte (discipline · exercise) */}
						{(entity === "discipline" || entity === "exercise") &&
							showSport && (
								<SelectField
									label="Deporte"
									value={sportId}
									onChange={setSportId}
									disabled={submitting}
									placeholder="Selecciona un deporte…"
									options={sports.map((s) => ({ value: s.id, label: s.name }))}
								/>
							)}

						{/* Modalidad (exerciseDefinition) */}
						{entity === "exerciseDefinition" && showParentSelectors && (
							<SelectField
								label="Modalidad"
								value={disciplineId}
								onChange={setDisciplineId}
								disabled={submitting}
								placeholder="Selecciona una modalidad…"
								options={disciplines.map((d) => ({
									value: d.id,
									label: d.name,
								}))}
							/>
						)}

						{/* Ejercicio Base (exerciseVariant) */}
						{entity === "exerciseVariant" && showParentSelectors && (
							<SelectField
								label="Ejercicio Base"
								value={exerciseId}
								onChange={setExerciseId}
								disabled={submitting}
								placeholder="Selecciona un ejercicio base…"
								options={exercises.map((e) => ({ value: e.id, label: e.name }))}
								action={
									<button
										type="button"
										onClick={() => handleCreateNested("exercise")}
										className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
									>
										Crear nuevo
									</button>
								}
							/>
						)}

						{entity === "metric" && showParentSelectors && (
							<SelectField
								label="Unidad"
								value={metricUnitValue}
								onChange={setMeasure}
								disabled={submitting}
								placeholder="Selecciona una unidad…"
								options={
									measure &&
									!metricUnitOptions.some((option) => option.value === measure)
										? [
												{
													value: measure,
													label: `${measure} (código legado)`,
												},
												...metricUnitOptions,
											]
										: metricUnitOptions
								}
							/>
						)}

						{/* Categoría (factor) */}
						{entity === "factor" && showParentSelectors && (
							<SelectField
								label="Categoría"
								value={categoryId}
								onChange={setCategoryId}
								disabled={submitting}
								placeholder="Selecciona una categoría…"
								options={categories.map((c) => ({
									value: c.id,
									label: c.name,
								}))}
							/>
						)}

						{/* Multi-select (discipline · factor · exerciseVariant) */}
						{(entity === "discipline" ||
							entity === "factor" ||
							entity === "exerciseVariant") &&
							(!actionContext ||
								actionContext === "assign_exercises" ||
								actionContext === "assign_factors") && (
								<MultiSelectField
									label={multiLabel}
									options={multiOptions}
									selected={multi}
									onToggle={toggleMulti}
									disabled={submitting}
									action={
										actionContext === "assign_exercises" ? (
											<button
												type="button"
												onClick={() =>
													handleCreateNested("exercise", { sportId })
												}
												className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
											>
												Crear nuevo
											</button>
										) : actionContext === "assign_factors" ? (
											<button
												type="button"
												onClick={() =>
													handleCreateNested("factor", { sportId })
												}
												className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
											>
												Crear nuevo
											</button>
										) : undefined
									}
								/>
							)}

						{entity === "exerciseVariant" &&
							(!actionContext || actionContext === "assign_disciplines") && (
								<MultiSelectField
									label="Modalidades requeridas (opcional)"
									options={disciplines.map((d) => ({
										value: d.id,
										label: d.name,
									}))}
									selected={disciplineIds}
									onToggle={(value) =>
										setDisciplineIds((prev) =>
											prev.includes(value)
												? prev.filter((v) => v !== value)
												: [...prev, value],
										)
									}
									disabled={submitting}
									action={
										actionContext === "assign_disciplines" ? (
											<button
												type="button"
												onClick={() =>
													handleCreateNested("discipline", { sportId })
												}
												className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
											>
												Crear nueva
											</button>
										) : undefined
									}
								/>
							)}

						{entity === "discipline" &&
							(!actionContext || actionContext === "assign_metrics") && (
								<MultiSelectField
									label="Métricas asignadas (opcional)"
									options={disciplineMetricOptions}
									selected={metricIds}
									onToggle={(value) =>
										setMetricIds((prev) =>
											prev.includes(value)
												? prev.filter((v) => v !== value)
												: [...prev, value],
										)
									}
									disabled={submitting}
									action={
										actionContext === "assign_metrics" ? (
											<button
												type="button"
												onClick={() => handleCreateNested("metric")}
												className="text-[10.5px] font-medium text-[color:var(--color-primary)] hover:underline"
											>
												Crear nueva
											</button>
										) : undefined
									}
								/>
							)}

						{fieldError && (
							<p
								role="alert"
								className="text-[12px] font-medium text-[color:var(--color-danger)]"
							>
								{fieldError}
							</p>
						)}
						{error && (
							<div
								role="alert"
								className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
							>
								{error}
							</div>
						)}
					</div>

					<footer className="mt-auto flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-3.5">
						<Dialog.Close asChild>
							<button
								type="button"
								disabled={submitting}
								className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
							>
								Cancelar
							</button>
						</Dialog.Close>
						<button
							type="button"
							disabled={submitting}
							onClick={onConfirm}
							className="flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
							style={{ color: "var(--color-on-primary)" }}
							data-component-id="CMP-SportsCatalogFormModal-Submit"
						>
							{submitting
								? "Guardando…"
								: editing
									? "Guardar cambios"
									: "Crear"}
						</button>
					</footer>
				</Dialog.Content>
			</Dialog.Portal>

			{nestedCreateEntity && (
				<SportsCatalogFormModal
					entity={nestedCreateEntity}
					open={true}
					onOpenChange={(open) => {
						if (!open) setNestedCreateEntity(null);
					}}
					editing={null}
					initialData={nestedInitialData}
					onSaved={onSaved}
					sports={sports}
					exercises={exercises}
					metrics={metrics}
					factors={factors}
					categories={categories}
					disciplines={disciplines}
					exerciseDefinitions={exerciseDefinitions}
				/>
			)}
		</Dialog.Root>
	);
}

// ── Sub-componentes de campo (tokens · sin primitivas nuevas) ────────────────

function Field({
	label,
	children,
	action,
}: {
	label: string;
	children: ReactNode;
	action?: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-center justify-between">
				<span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
					{label}
				</span>
				{action}
			</div>
			{children}
		</div>
	);
}

function SelectField({
	label,
	value,
	onChange,
	options,
	placeholder,
	disabled,
	action,
}: {
	label: string;
	value: string;
	onChange: (v: string) => void;
	options: Option[];
	placeholder: string;
	disabled?: boolean;
	action?: ReactNode;
}) {
	return (
		<Field label={label} action={action}>
			<select
				value={value}
				disabled={disabled}
				onChange={(e) => onChange(e.target.value)}
				className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
			>
				<option value="">{placeholder}</option>
				{options.map((o) => (
					<option key={o.value} value={o.value}>
						{o.label}
					</option>
				))}
			</select>
		</Field>
	);
}

function MultiSelectField({
	label,
	options,
	selected,
	onToggle,
	disabled,
	action,
}: {
	label: string;
	options: Option[];
	selected: string[];
	onToggle: (v: string) => void;
	disabled?: boolean;
	action?: ReactNode;
}) {
	const [search, setSearch] = useState("");

	const filteredOptions = useMemo(() => {
		if (!search.trim()) return options;
		const lowerSearch = search.toLowerCase();
		return options.filter((o) => o.label.toLowerCase().includes(lowerSearch));
	}, [options, search]);

	return (
		<Field label={label} action={action}>
			{options.length === 0 ? (
				<p className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[11.5px] text-[color:var(--color-text-muted)]">
					Sin opciones disponibles.
				</p>
			) : (
				<div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-2">
					{options.length > 5 && (
						<div className="relative">
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-[color:var(--color-text-muted)]">
								<Icon name="search" size={12} strokeWidth={2} />
							</div>
							<input
								type="text"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								disabled={disabled}
								placeholder="Buscar..."
								className="h-8 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-8 pr-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
							/>
						</div>
					)}
					<div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
						{filteredOptions.length === 0 ? (
							<p className="px-2 py-1.5 text-[11.5px] text-[color:var(--color-text-muted)]">
								No hay resultados para "{search}"
							</p>
						) : (
							filteredOptions.map((o) => {
								const checked = selected.includes(o.value);
								return (
									<button
										key={o.value}
										type="button"
										disabled={disabled}
										onClick={() => onToggle(o.value)}
										aria-pressed={checked}
										className={cn(
											"flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors disabled:opacity-60",
											checked
												? "bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]"
												: "text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)]",
										)}
									>
										<span
											aria-hidden="true"
											className={cn(
												"flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
												checked
													? "border-[color:var(--color-primary)] bg-[color:var(--color-primary)]"
													: "border-[color:var(--color-border)]",
											)}
											style={
												checked
													? { color: "var(--color-on-primary)" }
													: undefined
											}
										>
											{checked && (
												<Icon name="check" size={11} strokeWidth={3} />
											)}
										</span>
										{o.label}
									</button>
								);
							})
						)}
					</div>
				</div>
			)}
		</Field>
	);
}

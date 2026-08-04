import { apiClient } from "@shared/api";
import { z } from "zod";
import { readBackofficeJson } from "../api-error";
import { CatalogCodeSchema, GROUP } from "./shared";

// ── Exercise Definitions & Variants (TV-938) ──────────────────────────────────
export const ExerciseDefinitionSchema = z
	.object({
		id: z.string().uuid(),
		disciplineId: z.string().uuid(),
		name: z.string(),
	})
	.strict();
export type ExerciseDefinition = z.infer<typeof ExerciseDefinitionSchema>;

export const ExerciseVariantSchema = z
	.object({
		id: z.string().uuid(),
		exerciseId: z.string().uuid(),
		name: z.string(),
		requiredFactorIds: z.array(z.string().uuid()),
		disciplineIds: z.array(z.string().uuid()),
	})
	.strict();
export type ExerciseVariant = z.infer<typeof ExerciseVariantSchema>;

export const ExerciseIntensityValueSchema = z
	.object({
		zoneId: z.string().uuid(),
		metricId: z.string().uuid(),
		lowerValue: z.number(),
		upperValue: z.number(),
	})
	.strict();
export type ExerciseIntensityValue = z.infer<
	typeof ExerciseIntensityValueSchema
>;

export const CreateExerciseDefinitionRequestSchema = z
	.object({
		disciplineId: z.string().uuid("Selecciona una disciplina"),
		name: z
			.string()
			.trim()
			.min(2, "El nombre debe tener al menos 2 caracteres")
			.max(200),
	})
	.strict();
export type CreateExerciseDefinitionRequest = z.infer<
	typeof CreateExerciseDefinitionRequestSchema
>;

export const CreateExerciseVariantRequestSchema = z
	.object({
		exerciseId: z.string().uuid("Selecciona un ejercicio padre"),
		name: z
			.string()
			.trim()
			.min(2, "El nombre debe tener al menos 2 caracteres")
			.max(200),
		requiredFactorIds: z.array(z.string().uuid()).optional(),
		disciplineIds: z.array(z.string().uuid()).optional(),
	})
	.strict();
export type CreateExerciseVariantRequest = z.infer<
	typeof CreateExerciseVariantRequestSchema
>;

export const UpdateExerciseDefinitionRequestSchema =
	CreateExerciseDefinitionRequestSchema.extend({
		id: z.string().uuid(),
	}).strict();
export type UpdateExerciseDefinitionRequest = z.infer<
	typeof UpdateExerciseDefinitionRequestSchema
>;

export const UpdateExerciseVariantRequestSchema =
	CreateExerciseVariantRequestSchema.extend({
		id: z.string().uuid(),
	}).strict();
export type UpdateExerciseVariantRequest = z.infer<
	typeof UpdateExerciseVariantRequestSchema
>;

export async function fetchExerciseDefinitions(): Promise<
	ExerciseDefinition[]
> {
	const response = await apiClient.get(`${GROUP}/exercise-definitions`, {
		throwHttpErrors: false,
	});
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudieron cargar las definiciones de ejercicios.",
		"No tienes permisos.",
	);
	return z.array(ExerciseDefinitionSchema).parse(payload);
}

export async function fetchExerciseVariants(): Promise<ExerciseVariant[]> {
	const response = await apiClient.get(`${GROUP}/exercise-variants`, {
		throwHttpErrors: false,
	});
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudieron cargar las variantes de ejercicios.",
		"No tienes permisos.",
	);
	return z.array(ExerciseVariantSchema).parse(payload);
}

export async function createExerciseDefinition(
	input: CreateExerciseDefinitionRequest,
): Promise<ExerciseDefinition> {
	const body = CreateExerciseDefinitionRequestSchema.parse(input);
	const response = await apiClient.post(`${GROUP}/exercise-definitions`, {
		json: body,
		throwHttpErrors: false,
	});
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudo crear la definición de ejercicio.",
		"No tienes permisos.",
	);
	return ExerciseDefinitionSchema.parse(payload);
}

export async function createExerciseVariant(
	input: CreateExerciseVariantRequest,
): Promise<ExerciseVariant> {
	const body = CreateExerciseVariantRequestSchema.parse(input);
	const response = await apiClient.post(`${GROUP}/exercise-variants`, {
		json: body,
		throwHttpErrors: false,
	});
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudo crear la variante de ejercicio.",
		"No tienes permisos.",
	);
	return ExerciseVariantSchema.parse(payload);
}

export async function updateExerciseDefinition(
	input: UpdateExerciseDefinitionRequest,
): Promise<ExerciseDefinition> {
	const body = UpdateExerciseDefinitionRequestSchema.parse(input);
	const response = await apiClient.put(
		`${GROUP}/exercise-definitions/${body.id}`,
		{
			json: body,
			throwHttpErrors: false,
		},
	);
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudo actualizar la definición de ejercicio.",
		"No tienes permisos.",
	);
	return ExerciseDefinitionSchema.parse(payload);
}

export async function updateExerciseVariant(
	input: UpdateExerciseVariantRequest,
): Promise<ExerciseVariant> {
	const body = UpdateExerciseVariantRequestSchema.parse(input);
	const response = await apiClient.put(
		`${GROUP}/exercise-variants/${body.id}`,
		{
			json: body,
			throwHttpErrors: false,
		},
	);
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudo actualizar la variante de ejercicio.",
		"No tienes permisos.",
	);
	return ExerciseVariantSchema.parse(payload);
}

export async function fetchExerciseIntensity(
	definitionId: string,
): Promise<ExerciseIntensityValue[]> {
	const response = await apiClient.get(
		`${GROUP}/exercise-definitions/${definitionId}/intensity`,
		{
			throwHttpErrors: false,
		},
	);
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudieron cargar los valores de intensidad.",
		"No tienes permisos.",
	);
	return z.array(ExerciseIntensityValueSchema).parse(payload);
}

export async function updateExerciseIntensity(
	definitionId: string,
	values: ExerciseIntensityValue[],
): Promise<ExerciseIntensityValue[]> {
	const response = await apiClient.put(
		`${GROUP}/exercise-definitions/${definitionId}/intensity`,
		{
			json: { values },
			throwHttpErrors: false,
		},
	);
	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudieron actualizar los valores de intensidad.",
		"No tienes permisos.",
	);
	return z.array(ExerciseIntensityValueSchema).parse(payload);
}

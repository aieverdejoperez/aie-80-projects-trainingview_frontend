// Zod mirror of `apps/web/lib/data/session-editor-types.ts` — the REAL editor data
// model (flat `SessionBlock[]` + `V6ExerciseNode` tree), NOT the recursive IR from
// earlier SIKU_SPEC.md drafts. See SIKU_SPEC.md §10.3 (Revision Log v1.1).
//
// Kept in sync BY HAND — there is no codegen shared between this schema and the TS
// interfaces in session-editor-types.ts. If that file's shape changes, update this too.
//
// Siku's own tool output never sets `expanded`/`selected` (UI-only state) — the store
// applies sane defaults when merging generated blocks, so both are optional here even
// though the real TS interface has them as required booleans.

import { z } from "zod";

export const V6LevelSchema = z.union([
	z.literal(1),
	z.literal(2),
	z.literal(3),
	z.literal(4),
	z.literal(5),
]);

export const V6NodeKindSchema = z.enum(["exercise", "info"]);

export const V6ExerciseTypeSchema = z.enum(["Tec", "Suave", "Prog", "Sprint"]);

export const V6RestModeSchema = z.enum(["d", "c"]);

export const V6InfoPrefixSchema = z.enum([
	"Variación",
	"Patrón",
	"Patrón progresivo",
	"Nota",
	"Bucle continuo",
]);

export type V6ExerciseNode = V6ExerciseNodeShape;

export type V6ExerciseNodeShape = {
	id: string;
	level: 1 | 2 | 3 | 4 | 5;
	kind: "exercise" | "info";
	multiplier?: string;
	volume?: string;
	style?: string;
	exerciseType?: "Tec" | "Suave" | "Prog" | "Sprint";
	zone?: string;
	material?: ReadonlyArray<string>;
	rest?: { mode: "d" | "c"; value: string };
	pace?: string;
	prefix?:
		| "Variación"
		| "Patrón"
		| "Patrón progresivo"
		| "Nota"
		| "Bucle continuo";
	text?: string;
	children?: ReadonlyArray<V6ExerciseNodeShape>;
};

export const V6ExerciseNodeSchema: z.ZodType<V6ExerciseNodeShape> = z.lazy(() =>
	z.object({
		id: z.string(),
		level: V6LevelSchema,
		kind: V6NodeKindSchema,
		multiplier: z.string().optional(), // "8x", "3x"
		volume: z.string().optional(), // "100m", "30''"
		style: z.string().optional(), // "Crol", "Esp+PB"
		exerciseType: V6ExerciseTypeSchema.optional(),
		zone: z.string().optional(), // "Z1".."Z5", "Z2-Z4"
		material: z.array(z.string()).optional(),
		rest: z.object({ mode: V6RestModeSchema, value: z.string() }).optional(),
		pace: z.string().optional(),
		prefix: V6InfoPrefixSchema.optional(),
		text: z.string().optional(),
		children: z.array(V6ExerciseNodeSchema).optional(),
	}),
);

export const BlockKindSchema = z.enum([
	"warmup",
	"mainset",
	"block",
	"cooldown",
	"rest",
	"notes",
]);

// Matches lib/data/session-editor-types.ts IntensityZone (re-declared here to avoid
// packages/siku depending on apps/web app code — see note in siku-context.schema.ts).
export const IntensityZoneSchema = z.enum([
	"Z1",
	"Z2",
	"Z3",
	"Z4",
	"Z5",
	"Z6",
	"Z7",
	"Z8",
	"Z9",
	"Z10",
	"Z11",
	"Z12",
	"Z13",
]);

// `nodes`/etc. declared ReadonlyArray, same reason as V6ExerciseNodeShape above: the
// real app's SessionBlock (lib/data/session-editor-types.ts) uses ReadonlyArray, and a
// mutable array type isn't assignable from it.
export type SessionBlock = {
	id: string;
	kind: "warmup" | "mainset" | "block" | "cooldown" | "rest" | "notes";
	label: string;
	nodes?: ReadonlyArray<V6ExerciseNodeShape>;
	duration_min?: number;
	distance_m?: number;
	intensity?:
		| "Z1"
		| "Z2"
		| "Z3"
		| "Z4"
		| "Z5"
		| "Z6"
		| "Z7"
		| "Z8"
		| "Z9"
		| "Z10"
		| "Z11"
		| "Z12"
		| "Z13";
	expanded?: boolean;
	selected?: boolean;
};

export const SessionBlockSchema: z.ZodType<SessionBlock> = z.object({
	id: z.string(),
	kind: BlockKindSchema,
	label: z.string(),
	// Siku always writes the V6 tree, never the deprecated detail/steps/groups fields.
	nodes: z.array(V6ExerciseNodeSchema).optional(),
	duration_min: z.number().optional(),
	distance_m: z.number().optional(),
	intensity: IntensityZoneSchema.optional(),
	expanded: z.boolean().optional(),
	selected: z.boolean().optional(),
});

export const IRDiffSchema = z.object({
	node_id: z.string(),
	action: z.enum(["added", "removed", "modified"]),
	before: z.unknown().optional(),
	after: z.unknown().optional(),
	description: z.string(), // human-readable: "Cambió zona de Z2 a Z3"
});
export type IRDiff = z.infer<typeof IRDiffSchema>;

export const SikuValidationSchema = z.object({
	node_id: z.string(),
	severity: z.enum(["error", "warning", "info"]),
	code: z.string(), // e.g. "MATERIAL_STYLE_INCOMPATIBLE"
	message: z.string(),
});
export type SikuValidation = z.infer<typeof SikuValidationSchema>;

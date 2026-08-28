// Mock fixtures · Feature flags (12) + Dictionaries (8 tipos · 5-15 entries cada uno).

import type {
	DictionaryEntry,
	DictionaryType,
} from "@/features/admin/api/contracts/dictionaries.contract";
import type { FeatureFlag } from "@/features/admin/api/contracts/feature-flags.contract";

const NOW = new Date().toISOString();

export const MOCK_FEATURE_FLAGS: FeatureFlag[] = [
	{
		id: "flag-001",
		name: "new_billing_flow",
		description:
			"Nueva UI checkout Stripe con un solo paso · sustituye flujo legacy 3-step",
		scope: "plan",
		scopeFilter: "athlete_premium,coach_pro",
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 12_400,
		dependencies: [],
		createdAt: "2026-04-12T09:00:00Z",
		updatedAt: "2026-05-01T14:32:00Z",
		updatedBy: "pedro.admin@trainingview.test",
		history: [
			{
				at: "2026-04-12T09:00:00Z",
				actor: "pedro.admin",
				change: "Created · status=off · 0%",
			},
			{
				at: "2026-04-25T11:15:00Z",
				actor: "pedro.admin",
				change: "Status off→staged · 5%",
			},
			{
				at: "2026-05-01T14:32:00Z",
				actor: "super.admin",
				change: "Status staged→on · rollout 100%",
			},
		],
	},
	{
		id: "flag-002",
		name: "siku_chat_v2",
		description:
			"Chat SIKU con tool use · function calling · multi-turn memory",
		scope: "cohort",
		scopeFilter: "beta_testers",
		status: "staged",
		rolloutPct: 25,
		estimatedAffectedUsers: 3_100,
		dependencies: ["flag-007"],
		createdAt: "2026-04-20T10:00:00Z",
		updatedAt: "2026-05-02T09:00:00Z",
		updatedBy: "platform.admin@trainingview.test",
		history: [
			{
				at: "2026-04-20T10:00:00Z",
				actor: "platform.admin",
				change: "Created · status=off · 0%",
			},
			{
				at: "2026-04-28T16:00:00Z",
				actor: "platform.admin",
				change: "Status off→staged · 10%",
			},
			{
				at: "2026-05-02T09:00:00Z",
				actor: "platform.admin",
				change: "Rollout 10%→25%",
			},
		],
	},
	{
		id: "flag-003",
		name: "live_streaming_public",
		description: "Stream público entrenamiento atleta sin login viewer",
		scope: "global",
		scopeFilter: null,
		status: "off",
		rolloutPct: 0,
		estimatedAffectedUsers: 0,
		dependencies: [],
		createdAt: "2026-03-01T12:00:00Z",
		updatedAt: "2026-04-15T18:00:00Z",
		updatedBy: "super.admin@trainingview.test",
		history: [
			{
				at: "2026-03-01T12:00:00Z",
				actor: "super.admin",
				change: "Created · global · off",
			},
			{
				at: "2026-04-15T18:00:00Z",
				actor: "super.admin",
				change: "Kill switch activado · evidencia abuso scraping",
			},
		],
	},
	{
		id: "flag-004",
		name: "distributor_signup_es",
		description:
			"Registro nuevo distribuidor abierto solo en España (KYB Veriff)",
		scope: "region",
		scopeFilter: "ES",
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 240,
		dependencies: [],
		createdAt: "2026-04-05T08:00:00Z",
		updatedAt: "2026-05-01T10:00:00Z",
		updatedBy: "platform.admin@trainingview.test",
		history: [
			{
				at: "2026-04-05T08:00:00Z",
				actor: "platform.admin",
				change: "Created · region=ES · staged 100%",
			},
			{
				at: "2026-05-01T10:00:00Z",
				actor: "platform.admin",
				change: "Status staged→on",
			},
		],
	},
	{
		id: "flag-005",
		name: "marketplace_v1",
		description:
			"Marketplace coach products (Post-MVP) · sólo en cohort early_access",
		scope: "cohort",
		scopeFilter: "early_access",
		status: "staged",
		rolloutPct: 5,
		estimatedAffectedUsers: 180,
		dependencies: ["flag-001"],
		createdAt: "2026-04-22T11:00:00Z",
		updatedAt: "2026-05-02T15:00:00Z",
		updatedBy: "pedro.admin@trainingview.test",
		history: [
			{
				at: "2026-04-22T11:00:00Z",
				actor: "pedro.admin",
				change: "Created · cohort=early_access · off",
			},
			{
				at: "2026-05-02T15:00:00Z",
				actor: "pedro.admin",
				change: "Status off→staged · 5%",
			},
		],
	},
	{
		id: "flag-006",
		name: "multi_factor_admin_required",
		description: "2FA TOTP obligatorio para admins (no opt-out)",
		scope: "global",
		scopeFilter: null,
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 32,
		dependencies: [],
		createdAt: "2026-02-15T09:00:00Z",
		updatedAt: "2026-02-20T14:00:00Z",
		updatedBy: "super.admin@trainingview.test",
		history: [
			{
				at: "2026-02-15T09:00:00Z",
				actor: "super.admin",
				change: "Created · global · staged 50%",
			},
			{
				at: "2026-02-20T14:00:00Z",
				actor: "super.admin",
				change: "Status staged→on · rollout 100%",
			},
		],
	},
	{
		id: "flag-007",
		name: "siku_function_calling",
		description:
			"Habilita function calling tool use en SIKU AI · prereq de siku_chat_v2",
		scope: "global",
		scopeFilter: null,
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 48_230,
		dependencies: [],
		createdAt: "2026-04-10T10:00:00Z",
		updatedAt: "2026-04-18T16:00:00Z",
		updatedBy: "platform.admin@trainingview.test",
		history: [
			{
				at: "2026-04-10T10:00:00Z",
				actor: "platform.admin",
				change: "Created · global · staged 20%",
			},
			{
				at: "2026-04-18T16:00:00Z",
				actor: "platform.admin",
				change: "Status staged→on · rollout 100%",
			},
		],
	},
	{
		id: "flag-008",
		name: "verifactu_hash_chain",
		description:
			"Sistema VeriFactu hash chain en facturación (Hacienda España)",
		scope: "region",
		scopeFilter: "ES",
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 8_400,
		dependencies: [],
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-15T10:00:00Z",
		updatedBy: "super.admin@trainingview.test",
		history: [
			{
				at: "2026-01-01T00:00:00Z",
				actor: "super.admin",
				change: "Created · ES · on (regulatorio)",
			},
		],
	},
	{
		id: "flag-009",
		name: "export_rgpd_async",
		description: "Export RGPD asíncrono SQS+Lambda+S3 (vs sync limit 5MB)",
		scope: "global",
		scopeFilter: null,
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 48_230,
		dependencies: [],
		createdAt: "2026-03-10T11:00:00Z",
		updatedAt: "2026-03-25T14:00:00Z",
		updatedBy: "compliance.officer@trainingview.test",
		history: [
			{
				at: "2026-03-10T11:00:00Z",
				actor: "compliance_officer",
				change: "Created · global · staged 50%",
			},
			{
				at: "2026-03-25T14:00:00Z",
				actor: "compliance_officer",
				change: "Status staged→on",
			},
		],
	},
	{
		id: "flag-010",
		name: "dark_mode_default",
		description: "Dark mode automático según prefers-color-scheme",
		scope: "user",
		scopeFilter: null,
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 48_230,
		dependencies: [],
		createdAt: "2026-04-01T10:00:00Z",
		updatedAt: "2026-04-08T15:00:00Z",
		updatedBy: "pedro.admin@trainingview.test",
		history: [
			{
				at: "2026-04-01T10:00:00Z",
				actor: "pedro.admin",
				change: "Created · user · on",
			},
		],
	},
	{
		id: "flag-011",
		name: "ai_review_screening",
		description: "AI pre-screening de reseñas con AWS Comprehend · umbral 0.7",
		scope: "global",
		scopeFilter: null,
		status: "on",
		rolloutPct: 100,
		estimatedAffectedUsers: 48_230,
		dependencies: [],
		createdAt: "2026-03-20T09:00:00Z",
		updatedAt: "2026-04-02T11:00:00Z",
		updatedBy: "platform.admin@trainingview.test",
		history: [
			{
				at: "2026-03-20T09:00:00Z",
				actor: "platform.admin",
				change: "Created · global · staged 30%",
			},
			{
				at: "2026-04-02T11:00:00Z",
				actor: "platform.admin",
				change: "Status staged→on",
			},
		],
	},
	{
		id: "flag-012",
		name: "gamification_streaks",
		description: "Streaks gamification + badges · semanal",
		scope: "plan",
		scopeFilter: "athlete_premium,coach_pro,coach_elite",
		status: "staged",
		rolloutPct: 50,
		estimatedAffectedUsers: 6_200,
		dependencies: [],
		createdAt: "2026-04-28T10:00:00Z",
		updatedAt: "2026-05-02T14:00:00Z",
		updatedBy: "platform.admin@trainingview.test",
		history: [
			{
				at: "2026-04-28T10:00:00Z",
				actor: "platform.admin",
				change: "Created · plan=premium+ · staged 20%",
			},
			{
				at: "2026-05-02T14:00:00Z",
				actor: "platform.admin",
				change: "Rollout 20%→50%",
			},
		],
	},
];

// ─── Dictionaries fixtures ─────────────────────────────────────

const SPORTS = [
	"Running",
	"Cycling",
	"Swimming",
	"Trail Running",
	"Triathlon",
	"Strength",
	"Hiking",
	"Kayak",
];
const EXERCISES = [
	"Squat",
	"Bench Press",
	"Deadlift",
	"Pull-up",
	"Plank",
	"Burpee",
	"Lunge",
	"Push-up",
	"Row",
	"Press",
];
const EQUIPMENT = [
	"Mancuernas",
	"Barra olímpica",
	"Banca",
	"Kettlebell",
	"TRX",
	"Foam roller",
	"Cinta elástica",
	"Bicicleta estática",
];
const METRICS = [
	"Heart rate",
	"Power (W)",
	"Pace",
	"Cadence",
	"Distance",
	"Elevation",
	"VO2max",
	"readiness",
];
const INTENSITY_ZONES = [
	"Z1 Recovery",
	"Z2 Endurance",
	"Z3 Tempo",
	"Z4 Threshold",
	"Z5 VO2max",
	"Z6 Anaerobic",
];
const TEST_PROTOCOLS = [
	"aerobic_power 20-min",
	"Cooper test",
	"Bruce protocol",
	"YoYo IR1",
	"RAMP test",
];
const CHIPS = [
	"Sin equipamiento",
	"En casa",
	"Outdoor",
	"Indoor",
	"Recovery",
	"Velocidad",
	"Fuerza",
	"Resistencia",
];

function buildDict(
	type: DictionaryType,
	names: string[],
	category: string | null = null,
): DictionaryEntry[] {
	return names.map((name, i) => ({
		id: `${type}-${i + 1}`,
		type,
		name,
		slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
		category,
		description: `Definición canónica de ${name}.`,
		isActive: i % 8 !== 0, // ~12% inactive
		isApproved: null,
		authorEmail: null,
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: NOW,
	}));
}

const CUSTOM_EXERCISES_PENDING: DictionaryEntry[] = [
	{
		id: "uce-001",
		type: "user_custom_exercises",
		name: "Sentadilla Pistol Variante X",
		slug: "sentadilla-pistol-variante-x",
		category: "lower_body",
		description:
			"Variación con foco en cuádriceps · creado por usuario · pendiente moderación",
		isActive: true,
		isApproved: false,
		authorEmail: "usuario.creator1@trainingview.test",
		createdAt: "2026-05-01T10:00:00Z",
		updatedAt: NOW,
	},
	{
		id: "uce-002",
		type: "user_custom_exercises",
		name: "Press Militar Z-press",
		slug: "press-militar-z-press",
		category: "upper_body",
		description:
			"Press militar sentado en suelo con piernas extendidas · core involvement",
		isActive: true,
		isApproved: false,
		authorEmail: "usuario.creator2@trainingview.test",
		createdAt: "2026-05-01T14:00:00Z",
		updatedAt: NOW,
	},
	{
		id: "uce-003",
		type: "user_custom_exercises",
		name: "Burpee con salto lateral",
		slug: "burpee-salto-lateral",
		category: "cardio",
		description: "Burpee añadiendo salto lateral entre repeticiones",
		isActive: true,
		isApproved: false,
		authorEmail: "usuario.creator3@trainingview.test",
		createdAt: "2026-05-02T09:00:00Z",
		updatedAt: NOW,
	},
	{
		id: "uce-004",
		type: "user_custom_exercises",
		name: "Ejercicio peligroso ⚠",
		slug: "ejercicio-peligroso",
		category: null,
		description:
			"Protocolo de ayuno extremo + entrenamiento HIIT 4h. NO recomendable sin supervisión médica.",
		isActive: true,
		isApproved: false,
		authorEmail: "usuario.peligroso@trainingview.test",
		createdAt: "2026-05-02T11:00:00Z",
		updatedAt: NOW,
	},
];

export const MOCK_DICTIONARIES: Record<DictionaryType, DictionaryEntry[]> = {
	sports: buildDict("sports", SPORTS),
	exercise_types: buildDict("exercise_types", EXERCISES, "strength"),
	equipment: buildDict("equipment", EQUIPMENT),
	metrics: buildDict("metrics", METRICS),
	intensity_zones: buildDict("intensity_zones", INTENSITY_ZONES),
	test_protocols: buildDict("test_protocols", TEST_PROTOCOLS),
	chip_categories: buildDict("chip_categories", CHIPS),
	user_custom_exercises: CUSTOM_EXERCISES_PENDING,
};

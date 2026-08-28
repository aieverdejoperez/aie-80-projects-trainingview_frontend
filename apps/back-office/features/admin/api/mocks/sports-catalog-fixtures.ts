// Mock fixtures · Sports Catalog admin (Catálogo de deportes).
// Replican el shape real de BackofficeApi SportsCatalog (camelCase, GUIDs).
// Datos coherentes entre sí: las disciplinas/ejercicios/factores referencian
// los GUIDs de los deportes y categorías declarados aquí.

import type {
	IntensityZone,
	IntensityZonesMetric,
	IntensityZonesView,
} from "@/features/admin/api/contracts/intensity-zones.contract";
import type {
	Discipline,
	Exercise,
	Factor,
	FactorCategory,
	Metric,
	MetricUnitDefinition,
	Sport,
	SupportedLocale,
} from "@/features/admin/api/contracts/sports-catalog.contract";

// ── Sport GUIDs (estables · referenciados por el resto del catálogo) ──────────
const SPORT_RUNNING = "11111111-1111-1111-1111-111111111101";
const SPORT_CYCLING = "11111111-1111-1111-1111-111111111102";
const SPORT_SWIMMING = "11111111-1111-1111-1111-111111111103";
const SPORT_TRIATHLON = "11111111-1111-1111-1111-111111111104";
const SPORT_STRENGTH = "11111111-1111-1111-1111-111111111105";

const DISC_ROAD_RUNNING = "55555555-5555-5555-5555-555555555501";
const DISC_TRAIL_RUNNING = "55555555-5555-5555-5555-555555555502";
const DISC_ROAD_CYCLING = "55555555-5555-5555-5555-555555555503";
const DISC_POOL_SWIMMING = "55555555-5555-5555-5555-555555555504";
const DISC_POWERLIFTING = "55555555-5555-5555-5555-555555555505";

// ── Factor category GUIDs ─────────────────────────────────────────────────────
const CAT_PHYSIO = "22222222-2222-2222-2222-222222222201";
const CAT_TECHNIQUE = "22222222-2222-2222-2222-222222222202";
const CAT_ENVIRONMENT = "22222222-2222-2222-2222-222222222203";

// ── Exercise GUIDs ────────────────────────────────────────────────────────────
const EX_EASY_RUN = "33333333-3333-3333-3333-333333333301";
const EX_INTERVALS = "33333333-3333-3333-3333-333333333302";
const EX_LONG_RIDE = "33333333-3333-3333-3333-333333333303";
const EX_FTP_TEST = "33333333-3333-3333-3333-333333333304";
const EX_FREESTYLE = "33333333-3333-3333-3333-333333333305";
const EX_SQUAT = "33333333-3333-3333-3333-333333333306";
const EX_DEADLIFT = "33333333-3333-3333-3333-333333333307";

// ── Factor GUIDs ──────────────────────────────────────────────────────────────
const FACTOR_HR = "44444444-4444-4444-4444-444444444401";
const FACTOR_POWER = "44444444-4444-4444-4444-444444444402";
const FACTOR_PACE = "44444444-4444-4444-4444-444444444403";
const FACTOR_ALTITUDE = "44444444-4444-4444-4444-444444444404";
const FACTOR_TECHNIQUE = "44444444-4444-4444-4444-444444444405";

const METRIC_HR_RUNNING = "66666666-6666-6666-6666-666666666601";
const METRIC_PACE_RUNNING = "66666666-6666-6666-6666-666666666602";
const METRIC_POWER_CYCLING = "66666666-6666-6666-6666-666666666603";
const METRIC_HR_CYCLING = "66666666-6666-6666-6666-666666666604";
const METRIC_PACE_SWIMMING = "66666666-6666-6666-6666-666666666605";
const METRIC_TECHNIQUE_STRENGTH = "66666666-6666-6666-6666-666666666606";

// ── Factor categories (read · pobla el select de categoría del form Factor) ──
// GUIDs == los categoryId referenciados por MOCK_FACTORS para coherencia.
export const MOCK_FACTOR_CATEGORIES: FactorCategory[] = [
	{ id: CAT_PHYSIO, name: "Fisiología" },
	{ id: CAT_TECHNIQUE, name: "Técnica" },
	{ id: CAT_ENVIRONMENT, name: "Entorno" },
];

// `colorHex: null` a proposito. El color canonico del deporte es dato del backend
// (sports_catalog.sports.color_hex); replicarlo aqui duplicaria la fuente de verdad,
// que es justo lo que el ADR 2026-07-006 prohibe. Ademas el mock asi ejercita el
// camino de "deporte sin color", que la interfaz tiene que saber pintar en neutro.
//
// `isActive: false` en Triathlon a propósito: deja una entrada DE BAJA en el mock
// para poder ver el estado y la reactivación sin tener que dar de baja nada antes.
export const MOCK_SPORTS: Sport[] = [
	{
		id: SPORT_RUNNING,
		name: "Running",
		code: "running",
		type: "Deportiva",
		colorHex: null,
		isActive: true,
	},
	{
		id: SPORT_CYCLING,
		name: "Cycling",
		code: "cycling",
		type: "Deportiva",
		colorHex: null,
		isActive: true,
	},
	{
		id: SPORT_SWIMMING,
		name: "Swimming",
		code: "swimming",
		type: "Deportiva",
		colorHex: null,
		isActive: true,
	},
	{
		id: SPORT_TRIATHLON,
		name: "Triathlon",
		code: "triathlon",
		type: "Deportiva",
		colorHex: null,
		isActive: false,
	},
	{
		id: SPORT_STRENGTH,
		name: "Strength",
		code: "strength",
		type: "Deportiva",
		colorHex: null,
		isActive: true,
	},
];

export const MOCK_DISCIPLINES: Discipline[] = [
	{
		id: DISC_ROAD_RUNNING,
		sportId: SPORT_RUNNING,
		name: "Road Running",
		code: "road-running",
		exerciseIds: [EX_EASY_RUN, EX_INTERVALS],
		metricIds: [METRIC_HR_RUNNING, METRIC_PACE_RUNNING],
		isActive: true,
	},
	{
		id: DISC_TRAIL_RUNNING,
		sportId: SPORT_RUNNING,
		name: "Trail Running",
		code: "trail-running",
		exerciseIds: [EX_EASY_RUN],
		metricIds: [METRIC_HR_RUNNING],
		isActive: false,
	},
	{
		id: DISC_ROAD_CYCLING,
		sportId: SPORT_CYCLING,
		name: "Road Cycling",
		code: "road-cycling",
		exerciseIds: [EX_LONG_RIDE, EX_FTP_TEST],
		metricIds: [METRIC_POWER_CYCLING, METRIC_HR_CYCLING],
		isActive: true,
	},
	{
		id: DISC_POOL_SWIMMING,
		sportId: SPORT_SWIMMING,
		name: "Pool Swimming",
		code: "pool-swimming",
		exerciseIds: [EX_FREESTYLE],
		metricIds: [METRIC_PACE_SWIMMING],
		isActive: true,
	},
	{
		id: DISC_POWERLIFTING,
		sportId: SPORT_STRENGTH,
		name: "Powerlifting",
		code: "powerlifting",
		exerciseIds: [EX_SQUAT, EX_DEADLIFT],
		metricIds: [METRIC_TECHNIQUE_STRENGTH],
		isActive: true,
	},
];

export const MOCK_EXERCISES: Exercise[] = [
	{
		id: EX_EASY_RUN,
		sportId: SPORT_RUNNING,
		name: "Easy Run",
		requiredFactorIds: [FACTOR_HR, FACTOR_PACE],
	},
	{
		id: EX_INTERVALS,
		sportId: SPORT_RUNNING,
		name: "Track Intervals",
		requiredFactorIds: [FACTOR_HR, FACTOR_PACE],
	},
	{
		id: EX_LONG_RIDE,
		sportId: SPORT_CYCLING,
		name: "Long Ride",
		requiredFactorIds: [FACTOR_POWER, FACTOR_HR],
	},
	{
		id: EX_FTP_TEST,
		sportId: SPORT_CYCLING,
		name: "aerobic_power Test",
		requiredFactorIds: [FACTOR_POWER],
	},
	{
		id: EX_FREESTYLE,
		sportId: SPORT_SWIMMING,
		name: "Freestyle Drills",
		requiredFactorIds: [FACTOR_TECHNIQUE, FACTOR_HR],
	},
	{
		id: EX_SQUAT,
		sportId: SPORT_STRENGTH,
		name: "Back Squat",
		requiredFactorIds: [FACTOR_TECHNIQUE],
	},
	{
		id: EX_DEADLIFT,
		sportId: SPORT_STRENGTH,
		name: "Deadlift",
		requiredFactorIds: [FACTOR_TECHNIQUE],
	},
];

export const MOCK_FACTORS: Factor[] = [
	{
		id: FACTOR_HR,
		categoryId: CAT_PHYSIO,
		name: "Heart Rate",
		applicableSportIds: [],
		appliesToAllSports: true,
	},
	{
		id: FACTOR_POWER,
		categoryId: CAT_PHYSIO,
		name: "Power (W)",
		applicableSportIds: [SPORT_CYCLING, SPORT_TRIATHLON],
		appliesToAllSports: false,
	},
	{
		id: FACTOR_PACE,
		categoryId: CAT_PHYSIO,
		name: "Pace",
		applicableSportIds: [SPORT_RUNNING, SPORT_SWIMMING, SPORT_TRIATHLON],
		appliesToAllSports: false,
	},
	{
		id: FACTOR_ALTITUDE,
		categoryId: CAT_ENVIRONMENT,
		name: "Altitude",
		applicableSportIds: [SPORT_RUNNING, SPORT_CYCLING],
		appliesToAllSports: false,
	},
	{
		id: FACTOR_TECHNIQUE,
		categoryId: CAT_TECHNIQUE,
		name: "Technique",
		applicableSportIds: [],
		appliesToAllSports: true,
	},
];

export const MOCK_INTENSITY_METRICS: Metric[] = [
	{
		id: METRIC_HR_RUNNING,
		name: "Heart rate",
		measure: "bpm",
	},
	{
		id: METRIC_PACE_RUNNING,
		name: "Pace",
		measure: "min/km",
	},
	{
		id: METRIC_POWER_CYCLING,
		name: "Power",
		measure: "W",
	},
	{
		id: METRIC_HR_CYCLING,
		name: "Cadence",
		measure: "rpm",
	},
	{
		id: METRIC_PACE_SWIMMING,
		name: "Split pace",
		measure: "min/100m",
	},
	{
		id: METRIC_TECHNIQUE_STRENGTH,
		name: "Load",
		measure: "kg",
	},
];

export const MOCK_METRIC_UNIT_DEFINITIONS: MetricUnitDefinition[] = [
	{
		unitCode: "m_per_s",
		displayUnit: "m/s",
		quantityKind: "speed",
		hasVolume: true,
	},
	{
		unitCode: "km_per_h",
		displayUnit: "km/h",
		quantityKind: "speed",
		hasVolume: true,
	},
	{
		unitCode: "min_per_km",
		displayUnit: "min/km",
		quantityKind: "pace",
		hasVolume: true,
	},
	{
		unitCode: "min_per_100m",
		displayUnit: "min/100m",
		quantityKind: "pace",
		hasVolume: true,
	},
	{
		unitCode: "w",
		displayUnit: "W",
		quantityKind: "power",
		hasVolume: false,
	},
	{
		unitCode: "w_per_kg",
		displayUnit: "W/Kg",
		quantityKind: "power",
		hasVolume: false,
	},
	{
		unitCode: "rpe_borg",
		displayUnit: "RPE",
		quantityKind: "perceived_exertion",
		hasVolume: false,
	},
	{
		unitCode: "rpe_10",
		displayUnit: "RPE 10",
		quantityKind: "perceived_exertion",
		hasVolume: false,
	},
	{
		unitCode: "bpm",
		displayUnit: "ppm",
		quantityKind: "heart_rate",
		hasVolume: false,
	},
	{
		unitCode: "percent_hr_max",
		displayUnit: "% FCmáx",
		quantityKind: "heart_rate",
		hasVolume: false,
	},
	{
		unitCode: "percent_hr_res",
		displayUnit: "% FCmáx Res",
		quantityKind: "heart_rate",
		hasVolume: false,
	},
	{
		unitCode: "uds",
		displayUnit: "Uds",
		quantityKind: "load",
		hasVolume: false,
	},
	{
		unitCode: "kg",
		displayUnit: "Kg",
		quantityKind: "weight",
		hasVolume: false,
	},
	{
		unitCode: "rir",
		displayUnit: "RIR",
		quantityKind: "perceived_exertion_strength",
		hasVolume: false,
	},
	{
		unitCode: "percent_1rm",
		displayUnit: "%1RM",
		quantityKind: "strength",
		hasVolume: false,
	},
	{
		unitCode: "rpm",
		displayUnit: "rpm",
		quantityKind: "cadence",
		hasVolume: false,
	},
];

const RUNNING_METRIC_IDS = [METRIC_HR_RUNNING, METRIC_PACE_RUNNING] as const;
const CYCLING_METRIC_IDS = [METRIC_POWER_CYCLING, METRIC_HR_CYCLING] as const;
const SWIMMING_METRIC_IDS = [METRIC_PACE_SWIMMING] as const;
const STRENGTH_METRIC_IDS = [METRIC_TECHNIQUE_STRENGTH] as const;

function buildMetricViews(
	metricIds: readonly string[],
): IntensityZonesMetric[] {
	return metricIds
		.map((metricId) => {
			const metric = MOCK_INTENSITY_METRICS.find(
				(item) => item.id === metricId,
			);
			return metric
				? { id: metric.id, name: metric.name, measureType: metric.measure }
				: null;
		})
		.filter((metric): metric is IntensityZonesMetric => metric !== null);
}

const ROAD_RUNNING_ZONES: IntensityZone[] = [
	{
		id: "77777777-7777-7777-7777-777777777701",
		sequenceOrder: 0,
		zoneNumber: 0,
		subzoneCode: "A",
		label: "Z0A",
		metricValues: [
			{ metricId: METRIC_HR_RUNNING, lowerValue: 0, upperValue: 120 },
			{ metricId: METRIC_PACE_RUNNING, lowerValue: 0, upperValue: 6 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777702",
		sequenceOrder: 1,
		zoneNumber: 0,
		subzoneCode: "B",
		label: "Z0B",
		metricValues: [
			{ metricId: METRIC_HR_RUNNING, lowerValue: 120, upperValue: 140 },
			{ metricId: METRIC_PACE_RUNNING, lowerValue: 6, upperValue: 5.5 },
		],
	},
];

const ROAD_CYCLING_ZONES: IntensityZone[] = [
	{
		id: "77777777-7777-7777-7777-777777777703",
		sequenceOrder: 0,
		zoneNumber: 0,
		subzoneCode: null,
		label: "Z0",
		metricValues: [
			{ metricId: METRIC_POWER_CYCLING, lowerValue: 0, upperValue: 180 },
			{ metricId: METRIC_HR_CYCLING, lowerValue: 0, upperValue: 120 },
		],
	},
];

const SWIMMING_ZONES: IntensityZone[] = [
	{
		id: "77777777-7777-7777-7777-777777777720",
		sequenceOrder: 0,
		zoneNumber: 0,
		subzoneCode: null,
		label: "Z0",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 3, upperValue: 2 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777721",
		sequenceOrder: 1,
		zoneNumber: 1,
		subzoneCode: "A",
		label: "Z1A",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 2, upperValue: 1.8 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777722",
		sequenceOrder: 2,
		zoneNumber: 1,
		subzoneCode: "B",
		label: "Z1B",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.8, upperValue: 1.6 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777723",
		sequenceOrder: 3,
		zoneNumber: 2,
		subzoneCode: "A",
		label: "Z2A",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.6, upperValue: 1.5 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777724",
		sequenceOrder: 4,
		zoneNumber: 2,
		subzoneCode: "B",
		label: "Z2B",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.5, upperValue: 1.4 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777725",
		sequenceOrder: 5,
		zoneNumber: 3,
		subzoneCode: "A",
		label: "Z3A",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.4, upperValue: 1.3 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777726",
		sequenceOrder: 6,
		zoneNumber: 3,
		subzoneCode: "B",
		label: "Z3B",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.3, upperValue: 1.25 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777727",
		sequenceOrder: 7,
		zoneNumber: 4,
		subzoneCode: "A",
		label: "Z4A",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.25, upperValue: 1.2 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777728",
		sequenceOrder: 8,
		zoneNumber: 4,
		subzoneCode: "B",
		label: "Z4B",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.2, upperValue: 1.15 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777729",
		sequenceOrder: 9,
		zoneNumber: 5,
		subzoneCode: "A",
		label: "Z5A",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.15, upperValue: 1.1 },
		],
	},
	{
		id: "77777777-7777-7777-7777-777777777730",
		sequenceOrder: 10,
		zoneNumber: 5,
		subzoneCode: "B",
		label: "Z5B",
		metricValues: [
			{ metricId: METRIC_PACE_SWIMMING, lowerValue: 1.1, upperValue: 1 },
		],
	},
];

export const MOCK_INTENSITY_ZONES: IntensityZonesView[] = [
	{
		disciplineId: DISC_ROAD_RUNNING,
		metrics: buildMetricViews(RUNNING_METRIC_IDS),
		zones: ROAD_RUNNING_ZONES,
	},
	{
		disciplineId: DISC_ROAD_CYCLING,
		metrics: buildMetricViews(CYCLING_METRIC_IDS),
		zones: ROAD_CYCLING_ZONES,
	},
	{
		disciplineId: DISC_POOL_SWIMMING,
		metrics: buildMetricViews(SWIMMING_METRIC_IDS),
		zones: SWIMMING_ZONES,
	},
	{
		disciplineId: DISC_POWERLIFTING,
		metrics: buildMetricViews(STRENGTH_METRIC_IDS),
		zones: [],
	},
];

export const MOCK_SUPPORTED_LOCALES: SupportedLocale[] = [
	{
		code: "en",
		label: "English",
		fallbackLocale: null,
		isActive: true,
		isSource: true,
		sortOrder: 0,
	},
	{
		code: "es",
		label: "Español",
		fallbackLocale: "en",
		isActive: true,
		isSource: false,
		sortOrder: 1,
	},
	{
		code: "ca",
		label: "Català",
		fallbackLocale: "es",
		isActive: true,
		isSource: false,
		sortOrder: 2,
	},
	{
		code: "fr",
		label: "Français",
		fallbackLocale: "en",
		isActive: true,
		isSource: false,
		sortOrder: 3,
	},
];

export const MOCK_FAQS = [
	{
		id: "11111111-1111-1111-1111-111111111101",
		category: "cuenta",
		question: "¿Cómo creo una cuenta en TrainingView?",
		answer:
			"Puedes registrarte en trainingview.es completando el formulario inicial con tu correo electrónico y contraseña. Tras verificar tu email, accederás a un onboarding guiado de 3 pasos para configurar tus datos antropométricos, zonas de entrenamiento y deportes principales.",
		locale: "es",
		sortOrder: 1,
		isActive: true,
		views: 450,
		helpfulVotes: 42,
		notHelpfulVotes: 2,
		createdAt: "2026-08-01T10:00:00Z",
		updatedAt: "2026-08-01T10:00:00Z",
	},
	{
		id: "11111111-1111-1111-1111-111111111104",
		category: "integraciones",
		question:
			"¿Qué dispositivos y plataformas son compatibles con TrainingView?",
		answer:
			"TrainingView ofrece integración nativa y bidireccional con Garmin Connect, Strava, Polar Flow, Wahoo Cloud, Apple Health (iOS) y Zwift. Además, soporta la importación y exportación manual de archivos estándar .FIT, .TCX y .GPX.",
		locale: "es",
		sortOrder: 4,
		isActive: true,
		views: 890,
		helpfulVotes: 112,
		notHelpfulVotes: 5,
		createdAt: "2026-08-01T10:00:00Z",
		updatedAt: "2026-08-01T10:00:00Z",
	},
	{
		id: "11111111-1111-1111-1111-111111111107",
		category: "siku-ai",
		question: "¿Qué es SIKU AI y cómo ayuda a mi entrenamiento?",
		answer:
			"SIKU AI es nuestro asistente de inteligencia artificial especializado en ciencias del deporte y periodización del entrenamiento. Analiza tu historial de carga, fatiga acumulada (readiness), estado de forma (readiness) y equilibrio (readiness) para recomendarte ajustes en tus sesiones diarias o estructurar bloques completos de entrenamiento.",
		locale: "es",
		sortOrder: 7,
		isActive: true,
		views: 1200,
		helpfulVotes: 230,
		notHelpfulVotes: 8,
		createdAt: "2026-08-01T10:00:00Z",
		updatedAt: "2026-08-01T10:00:00Z",
	},
	{
		id: "11111111-1111-1111-1111-111111111112",
		category: "facturacion",
		question: "¿Qué incluye el plan Free de TrainingView?",
		answer:
			"El plan Free permite registrar 1 deporte activo, uso del calendario básico, sincronización con Garmin y Strava, registro de hasta 100 actividades al año, acceso a la red social básica y 5 consultas mensuales con SIKU AI.",
		locale: "es",
		sortOrder: 12,
		isActive: true,
		views: 780,
		helpfulVotes: 64,
		notHelpfulVotes: 4,
		createdAt: "2026-08-01T10:00:00Z",
		updatedAt: "2026-08-01T10:00:00Z",
	},
];

// API contract — GET /api/v1/home/dashboard (R007 — Home/Dashboard post-login).
//
// FRONTEND-FIRST: el backend no expone esta ruta; el contrato strict + el mock SON la
// spec ejecutable. Modela los widgets de la home: 4 stat cards + próxima sesión + tarjeta
// de coach + actividad reciente (7d) + destacado de grupo + retos activos. Shape preliminar — validar con
// el diseño de Laurent cuando exporte el frame R007. Hoy la página usa datos placeholder;
// este contrato es a lo que se cableará (ver app/(app)/home/page.tsx).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

const DeltaToneSchema = z.enum(['up', 'down', 'neutral']);

export const HomeStatSchema = z
  .object({
    key: z.string().min(1),
    label: z.string().min(1),
    /** Icono de la card (Figma R005: icono arriba-izq de cada StatCard). */
    icon: z.string().optional(),
    /** Valor ya formateado para mostrar (p.ej. "42.8 km", "5h 32'", "92%"). */
    value: z.string().min(1),
    /** Unidad pequeña junto al valor ("días", "€"). */
    unit: z.string().optional(),
    /** Texto de variación opcional (p.ej. "↑ +12% vs. la anterior"). */
    delta: z.string().nullable(),
    deltaTone: DeltaToneSchema,
    /** Barra de progreso 0–100 (Figma R005 muestra barra bajo cada KPI). */
    progressPct: z.number().int().min(0).max(100).optional(),
    /** Pie de la card: objetivo/meta ("Objetivo semanal · 67%"). */
    caption: z.string().optional(),
  })
  .strict();
export type HomeStat = z.infer<typeof HomeStatSchema>;

export const HomeNextSessionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** Cuándo: "Hoy · 18:30". */
    scheduleLabel: z.string().min(1),
    /** Duración/estructura: "45 min · Recuperación 2 min". */
    durationLabel: z.string(),
    detail: z.string(),
    assignedBy: z.string().nullable(),
    status: z.enum(['pending', 'completed', 'skipped', 'in_progress']),
  })
  .strict();
export type HomeNextSession = z.infer<typeof HomeNextSessionSchema>;

export const HomeCoachSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    initials: z.string().min(1).max(3),
    online: z.boolean(),
    /** "responde en <1h". */
    responseTime: z.string(),
  })
  .strict();
export type HomeCoach = z.infer<typeof HomeCoachSchema>;

export const HomeRecentActivitySchema = z
  .object({
    id: z.string().min(1),
    /** "Ayer · Run Z2 fácil". */
    label: z.string().min(1),
    /** Métrica formateada: "8.2 km · 45'" o "—". */
    metric: z.string(),
    /** Icono del deporte de la actividad (widget "Tu actividad reciente"). */
    icon: z.string().optional(),
    /** Cuándo ("Ayer", "Martes") — separado del título en el widget. */
    whenLabel: z.string().optional(),
    /** Carga de la sesión ("TSS 62") para la columna derecha del widget. */
    loadLabel: z.string().optional(),
  })
  .strict();
export type HomeRecentActivity = z.infer<typeof HomeRecentActivitySchema>;

export const HomeGroupHighlightSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    activeMembers: z.number().int().min(0),
    memberInitials: z.array(z.string().min(1).max(2)),
    summary: z.string(),
  })
  .strict();
export type HomeGroupHighlight = z.infer<typeof HomeGroupHighlightSchema>;

export const HomeChallengeSchema = z
  .object({
    id: z.string().min(1),
    /** "Reto semanal · 50 km". */
    title: z.string().min(1),
    /** Progreso formateado: "32 / 50 km". */
    progressLabel: z.string().min(1),
    /** Porcentaje 0–100 para la barra de progreso. */
    progressPct: z.number().int().min(0).max(100),
    /** Estado ("EN CURSO") — usado por el reto destacado del dashboard. */
    statusTag: z.string().optional(),
    /** Participantes ("+124 participantes"). */
    participants: z.string().optional(),
  })
  .strict();
export type HomeChallenge = z.infer<typeof HomeChallengeSchema>;

// ─── Widgets del dashboard atleta R005 (Figma 11591:2023) ───────────────────

/** Saludo contextual de la cabecera. */
export const HomeGreetingSchema = z
  .object({
    /** "Buenos días" / "Buenas tardes". */
    title: z.string().min(1),
    /** "Sábado 18 de abril · Semana 16". */
    dateLabel: z.string().min(1),
    /** Racha actual en días (para la cápsula de la cabecera). */
    streakDays: z.number().int().min(0),
    streakLabel: z.string().min(1),
    /** Calorías gastadas hoy (widget central de la cabecera, Figma 11710:2844). */
    caloriesToday: z
      .object({ value: z.string(), unit: z.string(), label: z.string() })
      .strict()
      .nullable()
      .optional(),
  })
  .strict();
export type HomeGreeting = z.infer<typeof HomeGreetingSchema>;

/**
 * Banner de recomendación de SIKU AI.
 *
 * [S2, SIKU_SPEC.md v1.11] Este campo del dashboard es ahora un PASSTHROUGH/fallback:
 * la fuente real es GET /api/siku/daily del siku-service (contrato compartido
 * `SikuDailyResponseSchema` en @tv/siku/schemas, cliente en features/siku/api/daily.ts).
 * El home-container sobreescribe `siku` con la recomendación diaria cuando la query
 * resuelve; si el servicio no está disponible (beta sin key → 503), se muestra este
 * valor mockeado y el widget nunca se rompe. Decisión de la Fase 3 registrada en
 * SIKU_SPEC.md §9.3/§10.4.
 */
export const HomeSikuSchema = z
  .object({
    message: z.string().min(1),
    /** Bases de la recomendación ("Sueño 6h 20m · Carga 7d +12% · FC reposo 52"). */
    basis: z.string().nullable(),
    /** CTA accionable. null = día de descanso (§4.2 del SIKU_SPEC) — el view oculta el botón. */
    ctaApply: z.string().min(1).nullable(),
    ctaWhy: z.string().min(1),
    /**
     * [F5] turn_id del turno S2 real (siku_turns) — ancla del feedback del widget.
     * Solo presente cuando el banner viene de GET /api/siku/daily (el container lo
     * propaga); el `siku` mockeado del dashboard no lo trae → sin feedback, correcto.
     */
    turnId: z.string().optional(),
  })
  .strict();
export type HomeSiku = z.infer<typeof HomeSikuSchema>;

/** Sesión de hoy (tarjeta principal con estructura). */
export const HomeTodaySessionSchema = z
  .object({
    sport: z.string().min(1),
    /** Color del deporte (hex inmune al tema). */
    sportColor: z.string().min(1),
    /** Icono del deporte para el tag (Figma CMP-ICON-Sports). */
    sportIcon: z.string().optional(),
    title: z.string().min(1),
    planLabel: z.string(),
    /** Iniciales del coach (avatar de la fila de coach, Figma 11710:2962). */
    coachInitials: z.string().nullable().optional(),
    timeLabel: z.string(),
    metrics: z.array(z.object({ label: z.string(), value: z.string() }).strict()),
    /** Alturas relativas 0–100 de las barras de la estructura. */
    structure: z.array(z.number().min(0).max(100)),
    structureLabel: z.string(),
    /** 2ª línea de la estructura ("Intensidad progresiva y descenso"). */
    structureSublabel: z.string().optional(),
  })
  .strict();
export type HomeTodaySession = z.infer<typeof HomeTodaySessionSchema>;

/**
 * Temporada activa — contexto del plan (bloque "Tu temporada" del dashboard).
 *
 * Responde a la pregunta que ninguna otra tarjeta de la home contesta: *para qué*
 * entreno hoy. Cuenta atrás al evento objetivo + fase del macrociclo + semana del
 * plan + estado de forma resumido (los 3 números de `trainingLoad`, sin el gráfico).
 */
export const HomeSeasonSchema = z
  .object({
    id: z.string().min(1),
    /** Nombre de la temporada/plan ("Maratón de Valencia"). */
    name: z.string().min(1),
    /** Objetivo declarado ("Sub 2:45"). */
    goalLabel: z.string().nullable().optional(),
    /** Fecha del evento ya formateada ("dom 7 dic"). */
    dateLabel: z.string(),
    /** Días que faltan para el evento (cuenta atrás de la cápsula). */
    daysLeft: z.number().int().min(0),
    /**
     * Fases del macrociclo. `weight` da el ancho del segmento en el raíl: las fases
     * no duran lo mismo, así que repartirlas a partes iguales miente sobre el plan.
     */
    phases: z.array(z.object({ label: z.string(), weight: z.number().positive() }).strict()).min(1),
    /** Índice 0-based de la fase actual dentro de `phases`. */
    phaseIndex: z.number().int().min(0),
    /** Semana del plan ("Semana 8 de 16"). */
    weekLabel: z.string(),
    /** Contador corto del raíl ("8/16"). */
    weekCounter: z.string(),
    /** Pie del bloque ("50 % de la temporada completada"). */
    progressLabel: z.string(),
    /** Avance del plan 0–100 (barra bajo las fases). */
    progressPct: z.number().int().min(0).max(100),
    /** Estado de forma resumido: 3 cifras (Forma / Fatiga / TSB) + etiqueta. */
    readiness: z
      .object({
        forma: z.string(),
        fatiga: z.string(),
        estado: z.string(),
        estadoTag: z.string(),
      })
      .strict()
      .nullable()
      .optional(),
  })
  .strict();
export type HomeSeason = z.infer<typeof HomeSeasonSchema>;

/** Carga de entrenamiento — series CTL (forma) / ATL (fatiga). */
export const HomeTrainingLoadSchema = z
  .object({
    rangeLabel: z.string(),
    ctl: z.array(z.number()),
    atl: z.array(z.number()),
    forma: z.string(),
    fatiga: z.string(),
    estado: z.string(),
    estadoTag: z.string(),
    /**
     * Ratio agudo/crónico (ACWR) y su lectura ("1,08" · "seguro"). Opcionales: un
     * backend que aún no calcule ACWR simplemente no los manda y la tarjeta enseña
     * tres cifras en vez de cuatro, sin romperse.
     */
    ratio: z.string().optional(),
    ratioTag: z.string().optional(),
  })
  .strict();
export type HomeTrainingLoad = z.infer<typeof HomeTrainingLoadSchema>;

/**
 * "Tu rendimiento": umbral, tests y reparto por zonas.
 *
 * El reparto por zonas usa los tokens `--color-zone-1…5` de `theme.css`, que son la
 * paleta REAL de la app. No se tiñe con lima ni con el color del deporte: la zona
 * tiene su propio significado y su propia rampa.
 */
export const HomePerformanceSchema = z
  .object({
    /** Bloque de umbral: "Umbral actual (CSS)" · "1'32 /100 m" · "−2 s desde el último test". */
    thresholdLabel: z.string(),
    thresholdValue: z.string(),
    thresholdDelta: z.string(),
    lastTestLabel: z.string(),
    lastTestValue: z.string(),
    lastTestDetail: z.string(),
    nextTestLabel: z.string(),
    nextTestValue: z.string(),
    nextTestDetail: z.string(),
    marksLabel: z.string(),
    marks: z.array(z.string()),
    zonesLabel: z.string(),
    zonesNote: z.string(),
    /** Segmentos Z1…Z5. `zone` (1-5) elige el token de color; `pct` da el ancho. */
    zones: z
      .array(
        z
          .object({
            zone: z.number().int().min(1).max(5),
            label: z.string(),
            pct: z.number().min(0).max(100),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();
export type HomePerformance = z.infer<typeof HomePerformanceSchema>;

/** Fila de "Necesitan atención" del bloque de atletas del entrenador. */
export const HomeAthleteAlertSchema = z
  .object({
    id: z.string().min(1),
    initials: z.string().min(1).max(3),
    name: z.string().min(1),
    /** Motivo en una frase: "Carga +38 % sobre lo planificado". */
    reason: z.string().min(1),
    /** Color del avatar (deporte del atleta), hex del catálogo. */
    color: z.string().min(1),
    /** Mini-onda de 7 días, 0–100. */
    spark: z.array(z.number().min(0).max(100)).min(1),
    actionLabel: z.string().min(1),
    /** Qué hace el botón: ajustar carga (plan) o escribir (mensajes). */
    action: z.enum(['adjust', 'message']),
  })
  .strict();
export type HomeAthleteAlert = z.infer<typeof HomeAthleteAlertSchema>;

/** Bloque "Mis atletas" del entrenador. */
export const HomeCoachAthletesSchema = z
  .object({
    activeLabel: z.string(),
    attentionLabel: z.string(),
    alerts: z.array(HomeAthleteAlertSchema),
    stats: z.array(
      z
        .object({
          key: z.string().min(1),
          value: z.string().min(1),
          label: z.string().min(1),
          /** Etiqueta suelta tipo "nuevas". */
          tag: z.string().nullable().optional(),
          /** El valor se pinta en rojo cuando exige acción. */
          alert: z.boolean().optional(),
        })
        .strict(),
    ),
  })
  .strict();
export type HomeCoachAthletes = z.infer<typeof HomeCoachAthletesSchema>;

/** Bloque "Negocio": ingresos del mes + tres cifras. */
export const HomeBusinessSchema = z
  .object({
    revenueLabel: z.string(),
    revenueValue: z.string(),
    revenueDelta: z.string(),
    /** Barras del mini-gráfico, 0–100. */
    spark: z.array(z.number().min(0).max(100)).min(1),
    rows: z.array(
      z
        .object({
          key: z.string().min(1),
          label: z.string().min(1),
          value: z.string().min(1),
          /** Contador delante del valor ("2" cobros pendientes). */
          badge: z.string().nullable().optional(),
        })
        .strict(),
    ),
  })
  .strict();
export type HomeBusiness = z.infer<typeof HomeBusinessSchema>;

/** Bloque "Próximo evento". */
export const HomeNextEventSchema = z
  .object({
    day: z.string().min(1),
    month: z.string().min(1),
    title: z.string().min(1),
    location: z.string(),
    /** Iniciales de inscritos conocidos, para la pila de avatares. */
    attendees: z.array(
      z.object({ initials: z.string().min(1).max(3), color: z.string() }).strict(),
    ),
    attendeesLabel: z.string(),
    statusLabel: z.string().nullable(),
  })
  .strict();
export type HomeNextEvent = z.infer<typeof HomeNextEventSchema>;

/** Bloque "Comunidad": reto activo + club. */
export const HomeCommunitySchema = z
  .object({
    challengeTitle: z.string().min(1),
    challengeStatus: z.string(),
    progressPct: z.number().int().min(0).max(100),
    progressLabel: z.string(),
    participantsLabel: z.string(),
    clubLabel: z.string(),
    clubValue: z.string(),
  })
  .strict();
export type HomeCommunity = z.infer<typeof HomeCommunitySchema>;

/** Post del feed de entrenamiento. */
export const HomeFeedPostSchema = z
  .object({
    id: z.string().min(1),
    author: z.string().min(1),
    initials: z.string().min(1).max(3),
    meta: z.string(),
    title: z.string().min(1),
    metrics: z.array(z.object({ label: z.string(), value: z.string() }).strict()),
    /** Sparkline 0–100. */
    series: z.array(z.number().min(0).max(100)),
    likes: z.number().int().min(0),
    comments: z.number().int().min(0),
    /** Color del deporte del autor: tiñe su avatar. */
    color: z.string().optional(),
  })
  .strict();
export type HomeFeedPost = z.infer<typeof HomeFeedPostSchema>;

/** "Esta semana" — mini-calendario + volumen + resumen. */
export const HomeWeekSchema = z
  .object({
    days: z.array(
      z
        .object({
          label: z.string().min(1),
          num: z.number().int(),
          today: z.boolean(),
          done: z.boolean(),
          /** Icono de deporte del día (Figma muestra el deporte sobre el número). */
          sportIcon: z.string().optional(),
        })
        .strict(),
    ),
    nextLabel: z.string(),
    nextTitle: z.string(),
    /** Barras de volumen por día, 0–100. */
    volume: z.array(z.number().min(0).max(100)),
    sessions: z.string(),
    time: z.string(),
    load: z.string(),
    planPct: z.number().int().min(0).max(100),
    /** Tendencia a la derecha de la fila de cumplimiento ("▲ TSS +12% vs sem. ant."). */
    trend: z.string().nullable().optional(),
  })
  .strict();
export type HomeWeek = z.infer<typeof HomeWeekSchema>;

/** Mensaje en la bandeja del dashboard. */
export const HomeMessageSchema = z
  .object({
    id: z.string().min(1),
    from: z.string().min(1),
    initials: z.string().min(1).max(3),
    tag: z.string(),
    preview: z.string(),
    time: z.string(),
    unread: z.boolean(),
    /** Adjunto opcional ("Plan semana 4", "Resultado test"). */
    attachment: z.string().nullable().optional(),
  })
  .strict();
export type HomeMessage = z.infer<typeof HomeMessageSchema>;

/** Objetivo del mes (barra de progreso). */
export const HomeObjectiveSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    pct: z.number().int().min(0).max(100),
    caption: z.string(),
    /** Detalle de avance ("312 / 400 km"). */
    detail: z.string().optional(),
  })
  .strict();
export type HomeObjective = z.infer<typeof HomeObjectiveSchema>;

/** Logro reciente. */
export const HomeAchievementSchema = z
  .object({
    id: z.string().min(1),
    icon: z.string().min(1),
    title: z.string().min(1),
    detail: z.string(),
    timeAgo: z.string(),
  })
  .strict();
export type HomeAchievement = z.infer<typeof HomeAchievementSchema>;

/** Dispositivo conectado. */
export const HomeDeviceSchema = z
  .object({
    id: z.string().min(1),
    icon: z.string().min(1),
    name: z.string().min(1),
    detail: z.string(),
    connected: z.boolean(),
  })
  .strict();
export type HomeDevice = z.infer<typeof HomeDeviceSchema>;

export const HomeDashboardResponseSchema = z
  .object({
    /** Nombre del usuario para el saludo (el endpoint devuelve el contexto del usuario). */
    userName: z.string().min(1),
    initials: z.string().min(1).max(3),
    greeting: HomeGreetingSchema,
    siku: HomeSikuSchema.nullable(),
    stats: z.array(HomeStatSchema),
    todaySession: HomeTodaySessionSchema.nullable(),
    season: HomeSeasonSchema.nullable(),
    /**
     * Series CTL/ATL. Ya NO se pinta en la home (el bloque "Carga de entrenamiento"
     * se retiró del diseño; su resumen vive en `season.readiness`), pero el
     * home-container las sigue empujando a POST /api/siku/ingest/load.
     */
    trainingLoad: HomeTrainingLoadSchema.nullable(),
    feed: z.array(HomeFeedPostSchema),
    week: HomeWeekSchema.nullable(),
    messages: z.array(HomeMessageSchema),
    objectives: z.array(HomeObjectiveSchema),
    /** Subcabecera de objetivos ("Quedan 12 días" · "78% global"). */
    objectivesNote: z.string().optional(),
    objectivesGlobalPct: z.number().int().min(0).max(100).optional(),
    challenge: HomeChallengeSchema.nullable(),
    achievements: z.array(HomeAchievementSchema),
    devices: z.array(HomeDeviceSchema),
    /** Pie de la tira de dispositivos ("Última sincronización hace 8 min"). */
    devicesSyncLabel: z.string().optional(),
    // ── Bloques del dashboard de ENTRENADOR (Figma 19681:28040) ──
    performance: HomePerformanceSchema.nullable(),
    coachAthletes: HomeCoachAthletesSchema.nullable(),
    business: HomeBusinessSchema.nullable(),
    nextEvent: HomeNextEventSchema.nullable(),
    community: HomeCommunitySchema.nullable(),
    // ── Campos legacy (se mantienen para no romper consumidores existentes) ──
    nextSession: HomeNextSessionSchema.nullable(),
    coach: HomeCoachSchema.nullable(),
    recentActivity: z.array(HomeRecentActivitySchema),
    groupHighlight: HomeGroupHighlightSchema.nullable(),
    challenges: z.array(HomeChallengeSchema),
  })
  .strict();
export type HomeDashboardResponse = z.infer<typeof HomeDashboardResponseSchema>;

// ─── Esquemas para el DTO real del Backend (HomeDashboardDto / GET /api/v1/home/dashboard) ───

export const BackendHomeUserSchema = z.object({
  userId: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  initials: z.string(),
  avatarUrl: z.string().nullable().optional(),
  timeZone: z.string().optional(),
});

export const BackendHomeStreakSchema = z.object({
  currentDays: z.number(),
  bestDays: z.number(),
});

export const BackendHomePeriodSchema = z.object({
  days: z.number(),
  fromDate: z.string(),
  toDate: z.string(),
  activities: z.number(),
  plannedActivities: z.number(),
  completedActivities: z.number(),
  durationMinutes: z.number(),
  distanceMeters: z.number(),
  adherencePct: z.number().nullable().optional(),
  previousActivities: z.number().optional(),
  previousCompletedActivities: z.number().optional(),
  previousDurationMinutes: z.number().optional(),
  previousDistanceMeters: z.number().optional(),
});

export const BackendHomeWeekDaySchema = z.object({
  date: z.string(),
  activities: z.number(),
  plannedActivities: z.number(),
  completedActivities: z.number(),
  durationMinutes: z.number(),
  distanceMeters: z.number(),
  sportDisciplineIds: z.array(z.string()).optional(),
});

export const BackendHomeWeekSchema = z.object({
  weekStart: z.string(),
  weekEnd: z.string(),
  activities: z.number(),
  plannedActivities: z.number(),
  completedActivities: z.number(),
  durationMinutes: z.number(),
  distanceMeters: z.number(),
  adherencePct: z.number().nullable().optional(),
  days: z.array(BackendHomeWeekDaySchema),
});

export const BackendHomeActivityPlanSchema = z.object({
  type: z.string().optional(),
  intensity: z.string().optional(),
  category: z.string().nullable().optional(),
  description: z.string().optional(),
  durationMinutes: z.number().optional(),
  distanceKm: z.number().nullable().optional(),
  zones: z
    .array(
      z.object({
        zone: z.string(),
        minutes: z.number().nullable().optional(),
        distanceKm: z.number().nullable().optional(),
      }),
    )
    .optional(),
});

export const BackendHomeActivitySchema = z.object({
  activityId: z.string(),
  seasonId: z.string().nullable().optional(),
  sportDisciplineId: z.string(),
  sessionPlanId: z.string().nullable().optional(),
  sessionId: z.string().nullable().optional(),
  sessionResultId: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  status: z.string(),
  scheduled: z.boolean().optional(),
  startAtUtc: z.string().nullable().optional(),
  endAtUtc: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  durationMinutes: z.number(),
  plan: BackendHomeActivityPlanSchema.nullable().optional(),
});

export const BackendHomeSeasonSchema = z.object({
  seasonId: z.string(),
  name: z.string(),
  startDate: z.string(),
  endDateExclusive: z.string(),
  status: z.string(),
  sportId: z.string().nullable().optional(),
  activePlanningId: z.string().nullable().optional(),
});

export const BackendHomeObjectiveSchema = z.object({
  objectiveId: z.string(),
  name: z.string(),
  date: z.string(),
  priority: z.string(),
  location: z.string().nullable().optional(),
});

export const BackendHomeCoachSchema = z.object({
  userId: z.string(),
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  initials: z.string().nullable().optional(),
  avatarUrl: z.string().nullable().optional(),
  contractId: z.string(),
  sinceUtc: z.string(),
  grantedAreas: z.array(z.string()).optional(),
});

export const BackendHomeDeviceSchema = z.object({
  provider: z.string(),
  connected: z.boolean(),
  available: z.boolean(),
  connectedAtUtc: z.string().nullable().optional(),
  lastSyncAtUtc: z.string().nullable().optional(),
  scopes: z.array(z.string()).optional(),
});

export const BackendHomeDashboardDtoSchema = z.object({
  generatedAtUtc: z.string(),
  referenceDate: z.string(),
  user: BackendHomeUserSchema,
  streak: BackendHomeStreakSchema,
  period: BackendHomePeriodSchema,
  todayActivities: z.array(BackendHomeActivitySchema),
  week: BackendHomeWeekSchema,
  trainingLoad: z.any().nullable().optional(),
  activeSeason: BackendHomeSeasonSchema.nullable().optional(),
  objectives: z.array(BackendHomeObjectiveSchema),
  coach: BackendHomeCoachSchema.nullable().optional(),
  devices: z.array(BackendHomeDeviceSchema),
  feed: z.array(z.any()).optional(),
  messages: z.array(z.any()).optional(),
  achievements: z.array(z.any()).optional(),
  challenges: z.array(z.any()).optional(),
});

export function mapBackendHomeDashboardDtoToResponse(
  dto: z.infer<typeof BackendHomeDashboardDtoSchema>,
): HomeDashboardResponse {
  const userName =
    [dto.user.firstName, dto.user.lastName].filter(Boolean).join(' ') ||
    dto.user.firstName ||
    'Deportista';

  const todayAct = dto.todayActivities?.[0];
  const todaySession: HomeTodaySession | null = todayAct
    ? {
        sport: todayAct.sportDisciplineId || 'running',
        sportColor: 'var(--color-primary)',
        sportIcon: 'run',
        title: todayAct.title || 'Sesión de entrenamiento',
        planLabel: todayAct.plan?.type || 'Planificado',
        timeLabel: todayAct.startAtUtc
          ? new Date(todayAct.startAtUtc).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Hoy',
        metrics: [
          { label: 'Duración', value: `${todayAct.durationMinutes} min` },
          ...(todayAct.plan?.distanceKm
            ? [{ label: 'Distancia', value: `${todayAct.plan.distanceKm} km` }]
            : []),
        ],
        structure: todayAct.plan?.zones?.map((z) => z.minutes ?? 15) ?? [25, 50, 75, 50],
        structureLabel: todayAct.plan?.description || 'Estructura por zonas',
        structureSublabel: todayAct.plan?.intensity
          ? `Intensidad: ${todayAct.plan.intensity}`
          : undefined,
      }
    : null;

  const hours = Math.floor(dto.period.durationMinutes / 60);
  const mins = dto.period.durationMinutes % 60;
  const km = (dto.period.distanceMeters / 1000).toFixed(1);
  const adhPct = Math.min(100, Math.round(dto.period.adherencePct ?? 100));

  const prevComp = dto.period.previousCompletedActivities ?? 0;
  const statDelta =
    prevComp > 0
      ? `${dto.period.completedActivities >= prevComp ? '↑' : '↓'} ${Math.abs(dto.period.completedActivities - prevComp)} vs ant.`
      : null;

  const stats: HomeStat[] = [
    {
      key: 'activities',
      label: 'Actividades 7d',
      icon: 'activity',
      value: `${dto.period.completedActivities} / ${dto.period.plannedActivities}`,
      delta: statDelta,
      deltaTone: dto.period.completedActivities >= prevComp ? 'up' : 'down',
      progressPct: Math.min(
        100,
        Math.round(
          (dto.period.completedActivities / Math.max(1, dto.period.plannedActivities)) * 100,
        ),
      ),
      caption: 'Completadas sobre planificadas',
    },
    {
      key: 'duration',
      label: 'Tiempo total 7d',
      icon: 'clock',
      value: `${hours}h ${mins}m`,
      delta: null,
      deltaTone: 'neutral',
      progressPct: Math.min(100, Math.round((dto.period.durationMinutes / 300) * 100)),
      caption: 'Tiempo acumulado',
    },
    {
      key: 'distance',
      label: 'Distancia 7d',
      icon: 'route',
      value: `${km} km`,
      delta: null,
      deltaTone: 'neutral',
      progressPct: Math.min(100, Math.round((dto.period.distanceMeters / 50000) * 100)),
      caption: 'Distancia total',
    },
    {
      key: 'adherence',
      label: 'Cumplimiento',
      icon: 'target',
      value: `${adhPct}%`,
      delta: null,
      deltaTone: adhPct >= 80 ? 'up' : 'down',
      progressPct: adhPct,
      caption: 'Adherencia al plan',
    },
  ];

  const weekDays = (dto.week?.days || []).map((d) => {
    const dateObj = new Date(d.date);
    const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    return {
      label: dayNames[dateObj.getDay()] || d.date,
      num: dateObj.getDate() || 1,
      today: d.date === dto.referenceDate,
      done: d.completedActivities > 0,
      sportIcon: d.sportDisciplineIds?.[0] || 'run',
    };
  });

  const week: HomeWeek = {
    days: weekDays,
    nextLabel: 'Próxima semana',
    nextTitle: dto.activeSeason?.name || 'Planificación activa',
    volume: (dto.week?.days || []).map((d) =>
      Math.min(100, Math.round((d.durationMinutes / 120) * 100)),
    ),
    sessions: `${dto.week?.completedActivities ?? 0} / ${dto.week?.plannedActivities ?? 0}`,
    time: `${Math.floor((dto.week?.durationMinutes ?? 0) / 60)}h ${(dto.week?.durationMinutes ?? 0) % 60}m`,
    load: `${((dto.week?.distanceMeters ?? 0) / 1000).toFixed(1)} km`,
    planPct: Math.min(100, Math.round(dto.week?.adherencePct ?? 100)),
  };

  const objectives: HomeObjective[] = (dto.objectives || []).map((o) => ({
    id: o.objectiveId,
    label: o.name,
    pct: 50,
    caption: `Fecha: ${o.date}`,
    detail: `Prioridad: ${o.priority}${o.location ? ` · ${o.location}` : ''}`,
  }));

  const devices: HomeDevice[] = (dto.devices || []).map((d) => ({
    id: d.provider,
    icon: 'smartphone',
    name: d.provider.toUpperCase(),
    detail: d.connected ? 'Conectado' : 'Disponible para conectar',
    connected: d.connected,
  }));

  const coach: HomeCoach | null = dto.coach
    ? {
        id: dto.coach.userId,
        name: [dto.coach.firstName, dto.coach.lastName].filter(Boolean).join(' ') || 'Entrenador',
        initials: dto.coach.initials || 'CO',
        online: true,
        responseTime: 'Responde en <1h',
      }
    : null;

  return {
    userName,
    initials: dto.user?.initials || 'DP',
    greeting: {
      title: '¡Buenas tardes!',
      dateLabel: `Hoy · ${dto.referenceDate}`,
      streakDays: dto.streak?.currentDays ?? 0,
      streakLabel: `${dto.streak?.currentDays ?? 0} días en racha`,
    },
    siku: {
      message: 'Recomendación diaria basada en tu carga de entrenamiento actual.',
      basis: 'Carga acumulada 7d',
      ctaApply: 'Ver sesión de hoy',
      ctaWhy: 'Ver análisis SIKU',
    },
    stats,
    todaySession,
    trainingLoad: null,
    feed: [],
    week,
    messages: [],
    objectives,
    challenge: null,
    achievements: [],
    devices,
    season: null,
    performance: null,
    coachAthletes: null,
    business: null,
    nextEvent: null,
    community: null,
    devicesSyncLabel: undefined,
    nextSession: null,
    coach,
    recentActivity: [],
    groupHighlight: null,
    challenges: [],
  };
}

export async function getHomeDashboard(): Promise<HomeDashboardResponse> {
  const response = await apiClient.get('home/dashboard').json();

  const mockResult = HomeDashboardResponseSchema.safeParse(response);
  if (mockResult.success) {
    return mockResult.data;
  }

  const backendResult = BackendHomeDashboardDtoSchema.safeParse(response);
  if (backendResult.success) {
    return mapBackendHomeDashboardDtoToResponse(backendResult.data);
  }

  if (
    typeof response === 'object' &&
    response !== null &&
    ('user' in response || 'generatedAtUtc' in response)
  ) {
    return mapBackendHomeDashboardDtoToResponse(
      response as unknown as z.infer<typeof BackendHomeDashboardDtoSchema>,
    );
  }

  return HomeDashboardResponseSchema.parse(response);
}

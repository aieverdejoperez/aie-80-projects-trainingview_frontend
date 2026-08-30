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
    status: z.enum(['pending', 'finished', 'skipped', 'in_progress']),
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
    /** Carga de la sesión ("Carga 62") para la columna derecha del widget. */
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
    /**
     * GUID de la disciplina, o `null` si el backend no la manda.
     *
     * Era `z.string().min(1)`, y el mapper cumplía ese mínimo con un `|| "swimming"`:
     * la tarjeta enseñaba «Natación en piscina» —chip, color y pictograma— a quien no
     * había mandado ningún deporte. Un contrato que obliga a un valor obliga a
     * inventárselo cuando no lo hay. `null` deja decir la verdad.
     */
    sport: z.string().min(1).nullable(),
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

/** Sesión programada para la agenda del día. */
export const HomeScheduleSessionSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    timeLabel: z.string(),
    color: z.string(),
    sport: z.string().optional(),
  })
  .strict();
export type HomeScheduleSession = z.infer<typeof HomeScheduleSessionSchema>;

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
    phases: z.array(z.object({ label: z.string(), weight: z.number().positive() }).strict()),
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
    /** Estado de forma resumido: 3 cifras (Forma / Fatiga / Readiness) + etiqueta. */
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

/** Carga de entrenamiento - series tridimensionales (Neuromuscular, Cardiovascular, Metabólico). */
export const HomeTrainingLoadSchema = z
  .object({
    rangeLabel: z.string(),
    neuromuscular: z.array(z.number()),
    cardiovascular: z.array(z.number()),
    metabolic: z.array(z.number()),
    /**
     * LAS CUATRO CIFRAS SON OPCIONALES, y es un hecho medido.
     *
     * El nodo `19681:28273` las escribe como «Forma (CTL)», «Fatiga (ATL)», «Estado
     * (TSB)» y «Ratio agudo/crónico»: los cuatro números del PMC. Ninguno de los cuatro
     * se puede calcular hoy — el DTO del home declara `trainingLoad` como
     * `{"nullable": true}` SIN forma, o sea sin contrato, y `performance/summary` manda
     * `readiness`, que es otra cosa: tres series de carga por sistema.
     *
     * Cuando eran obligatorias, montar la tarjeta exigía rellenarlas — y el mapper lo
     * hacía, con `"0"` de respaldo: cuatro ceros presentados como una medición.
     *
     * Lo que SÍ hay son las tres series, que es el gráfico entero.
     */
    forma: z.string().optional(),
    fatiga: z.string().optional(),
    estado: z.string().optional(),
    estadoTag: z.string().optional(),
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
    /**
     * UMBRAL Y TESTS SON OPCIONALES, Y ESO ES UN HECHO MEDIDO, no una comodidad.
     *
     * El Figma (`19681:28297`) dibuja tres bloques —«Umbral actual (CSS)», «Último test»
     * y «Próximo test»— para los que NO HAY DATO en ninguna parte: barrido sobre
     * `api-spec/app-api.json` el 29-08-2026, cero resultados para `threshold`, `css`,
     * `ftp`, `lastTest` y `nextTest`. Y «Próximo test» además presupone una
     * planificación de tests que el producto no tiene.
     *
     * Cuando eran `z.string()` obligatorios, rellenarlos era la única forma de construir
     * la tarjeta: el contrato empujaba a inventarse tres bloques. Opcionales, la tarjeta
     * pinta lo que hay y calla lo que no.
     *
     * Lo que SÍ existe, y viene de `GET /api/v1/performance/summary`: `zoneDistribution`
     * (`ZoneSliceDto`) y `bestEfforts` (`BestEffortDto`).
     */
    thresholdLabel: z.string().optional(),
    thresholdValue: z.string().optional(),
    thresholdDelta: z.string().optional(),
    lastTestLabel: z.string().optional(),
    lastTestValue: z.string().optional(),
    lastTestDetail: z.string().optional(),
    nextTestLabel: z.string().optional(),
    nextTestValue: z.string().optional(),
    nextTestDetail: z.string().optional(),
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
            /** Lo que se LEE dentro del segmento: «Z1 38 %», como el Figma. */
            label: z.string(),
            /**
             * El nombre completo de la zona («Z1 · Easy»), para el `title`.
             *
             * Va aparte del rótulo porque no caben en el mismo sitio: un segmento
             * puede medir el 3 % del ancho y catorce caracteres no entran. Opcional:
             * si el backend no manda nombre, el `title` cae al número de zona.
             */
            name: z.string().optional(),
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
    /**
     * Mini-onda de 7 días, 0–100. OPCIONAL desde el 29-08-2026.
     *
     * El nodo la dibuja, pero la lista de atletas (`GET athletes`) no trae serie diaria:
     * haría falta `useAthleteWeekQuery` POR ATLETA —una petición por fila— para adornar
     * una tarjeta de resumen. Sin ella la tarjeta sigue diciendo lo que importa (quién se
     * ha pasado de carga y cuánto); con un array inventado diría una forma que nadie ha
     * medido.
     */
    spark: z.array(z.number().min(0).max(100)).min(1).nullish(),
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
          /**
           * DISCIPLINAS entrenadas ese día, tal como las manda el backend: GUID de
           * `SportDiscipline`, NO códigos de deporte ni nombres de icono.
           *
           * Antes aquí había `sportIcon: string` y el mapper escribía `'session'` fijo
           * para los siete días, así que los siete salían con la misma mancuerna —
           * incluidos los días sin sesión. El dato del deporte SÍ viaja en el DTO
           * (`week.days[].sportDisciplineIds`) y lo que faltaba era pasarlo.
           *
           * El glifo se resuelve en la vista y no aquí porque hace falta el catálogo
           * (disciplina → deporte → code → pictograma) y eso son hooks de react-query.
           * Lista vacía = día sin sesión, y entonces no se pinta icono.
           */
          sportDisciplineIds: z.array(z.string()),
        })
        .strict(),
    ),
    /**
     * LA PROXIMA SESION PUEDE NO EXISTIR, y el contrato tiene que poder decirlo.
     *
     * Eran `z.string()` obligatorios, asi que el mapper no tenia mas remedio que
     * inventarse «Próxima» y «Sesión» para cualquier semana: la fila se pintaba siempre
     * y era pulsable aunque no hubiera nada detras. `null` es la unica forma de que la
     * tarjeta pueda NO pintar esa fila.
     */
    nextLabel: z.string().nullable(),
    nextTitle: z.string().nullable(),
    /** Disciplina de esa sesion, para pintar su pictograma en vez de uno fijo. */
    nextDisciplineId: z.string().nullable().optional(),
    /**
     * MINUTOS entrenados por día, crudos. No es un porcentaje.
     *
     * Se llamaba `volume` y venía topado a 0–100 como si lo fuera: el mapper metía
     * `Math.min(100, durationMinutes)`, así que 90 y 100 minutos pintaban la misma
     * barra y 180 también. La normalización a altura de barra es cosa de quien
     * pinta (se divide por el pico de la semana), no del contrato.
     *
     * Sin techo superior: una semana puede pasar de 100 minutos en un día y el
     * `.parse()` no puede tumbar el home por eso.
     */
    volumeMinutes: z.array(z.number().min(0)),
    sessions: z.string(),
    time: z.string(),
    /**
     * TERCERA CIFRA DEL RESUMEN, y se llama por lo que ES.
     *
     * Se llamaba `load` y contenia `distanceMeters / 1000` con un « km» detras, o sea
     * DISTANCIA rotulada como «Carga». El dato era correcto; el nombre y el rotulo
     * mentian, y en una tarjeta cuya razon de ser es leerse de un vistazo eso es peor
     * que no poner nada.
     *
     * La carga semanal NO viaja en el DTO del home: `week` trae `activities`,
     * `plannedActivities`, `completedActivities`, `durationMinutes`, `distanceMeters`
     * y `sportDisciplineIds`, y nada mas. Anotado en §3 del plan. Mientras no exista,
     * la columna dice la distancia, que es el dato que si esta.
     */
    distance: z.string(),
    /**
     * Cumplimiento del plan semanal en %, o `null` cuando NO HABÍA NADA PLANIFICADO.
     *
     * `null` no es 0: el backend lo manda a propósito para distinguir "no cumpliste
     * nada" de "no había plan que cumplir" (`GetTrainingOverview.cs`). El mapper lo
     * convertía en 0 con un `|| 0` y la tarjeta anunciaba «0% del plan» a quien no
     * tenía plan. Con `null` no se pinta ni el anillo ni el porcentaje.
     *
     * Sigue siendo entero: el backend manda un decimal de 1 decimal (33.3) y el
     * mapper redondea, igual que ya hacía con el `adherencePct` del periodo.
     */
    planPct: z.number().int().min(0).max(100).nullable(),
    /** Tendencia a la derecha de la fila de cumplimiento ("▲ Carga +12% vs sem. ant."). */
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
    todaySchedule: z.array(HomeScheduleSessionSchema).default([]),
    referenceDate: z.string().optional(),
    season: HomeSeasonSchema.nullable(),
    /**
     * Series Carga Crónica/Fatiga Aguda. Ya NO se pinta en la home (el bloque "Carga de entrenamiento"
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

import { mapHomeDashboard } from '../mappers/dashboard.mapper';

export async function getHomeDashboard(): Promise<HomeDashboardResponse> {
  const response = await apiClient.get('home/dashboard').json();
  // El backend devuelve HomeDashboardDto (mapeado en mapHomeDashboard)
  const mapped = mapHomeDashboard(response as Parameters<typeof mapHomeDashboard>[0]);
  return HomeDashboardResponseSchema.parse(mapped);
}

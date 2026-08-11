// API contract — MIS COACHES (R014 · quién me entrena y qué ve de mí).
//
// ⚠️ FRONTEND-FIRST (TV-699) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de relación atleta↔coach. Por tanto este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (my-coaches.handlers.ts + fixtures/my-coaches.json) ES la
// spec; los schemas hacen strict-match a él. Rutas previstas (el prefijo /api/v1 lo
// añade apiClient):
//   GET    planning/my-coaches                     → { coaches, requests }
//   POST   planning/my-coaches/invitations         → Coach (relationship: invited)
//   POST   planning/my-coaches/invitations/{id}/resend → { invitedAtUtc, expiresAtUtc }
//   POST   planning/my-coaches/requests/{id}/decision  → { id, status }
//   PATCH  planning/my-coaches/{id}/access         → Coach
//   DELETE planning/my-coaches/{id}                → 204
//
// QUÉ MODELA Y POR QUÉ (v1 — antes esto era sólo nombre + estado + códigos crudos):
//
//  · `access` — QUÉ VE DE MÍ cada coach. Es el campo con más peso de la pantalla:
//    ceder tu plan es una cosa y ceder tu salud es otra, y hoy el atleta no tiene
//    dónde verlo ni dónde retirarlo. Sin esto "Mis Coaches" es una agenda, no un
//    panel de control.
//  · `sportLabels` — el nombre YA TRADUCIDO por el catálogo, junto al `code` que
//    sólo se usa para color y pictograma. Mismo criterio que AthleteRequest en la
//    feature de atletas: el `code` ("cycling-road") no se enseña nunca.
//  · `requests` — solicitudes ENTRANTES de coaches que quieren entrenarme. Es la
//    única acción de la pantalla que no puede vivir en ningún otro sitio: si no se
//    aceptan aquí, no se aceptan.
//  · `invitedAtUtc` / `expiresAtUtc` — una invitación sin fecha de caducidad no se
//    puede gestionar: no se sabe si reenviarla o si ya no sirve.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3):
// response schema `.strict()`, casing único camelCase end-to-end. Los `.optional()`
// reflejan campos genuinamente ausentes según el estado de la relación (una
// invitación pendiente no tiene `since`; una relación viva no tiene `endedAtUtc`).

import { apiClient } from '@/lib/api/client';
import { ProfessionalKindSchema } from '@/shared/people';
import { AccessScopeSchema } from '@/shared/permissions';
import { z } from 'zod';

// ─── Enum del estado de la relación atleta↔coach ───────────────────
export const CoachRelationshipSchema = z.enum(['active', 'invited', 'past']);
export type CoachRelationship = z.infer<typeof CoachRelationshipSchema>;

// ─── Qué ve de mí este coach ───────────────────────────────────────
// Cuatro permisos separados y no un booleano "tiene acceso": son cuatro decisiones
// distintas. El caso real que lo obliga: el coach de fuerza necesita el plan pero no
// tiene por qué ver el peso ni el sueño.
export const CoachAccessSchema = z
  .object({
    /** Plan de la temporada: ve y edita las sesiones que te programa. */
    plan: z.boolean(),
    /** Actividades completadas y sus métricas de ejecución. */
    activities: z.boolean(),
    /** Wellness: sueño, peso, fatiga, lesiones. El más sensible de los cuatro. */
    health: z.boolean(),
    /** Umbrales y curvas de rendimiento (FTP, ritmos, CSS). */
    metrics: z.boolean(),
  })
  .strict();
export type CoachAccess = z.infer<typeof CoachAccessSchema>;

/** Claves de `access`, para pintar la lista de permisos sin escribirla a mano. */
export const COACH_ACCESS_KEYS = ['plan', 'activities', 'metrics', 'health'] as const;
export type CoachAccessKey = (typeof COACH_ACCESS_KEYS)[number];

/**
 * A QUÉ se invita al coach. Mismo vocabulario que `RequestTarget` de la feature de
 * atletas —`kind` + el id de aquello a lo que se entra— aplicado a este lado: allí el
 * contenedor es un grupo, aquí es una temporada.
 *
 * POR QUÉ HACÍA FALTA. Se invitaba a un coach indicando deportes, permisos y un mensaje,
 * y la persona invitada NO QUEDABA LIGADA A NADA: al aceptar no había dónde caer. Un
 * atleta con tres temporadas —la de triatlón, la de fuerza, la del año pasado— no podía
 * decir cuál iba a entrenar ese coach, y el coach al entrar no sabía qué mirar.
 *
 *  · `coaching` — todo mi entrenamiento: las temporadas de ahora y las que vengan. Es lo
 *    que se quiere con el entrenador principal.
 *  · `season`   — UNA temporada concreta. Es lo que se quiere con el preparador de
 *    fuerza o con quien entra sólo para un bloque.
 *
 * `seasonName` viaja además del id para que la confirmación y la lista de invitaciones
 * pendientes puedan decir a qué invitaste sin volver a pedir la lista de temporadas.
 */
export const CoachInvitationTargetSchema = z
  .object({
    kind: z.enum(['coaching', 'season']),
    /** Obligatorio cuando `kind` es `season`; ignorado si no. */
    seasonId: z.string().min(1).nullable().default(null),
    seasonName: z.string().min(1).nullable().default(null),
  })
  .strict()
  .refine((target) => target.kind !== 'season' || Boolean(target.seasonId), {
    message: 'Una invitación a una temporada tiene que decir a qué temporada',
    path: ['seasonId'],
  });
export type CoachInvitationTarget = z.infer<typeof CoachInvitationTargetSchema>;

// ─── Coach del atleta ──────────────────────────────────────────────
export const CoachSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** URL del avatar (opcional: puede no tener foto). */
    avatarUrl: z.string().url().nullable().optional(),
    /** Códigos del catálogo deportivo. Sólo para color y pictograma. */
    sports: z.array(z.string()),
    /** Nombres ya traducidos por el catálogo: el `code` no se enseña. */
    sportLabels: z.array(z.string()),
    /**
     * QUÉ ES esta persona, del vocabulario cerrado de `shared/people`. Es lo que permite
     * agrupar, filtrar y contestar «¿a quién llamo para esto?» — cosas que `role`, texto
     * libre, no permite. `.optional()` porque las relaciones antiguas no lo declaran.
     */
    professionalKind: ProfessionalKindSchema.optional(),
    /** Papel dentro de mi equipo técnico ("Coach principal", "Fuerza"). */
    role: z.string().nullable().optional(),
    /** Estado de la relación con este coach. */
    relationship: CoachRelationshipSchema,
    /** Qué ve de mí. Una invitación pendiente ya lleva el acceso que se le ofrece. */
    access: CoachAccessSchema,
    /** Sesiones que me ha planificado en esta temporada. */
    sessionsPlanned: z.number().int().nonnegative(),
    /** Fecha de inicio de la relación, ISO 8601 en UTC (offset Z). */
    since: z.string().datetime({ offset: true }).optional(),
    /** Última vez que tocó mi plan. Ausente si aún no lo ha tocado. */
    lastActivityAtUtc: z.string().datetime({ offset: true }).optional(),
    /** Fin de la relación. Sólo en `past`. */
    endedAtUtc: z.string().datetime({ offset: true }).optional(),
    /** Envío de la invitación. Sólo en `invited`. */
    invitedAtUtc: z.string().datetime({ offset: true }).optional(),
    /** Caducidad de la invitación. Sólo en `invited`. */
    expiresAtUtc: z.string().datetime({ offset: true }).optional(),
    /** Correo al que se envió la invitación. Sólo en `invited`. */
    email: z.string().email().optional(),
    /**
     * A qué se le invitó (o qué entrena). `.optional()` para que las relaciones antiguas
     * del backend sigan parseando; cuando falta, la pantalla dice "todo mi entrenamiento",
     * que es lo que significaba no declarar nada.
     */
    target: CoachInvitationTargetSchema.optional(),
  })
  .strict();
export type Coach = z.infer<typeof CoachSchema>;

// ─── Solicitud ENTRANTE: un coach quiere entrenarme ────────────────
export const CoachRequestSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),
    sports: z.array(z.string()),
    sportLabels: z.array(z.string()),
    createdAtUtc: z.string().datetime({ offset: true }),
    /** Nota que escribió el coach. Es lo que más se lee antes de decidir. */
    message: z.string().nullable(),
    /** A cuántos atletas entrena ya. Señal de si esto es su oficio. */
    athleteCount: z.number().int().nonnegative(),
    /** Contactos en común: lo que convierte a un desconocido en alguien fiable. */
    mutualCount: z.number().int().nonnegative(),
    /** Ciudad, para saber si puede verte en persona. */
    city: z.string().nullable(),
    /**
     * QUÉ ACCESO PIDE. Es el hueco más grave que había en esta pantalla: aceptar la
     * solicitud de un coach le daba acceso a tu plan y a tus actividades sin que en
     * ningún momento se dijera qué se estaba concediendo — el mock lo fijaba a mano en
     * `{plan, activities}` y la interfaz no lo mencionaba.
     *
     * Ahora la solicitud DECLARA lo que pide y la pantalla lo enseña junto al botón de
     * aceptar, que es donde se consiente. Lo que se acepta es esto, ni más ni menos: el
     * servidor crea la concesión con exactamente estos ámbitos (`origin: 'request'`).
     *
     * `.default([])` = "no pide nada", que es la suposición segura para las solicitudes
     * que el backend antiguo no marque.
     */
    requestedScopes: z.array(AccessScopeSchema).default([]),
    /**
     * Caducidad de la solicitud. `null` = no caduca — y hoy NINGUNA caduca, que es
     * justamente lo que este campo permite empezar a arreglar.
     */
    expiresAtUtc: z.string().datetime({ offset: true }).nullable().default(null),
  })
  .strict();
export type CoachRequest = z.infer<typeof CoachRequestSchema>;

export const MyCoachesResponseSchema = z
  .object({
    coaches: z.array(CoachSchema),
    /** Solicitudes entrantes pendientes de decisión. */
    requests: z.array(CoachRequestSchema),
  })
  .strict();
export type MyCoachesResponse = z.infer<typeof MyCoachesResponseSchema>;

/** GET planning/my-coaches → coaches del atleta y solicitudes entrantes. */
export async function getMyCoaches(): Promise<MyCoachesResponse> {
  const response = await apiClient.get('planning/my-coaches').json();
  return MyCoachesResponseSchema.parse(response);
}

// ─── Mutaciones ────────────────────────────────────────────────────

export const InviteCoachRequestSchema = z
  .object({
    email: z.string().email(),
    /**
     * QUÉ ES la persona que invito. Obligatorio: es lo primero que se pregunta porque
     * cambia el resto del formulario, y sin ello todo el que entra por aquí llega sin
     * papel y hay que adivinarlo después.
     */
    professionalKind: ProfessionalKindSchema,
    /**
     * Disciplinas que le pido que entrene.
     *
     * YA NO ES `min(1)`. Lo era, y por eso **un nutricionista no se podía dar de alta**:
     * había que elegirle un deporte cualquiera para que el formulario dejara enviar, y
     * esa mentira quedaba guardada. Quién entrena y quién no lo dice `trainsSports()`
     * (`shared/people`); a quien no entrena no se le pregunta y viaja vacío.
     */
    sports: z.array(z.string()),
    /** DÓNDE aterriza al aceptar. Ver `CoachInvitationTargetSchema`. */
    target: CoachInvitationTargetSchema,
    /**
     * Acceso que se le concede de entrada; luego se ajusta desde la ficha.
     *
     * ⚠️ BACKEND: aceptar la invitación es el momento en que se OTORGA. El servidor debe
     * crear entonces la concesión correspondiente (`POST access/grants` con
     * `origin: 'invitation'`, `originRef` = id de esta invitación y `scopes` = estos
     * cuatro booleanos traducidos al vocabulario de `shared/permissions`), y ligarla al
     * `target`: con `kind: 'season'` el acceso al plan alcanza SÓLO esa temporada.
     * Sin eso, "Plan" concede el plan de todas y el selector de destino es decorativo.
     */
    access: CoachAccessSchema,
    message: z.string().optional(),
  })
  .strict();
export type InviteCoachRequest = z.infer<typeof InviteCoachRequestSchema>;

/** POST planning/my-coaches/invitations → el coach invitado, ya en la lista. */
export async function inviteCoach(body: InviteCoachRequest): Promise<Coach> {
  const response = await apiClient
    .post('planning/my-coaches/invitations', { json: InviteCoachRequestSchema.parse(body) })
    .json();
  return CoachSchema.parse(response);
}

export const ResendInviteResponseSchema = z
  .object({
    invitedAtUtc: z.string().datetime({ offset: true }),
    expiresAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type ResendInviteResponse = z.infer<typeof ResendInviteResponseSchema>;

/** POST planning/my-coaches/invitations/{id}/resend → nuevas fechas de la invitación. */
export async function resendCoachInvite(coachId: string): Promise<ResendInviteResponse> {
  const response = await apiClient.post(`planning/my-coaches/invitations/${coachId}/resend`).json();
  return ResendInviteResponseSchema.parse(response);
}

export const CoachRequestDecisionSchema = z.enum(['accept', 'reject']);
export type CoachRequestDecision = z.infer<typeof CoachRequestDecisionSchema>;

export const CoachRequestResultSchema = z
  .object({
    id: z.string().min(1),
    status: z.enum(['accepted', 'rejected']),
    /** Si se acepta, el coach que pasa a la lista. */
    coach: CoachSchema.optional(),
  })
  .strict();
export type CoachRequestResult = z.infer<typeof CoachRequestResultSchema>;

/** POST planning/my-coaches/requests/{id}/decision → solicitud resuelta. */
export async function decideCoachRequest(
  requestId: string,
  decision: CoachRequestDecision,
): Promise<CoachRequestResult> {
  const response = await apiClient
    .post(`planning/my-coaches/requests/${requestId}/decision`, {
      json: { decision: CoachRequestDecisionSchema.parse(decision) },
    })
    .json();
  return CoachRequestResultSchema.parse(response);
}

/** PATCH planning/my-coaches/{id}/access → el coach con su acceso actualizado. */
export async function updateCoachAccess(coachId: string, access: CoachAccess): Promise<Coach> {
  const response = await apiClient
    .patch(`planning/my-coaches/${coachId}/access`, { json: CoachAccessSchema.parse(access) })
    .json();
  return CoachSchema.parse(response);
}

/**
 * DELETE planning/my-coaches/{id} → 204.
 * Sirve para las dos salidas: cancelar una invitación pendiente y terminar una
 * relación viva. Es la misma operación —"este coach deja de tener acceso a mí"— y
 * partirla en dos endpoints sólo obligaría a la pantalla a elegir cuál llamar.
 */
export async function endCoachRelationship(coachId: string): Promise<void> {
  await apiClient.delete(`planning/my-coaches/${coachId}`);
}

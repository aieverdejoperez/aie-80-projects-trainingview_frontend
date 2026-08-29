// API contract — ATLETAS (R0xx · roster del entrenador: todos, grupos y solicitudes).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint de roster: no hay `/athletes` en
// `api-spec/app-api.json`. Este contrato es la SPEC EJECUTABLE que el FE espera y que
// el backend implementará después; el mock (`athletes.handlers.ts` + `fixtures/`) ES la
// spec y los schemas hacen strict-match contra él. Rutas previstas (el prefijo
// `/api/v1` lo pone `apiClient`):
//   GET athletes            → { athletes: AthleteSummary[], stats: RosterStats }
//   GET athletes/{id}       → AthleteDetail
//   GET athletes/groups     → { groups: AthleteGroup[] }
//   GET athletes/groups/{id}→ AthleteGroupDetail
//   GET athletes/requests   → { incoming: AthleteRequest[], sent: AthleteRequest[] }
//   PATCH athletes/groups/{id} → AthleteGroupDetail (ajustes del grupo)
//
// Decisiones de forma que NO son cosméticas:
//
// 1. LISTA y DETALLE son dos endpoints, no uno gordo. La pantalla es maestro-detalle:
//    la lista se pide una vez y el detalle solo del atleta seleccionado. Meter los
//    pagos y la carga diaria de los 37 atletas en la respuesta de la lista es traerse
//    un informe entero para pintar ocho tarjetas.
//
// 2. `stats` viaja en la respuesta de la lista y NO se calcula sumando el array. La
//    lista se paginará algún día y entonces los totales dejarían de cuadrar. En el
//    Figma esto ya está roto: la cabecera dice "24 atletas activos" y la tira de
//    debajo dice "Total 37 · Activos 32". Con `stats` del servidor hay una sola cifra.
//
// 3. `sport` es `string`, no un enum. El catálogo deportivo es abierto y lo sirve
//    `shared/sports-catalog`; un enum cerrado aquí tira el parseo del roster entero
//    en cuanto alguien da de alta una disciplina nueva en el back-office.
//
// 4. Los importes van en CÉNTIMOS enteros (`priceCents`, `amountCents`). Los euros con
//    decimales en coma flotante acaban en 179,99999 en cuanto se suman tres cuotas.
//
// ENDURECIDO strict-by-default (patrón my-team.contract.ts / profile.contract.ts):
// todos los objetos `.strict()`, camelCase end-to-end, fechas ISO 8601 con offset.

import { apiClient } from '@/lib/api/client';
import { AccessScopeSchema } from '@/shared/permissions';
import { HTTPError } from 'ky';
import { z } from 'zod';

// ─── Enums del dominio ──────────────────────────────────────────────
/**
 * Estado del atleta dentro del roster. Es un estado de SEGUIMIENTO, no de cuenta:
 * `paused` es "el entrenador ha parado su plan", no "el usuario está desactivado".
 */
export const AthleteStatusSchema = z.enum(['active', 'risk', 'resting', 'paused']);
export type AthleteStatus = z.infer<typeof AthleteStatusSchema>;

export const PaymentStatusSchema = z.enum(['paid', 'pending', 'failed']);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const GroupVisibilitySchema = z.enum(['public', 'private']);
export type GroupVisibility = z.infer<typeof GroupVisibilitySchema>;

/** Relación del entrenador con el grupo: la que decide si el botón dice Gestionar o Unirme. */
export const GroupMembershipSchema = z.enum(['owner', 'member', 'none']);
export type GroupMembership = z.infer<typeof GroupMembershipSchema>;

export const AthleteLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);
export type AthleteLevel = z.infer<typeof AthleteLevelSchema>;

export const RequestStatusSchema = z.enum(['pending', 'accepted', 'rejected']);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

/**
 * Temporada activa del atleta. Es lo que convierte la ficha en algo con lo que se puede
 * ENTRENAR a alguien: sin fase, sin semana y sin objetivo, el detalle solo dice cuánto
 * paga y cuánto ha nadado.
 *
 * `null` es legítimo y frecuente: un atleta puede estar dado de alta sin temporada
 * planificada todavía, y entonces la acción que toca es crearla, no esconder el bloque.
 *
 * VIAJA EN EL RESUMEN, no sólo en el detalle, y por eso está declarada aquí arriba.
 * La razón es que sin la FASE no se puede juzgar la fila: un −12 % de carga en Base no
 * significa lo mismo que en Pico a tres semanas de la competición objetivo. La lista
 * enseñaba la desviación y escondía lo único que la interpreta, así que para saber si
 * había que hacer algo tocaba desplegar atleta por atleta.
 *
 * ⚠️ BACKEND: `GET athletes` debe mandarla ya resuelta por atleta. Es un JOIN barato
 * (una temporada activa por persona) y evita 24 peticiones de detalle para pintar una
 * lista. `null` cuando no hay temporada activa — no un objeto con ceros.
 */
export const AthleteSeasonSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Fase del macrociclo en curso ("Base", "Construcción"…). */
    phase: z.string().min(1),
    weekIndex: z.number().int().positive(),
    weekCount: z.number().int().positive(),
    /** Competición objetivo, si la hay declarada. */
    targetEventName: z.string().nullable(),
    targetEventDateUtc: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();
export type AthleteSeason = z.infer<typeof AthleteSeasonSchema>;

// ─── Atleta (fila de la lista) ──────────────────────────────────────
export const AthleteSummarySchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    /** Handle público, sin la arroba. */
    handle: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    /** `code` del catálogo deportivo (shared/sports-catalog). Nunca un enum cerrado. */
    sport: z.string().min(1),
    status: AthleteStatusSchema,
    /** Carga (Carga) de los últimos 7 días. */
    weeklyLoad: z.number().int().nonnegative(),
    /** Carga que el plan preveía para esos 7 días: da escala a `weeklyLoad`. */
    plannedLoad: z.number().int().positive(),
    /** Sesiones completadas sobre planificadas, en las últimas 4 semanas. */
    completedSessions: z.number().int().nonnegative(),
    plannedSessions: z.number().int().positive(),
    planName: z.string().min(1),
    planPriceCents: z.number().int().nonnegative(),
    /** Próxima sesión programada, o `null` si no tiene ninguna. */
    nextSessionAtUtc: z.string().datetime({ offset: true }).nullable(),
    /**
     * Nota que SIKU pone a la adherencia del atleta. `null` cuando no hay datos
     * suficientes: se pinta vacío, nunca un guion de relleno.
     */
    sikuGrade: z.string().nullable(),
    /** Cuota vencida sin cobrar. */
    paymentOverdue: z.boolean(),
    /** Temporada activa, o `null`. Ver `AthleteSeasonSchema`: la fila la necesita. */
    season: AthleteSeasonSchema.nullable(),
  })
  .strict();
export type AthleteSummary = z.infer<typeof AthleteSummarySchema>;

/** Totales del roster. Vienen del servidor: no se calculan sumando la página actual. */
export const RosterStatsSchema = z
  .object({
    total: z.number().int().nonnegative(),
    active: z.number().int().nonnegative(),
    atRisk: z.number().int().nonnegative(),
    pendingPayment: z.number().int().nonnegative(),
    pendingPaymentCents: z.number().int().nonnegative(),
    newThisMonth: z.number().int(),
  })
  .strict();
export type RosterStats = z.infer<typeof RosterStatsSchema>;

export const AthleteListResponseSchema = z
  .object({ athletes: z.array(AthleteSummarySchema), stats: RosterStatsSchema })
  .strict();
export type AthleteListResponse = z.infer<typeof AthleteListResponseSchema>;

// ─── Atleta (panel de detalle) ──────────────────────────────────────
export const AthletePaymentSchema = z
  .object({
    id: z.string().min(1),
    dateUtc: z.string().datetime({ offset: true }),
    amountCents: z.number().int().nonnegative(),
    status: PaymentStatusSchema,
  })
  .strict();
export type AthletePayment = z.infer<typeof AthletePaymentSchema>;

export const AthleteUpcomingSessionSchema = z
  .object({
    id: z.string().min(1),
    startsAtUtc: z.string().datetime({ offset: true }),
    title: z.string().min(1),
    durationMin: z.number().int().positive(),
  })
  .strict();
export type AthleteUpcomingSession = z.infer<typeof AthleteUpcomingSessionSchema>;

export const AthleteDetailSchema = AthleteSummarySchema.extend({
  /**
   * Cliente de la CARTERA (`business/clients`) que corresponde a este atleta, o `null`
   * si todavía no se le ha dado de alta como cliente (un atleta de prueba, o alguien a
   * quien entrenas gratis).
   *
   * POR QUÉ ESTE CAMPO Y NO UNA LISTA DE FACTURAS AQUÍ. La ficha ya enseña los últimos
   * cobros (`payments`), que es contexto; sus FACTURAS —documentos con número, base,
   * IVA y retención— son de Facturación y no se duplican en el roster. Lo único que
   * hace falta desde aquí es poder ABRIR Facturación filtrada por esta persona, y para
   * eso basta el id del cliente. Ver `invoicesHref` en `lib/athlete-links.ts`.
   *
   * Es también la única forma de cruzar las dos mitades del producto sin que una
   * feature importe de otra (regla B1): el enlace es una URL, no un import.
   *
   * ⚠️ BACKEND: hoy `GET athletes/{id}` no existe y el AppApi tampoco expone
   * `business/clients`. Cuando existan, la relación atleta↔cliente la resuelve el
   * servidor: el frontend NO puede cruzarlos por nombre (hay dos Marc Ferrer).
   */
  clientId: z.string().min(1).nullable(),
  monthlySessions: z.number().int().nonnegative(),
  streakDays: z.number().int().nonnegative(),
  /** Ingresos acumulados de este atleta, en céntimos. */
  revenueTotalCents: z.number().int().nonnegative(),
  planFocus: z.string().min(1),
  customerSinceUtc: z.string().datetime({ offset: true }),
  payments: z.array(AthletePaymentSchema),
  upcomingSessions: z.array(AthleteUpcomingSessionSchema),
  /**
   * Carga diaria de los últimos 7 días, de lunes a domingo. Longitud fija 7: un array
   * corto obligaría a la vista a adivinar qué día falta.
   */
  last7dLoad: z.array(z.number().int().nonnegative()).length(7),
}).strict();
export type AthleteDetail = z.infer<typeof AthleteDetailSchema>;

// ─── Grupos ─────────────────────────────────────────────────────────
export const AthleteGroupSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: z.string().min(1),
    /** Nombre del deporte ya traducido por el catálogo: el `code` no se enseña. */
    sportLabel: z.string().min(1),
    visibility: GroupVisibilitySchema,
    membership: GroupMembershipSchema,
    memberCount: z.number().int().nonnegative(),
    lastActivityAtUtc: z.string().datetime({ offset: true }),
    /** Iniciales de los primeros miembros, para la pila de avatares. */
    previewInitials: z.array(z.string().min(1).max(3)),
  })
  .strict();
export type AthleteGroup = z.infer<typeof AthleteGroupSchema>;

// ─── Detalle de grupo ───────────────────────────────────────────────
/** Papel dentro del grupo. Decide qué puede hacer el usuario, no solo qué se pinta. */
export const GroupMemberRoleSchema = z.enum(['owner', 'coach', 'member']);
export type GroupMemberRole = z.infer<typeof GroupMemberRoleSchema>;

export const GroupMemberSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    role: GroupMemberRoleSchema,
    /**
     * `id` del atleta en TU roster cuando esta persona además entrena contigo, `null`
     * cuando solo comparte grupo. Es lo que decide si desde el grupo se puede abrir su
     * ficha o no: sin este campo la vista tendría que cruzar el roster por NOMBRE, que
     * es exactamente como se acaba abriendo la ficha del Marc equivocado.
     */
    athleteId: z.string().min(1).nullable(),
    /** `code` del catálogo deportivo: un grupo de triatlón tiene gente de tres deportes. */
    sport: z.string().min(1),
    /** Sesiones completadas sobre planificadas en las últimas 4 semanas. */
    completedSessions: z.number().int().nonnegative(),
    plannedSessions: z.number().int().positive(),
    /** Volumen de la semana en la unidad del grupo (km, m o minutos). */
    weeklyVolume: z.number().nonnegative(),
    /**
     * Carga real y planificada (Carga) de los últimos 7 días. Mismo par que el roster:
     * es lo que permite que la ficha desplegada de un miembro se lea igual que la de un
     * atleta, con la misma barra y los mismos umbrales.
     */
    weeklyLoad: z.number().int().nonnegative(),
    plannedLoad: z.number().int().positive(),
    /** Próxima sesión programada, o `null` si no tiene ninguna. */
    nextSessionAtUtc: z.string().datetime({ offset: true }).nullable(),
    /** Volumen por día, de lunes a domingo. Longitud fija 7 (ver `last7dLoad`). */
    last7dVolume: z.array(z.number().nonnegative()).length(7),
    joinedAtUtc: z.string().datetime({ offset: true }),
    lastActivityAtUtc: z.string().datetime({ offset: true }).nullable(),
  })
  .strict();
export type GroupMember = z.infer<typeof GroupMemberSchema>;

export const AthleteGroupDetailSchema = AthleteGroupSchema.extend({
  description: z.string().nullable(),
  /** Unidad en la que se mide el volumen del grupo: "km", "m", "min"… */
  volumeUnit: z.string().min(1),
  members: z.array(GroupMemberSchema),
  /** Actividades registradas por el grupo en los últimos 7 días. */
  weeklyActivityCount: z.number().int().nonnegative(),
}).strict();
export type AthleteGroupDetail = z.infer<typeof AthleteGroupDetailSchema>;

export const AthleteGroupsResponseSchema = z
  .object({
    groups: z.array(AthleteGroupSchema),
    totalMembers: z.number().int().nonnegative(),
  })
  .strict();
export type AthleteGroupsResponse = z.infer<typeof AthleteGroupsResponseSchema>;

// ─── Solicitudes ────────────────────────────────────────────────────
/**
 * Persona en común entre quien solicita y quien recibe. Se manda ya resuelta (nombre
 * e iniciales) para que la vista no tenga que cruzar el roster para pintar 4 avatares.
 */
export const MutualContactSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    initials: z.string().min(1).max(3),
    avatarUrl: z.string().url().nullable().default(null),
    /** Dónde coincidís: "Club Running Madrid", "Tus atletas". */
    contextLabel: z.string().nullable().default(null),
  })
  .strict();
export type MutualContact = z.infer<typeof MutualContactSchema>;

/** Destino de una solicitud: a qué quiere unirse (o a qué le has invitado). */
export const RequestTargetSchema = z
  .object({
    kind: z.enum(['coaching', 'group']),
    /** Sólo en `group`: permite abrir el grupo y ver quién hay dentro. */
    groupId: z.string().min(1).nullable().default(null),
    groupName: z.string().min(1).nullable().default(null),
    /** Cuánta gente hay ya dentro. Contexto para decidir. */
    memberCount: z.number().int().nonnegative().nullable().default(null),
  })
  .strict();
export type RequestTarget = z.infer<typeof RequestTargetSchema>;

export const AthleteRequestSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable(),
    sport: z.string().min(1),
    /** Nombre del deporte ya traducido por el catálogo: el `code` no se enseña. */
    sportLabel: z.string().min(1),
    createdAtUtc: z.string().datetime({ offset: true }),
    status: RequestStatusSchema,
    /** Objetivo declarado por el deportista. `null` si no lo puso. */
    goal: z.string().nullable(),
    level: AthleteLevelSchema.nullable(),
    city: z.string().nullable(),
    /** Contactos en común. Es la señal que más pesa al aceptar a un desconocido. */
    mutualCount: z.number().int().nonnegative(),
    /**
     * A QUÉ se quiere unir. Sin esto la solicitud es "alguien quiere algo" y el
     * entrenador con tres grupos no sabe qué está aceptando.
     *
     * `coaching` = entrenamiento directo contigo · `group` = uno de tus grupos.
     */
    target: RequestTargetSchema,
    /** Nota que escribió la persona. Es lo que más se lee antes de decidir. */
    message: z.string().nullable(),
    /**
     * QUIÉNES tenéis en común, no sólo cuántos. Una lista corta (el servidor manda
     * como mucho 4-5); `mutualCount` sigue siendo el total. Ver caras conocidas es
     * lo que convierte un desconocido en alguien a quien aceptar.
     */
    mutuals: z.array(MutualContactSchema).default([]),
    /** Señal de actividad ya formateada: "12 actividades · últimos 30 días". */
    activityLabel: z.string().nullable().default(null),
    /**
     * QUÉ ACCESO SE CONCEDE AL ACEPTAR. Es lo que faltaba: hasta ahora aceptar una
     * solicitud te dejaba dentro del roster de alguien sin que en ningún momento se
     * dijera qué iba a poder ver de ti. Se pinta junto al botón de aceptar, porque
     * aceptar ES el consentimiento.
     *
     * Al aceptar, el servidor crea la concesión correspondiente (`POST access/grants`,
     * `origin: 'request'` o `'invitation'`, `originRef` = el id de esta solicitud) y a
     * partir de ahí se puede recortar o retirar desde la pantalla de permisos.
     *
     * `.default([])` para que las solicitudes antiguas del backend sigan parseando: una
     * lista vacía significa "no pide nada", que es más seguro que suponer.
     */
    requestedScopes: z.array(AccessScopeSchema).default([]),
    /**
     * Caducidad de la solicitud/invitación. `null` = no caduca.
     *
     * Se declara aunque hoy no lo mande nadie porque el hecho de que HOY NO CADUQUEN es
     * justamente el problema: una invitación pendiente desde hace ocho meses sigue siendo
     * una puerta abierta, y sin el campo la pantalla ni siquiera puede decirlo.
     */
    expiresAtUtc: z.string().datetime({ offset: true }).nullable().default(null),
  })
  .strict();
export type AthleteRequest = z.infer<typeof AthleteRequestSchema>;

export const AthleteRequestsResponseSchema = z
  .object({
    /** Peticiones de deportistas que quieren entrenar contigo. */
    incoming: z.array(AthleteRequestSchema),
    /** Invitaciones que has mandado tú y siguen sin contestar. */
    sent: z.array(AthleteRequestSchema),
  })
  .strict();
export type AthleteRequestsResponse = z.infer<typeof AthleteRequestsResponseSchema>;

// ─── Lecturas ───────────────────────────────────────────────────────
export async function getAthletes(): Promise<AthleteListResponse> {
  try {
    const response = await apiClient.get('athletes').json();
    return AthleteListResponseSchema.parse(response);
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 404) {
      return {
        athletes: [],
        stats: {
          total: 0,
          active: 0,
          atRisk: 0,
          pendingPayment: 0,
          pendingPaymentCents: 0,
          newThisMonth: 0,
        },
      };
    }
    throw error;
  }
}

export async function getAthleteDetail(athleteId: string): Promise<AthleteDetail> {
  const response = await apiClient.get(`athletes/${athleteId}`).json();
  return AthleteDetailSchema.parse(response);
}

export async function getAthleteGroups(): Promise<AthleteGroupsResponse> {
  try {
    const response = await apiClient.get('athletes/groups').json();
    return AthleteGroupsResponseSchema.parse(response);
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 404) {
      return { groups: [], totalMembers: 0 };
    }
    throw error;
  }
}

export async function getAthleteGroupDetail(groupId: string): Promise<AthleteGroupDetail> {
  const response = await apiClient.get(`athletes/groups/${groupId}`).json();
  return AthleteGroupDetailSchema.parse(response);
}

export async function getAthleteRequests(): Promise<AthleteRequestsResponse> {
  try {
    const response = await apiClient.get('athletes/requests').json();
    return AthleteRequestsResponseSchema.parse(response);
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 404) {
      return { incoming: [], sent: [] };
    }
    throw error;
  }
}

// ─── Escrituras ─────────────────────────────────────────────────────
export const RequestDecisionSchema = z.object({ decision: z.enum(['accept', 'reject']) }).strict();
export type RequestDecision = z.infer<typeof RequestDecisionSchema>;

/**
 * Cuerpo de `PATCH athletes/groups/{id}` — LOS AJUSTES DEL GRUPO.
 *
 * Existe porque el botón "Ajustes" del detalle de grupo no hacía nada: el contrato de
 * grupos era de sólo lectura, así que un grupo mal nombrado o abierto por error se
 * quedaba así para siempre.
 *
 * PATCH y no PUT, y todos los campos opcionales: la pantalla manda SÓLO lo que ha
 * cambiado. Con un PUT, guardar el nombre obligaría a reenviar la visibilidad, y dos
 * pestañas abiertas se pisarían el ajuste que la otra acaba de tocar.
 *
 * QUÉ NO SE PUEDE CAMBIAR AQUÍ, y no es un olvido:
 *  · `sport` — el deporte define la unidad de volumen del grupo (`volumeUnit`) y las
 *    cifras ya registradas. Cambiarlo convertiría 420 km en 420 m sin avisar a nadie.
 *    Si hace falta, es otra operación (migración), no un campo de un formulario.
 *  · `membership` / `memberCount` — son consecuencia de quién entra y sale, no un
 *    valor que el propietario declare.
 *
 * `description` es `nullable`: vaciar la descripción es un cambio legítimo y se manda
 * como `null`, nunca como cadena vacía (si no, el grupo acaba con una descripción que
 * ocupa sitio y no dice nada).
 */
export const AthleteGroupUpdateSchema = z
  .object({
    name: z.string().min(1).max(80).optional(),
    description: z.string().max(280).nullable().optional(),
    visibility: GroupVisibilitySchema.optional(),
  })
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'Un PATCH sin cambios no es una petición: no se manda',
  });
export type AthleteGroupUpdate = z.infer<typeof AthleteGroupUpdateSchema>;

/**
 * PATCH athletes/groups/{id} → el grupo YA ACTUALIZADO, entero.
 *
 * Devuelve el detalle completo y no un 204: la pantalla que acaba de guardar es la que
 * enseña el grupo, y con un 204 tendría que volver a pedirlo o —peor— fusionar el
 * parche a mano contra lo que tenía en caché y arriesgarse a divergir del servidor.
 *
 * Códigos: 200 · 403 si no eres propietario · 404 si el grupo no existe ·
 * 409 si el nombre choca con otro grupo tuyo.
 */
/**
 * POST athletes/groups → crea un grupo y devuelve el que ha quedado.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUE EXISTE, Y POR QUE ES TAN CORTO
 *
 * «Crear grupo» era un boton SIN `onClick` y sin `disabled`: parecia pulsable y no hacia
 * absolutamente nada. El comentario de al lado decia que faltaba el endpoint, pero el
 * boton seguia pintado como si funcionara — que es la peor de las dos opciones.
 *
 * El backend NO tiene alta de grupos: `GetAthleteGroupsComposer.cs` los FABRICA a partir de
 * `coachUserId.GetHashCode()` y no hay tabla que escribir (peticion abierta en
 * `PLAN-Y-ENCARGOS.md` §3). Este contrato define la forma que tendra cuando exista y MSW lo
 * sirve mientras tanto, que es como funciona el resto del repo: los mocks son la spec
 * ejecutable.
 *
 * CUATRO CAMPOS, no mas. Nombre, deporte y visibilidad son lo minimo para que un grupo se
 * pueda distinguir de otro en el selector; la descripcion es opcional. Invitar gente NO va
 * aqui: eso ya tiene su propio camino (`athletes/invitations`) y meterlo en el alta obliga
 * a elegir a quien invitas antes de que el grupo exista.
 */
export const CrearGrupoRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    /** `code` del catalogo deportivo, no el nombre traducido. */
    sport: z.string().min(1),
    description: z.string().trim().max(280).nullable().optional(),
    visibility: GroupVisibilitySchema,
  })
  .strict();
export type CrearGrupoRequest = z.infer<typeof CrearGrupoRequestSchema>;

/**
 * Devuelve el GRUPO YA CREADO, no un 201 vacio.
 *
 * Con el grupo de vuelta, la lista lo pone arriba sin recargar y sobre todo sin
 * FABRICARLO en el cliente: un grupo inventado en el navegador lleva un `id` y un
 * `lastActivityAtUtc` que el servidor no conoce, y el primer refresco lo desmiente.
 *
 * Codigos: 201 · 409 si ya tienes un grupo con ese nombre (dos grupos tuyos con el mismo
 * nombre son indistinguibles en el selector de la invitacion, que es donde se acaba
 * mandando gente al que no era).
 */
export async function crearGrupo(body: CrearGrupoRequest): Promise<AthleteGroup> {
  const response = await apiClient
    .post('athletes/groups', { json: CrearGrupoRequestSchema.parse(body) })
    .json();
  return AthleteGroupSchema.parse(response);
}

export async function updateAthleteGroup(
  groupId: string,
  patch: AthleteGroupUpdate,
): Promise<AthleteGroupDetail> {
  const response = await apiClient
    .patch(`athletes/groups/${groupId}`, {
      json: AthleteGroupUpdateSchema.parse(patch),
    })
    .json();
  return AthleteGroupDetailSchema.parse(response);
}

/**
 * POST athletes/requests/{id}/decision → resuelve una solicitud entrante.
 *
 * QUÉ PASA AL ACEPTAR — lo decide `target` y por eso `target` no es decorativo:
 *
 *  · `target.kind = 'group'` → la persona ENTRA en `target.groupId`. Sube
 *    `memberCount`, aparece en la tabla de miembros y, si el hilo del grupo existe
 *    (`POST messaging/threads {groupId}`), pasa a recibirlo. No entra en tu roster:
 *    compartir grupo no es entrenar contigo.
 *  · `target.kind = 'coaching'` → entra en TU ROSTER (`GET athletes`) con
 *    `status: 'active'` y SIN temporada (`season: null`).
 *
 * LO QUE NO HACE, y es deliberado: aceptar **no crea temporada ni asigna plan**. Una
 * temporada tiene fechas, objetivo y modelo de periodización, y esas cuatro decisiones
 * son del entrenador, no de un botón de "Aceptar". Por eso la ficha del atleta trata
 * `season: null` como un estado de primera clase con su propia salida ("Crear
 * temporada"): el destino existe desde el minuto uno aunque esté vacío.
 */
export async function decideAthleteRequest(
  requestId: string,
  decision: RequestDecision,
): Promise<AthleteRequest> {
  const response = await apiClient
    .post(`athletes/requests/${requestId}/decision`, { json: decision })
    .json();
  return AthleteRequestSchema.parse(response);
}

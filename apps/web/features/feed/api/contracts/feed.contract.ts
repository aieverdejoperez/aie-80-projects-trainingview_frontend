// API contract — GET feed
//
// Stream social de TrainingView (R009 — pantalla /feed). Lista paginada por cursor
// de items del feed: actividades completadas, logros desbloqueados y posts de texto
// de los atletas que el usuario sigue.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent). Los campos reflejan la primera
// hipótesis de UI de la tarjeta de feed; pueden ajustarse cuando el frame R009 esté
// cerrado en Figma. Si cambia la shape, actualizar contrato + mock en el mismo cambio.
//
// FRONTEND-FIRST (gap backend): AppApi NO expone ningún endpoint de feed. Este
// contrato `.strict()` + su mock MSW SON la spec ejecutable que el backend (Pedro)
// debe cumplir cuando implemente `GET /api/v1/feed`. Hasta entonces lo sirve MSW.
// Para conectar al backend real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Casing: camelCase. El host .NET serializa camelCase por defecto.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Sub-esquemas ────────────────────────────────────────────────────────────

/** Autor de un item del feed (proyección mínima del perfil público). */
// EL BACKEND MANDA `null` Y `.optional()` LO RECHAZA.
//
// `Program.cs:72-75` configura camelCase pero no `DefaultIgnoreCondition = WhenWritingNull`,
// asi que System.Text.Json escribe los nulls en la respuesta. En Zod `.optional()` acepta
// que la clave FALTE, no que valga `null`: son cosas distintas y aqui se notaba.
//
// Por eso los campos que el backend puede dejar vacios van con `.nullish()`, que es
// `.nullable().optional()`. Cuando el backend deje de mandar nulls esto sigue valiendo; al
// reves no. La cura de verdad es esa linea del backend; esto es el cinturon.
export const FeedAuthorSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),

    // ── LOS DOS CHIPS DE LA CABECERA DEL NODO ──────────────────────────────────
    //
    // `19136:7414` pinta «1 PR» en lima palido y `19136:7416` pinta «Te sigue» en azul,
    // pegados al nombre. Los dos dicen algo que no se puede deducir de nada mas de la
    // publicacion, y por eso el nodo los pone: uno cuenta que ESA salida ha batido una
    // marca, el otro que esa persona te sigue a ti.
    //
    // Se declaran aqui, que es lo que este contrato dice ser —«la SPEC EJECUTABLE que el
    // backend debe implementar»—. Los dos son opcionales de verdad: la mayoria de las
    // publicaciones no baten ninguna marca, y a la mayoria de la gente del muro no la
    // sigues de vuelta.

    /** Cuantas marcas personales ha batido esta salida. `0`/ausente = ninguna. */
    personalRecords: z.number().int().min(0).nullish(),
    /** Si esta persona te sigue a ti. El nodo lo escribe como «Te sigue». */
    followsMe: z.boolean().nullish(),
  })
  .strict();
export type FeedAuthor = z.infer<typeof FeedAuthorSchema>;

/** Tipo de item del feed. */
/**
 * Qué clase de publicación es.
 *
 * `challenge` y `route` entran el 29-08-2026 con los nodos `19137:7446` y `19137:7494` del
 * S1, y no son mecánicas inventadas: los RETOS y las RUTAS ya existen como entidades del
 * producto, con endpoint propio (`social-training/challenges` y `/routes`) y con pantallas
 * que las pintan. Lo único nuevo es que puedan APARECER en el muro, que es lo que el nodo
 * dibuja. Cada una lleva sólo los campos que su contrato ya manda; lo que el Figma pide y
 * no existe se queda fuera y se dice en la tarjeta.
 */
export const FeedItemKindSchema = z.enum(['activity', 'achievement', 'post', 'challenge', 'route']);
export type FeedItemKind = z.infer<typeof FeedItemKindSchema>;

/**
 * Resumen de actividad embebido en items `kind: 'activity'`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ESTE CONTRATO ES LA ESPECIFICACIÓN, PORQUE NO HAY BACKEND DETRÁS
 *
 * Medido el 29-08-2026 sobre `api-spec/app-api.json`, que tiene 128 rutas: **ni una sola**
 * de `feed`, `social`, `posts` o `reactions`. El muro entero es frontend-first sobre MSW,
 * igual que `performance.contract.ts`, que lo dice con estas palabras: «este contrato + su
 * mock MSW son la SPEC EJECUTABLE que el backend debe implementar».
 *
 * Eso cambia el criterio de qué se puede declarar. La regla sigue siendo no inventar
 * MECÁNICAS —«guardar una publicación» o las fotos no entran, porque son funcionalidades
 * enteras sin sitio en el producto—, pero los CAMPOS de una actividad que cualquier reloj
 * registra sí: el nodo S1 (`19136:7434`) pide tres cifras y un reparto de zonas, y no
 * declararlos sólo conseguía que la tarjeta enseñara dos.
 */
export const FeedActivitySummarySchema = z
  .object({
    sport: z.string().min(1),
    distanceM: z.number().min(0).nullish(),
    durationMin: z.number().min(0).nullish(),
    /** Desnivel positivo en metros — la tercera cifra del nodo («486 m+»). */
    elevationGainM: z.number().min(0).nullish(),
    /** Dónde se hizo («Palma de Mallorca»), junto al deporte y la hora en la cabecera. */
    location: z.string().min(1).nullish(),
    /**
     * Reparto del tiempo por zona, 1–5, en tanto por ciento.
     *
     * Es la barra de colores del nodo con su rótulo («34 % en Z3 · 8 % en Z5»). Se manda el
     * PORCENTAJE y no los minutos: la barra sólo necesita la proporción, y así no hay dos
     * sitios donde una misma actividad pueda contradecirse sobre cuánto duró.
     */
    zones: z
      .array(
        z
          .object({
            zone: z.number().int().min(1).max(5),
            pct: z.number().min(0).max(100),
          })
          .strict(),
      )
      .nullish(),
    date: z.string().min(1).nullish(),
  })
  .strict();
export type FeedActivitySummary = z.infer<typeof FeedActivitySummarySchema>;

/** Item individual del stream social. */
/**
 * El reto que un club acaba de lanzar, tal y como llega de `social-training/challenges`.
 *
 * NO se copia entero el nodo `19137:7446`: pide «vas 4º de 22» y una descripción, y el
 * contrato de retos no tiene ni puesto en la clasificación ni texto libre. Se queda lo que
 * sí manda —nombre, objetivo, unidad, avance, participantes y cuándo termina— y la tarjeta
 * no escribe lo demás.
 */
export const FeedChallengeSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    goal: z.number().positive(),
    unit: z.string().min(1),
    /** Mi avance. Sólo si participo, igual que en el contrato de retos. */
    progress: z.number().min(0).nullish(),
    participantCount: z.number().int().min(0),
    /**
     * Mi puesto en la clasificación del reto — «vas 4º de 22» (`19137:7488`).
     *
     * Se crea porque el nodo lo pide y sin él la tarjeta no puede decir cómo voy respecto a
     * los demás, que es la mitad de para qué sirve un reto. Sólo si participo.
     */
    myRank: z.number().int().min(1).nullish(),
    endAtUtc: z.string().min(1),
    joined: z.boolean(),
  })
  .strict();
export type FeedChallenge = z.infer<typeof FeedChallengeSchema>;

/**
 * La ruta que alguien ha guardado, tal y como llega de `social-training/routes`.
 *
 * Del nodo `19137:7494` se quedan fuera la región («MALLORCA»), la dureza, el hashtag y
 * «12 personas que sigues la han hecho · mejor tiempo de Ana Ribas»: ninguno de los cuatro
 * está en `SharedRoute`, y tres de ellos necesitarían saber a quién sigo, que no existe.
 */
export const FeedRouteSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: z.string().min(1),
    distanceM: z.number().min(0),
    elevationGainM: z.number().min(0),
    /** `road` | `trail` | `mixed`, el mismo vocabulario que el contrato de rutas. */
    surface: z.string().min(1).nullish(),
    savedByMe: z.boolean(),
    thumbnailUrl: z.string().url().nullish(),
  })
  .strict();
export type FeedRoute = z.infer<typeof FeedRouteSchema>;

export const FeedItemSchema = z
  .object({
    id: z.string().min(1),
    author: FeedAuthorSchema,
    kind: FeedItemKindSchema,
    text: z.string().nullish(),
    activitySummary: FeedActivitySummarySchema.nullish(),
    /**
     * Fotos de la salida — el mosaico del nodo (`19136:7458`).
     *
     * Se declara como CAMPO, no como mecánica. La diferencia importa y es la misma regla que
     * ya sigue este contrato: SUBIR una foto necesita almacenamiento y no existe; ENSEÑAR
     * las que vengan con la publicación es un campo más, del mismo tipo que `avatarUrl` del
     * autor, que ya viaja aquí como URL.
     *
     * El nodo dibuja tres huecos —uno grande y dos apilados— y «+N fotos» sobre el último
     * cuando hay más. Por eso viaja la lista entera y no tres: el excedente es la cifra.
     */
    photos: z.array(z.string().min(1)).nullish(),
    /**
     * Quién ha dado ánimos — la pila de caras del nodo (`19136:7465`).
     *
     * Se CREA aquí porque el muro es frontend-first y este contrato es la especificación que
     * el backend debe implementar. Viajan las iniciales y el deporte, que es lo que la pila
     * necesita para pintarse y teñirse; el nombre completo no cabe en una cara de 22 px y no
     * se manda de más.
     *
     * La lista es un ADELANTO, no el total: el nodo enseña cuatro y luego «y 11 más». El
     * total sigue siendo `likeCount`, que es el que manda si los dos discrepan.
     */
    reactedBy: z
      .array(
        z
          .object({
            id: z.string().min(1),
            initials: z.string().min(1).max(3),
            sport: z.string().min(1).nullish(),
          })
          .strict(),
      )
      .nullish(),
    /** Sólo en `kind: 'challenge'`. */
    challenge: FeedChallengeSchema.nullish(),
    /** Sólo en `kind: 'route'`. */
    route: FeedRouteSchema.nullish(),
    createdAtUtc: z.string().min(1),
    likeCount: z.number().int().min(0),
    commentCount: z.number().int().min(0),
    likedByMe: z.boolean(),
    /**
     * Si la tengo guardada — la cuarta acción del nodo (`19136:7503`).
     *
     * Antes se dejó fuera «porque no hay endpoint para guardar una publicación». Pero el muro
     * es frontend-first y este contrato ES la especificación: `savedByMe` es exactamente la
     * misma forma que `likedByMe`, que ya está, y que `savedByMe` de las rutas compartidas,
     * que también. Lo que faltaba no era el dato: era declararlo.
     */
    savedByMe: z.boolean().nullish(),
  })
  .strict();
export type FeedItem = z.infer<typeof FeedItemSchema>;

// ─── Respuesta ───────────────────────────────────────────────────────────────

/** Página del feed. `nextCursor` ausente ⇒ no hay más páginas. */
export const FeedResponseSchema = z
  .object({
    items: z.array(FeedItemSchema),
    nextCursor: z.string().nullish(),
    /**
     * A cuánta gente sigo — la mitad del subtítulo del nodo («Sigues a 128 personas · 14
     * actividades nuevas hoy», `19135:7405`).
     *
     * Aquí se dijo que no se podía escribir «porque no hay endpoint de seguidos». Cierto que
     * no lo hay COMO ENDPOINT PROPIO; pero quien compone el muro sabe de quién lo compone, y
     * el recuento es un campo de la respuesta del muro, no una lista de personas. La lista
     * seguiría sin poder pintarse; el número sí.
     */
    followingCount: z.number().int().min(0).nullish(),
    /**
     * «Sugerencias para ti» — el primer bloque de la barra del S1 (`19137:7531`).
     *
     * Se CREA. Cada fila lleva quién es, por qué se sugiere y si ya la sigo. El MOTIVO viaja
     * como texto ya escrito y no como código: es lo que se lee («Rodó tu ruta favorita · 4
     * amigos en común»), quien compone el muro sabe por qué sugiere a alguien, y traducir un
     * código en el cliente obligaría a repetir aquí esa lógica.
     */
    suggestions: z
      .array(
        z
          .object({
            id: z.string().min(1),
            name: z.string().min(1),
            initials: z.string().min(1).max(3),
            avatarUrl: z.string().min(1).nullish(),
            reason: z.string().min(1),
            following: z.boolean(),
          })
          .strict(),
      )
      .nullish(),
    /**
     * Mi actividad social de la semana — el bloque «TU SEMANA EN SOCIAL» (`19137:7559`).
     *
     * Son tres agregados MÍOS, no de las publicaciones que veo: cuántos ánimos he dado,
     * cuántos comentarios he escrito y cuánta gente me ha empezado a seguir. Contarlos desde
     * los items del muro daría los de OTRA gente, que es un número distinto con el mismo
     * nombre — la clase de error que se lee bien y miente.
     */
    weekInSocial: z
      .object({
        kudos: z.number().int().min(0),
        comments: z.number().int().min(0),
        followers: z.number().int().min(0),
        /** «Tu mejor publicación: …». Ausente si esta semana no he publicado. */
        topPost: z.string().min(1).nullish(),
      })
      .strict()
      .nullish(),
  })
  .strict();
export type FeedResponse = z.infer<typeof FeedResponseSchema>;

export interface FeedRequest {
  /** Cursor de paginación opcional; ausente ⇒ primera página. */
  cursor?: string;
}

/**
 * GET feed — lista paginada por cursor del stream social.
 * Parsea la respuesta con el schema strict (un campo extra falla ruidoso).
 */
export async function getFeed(params?: FeedRequest): Promise<FeedResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.cursor) searchParams.cursor = params.cursor;

  const response = await apiClient.get('feed', { searchParams }).json();
  return FeedResponseSchema.parse(response);
}

// shared/auth — mock SELECTIVO del app (producto). Espejo de
// `real-backoffice-modules.ts` para el frente de usuario.
//
// PRINCIPIO (skills-lock, directiva `no-downgrade-to-mock` + Carles 2026-06-16):
// lo que YA está implementado en el backend sale REAL; el mock MSW solo cubre lo
// que aún no se ha construido (para "mostrar contenido"). Cuando un endpoint se
// implementa en backend, su módulo se activa aquí y deja de mockearse.
//
// Gobernado por `NEXT_PUBLIC_REAL_APP_MODULES` (lista separada por comas). Vacía
// = TODO mock (dev offline intacto, comportamiento por defecto). Activar un
// módulo REQUIERE el backend levantado para esos endpoints (docker postgres +
// AppApi:5174); el resto sigue funcionando con MSW.
//
// Ej: `NEXT_PUBLIC_REAL_APP_MODULES=auth` → login/register/refresh/me/… pegan al
// backend real; planning, feed, marketplace, etc. siguen mockeados.

const RAW = process.env.NEXT_PUBLIC_REAL_APP_MODULES ?? '';

/** Módulos del app marcados como reales (resto = mock MSW). */
export const REAL_APP_MODULES: readonly string[] = RAW.split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// Fragmentos de path de los ENDPOINTS REALES por módulo: SOLO los implementados
// en backend. Casan contra los `handler.info.path` de MSW (URL absoluta con
// prefijo /api/v1 y parámetros como `:activityId`), que es lo que pasa el único
// caller (`lib/api/mocks/browser.ts`). Una entrada que nombra un parámetro usa
// ese mismo nombre; si el handler lo renombra, la entrada deja de casar y el
// endpoint se queda mockeado — se degrada hacia el lado seguro, no hacia el 404.
//
// Fuente de verdad de qué es real: el OpenAPI del backend commiteado en
// `apps/web/api-spec/` (ver docs/API_CODEGEN.md). Verificado 1:1 contra él.
// SOLO endpoints con implementación real; los del mismo módulo SIN backend real
// (p.ej. onboarding/skip-step, onboarding/integrations/*) NO se listan y siguen
// mockeados.
//
// ⭐ Una entrada puede cualificarse por método: `'POST activities'`. Sin prefijo de
// método casa cualquier verbo (comportamiento histórico). Hace falta cuando un
// prefijo de path mezcla endpoints reales y frontend-first: `activities` a secas
// también casaría `GET activities/catalog` (que NO existe en backend), porque el
// límite de segmento no distingue una subruta hermana.
const MODULE_REAL_PATHS: Record<string, readonly string[]> = {
  // Messaging — backend/src/Apps/AppApi/Endpoints/Messaging/MessagingEndpoints.cs
  messaging: [
    'messaging/threads$',
    'messaging/threads/:threadId/messages',
    'messaging/threads/:threadId/read',
    'messaging/threads/:threadId/typing',
    'messaging/stream',
  ],
  // IdentityAccess — backend/src/apps/webApi/Endpoints/IdentityAccess/AuthEndpoints.cs
  auth: [
    'auth/login',
    'auth/register',
    'auth/refresh',
    'auth/logout',
    'auth/me',
    'auth/2fa/status',
    'auth/change-password',
    'auth/2fa/enroll/start',
    'auth/2fa/enroll/verify',
    'auth/2fa/disable',
    'auth/2fa/regenerate-recovery',
    'auth/forgot-password',
    'auth/reset-password',
    'auth/recovery-confirm/verify',
    'auth/recovery-confirm',
    'auth/verify-email',
    'auth/resend-verification',
    'auth/sessions',
    'auth/sso/start',
    'auth/sso/callback',
    'auth/sso/complete',
    'auth/magic-link',
    'auth/magic-verify',
    'auth/2fa/verify',
    'auth/2fa/recovery',
  ],
  // UserProfile/Onboarding — OnboardingEndpoints.cs (grupo /onboarding).
  // skip-step e integrations/oauth-start NO existen real → quedan mock.
  onboarding: [
    'onboarding/progress',
    'onboarding/step/',
    'onboarding/skip',
    'onboarding/complete',
    'onboarding/sport-questionnaire',
  ],
  // UserProfile — UserProfileEndpoints.cs (grupo /api/v1/users/me). SOLO las
  // subrutas REALES; NUNCA 'users/me' a secas: se tragaría las subrutas FE-first
  // de account (privacy/notifications/integrations/subscription/preferences/
  // profile-extras) que el backend NO implementa → al marcarlas "real" MSW no las
  // mockea, dan 404 y el panel gira con spinner infinito en beta. Reales hoy:
  // profile, sports (+ sports/{id}/zones). 'users/me/profile' NO casa
  // 'users/me/profile-extras' (el límite de segmento lo impide).
  // 'users/me/progress' NO se lista: no existe en el backend (el progreso vive en
  // GET /onboarding/progress). Listarlo desmockearía un endpoint inexistente.
  'user-profile': ['users/me/profile', 'users/me/sports'],
  // UserContracts — UserContractsEndpoints.cs + VisibilityEndpoints.cs.
  // ⚠️ El fragmento `visibility` a secas NO se usa: al ser un SUFIJO del path,
  // también capturaría `season/:id/visibility` y `planification/:id/visibility`
  // (visibility de TrainingPlanning, módulo `planning` abajo — endpoint
  // distinto de UserContracts). Se enumeran las subrutas REALES ancladas, que
  // son inequívocas.
  // TV-868 mergeado y desplegado en beta (verificado 2026-07-23): el backend
  // YA implementa GET/PUT /api/v1/season/{seasonId}/visibility y
  // GET/PUT /api/v1/planification/{planificationId}/visibility
  // (TrainingPlanningVisibilityEndpoints.cs) — ver módulo `planning`.
  // El `GET /api/v1/visibility` a secas de UserContracts sigue mockeado a
  // propósito: hoy NINGÚN contrato del frontend lo llama. Cuando exista un
  // consumidor real, hay que anclarlo por la izquierda, no reintroducir el
  // fragmento suelto.
  'user-contracts': [
    'user-contracts',
    'PUT visibility/planning$',
    'PUT visibility/profile$',
    'PUT visibility/metrics$',
    'PUT visibility/library$',
  ],
  // UserRelation lifecycle — AppApi/Endpoints/UserContracts/UserRelationEndpoints.cs.
  // All five endpoints have backend implementation and must bypass MSW together.
  'user-relations': [
    'GET users/search$',
    'GET user-relations$',
    'POST user-relations$',
    'GET user-relations/:relationId$',
    'POST user-relations/:id/accept$',
    'POST user-relations/:id/reject$',
  ],

  // TrainingSession — AppApi/Endpoints/TrainingSession/ActivityEndpoints.cs.
  //
  // ✅ 2026-07-27: los backends de calendario (TV-707), sesión prescriptiva (R11 · TV-716,
  // PR backend#76) y resultado de actividad (R12 · TV-863, PR backend#77) están MERGEADOS
  // en beta y sus migraciones se aplican en deploy vía DbMigrator (PR #68/#74). Antes de
  // añadir `training-session` a NEXT_PUBLIC_REAL_APP_MODULES en Railway, verificar la señal
  // de despliegue: cada ruta de abajo responde 401 sin sesión (404 = aún no desplegado;
  // orden inverso = TV-889).
  //
  // Entradas cualificadas por verbo Y ancladas. Lo que NO se declara y por qué:
  //   · `DELETE training-sessions/{id}` — sin endpoint y sin consumidor FE (OUT de la
  //     spec R11); se especificará cuando exista consumidor.
  //   · `GET activities/catalog` — FRONTEND-FIRST (TV-699), no existe en backend. Un
  //     fragmento 'activities' a secas capturaría el catálogo (y cualquier subruta
  //     futura); de ahí el ancla `$` en cada entrada.
  //   · `POST training-sessions/assistant/generate` — frontend-first (SIKU); el ancla `$`
  //     de las entradas de training-sessions impide capturarlo.
  'training-session': [
    'GET activities/programming$',
    // ⭐ VUELVE 2026-07-27 (spec R12-alta-actividad): el alta planificada POST
    // /activities existe de nuevo en backend (CreatePlannedManualActivity, DTO =
    // CalendarEventHeader). El viejo ConfigureActivity murió en la refactor CQRS
    // (~22-07) y esta entrada estuvo retirada mientras no hubo endpoint. Anclada
    // (`$`) y cualificada: NO captura GET activities/catalog (FE-first).
    'POST activities$',
    'POST activities/:activityId/schedule$',
    'POST training-sessions$',
    'GET training-sessions$',
    'GET training-sessions/:id$',
    'PATCH training-sessions/:id$',
    'POST activities/:activityId/result$',
    'DELETE activities/:activityId/result$',
    // Catálogo deportivo (SportsCatalog en AppApi): los dos niveles del catálogo,
    // deportes y sus modalidades. Verificados 1:1 el 2026-07-28 contra el backend
    // (SportsCatalogSportsEndpoints.cs / SportsCatalogDisciplinesEndpoints.cs, grupo
    // /api/v1/sports-catalog con RequireAuthorization).
    //
    // ⚠️ Viaja con `training-session` por herencia: cuando solo existía el selector
    // del modal Nueva sesión, ése era su único consumidor. Ya NO lo es —el catálogo
    // es dato transversal (shared/sports-catalog)— así que en cuanto lo consuma una
    // pantalla fuera de este flujo (onboarding, performance) hay que sacarlo a su
    // propio módulo `sports-catalog`. Mientras tanto NO se separa: darle clave propia
    // exigiría añadirla a NEXT_PUBLIC_REAL_APP_MODULES en Railway y, hasta ese
    // redeploy, el catálogo volvería a mockearse sin que nadie se entere.
    //
    // Ambas ancladas (`$`): una subruta hermana futura se queda mockeada, y
    // `sports-catalog/metrics` (que sigue siendo otra cosa) no se captura.
    'GET sports-catalog/sports$',
    'GET sports-catalog/disciplines$',
  ],
  // Planning (Season & Planning versioning) — TrainingPlanningEndpoints.cs
  planning: [
    'GET training/seasons$',
    'GET training/seasons/:id$',
    'GET training/planifications$',
    'GET training/planifications/:id$',
    'GET training/activities$',
    'GET training/activities/:id$',
    // TV-778: las plantillas de planificación tienen backend real. Deben
    // atravesar MSW incluso cuando el resto de módulos frontend siga en mock.
    'GET planning/templates$',
    'POST planning/templates$',
    'GET planning/templates/:id$',
    'DELETE planning/templates/:id$',
    'POST planning/templates/:id/apply$',
    'season/list',
    'season/create',
    // ⭐ ANCLADO: sin el `$`, `season/:id` capturaba TODAS las subrutas de la
    // temporada por igual. El backend solo tiene PATCH y DELETE sobre
    // `season/{id}` exacto; las demás subrutas reales (visibility, duplicate,
    // status, plan/*) se enumeran cada una por separado abajo.
    // TV-868 mergeado y desplegado en beta (verificado 2026-07-23): el backend
    // YA implementa GET/PUT /api/v1/season/{seasonId}/visibility
    // (TrainingPlanningVisibilityEndpoints.cs) — `season/:id/visibility` es
    // real, ya no frontend-first.
    'season/:id$',
    'season/:id/visibility',
    'season/:id/duplicate',
    'season/:id/status',
    'season/:seasonId/plan/list',
    'season/:seasonId/plan/create',
    'season/:seasonId/plan/active',
    'plan/:planId/activate',
    // ⭐ Entrada MUERTA hasta 2026-07-23: decía `plan/:planId/visibility`, pero el
    // contrato FE (features/planning/seasons/api/contracts/planification-visibility.contract.ts)
    // llama a `planification/{id}/visibility` y el backend real expone
    // GET/PUT /api/v1/planification/{planificationId}/visibility — el path real es
    // `planification/`, no `plan/`. Con el fragmento viejo, MSW seguía mockeando el
    // endpoint aunque el backend ya lo implementa (violación de no-downgrade-to-mock).
    'planification/:planificationId/visibility',
    'plan/:planId/cycle-schedule/bulk',
    'plan/:planId/macrocycle',
    'plan/:planId/macrocycle/:macroId',
    'plan/:planId/macrocycle/:macroId/mesocycle',
    'plan/:planId/macrocycle/:macroId/mesocycle/:mesoId',
    'plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle',
    'plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId',
    'plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId/session-plan',
    'plan/:planId/macrocycle/:macroId/mesocycle/:mesoId/microcycle/:microId/session-plan/:sessionPlanId',
    'plan/:planId',
    'GET season/:id/visibility',
    'PUT season/:id/visibility',
    'GET planification/:id/visibility',
    'PUT planification/:id/visibility',
    'GET activity/:activityId/visibility',
    'PUT activity/:activityId/visibility',
  ],
  // SIKU — apps/siku-service (NO AppApi; servicio propio, SIKU_SPEC.md §2.1).
  // Reutiliza este mismo mecanismo de filtrado porque es puramente por
  // fragmento de path — no importa que el origen no sea AppApi.
  siku: ['api/siku/stream'],
  // Notifications — AppApi (grupo /api/v1/notifications)
  notifications: [
    'POST notifications/push-subscriptions$',
    'POST notifications/push-permission-response$',
  ],
};

/** ¿El módulo `key` (p.ej. 'auth') está configurado como real? */
export function isRealAppModule(key: string): boolean {
  return REAL_APP_MODULES.includes(key);
}

/**
 * ¿`fragment` aparece en `path` respetando límite de segmento? Evita que un
 * fragmento corto capture rutas hermanas (p.ej. `onboarding/skip` NO debe casar
 * `onboarding/skip-step`). Un fragmento que termina en `/` ya es un límite y se
 * compara con `includes`. Si no, exige que tras el fragmento venga fin de
 * cadena, `/` o `?` (un separador real de path/segmento).
 *
 * ⭐ Un fragmento terminado en `$` ancla al FINAL del path: `activities$` casa
 * `/api/v1/activities` pero NO `/api/v1/activities/catalog`. Sin el ancla, un
 * fragmento captura también todas sus subrutas, y una subruta frontend-first que
 * el backend no tenga daría 404. Prefiere anclar: si el path cambia, la entrada
 * deja de casar y el endpoint se queda mockeado (fallo hacia el lado seguro).
 */
function pathHasFragment(path: string, fragment: string): boolean {
  if (fragment.includes(':')) {
    const anchored = fragment.endsWith('$');
    const rawFragment = anchored ? fragment.slice(0, -1) : fragment;
    const pattern = rawFragment
      .split('/')
      .map((segment) =>
        segment.startsWith(':') ? '[^/?]+' : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      )
      .join('/');
    const boundary = anchored ? '(?=$|\\?)' : '(?=$|[/?])';
    return new RegExp(`${pattern}${boundary}`).test(path);
  }
  if (fragment.endsWith('$')) {
    const anchored = fragment.slice(0, -1);
    const idx = path.indexOf(anchored);
    if (idx === -1) return false;
    const after = path.charAt(idx + anchored.length);
    return after === '' || after === '?';
  }
  if (fragment.endsWith('/')) return path.includes(fragment);
  const idx = path.indexOf(fragment);
  if (idx === -1) return false;
  const after = path.charAt(idx + fragment.length); // '' si es fin de cadena
  return after === '' || after === '/' || after === '?';
}

const METHOD_QUALIFIED = /^(GET|POST|PUT|PATCH|DELETE)\s+(.+)$/;

interface RealEndpoint {
  /** `null` = cualquier verbo (comportamiento histórico). */
  readonly method: string | null;
  readonly fragment: string;
}

function parseEntry(entry: string): RealEndpoint {
  const match = METHOD_QUALIFIED.exec(entry);
  const method = match?.[1];
  const fragment = match?.[2];
  return method && fragment ? { method, fragment } : { method: null, fragment: entry };
}

/**
 * ¿El `path` (URL completa o path de contract) corresponde a un endpoint REAL de
 * un módulo activado? Usado para filtrar handlers MSW: sin handler, la petición
 * pasa al backend real.
 *
 * `method` es opcional por compatibilidad. Si una entrada está cualificada por
 * verbo y el callsite no aporta método, NO casa: preferimos seguir mockeando
 * (degradación segura) antes que dejar pasar al backend un endpoint que quizá no
 * existe.
 */
export function isRealAppApiPath(path: string, method?: string): boolean {
  const verb = method?.toUpperCase();
  for (const mod of REAL_APP_MODULES) {
    const entries = MODULE_REAL_PATHS[mod];
    if (!entries) continue;
    for (const entry of entries) {
      const { method: required, fragment } = parseEntry(entry);
      if (required !== null && required !== verb) continue;
      if (pathHasFragment(path, fragment)) return true;
    }
  }
  return false;
}

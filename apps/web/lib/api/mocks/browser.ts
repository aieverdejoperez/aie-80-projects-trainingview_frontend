// MSW browser worker (dev only). El frontend producto sólo necesita handlers
// de auth + account + onboarding. El backoffice corre como app independiente
// (apps/backoffice/) con su propio worker MSW que incluye admin handlers.
// Métricas en frontend/docs/PERFORMANCE.md.

import { notificationsHandlers } from '@/components/nav/notifications.handlers';
import { accountHandlers } from '@/features/account/api/mocks';
import { athletesHandlers } from '@/features/athletes/mocks';
import { authHandlers } from '@/features/auth/api/mocks';
import { businessHandlers } from '@/features/business/mocks';
import { coachHandlers } from '@/features/coach/api/mocks/coach.handlers';
import { feedHandlers } from '@/features/feed/mocks';
import { homeDashboardHandlers } from '@/features/home/api/mocks/dashboard.handlers';
import { invitationsHandlers } from '@/features/invitations/api/mocks';
import { marketplaceHandlers } from '@/features/marketplace/mocks';
import { messagingHandlers } from '@/features/messaging/mocks';
import { monitoringHandlers } from '@/features/monitoring/mocks';
import { onboardingHandlers } from '@/features/onboarding/api/mocks';
import { performanceHandlers } from '@/features/performance/api/mocks';
import { accessGrantsHandlers } from '@/features/permissions/mocks';
import { planningHandlers } from '@/features/planning/mocks';
import { relationshipsHandlers } from '@/features/relationships/api/mocks';
import { sikuHandlers } from '@/features/siku/api/mocks';
import { socialTrainingHandlers } from '@/features/social-training/mocks';
import { trainLinkHandlers } from '@/features/train-link/mocks';
import { userProfileHandlers } from '@/features/user-profile/api/mocks';
import { isRealAppApiPath } from '@/shared/auth/real-app-modules';
import { sportsCatalogHandlers } from '@/shared/sports-catalog/sports-catalog.handlers';
import { type SetupWorker, setupWorker } from 'msw/browser';

const ALL_APP_HANDLERS = [
  ...authHandlers,
  ...onboardingHandlers,
  ...accountHandlers,
  // Catálogo deportivo: módulo COMPARTIDO (shared/sports-catalog), no de planning.
  // Va antes que las features para que cualquiera que lea deportes lo tenga servido.
  ...coachHandlers,
  ...homeDashboardHandlers,
  ...sportsCatalogHandlers,
  ...planningHandlers,
  ...relationshipsHandlers,
  ...performanceHandlers,
  ...sikuHandlers,
  ...userProfileHandlers,
  ...messagingHandlers,
  ...feedHandlers,
  ...monitoringHandlers,
  ...businessHandlers,
  ...trainLinkHandlers,
  ...notificationsHandlers,
  ...socialTrainingHandlers,
  ...marketplaceHandlers,
  ...athletesHandlers,
  ...accessGrantsHandlers,
  // Invitaciones recibidas: la pantalla de llegada del circuito de alta. Mock CON estado
  // mutable (aceptar mueve, rechazar quita) — ver invitations.handlers.ts.
  ...invitationsHandlers,
];

// Mock SELECTIVO: descarta los handlers de endpoints marcados como REALES en
// `NEXT_PUBLIC_REAL_APP_MODULES`. Sin handler, MSW deja pasar la petición al
// backend real (worker arranca con `onUnhandledRequest: 'bypass'`). Lo NO
// implementado sigue mockeado. Lista vacía = todo mock (default, dev offline).
const APP_HANDLERS = ALL_APP_HANDLERS.filter((handler) => {
  const path = handler.info?.path;
  // `info.method` puede ser un RegExp; en ese caso no lo pasamos y las entradas
  // cualificadas por verbo no casarán, dejando el handler mockeado (degradación segura).
  const method = handler.info?.method;
  const verb = typeof method === 'string' ? method : undefined;
  return !(typeof path === 'string' && isRealAppApiPath(path, verb));
});

let workerInstance: SetupWorker | null = null;

export function getWorker(): SetupWorker {
  if (!workerInstance) {
    workerInstance = setupWorker(...APP_HANDLERS);
  }
  return workerInstance;
}

// ---------------------------------------------------------------------------
// Reanudación del handshake tras la muerte del Service Worker
// ---------------------------------------------------------------------------
// El Service Worker de MSW guarda los clientes activos EN MEMORIA
// (`const activeClientIds = new Set()` en public/mockServiceWorker.js) y, si el
// set está vacío, deja pasar la petición a la red real:
//
//     if (activeClientIds.size === 0) { return; }   // ← línea ~111 del worker
//
// El navegador termina un Service Worker inactivo (~30 s sin eventos, incluso
// con la pestaña visible). Al reiniciarse, ese set arranca VACÍO y el handshake
// que lo repuebla sólo ocurría en `worker.start()`, que corría UNA vez al montar
// los providers. Resultado: tras un rato de inactividad, la siguiente petición
// se iba al backend real, que devuelve 404 en los endpoints aún no
// implementados → "No se pudo cargar el calendario", y sólo se recuperaba con
// una recarga completa (que vuelve a montar los providers y rehace el
// handshake). Eso es exactamente el Ctrl+F5 que lo arreglaba.
//
// `ensureWorkerReady()` rehace el handshake bajo demanda. Se memoiza durante una
// ventana corta para no pagar el coste en cada request: basta con que sea más
// corta que el tiempo que tarda el navegador en matar al worker.
const HANDSHAKE_TTL_MS = 5_000;

let startPromise: Promise<unknown> | null = null;
let lastHandshakeAt = 0;

/**
 * Reenvía el handshake al Service Worker.
 *
 * ⚠️ NO vale con volver a llamar a `worker.start()`. MSW lleva su propio
 * `readyState` en el JS de la PÁGINA, no en el worker: si ya está en ENABLED,
 * `start()` sale por la puerta de atrás con
 * `"Found a redundant worker.start() call"` y no reenvía nada
 * (`msw/lib/browser` → `if (network.readyState === ENABLED) return`).
 * Como el worker sí ha muerto, su `activeClientIds` sigue vacío y las
 * peticiones se escapan a la red real. Este fue el motivo de que el primer
 * intento de arreglo (2026-07-22) quedara en no-op: desplegado pero inútil.
 *
 * Lo que sí funciona —verificado matando el worker por CDP y volviendo a
 * pedir— es hablarle directamente: `MOCK_ACTIVATE` vuelve a registrar este
 * cliente en el worker recién resucitado.
 */
async function reactivateWorker(): Promise<void> {
  const registration = await navigator.serviceWorker.ready;
  const target = navigator.serviceWorker.controller ?? registration.active;
  target?.postMessage('MOCK_ACTIVATE');
}

export async function ensureWorkerReady(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  // Primer arranque: sí hace falta `start()` (registra el SW e instala los handlers).
  if (!startPromise) {
    startPromise = getWorker()
      .start({
        serviceWorker: { url: '/sw.js' },
        onUnhandledRequest: 'bypass',
        quiet: true,
      })
      .then((value) => {
        lastHandshakeAt = Date.now();
        return value;
      })
      .catch((error) => {
        // No memoizamos el fallo: el siguiente request reintenta. Preferimos
        // reintentar a dejar la app sin transporte mock.
        startPromise = null;
        throw error;
      });
    await startPromise;
    return;
  }

  await startPromise;

  // Ya arrancado: basta con re-anunciarse. Memoizado en una ventana más corta
  // que lo que tarda el navegador en matar un worker inactivo (~30 s).
  if (Date.now() - lastHandshakeAt < HANDSHAKE_TTL_MS) return;

  await reactivateWorker();
  lastHandshakeAt = Date.now();
}

/** Backwards-compat export: legacy code que importaba `worker` directo. */
export const worker = new Proxy({} as SetupWorker, {
  get(_target, prop) {
    return Reflect.get(getWorker(), prop);
  },
});

/**
 * @deprecated El backoffice ahora es app separada (`apps/backoffice/`). Esta
 * función queda como no-op para preservar backwards-compat con código legacy
 * que la importe; eliminar cuando todos los callers desaparezcan.
 */
export async function ensureAdminHandlers(): Promise<void> {
  // No-op: admin handlers viven en apps/backoffice/features/admin/api/mocks/
  // y se cargan automáticamente en el worker MSW del backoffice app.
}

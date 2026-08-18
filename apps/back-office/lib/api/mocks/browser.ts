// MSW browser worker for backoffice.
//
// Mock SELECTIVO: los handlers de los módulos configurados como reales
// (`NEXT_PUBLIC_REAL_BACKOFFICE_MODULES`) se EXCLUYEN del worker, de modo que
// esas peticiones caen al API real (vía `onUnhandledRequest: 'bypass'` en el
// arranque del worker, ver components/providers.tsx). El resto de handlers
// siguen activos → el back-office continúa mockeado para todo lo demás.
//
// Con la env var vacía no se filtra nada (local dev intacto: todo mock).

import { adminAuthHandlers } from "@/features/admin/api/mocks";
import { sikuAdminHandlers } from "@/features/admin/api/mocks/siku-admin.handlers";
import { isRealApiPath } from "@/lib/admin/real-modules";
import { setupWorker } from "msw/browser";

// `handler.info.path` es la URL/patrón del handler (lleva el prefijo absoluto del
// API, p.ej. http://host/api/v1/backoffice/sports-catalog/sports). isRealApiPath
// empareja por el segmento `backoffice/<módulo-real>`.
const activeHandlers = adminAuthHandlers.filter(
	(handler) => !isRealApiPath(String(handler.info.path)),
);

// Panel SIKU: sus handlers interceptan el BFF same-origin (/bff-siku/*), no
// backoffice/*, así que el flip a real usa el MISMO mecanismo con la clave
// sintética `backoffice/siku`: añade `siku` a NEXT_PUBLIC_REAL_BACKOFFICE_MODULES
// y el panel deja de mockearse (la request llega al BFF real → siku-service).
const activeSikuHandlers = isRealApiPath("backoffice/siku")
	? []
	: sikuAdminHandlers;

export const worker = setupWorker(...activeHandlers, ...activeSikuHandlers);

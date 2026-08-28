// Almacén en memoria del CATÁLOGO DE SERVICIOS del mock.
//
// Mismo motivo que `clients-store`: el handler de suscripciones tiene que comprobar que el
// servicio que se contrata existe, y el de servicios tiene que contar cuántas suscripciones
// cuelgan de cada uno. Con el catálogo en un módulo hoja el grafo de imports queda en un
// solo sentido y no hay ciclo.
//
// Y hay una razón funcional además de la técnica: leyendo el JSON directamente, un servicio
// RECIÉN CREADO no existiría para el handler de suscripciones —crear «Plan Invierno» e
// intentar contratárselo a alguien daría 404—. El catálogo tiene que ser uno solo.

import type { BusinessService } from "../contracts/business-services.contract";
import businessServicesFx from "./fixtures/business-services.json";

/** Lo que el catálogo GUARDA. `liveSubscriptions` no está: se deriva al servir. */
export type StoredService = Omit<BusinessService, "liveSubscriptions">;

/** Catálogo vivo. Clon profundo: el fixture importado no se muta jamás. */
let services: StoredService[] = structuredClone(
	businessServicesFx.services,
) as unknown as StoredService[];

/** Lectura. Devuelve una COPIA: nadie muta el catálogo por la puerta de atrás. */
export function readServices(): StoredService[] {
	return structuredClone(services);
}

/** Sustituye el catálogo completo (lo usan las mutaciones del handler). */
export function writeServices(next: StoredService[]): void {
	services = next;
}

/** Reinicio. Sólo lo usan los tests para no arrastrar estado entre bloques. */
export function resetServicesStore(): void {
	services = structuredClone(
		businessServicesFx.services,
	) as unknown as StoredService[];
}

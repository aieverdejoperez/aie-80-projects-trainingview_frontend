// Almacén en memoria de la CARTERA DE CLIENTES del mock.
//
// POR QUÉ ES UN MÓDULO APARTE Y NO VIVE DENTRO DEL HANDLER
//
// Dos handlers necesitan esta lista y se necesitan mutuamente: el de clientes calcula el
// MRR del embudo a partir de las suscripciones, y el de suscripciones resuelve el nombre
// del cliente al contratar. Si cada uno importara el módulo del otro tendríamos un ciclo de
// imports —que en ESM no explota pero deja a uno de los dos leyendo un `undefined` según
// quién cargue primero, y eso se manifiesta como un bug intermitente imposible de leer.
//
// Con el estado en un módulo hoja del que sólo se lee, el grafo queda en un solo sentido:
//   clientes ─┐
//             ├─→ clients-store (aquí)
//   suscripciones ─┘

import type { BusinessClient } from '../contracts/business-clients.contract';
import businessClientsFx from './fixtures/business-clients.json';

/** Cartera viva. Clon profundo: el fixture importado no se muta jamás. */
let clients: BusinessClient[] = structuredClone(
  businessClientsFx.clients,
) as unknown as BusinessClient[];

/** Moneda de la cartera. Constante del fixture. */
export const CLIENTS_CURRENCY = (businessClientsFx as any).currency || 'EUR';

/** Lectura. Devuelve una COPIA: nadie muta la cartera por la puerta de atrás. */
export function readClients(): BusinessClient[] {
  return structuredClone(clients);
}

/** Sustituye la cartera completa (lo usan las mutaciones del handler). */
export function writeClients(next: BusinessClient[]): void {
  clients = next;
}

/** Reinicio. Sólo lo usan los tests para no arrastrar estado entre bloques. */
export function resetClientsStore(): void {
  clients = structuredClone(businessClientsFx.clients) as unknown as BusinessClient[];
}

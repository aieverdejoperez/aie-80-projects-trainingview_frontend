// client-detail-view-props.ts — contrato visual de la ficha de cliente
// (/business/clients/[clientId]). Archivo propio (guard B10) para que un re-export de
// diseño regenere el view sin pisar el contrato.

import type { Subscription } from '../../subscriptions/api/contracts/business-subscriptions.contract';
import type { BusinessClient, ClientStatus } from '../api/contracts/business-clients.contract';
import type { SubscribeSubmit } from './subscribe-modal';

/** Acción del ciclo de vida de una suscripción. Son eventos, no ediciones de un campo. */
export type SubscriptionAction = 'pause' | 'resume' | 'cancel';

export interface ClientDetailViewProps {
  client: BusinessClient | null;
  /** Suscripciones de ESTE cliente, vivas e históricas. */
  subscriptions: Subscription[];
  /** Moneda ISO-4217 de todos los importes de la pantalla. */
  currency: string;
  loading: boolean;
  error: boolean;
  /** `true` si el cliente no existe (404): distinto de un fallo de red. */
  notFound: boolean;
  /** id de la suscripción con una acción en curso, o null. */
  pendingSubscriptionId: string | null;
  /** `true` mientras se guarda un cambio de paso del ciclo de vida. */
  savingStatus: boolean;
  /** `true` si la última acción sobre una suscripción falló. */
  actionError: boolean;
  /** Mover al cliente de paso en el embudo. */
  onChangeStatus: (status: ClientStatus) => void;
  /** Pausar / reanudar / dar de baja una suscripción. */
  onSubscriptionAction: (subscription: Subscription, action: SubscriptionAction) => void;
  /** Abrir el alta de suscripción (contratarle un servicio). */
  onSubscribe: () => void;
}

/** Re-export para que el container tipe el envío sin conocer el modal. */
export type { SubscribeSubmit };

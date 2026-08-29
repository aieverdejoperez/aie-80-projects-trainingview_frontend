// challenge-detail-view-props.ts — contrato visual del detalle de un reto (S8).
//
// Fichero propio (guard B10). La vista es PURA: recibe el reto ya resuelto y los
// callbacks; no sabe de dónde sale ni cómo se pide.

import type { TrainingChallenge } from '../api/contracts/challenges.contract';

export interface ChallengeDetailViewProps {
  /** El reto, o `undefined` mientras carga o si no se ha encontrado. */
  reto?: TrainingChallenge;
  loading: boolean;
  error: boolean;
  /**
   * `true` cuando el reto NO está en la lista que devuelve el servidor.
   *
   * Se distingue de `error` a propósito: «no existe» y «no se ha podido cargar» piden
   * cosas distintas —volver a la lista o reintentar— y con un solo estado la pantalla
   * ofrecería el botón equivocado la mitad de las veces.
   */
  noEncontrado: boolean;
  /** `true` mientras la petición de apuntarse está en vuelo. */
  uniendose: boolean;
  onUnirse: (id: string) => void;
  onRetry: () => void;
}

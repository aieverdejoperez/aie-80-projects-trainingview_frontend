// contracts-view-props.ts — contrato visual de la pantalla train-link/contracts (R038).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.
//
// NOTA: "contract" aquí es el DOMINIO (acuerdo coach↔atleta), no los contratos Zod.

import type { CoachingContract } from '../api/contracts/contracts.contract';

export interface ContractsViewProps {
  contracts: CoachingContract[];
  loading: boolean;
  error: boolean;
}

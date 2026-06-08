// marketing-view-props.ts — contrato visual de la pantalla business/marketing (R035).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { MarketingCampaign } from '../api/contracts/business-marketing.contract';

export interface MarketingViewProps {
  campaigns: MarketingCampaign[];
  /** Código de referido del coach (para compartir). */
  referralCode: string | null;
  loading: boolean;
  error: boolean;
  /** Crear una campaña nueva (delegado al container). */
  onCreateCampaign: () => void;
}

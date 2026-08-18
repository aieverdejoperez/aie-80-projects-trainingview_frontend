// pro-expertise-view-props.ts — CONTRATO de R005.C003 (Deportes y especialización).
// figma-frame: R005.C003

import type { SportCode } from '@/features/onboarding/api/contracts';
import type { OnboardingSportOption } from '../lib/sport-options';

export interface ProExpertiseViewProps {
  /** Deportes ofrecibles, resueltos desde el catálogo (`GET /sports-catalog/sports`). */
  sports: ReadonlyArray<OnboardingSportOption>;
  /** El catálogo aún no ha llegado → esqueleto, nunca pantalla en blanco. */
  catalogPending: boolean;
  /** El catálogo falló → aviso + reintentar; el wizard sigue en pie. */
  catalogError: boolean;
  /** El catálogo respondió sin deportes activos → aviso propio. */
  catalogEmpty: boolean;
  onRetryCatalog: () => void;
  /** `code` de los deportes seleccionados (máx 3). */
  selected: ReadonlyArray<SportCode>;
  /** `code` del deporte principal (especialización) o null. */
  primary: SportCode | null;
  /** Certificaciones (texto libre). */
  certifications: ReadonlyArray<string>;
  saving: boolean;
  canProceed: boolean;
  errorMessage?: string;
  onToggleSport: (code: SportCode) => void;
  onMakePrimary: (code: SportCode) => void;
  onAddCertification: (value: string) => void;
  onRemoveCertification: (value: string) => void;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}

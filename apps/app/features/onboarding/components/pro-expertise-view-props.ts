// pro-expertise-view-props.ts — CONTRATO de R005.C003 (Deportes y especialización).
// figma-frame: R005.C003

import type { SportSlug } from '@/features/onboarding/api/contracts';

export interface ProExpertiseViewProps {
  /** Deportes seleccionados (máx 3). */
  selected: ReadonlyArray<SportSlug>;
  /** Deporte principal (especialización) o null. */
  primary: SportSlug | null;
  /** Certificaciones (texto libre). */
  certifications: ReadonlyArray<string>;
  /** Etiquetas localizadas por slug. */
  sportLabels: Record<SportSlug, string>;
  saving: boolean;
  canProceed: boolean;
  errorMessage?: string;
  onToggleSport: (slug: SportSlug) => void;
  onMakePrimary: (slug: SportSlug) => void;
  onAddCertification: (value: string) => void;
  onRemoveCertification: (value: string) => void;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}

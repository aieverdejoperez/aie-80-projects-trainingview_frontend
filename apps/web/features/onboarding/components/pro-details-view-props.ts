// pro-details-view-props.ts — CONTRATO de R005.C002 (Datos profesionales).
// figma-frame: R005.C002
// SSoT de la costura view↔container (split-on-export, guard B10). El re-import
// NO sobrescribe este archivo: solo puede AÑADIR props (opcionales/con default).

import type { WorkModality } from '@/features/onboarding/api/contracts';

export interface ProDetailsViewProps {
  professionalName: string;
  publicAlias: string;
  bio: string;
  languages: ReadonlyArray<string>;
  yearsExperience: string;
  baseLocation: string;
  workModality: WorkModality;
  /** Iniciales para el avatar placeholder (deriva del nombre). */
  initials: string;
  /** Deporte principal a mostrar en la vista previa (label localizado o null). */
  previewSport: string | null;
  saving: boolean;
  canProceed: boolean;
  errorMessage?: string;
  onNameChange: (v: string) => void;
  onAliasChange: (v: string) => void;
  onBioChange: (v: string) => void;
  onAddLanguage: (v: string) => void;
  onRemoveLanguage: (v: string) => void;
  onYearsChange: (v: string) => void;
  onLocationChange: (v: string) => void;
  onModalityChange: (v: WorkModality) => void;
  onBack: () => void;
  onSkip: () => void;
  onNext: () => void;
}

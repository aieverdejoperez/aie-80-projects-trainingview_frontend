// pro-verify-processing-view-props.ts — CONTRATO de R005.C005 (KYC processing).
// figma-frame: R005.C005

export interface ProVerifyProcessingViewProps {
  /** Índice del paso del timeline en curso (0-based). Los previos = completados. */
  activeTimelineStep: number;
  /** Horas estimadas restantes (del status KYC). */
  estimatedHours: number;
  onSkip: () => void;
  onContinue: () => void;
}

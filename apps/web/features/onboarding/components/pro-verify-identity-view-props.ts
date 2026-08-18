// pro-verify-identity-view-props.ts — CONTRATO de R005.C004 (KYC upload).
// figma-frame: R005.C004

export interface KycDocFile {
  /** Nombre del archivo subido. */
  fileName: string;
  /** Tamaño legible (ej. "2.4 MB"). */
  sizeLabel: string;
}

export interface ProVerifyIdentityViewProps {
  /** Documento de identidad subido (null = pendiente). */
  identityDoc: KycDocFile | null;
  /** Justificante de actividad subido (null = pendiente). */
  activityDoc: KycDocFile | null;
  saving: boolean;
  canSubmit: boolean;
  errorMessage?: string;
  /** Simula la selección de un documento (mock — sin storage real). */
  onSelectIdentity: () => void;
  onSelectActivity: () => void;
  onReplaceIdentity: () => void;
  onBack: () => void;
  onSkip: () => void;
  onSubmit: () => void;
}

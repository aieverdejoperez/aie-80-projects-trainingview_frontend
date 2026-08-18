// pro-verified-view-props.ts — CONTRATO de R005.C006 (KYC verificado).
// figma-frame: R005.C006

export interface ProVerifiedViewProps {
  /** Nombre del coach a mostrar en el certificado. */
  coachName: string;
  /** Subtítulo del certificado (deporte · experiencia). */
  coachSubtitle: string;
  /** Fecha de verificación legible o null. */
  verifiedAt: string | null;
  /** Validez hasta legible o null. */
  validUntil: string | null;
  /** Id del certificado o null. */
  certificateId: string | null;
  onSkip: () => void;
  onContinue: () => void;
}

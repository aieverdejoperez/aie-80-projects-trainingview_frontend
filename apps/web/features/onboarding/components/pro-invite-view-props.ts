// pro-invite-view-props.ts — CONTRATO de R005.C009 (Invitar deportista).
// figma-frame: R005.C009

export interface ProInviteViewProps {
  /** URL pública de invitación (o null mientras se genera). */
  inviteUrl: string | null;
  /** Nº de invitaciones aceptadas hasta ahora. */
  acceptedCount: number;
  /** Email en el campo de invitación directa. */
  email: string;
  /** true tras copiar el enlace (feedback efímero). */
  copied: boolean;
  /** Estado del envío de email: idle | sending | sent. */
  emailStatus: 'idle' | 'sending' | 'sent';
  /** Generando el enlace en el primer render. */
  loadingLink: boolean;
  /** Persistencia de completar onboarding en curso. */
  finishing: boolean;
  errorMessage?: string;
  onEmailChange: (v: string) => void;
  onCopyLink: () => void;
  onSendEmail: () => void;
  onSkip: () => void;
  onFinish: () => void;
}

// Contrato de props de MagicLinkView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Solicitud de enlace mágico de LOGIN (TV-547): form de email + estado "enviado".

export interface MagicLinkViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  sent: boolean;
  cooldownSeconds: number;
  sentToEmail: string;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
}

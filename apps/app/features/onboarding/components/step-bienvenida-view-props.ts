// step-bienvenida-view-props.ts — CONTRATO de la pantalla Bienvenida (frame R004.C001).
// SSoT de la costura view↔container (split-on-export, guard B10). El re-import NO
// sobrescribe este archivo: solo puede AÑADIR props (opcionales/con default).

import type { LucideIcon } from 'lucide-react';

export interface WelcomeValueProp {
  icon: LucideIcon;
  title: string;
  body: string;
}

export interface StepBienvenidaViewProps {
  /** Headline saludo (incluye el nombre si está disponible). */
  headline: string;
  eyebrow: string;
  subtitle: string;
  valueProps: ReadonlyArray<WelcomeValueProp>;
  ctaStartLabel: string;
  laterSettingsLabel: string;
  durationMicrocopy: string;
  /** Href del enlace "configurar más tarde" (saltar a /home). */
  laterSettingsHref: string;
  submitting: boolean;
  onStart: () => void;
}

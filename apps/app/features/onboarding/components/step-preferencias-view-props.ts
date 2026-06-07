// step-preferencias-view-props.ts — CONTRATO de la pantalla Preferencias (frame R004.C050).
// SSoT de la costura view↔container (split-on-export, guard B10). Paso FINAL.

import type { IntegrationProvider, SessionDuration } from '../api/contracts';

export type IntegrationStatus = 'idle' | 'connecting' | 'connected';
export type SikuTone = 'friendly' | 'pro' | 'strict';

export interface PreferenciasIntegrations {
  garmin: IntegrationStatus;
  strava: IntegrationStatus;
  apple_health: IntegrationStatus;
}

export interface StepPreferenciasViewProps {
  weekly: number;
  duration: SessionDuration;
  /** Matriz de disponibilidad: clave `${day}-${hour}` → seleccionado. */
  matrix: Record<string, boolean>;
  integrations: PreferenciasIntegrations;
  healthConsent: boolean;
  sikuTone: SikuTone;
  saving: boolean;
  errorMessage?: string;
  onWeeklyChange: (value: number) => void;
  onDurationChange: (value: SessionDuration) => void;
  onToggleSlot: (day: number, slot: 'morning' | 'midday' | 'evening') => void;
  onConnect: (provider: IntegrationProvider) => void;
  onHealthConsentChange: (value: boolean) => void;
  onSikuToneChange: (tone: SikuTone) => void;
  onNext: () => Promise<boolean> | boolean;
}

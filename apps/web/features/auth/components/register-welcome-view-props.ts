// Contrato de props de RegisterWelcomeView (split-on-export).
// View = presentación pura; el container produce estos props.
//
// Paso 2 del wizard "¿Cuál es tu enfoque?" (R002.C008): elección de intent
// (athlete/pro/business). RN-A-000: solo persiste users.initial_intent.

import type { AuthInitialIntent } from '../api/contracts';

export interface RegisterWelcomeViewProps {
  selected: AuthInitialIntent;
  submitting: boolean;
  onSelect: (intent: AuthInitialIntent) => void;
  onContinue: () => void;
  onSkip: () => void;
  onBack: () => void;
}

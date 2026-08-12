// challenges-view-props.ts — contrato visual de social-training/challenges (R024).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { TrainingChallenge } from '../api/contracts/challenges.contract';

export interface ChallengesViewProps {
  challenges: TrainingChallenge[];
  loading: boolean;
  error: boolean;
  /** id del reto con una acción join en curso (o null). */
  pendingId: string | null;
  onJoin: (challenge: TrainingChallenge) => void;
}

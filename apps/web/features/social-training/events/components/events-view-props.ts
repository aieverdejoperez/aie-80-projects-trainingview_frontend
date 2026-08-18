// events-view-props.ts — contrato visual de social-training/events (R026).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { TrainingEvent } from '../api/contracts/events.contract';

export interface EventsViewProps {
  events: TrainingEvent[];
  loading: boolean;
  error: boolean;
  /** id del evento con una acción rsvp en curso (o null). */
  pendingId: string | null;
  onRsvp: (event: TrainingEvent) => void;
}

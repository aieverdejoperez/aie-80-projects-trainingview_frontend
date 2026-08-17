import type { EventContext } from './context';
import type { EventId } from './events';

export interface EventPayload {
  id: EventId;
  ctx: EventContext;
  props?: Record<string, unknown>;
}

export type EventAdapter = (events: EventPayload[]) => void;

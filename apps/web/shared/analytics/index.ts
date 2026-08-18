// Public surface — import only from this barrel:
//   import { useTrack, track, Events, type EventId } from '@/shared/analytics'

export { Events, eventSpec, type EventId, type EventSpec } from './events';
export type { EventContext } from './context';
export { getContext } from './context';
export type { EventCategory } from './consent';
export { isConsented, grant } from './consent';
export { useTrack } from './use-track';
export { track } from './track';
export { flush, registerAdapter, clearAdapters } from './batch';
export type { EventAdapter, EventPayload } from './types';

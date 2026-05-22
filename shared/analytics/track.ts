// Imperative emit — usable from non-React contexts (server actions client
// effects, listeners, store middleware). Inside components prefer `useTrack`.

import { enqueue } from './batch'
import { isConsented } from './consent'
import { getContext } from './context'
import { eventSpec, type EventId } from './events'

export function track(id: EventId, props?: Record<string, unknown>): void {
  const spec = eventSpec(id)
  if (!isConsented(spec.category)) return
  enqueue({ id, ctx: getContext(), props })
}

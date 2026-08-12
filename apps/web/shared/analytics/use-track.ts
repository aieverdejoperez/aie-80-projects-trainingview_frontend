"use client";

import { useCallback } from "react";
import type { EventId } from "./events";
import { track } from "./track";

/**
 * React hook that returns a stable `track` function. Use this from components.
 * The returned function is referentially stable across renders, so it is safe
 * to pass to `useEffect` dependency arrays or to memoized children.
 */
export function useTrack(): (
	id: EventId,
	props?: Record<string, unknown>,
) => void {
	return useCallback((id, props) => track(id, props), []);
}

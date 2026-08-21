// Global Vitest setup — loaded before every test file.
// Configures @testing-library/react matchers + cleans up the DOM between tests.

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect } from 'vitest';
import * as matchers from 'vitest-axe/matchers';

expect.extend(matchers);

import { clearAdapters } from '@/shared/analytics';

// jsdom no implementa ResizeObserver. Radix (`@radix-ui/react-popover` vía
// `react-use-size`) lo usa para medir el trigger en cuanto se monta un Popover —
// ningún test anterior había abierto uno, así que este hueco no se había notado:
// `ReferenceError: ResizeObserver is not defined` en cualquier click que abra un
// `Popover.Root` (EditPopover, PopoverContent, menús de acciones…).
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  // Reset the analytics adapter list so tests do not leak emissions into each
  // other. Tests that want to assert tracking register a spy adapter via
  // registerAdapter from @/shared/analytics.
  clearAdapters();
});

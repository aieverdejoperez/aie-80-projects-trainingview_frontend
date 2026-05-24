// Global Vitest setup — loaded before every test file.
// Configures @testing-library/react matchers + cleans up the DOM between tests.

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

import { clearAdapters } from '@/shared/analytics';

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  // Reset the analytics adapter list so tests do not leak emissions into each
  // other. Tests that want to assert tracking register a spy adapter via
  // registerAdapter from @/shared/analytics.
  clearAdapters();
});

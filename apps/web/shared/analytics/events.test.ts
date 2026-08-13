// Smoke tests for the analytics registry. Catches typos and category drift.

import { describe, expect, it } from 'vitest';

import { type EventId, Events, eventSpec } from './events';

describe('Events registry', () => {
  it('is non-empty', () => {
    expect(Object.keys(Events).length).toBeGreaterThan(10);
  });

  it('uses lowercase dotted ids', () => {
    for (const id of Object.keys(Events)) {
      expect(id).toMatch(/^[a-z0-9_]+(\.[a-z0-9_]+)+$/);
    }
  });

  it('each event has a category and a description', () => {
    for (const id of Object.keys(Events) as EventId[]) {
      const spec = eventSpec(id);
      expect(spec.category).toMatch(/^(necessary|analytics|marketing)$/);
      expect(spec.description.length).toBeGreaterThan(5);
    }
  });

  it('login events sit in necessary so they survive consent rejection', () => {
    expect(eventSpec('auth.login.submit').category).toBe('necessary');
    expect(eventSpec('auth.login.success').category).toBe('necessary');
    expect(eventSpec('auth.logout').category).toBe('necessary');
  });

  it('marketing events are properly categorized', () => {
    expect(eventSpec('landing.pricing.plan.select').category).toBe('marketing');
  });
});

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { grant, isConsented } from './consent';

function clearCookies() {
  for (const c of document.cookie.split('; ')) {
    const name = c.split('=')[0];
    if (name) document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
}

describe('consent', () => {
  beforeEach(clearCookies);
  afterEach(clearCookies);

  it('necessary is always granted, regardless of state', () => {
    expect(isConsented('necessary')).toBe(true);
  });

  it('grant + isConsented round-trips analytics and marketing', () => {
    grant(['analytics']);
    expect(isConsented('analytics')).toBe(true);
    expect(isConsented('marketing')).toBe(false);

    grant(['analytics', 'marketing']);
    expect(isConsented('analytics')).toBe(true);
    expect(isConsented('marketing')).toBe(true);

    grant([]);
    expect(isConsented('analytics')).toBe(false);
    expect(isConsented('marketing')).toBe(false);
  });
});

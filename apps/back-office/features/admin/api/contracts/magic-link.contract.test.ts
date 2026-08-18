import { describe, expect, it, vi } from 'vitest';

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: { post: vi.fn() } }),
  { virtual: true },
);

import {
  BackofficeMagicLinkRequestSchema,
  BackofficeMagicLinkResponseSchema,
} from './magic-link.contract';

describe('BackofficeMagicLinkRequestSchema', () => {
  it('accepts a trimmed email payload', () => {
    expect(
      BackofficeMagicLinkRequestSchema.parse({
        email: ' platform.admin@trainingview.test ',
      }),
    ).toEqual({ email: 'platform.admin@trainingview.test' });
  });
});

describe('BackofficeMagicLinkResponseSchema', () => {
  it('accepts the sent=false anti-enum response without timing fields', () => {
    expect(BackofficeMagicLinkResponseSchema.parse({ sent: false })).toEqual({
      sent: false,
      expiresAt: undefined,
      cooldownSeconds: undefined,
      verificationToken: undefined,
    });
  });

  it('requires timing fields when sent=true', () => {
    expect(
      BackofficeMagicLinkResponseSchema.parse({
        sent: true,
        expiresAt: '2099-12-31T23:59:59.000Z',
        cooldownSeconds: 60,
        verificationToken: 'mock-magic-link-token',
      }),
    ).toEqual({
      sent: true,
      expiresAt: '2099-12-31T23:59:59.000Z',
      cooldownSeconds: 60,
      verificationToken: 'mock-magic-link-token',
    });
  });
});

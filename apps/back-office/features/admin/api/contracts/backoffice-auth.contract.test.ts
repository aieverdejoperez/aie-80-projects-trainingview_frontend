import { describe, expect, it, vi } from 'vitest';

(vi.mock as unknown as (id: string, factory: () => unknown, options?: unknown) => void)(
  '@shared/api',
  () => ({ apiClient: { post: vi.fn() } }),
  { virtual: true },
);

import {
  BackofficePasswordRecoveryResponseSchema,
  BackofficeRecoveryConfirmResponseSchema,
} from './backoffice-auth.contract';

describe('BackofficePasswordRecoveryResponseSchema', () => {
  it('accepts the real backend success payload', () => {
    expect(
      BackofficePasswordRecoveryResponseSchema.parse({
        sent: true,
        cooldownSeconds: 60,
      }),
    ).toEqual({
      sent: true,
      cooldownSeconds: 60,
      verificationToken: undefined,
    });
  });
});

describe('BackofficeRecoveryConfirmResponseSchema', () => {
  it('accepts the real backend success payload', () => {
    expect(BackofficeRecoveryConfirmResponseSchema.parse({ success: true })).toEqual({
      success: true,
    });
  });
});

import { describe, expect, it, vi } from 'vitest';

const apiClientMock = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock('@shared/api', () => ({ apiClient: apiClientMock }));
import {
  TwoFactorEnrollmentResultSchema,
  TwoFactorEnrollmentSchema,
  TwoFactorStatusSchema,
  disableTwoFactor,
} from './security.contract';

describe('backoffice 2FA contract', () => {
  it('accepts the strict status shape', () => {
    expect(
      TwoFactorStatusSchema.parse({
        status: 'enabled',
        isEnabled: true,
        enabledAt: '2026-07-15T10:00:00.000Z',
        enrollmentExpiresAt: null,
      }),
    ).toEqual({
      status: 'enabled',
      isEnabled: true,
      enabledAt: '2026-07-15T10:00:00.000Z',
      enrollmentExpiresAt: null,
    });
  });

  it('rejects extra fields in the status response', () => {
    expect(() =>
      TwoFactorStatusSchema.parse({
        status: 'disabled',
        isEnabled: false,
        enabledAt: null,
        enrollmentExpiresAt: null,
        secret: 'must-not-leak',
      }),
    ).toThrow();
  });

  it('rejects an incomplete status response', () => {
    expect(() => TwoFactorStatusSchema.parse({ status: 'enabled', isEnabled: true })).toThrow();
  });

  it('uses POST for the 2FA disable endpoint with the contract payload', async () => {
    const json = vi.fn().mockResolvedValue({ ok: true });
    apiClientMock.post.mockReturnValue({ json });

    await disableTwoFactor('current-password', '123456');

    expect(apiClientMock.post).toHaveBeenCalledWith('backoffice/auth/2fa/disable', {
      json: { current_password: 'current-password', totp_code: '123456' },
    });
  });

  it('requires the QR enrollment shape', () => {
    expect(() =>
      TwoFactorEnrollmentSchema.parse({
        enrollment_id: 'enrollment-1',
        qr_code_data_url: 'data:image/png;base64,AA==',
        secret: 'JBSWY3DPEHPK3PXP',
        uri: 'otpauth://totp/TrainingView:user@example.com?secret=JBSWY3DPEHPK3PXP',
      }),
    ).not.toThrow();
  });

  it('requires exactly ten recovery codes', () => {
    const valid = {
      enrolled: true as const,
      recovery_codes: Array.from({ length: 10 }, (_, i) => `CODE-${i}`),
    };
    expect(TwoFactorEnrollmentResultSchema.parse(valid)).toEqual(valid);
    expect(() =>
      TwoFactorEnrollmentResultSchema.parse({
        enrolled: true,
        recovery_codes: ['one'],
      }),
    ).toThrow();
  });
});

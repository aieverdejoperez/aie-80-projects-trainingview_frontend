import { AuthLoginResponseSchema } from '@/features/auth/api/contracts/login.contract';
import { describe, expect, it } from 'vitest';

// Verifica que el contrato de login es STRICT: exige los 5 campos canónicos del
// backend (AuthSessionResponse) y falla ruidoso si falta alguno. Es el objetivo
// del endurecimiento (docs/audits/CONTRACT_AUDIT_2026-06-03.md).

const validSession = {
  userId: '11111111-1111-4111-8111-111111111111',
  sessionId: '22222222-2222-4222-8222-222222222222',
  accessToken: 'tok',
  accessTokenExpiresAt: '2030-01-01T00:00:00.000Z',
  refreshTokenExpiresAt: '2030-01-08T00:00:00.000Z',
};

describe('AuthLoginResponseSchema (strict)', () => {
  it('parsea una sesión válida del backend y la normaliza', () => {
    const r = AuthLoginResponseSchema.parse(validSession);
    expect(r.user_id).toBe(validSession.userId);
    expect(r.access_token).toBe('tok');
    expect(r.requires_2fa).toBe(false);
    expect(r.challenge_token).toBeNull();
  });

  it('FALLA si falta un campo requerido (el backend debe garantizarlo)', () => {
    const { accessToken, ...incomplete } = validSession;
    void accessToken;
    expect(AuthLoginResponseSchema.safeParse(incomplete).success).toBe(false);
  });

  it('FALLA con userId no-uuid', () => {
    expect(AuthLoginResponseSchema.safeParse({ ...validSession, userId: 'no-uuid' }).success).toBe(
      false,
    );
  });

  it('RECHAZA el formato legacy anidado user/token (ya no se tolera)', () => {
    const legacy = {
      user: { id: validSession.userId, email: 'a@b.com' },
      token: { access: 'x', refresh: 'y', expires_at: '2030-01-01T00:00:00Z' },
      requires_2fa: false,
    };
    expect(AuthLoginResponseSchema.safeParse(legacy).success).toBe(false);
  });

  it('acepta fechas con offset del backend .NET (ej +00:00, no solo Z)', () => {
    const withOffset = {
      ...validSession,
      accessTokenExpiresAt: '2030-01-01T00:00:00+00:00',
      refreshTokenExpiresAt: '2030-01-08T02:30:00+02:00',
    };
    expect(AuthLoginResponseSchema.safeParse(withOffset).success).toBe(true);
  });

  it('parsea el reto 2FA (challenge) y expone requires_2fa', () => {
    const r = AuthLoginResponseSchema.parse({
      requires2fa: true,
      challengeToken: 'challenge-123',
    });
    expect(r.requires_2fa).toBe(true);
    expect(r.challenge_token).toBe('challenge-123');
  });
});

'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { OtpInput } from '@/components/ui/otp-input';
import { twoFaVerifyRequest } from '@/lib/api/contracts/auth.contract';
import { useAuthStore } from '@/lib/auth/store';

// CMP-R01.C04-AUTH-TwoFaForm — R01.C04 2FA Input + error state.

export function TwoFaForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const challenge = searchParams.get('challenge') ?? '';
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);

  async function submit(value: string) {
    if (!challenge) {
      setError('Tu sesión ha caducado. Vuelve a iniciar sesión.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await twoFaVerifyRequest({ challenge_token: challenge, code: value });
      const accessToken = response.access_token ?? response.accessToken ?? response.token.access;
      const sessionId = response.session_id ?? response.sessionId ?? null;
      login(response.user.email, accessToken, sessionId);
      router.push('/inicio');
      router.refresh();
    } catch {
      setError('Código incorrecto. Revisa tu app de autenticación.');
      setAttemptsLeft((prev) => (prev === null ? 4 : prev - 1));
      setCode('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5" data-component-id="CMP-R01.C04-AUTH-TwoFaForm">
      {error && (
        <Alert tone="danger" title="Verificación fallida">
          {error}
          {attemptsLeft !== null && attemptsLeft > 0 && (
            <>
              <br />
              Te quedan {attemptsLeft} intentos antes del bloqueo.
            </>
          )}
        </Alert>
      )}

      <div className="flex flex-col items-center gap-3">
        <OtpInput
          value={code}
          onChange={setCode}
          onComplete={submit}
          autoFocus
          invalid={!!error}
          disabled={submitting}
          aria-describedby="otp-hint"
        />
        <p id="otp-hint" className="text-[12px] text-[color:var(--color-text-muted)]">
          Introduce el código de 6 dígitos de tu app de autenticación.
        </p>
      </div>

      <Button
        type="button"
        full
        disabled={code.length !== 6 || submitting}
        onClick={() => submit(code)}
      >
        {submitting ? 'Verificando…' : 'Verificar código'}
      </Button>

      <div className="flex flex-col gap-1 text-center text-[13px]">
        <Link
          href="/login/2fa/recovery"
          className="font-medium text-[color:var(--color-primary)] hover:underline"
        >
          Usar código de recuperación
        </Link>
        <Link href="/login" className="text-[color:var(--color-text-muted)] hover:underline">
          Cancelar
        </Link>
      </div>
    </div>
  );
}

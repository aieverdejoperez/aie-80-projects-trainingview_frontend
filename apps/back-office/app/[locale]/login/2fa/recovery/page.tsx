'use client';

import { backofficeTwoFactorRecoveryRequest } from '@/features/admin/api/contracts/backoffice-auth.contract';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { BrandLockup } from '@shared/ui';
import { safeInternalPath } from '@shared/utils/safe-path';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

export default function AdminTwoFactorRecoveryPage() {
  return (
    <Suspense fallback={null}>
      <AdminTwoFactorRecoveryContent />
    </Suspense>
  );
}

function AdminTwoFactorRecoveryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const challenge = searchParams.get('challenge') ?? '';
  const continueTo = safeInternalPath(searchParams.get('continue'), ADMIN_ROUTES.dashboard());
  const emailHint = searchParams.get('email') ?? '';
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sessionLogin = useAdminSessionStore((state) => state.login);
  const setRole = useAdminPermissionStore((state) => state.setRole);

  const backHref =
    ADMIN_ROUTES.login.twoFa() +
    '?challenge=' +
    encodeURIComponent(challenge) +
    '&continue=' +
    encodeURIComponent(continueTo);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !challenge || code.length < 8) return;

    setLoading(true);
    setError(null);
    try {
      const response = await backofficeTwoFactorRecoveryRequest({
        challenge,
        recovery_code: code.trim().toUpperCase(),
      });

      if (response.ok !== true || !response.user) {
        throw new Error('Invalid recovery response');
      }

      const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
      sessionLogin(
        {
          ...response.user,
          twoFactorVerified: true,
          expiresAt,
          avatarUrl: null,
        },
        true,
        'session',
      );
      setRole(response.user.role);
      router.push(continueTo);
      router.refresh();
    } catch {
      setError('No se pudo validar el código de recuperación. Inténtalo de nuevo.');
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C002-2fa-recovery"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--brand-v2-color-surface-page)] lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-8 bg-[var(--brand-v2-color-surface-hero-bg)] px-6 py-8 lg:justify-between lg:px-16 lg:py-12"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div>
          <BrandLockup />
          <span className="mt-2 block font-mono text-xs font-bold uppercase tracking-[0.18em] text-[color:var(--color-accent)]">
            Backoffice
          </span>
        </div>
        <div>
          <p className="font-[family-name:var(--font-display)] text-5xl font-semibold italic leading-none text-white">
            Recupera
            <br />
            tu acceso.
          </p>
          <p className="mt-6 max-w-md text-sm text-white/70">
            Usa uno de tus códigos de recuperación de un solo uso para completar el reto 2FA.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center bg-[var(--brand-v2-color-surface-page)] px-6 py-10 lg:px-20">
        <div className="w-full max-w-md">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
            Backoffice · 2FA
          </span>
          <h1 className="mt-3 text-3xl font-semibold text-[color:var(--color-text-strong)]">
            Código de recuperación
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[color:var(--color-text-muted)]">
            Introduce un código válido. Cada código solo puede utilizarse una vez.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-md border border-[color:var(--color-primary-deep)]/30 bg-[color:var(--color-primary-deep)]/10 px-3 py-2 text-sm text-[color:var(--color-primary-deep)]"
              >
                {error}
              </div>
            )}

            <label className="flex flex-col gap-2 text-sm font-semibold text-[color:var(--color-text-strong)]">
              Código de recuperación
              <input
                type="text"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                autoComplete="one-time-code"
                autoCapitalize="characters"
                maxLength={32}
                placeholder="XXXXXXXXXX"
                disabled={loading}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-3 font-mono tracking-widest outline-none focus:border-[color:var(--color-primary)] disabled:opacity-50"
              />
            </label>

            <button
              type="submit"
              disabled={loading || !challenge || code.length < 8}
              className="rounded-md bg-[color:var(--color-primary)] px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Verificando…' : 'Usar código de recuperación'}
            </button>

            <Link
              href={backHref}
              className="text-center text-sm text-[color:var(--color-text-muted)] underline-offset-4 hover:underline"
            >
              Volver al código de la app autenticadora
            </Link>
          </form>
        </div>
      </main>
    </div>
  );
}

'use client';

import { AdminLoginForm } from '@/components/admin/admin-login-form';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { MOCK_ADMIN_PASSWORD, MOCK_ADMIN_USERS } from '@/lib/admin/mock-fixtures';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

// PAGE-R-admin.C001-login-strict — login estricto anti-enumeración (EJ-02).
// Consume AdminLoginForm que emite contract real /auth/admin/login con MSW.
// Tras éxito → redirect /admin/login/2fa?challenge=...&email=...&continue=...

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const fromLogout = searchParams.get('logout') === '1';
  const sessionExpired = searchParams.get('reason') === 'session_expired';
  const continueTo = searchParams.get('continue') ?? '/admin/dashboard';
  const isStepUp = searchParams.get('stepUp') === 'true';
  const stepUpEmail = searchParams.get('email') ?? '';
  const isMockApi = isMockAdminApi();

  // Dev helper · click credencial mock prefill email · también acepta stepUp.
  const [prefillEmail, setPrefillEmail] = useState<string>(stepUpEmail);

  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
  }, []);

  function handleLoginSuccess({
    challenge,
    email,
  }: {
    challenge: string;
    email: string;
    continueTo: string;
  }) {
    const url = new URL('/admin/login/2fa', window.location.origin);
    url.searchParams.set('challenge', challenge);
    url.searchParams.set('email', email);
    url.searchParams.set('continue', continueTo);
    router.push(`${url.pathname}${url.search}`);
  }

  return (
    <div className="min-h-screen bg-[color:var(--color-bg)]">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-2">
        {/* Branding side · gradient navy fijo, color text inline (token-audit safe) */}
        <aside
          className="hidden flex-col justify-between p-10 lg:flex"
          style={{
            background: 'linear-gradient(160deg, var(--color-primary-deep), var(--color-primary))',
            color: 'rgb(255 255 255 / 0.95)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-lg)] text-[14px] font-extrabold tracking-tight backdrop-blur"
              style={{ background: 'rgb(255 255 255 / 0.15)' }}
            >
              TV
            </div>
            <div className="flex flex-col">
              <span className="font-[family-name:var(--font-display)] text-[16px] font-bold leading-none tracking-[-0.02em]">
                TRAININGVIEW
              </span>
              <span
                className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{ color: 'rgb(255 255 255 / 0.8)' }}
              >
                BACKOFFICE
              </span>
            </div>
          </div>

          <div>
            <div
              className="mb-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: 'rgb(255 255 255 / 0.7)' }}
            >
              Acceso restringido
            </div>
            <h1 className="font-[family-name:var(--font-display)] text-[36px] font-semibold leading-[1.1] tracking-[-0.025em]">
              Portal de
              <br />
              administración.
            </h1>
            <p
              className="mt-3 max-w-sm text-[13.5px] leading-relaxed"
              style={{ color: 'rgb(255 255 255 / 0.85)' }}
            >
              {isMockApi
                ? 'Solo personal autorizado. 2FA obligatorio. Toda acción queda registrada en audit log.'
                : 'Solo personal autorizado. Acceso directo contra backend real con sesión HTTP segura.'}
            </p>
          </div>

          <div
            className="text-[10.5px] font-mono uppercase tracking-[0.14em]"
            style={{ color: 'rgb(255 255 255 / 0.55)' }}
          >
            R025 · executive-grade access
          </div>
        </aside>

        {/* Form side */}
        <section className="flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-[400px]">
            {fromLogout && (
              <div
                role="status"
                className="mb-4 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] text-[color:var(--color-text-muted)]"
              >
                Sesión cerrada correctamente.
              </div>
            )}
            {sessionExpired && (
              <div
                role="status"
                className="mb-4 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] text-[color:var(--color-text-muted)]"
              >
                Tu sesión 2FA caducó. Vuelve a identificarte.
              </div>
            )}
            {isStepUp && isMockApi && (
              <div
                role="status"
                className="mb-4 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] text-[color:var(--color-text-muted)]"
                data-component-id="CMP-R-admin.C001-StepUpBanner"
              >
                Continuación de tu sesión global. Confirma tus credenciales admin para acceder al
                backoffice.
              </div>
            )}

            <div className="mb-6">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
                Backoffice · acceso
              </div>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
                Identifícate
              </h2>
              <p className="mt-1 text-[13px] text-[color:var(--color-text-muted)]">
                {isMockApi
                  ? 'Rechazamos no-admins con error genérico (anti-enumeración).'
                  : 'Backoffice real: usa cualquiera de las 3 cuentas por defecto para validar el login.'}
              </p>
            </div>

            <AdminLoginForm
              continueTo={continueTo}
              onSuccess={handleLoginSuccess}
              defaultEmail={prefillEmail}
            />

            {/* Dev helper · solo NODE_ENV !== production */}
            {process.env.NODE_ENV !== 'production' && isMockApi && (
              <div className="mt-6 rounded-lg border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3">
                <div className="mb-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
                  Dev · credenciales mock
                </div>
                <ul className="flex flex-col gap-1 font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {MOCK_ADMIN_USERS.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        className="block w-full text-left transition-colors hover:text-[color:var(--color-primary)]"
                        onClick={() => setPrefillEmail(u.email)}
                      >
                        <span className="font-semibold text-[color:var(--color-text)]">
                          {u.role}
                        </span>{' '}
                        · {u.email}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 text-[10.5px] text-[color:var(--color-text-faint)]">
                  Password (todos):{' '}
                  <code className="rounded bg-[color:var(--color-surface)] px-1">
                    {MOCK_ADMIN_PASSWORD}
                  </code>{' '}
                  · 2FA:{' '}
                  <code className="rounded bg-[color:var(--color-surface)] px-1">123456</code>
                </div>
              </div>
            )}
            {process.env.NODE_ENV !== 'production' && !isMockApi && (
              <div className="mt-6 rounded-lg border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3">
                <div className="mb-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
                  Dev · credenciales backend real
                </div>
                <ul className="flex flex-col gap-1 font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {REAL_ADMIN_USERS.map((u) => (
                    <li key={u.email}>
                      <button
                        type="button"
                        className="block w-full text-left transition-colors hover:text-[color:var(--color-primary)]"
                        onClick={() => setPrefillEmail(u.email)}
                      >
                        <span className="font-semibold text-[color:var(--color-text)]">
                          {u.role}
                        </span>{' '}
                        · {u.email}
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 text-[10.5px] text-[color:var(--color-text-faint)]">
                  Password (todos):{' '}
                  <code className="rounded bg-[color:var(--color-surface)] px-1">
                    {MOCK_ADMIN_PASSWORD}
                  </code>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

const REAL_ADMIN_USERS = [
  { email: 'super.admin@trainingview.test', role: 'super_admin' },
  { email: 'platform.admin@trainingview.test', role: 'platform_admin' },
  { email: 'compliance@trainingview.test', role: 'compliance' },
] as const;

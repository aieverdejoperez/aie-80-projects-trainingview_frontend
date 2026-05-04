'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { findMockAdmin, MOCK_ADMIN_PASSWORD, MOCK_ADMIN_USERS } from '@/lib/admin/mock-fixtures';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { useEffect } from 'react';
import { cn } from '@/lib/utils/cn';

// PAGE-R025-login-stub — stub EJECUCIÓN 01.
// Login estricto anti-enum REAL con form + 2FA + lockout: EJECUCIÓN 02.
// Por ahora: form mínimo + lista de credenciales mock visible (solo dev).

const LOCKOUT_MAX_ATTEMPTS = 5;

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const fromLogout = searchParams.get('logout') === '1';
  const continueTo = searchParams.get('continue') ?? '/admin/dashboard';

  // Aplicar theme admin en login también.
  useEffect(() => {
    const theme = getThemeById('data-executive');
    if (theme) applyTheme(theme);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (attempts >= LOCKOUT_MAX_ATTEMPTS) {
      setError('Cuenta bloqueada temporalmente.');
      setSubmitting(false);
      return;
    }

    // Mensaje genérico anti-enumeración (ADR admin-001 + ADR admin-002).
    const GENERIC_ERROR = 'Credenciales no válidas.';

    const user = findMockAdmin(email);
    if (!user || password !== MOCK_ADMIN_PASSWORD) {
      setAttempts((a) => a + 1);
      setError(GENERIC_ERROR);
      setSubmitting(false);
      return;
    }

    // Mock dev: bypass 2FA por ahora (EJECUCIÓN 03 lo implementa real).
    sessionLogin(user, true);
    setRole(user.role);
    router.push(continueTo);
  }

  return (
    <div className="min-h-screen bg-[color:var(--color-bg)]">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-2">
        {/* Branding side · gradient navy fijo, color text inline (token-audit safe) */}
        <aside
          className="hidden flex-col justify-between p-10 lg:flex"
          style={{
            background:
              'linear-gradient(160deg, var(--color-primary-deep), var(--color-primary))',
            color: 'rgb(255 255 255 / 0.95)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-[12px] text-[14px] font-extrabold tracking-tight backdrop-blur"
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
              Solo personal autorizado. 2FA obligatorio. Toda acción queda
              registrada en audit log.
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

            <div className="mb-6">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
                Backoffice · acceso
              </div>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
                Identifícate
              </h2>
              <p className="mt-1 text-[13px] text-[color:var(--color-text-muted)]">
                Rechazamos no-admins con error genérico (anti-enumeración).
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  Email
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)]"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'admin-login-error' : undefined}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  Password
                </span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)]"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'admin-login-error' : undefined}
                />
              </label>

              {error && (
                <div
                  id="admin-login-error"
                  role="alert"
                  className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || attempts >= LOCKOUT_MAX_ATTEMPTS}
                className={cn(
                  'mt-2 flex h-11 items-center justify-center rounded-md text-[13.5px] font-semibold tracking-tight text-white shadow-[var(--shadow-cta)] transition-all',
                  'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
                  'disabled:cursor-not-allowed disabled:opacity-60',
                )}
                data-component-id="CMP-R025-LoginSubmit"
              >
                {submitting ? 'Verificando…' : 'Acceder'}
              </button>
            </form>

            {/* Dev helper · solo NODE_ENV !== production */}
            {process.env.NODE_ENV !== 'production' && (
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
                        onClick={() => {
                          setEmail(u.email);
                          setPassword(MOCK_ADMIN_PASSWORD);
                          setError(null);
                        }}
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
                  Password (todos): <code className="rounded bg-[color:var(--color-surface)] px-1">{MOCK_ADMIN_PASSWORD}</code>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

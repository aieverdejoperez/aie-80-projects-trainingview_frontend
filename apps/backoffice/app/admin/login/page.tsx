'use client';

import { AdminLoginForm } from '@/components/admin/admin-login-form';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { MOCK_ADMIN_PASSWORD, MOCK_ADMIN_USERS } from '@/lib/admin/mock-fixtures';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { applyTheme, getThemeById } from '@/lib/theme/themes';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

// PAGE-R-admin.C001-login-strict — login estricto anti-enumeración (EJ-02).
// Consume AdminLoginForm que emite contract real /auth/admin/login con MSW.
// Tras éxito → redirect /admin/login/2fa?challenge=...&email=...&continue=...
// MIGRADO A BRANDING V2 — 2026-06-02. Mismo split-hero responsive que el
// producto principal. Distinguido por badge "Backoffice" + copy admin-tone.

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const fromLogout = searchParams.get('logout') === '1';
  const sessionExpired = searchParams.get('reason') === 'session_expired';
  const continueTo = searchParams.get('continue') ?? ADMIN_ROUTES.dashboard();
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
    const url = new URL(ADMIN_ROUTES.login.twoFa(), window.location.origin);
    url.searchParams.set('challenge', challenge);
    url.searchParams.set('email', email);
    url.searchParams.set('continue', continueTo);
    router.push(`${url.pathname}${url.search}`);
  }

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C001-login-strict"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] font-[family-name:var(--brand-v2-font-family-display)] text-[14px] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)]">
              TV
            </div>
            <div className="flex flex-col">
              <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
                TRAININGVIEW
              </span>
              <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-semibold uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
                Backoffice
              </span>
            </div>
          </div>
          <span className="inline-flex w-fit items-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-pill-px)] py-[var(--brand-v2-space-pill-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-caption-tight-size)] font-[number:var(--brand-v2-text-button-label-weight)] uppercase tracking-[var(--brand-v2-text-caption-tight-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            Acceso restringido
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Portal de</span>
            <span className="block">administración.</span>
          </p>
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Solo personal autorizado. 2FA obligatorio. Toda acción queda registrada en audit log.
          </p>
          <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
            R025 · executive-grade access
          </span>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R-admin.C001-AdminLoginCard"
        >
          {fromLogout && (
            <div
              role="status"
              className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
            >
              Sesión cerrada correctamente.
            </div>
          )}
          {sessionExpired && (
            <div
              role="status"
              className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
            >
              Tu sesión 2FA caducó. Vuelve a identificarte.
            </div>
          )}
          {isStepUp && (
            <div
              role="status"
              className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
              data-component-id="CMP-R-admin.C001-StepUpBanner"
            >
              Continuación de tu sesión global. Confirma tus credenciales admin para acceder al
              backoffice.
            </div>
          )}

          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
              Backoffice · acceso
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Identifícate
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Rechazamos no-admins con error genérico (anti-enumeración).
            </p>
          </header>

          <AdminLoginForm
            continueTo={continueTo}
            onSuccess={handleLoginSuccess}
            defaultEmail={prefillEmail}
          />

          {process.env.NODE_ENV !== 'production' && (
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]">
              <div className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-button-label-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
                Dev · credenciales mock
                {!isMockApi && ' (backend real activo — solo informativas)'}
              </div>
              <ul className="flex flex-col gap-1 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
                {MOCK_ADMIN_USERS.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      className="block w-full text-left transition-colors hover:text-[var(--brand-v2-color-text-primary)]"
                      onClick={() => setPrefillEmail(u.email)}
                    >
                      <span className="font-semibold text-[var(--brand-v2-color-text-primary)]">
                        {u.role}
                      </span>{' '}
                      · {u.email}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]">
                Password (todos):{' '}
                <code className="rounded bg-[var(--brand-v2-color-surface-page)] px-1 font-mono">
                  {MOCK_ADMIN_PASSWORD}
                </code>{' '}
                · 2FA:{' '}
                <code className="rounded bg-[var(--brand-v2-color-surface-page)] px-1 font-mono">
                  123456
                </code>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

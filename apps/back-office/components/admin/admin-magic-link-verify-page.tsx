'use client';

import { useEffect, useId, useRef, useState } from 'react';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { clearAccessToken, setAccessToken } from '@shared/auth';
import { BrandLockup } from '@shared/ui';
import { safeInternalPath } from '@shared/utils/safe-path';

import {
  backofficeLogoutRequest,
  backofficeMeRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import {
  BackofficeMagicLinkVerifyRequestSchema,
  backofficeMagicLinkVerifyRequest,
} from '@/features/admin/api/contracts/magic-link-verify.contract';
import { mapBackofficeMeToAdminUser } from '@/lib/admin/backoffice-session';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { logError } from '@/lib/log-error';

const GENERIC_ERROR_MESSAGE = 'No hemos podido verificar el enlace.';

type VerifyState = { kind: 'verifying' } | { kind: 'error'; message: string };

interface AdminMagicLinkVerifyPageProps {
  token: string;
}

export function AdminMagicLinkVerifyPage({ token }: AdminMagicLinkVerifyPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const continueTo = safeInternalPath(searchParams.get('continue'), ADMIN_ROUTES.dashboard());
  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);

  const [state, setState] = useState<VerifyState>({ kind: 'verifying' });
  const errorId = useId();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;

    const parsed = BackofficeMagicLinkVerifyRequestSchema.safeParse({
      token: token.trim(),
    });
    if (!parsed.success) {
      setState({ kind: 'error', message: GENERIC_ERROR_MESSAGE });
      return;
    }

    const verifiedToken = parsed.data;
    let cancelled = false;

    async function verifyToken() {
      try {
        const response = await backofficeMagicLinkVerifyRequest(verifiedToken);

        if ('errorCode' in response) {
          if (!cancelled) {
            setState({
              kind: 'error',
              message: response.errorMessage || GENERIC_ERROR_MESSAGE,
            });
          }
          return;
        }

        if ('requires2fa' in response && response.requires2fa) {
          if (!cancelled) {
            const query = new URLSearchParams({
              challenge: response.challenge,
              continue: continueTo,
              stepUp: 'true',
            });
            if (response.emailCanonical) {
              query.set('email', response.emailCanonical);
            }
            router.replace(`${ADMIN_ROUTES.login.twoFa()}?${query.toString()}`);
          }
          return;
        }

        if (!('accessToken' in response)) {
          throw new Error('Invalid magic-link verify response');
        }

        setAccessToken(response.accessToken);
        const me = await backofficeMeRequest();
        const user = mapBackofficeMeToAdminUser(me, response.accessTokenExpiresAt);
        sessionLogin(user, true, 'session');
        setRole(user.role);

        if (!cancelled) {
          router.replace(continueTo);
          router.refresh();
        }
      } catch (err) {
        logError('admin-magic-link-verify', err);
        clearAccessToken();
        await backofficeLogoutRequest().catch(() => undefined);
        if (!cancelled) {
          setState({ kind: 'error', message: GENERIC_ERROR_MESSAGE });
        }
      }
    }

    void verifyToken();

    return () => {
      cancelled = true;
    };
  }, [continueTo, router, sessionLogin, setRole, token]);

  const isVerifying = state.kind === 'verifying';
  const errorMessage = state.kind === 'error' ? state.message : null;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R-admin.C005-magic-link-verify"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <div className="flex flex-col gap-0.5">
            <BrandLockup />
            <span className="font-mono text-[length:var(--text-2xs)] font-bold uppercase tracking-[0.18em] text-[color:var(--color-accent)]">
              Backoffice
            </span>
          </div>
          <span className="inline-flex w-fit items-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-pill-px)] py-[var(--brand-v2-space-pill-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-caption-tight-size)] font-[number:var(--brand-v2-text-button-label-weight)] uppercase tracking-[var(--brand-v2-text-caption-tight-letter-spacing)] text-[var(--brand-v2-color-text-on-primary)]">
            Magic-link
          </span>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Verifica</span>
            <span className="block">tu enlace.</span>
          </p>
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Estamos validando el enlace de acceso para completar la sesión de Backoffice sin mostrar
            información sensible.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R-admin.C005-MagicLinkVerifyCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
              Backoffice · verify
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              {isVerifying ? 'Verificando tu enlace' : 'Enlace no válido'}
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              {isVerifying
                ? 'Comprobamos el token y, si es correcto, te llevamos directamente al panel.'
                : 'Solicita un nuevo enlace para continuar con el acceso al Backoffice.'}
            </p>
          </header>

          {isVerifying ? (
            <div
              aria-live="polite"
              className="flex flex-col items-center gap-[var(--brand-v2-space-title-gap)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] text-center"
            >
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-[var(--brand-v2-color-primary)] border-t-transparent" />
              <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] text-[var(--brand-v2-color-text-primary)]">
                Estamos validando el acceso…
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-[var(--brand-v2-space-form-stack)]">
              <div
                id={errorId}
                role="alert"
                aria-live="polite"
                className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                data-component-id="CMP-R-admin.C005-MagicLinkVerifyError"
              >
                {errorMessage}
              </div>

              <Link
                href={{
                  pathname: ADMIN_ROUTES.login.magicLink(),
                  query:
                    continueTo === ADMIN_ROUTES.dashboard() ? undefined : { continue: continueTo },
                }}
                className="inline-flex h-auto items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)] font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)] text-[var(--brand-v2-color-text-on-primary)] uppercase tracking-wide shadow-none transition-opacity hover:opacity-95"
                data-component-id="CMP-R-admin.C005-RequestNewLink"
              >
                Solicitar nuevo enlace
              </Link>

              <div className="flex items-center justify-between font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]">
                <span className="text-[var(--brand-v2-color-text-secondary)]">
                  El enlace puede haber caducado.
                </span>
                <button
                  type="button"
                  onClick={() => router.push(ADMIN_ROUTES.login())}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                >
                  Volver al login
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

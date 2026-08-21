'use client';

import { BackofficeSsoEntry } from '@/components/auth/backoffice-sso-entry';
import {
  ADMIN_LOGIN_GENERIC_ERROR,
  ADMIN_LOGIN_TECHNICAL_ERROR,
  AdminLoginRequestSchema,
  adminLoginRequest,
  formatLockoutMessage,
  isAdminLoginSuccess,
} from '@/features/admin/api/contracts/auth-admin.contract';
import {
  backofficeLoginRequest,
  backofficeLogoutRequest,
  backofficeMeRequest,
} from '@/features/admin/api/contracts/backoffice-auth.contract';
import { isMockAdminApi } from '@/lib/admin/auth-mode';
import { mapBackofficeMeToAdminUser } from '@/lib/admin/backoffice-session';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { isRealModule } from '@/lib/admin/real-modules';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { logError } from '@/lib/log-error';
import { clearAccessToken, setAccessToken } from '@shared/auth';
import { cn } from '@shared/utils/cn';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

// CMP-R-admin.C001-AdminLoginForm — form login estricto anti-enum.
// Mensaje genérico: el usuario NO sabe si falló email/password/rol.
// Lockout: tras 5 fallos en 15min · countdown visible · botón disabled.

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'locked'; message: string; retryAfterSeconds: number };

interface AdminLoginFormProps {
  /** Path destino tras login exitoso. Default ADMIN_ROUTES.dashboard(). */
  continueTo?: string;
  /** Callback cuando login OK · útil para tests E2E o instrumentación. */
  onSuccess?: (params: {
    challenge: string;
    email: string;
    continueTo: string;
  }) => void;
  /** Email pre-rellenado opcional (dev helper). */
  defaultEmail?: string;
}

export function AdminLoginForm({
  continueTo = ADMIN_ROUTES.dashboard(),
  onSuccess,
  defaultEmail = '',
}: AdminLoginFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(false);
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });
  const [lockoutCountdown, setLockoutCountdown] = useState<number | null>(null);

  const errorId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const sessionLogin = useAdminSessionStore((s) => s.login);
  const setRole = useAdminPermissionStore((s) => s.setRole);
  const recoveryHref =
    continueTo === ADMIN_ROUTES.dashboard()
      ? ADMIN_ROUTES.login.recovery()
      : `${ADMIN_ROUTES.login.recovery()}?continue=${encodeURIComponent(continueTo)}`;

  // Sync defaultEmail (dev helper que cambia tras click en credencial mock).
  useEffect(() => {
    if (defaultEmail) setEmail(defaultEmail);
  }, [defaultEmail]);

  // Countdown timer cuando locked.
  useEffect(() => {
    if (state.kind !== 'locked') {
      setLockoutCountdown(null);
      return;
    }
    setLockoutCountdown(state.retryAfterSeconds);
    const interval = setInterval(() => {
      setLockoutCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          setState({ kind: 'idle' });
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [state]);

  const isLocked = state.kind === 'locked';
  const isSubmitting = state.kind === 'submitting';
  const errorMessage =
    state.kind === 'error' ? state.message : state.kind === 'locked' ? state.message : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isLocked || isSubmitting) return;

    // Client-side Zod validate (defensa adicional · server vuelve a validar).
    const parsed = AdminLoginRequestSchema.safeParse({
      email: email.trim(),
      password,
      remember: rememberDevice,
    });
    if (!parsed.success) {
      // Anti-enum: error genérico (NO mostramos qué campo falló).
      setState({ kind: 'error', message: ADMIN_LOGIN_GENERIC_ERROR });
      return;
    }

    setState({ kind: 'submitting' });

    // Mock SELECTIVO: aunque MOCK_API=true, si 'auth' es un módulo real el login
    // pega al backend real (single-step: login→token→me→sessionLogin, SIN 2FA;
    // el API real no lo pide). El resto de la app sigue mockeado por MSW.
    const useMockAuth = isMockAdminApi() && !isRealModule('auth');

    try {
      if (useMockAuth) {
        const response = await adminLoginRequest(parsed.data);
        if (isAdminLoginSuccess(response)) {
          onSuccess?.({
            challenge: response.challenge,
            email: response.email_canonical,
            continueTo,
          });
          return;
        }
        // Error tipado anti-enum
        if (response.code === 'account_locked') {
          const seconds = response.retry_after_seconds ?? 900;
          setState({
            kind: 'locked',
            message: formatLockoutMessage(seconds),
            retryAfterSeconds: seconds,
          });
          return;
        }
        setState({ kind: 'error', message: ADMIN_LOGIN_GENERIC_ERROR });
      } else {
        const response = await backofficeLoginRequest(parsed.data);
        if ('errorCode' in response) {
          setState({ kind: 'error', message: ADMIN_LOGIN_GENERIC_ERROR });
          return;
        }

        if ('requires_2fa' in response) {
          const challengeUrl = new URL(ADMIN_ROUTES.login.twoFa(), window.location.origin);
          challengeUrl.searchParams.set('challenge', response.challenge);
          challengeUrl.searchParams.set('email', parsed.data.email);
          challengeUrl.searchParams.set('continue', continueTo);
          if (onSuccess) {
            onSuccess({
              challenge: response.challenge,
              email: parsed.data.email,
              continueTo,
            });
          } else {
            router.push(`${challengeUrl.pathname}${challengeUrl.search}`);
          }
          return;
        }

        setAccessToken(response.accessToken);
        const me = await backofficeMeRequest();
        const user = mapBackofficeMeToAdminUser(me, response.accessTokenExpiresAt);
        sessionLogin(user, true, 'session');
        setRole(user.role);
        router.push(continueTo);
        return;
      }
    } catch (err) {
      // Network error / parse error → mensaje técnico.
      logError('admin-login', err);
      // Si el login fue contra el backend real (auth real o MOCK_API=false),
      // limpia la sesión real en el servidor antes de borrar el token local.
      if (!useMockAuth) {
        await backofficeLogoutRequest().catch((logoutError) => {
          console.warn('[admin-login] cleanup logout failed:', logoutError);
        });
      }
      clearAccessToken();
      setState({ kind: 'error', message: ADMIN_LOGIN_TECHNICAL_ERROR });
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
      data-component-id="CMP-R-admin.C001-AdminLoginForm"
    >
      <FormField label="Email" htmlFor="admin-email">
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="username"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={254}
          value={email}
          disabled={isLocked || isSubmitting}
          onChange={(e) => setEmail(e.target.value)}
          className={ADMIN_INPUT_CLASSNAME}
          aria-invalid={!!errorMessage}
          aria-describedby={errorMessage ? errorId : undefined}
        />
      </FormField>

      <FormField label="Password" htmlFor="admin-password">
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          maxLength={128}
          value={password}
          disabled={isLocked || isSubmitting}
          onChange={(e) => setPassword(e.target.value)}
          className={ADMIN_INPUT_CLASSNAME}
          aria-invalid={!!errorMessage}
          aria-describedby={errorMessage ? errorId : undefined}
        />
      </FormField>

      <label className="flex select-none items-center gap-[var(--brand-v2-space-checkbox-row)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] text-[var(--brand-v2-color-text-primary)]">
        <input
          type="checkbox"
          checked={rememberDevice}
          disabled={isLocked || isSubmitting}
          onChange={(e) => setRememberDevice(e.target.checked)}
          className="h-4 w-4 rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-border-checkbox)] accent-[var(--brand-v2-color-primary)]"
        />
        Recordar este dispositivo (30 días)
      </label>

      {errorMessage && (
        <div
          id={errorId}
          role="alert"
          aria-live="polite"
          className="rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
          data-component-id="CMP-R-admin.C001-LoginError"
        >
          {isLocked && lockoutCountdown !== null
            ? `${state.message.replace(/Reintenta en .+$/, '')}Reintenta en ${formatCountdown(lockoutCountdown)}.`
            : errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={isLocked || isSubmitting}
        className={cn(
          'h-auto rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)] px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)]',
          'font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-button-label-weight)] text-[length:var(--brand-v2-text-button-label-size)]',
          'text-[var(--brand-v2-color-text-on-primary)] uppercase tracking-wide shadow-none transition-opacity',
          'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
        data-component-id="CMP-R-admin.C001-LoginSubmit"
      >
        {isSubmitting ? 'Verificando…' : isLocked ? 'Bloqueado' : 'Acceder'}
      </button>

      <div className="flex items-center gap-3">
        <hr className="h-px flex-1 border-0 bg-[var(--brand-v2-color-border-checkbox)]" />
        <span className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
          o continúa con
        </span>
        <hr className="h-px flex-1 border-0 bg-[var(--brand-v2-color-border-checkbox)]" />
      </div>

      <BackofficeSsoEntry returnTo={buildSsoReturnTo(continueTo)} />

      <div className="flex flex-col gap-2 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]">
        <div className="flex items-center justify-between gap-4">
          <span>¿Prefieres acceder sin contraseña?</span>
          <Link
            href={ADMIN_ROUTES.login.magicLink()}
            className="underline-offset-4 transition-colors hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
          >
            Solicitar magic-link
          </Link>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>¿Olvidaste tu contraseña?</span>
          <Link
            href={recoveryHref}
            className="underline-offset-4 transition-colors hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
          >
            Recuperar contraseña
          </Link>
        </div>
      </div>
    </form>
  );
}

function buildSsoReturnTo(continueTo: string): string {
  if (typeof window === 'undefined') return continueTo;
  return new URL(continueTo, window.location.origin).toString();
}

const ADMIN_INPUT_CLASSNAME = [
  'h-[var(--brand-v2-size-input-height)]',
  'rounded-[var(--brand-v2-radius-pill)]',
  'border-0 bg-[var(--brand-v2-color-surface-muted)]',
  'text-[var(--brand-v2-color-text-primary)] text-[length:var(--brand-v2-text-input-value-size)]',
  'font-[family-name:var(--brand-v2-font-family-body)] font-[number:var(--brand-v2-text-input-value-weight)]',
  'px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]',
  'shadow-none outline-none transition-colors',
  'focus-visible:ring-2 focus-visible:ring-[var(--brand-v2-color-primary)]',
  'disabled:opacity-60',
].join(' ');

function FormField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
      <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-input-label-size)] font-[number:var(--brand-v2-text-input-label-weight)] uppercase tracking-wide text-[var(--brand-v2-color-text-primary)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

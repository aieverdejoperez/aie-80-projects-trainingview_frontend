'use client';

import {
  ADMIN_LOGIN_GENERIC_ERROR,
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
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { clearAccessToken, setAccessToken } from '@/lib/auth/session';
import { cn } from '@/lib/utils/cn';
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
  /** Path destino tras login exitoso. Default '/admin/dashboard'. */
  continueTo?: string;
  /** Callback cuando login OK · útil para tests E2E o instrumentación. */
  onSuccess?: (params: { challenge: string; email: string; continueTo: string }) => void;
  /** Email pre-rellenado opcional (dev helper). */
  defaultEmail?: string;
}

export function AdminLoginForm({
  continueTo = '/admin/dashboard',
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
      remember_device: rememberDevice,
    });
    if (!parsed.success) {
      // Anti-enum: error genérico (NO mostramos qué campo falló).
      setState({ kind: 'error', message: ADMIN_LOGIN_GENERIC_ERROR });
      return;
    }

    setState({ kind: 'submitting' });

    try {
      if (isMockAdminApi()) {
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

        setAccessToken(response.accessToken);
        const me = await backofficeMeRequest();
        const user = mapBackofficeMeToAdminUser(me, response.accessTokenExpiresAt);
        sessionLogin(user, true, 'session');
        setRole(user.role);
        router.push(continueTo);
        return;
      }
    } catch (err) {
      // Network error / parse error → mensaje genérico.
      console.error('[admin-login] error:', err);
      if (!isMockAdminApi()) {
        await backofficeLogoutRequest().catch((logoutError) => {
          console.warn('[admin-login] cleanup logout failed:', logoutError);
        });
      }
      clearAccessToken();
      setState({ kind: 'error', message: ADMIN_LOGIN_GENERIC_ERROR });
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-3"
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
          className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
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
          className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
          aria-invalid={!!errorMessage}
          aria-describedby={errorMessage ? errorId : undefined}
        />
      </FormField>

      <label className="mt-1 flex select-none items-center gap-2 text-[12.5px] text-[color:var(--color-text-muted)]">
        <input
          type="checkbox"
          checked={rememberDevice}
          disabled={isLocked || isSubmitting}
          onChange={(e) => setRememberDevice(e.target.checked)}
          className="h-3.5 w-3.5 rounded border-[color:var(--color-border)] accent-[color:var(--color-primary)]"
        />
        Recordar este dispositivo (30 días)
      </label>

      {errorMessage && (
        <div
          id={errorId}
          role="alert"
          aria-live="polite"
          className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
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
          'mt-2 flex h-11 items-center justify-center rounded-md text-[13.5px] font-semibold tracking-tight text-[color:var(--color-text-strong)] shadow-[var(--shadow-cta)] transition-all',
          'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
          'disabled:cursor-not-allowed disabled:opacity-60',
        )}
        style={{ color: 'rgb(255 255 255)' }}
        data-component-id="CMP-R-admin.C001-LoginSubmit"
      >
        {isSubmitting ? 'Verificando…' : isLocked ? 'Bloqueado' : 'Acceder'}
      </button>
    </form>
  );
}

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
    <label htmlFor={htmlFor} className="flex flex-col gap-1.5">
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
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

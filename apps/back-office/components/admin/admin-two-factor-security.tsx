'use client';

import * as React from 'react';

import {
  type TwoFactorEnrollment,
  type TwoFactorStatus,
  disableTwoFactor,
  fetchTwoFactorStatus,
  regenerateTwoFactorRecoveryCodes,
  startTwoFactorEnrollment,
  verifyTwoFactorEnrollment,
} from '@/features/admin/api/contracts/security.contract';
import { cn } from '@shared/utils/cn';
import { useEffect, useState } from 'react';
import { AdminTotpInput } from './admin-totp-input';

void React;

const GENERIC_ERROR = 'No se pudo completar la acción de seguridad. Inténtalo de nuevo.';

export function AdminTwoFactorSecurity() {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [enrollment, setEnrollment] = useState<TwoFactorEnrollment | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [totpCode, setTotpCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showDisableForm, setShowDisableForm] = useState(false);

  async function loadStatus() {
    setLoading(true);
    setError(null);
    try {
      setStatus(await fetchTwoFactorStatus());
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
  }, []);

  async function handleStart() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      setEnrollment(await startTwoFactorEnrollment());
      setTotpCode('');
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify() {
    if (!enrollment || totpCode.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const result = await verifyTwoFactorEnrollment(enrollment.enrollment_id, totpCode);
      setRecoveryCodes(result.recovery_codes);
      setEnrollment(null);
      setTotpCode('');
      await loadStatus();
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerate() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await regenerateTwoFactorRecoveryCodes();
      setRecoveryCodes(result.recovery_codes);
      setNotice('Recovery codes regenerados. Guarda esta nueva lista en un lugar seguro.');
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable() {
    if (!password || totpCode.length !== 6) {
      setError('Introduce tu contraseña actual y un código TOTP válido de 6 dígitos.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await disableTwoFactor(password, totpCode);
      setPassword('');
      setTotpCode('');
      setRecoveryCodes([]);
      setNotice('La autenticación de dos factores ha sido desactivada.');
      await loadStatus();
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <SecurityCard> Cargando estado de 2FA… </SecurityCard>;

  return (
    <div className="flex flex-col gap-3" data-component-id="CMP-TV-873-TwoFactorSecurity">
      <SecurityCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="text-[14px] font-semibold text-[color:var(--color-text-strong)]">
              Autenticación de dos factores
            </h4>
            <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
              Protege tu acceso al backoffice con una aplicación autenticadora.
            </p>
          </div>
          <StatusBadge status={status?.status ?? 'disabled'} />
        </div>
        <div className="mt-3 text-[12px] text-[color:var(--color-text-muted)]">
          {status?.isEnabled && status.enabledAt
            ? `Activa desde ${new Date(status.enabledAt).toLocaleString('es-ES')}.`
            : 'No hay ningún segundo factor activo en esta cuenta.'}
        </div>
      </SecurityCard>
      {error && (
        <div
          role="alert"
          className="rounded-md border border-[color:var(--color-primary-deep)]/30 bg-[color:var(--color-primary-deep)]/10 px-3 py-2 text-[12px] text-[color:var(--color-olive)]"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-md border border-[color:var(--color-primary)]/30 bg-[color:var(--color-primary)]/10 px-3 py-2 text-[12px] text-[color:var(--color-text)]"
        >
          {notice}
        </div>
      )}
      {recoveryCodes.length > 0 && <RecoveryCodes codes={recoveryCodes} />}
      {!status?.isEnabled && !enrollment && (
        <SecurityCard>
          <h4 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            Configura 2FA
          </h4>
          <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
            Escanea un código QR con tu aplicación autenticadora y confirma el código generado.
          </p>
          <ActionButton onClick={handleStart} disabled={busy}>
            Iniciar enrolamiento
          </ActionButton>
        </SecurityCard>
      )}
      {enrollment && (
        <SecurityCard>
          <h4 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            Verifica el enrolamiento
          </h4>
          <div className="mt-3 grid gap-4 md:grid-cols-[160px_1fr]">
            <img
              src={enrollment.qr_code_data_url}
              alt="Código QR para configurar 2FA"
              className="h-40 w-40 rounded-md border border-[color:var(--color-border)]"
            />
            <div className="flex flex-col gap-3">
              <p className="text-[12px] text-[color:var(--color-text-muted)]">
                Si no puedes escanearlo, introduce manualmente este secreto:
              </p>
              <code className="break-all rounded-md bg-[color:var(--color-surface-muted)] px-2 py-1 font-mono text-[12px] text-[color:var(--color-text-strong)]">
                {enrollment.secret}
              </code>
              <AdminTotpInput value={totpCode} onChange={setTotpCode} disabled={busy} autoFocus />
              <ActionButton onClick={handleVerify} disabled={busy || totpCode.length !== 6}>
                Verificar y activar
              </ActionButton>
            </div>
          </div>
        </SecurityCard>
      )}
      {status?.isEnabled && (
        <SecurityCard>
          {!showDisableForm ? (
            <>
              <h4 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                Acciones de seguridad
              </h4>
              <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                Regenerar códigos invalida inmediatamente los anteriores.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <ActionButton onClick={handleRegenerate} disabled={busy}>
                  Regenerar recovery codes
                </ActionButton>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setShowDisableForm(true);
                  }}
                  disabled={busy}
                  className={cn(
                    'rounded-md border border-[color:var(--color-primary-deep)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-olive)]',
                    busy && 'cursor-not-allowed opacity-50',
                  )}
                >
                  Desactivar 2FA
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleDisable();
              }}
              className="flex flex-col gap-3"
              data-component-id="CMP-TV-873-TwoFactorDisableForm"
            >
              <h4 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                Confirmar desactivación de 2FA
              </h4>
              <p className="text-[12px] text-[color:var(--color-text-muted)]">
                Introduce tu contraseña actual y un código vigente de tu app autenticadora.
              </p>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-[color:var(--color-text-muted)]">
                Contraseña actual
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px]"
                  autoComplete="current-password"
                />
              </label>
              <div>
                <span className="text-[11px] font-semibold text-[color:var(--color-text-muted)]">
                  Código de 6 dígitos
                </span>
                <AdminTotpInput value={totpCode} onChange={setTotpCode} disabled={busy} />
              </div>
              <div className="mt-1 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPassword('');
                    setTotpCode('');
                    setError(null);
                    setShowDisableForm(false);
                  }}
                  disabled={busy}
                  className="rounded-md border border-[color:var(--color-border)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text-muted)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy || !password || totpCode.length !== 6}
                  className={cn(
                    'rounded-md border border-[color:var(--color-primary-deep)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-olive)]',
                    (busy || !password || totpCode.length !== 6) && 'cursor-not-allowed opacity-50',
                  )}
                >
                  Desactivar 2FA
                </button>
              </div>
            </form>
          )}
        </SecurityCard>
      )}{' '}
    </div>
  );
}

function SecurityCard({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      {children}
    </section>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
}: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-3 rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function StatusBadge({ status }: { status: TwoFactorStatus['status'] }) {
  const label =
    status === 'enabled' ? 'Activa' : status === 'pending' ? 'Pendiente' : 'Desactivada';
  return (
    <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
      {label}
    </span>
  );
}

function RecoveryCodes({ codes }: { codes: string[] }) {
  return (
    <SecurityCard>
      <h4 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
        Recovery codes
      </h4>
      <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
        Cada código solo puede utilizarse una vez. Esta lista solo se muestra tras una operación
        correcta.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 rounded-md bg-[color:var(--color-surface-muted)] p-3 font-mono text-[12px] md:grid-cols-5">
        {codes.map((code) => (
          <code key={code}>{code}</code>
        ))}
      </div>
    </SecurityCard>
  );
}

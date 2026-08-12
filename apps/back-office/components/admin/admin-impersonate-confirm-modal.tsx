'use client';

import {
  ImpersonateStartRequestSchema,
  impersonateStartRequest,
} from '@/features/admin/api/contracts/impersonate.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useImpersonateStore } from '@/lib/admin/impersonate-store';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useId, useState } from 'react';

// CMP-R025-NAV-AdminImpersonateConfirmModal — modal previo a iniciar impersonate.
// Requiere motivo libre ≥20 chars · audita start · activa store + cookie.
// Detalle: ADR admin-003 + R025_BACKOFFICE_SPEC.md §4.2 + §6.3.

interface AdminImpersonateConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Target user a impersonar. */
  target: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  /** Callback opcional cuando inicio se completa con éxito (UI siguiente). */
  onStarted?: () => void;
}

const REASON_MIN = 20;

export function AdminImpersonateConfirmModal({
  open,
  onOpenChange,
  target,
  onStarted,
}: AdminImpersonateConfirmModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const start = useImpersonateStore((s) => s.start);

  useEffect(() => {
    if (!open) {
      setReason('');
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const reasonValid = reason.trim().length >= REASON_MIN;

  async function handleConfirm() {
    setError(null);
    const parsed = ImpersonateStartRequestSchema.safeParse({
      target_user_id: target.id,
      reason: reason.trim(),
    });
    if (!parsed.success) {
      setError('Motivo demasiado corto (mínimo 20 caracteres).');
      return;
    }
    setSubmitting(true);
    try {
      const response = await impersonateStartRequest(parsed.data);
      if (response.ok === true) {
        start(response.target, response.scoped_token, response.expires_at, parsed.data.reason);
        await emitAudit({
          action: 'admin.impersonate.start',
          entity: { type: 'user', id: response.target.id },
          severity: 'WARN',
          reason: parsed.data.reason,
          after: { role: response.target.role, email: response.target.email },
        });
        onOpenChange(false);
        onStarted?.();
        return;
      }
      // Errores específicos
      switch (response.code) {
        case 'forbidden_super_admin':
          setError('No puedes impersonar a un super_admin.');
          break;
        case 'forbidden_target_role':
          setError('Tu sub-rol no permite impersonar este tipo de cuenta.');
          break;
        case 'step_up_required':
          setError(
            'Necesitas verificar 2FA recientemente antes de impersonar. Cierra y vuelve al login.',
          );
          break;
        case 'reason_too_short':
          setError('Motivo demasiado corto (mínimo 20 caracteres).');
          break;
        case 'rate_limited':
          setError('Demasiadas peticiones. Espera unos segundos.');
          break;
        default:
          setError('No se pudo iniciar la impersonación.');
      }
    } catch (err) {
      logError('impersonate-confirm', err);
      setError(err instanceof Error ? err.message : 'Error de red al iniciar la impersonación.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-labelledby={titleId}
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
          data-component-id="CMP-R025-NAV-ImpersonateConfirmModal"
        >
          <div className="mb-3 flex items-start gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                background: 'color-mix(in srgb, var(--color-primary-deep) 12%, transparent)',
                color: 'var(--color-primary-deep)',
              }}
              aria-hidden="true"
            >
              <Icon name="profile" size={16} strokeWidth={2.25} />
            </span>
            <div className="flex flex-col gap-1">
              <Dialog.Title
                id={titleId}
                className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
              >
                Iniciar impersonación · solo lectura
              </Dialog.Title>
              <Dialog.Description className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                Vas a actuar como{' '}
                <strong>
                  {target.name} <span className="font-mono">({target.email})</span>
                </strong>
                . Solo podrás <strong>leer</strong> · cualquier mutation será rechazada con 403. La
                sesión caduca a los 30 minutos. Cada acción queda registrada en audit_log con tu
                cuenta como actor.
              </Dialog.Description>
            </div>
          </div>

          <div className="my-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Motivo (mínimo 20 caracteres) · {reason.trim().length}/{REASON_MIN}+
              </span>
              <textarea
                rows={3}
                maxLength={500}
                value={reason}
                disabled={submitting}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej: Investigación bug ticket TV-1234 — usuario reporta crash al cargar /planning/calendar"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                aria-invalid={reason.length > 0 && !reasonValid}
                data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Reason"
              />
            </label>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
                data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Error"
              >
                {error}
              </div>
            )}
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={submitting}
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                Cancelar
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={!reasonValid || submitting}
              onClick={handleConfirm}
              className={cn(
                'flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-3 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all hover:bg-[color:var(--color-primary-deep)]',
                'disabled:cursor-not-allowed disabled:opacity-60',
              )}
              style={{ color: 'rgb(255 255 255)' }}
              data-component-id="CMP-R025-NAV-ImpersonateConfirmModal-Confirm"
            >
              {submitting ? 'Iniciando…' : 'Iniciar impersonación'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

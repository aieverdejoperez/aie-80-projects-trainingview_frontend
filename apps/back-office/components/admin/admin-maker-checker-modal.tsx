'use client';

import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useId, useState } from 'react';

// CMP-R025-NAV-AdminMakerCheckerModal — modal genérico para acciones que requieren
// segundo aprobador (maker-checker). Primer admin lanza acción → estado pending_approval
// → segundo admin recibe notificación → approve/reject.
// Detalle: R025_BACKOFFICE_SPEC.md §6.3 + PRD §22.3 ("alta distribuidor, cambio IBAN,
// aprobación creatividad, ajuste factura, payout >500€, reversión fraud flag").

interface AdminMakerCheckerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Título del modal · ej. "Resolver disputa con compensación €750". */
  title: string;
  /** Descripción de la acción y el motivo del trigger maker-checker. */
  description: string;
  /** Texto del botón confirm · ej. "Lanzar aprobación". */
  confirmLabel: string;
  /** True cuando la acción es destructiva (refund, anulación, etc.). */
  destructive?: boolean;
  /** Callback async tras submit con motivo + evidencia opcional. Cierra modal al resolver. */
  onConfirm: (params: { reason: string; evidence?: string }) => Promise<void>;
}

const REASON_MIN = 20;

export function AdminMakerCheckerModal({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
}: AdminMakerCheckerModalProps) {
  const [reason, setReason] = useState('');
  const [evidence, setEvidence] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) {
      setReason('');
      setEvidence('');
      setSubmitting(false);
      setError(null);
    }
  }, [open]);

  const reasonValid = reason.trim().length >= REASON_MIN;

  async function handleConfirm() {
    if (!reasonValid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm({
        reason: reason.trim(),
        evidence: evidence.trim() || undefined,
      });
      onOpenChange(false);
    } catch (err) {
      logError('maker-checker', err);
      setError('Error al lanzar la acción. Reintenta.');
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
          aria-describedby={descId}
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
          data-component-id="CMP-R025-NAV-MakerCheckerModal"
        >
          <div className="mb-3 flex items-start gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                background: destructive
                  ? 'color-mix(in srgb, var(--color-primary-deep) 12%, transparent)'
                  : 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
                color: destructive ? 'var(--color-primary-deep)' : 'var(--color-primary)',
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
                {title}
              </Dialog.Title>
              <Dialog.Description
                id={descId}
                className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]"
              >
                {description}
              </Dialog.Description>
            </div>
          </div>

          <div className="my-4 flex flex-col gap-3">
            <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2">
              <div className="mb-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-primary)]">
                Maker-checker · 4-eyes principle
              </div>
              <p className="text-[11.5px] text-[color:var(--color-text-muted)]">
                Tu acción quedará en estado <strong>pending_approval</strong>. Otro admin con
                permiso aprobador recibirá notificación y deberá confirmar antes de aplicar el
                cambio.
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Motivo (mínimo 20 caracteres) · {reason.trim().length}/{REASON_MIN}+
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={reason}
                disabled={submitting}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Justifica esta resolución para el segundo admin que la apruebe…"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                aria-invalid={reason.length > 0 && !reasonValid}
                data-component-id="CMP-R025-NAV-MakerCheckerModal-Reason"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Evidencia adicional (opcional · URL, ID ticket, etc.)
              </span>
              <input
                type="text"
                value={evidence}
                disabled={submitting}
                onChange={(e) => setEvidence(e.target.value)}
                placeholder="Ej: Ticket Linear TV-9876 · captura S3 …"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              />
            </label>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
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
                'flex h-9 items-center rounded-md px-3 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all disabled:cursor-not-allowed disabled:opacity-60',
                destructive
                  ? 'bg-[color:var(--color-primary-deep)] hover:opacity-90'
                  : 'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
              )}
              style={{ color: 'rgb(255 255 255)' }}
              data-component-id="CMP-R025-NAV-MakerCheckerModal-Confirm"
            >
              {submitting ? 'Enviando…' : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

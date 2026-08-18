'use client';

import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useId, useMemo, useState } from 'react';

// CMP-R025.C04-DisputeResolveModal — slider compensación 0-100% + motivo.
// Si compensationPct >50% (~ >500€ sobre disputa €1000+) → trigger maker-checker (mock simplification).
// Detalle: PRD §22.3 maker-checker · ADR admin-001.

interface AdminDisputeResolveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amountEur: number;
  /** Async callback con compensationPct + reason. */
  onConfirm: (params: {
    compensationPct: number;
    reason: string;
  }) => Promise<void>;
}

const REASON_MIN = 20;

export function AdminDisputeResolveModal({
  open,
  onOpenChange,
  amountEur,
  onConfirm,
}: AdminDisputeResolveModalProps) {
  const [pct, setPct] = useState(0);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) {
      setPct(0);
      setReason('');
      setSubmitting(false);
      setError(null);
    }
  }, [open]);

  const compensationAmount = useMemo(() => (amountEur * pct) / 100, [amountEur, pct]);
  const triggersMakerChecker = compensationAmount > 500;
  const reasonValid = reason.trim().length >= REASON_MIN;

  async function handleConfirm() {
    if (!reasonValid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm({ compensationPct: pct, reason: reason.trim() });
      onOpenChange(false);
    } catch (err) {
      logError('resolve-dispute', err);
      setError('Error al lanzar la resolución.');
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
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
          data-component-id="CMP-R025.C04-ResolveModal"
        >
          <div className="mb-3">
            <Dialog.Title
              id={titleId}
              className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
            >
              Resolver disputa con compensación
            </Dialog.Title>
            <Dialog.Description className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
              Cantidad disputada: <strong>€{amountEur.toLocaleString('es-ES')}</strong>. Selecciona
              el porcentaje a compensar al cliente y justifica la resolución.
            </Dialog.Description>
          </div>

          <div className="my-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  Compensación al cliente
                </span>
                <span className="font-[family-name:var(--font-display)] text-[24px] font-semibold tabular-nums tracking-[-0.025em] text-[color:var(--color-text-strong)]">
                  €{compensationAmount.toFixed(2)}{' '}
                  <span className="font-mono text-[12px] text-[color:var(--color-text-muted)]">
                    ({pct}%)
                  </span>
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={pct}
                disabled={submitting}
                onChange={(e) => setPct(Number(e.target.value))}
                className="w-full accent-[color:var(--color-primary)]"
                aria-label="Porcentaje compensación"
                data-component-id="CMP-R025.C04-CompensationSlider"
              />
              <div className="flex justify-between font-mono text-[10px] text-[color:var(--color-text-faint)]">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            {triggersMakerChecker && (
              <div
                className="flex items-start gap-2 rounded-md border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_4%,transparent)] px-3 py-2"
                data-component-id="CMP-R025.C04-MakerCheckerWarning"
              >
                <Icon
                  name="privacy"
                  size={13}
                  strokeWidth={2.25}
                  className="mt-0.5 shrink-0 text-[color:var(--color-primary-deep)]"
                />
                <div className="flex-1">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-primary-deep)]">
                    Maker-checker requerido
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[color:var(--color-text)]">
                    Compensación &gt; €500 dispara aprobación dual. Tu resolución quedará en{' '}
                    <strong>pending_approval</strong> hasta que un segundo admin la confirme.
                  </p>
                </div>
              </div>
            )}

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
                placeholder="Justifica la decisión basándote en evidencia bilateral…"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                aria-invalid={reason.length > 0 && !reasonValid}
                data-component-id="CMP-R025.C04-ResolveModal-Reason"
              />
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]"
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
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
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
                triggersMakerChecker
                  ? 'bg-[color:var(--color-primary-deep)] hover:opacity-90'
                  : 'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
              )}
              style={{ color: 'rgb(255 255 255)' }}
              data-component-id="CMP-R025.C04-ResolveModal-Confirm"
            >
              {submitting
                ? 'Enviando…'
                : triggersMakerChecker
                  ? 'Lanzar pending approval'
                  : 'Aplicar resolución'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

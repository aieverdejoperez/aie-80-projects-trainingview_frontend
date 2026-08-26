'use client';

import type { BillingPlan } from '@/features/admin/api/contracts/comm-billing.contract';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { useEffect, useId, useState } from 'react';

const ALL_PLANS: BillingPlan[] = [
  'free',
  'athlete_basic',
  'athlete_premium',
  'coach_basic',
  'coach_pro',
  'coach_elite',
  'health_pro',
  'club_basic',
  'club_premium',
  'club_elite',
  'center_basic',
  'center_premium',
];

interface AdminSubscriptionOverrideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  currentPlan?: BillingPlan;
  onConfirm: (params: {
    newPlan: BillingPlan;
    reason: string;
    couponCode?: string;
  }) => Promise<void>;
}

const REASON_MIN = 20;

export function AdminSubscriptionOverrideModal({
  open,
  onOpenChange,
  title,
  description,
  currentPlan,
  onConfirm,
}: AdminSubscriptionOverrideModalProps) {
  const [reason, setReason] = useState('');
  const [newPlan, setNewPlan] = useState<BillingPlan | ''>(currentPlan ?? '');
  const [couponCode, setCouponCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (open) {
      setNewPlan(currentPlan ?? '');
    } else {
      setReason('');
      setCouponCode('');
      setSubmitting(false);
      setError(null);
    }
  }, [open, currentPlan]);

  const reasonValid = reason.trim().length >= REASON_MIN;
  const planValid = newPlan !== '' && newPlan !== currentPlan;

  async function handleConfirm() {
    if (!reasonValid || !planValid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm({
        newPlan: newPlan as BillingPlan,
        reason: reason.trim(),
        couponCode: couponCode.trim() || undefined,
      });
      onOpenChange(false);
    } catch (err) {
      logError('subscription-override', err);
      setError('Error al cambiar la suscripción. Reintenta.');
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
        >
          <div className="mb-3 flex items-start gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                background: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
                color: 'var(--color-primary)',
              }}
              aria-hidden="true"
            >
              <Icon name="pay" size={16} strokeWidth={2.25} />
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

          <div className="my-4 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Nuevo Plan
              </span>
              <select
                value={newPlan}
                disabled={submitting}
                onChange={(e) => setNewPlan(e.target.value as BillingPlan)}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              >
                <option value="" disabled>
                  Selecciona un plan
                </option>
                {ALL_PLANS.map((plan) => (
                  <option key={plan} value={plan}>
                    {plan}
                  </option>
                ))}
              </select>
            </label>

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
                placeholder="Justifica el cambio manual de plan..."
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                aria-invalid={reason.length > 0 && !reasonValid}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Licencia (opcional)
              </span>
              <input
                type="text"
                maxLength={40}
                value={couponCode}
                disabled={submitting}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Ej. TRAIN50"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] font-mono text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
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
              disabled={!reasonValid || !planValid || submitting}
              onClick={handleConfirm}
              className="flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-3 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'rgb(255 255 255)' }}
            >
              {submitting ? 'Actualizando…' : 'Cambiar plan'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

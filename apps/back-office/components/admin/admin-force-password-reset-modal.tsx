'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useId, useState } from 'react';

interface AdminForcePasswordResetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onConfirm: (password: string, reason: string) => Promise<void> | void;
}

export function AdminForcePasswordResetModal({
  open,
  onOpenChange,
  title,
  onConfirm,
}: AdminForcePasswordResetModalProps) {
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) {
      setPassword('');
      setReason('');
      setSubmitting(false);
    }
  }, [open]);

  const passwordOk = password.trim().length >= 8;
  const reasonOk = reason.trim().length >= 10;
  const canConfirm = passwordOk && reasonOk && !submitting;

  async function handleConfirm() {
    if (!canConfirm) return;
    setSubmitting(true);
    try {
      await onConfirm(password, reason.trim());
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]"
          style={{ animation: 'fade-in 150ms ease-out' }}
        />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={descId}
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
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
              <Icon name="shield" size={16} strokeWidth={2.25} />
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
                Cambiar la contraseña del usuario forzosamente. Quedará registrado en el audit_log
                junto con el motivo proporcionado.
              </Dialog.Description>
            </div>
          </div>

          <div className="my-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Nueva Contraseña <span aria-hidden>*</span>
              </span>
              <input
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={password}
                disabled={submitting}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13.5px] font-mono text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Motivo <span aria-hidden>*</span>
              </span>
              <textarea
                rows={2}
                value={reason}
                disabled={submitting}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Queda registrado en audit_log (mín. 10 caracteres)"
                className="resize-none rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              />
            </label>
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
              disabled={!canConfirm}
              onClick={handleConfirm}
              className={cn(
                'flex h-9 items-center rounded-md px-3 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all disabled:cursor-not-allowed disabled:opacity-60 bg-[color:var(--color-primary-deep)] hover:opacity-90',
              )}
              style={{ color: 'rgb(255 255 255)' }}
            >
              {submitting ? 'Cambiando…' : 'Cambiar contraseña'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

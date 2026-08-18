'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useId, useState } from 'react';

// CMP-R025-NAV-AdminConfirmDestructiveModal — modal genérico para acciones irreversibles.
// User debe teclear EXACTAMENTE el confirmWord (ej. "ELIMINAR") + checkbox "entiendo".
// onConfirm corre solo cuando ambos cumplen.
// Detalle: R025_BACKOFFICE_SPEC.md §6.3 patterns.

interface AdminConfirmDestructiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Título del modal (ej. "Anonimizar usuario"). */
  title: string;
  /** Descripción visible (ej. "Esta acción es irreversible. PII se elimina y reseñas..."). */
  description: string;
  /** Palabra que el user debe teclear (uppercase). Ej. "ELIMINAR", "ANONIMIZAR", "FORZAR". */
  confirmWord: string;
  /** Texto del botón confirm (ej. "Anonimizar"). */
  confirmLabel?: string;
  /** Color de la acción · primary para neutro · danger para destructivo (default). */
  tone?: 'danger' | 'warning';
  /** Async callback cuando user confirma. Modal cierra al resolver. Recibe el motivo si requireReason. */
  onConfirm: (reason?: string) => Promise<void> | void;
  /** Si true → muestra checkbox extra "entiendo consecuencias" (default true para danger). */
  requireUnderstoodCheckbox?: boolean;
  /** Si true → exige un motivo textual (se pasa a onConfirm; útil para audit trail). */
  requireReason?: boolean;
  /** Label del campo motivo (default "Motivo"). */
  reasonLabel?: string;
  /** Longitud mínima del motivo cuando se exige. */
  minReasonLength?: number;
}

export function AdminConfirmDestructiveModal({
  open,
  onOpenChange,
  title,
  description,
  confirmWord,
  confirmLabel,
  tone = 'danger',
  onConfirm,
  requireUnderstoodCheckbox = true,
  requireReason = false,
  reasonLabel = 'Motivo',
  minReasonLength = 5,
}: AdminConfirmDestructiveModalProps) {
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) {
      setTyped('');
      setReason('');
      setUnderstood(false);
      setSubmitting(false);
    }
  }, [open]);

  const wordMatches = typed.trim().toUpperCase() === confirmWord.toUpperCase();
  const reasonOk = !requireReason || reason.trim().length >= minReasonLength;
  const canConfirm =
    wordMatches && reasonOk && (!requireUnderstoodCheckbox || understood) && !submitting;

  async function handleConfirm() {
    if (!canConfirm) return;
    setSubmitting(true);
    try {
      await onConfirm(requireReason ? reason.trim() : undefined);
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
          data-component-id="CMP-R025-NAV-ConfirmDestructiveModal"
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
              <Icon name="privacy" size={16} strokeWidth={2.25} />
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
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Para confirmar, escribe{' '}
                <code className="rounded bg-[color:var(--color-surface-muted)] px-1 text-[color:var(--color-text-strong)]">
                  {confirmWord}
                </code>
              </span>
              <input
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={typed}
                disabled={submitting}
                onChange={(e) => setTyped(e.target.value.toUpperCase())}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13.5px] font-mono text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Input"
                aria-invalid={typed.length > 0 && !wordMatches}
              />
            </label>

            {requireReason && (
              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  {reasonLabel} <span aria-hidden>*</span>
                </span>
                <textarea
                  rows={2}
                  value={reason}
                  disabled={submitting}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={`Queda registrado en audit_log (mín. ${minReasonLength} caracteres)`}
                  className="resize-none rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                  data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Reason"
                />
              </label>
            )}

            {requireUnderstoodCheckbox && (
              <label className="flex cursor-pointer items-start gap-2 text-[12.5px] text-[color:var(--color-text)]">
                <input
                  type="checkbox"
                  checked={understood}
                  disabled={submitting}
                  onChange={(e) => setUnderstood(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[color:var(--color-border)] accent-[color:var(--color-primary)]"
                  data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Checkbox"
                />
                <span>
                  Entiendo que esta acción es <strong>irreversible</strong> y queda registrada en
                  audit_log con mi cuenta como actor.
                </span>
              </label>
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
              disabled={!canConfirm}
              onClick={handleConfirm}
              className={cn(
                'flex h-9 items-center rounded-md px-3 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all disabled:cursor-not-allowed disabled:opacity-60',
                tone === 'danger'
                  ? 'bg-[color:var(--color-primary-deep)] hover:opacity-90'
                  : 'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
              )}
              style={{ color: 'rgb(255 255 255)' }}
              data-component-id="CMP-R025-NAV-ConfirmDestructiveModal-Confirm"
            >
              {submitting ? 'Procesando…' : (confirmLabel ?? 'Confirmar')}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

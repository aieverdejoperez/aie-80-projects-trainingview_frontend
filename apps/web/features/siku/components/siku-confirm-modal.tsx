'use client';

// siku-confirm-modal.tsx — modal de confirmación del tool-bridge de SIKU (SIKU_SPEC.md
// §9.4). Cubre dos variantes: `diff` (session.apply_blocks, con resumen
// añadidos/eliminados/modificados) e `info` (nav.open_modal — título + cuerpo libres).
// Mismo patrón Radix Dialog que el resto de modales del repo (ver
// features/planning/seasons/components/edit-microcycle-modal.tsx).

import { SIKU_DICTIONARIES } from '@/lib/i18n/dictionaries/siku';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import type { IRDiff } from '@tv/siku-contracts';

interface SikuConfirmModalDiffProps {
  variant: 'diff';
  open: boolean;
  title: string;
  diff: IRDiff[];
  onConfirm: () => void;
  onCancel: () => void;
}

interface SikuConfirmModalInfoProps {
  variant: 'info';
  open: boolean;
  title: string;
  body: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export type SikuConfirmModalProps = SikuConfirmModalDiffProps | SikuConfirmModalInfoProps;

function countByAction(diff: IRDiff[]) {
  return {
    added: diff.filter((d) => d.action === 'added').length,
    removed: diff.filter((d) => d.action === 'removed').length,
    modified: diff.filter((d) => d.action === 'modified').length,
  };
}

export function SikuConfirmModal(props: SikuConfirmModalProps) {
  const t = useDict(SIKU_DICTIONARIES);
  const { open, title, onConfirm, onCancel } = props;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
          <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold text-[color:var(--color-text-strong)]">
            {title}
          </Dialog.Title>

          {props.variant === 'diff' ? (
            <div className="mt-3 flex flex-col gap-2">
              <p className="text-sm text-[color:var(--color-text-muted)]">
                {t.apply_modal.body_prefix}
              </p>
              <ul className="flex flex-wrap gap-3 text-sm">
                {(
                  [
                    ['added', t.apply_modal.added_label],
                    ['modified', t.apply_modal.modified_label],
                    ['removed', t.apply_modal.removed_label],
                  ] as const
                ).map(([key, label]) => {
                  const count = countByAction(props.diff)[key];
                  if (count === 0) return null;
                  return (
                    <li
                      key={key}
                      className={cn(
                        'rounded-full px-2.5 py-1 font-semibold',
                        key === 'added' &&
                          'bg-[color:var(--color-success)]/10 text-[color:var(--color-success)]',
                        key === 'removed' &&
                          'bg-[color:var(--color-danger)]/10 text-[color:var(--color-danger)]',
                        key === 'modified' &&
                          'bg-[color:var(--color-primary)]/10 text-[color:var(--color-primary)]',
                      )}
                    >
                      {count} {label.toLowerCase()}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[color:var(--color-text-muted)]">{props.body}</p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              eventId={`siku.${props.variant}_modal.cancel`}
              onClick={onCancel}
            >
              {t.apply_modal.cancel}
            </Button>
            <Button size="sm" eventId={`siku.${props.variant}_modal.confirm`} onClick={onConfirm}>
              {t.apply_modal.confirm}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

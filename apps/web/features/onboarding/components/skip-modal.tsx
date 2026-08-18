'use client';

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle } from 'lucide-react';
import { useState } from 'react';

import { useSkipOnboardingMutation } from '../api/queries';

// CMP-R004.C120-OBR-SkipAllModal — confirmación destructiva al saltar el wizard completo.
// RN-01-042: skip-able · RN-01-043 reminder card 7 días en /inicio post-skip.
// Migrado de components/onboarding/skip-modal.tsx (TV-526). Ahora consume el hook
// useSkipOnboardingMutation en vez de llamar al contract directamente.

interface SkipModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SkipModal({ open, onOpenChange }: SkipModalProps) {
  const router = useLocalizedRouter();
  const t = useDict(ONBOARDING_DICTIONARIES);
  const skipWizard = useOnboardingStore((s) => s.skipWizard);
  const [submitting, setSubmitting] = useState(false);
  const skipMutation = useSkipOnboardingMutation();

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await skipMutation.mutateAsync();
    } catch {
      // Silencioso — el skip es client-side primero; si el backend falla, ya tiene la flag.
    }
    skipWizard();
    setSubmitting(false);
    onOpenChange(false);
    router.push(`${ROUTES.app.home()}?onboarding_skipped=1`);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
          data-component-id="CMP-R004.C120-OBR-SkipAllModal"
          data-figma-frame="R004.C120"
        >
          <div className="mb-4 flex items-start gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{
                background: 'color-mix(in oklch, var(--color-warn) 18%, var(--color-surface))',
              }}
            >
              <AlertTriangle
                size={18}
                className="text-[color:var(--color-warn)]"
                aria-hidden="true"
              />
            </span>
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold tracking-normal text-[color:var(--color-text-strong)]">
                {t.skip_modal.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm leading-normal text-[color:var(--color-text-muted)]">
                {t.skip_modal.body}
              </Dialog.Description>
            </div>
          </div>

          <p className="mb-5 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-xs leading-normal text-[color:var(--color-text-muted)]">
            {t.skip_modal.reminder_note}
          </p>

          <div className="flex items-center justify-end gap-2">
            <Dialog.Close asChild>
              <button
                type="button"
                className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-sm font-semibold text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              >
                {t.skip_modal.cancel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting}
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[color:var(--color-warn)] px-4 text-sm font-semibold text-[color:var(--color-surface)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-warn)] disabled:opacity-60"
            >
              {submitting ? t.shell.saving : t.skip_modal.confirm}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

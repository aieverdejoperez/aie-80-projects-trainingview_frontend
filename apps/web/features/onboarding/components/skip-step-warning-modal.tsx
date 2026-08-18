'use client';

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { MANDATORY_STEPS } from '@/lib/onboarding/onboarding-store';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { Info, ShieldAlert } from 'lucide-react';

import type { OnboardingStep } from '../api/contracts';

// CMP-R004.C012/C121-OBR-SkipStepWarning — warning contextual al saltar paso individual.
// Variante "mandatory" bloquea con CTA "Volver" (no permite confirmación destructiva).
// Presentacional puro — migrado de components/onboarding/skip-step-warning-modal.tsx (TV-526).

interface SkipStepWarningModalProps {
  open: boolean;
  step: OnboardingStep;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SkipStepWarningModal({
  open,
  step,
  onCancel,
  onConfirm,
}: SkipStepWarningModalProps) {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const isMandatory = MANDATORY_STEPS.includes(step);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]',
            'data-[state=open]:animate-in data-[state=open]:zoom-in-95',
          )}
          data-component-id={
            isMandatory ? 'CMP-R004.C012-OBR-SkipMandatory' : 'CMP-R004.C121-OBR-SkipStepWarning'
          }
          data-figma-frame={isMandatory ? 'R004.C012' : 'R004.C121'}
        >
          <div className="mb-4 flex items-start gap-3">
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                isMandatory
                  ? 'bg-[color:var(--color-danger)]/12 text-[color:var(--color-danger)]'
                  : 'bg-[color:var(--color-info)]/14 text-[color:var(--color-info)]',
              )}
              style={
                isMandatory
                  ? {
                      background:
                        'color-mix(in oklch, var(--color-danger) 12%, var(--color-surface))',
                    }
                  : {
                      background:
                        'color-mix(in oklch, var(--color-info) 14%, var(--color-surface))',
                    }
              }
            >
              {isMandatory ? (
                <ShieldAlert size={18} aria-hidden="true" />
              ) : (
                <Info size={18} aria-hidden="true" />
              )}
            </span>
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold tracking-normal text-[color:var(--color-text-strong)]">
                {t.skip_step_warning.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm leading-normal text-[color:var(--color-text-muted)]">
                {isMandatory
                  ? t.skip_step_warning.body_mandatory
                  : t.skip_step_warning.body_optional}
              </Dialog.Description>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-sm font-semibold text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
            >
              {t.skip_step_warning.cancel}
            </button>
            {!isMandatory && (
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[color:var(--color-text-strong)] px-4 text-sm font-semibold text-[color:var(--color-surface)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              >
                {t.skip_step_warning.confirm}
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

'use client';

// end-coach-modal.tsx — confirmar que un coach deja de tener acceso a ti (R014).
//
// Cubre las DOS salidas con el mismo modal, porque para el atleta son la misma
// decisión ("este coach deja de verme") y sólo cambia el punto de partida:
//   · relación viva      → se finaliza y pasa a "anteriores",
//   · invitación enviada → se cancela y desaparece.
// El texto y el botón cambian; el flujo no. Dos modales distintos para esto sólo
// duplicarían el copy y las rutas de error.
//
// Dice además qué NO se pierde (las sesiones ya planificadas, el historial): la duda
// que frena a la gente delante de un botón destructivo casi nunca es "¿qué se borra?"
// sino "¿qué me llevo por delante sin querer?".

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import type { Coach } from '../api/contracts/my-coaches.contract';

export interface EndCoachModalProps {
  coach: Coach | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  onConfirm: (coachId: string) => void;
}

function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

export function EndCoachModal({
  coach,
  open,
  onOpenChange,
  submitting,
  submitError,
  onConfirm,
}: EndCoachModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;
  const tm = t.end_modal;
  if (!coach) return null;

  const isInvite = coach.relationship === 'invited';
  const message = interpolate(isInvite ? tm.message_invite : tm.message, {
    name: coach.name,
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R014-Coaches-EndModal"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 text-center shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--color-danger-soft)]">
            <Icon
              name={isInvite ? 'x' : 'shield'}
              size={28}
              className="text-[color:var(--color-danger)]"
              aria-hidden
            />
          </div>

          <Dialog.Title asChild>
            <Text as="h2" size="lg" weight="bold" tone="strong" className="mb-2">
              {isInvite ? tm.submit_invite : tm.title}
            </Text>
          </Dialog.Title>
          <Dialog.Description asChild>
            <Text as="p" size="sm" tone="muted" className="mb-6 leading-relaxed">
              {message}
            </Text>
          </Dialog.Description>

          {submitError && (
            <Text
              as="p"
              role="alert"
              size="xs"
              weight="semibold"
              tone="danger"
              className="mb-4 rounded-[var(--radius-md)] border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3.5 py-2.5"
            >
              {tm.error_submit}
            </Text>
          )}

          <div className="flex items-center justify-center gap-3">
            <Dialog.Close asChild>
              <Button
                eventId="planning.coaches.end.cancel"
                type="button"
                variant="secondary"
                size="md"
                disabled={submitting}
                className="flex-1"
              >
                {tm.cancel}
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.coaches.end.submit"
              type="button"
              variant="danger"
              size="md"
              loading={submitting}
              className="flex-1"
              onClick={() => onConfirm(coach.id)}
            >
              {submitting ? tm.submitting : isInvite ? tm.submit_invite : tm.submit}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

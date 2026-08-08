'use client';

// coach-access-modal.tsx — "qué ve de ti" un coach (R014).
//
// Es la pantalla dentro de la pantalla: el sitio donde el atleta concede y RETIRA
// acceso a sus datos. Cuatro permisos separados porque son cuatro decisiones
// distintas — el coach de fuerza necesita el plan y no tiene por qué ver tu sueño.
//
// El estado local arranca del acceso vigente cada vez que se abre, y no se guarda
// nada hasta pulsar: marcar y arrepentirse tiene que ser gratis.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import type { Coach, CoachAccess } from '../api/contracts/my-coaches.contract';
import { AccessToggle } from './invite-coach-modal';

export interface CoachAccessModalProps {
  coach: Coach | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (coachId: string, access: CoachAccess) => void;
}

function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

export function CoachAccessModal({
  coach,
  open,
  onOpenChange,
  submitting,
  submitError,
  onSubmit,
}: CoachAccessModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;
  const tm = t.access_modal;
  const [access, setAccess] = useState<CoachAccess | null>(coach?.access ?? null);

  // Se resincroniza al abrir con OTRO coach: si no, el segundo modal enseñaría los
  // permisos del primero y se guardarían sobre quien no toca.
  useEffect(() => {
    if (open && coach) setAccess({ ...coach.access });
  }, [open, coach]);

  if (!coach || !access) return null;

  const rows: Array<{ key: keyof CoachAccess; label: string; hint: string }> = [
    { key: 'plan', label: t.access_plan, hint: tm.hint_plan },
    { key: 'activities', label: t.access_activities, hint: tm.hint_activities },
    { key: 'metrics', label: t.access_metrics, hint: tm.hint_metrics },
    { key: 'health', label: t.access_health, hint: tm.hint_health },
  ];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R014-Coaches-AccessModal"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100vh-48px)] w-[min(480px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <div className="flex flex-col gap-1 px-6 pt-6">
            <Dialog.Title asChild>
              <Text as="h2" size="lg" weight="bold" tone="strong">
                {interpolate(tm.title, { name: coach.name })}
              </Text>
            </Dialog.Title>
            <Dialog.Description asChild>
              <Text as="p" size="sm" tone="muted">
                {tm.subtitle}
              </Text>
            </Dialog.Description>
          </div>

          <div className="flex flex-col gap-2 overflow-y-auto px-6 py-5">
            {rows.map((row) => (
              <AccessToggle
                key={row.key}
                label={row.label}
                hint={row.hint}
                checked={access[row.key]}
                disabled={submitting}
                onToggle={() =>
                  setAccess((prev) => (prev ? { ...prev, [row.key]: !prev[row.key] } : prev))
                }
              />
            ))}

            {submitError && (
              <Text
                as="p"
                role="alert"
                size="xs"
                weight="semibold"
                tone="danger"
                className="rounded-[var(--radius-md)] border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3.5 py-2.5"
              >
                {tm.error_submit}
              </Text>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-[color:var(--color-border-soft)] px-6 py-4">
            <Dialog.Close asChild>
              <Button
                eventId="planning.coaches.access.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={submitting}
              >
                {tm.cancel}
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.coaches.access.save"
              type="button"
              size="md"
              loading={submitting}
              onClick={() => onSubmit(coach.id, access)}
            >
              {submitting ? tm.submitting : tm.submit}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

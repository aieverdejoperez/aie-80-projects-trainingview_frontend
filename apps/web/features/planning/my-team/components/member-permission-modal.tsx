'use client';

// member-permission-modal.tsx — qué puede hacer un coach asistente con el plan (R015).
//
// Sólo aplica a `assistant_coach`: es el único miembro cuyo papel se define por lo que
// puede TOCAR. Un atleta no tiene permisos sobre el plan (tiene el suyo) y el staff
// tampoco, así que la pantalla no ofrece este botón en sus filas.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import type { TeamAssistant, TeamPermission } from '../api/contracts/my-team.contract';
import { PermissionChoice } from './invite-member-modal';

export interface MemberPermissionModalProps {
  member: TeamAssistant | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (memberId: string, permission: TeamPermission) => void;
}

function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

export function MemberPermissionModal({
  member,
  open,
  onOpenChange,
  submitting,
  submitError,
  onSubmit,
}: MemberPermissionModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_team;
  const tm = t.permission_modal;
  const [permission, setPermission] = useState<TeamPermission>(member?.permission ?? 'view');

  // Se resincroniza al abrir con OTRO asistente: si no, el segundo modal enseñaría el
  // permiso del primero y se guardaría sobre quien no toca.
  useEffect(() => {
    if (open && member) setPermission(member.permission);
  }, [open, member]);

  if (!member) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R015-Team-PermissionModal"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <Dialog.Title asChild>
            <Text as="h2" size="lg" weight="bold" tone="strong">
              {interpolate(tm.title, { name: member.name })}
            </Text>
          </Dialog.Title>
          <Dialog.Description asChild>
            <Text as="p" size="sm" tone="muted" className="mb-4 mt-1">
              {tm.subtitle}
            </Text>
          </Dialog.Description>

          <PermissionChoice
            value={permission}
            onChange={setPermission}
            disabled={submitting}
            labels={{
              edit: t.permission_edit,
              view: t.permission_view,
              hintEdit: tm.hint_edit,
              hintView: tm.hint_view,
            }}
          />

          {submitError && (
            <Text
              as="p"
              role="alert"
              size="xs"
              weight="semibold"
              tone="danger"
              className="mt-4 rounded-[var(--radius-md)] border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3.5 py-2.5"
            >
              {tm.error_submit}
            </Text>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <Button
                eventId="planning.team.permissions.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={submitting}
              >
                {tm.cancel}
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.team.permissions.save"
              type="button"
              size="md"
              loading={submitting}
              onClick={() => onSubmit(member.id, permission)}
            >
              {submitting ? tm.submitting : tm.submit}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

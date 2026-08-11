'use client';

// invite-member-modal.tsx — invitar a alguien al equipo de la temporada (R015).
//
// Modal canónico (Radix Dialog: focus-trap + Escape + portal automáticos), mismo
// patrón que delete-season-modal.
//
// El formulario CAMBIA con el papel, y no por adorno: los tres tipos de miembro no
// comparten datos (ver la unión discriminada de my-team.contract.ts).
//   · Atleta    → qué deportes hace.
//   · Asistente → qué deportes cubre y QUÉ PUEDE TOCAR del plan.
//   · Staff     → su función. Nadie invita a "un staff": invita a un fisio.
// Pedir los tres bloques a todo el mundo obligaría a rellenar campos que en su ficha
// no significan nada, y el backend recibiría deportes de un nutricionista.
//
// Los deportes salen del CATÁLOGO real, nunca de una lista escrita a mano: el FE no
// decide qué deportes existen.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { useSportsQuery } from '@/shared/sports-catalog';
import { Button, Input, Label, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import type {
  InviteTeamMemberRequest,
  TeamMemberRole,
  TeamPermission,
} from '../api/contracts/my-team.contract';

export interface InviteMemberModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  /**
   * Sin `scope`: a qué temporada se invita NO se pregunta aquí. Es la página en la que
   * estás y lo pone el borde, que es quien sabe qué temporada resolvió el servidor.
   */
  onSubmit: (body: Omit<InviteTeamMemberRequest, 'scope'>) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteMemberModal({
  open,
  onOpenChange,
  submitting,
  submitError,
  onSubmit,
}: InviteMemberModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_team;
  const tm = t.invite_modal;
  const sports = useSportsQuery();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamMemberRole>('athlete');
  const [selected, setSelected] = useState<string[]>([]);
  const [permission, setPermission] = useState<TeamPermission>('view');
  const [specialty, setSpecialty] = useState('');
  const [touched, setTouched] = useState(false);

  // Al cerrar se vacía: reabrir con la invitación anterior acaba en dos correos al
  // mismo destinatario.
  useEffect(() => {
    if (!open) {
      setEmail('');
      setRole('athlete');
      setSelected([]);
      setPermission('view');
      setSpecialty('');
      setTouched(false);
    }
  }, [open]);

  const needsSports = role !== 'staff';
  const emailError = touched && !EMAIL_RE.test(email.trim()) ? tm.error_email : null;
  const sportsError = touched && needsSports && selected.length === 0 ? tm.error_sports : null;

  function handleSubmit() {
    setTouched(true);
    if (!EMAIL_RE.test(email.trim())) return;
    if (needsSports && selected.length === 0) return;
    onSubmit({
      email: email.trim(),
      role,
      sports: needsSports ? selected : [],
      ...(role === 'assistant_coach' ? { permission } : {}),
      ...(role === 'staff' && specialty.trim() ? { specialty: specialty.trim() } : {}),
    });
  }

  const roles: Array<{ value: TeamMemberRole; label: string }> = [
    { value: 'athlete', label: t.role_athlete },
    { value: 'assistant_coach', label: t.role_assistant_coach },
    { value: 'staff', label: t.role_staff },
  ];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R015-Team-InviteModal"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100vh-48px)] w-[min(520px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <div className="flex flex-col gap-1 px-6 pt-6">
            <Dialog.Title asChild>
              <Text as="h2" size="lg" weight="bold" tone="strong">
                {tm.title}
              </Text>
            </Dialog.Title>
            <Dialog.Description asChild>
              <Text as="p" size="sm" tone="muted">
                {tm.subtitle}
              </Text>
            </Dialog.Description>
          </div>

          <div className="flex flex-col gap-5 overflow-y-auto px-6 py-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="invite-member-email">{tm.email_label}</Label>
              <Input
                id="invite-member-email"
                type="email"
                value={email}
                placeholder={tm.email_placeholder}
                invalid={Boolean(emailError)}
                onChange={(e) => setEmail(e.target.value)}
              />
              {emailError && (
                <Text as="p" size="xs" tone="danger">
                  {emailError}
                </Text>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="invite-member-role">{tm.role_label}</Label>
              <div id="invite-member-role" role="radiogroup" className="flex flex-wrap gap-2">
                {roles.map((option) => (
                  <Button
                    key={option.value}
                    eventId="planning.team.invite"
                    type="button"
                    role="radio"
                    aria-checked={role === option.value}
                    variant={role === option.value ? 'primary' : 'ghost'}
                    size="sm"
                    className={cn(
                      'normal-case',
                      role !== option.value &&
                        'border border-[color:var(--color-border)] bg-transparent',
                    )}
                    onClick={() => setRole(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            {needsSports && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="invite-member-sports">{tm.sports_label}</Label>
                <div id="invite-member-sports" className="flex flex-wrap gap-2">
                  {(sports.data ?? [])
                    .filter((sport) => sport.isActive)
                    .map((sport) => {
                      const on = selected.includes(sport.code);
                      return (
                        <Button
                          key={sport.id}
                          eventId="planning.team.invite"
                          type="button"
                          variant={on ? 'primary' : 'ghost'}
                          size="sm"
                          className={cn(
                            'normal-case',
                            !on && 'border border-[color:var(--color-border)] bg-transparent',
                          )}
                          aria-pressed={on}
                          onClick={() =>
                            setSelected((prev) =>
                              on ? prev.filter((c) => c !== sport.code) : [...prev, sport.code],
                            )
                          }
                        >
                          <SportTile
                            sport={sport.code}
                            colorHex={sport.colorHex}
                            size={16}
                            className="-ml-1"
                          />
                          {sport.name}
                        </Button>
                      );
                    })}
                </div>
                {sportsError && (
                  <Text as="p" size="xs" tone="danger">
                    {sportsError}
                  </Text>
                )}
              </div>
            )}

            {role === 'assistant_coach' && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1">
                  <Text as="span" size="sm" weight="semibold" tone="strong">
                    {tm.permission_label}
                  </Text>
                </legend>
                <PermissionChoice
                  value={permission}
                  onChange={setPermission}
                  labels={{
                    edit: t.permission_edit,
                    view: t.permission_view,
                    hintEdit: t.permission_modal.hint_edit,
                    hintView: t.permission_modal.hint_view,
                  }}
                />
              </fieldset>
            )}

            {role === 'staff' && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-member-specialty">{tm.specialty_label}</Label>
                <Input
                  id="invite-member-specialty"
                  value={specialty}
                  placeholder={tm.specialty_placeholder}
                  onChange={(e) => setSpecialty(e.target.value)}
                />
              </div>
            )}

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
                eventId="planning.team.invite.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={submitting}
              >
                {tm.cancel}
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.team.invite.submit"
              type="button"
              size="md"
              loading={submitting}
              onClick={handleSubmit}
            >
              {submitting ? tm.submitting : tm.submit}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Elegir entre editar el plan y sólo mirarlo. Cada opción lleva su explicación: "sólo
 * lectura" no dice si el asistente puede ver las actividades del atleta, y esa es
 * justo la duda de quien está concediendo el permiso.
 */
export function PermissionChoice({
  value,
  onChange,
  labels,
  disabled,
}: {
  value: TeamPermission;
  onChange: (next: TeamPermission) => void;
  labels: { edit: string; view: string; hintEdit: string; hintView: string };
  disabled?: boolean;
}) {
  const options: Array<{ value: TeamPermission; label: string; hint: string }> = [
    { value: 'edit', label: labels.edit, hint: labels.hintEdit },
    { value: 'view', label: labels.view, hint: labels.hintView },
  ];
  return (
    <div role="radiogroup" className="flex flex-col gap-2">
      {options.map((option) => {
        const on = value === option.value;
        return (
          <Button
            key={option.value}
            eventId="planning.team.permissions.open"
            type="button"
            role="radio"
            aria-checked={on}
            variant="ghost"
            size="md"
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-auto w-full justify-start gap-3 rounded-[var(--radius-lg)] border px-3.5 py-2.5 text-left',
              on
                ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)]'
                : 'border-[color:var(--color-border-soft)]',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                on
                  ? 'border-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)]',
              )}
            >
              {on && <span className="h-2 w-2 rounded-full bg-[color:var(--color-text-strong)]" />}
            </span>
            <span className="flex min-w-0 flex-col">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {option.label}
              </Text>
              <Text as="span" size="xs" tone="muted" className="font-normal">
                {option.hint}
              </Text>
            </span>
          </Button>
        );
      })}
    </div>
  );
}

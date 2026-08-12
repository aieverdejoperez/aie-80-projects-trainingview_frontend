'use client';

// add-grant-modal.tsx — «dar acceso a otra temporada».
//
// LO QUE FALTABA, Y POR QUÉ IMPORTA
//
// La pestaña «Quién ve qué» sabía cambiar los permisos de un ámbito que YA existía y
// retirarlo entero, pero no había forma de ELEGIR a qué temporadas o calendarios entra
// alguien. Para meter a un preparador en una temporada nueva había que volver a
// invitarlo —lo que crea otra relación en vez de ampliar la que hay— o no había forma.
//
// Con esto, el trío está completo y se corresponde con las tres cosas que un atleta
// necesita poder hacer: DAR acceso a un ámbito, CAMBIAR lo que ve dentro de él, y
// RETIRARLO sin romper la relación.
//
// LAS TRES DECISIONES
//
//  1. **Sólo se ofrecen los ámbitos que le faltan.** Una temporada que ya tiene no
//     aparece en la lista: el servidor la rechaza con 409 y ofrecerla sería prometer algo
//     que no se puede hacer.
//  2. **Se elige el ámbito ANTES que los permisos**, y los permisos empiezan todos
//     apagados. Conceder es una decisión activa; un formulario que llega con casillas
//     marcadas concede por inercia.
//  3. **La salud va aparte**, con su aviso: es categoría especial (RGPD art. 9) y no
//     puede leerse como una casilla más de la lista.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import type {
  AddCoachGrantRequest,
  Coach,
  CoachAccess,
} from '../api/contracts/my-coaches.contract';
import { AccessToggle } from './invite-coach-modal';

const SIN_ACCESO: CoachAccess = {
  plan: false,
  activities: false,
  health: false,
  metrics: false,
};

export interface AddGrantModalProps {
  /** Persona a la que se le amplía el acceso. `null` cierra el diálogo. */
  coach: Coach | null;
  /** Temporadas del atleta, para poder elegir. */
  seasons: Array<{ id: string; name: string }>;
  submitting: boolean;
  /** El servidor rechazó porque ya tenía ese ámbito (409) o falló la red. */
  submitError: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (coachId: string, body: AddCoachGrantRequest) => void;
}

function interpolate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

export function AddGrantModal({
  coach,
  seasons,
  submitting,
  submitError,
  onOpenChange,
  onSubmit,
}: AddGrantModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;
  const tm = t.add_grant_modal;

  const [target, setTarget] = useState<string | null>(null);
  const [access, setAccess] = useState<CoachAccess>(SIN_ACCESO);

  // Ámbitos que esta persona TODAVÍA NO tiene. Los que ya tiene no se ofrecen: el
  // servidor los rechaza con 409 y enseñarlos sería ofrecer una acción imposible.
  const yaTieneTodo = coach?.grants.some((g) => g.target.kind === 'coaching') ?? false;
  const temporadasOcupadas = new Set(
    (coach?.grants ?? []).map((g) => g.target.seasonId).filter(Boolean) as string[],
  );
  const opciones = [
    ...(yaTieneTodo ? [] : [{ id: 'coaching', name: t.scope_all, hint: t.scope_all_hint }]),
    ...seasons
      .filter((s) => !temporadasOcupadas.has(s.id))
      .map((s) => ({ id: s.id, name: s.name, hint: tm.season_hint })),
  ];

  // Al abrir con otra persona se reinicia todo: arrastrar la elección anterior es cómo se
  // concede a quien no tocaba.
  useEffect(() => {
    if (!coach) return;
    setTarget(null);
    setAccess(SIN_ACCESO);
  }, [coach]);

  if (!coach) return null;

  const rows: Array<{ key: keyof CoachAccess; label: string; hint: string }> = [
    { key: 'plan', label: t.access_plan, hint: t.access_modal.hint_plan },
    {
      key: 'activities',
      label: t.access_activities,
      hint: t.access_modal.hint_activities,
    },
    {
      key: 'metrics',
      label: t.access_metrics,
      hint: t.access_modal.hint_metrics,
    },
    { key: 'health', label: t.access_health, hint: t.access_modal.hint_health },
  ];

  const nadaConcedido = rows.every((r) => !access[r.key]);
  const puedeGuardar = target !== null && !nadaConcedido && !submitting;

  return (
    <Dialog.Root open onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R014-Coaches-AddGrant"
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

          <div className="flex flex-col gap-4 overflow-y-auto px-6 py-5">
            {opciones.length === 0 ? (
              // No es un error ni un formulario vacío: ya tiene todos los ámbitos que
              // existen. Decirlo es más útil que enseñar una lista vacía.
              <Text as="p" size="sm" tone="muted">
                {tm.nothing_left}
              </Text>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <Text
                    as="span"
                    size="xs"
                    weight="semibold"
                    tone="faint"
                    className="uppercase tracking-wide"
                  >
                    {tm.scope_label}
                  </Text>
                  <div className="flex flex-col gap-1.5">
                    {opciones.map((op) => {
                      const elegido = target === op.id;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => setTarget(op.id)}
                          disabled={submitting}
                          aria-pressed={elegido}
                          className={cn(
                            'flex items-center gap-2.5 rounded-[var(--radius-lg)] border px-3.5 py-2.5 text-left transition-colors',
                            elegido
                              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-surface-inset)]'
                              : 'border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-inset)]',
                          )}
                        >
                          <Icon
                            name={elegido ? 'check' : 'calendar'}
                            size={15}
                            aria-hidden
                            className="shrink-0 text-[color:var(--color-text-strong)]"
                          />
                          <span className="flex min-w-0 flex-col">
                            <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                              {op.name}
                            </Text>
                            <Text as="span" size="xs" tone="faint">
                              {op.hint}
                            </Text>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Text
                    as="span"
                    size="xs"
                    weight="semibold"
                    tone="faint"
                    className="uppercase tracking-wide"
                  >
                    {tm.access_label}
                  </Text>
                  {rows.map((row) => (
                    <AccessToggle
                      key={row.key}
                      label={row.label}
                      hint={row.hint}
                      checked={access[row.key]}
                      disabled={submitting || target === null}
                      onToggle={() =>
                        setAccess((prev) => ({
                          ...prev,
                          [row.key]: !prev[row.key],
                        }))
                      }
                    />
                  ))}
                  {nadaConcedido && target !== null && (
                    <Text as="p" size="xs" tone="faint">
                      {tm.pick_one}
                    </Text>
                  )}
                </div>
              </>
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
                eventId="planning.coaches.grant.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={submitting}
              >
                {tm.cancel}
              </Button>
            </Dialog.Close>
            {opciones.length > 0 && (
              <Button
                eventId="planning.coaches.grant.save"
                type="button"
                size="md"
                loading={submitting}
                disabled={!puedeGuardar}
                onClick={() => {
                  if (target === null) return;
                  const season = seasons.find((s) => s.id === target);
                  onSubmit(coach.id, {
                    target: season
                      ? {
                          kind: 'season',
                          seasonId: season.id,
                          seasonName: season.name,
                        }
                      : { kind: 'coaching', seasonId: null, seasonName: null },
                    access,
                  });
                }}
              >
                {submitting ? tm.submitting : tm.submit}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

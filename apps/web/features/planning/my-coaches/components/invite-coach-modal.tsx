'use client';

// invite-coach-modal.tsx — invitar a un coach a entrenarte (R014).
//
// Modal canónico (Radix Dialog: focus-trap + Escape + portal automáticos), mismo
// patrón que delete-season-modal.
//
// Pide CUATRO cosas y no sólo el correo:
//   · a quién              → el correo,
//   · A QUÉ                → todo tu entrenamiento o UNA temporada concreta,
//   · para qué             → las disciplinas, que salen del CATÁLOGO real y no de una
//                            lista escrita a mano (regla del catálogo: el FE no decide
//                            qué deportes existen),
//   · con cuánto acceso    → los cuatro permisos, con `salud` APAGADO de salida.
//
// EL DESTINO ES LO QUE FALTABA. Se invitaba indicando deportes, permisos y un mensaje, y
// la persona invitada no quedaba ligada a nada: al aceptar no había dónde caer. Un atleta
// con tres temporadas no podía decir cuál iba a entrenar ese coach. Ahora se dice, viaja
// en el cuerpo (`target`) y el pie del diálogo explica qué pasa al aceptar — porque una
// invitación que no dice a dónde lleva no es una invitación, es un correo.
//
// El acceso es la otra decisión de diseño que sostiene la pantalla: invitar a alguien no
// puede significar entregarle tu peso y tu sueño sin haberlo mirado. El permiso más
// sensible se concede a mano, nunca por omisión.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { PROFESSIONAL_KINDS, type ProfessionalKind, trainsSports } from '@/shared/people';
import { useSportsQuery } from '@/shared/sports-catalog';
import { Button, Input, Label, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';
import type { Coach, CoachAccess, InviteCoachRequest } from '../api/contracts/my-coaches.contract';

export interface InviteCoachModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  /**
   * Temporadas a las que se puede invitar, ya resueltas por el container. Vienen como
   * props y no de una query aquí dentro porque el modal es presentación: la lista la pide
   * el contenedor, que es quien sabe de react-query.
   */
  seasons: Array<{ id: string; name: string }>;
  /**
   * Persona con la que YA hubo relación, al pulsar «Volver a invitar». Rellena lo que se
   * sabe de ella —correo, qué es, qué entrenaba y a qué se le invitó— para no obligar a
   * teclear otra vez los datos de alguien que estuvo en tu equipo. `null` = invitación
   * nueva, formulario en blanco.
   */
  prefill?: Coach | null;
  onSubmit: (body: InviteCoachRequest) => void;
}

/** Acceso de partida: lo justo para poder entrenarte. La salud NO entra por defecto. */
const DEFAULT_ACCESS: CoachAccess = {
  plan: true,
  activities: true,
  metrics: false,
  health: false,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteCoachModal({
  open,
  onOpenChange,
  submitting,
  submitError,
  seasons,
  prefill,
  onSubmit,
}: InviteCoachModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;
  const tm = t.invite_modal;
  const sports = useSportsQuery();

  const [email, setEmail] = useState('');
  // Qué es la persona. Va PRIMERO en el formulario porque cambia lo que se pregunta
  // después: a un fisio no se le pide qué deporte entrena.
  const [kind, setKind] = useState<ProfessionalKind>('head_coach');
  const [selected, setSelected] = useState<string[]>([]);
  const [access, setAccess] = useState<CoachAccess>(DEFAULT_ACCESS);
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState(false);
  const [targetKind, setTargetKind] = useState<'coaching' | 'season'>('coaching');
  const [seasonId, setSeasonId] = useState<string | null>(null);

  // Al cerrar se vacía: si no, reabrir el modal enseña la invitación anterior y se
  // acaba enviando dos veces al mismo correo.
  //
  // Y al ABRIR con una persona delante («Volver a invitar»), se precarga lo que ya se
  // sabía de ella. El acceso NO se precarga: al terminar una relación se retiran todos
  // los permisos, así que copiarlos sería copiar cuatro ceros. Se vuelve a conceder a
  // mano, que además es lo correcto — reanudar no es heredar.
  useEffect(() => {
    if (!open) {
      setEmail('');
      setKind('head_coach');
      setSelected([]);
      setAccess(DEFAULT_ACCESS);
      setMessage('');
      setTouched(false);
      setTargetKind('coaching');
      setSeasonId(null);
      return;
    }
    if (prefill) {
      setEmail(prefill.email ?? '');
      setKind(prefill.professionalKind ?? 'head_coach');
      setSelected(prefill.sports);
      // «Volver a invitar» recupera el ÁMBITO de la primera concesión: es a lo que se
      // invitó, y es lo que hace que el formulario llegue precargado de verdad en vez de
      // volver a preguntar por una temporada que ya se eligió una vez.
      const previous = prefill.grants[0]?.target;
      setTargetKind(previous?.kind ?? 'coaching');
      setSeasonId(previous?.seasonId ?? null);
    }
  }, [open, prefill]);

  // Sólo se exigen deportes a quien entrena. Es la línea que impedía dar de alta a un
  // nutricionista o a un fisio sin mentirle al formulario.
  const asksSports = trainsSports(kind);
  const emailError = touched && !EMAIL_RE.test(email.trim()) ? tm.error_email : null;
  const sportsError = touched && asksSports && selected.length === 0 ? tm.error_sports : null;
  const destinoIncompleto = targetKind === 'season' && !seasonId;
  const seasonError = touched && destinoIncompleto ? tm.error_season : null;

  function handleSubmit() {
    setTouched(true);
    if (!EMAIL_RE.test(email.trim())) return;
    if (asksSports && selected.length === 0) return;
    if (destinoIncompleto) return;
    onSubmit({
      email: email.trim(),
      professionalKind: kind,
      // Quien no entrena viaja sin deportes: vacío es la respuesta honesta, no un hueco.
      sports: asksSports ? selected : [],
      // El nombre viaja junto al id para que la lista de invitaciones pendientes pueda
      // decir a qué invitaste sin volver a pedir la lista de temporadas.
      target: {
        kind: targetKind,
        seasonId: targetKind === 'season' ? seasonId : null,
        seasonName:
          targetKind === 'season' ? (seasons.find((s) => s.id === seasonId)?.name ?? null) : null,
      },
      access,
      ...(message.trim() ? { message: message.trim() } : {}),
    });
  }

  const accessRows: Array<{
    key: keyof CoachAccess;
    label: string;
    hint: string;
  }> = [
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

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R014-Coaches-InviteModal"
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
              <Label htmlFor="invite-coach-email">{tm.email_label}</Label>
              <Input
                id="invite-coach-email"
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

            {/* A QUÉ se invita. Va aquí arriba y no al final porque cambia el
                significado de todo lo de debajo: los permisos de "una temporada"
                alcanzan sólo esa temporada. */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="invite-coach-target">{tm.target_label}</Label>
              <div id="invite-coach-target" className="grid grid-cols-2 gap-2">
                <TargetOption
                  active={targetKind === 'coaching'}
                  title={tm.target_coaching}
                  hint={tm.target_coaching_hint}
                  onClick={() => setTargetKind('coaching')}
                />
                <TargetOption
                  active={targetKind === 'season'}
                  // Sin temporadas no hay a qué invitar: la opción se apaga en vez de
                  // abrir un desplegable vacío.
                  disabled={seasons.length === 0}
                  title={tm.target_season}
                  hint={seasons.length === 0 ? tm.season_none : tm.target_season_hint}
                  onClick={() => {
                    setTargetKind('season');
                    if (!seasonId) setSeasonId(seasons[0]?.id ?? null);
                  }}
                />
              </div>
              {targetKind === 'season' && seasons.length > 0 && (
                <select
                  value={seasonId ?? ''}
                  onChange={(e) => setSeasonId(e.target.value)}
                  aria-label={tm.season_label}
                  className="w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus-visible:border-[color:var(--color-primary)]"
                >
                  {seasons.map((season) => (
                    <option key={season.id} value={season.id}>
                      {season.name}
                    </option>
                  ))}
                </select>
              )}
              {seasonError && (
                <Text as="p" size="xs" tone="danger">
                  {seasonError}
                </Text>
              )}
            </div>

            {/* QUÉ ES esa persona. Va antes que los deportes porque decide si esa
                pregunta siquiera aparece. */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="invite-coach-kind">{tm.kind_label}</Label>
              <select
                id="invite-coach-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as ProfessionalKind)}
                className="w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus-visible:border-[color:var(--color-text-strong)]"
              >
                {PROFESSIONAL_KINDS.map((option) => (
                  <option key={option} value={option}>
                    {tm.kind_options[option]}
                  </option>
                ))}
              </select>
              {!asksSports && (
                <Text as="p" size="xs" tone="muted">
                  {tm.kind_no_sports_hint}
                </Text>
              )}
            </div>

            {asksSports && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="invite-coach-sports">{tm.sports_label}</Label>
                <div id="invite-coach-sports" className="flex flex-wrap gap-2">
                  {(sports.data ?? [])
                    .filter((sport) => sport.isActive)
                    .map((sport) => {
                      const on = selected.includes(sport.code);
                      return (
                        <Button
                          key={sport.id}
                          eventId="planning.coaches.invite"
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

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1">
                <Text as="span" size="sm" weight="semibold" tone="strong">
                  {tm.access_label}
                </Text>
              </legend>
              {accessRows.map((row) => (
                <AccessToggle
                  key={row.key}
                  label={row.label}
                  hint={row.hint}
                  checked={access[row.key]}
                  onToggle={() =>
                    setAccess((prev) => ({
                      ...prev,
                      [row.key]: !prev[row.key],
                    }))
                  }
                />
              ))}
              {/* Qué pasa al aceptar. Es la frase que convierte una lista de
                  interruptores en una consecuencia. */}
              <Text as="p" size="xs" tone="muted">
                {targetKind === 'season' ? tm.landing_hint_season : tm.landing_hint_coaching}
              </Text>
            </fieldset>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="invite-coach-message">{tm.message_label}</Label>
              <textarea
                id="invite-coach-message"
                value={message}
                rows={3}
                placeholder={tm.message_placeholder}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full resize-none rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-text-faint)] focus-visible:border-[color:var(--color-primary)]"
              />
            </div>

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
                eventId="planning.coaches.invite.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={submitting}
              >
                {tm.cancel}
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.coaches.invite.submit"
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
 * Fila de permiso: etiqueta, explicación de QUÉ se concede y el interruptor. La
 * explicación no es ayuda contextual opcional — "Salud" a secas no dice que ahí dentro
 * están el peso y el sueño, y sin saberlo nadie puede consentir de verdad.
 */
export function AccessToggle({
  label,
  hint,
  checked,
  onToggle,
  disabled,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      eventId="planning.coaches.access.open"
      type="button"
      variant="ghost"
      size="md"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'h-auto w-full justify-start gap-3 rounded-[var(--radius-lg)] border px-3.5 py-2.5 text-left',
        checked
          ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)]'
          : 'border-[color:var(--color-border-soft)]',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border',
          checked
            ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
            : 'border-[color:var(--color-border)]',
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor">
            <path d="M2.5 6.2 5 8.5l4.5-5" strokeWidth={2} strokeLinecap="round" />
          </svg>
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <Text as="span" size="sm" weight="semibold" tone="strong">
          {label}
        </Text>
        <Text as="span" size="xs" tone="muted" className="font-normal">
          {hint}
        </Text>
      </span>
    </Button>
  );
}

/**
 * Opción de destino de la invitación. Se marca con el BORDE y no con color de fondo,
 * igual que el destino del diálogo de invitar deportistas: los dos son la misma pregunta
 * en las dos direcciones y tienen que verse igual.
 */
function TargetOption({
  active,
  title,
  hint,
  disabled,
  onClick,
}: {
  active: boolean;
  title: string;
  hint: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      eventId="planning.coaches.invite.target"
      type="button"
      variant="ghost"
      size="md"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'h-auto w-full flex-col items-start gap-0.5 rounded-[var(--radius-lg)] border px-3.5 py-2.5 text-left normal-case',
        active
          ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)]'
          : 'border-[color:var(--color-border-soft)]',
      )}
    >
      <Text as="span" size="sm" weight="semibold" tone="strong">
        {title}
      </Text>
      <Text as="span" size="xs" tone="muted" className="font-normal">
        {hint}
      </Text>
    </Button>
  );
}

'use client';

// Invitar a un deportista — el diálogo que estaba detrás de tres botones muertos.
//
// "Añadir atleta" (roster), "Invitar" (detalle de grupo) e "Invitar deportista"
// (solicitudes) eran el MISMO gesto y los tres no hacían nada. Aquí hay uno solo: los tres
// abren este diálogo y sólo cambia con qué destino viene precargado.
//
// TRES DECISIONES QUE NO SON DE MAQUETACIÓN
//
// · "Añadir atleta" no añade un atleta: manda una INVITACIÓN. Nadie entra en el roster de
//   otro sin aceptar, así que el botón no puede prometer un alta inmediata. El título, el
//   verbo del botón y la confirmación lo dicen los tres igual.
// · SE DICE QUÉ ACCESO SE PIDE, y aceptar es el momento en que se concede. Invitar a
//   alguien a entrenar contigo es pedirle que te deje ver su plan, sus actividades, sus
//   umbrales o su salud; hasta ahora eso no aparecía por ningún sitio y el entrenador
//   pasaba a verlo todo sin que nadie hubiera consentido nada. La SALUD sale apagada:
//   el permiso más sensible se marca a mano, nunca por omisión.
// · LOS CUATRO RECHAZOS SE CUENTAN POR SEPARADO —no existe, ya le invitaste, ya entrena
//   contigo, eres tú—. Cada uno tiene una salida distinta: en el primero se corrige el
//   correo, en el segundo se espera, en el tercero no hay nada que hacer. Un "algo ha ido
//   mal" para los cuatro deja al entrenador reintentando lo mismo.
//
// Radix Dialog trae el foco atrapado y Escape; el resto es del diseño de la app: botones
// sin color salvo el de confirmar, que es el único primario de la pantalla.

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import {
  ACCESS_SCOPES,
  type AccessScope,
  DEFAULT_ACCESS_SCOPES,
  isSensitiveScope,
} from '@/shared/permissions';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AthleteInvitationError } from '../api/contracts/athlete-invitations.contract';
import type { InviteCandidate } from '../api/contracts/athlete-invite-candidates.contract';
import type { AthleteGroup } from '../api/contracts/athletes.contract';
import { useSendAthleteInvitationMutation } from '../api/queries';
import { AthleteInviteSearch } from './athlete-invite-search';

type InviteDict = AthletesDict['invite'];

export interface AthleteInviteDialogProps {
  open: boolean;
  onClose: () => void;
  /** Grupos de los que eres propietario: son los únicos a los que puedes invitar. */
  groups: AthleteGroup[];
  /** Grupo precargado cuando se abre desde el detalle de un grupo. */
  initialGroupId?: string | null;
}

export function AthleteInviteDialog({
  open,
  onClose,
  groups,
  initialGroupId = null,
}: AthleteInviteDialogProps) {
  const t = useDict(ATHLETES_DICTIONARIES).invite;
  const invitar = useSendAthleteInvitationMutation();

  const [identifier, setIdentifier] = useState('');
  /**
   * Persona elegida del buscador, o `null` si lo escrito es texto libre. Se guarda ENTERA
   * y no sólo su id porque la confirmación de debajo del campo enseña su nombre: con el
   * id habría que volver a buscarla para poder escribir "Invitarás a Lucía Pons".
   *
   * Lo que se manda al servidor sigue siendo `identifier` (correo o handle), no el id:
   * `POST athletes/invitations` no acepta ids todavía y hay que poder invitar a quien no
   * está en el directorio. El buscador rellena el campo, no lo sustituye.
   */
  const [picked, setPicked] = useState<InviteCandidate | null>(null);
  const [kind, setKind] = useState<'coaching' | 'group'>(initialGroupId ? 'group' : 'coaching');
  const [groupId, setGroupId] = useState<string | null>(initialGroupId);
  const [message, setMessage] = useState('');
  const [scopes, setScopes] = useState<AccessScope[]>([...DEFAULT_ACCESS_SCOPES]);
  const [touched, setTouched] = useState(false);
  /** Buzón del manejador de Escape del buscador. Ver `AthleteInviteSearchProps`. */
  const escapeHandlerRef = useRef<(() => boolean) | null>(null);

  // Al abrir se vuelve al estado inicial: reabrir con lo que escribiste la vez anterior
  // hace que confirmes sin leer y acabes invitando dos veces a la misma persona.
  useEffect(() => {
    if (!open) return;
    setIdentifier('');
    setPicked(null);
    setMessage('');
    setScopes([...DEFAULT_ACCESS_SCOPES]);
    setTouched(false);
    setKind(initialGroupId ? 'group' : 'coaching');
    setGroupId(initialGroupId);
    invitar.reset();
  }, [open, initialGroupId, invitar.reset]);

  const vacio = identifier.trim().length === 0;

  const enviar = () => {
    setTouched(true);
    if (vacio || invitar.isPending) return;
    invitar.mutate({
      identifier: identifier.trim(),
      target: { kind, groupId: kind === 'group' ? groupId : null },
      requestedScopes: scopes,
      message: message.trim() || null,
    });
  };

  const errorTexto = (() => {
    if (touched && vacio) return t.error_required;
    if (!invitar.isError) return null;
    const error = invitar.error;
    if (error instanceof AthleteInvitationError) {
      if (error.code === 'not_found') return t.error_not_found;
      if (error.code === 'already_invited') return t.error_already_invited;
      if (error.code === 'already_member') return t.error_already_member;
      return t.error_self;
    }
    return t.error_generic;
  })();

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px]" />
        <Dialog.Content
          // Escape es de dos dueños: con el desplegable de sugerencias abierto lo cierra
          // SÓLO a él; si no hay desplegable, cierra el diálogo. Perder media invitación
          // escrita por descartar una sugerencia sería un castigo desproporcionado.
          onEscapeKeyDown={(event) => {
            if (escapeHandlerRef.current?.()) event.preventDefault();
          }}
          className="fixed left-1/2 top-1/2 z-50 w-[min(94vw,440px)] -translate-x-1/2 -translate-y-1/2 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]"
        >
          {invitar.isSuccess ? (
            <Enviada t={t} onClose={onClose} onOtra={() => invitar.reset()} />
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                  <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
                    {t.title}
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-[color:var(--color-text-muted)]">
                    {t.subtitle}
                  </Dialog.Description>
                </div>
                <Dialog.Close
                  aria-label={t.close}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
                >
                  <X size={16} strokeWidth={2.2} />
                </Dialog.Close>
              </div>

              <div className="mt-4 flex flex-col gap-4">
                <AthleteInviteSearch
                  t={t}
                  value={identifier}
                  onChange={setIdentifier}
                  picked={picked}
                  onPick={setPicked}
                  onSubmit={enviar}
                  invalid={Boolean(errorTexto)}
                  escapeHandlerRef={escapeHandlerRef}
                />

                {/* El destino sólo se pregunta si hay grupos: con cero, la única respuesta
                    posible es "a entrenar contigo" y preguntarlo es ruido. */}
                {groups.length > 0 && (
                  <Campo label={t.target_label}>
                    <div className="grid grid-cols-2 gap-2">
                      <Destino
                        activo={kind === 'coaching'}
                        titulo={t.target_coaching}
                        hint={t.target_coaching_hint}
                        onClick={() => setKind('coaching')}
                      />
                      <Destino
                        activo={kind === 'group'}
                        titulo={t.target_group}
                        hint={t.target_group_hint}
                        onClick={() => {
                          setKind('group');
                          if (!groupId) setGroupId(groups[0]?.id ?? null);
                        }}
                      />
                    </div>
                    {kind === 'group' && (
                      <select
                        value={groupId ?? ''}
                        onChange={(e) => setGroupId(e.target.value)}
                        aria-label={t.group_label}
                        className="mt-2 w-full rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)]"
                      >
                        {groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </Campo>
                )}

                {/* QUÉ SE PIDE. Va antes del mensaje porque es parte de la petición, no
                    un detalle: lo que la otra persona va a leer y decidir. */}
                <Campo label={t.access_label}>
                  <div className="flex flex-col gap-1.5">
                    {ACCESS_SCOPES.map((scope) => (
                      <Ambito
                        key={scope}
                        scope={scope}
                        activo={scopes.includes(scope)}
                        t={t}
                        onToggle={() =>
                          setScopes((prev) =>
                            prev.includes(scope)
                              ? prev.filter((s) => s !== scope)
                              : [...prev, scope],
                          )
                        }
                      />
                    ))}
                  </div>
                  <span className="text-2xs text-[color:var(--color-text-muted)]">
                    {t.access_hint}
                  </span>
                  {/* Y a dónde aterriza: una invitación que no dice a dónde lleva no es
                      una invitación. */}
                  <span className="text-2xs text-[color:var(--color-text-muted)]">
                    {kind === 'group' ? t.landing_hint_group : t.landing_hint_coaching}
                  </span>
                </Campo>

                <Campo label={t.message_label}>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t.message_placeholder}
                    aria-label={t.message_label}
                    rows={3}
                    className="w-full resize-none rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                  />
                </Campo>

                {errorTexto && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[color:var(--color-danger)]"
                  >
                    {errorTexto}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full px-3.5 py-2 text-xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={enviar}
                  disabled={invitar.isPending}
                  data-event-id="athletes.requests.invite"
                  className="rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {invitar.isPending ? t.submitting : t.submit}
                </button>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
        {label}
      </span>
      {children}
    </label>
  );
}

/**
 * Un ámbito de acceso: casilla, nombre y QUÉ CONCEDE. La explicación no es ayuda
 * opcional — "Salud" a secas no dice que ahí dentro están el peso, el sueño y las
 * lesiones, y sin saberlo nadie puede pedir ni conceder de verdad.
 *
 * Los ámbitos sensibles llevan además su marca: son categoría especial y el backend
 * registra quién los lee (`GET access/grants/{id}/audit`).
 */
function Ambito({
  scope,
  activo,
  t,
  onToggle,
}: {
  scope: AccessScope;
  activo: boolean;
  t: InviteDict;
  onToggle: () => void;
}) {
  const titulo = {
    plan: t.access_plan,
    activities: t.access_activities,
    metrics: t.access_metrics,
    health: t.access_health,
  }[scope];
  const hint = {
    plan: t.access_plan_hint,
    activities: t.access_activities_hint,
    metrics: t.access_metrics_hint,
    health: t.access_health_hint,
  }[scope];

  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={onToggle}
      className={cn(
        'flex w-full items-start gap-2.5 rounded-[10px] border px-3 py-2 text-left transition-colors',
        activo
          ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-label)]',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border',
          activo
            ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
            : 'border-[color:var(--color-border)]',
        )}
      >
        {activo && <Check size={11} strokeWidth={3} />}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-1.5 text-xs font-bold text-[color:var(--color-text-strong)]">
          {titulo}
          {isSensitiveScope(scope) && (
            <span className="rounded-full bg-[color:var(--color-warn-soft,var(--color-surface-muted))] px-1.5 py-0.5 text-3xs font-bold text-[color:var(--color-text-muted)]">
              {t.access_sensitive}
            </span>
          )}
        </span>
        <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>
      </span>
    </button>
  );
}

/** Destino de la invitación. Se marca con el BORDE, no con color de fondo. */
function Destino({
  activo,
  titulo,
  hint,
  onClick,
}: {
  activo: boolean;
  titulo: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={cn(
        'flex flex-col items-start gap-0.5 rounded-[10px] border px-3 py-2 text-left transition-colors',
        activo
          ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-label)]',
      )}
    >
      <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{titulo}</span>
      <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>
    </button>
  );
}

/** Confirmación. Dice DÓNDE ha quedado la invitación, que es la siguiente pregunta. */
function Enviada({
  t,
  onClose,
  onOtra,
}: {
  t: ReturnType<
    typeof useDict<(typeof ATHLETES_DICTIONARIES)[keyof typeof ATHLETES_DICTIONARIES]>
  >['invite'];
  onClose: () => void;
  onOtra: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)]">
        <Check size={20} strokeWidth={2.4} className="text-[color:var(--color-text-strong)]" />
      </span>
      <Dialog.Title className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
        {t.sent_title}
      </Dialog.Title>
      <Dialog.Description className="max-w-[28ch] text-xs text-[color:var(--color-text-muted)]">
        {t.sent_body}
      </Dialog.Description>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onOtra}
          className="rounded-full border border-[color:var(--color-border)] px-3.5 py-2 text-xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.sent_another}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-[color:var(--color-primary)] px-4 py-2 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}

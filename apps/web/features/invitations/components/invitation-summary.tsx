'use client';

// invitation-summary.tsx — LO QUE UNA INVITACIÓN DICE, en el mismo orden en las dos
// pantallas que la enseñan (la bandeja y la landing del enlace).
//
// POR QUÉ ES UNA PIEZA COMPARTIDA Y NO DOS BLOQUES PARECIDOS
//
// La bandeja y la landing son la MISMA invitación entrando por dos puertas: una con sesión
// y otra desde un correo. Si cada pantalla escribiera su propio resumen, tarde o temprano
// una de las dos enseñaría un ámbito que la otra no —y la persona habría consentido cosas
// distintas según por dónde entró—. Una sola pieza hace que eso sea imposible.
//
// EL ORDEN NO ES DECORATIVO. Contesta las cuatro preguntas en el orden en que se hacen:
//   1. QUIÉN me invita        → nombre y cara, arriba del todo.
//   2. A QUÉ                  → el alcance, con su consecuencia escrita.
//   3. QUÉ ME DA / QUÉ LE DOY → los ámbitos, y en qué dirección van.
//   4. QUÉ ME DICE            → la nota, que es lo último que se lee y lo que más pesa.
// La caducidad viaja pegada al «quién», porque es lo único que convierte esto en urgente.
//
// COLOR: ninguno como decoración. El único acento es el rojo de una caducidad inminente y
// la marca de la salud, que es categoría especial (RGPD art. 9). Todo lo demás es tinta
// sobre superficie.

import type { InvitationsDict } from '@/lib/i18n/dictionaries/invitations';
import { type AccessScope, isSensitiveScope, relationTargetName } from '@/shared/permissions';
import { Icon, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useState } from 'react';
import type {
  ReceivedInvitation,
  ScopeDirection,
} from '../api/contracts/received-invitations.contract';
// `scopeDirection` se resuelve AQUÍ y no en los views: un `*-view.tsx` no puede importar
// runtime de `api/` (guard B8), y esta pieza no es un view sino el bloque que los dos
// comparten. Además es el sitio correcto: la dirección se deriva una sola vez, junto al
// único código que la usa.
import { scopeDirection } from '../api/contracts/received-invitations.contract';
import { daysUntil, formatRelative } from './invitation-dates';

type CardDict = InvitationsDict['card'];

/** Umbral a partir del cual una caducidad deja de ser un dato y pasa a ser un aviso. */
const EXPIRY_WARNING_DAYS = 3;

export function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/** La frase de qué te están pidiendo. Una por `kind`: son cuatro cosas distintas. */
function kindPhrase(invitation: ReceivedInvitation, t: CardDict): string {
  switch (invitation.kind) {
    case 'coach_invitation':
      return t.kind_coach_invitation;
    case 'athlete_invitation':
      return t.kind_athlete_invitation;
    case 'team_invitation':
      return t.kind_team_invitation;
    case 'group_invitation':
      return t.kind_group_invitation;
  }
}

/** El nombre del alcance y su consecuencia, que cambia según la dirección. */
function targetCopy(
  invitation: ReceivedInvitation,
  direction: ScopeDirection,
  t: CardDict,
): { name: string; hint: string } {
  const incoming = direction === 'incoming';
  const name = relationTargetName(invitation.target) ?? t.target_all;
  switch (invitation.target.kind) {
    case 'season':
      return {
        name,
        hint: incoming ? t.target_season_hint_in : t.target_season_hint_out,
      };
    case 'group':
      return {
        name,
        hint: incoming ? t.target_group_hint_in : t.target_group_hint_out,
      };
    default:
      return {
        name,
        hint: incoming ? t.target_all_hint_in : t.target_all_hint_out,
      };
  }
}

function scopeLabel(scope: AccessScope, t: CardDict): string {
  switch (scope) {
    case 'plan':
      return t.scope_plan;
    case 'activities':
      return t.scope_activities;
    case 'metrics':
      return t.scope_metrics;
    case 'health':
      return t.scope_health;
  }
}

export interface ExpiryState {
  label: string;
  urgent: boolean;
  expired: boolean;
}

/** Qué le queda a la invitación. `null` nunca: «no caduca» también es una respuesta. */
export function expiryState(
  invitation: ReceivedInvitation,
  now: Date,
  t: CardDict,
): ExpiryState | null {
  const days = daysUntil(invitation.expiresAtUtc, now);
  if (days === null) return { label: t.expires_never, urgent: false, expired: false };
  if (days < 0) return { label: t.expired, urgent: true, expired: true };
  if (days === 0) return { label: t.expires_today, urgent: true, expired: false };
  return {
    label: interpolate(t.expires_in, { days }),
    urgent: days <= EXPIRY_WARNING_DAYS,
    expired: false,
  };
}

export interface InvitationSummaryProps {
  invitation: ReceivedInvitation;
  t: CardDict;
  /** Instante ÚNICO del render, para que dos tarjetas no digan «hoy» y «ayer» de lo mismo. */
  now: Date;
  /** Tamaño del retrato. La landing enseña UNA invitación y puede permitirse más aire. */
  portrait?: number;
}

export function InvitationSummary({ invitation, t, now, portrait = 44 }: InvitationSummaryProps) {
  const direction = scopeDirection(invitation.kind);
  const target = targetCopy(invitation, direction, t);
  const expiry = expiryState(invitation, now, t);
  const incoming = direction === 'incoming';
  const hasHealth = invitation.scopes.some(isSensitiveScope);

  return (
    <div className="flex flex-col gap-4">
      {/* 1. QUIÉN, y cuánto le queda a lo que manda. */}
      <div className="flex items-start gap-4">
        <Avatar name={invitation.from.name} avatarUrl={invitation.from.avatarUrl} size={portrait} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <Text as="span" size="sm" weight="semibold" tone="strong">
              {invitation.from.name}
            </Text>
            <Text as="span" size="xs" tone="muted">
              {kindPhrase(invitation, t)}
            </Text>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Text as="span" size="xs" tone="faint">
              {interpolate(t.sent_on, {
                when: formatRelative(invitation.createdAtUtc, now),
              })}
            </Text>
            {expiry && (
              <Text
                as="span"
                size="xs"
                weight={expiry.urgent ? 'semibold' : 'regular'}
                tone={expiry.urgent ? 'danger' : 'faint'}
              >
                {expiry.label}
              </Text>
            )}
            {/* Que NO venga papel se dice, no se calla. Hoy la mitad de los formularios de
                invitación ni lo preguntan, así que todo el que entra por ahí llega sin
                saberse qué es — y callarlo convierte esa deuda en invisible. */}
            {invitation.proposedRole ? (
              <Text as="span" size="xs" tone="muted">
                {`${t.role_label} ${t.role_options[invitation.proposedRole].toLowerCase()}`}
              </Text>
            ) : (
              <Text as="span" size="xs" tone="faint">
                {t.role_none}
              </Text>
            )}
          </div>
        </div>
      </div>

      {/* 2 y 3 juntos: el alcance y los ámbitos son la misma pregunta partida en dos —«sobre
          qué» y «qué de eso»—, y separarlos en dos bloques lejanos obliga a recomponerlos
          mentalmente justo antes de pulsar aceptar. */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-4 py-3.5">
        <Field label={t.target_label} value={target.name} hint={target.hint} />

        <div className="flex flex-col gap-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
          <Text
            as="span"
            size="xs"
            weight="semibold"
            tone="faint"
            className="uppercase tracking-wide"
          >
            {incoming ? t.scopes_in : t.scopes_out}
          </Text>
          {invitation.scopes.length === 0 ? (
            <Text as="p" size="sm" tone="muted">
              {incoming ? t.scopes_none_in : t.scopes_none_out}
            </Text>
          ) : (
            <span className="flex flex-wrap items-center gap-1.5">
              {invitation.scopes.map((scope) => (
                <span
                  key={scope}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 font-semibold text-xs',
                    isSensitiveScope(scope)
                      ? 'bg-[color:var(--color-surface)] text-[color:var(--color-danger)] ring-1 ring-[color:var(--color-danger)]'
                      : 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]',
                  )}
                >
                  <Icon name={isSensitiveScope(scope) ? 'heart' : 'check'} size={12} aria-hidden />
                  {scopeLabel(scope, t)}
                </span>
              ))}
            </span>
          )}
          {/* La salud no se enumera y ya: se dice qué hay dentro. «Salud» a secas no le
              recuerda a nadie que ahí están su peso y su sueño. */}
          {hasHealth && (
            <Text as="p" size="xs" tone="muted">
              {t.scope_health_warning}
            </Text>
          )}
        </div>
      </div>

      {/* 4. La nota, en su propio bloque. Es lo que más se lee antes de decidir y apretada
          entre metadatos no se lee. */}
      {invitation.message && (
        <Text
          as="p"
          size="sm"
          tone="muted"
          className="border-[color:var(--color-border)] border-l-2 pl-4 leading-relaxed"
        >
          {invitation.message}
        </Text>
      )}
    </div>
  );
}

function Field({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Text as="span" size="xs" weight="semibold" tone="faint" className="uppercase tracking-wide">
        {label}
      </Text>
      <Text as="span" size="sm" weight="semibold" tone="strong">
        {value}
      </Text>
      <Text as="p" size="xs" tone="muted">
        {hint}
      </Text>
    </div>
  );
}

/**
 * Retrato con caída a iniciales. Un avatar que no carga deja un círculo gris VACÍO, que es
 * peor que no tener foto: la fila pierde la única marca que distingue a una persona de otra
 * de un vistazo.
 */
export function Avatar({
  name,
  avatarUrl,
  size = 40,
}: {
  name: string;
  avatarUrl: string | null;
  size?: number;
}) {
  const [broken, setBroken] = useState(false);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]"
    >
      {avatarUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- avatar remoto de CDN, sin optimizar
        <img
          src={avatarUrl}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <Text as="span" size="xs" weight="semibold" tone="strong">
          {initials}
        </Text>
      )}
    </span>
  );
}

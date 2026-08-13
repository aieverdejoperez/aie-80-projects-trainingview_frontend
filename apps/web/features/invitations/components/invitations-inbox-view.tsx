'use client';

// figma-frame: /invitations
// invitations-inbox-view.tsx — visual PURO de la BANDEJA de invitaciones recibidas.
// Recibe InvitationsInboxViewProps; NO importa `api/` en runtime (B8): sólo tipos.
//
// LA PANTALLA QUE NO EXISTÍA
//
// Se podía invitar a alguien desde tres sitios del producto y no había NINGUNA pantalla de
// llegada: ni bandeja, ni ruta de token, ni forma de aceptar. Todo el circuito de alta
// terminaba en un correo. Esta es la puerta de entrada.
//
// POR QUÉ ES TRANSVERSAL Y NO VIVE DENTRO DE UNA TEMPORADA
//
// Una invitación llega ANTES de que exista ninguna temporada compartida. Colgarla de
// `/season/[slug]/…` obligaría a estar dentro de una temporada para poder leer algo que
// precisamente todavía no pertenece a ninguna — que es el error que hoy tienen Personal y
// Teams: parecen de la temporada y sus datos son globales.
//
// QUÉ SE ENSEÑA, Y POR QUÉ TODO ANTES DEL BOTÓN
//
// Quién invita · a qué · qué te da · qué le das · cuándo caduca. Aceptar una invitación es
// un acto de consentimiento, y un consentimiento que no dice a qué se consiente es un
// botón. Todo eso está en `InvitationSummary`, que es la MISMA pieza que usa la landing del
// enlace: dos resúmenes distintos acabarían concediendo cosas distintas según por qué
// puerta entraste.
//
// COLOR: ninguno decorativo. Sólo el acento de la sección —esto espera una decisión— y el
// rojo de lo que caduca. Con una píldora de color por estado la pantalla se lee como un
// semáforo roto.

import { INVITATIONS_DICTIONARIES } from '@/lib/i18n/dictionaries/invitations';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Card, CardBody, Text } from '@/shared/ui';
import type {
  InvitationDecision,
  ReceivedInvitation,
} from '../api/contracts/received-invitations.contract';
import { InvitationSummary, expiryState, interpolate } from './invitation-summary';
import type { InvitationsInboxViewProps } from './invitations-inbox-view-props';

type Dict = (typeof INVITATIONS_DICTIONARIES)['es'];

export function InvitationsInboxView({
  invitations,
  loading,
  error,
  now,
  pendingId,
  failedId,
  onRetry,
  onDecide,
}: InvitationsInboxViewProps) {
  const t = useDict(INVITATIONS_DICTIONARIES);
  const count = invitations.length;

  return (
    <div
      data-page-id="PAGE-Invitations-Inbox"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <header className="flex max-w-3xl flex-col gap-2">
        <Text
          as="span"
          family="mono"
          size="xs"
          weight="semibold"
          tone="faint"
          className="uppercase tracking-widest"
        >
          {t.inbox.eyebrow}
        </Text>
        <Text as="h1" family="display" size="3xl" weight="semibold" tone="strong">
          {t.inbox.title}
        </Text>
        {/* La frase explica DÓNDE está y por qué, no qué es: una bandeja se entiende sola,
            pero que esté fuera de las temporadas hay que decirlo o parece un despiste. */}
        <Text as="p" size="sm" tone="muted">
          {t.inbox.subtitle}
        </Text>
        {count > 0 && (
          <Text as="p" size="xs" tone="faint">
            {interpolate(count === 1 ? t.inbox.summary_one : t.inbox.summary_other, { count })}
          </Text>
        )}
      </header>

      {loading ? (
        <AutoSkeleton variant="list" items={3} />
      ) : error ? (
        <ErrorState message={t.inbox.error} retryLabel={t.inbox.retry} onRetry={onRetry} />
      ) : count === 0 ? (
        <EmptyState title={t.inbox.empty_title} hint={t.inbox.empty_hint} />
      ) : (
        <ul className="flex max-w-3xl flex-col gap-3">
          {invitations.map((invitation) => (
            <li key={invitation.id}>
              <InvitationRow
                invitation={invitation}
                t={t}
                now={now}
                busy={pendingId === invitation.id}
                failed={failedId === invitation.id}
                onDecide={onDecide}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function InvitationRow({
  invitation,
  t,
  now,
  busy,
  failed,
  onDecide,
}: {
  invitation: ReceivedInvitation;
  t: Dict;
  now: Date;
  busy: boolean;
  failed: boolean;
  onDecide: (invitationId: string, decision: InvitationDecision) => void;
}) {
  const expiry = expiryState(invitation, now, t.card);
  const expired = expiry?.expired ?? false;

  return (
    <Card padding="none">
      {/* La franja de acento marca lo que espera una decisión. Es el único acento de la
          pantalla: si todas las tarjetas lo llevaran no señalaría nada. Una caducada ya no
          espera nada de ti y lo pierde. */}
      <CardBody className="gap-4 px-5 py-4">
        <div className="flex gap-4">
          <span
            aria-hidden
            className={
              expired
                ? 'w-1 shrink-0 rounded-full bg-[color:var(--color-border)]'
                : 'w-1 shrink-0 rounded-full bg-[color:var(--color-primary)]'
            }
          />
          <div className="min-w-0 flex-1">
            <InvitationSummary invitation={invitation} t={t.card} now={now} />
          </div>
        </div>

        {/* El fallo se dice EN la tarjeta que falló. Un banner arriba obliga a adivinar cuál
            de las cuatro decisiones no se guardó. */}
        {failed && (
          <Text as="p" size="xs" tone="danger">
            {t.inbox.decide_error}
          </Text>
        )}

        <div className="flex justify-end gap-2">
          <Button
            eventId="invitations.inbox.reject"
            variant="ghost"
            size="sm"
            disabled={busy}
            eventProps={{ kind: invitation.kind }}
            onClick={() => onDecide(invitation.id, 'reject')}
          >
            {t.card.reject}
          </Button>
          <Button
            eventId="invitations.inbox.accept"
            size="sm"
            loading={busy}
            disabled={expired}
            eventProps={{ kind: invitation.kind }}
            onClick={() => onDecide(invitation.id, 'accept')}
          >
            {t.card.accept}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

/**
 * La bandeja vacía es el estado NORMAL de esta pantalla, no un hueco. Por eso dice qué
 * aparecerá aquí y cuándo, en vez de un «no hay nada» que deja pensando si está rota.
 */
function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex max-w-3xl flex-col items-center gap-2 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] border-dashed px-6 py-14 text-center">
      <Text as="p" size="sm" weight="semibold" tone="strong">
        {title}
      </Text>
      <Text as="p" size="xs" tone="muted" className="max-w-md">
        {hint}
      </Text>
    </div>
  );
}

/**
 * Un error de carga es un ESTADO, no una excepción: la pantalla sigue en pie y ofrece la
 * única salida útil, reintentar (CLAUDE.md §3 — un 500 no debe tumbar la pantalla).
 */
function ErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex max-w-3xl flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] border-dashed px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {message}
      </Text>
      <Button eventId="invitations.inbox.retry" variant="secondary" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

'use client';

// figma-frame: /invite/[token]
// invitation-landing-view.tsx — visual PURO de la LANDING del enlace de invitación.
// Recibe InvitationLandingViewProps; NO importa `api/` en runtime (B8): sólo tipos.
//
// LA URL MUERTA QUE ESTO CIERRA
//
// El onboarding lleva tiempo generando un enlace de invitación que se copia y se manda por
// WhatsApp, y esa URL NO EXISTÍA EN LA APLICACIÓN: la vía de alta más abierta del producto
// terminaba en un 404. Esta es la pantalla a la que ese enlace lleva.
//
// LA DECISIÓN QUE LA GOBIERNA: SE ENSEÑA ANTES DE PEDIR NADA
//
// La invitación se resuelve SIN SESIÓN y se pinta entera —quién invita, a qué, qué te da y
// qué le das— antes de pedir registro. Al revés (registrarse primero y descubrir después a
// qué has entrado) es lo mismo que no enseñarlo: nadie se da de alta en un producto para
// averiguar qué le han mandado.
//
// Y por eso el resumen es la MISMA pieza que usa la bandeja (`InvitationSummary`): si cada
// puerta escribiera el suyo, se acabaría consintiendo cosas distintas según por dónde
// entraste.

import { INVITATIONS_DICTIONARIES } from '@/lib/i18n/dictionaries/invitations';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, CardBody, Text } from '@/shared/ui';
import type { InvitationLandingViewProps } from './invitation-landing-view-props';
import { InvitationSummary, interpolate } from './invitation-summary';

export function InvitationLandingView({
  status,
  invitation,
  now,
  hasSession,
  accepting,
  acceptError,
  onRetry,
  onAccept,
  onRegister,
  onLogin,
  onContinue,
}: InvitationLandingViewProps) {
  const t = useDict(INVITATIONS_DICTIONARIES);

  return (
    <main
      data-page-id="PAGE-Invitations-Landing"
      className="flex min-h-screen items-start justify-center bg-[color:var(--color-bg)] px-4 py-16"
    >
      <div className="flex w-full max-w-xl flex-col gap-5">
        <Text
          as="span"
          family="mono"
          size="xs"
          weight="semibold"
          tone="faint"
          className="uppercase tracking-widest"
        >
          {t.landing.eyebrow}
        </Text>

        {status === 'loading' && (
          <Notice title={t.landing.loading} hint={null} action={null} onAction={null} />
        )}

        {status === 'not-found' && (
          <Notice
            title={t.landing.not_found_title}
            hint={t.landing.not_found_hint}
            action={null}
            onAction={null}
          />
        )}

        {status === 'expired' && (
          <Notice
            title={t.landing.expired_title}
            hint={t.landing.expired_hint}
            action={null}
            onAction={null}
          />
        )}

        {status === 'error' && (
          <Notice
            title={t.landing.error_title}
            hint={t.landing.error_hint}
            action={t.landing.retry}
            onAction={onRetry}
          />
        )}

        {status === 'accepted' && (
          <Card padding="none">
            <CardBody className="gap-4 px-6 py-6">
              <Text as="h1" family="display" size="2xl" weight="semibold" tone="strong">
                {t.landing.accepted_title}
              </Text>
              <Text as="p" size="sm" tone="muted">
                {t.landing.accepted_hint}
              </Text>
              <div className="flex justify-end">
                <Button eventId="invitations.landing.continue" size="sm" onClick={onContinue}>
                  {t.landing.continue}
                </Button>
              </div>
            </CardBody>
          </Card>
        )}

        {status === 'ready' && invitation && (
          <>
            <Text as="h1" family="display" size="2xl" weight="semibold" tone="strong">
              {interpolate(t.landing.title, { name: invitation.from.name })}
            </Text>
            <Text as="p" size="sm" tone="muted">
              {t.landing.intro}
            </Text>

            <Card padding="none">
              <CardBody className="gap-5 px-6 py-6">
                <InvitationSummary invitation={invitation} t={t.card} now={now} portrait={52} />

                {acceptError && (
                  <Text as="p" size="xs" tone="danger">
                    {t.landing.error_hint}
                  </Text>
                )}

                {/* CON sesión se acepta y punto. SIN sesión, el orden se dice antes de
                    pulsar: primero cuenta, después la invitación. Descubrirlo a mitad de un
                    formulario de registro es donde la gente abandona. */}
                {hasSession ? (
                  <div className="flex justify-end">
                    <Button
                      eventId="invitations.landing.accept"
                      loading={accepting}
                      eventProps={{ kind: invitation.kind }}
                      onClick={onAccept}
                    >
                      {t.landing.accept}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <Text as="p" size="xs" tone="muted">
                      {t.landing.no_session_hint}
                    </Text>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        eventId="invitations.landing.login"
                        variant="secondary"
                        onClick={onLogin}
                      >
                        {t.landing.have_account}
                      </Button>
                      <Button
                        eventId="invitations.landing.register"
                        eventProps={{ kind: invitation.kind }}
                        onClick={onRegister}
                      >
                        {t.landing.register_and_accept}
                      </Button>
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>

            {/* Qué pasa si NO haces nada. Una landing sin salida obliga a elegir entre
                aceptar y cerrar la pestaña sin saber qué queda pendiente. */}
            <Text as="p" size="xs" tone="faint">
              {t.landing.decline_hint}
            </Text>
          </>
        )}
      </div>
    </main>
  );
}

/** Estado sin invitación que enseñar: un título, una explicación y, si la hay, una salida. */
function Notice({
  title,
  hint,
  action,
  onAction,
}: {
  title: string;
  hint: string | null;
  action: string | null;
  onAction: (() => void) | null;
}) {
  return (
    <Card padding="none">
      <CardBody className="items-center gap-3 px-6 py-12 text-center">
        <Text as="p" size="sm" weight="semibold" tone="strong">
          {title}
        </Text>
        {hint && (
          <Text as="p" size="xs" tone="muted" className="max-w-md">
            {hint}
          </Text>
        )}
        {action && onAction && (
          <Button
            eventId="invitations.landing.retry"
            variant="secondary"
            size="sm"
            onClick={onAction}
          >
            {action}
          </Button>
        )}
      </CardBody>
    </Card>
  );
}

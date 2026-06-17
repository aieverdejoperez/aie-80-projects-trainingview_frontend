'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Rehecho como split-hero fiel a Figma
// (sección OAuth 9388:2) — 2026-06-10.
//
// SsoCallbackView — visual puro del callback SSO en /login/sso.
//
// Estados (todos split-hero, sin AuthSplitShell):
//   - verifying / logged_in_redirect → Figma 9397:82 (lima, barra de progreso).
//   - no_account                     → ofrecer registro (lima).
//   - email_conflict                 → Figma 9397:119 (vincular, lima).
//   - linked_success                 → Figma 9397:249 (éxito, lima, check).
//   - error (cancelled/denied/...)   → Figma 9397:164 / 9397:209 (rojo, alert).
//
// NO importa `api/` (regla B8). Todo el estado y los handlers llegan por props
// desde el container. La copy de marca (pill, titular, callouts, botones) va
// hardcodeada en español como en login-view (exemplar branding v2); los textos
// dinámicos/traducibles (título, subtítulo, motivo de error) llegan por `texts`.

import { LAURENT_PENDING_DICTIONARIES } from '@/lib/i18n/dictionaries/laurent-pending';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { AlertTriangle, ArrowRight, Check, Link2, Loader2, Zap } from 'lucide-react';
import type { ReactNode } from 'react';

import { AccentLine, BrandLockup, Pill, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import { buttonPrimaryClassName, buttonSecondaryClassName } from './auth-styles';
import { ProviderGlyph } from './provider-glyph';

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface SsoCallbackProviderProfile {
  provider: SsoProvider;
  email: string;
}

export type SsoErrorVariant = 'cancelled' | 'denied' | 'generic';

export type SsoCallbackPhase =
  | { kind: 'verifying' }
  | { kind: 'logged_in_redirect' }
  | { kind: 'no_account'; profile: SsoCallbackProviderProfile; registerHref: string }
  | {
      kind: 'email_conflict';
      profile: SsoCallbackProviderProfile;
      linking: boolean;
      onLink: () => void;
    }
  | { kind: 'linked_success' }
  | { kind: 'error'; variant: SsoErrorVariant; reasonText: string; onRetry?: () => void };

export interface SsoCallbackTexts {
  verifyingTitle: string;
  verifyingSubtitle: string;
  verifyingStatus: string;
  noAccountTitle: string;
  noAccountBody: string;
  noAccountEmailLabel: string;
  noAccountCreateCta: string;
  noAccountBack: string;
  errorTitle: string;
  backToLogin: string;
  footerSecurity: string;
  footerLinks: string;
}

const displayHeroClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]';

const headingClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]';

const bodyClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]';

const primaryLinkClassName = cn(
  'inline-flex items-center justify-center gap-2 w-full',
  buttonPrimaryClassName,
);
const secondaryLinkClassName = cn(
  'inline-flex items-center justify-center gap-2 w-full',
  buttonSecondaryClassName,
);

export function SsoCallbackView({ phase, providerName, texts }: SsoCallbackViewProps) {
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    return (
      <SsoStateScreen
        pageId="PAGE-R002.C010-sso-verify"
        footerSecurity={texts.footerSecurity}
        footerLinks={texts.footerLinks}
        cardComponentId="CMP-R002.C010-AUTH-SsoVerifyCard"
        tone="lime"
        eyebrow="Validando"
        headlineLines={['Casi', 'dentro', 'ya.']}
        title={texts.verifyingTitle}
        subtitle={interpolateProvider(texts.verifyingSubtitle, providerName)}
      >
        {/* Estado con spinner + barra de progreso + callout tranquilizador */}
        <div className="flex items-center gap-[var(--space-checkbox-row)]">
          <Loader2
            className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] animate-spin text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <span className="font-[family-name:var(--font-body)] text-[length:var(--text-input-value-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
            {interpolateProvider(texts.verifyingStatus, providerName)}
          </span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)]"
          role="progressbar"
          aria-label={interpolateProvider(texts.verifyingStatus, providerName)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={80}
        >
          <div className="h-full w-4/5 rounded-[var(--radius-pill)] bg-[var(--color-primary)]" />
        </div>
        <Callout tone="lime" icon={<Check strokeWidth={3} />}>
          <CalloutText
            title="Esto tarda un segundo"
            body="Te llevamos a tu panel automáticamente"
          />
        </Callout>
      </SsoStateScreen>
    );
  }

  if (phase.kind === 'no_account') {
    const { profile, registerHref } = phase;
    return (
      <SsoStateScreen
        pageId="PAGE-R002.C010-sso-noaccount"
        footerSecurity={texts.footerSecurity}
        footerLinks={texts.footerLinks}
        cardComponentId="CMP-R002.C010-AUTH-SsoNoAccountCard"
        tone="lime"
        eyebrow="Sin cuenta"
        headlineLines={['Creemos', 'tu', 'cuenta.']}
        title={texts.noAccountTitle}
        subtitle={interpolateProvider(texts.noAccountBody, providerName)}
      >
        <Callout tone="lime" icon={<ProviderGlyph provider={profile.provider} />}>
          <CalloutText
            title={interpolateProvider(texts.noAccountEmailLabel, providerName)}
            body={profile.email}
          />
        </Callout>
        <Link
          href={registerHref}
          className={primaryLinkClassName}
          data-component-id="CMP-R002.C010-AUTH-CreateAccountCTA"
        >
          {interpolateProvider(texts.noAccountCreateCta, providerName)}
          <ArrowRight
            className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
            aria-hidden="true"
          />
        </Link>
        <Link href={ROUTES.auth.login()} className={secondaryLinkClassName}>
          {texts.noAccountBack}
        </Link>
      </SsoStateScreen>
    );
  }

  if (phase.kind === 'email_conflict') {
    const { profile, linking, onLink } = phase;
    return (
      <SsoStateScreen
        pageId="PAGE-R002.C010-sso-conflict"
        footerSecurity={texts.footerSecurity}
        footerLinks={texts.footerLinks}
        cardComponentId="CMP-R002.C010-AUTH-SsoConflictCard"
        tone="lime"
        eyebrow="Email en uso"
        headlineLines={['Ya', 'tienes', 'cuenta.']}
        title="Ese email ya tiene cuenta"
        subtitle={`${profile.email} ya está registrado con email y contraseña. Vincula ${providerName} a esa cuenta o entra como siempre.`}
      >
        <Callout tone="lime" icon={<Link2 />}>
          <CalloutText
            title={`Vincularemos ${providerName} a tu cuenta`}
            body="Mantienes tu historial y tus datos"
          />
        </Callout>
        <button
          type="button"
          onClick={onLink}
          disabled={linking}
          className={cn(primaryLinkClassName, 'disabled:cursor-not-allowed disabled:opacity-70')}
          data-component-id="CMP-R002.C010-AUTH-LinkAccountCTA"
        >
          {linking ? (
            <Loader2
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] animate-spin"
              aria-hidden="true"
            />
          ) : null}
          Vincular con mi cuenta
          {!linking && (
            <ArrowRight
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
              aria-hidden="true"
            />
          )}
        </button>
        <Link href={ROUTES.auth.login()} className={secondaryLinkClassName}>
          Mejor entro con email y contraseña
        </Link>
      </SsoStateScreen>
    );
  }

  if (phase.kind === 'linked_success') {
    return (
      <SsoStateScreen
        pageId="PAGE-R002.C010-sso-linked"
        footerSecurity={texts.footerSecurity}
        footerLinks={texts.footerLinks}
        cardComponentId="CMP-R002.C010-AUTH-SsoLinkedCard"
        tone="lime"
        eyebrow="Conectado"
        headlineLines={['Ya', 'estás', 'dentro.']}
        badge="check"
        title="¡Conexión correcta!"
        subtitle={`Tu cuenta de ${providerName} quedó vinculada. La próxima vez entrarás con un solo toque.`}
      >
        <Callout tone="lime" icon={<Check strokeWidth={3} />}>
          <CalloutText
            title="Cuenta vinculada y verificada"
            body="Puedes revocar el acceso desde Ajustes"
          />
        </Callout>
        <Link
          href={ROUTES.app.home()}
          className={primaryLinkClassName}
          data-component-id="CMP-R002.C010-AUTH-EnterPanelCTA"
        >
          Entrar a mi panel
          <ArrowRight
            className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
            aria-hidden="true"
          />
        </Link>
      </SsoStateScreen>
    );
  }

  // phase.kind === 'error' — variantes rojas (cancelado / denegado / genérico).
  const { variant, reasonText, onRetry } = phase;
  const errorCopy = ERROR_COPY[variant];
  return (
    <SsoStateScreen
      pageId="PAGE-R002.C010-sso-error"
      footerSecurity={texts.footerSecurity}
      footerLinks={texts.footerLinks}
      cardComponentId="CMP-R002.C010-AUTH-SsoErrorCard"
      tone="danger"
      eyebrow={errorCopy.eyebrow}
      headlineLines={errorCopy.headline}
      badge="alert"
      title={errorCopy.title}
      subtitle={reasonText || texts.errorTitle}
    >
      <Callout tone="danger" icon={<AlertTriangle />}>
        <CalloutText
          title={interpolateProvider(errorCopy.calloutTitle, providerName)}
          body={errorCopy.calloutBody}
        />
      </Callout>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={primaryLinkClassName}
          data-component-id="CMP-R002.C010-AUTH-SsoRetryButton"
        >
          {interpolateProvider(errorCopy.retryCta, providerName)}
          <ArrowRight
            className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
            aria-hidden="true"
          />
        </button>
      ) : null}
      <Link
        href={ROUTES.auth.login()}
        className={secondaryLinkClassName}
        data-component-id="CMP-R002.C010-AUTH-SsoErrorBackButton"
      >
        {texts.backToLogin}
      </Link>
    </SsoStateScreen>
  );
}

export interface SsoCallbackViewProps {
  phase: SsoCallbackPhase;
  providerName: string;
  texts: SsoCallbackTexts;
}

const ERROR_COPY: Record<
  SsoErrorVariant,
  {
    eyebrow: string;
    headline: [string, string, string];
    title: string;
    calloutTitle: string;
    calloutBody: string;
    retryCta: string;
  }
> = {
  cancelled: {
    eyebrow: 'Sin terminar',
    headline: ['Lo', 'dejaste', 'a medias.'],
    title: 'Cancelaste el acceso',
    calloutTitle: 'Acceso cancelado en {provider}',
    calloutBody: 'No se creó ni modificó ninguna cuenta',
    retryCta: 'Reintentar con {provider}',
  },
  denied: {
    eyebrow: 'Permisos',
    headline: ['Faltan', 'los', 'permisos.'],
    title: 'No diste los permisos',
    calloutTitle: 'Permisos rechazados',
    calloutBody: 'Sin nombre y email no podemos crear la cuenta',
    retryCta: 'Volver a intentar',
  },
  generic: {
    eyebrow: 'Conexión fallida',
    headline: ['Algo', 'salió', 'mal.'],
    title: 'No pudimos conectar',
    calloutTitle: 'Autorización cancelada o caducada',
    calloutBody: 'El proveedor no completó el acceso',
    retryCta: 'Reintentar con {provider}',
  },
};

// ─── Layout split-hero compartido ────────────────────────────────────────

interface SsoStateScreenProps {
  pageId: string;
  cardComponentId: string;
  tone: 'lime' | 'danger';
  eyebrow: string;
  headlineLines: readonly [string, string, string];
  title: string;
  subtitle: string;
  badge?: 'check' | 'alert';
  footerSecurity: string;
  footerLinks: string;
  children: ReactNode;
}

function SsoStateScreen({
  pageId,
  cardComponentId,
  tone,
  eyebrow,
  headlineLines,
  title,
  subtitle,
  badge,
  footerSecurity,
  footerLinks,
  children,
}: SsoStateScreenProps) {
  const tp = useDict(LAURENT_PENDING_DICTIONARIES);
  const isDanger = tone === 'danger';
  return (
    <div
      data-page-id={pageId}
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
    >
      {/* HERO — panel izq de marca (fondo inset, sin foto, como los frames OAuth) */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <Link
          href="/"
          aria-label={tp.nav_aria_home}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone={isDanger ? 'danger' : 'primary'} className="self-start">
            {eyebrow}
          </Pill>
          <p className={displayHeroClassName}>
            <span className="block">{headlineLines[0]}</span>
            <span className="block">{headlineLines[1]}</span>
            <span
              className={cn(
                'block',
                isDanger ? 'text-[var(--color-danger)]' : 'text-[color:var(--color-primary)]',
              )}
            >
              {headlineLines[2]}
            </span>
          </p>
          <AccentLine
            orientation="horizontal"
            size="md"
            color={isDanger ? 'var(--color-danger)' : undefined}
          />
        </div>

        <div className="relative z-10 hidden items-center gap-[var(--space-checkbox-row)] lg:flex">
          <Zap
            aria-hidden="true"
            className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] text-[var(--color-text-faint)]"
            fill="currentColor"
          />
          <Text
            as="span"
            className="font-[family-name:var(--text-caption-wide-font)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase leading-[var(--text-caption-wide-line-height)] tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            Optimización de alto rendimiento
          </Text>
        </div>
      </aside>

      {/* CONTENIDO — panel der */}
      <section
        className="relative z-10 flex flex-1 flex-col bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id={cardComponentId}
      >
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="flex w-full flex-col items-center gap-[var(--space-form-stack)] text-center lg:max-w-[var(--space-form-column-width)]">
            {badge ? <StateBadge kind={badge} /> : null}
            <div className="flex flex-col gap-[var(--space-title-gap)]">
              <h1 className={headingClassName}>{title}</h1>
              <p className={bodyClassName}>{subtitle}</p>
            </div>
            {children}
          </div>
        </div>

        <div className="mt-[var(--space-form-stack)] flex flex-col items-center justify-between gap-[var(--space-progress-hint)] sm:flex-row">
          <Text
            as="span"
            className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] text-[var(--color-text-faint)]"
          >
            {footerSecurity}
          </Text>
          <Text
            as="span"
            className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            {footerLinks}
          </Text>
        </div>
      </section>
    </div>
  );
}

function StateBadge({ kind }: { kind: 'check' | 'alert' }) {
  if (kind === 'check') {
    return (
      <span
        className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
        aria-hidden="true"
      >
        <Check strokeWidth={3} className="h-7 w-7 text-[var(--color-text-strong)]" />
      </span>
    );
  }
  return (
    <span
      className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-pill)] border-[1.5px] border-[var(--color-danger)] bg-[var(--color-danger-soft)]"
      aria-hidden="true"
    >
      <AlertTriangle className="h-7 w-7 text-[var(--color-danger)]" />
    </span>
  );
}

function Callout({
  tone,
  icon,
  children,
}: {
  tone: 'lime' | 'danger';
  icon: ReactNode;
  children: ReactNode;
}) {
  const isDanger = tone === 'danger';
  return (
    <div
      className={cn(
        'flex w-full items-center gap-[var(--space-checkbox-row)] rounded-[var(--radius-lg)] border-[1.5px] px-[var(--space-input-px)] py-[var(--space-input-py)] text-left',
        isDanger
          ? 'border-[var(--color-danger)] bg-[var(--color-danger-soft)]'
          : 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]',
      )}
    >
      <span
        className={cn(
          'flex h-[var(--size-icon-md)] w-[var(--size-icon-md)] shrink-0 items-center justify-center',
          isDanger ? 'text-[var(--color-danger)]' : 'text-[var(--color-text-strong)]',
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      {children}
    </div>
  );
}

function CalloutText({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="truncate font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
        {title}
      </span>
      <span className="truncate font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]">
        {body}
      </span>
    </div>
  );
}

function interpolateProvider(template: string, providerName: string): string {
  return template.replace(/\{provider\}/g, providerName);
}

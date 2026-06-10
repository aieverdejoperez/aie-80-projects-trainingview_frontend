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

import { Link } from '@/lib/i18n/link';
import { AlertTriangle, ArrowRight, Check, Link2, Loader2, Zap } from 'lucide-react';
import type { ReactNode } from 'react';

import { BrandLockup, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import { buttonPrimaryClassName, buttonSecondaryClassName } from './auth-styles';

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
        cardComponentId="CMP-R002.C010-AUTH-SsoNoAccountCard"
        tone="lime"
        eyebrow="Sin cuenta"
        headlineLines={['Creemos', 'tu', 'cuenta.']}
        title={texts.noAccountTitle}
        subtitle={interpolateProvider(texts.noAccountBody, providerName)}
      >
        <Callout tone="lime" icon={<ProviderIcon provider={profile.provider} />}>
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

// ─── Layout split-hero compartido ────────────────────────────────────────────

interface SsoStateScreenProps {
  pageId: string;
  cardComponentId: string;
  tone: 'lime' | 'danger';
  eyebrow: string;
  headlineLines: readonly [string, string, string];
  title: string;
  subtitle: string;
  badge?: 'check' | 'alert';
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
  children,
}: SsoStateScreenProps) {
  const accent = tone === 'danger' ? 'var(--color-danger)' : 'var(--color-primary)';
  return (
    <div
      data-page-id={pageId}
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:grid-cols-2 lg:bg-transparent"
    >
      {/* HERO — panel izq de marca (fondo inset, sin foto, como los frames OAuth) */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <Link
          href="/"
          aria-label="TrainingView, ir a inicio"
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <span
            className="inline-flex w-fit items-center self-start rounded-[var(--radius-pill)] px-[var(--space-input-px)] py-[var(--space-progress-hint)] font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)]"
            style={
              tone === 'danger'
                ? { background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }
                : { background: 'var(--color-primary)', color: 'var(--color-on-primary)' }
            }
          >
            {eyebrow}
          </span>
          <p className={displayHeroClassName}>
            <span className="block">{headlineLines[0]}</span>
            <span className="block">{headlineLines[1]}</span>
            <span className="block" style={{ color: accent }}>
              {headlineLines[2]}
            </span>
          </p>
          <span
            className="block h-1 w-12 rounded-[var(--radius-pill)]"
            style={{ background: accent }}
            aria-hidden="true"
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
        className="relative z-10 flex flex-1 flex-col bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:p-[var(--space-hero-right)]"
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
            OAuth 2.0 · cifrado TLS
          </Text>
          <Text
            as="span"
            className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            Privacidad · Términos · Soporte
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
  const style =
    tone === 'danger'
      ? { background: 'var(--color-danger-soft)', borderColor: 'var(--color-danger)' }
      : { background: 'var(--color-primary-soft)', borderColor: 'var(--color-primary)' };
  return (
    <div
      className="flex w-full items-center gap-[var(--space-checkbox-row)] rounded-[var(--radius-lg)] border-[1.5px] px-[var(--space-input-px)] py-[var(--space-input-py)] text-left"
      style={style}
    >
      <span
        className="flex h-[var(--size-icon-md)] w-[var(--size-icon-md)] shrink-0 items-center justify-center"
        style={{ color: tone === 'danger' ? 'var(--color-danger)' : 'var(--color-text-strong)' }}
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

function ProviderIcon({ provider }: { provider: SsoProvider }) {
  if (provider === 'google') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <title>Google</title>
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0012 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A10.99 10.99 0 001 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
          fill="#EA4335"
        />
      </svg>
    );
  }
  if (provider === 'apple') {
    return (
      <svg width="16" height="18" viewBox="0 0 16 20" aria-hidden="true">
        <title>Apple</title>
        <path
          d="M11.62 10.55c.03 3.14 2.75 4.19 2.78 4.2-.02.07-.43 1.48-1.42 2.93-.85 1.26-1.74 2.51-3.13 2.53-1.37.03-1.8-.81-3.37-.81-1.56 0-2.04.78-3.34.84-1.34.05-2.36-1.36-3.22-2.61C.1 14.79-1.2 9.82 1.16 6.5c1.17-1.67 3.26-2.72 5.5-2.76 1.32-.03 2.56.9 3.37.9.81 0 2.32-1.11 3.91-.95.67.03 2.55.27 3.76 2.05-.1.06-2.24 1.31-2.22 3.9zM9.1 2.35c.73-.88 1.21-2.1 1.08-3.32-1.05.04-2.32.7-3.07 1.58-.67.78-1.26 2.03-1.1 3.22 1.17.09 2.37-.59 3.1-1.48z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (provider === 'facebook') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <title>Facebook</title>
        <path
          d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
          fill="#1877F2"
        />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <title>Microsoft</title>
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

'use client';

import { Link } from '@/lib/i18n/link';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

import { LocaleSwitcher } from '@/components/auth/locale-switcher';
import { Logo } from '@/components/ui/logo';
import { AUTH_DICTIONARIES } from '@/lib/i18n/dictionaries/auth';
import { REGISTER_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/register';
import { useLocale } from '@/lib/i18n/provider';
import { cn } from '@/shared/utils/cn';

import type { AuthSsoProvider } from '../api/contracts';

// CMP-AUTH-SplitShell — compartido R002.C001 (Login) + R002.C006/C007/C008 (Register flow).
// Garantiza consistencia visual: TopBar 72px + split 50/50 lg+ con brand panel gradient navy.
// Steps opcional: si se pasan, renderiza progreso 3 pasos con check verde en completados.

export type RegisterStep = 1 | 2 | 3;

interface AuthSplitShellProps {
  /** Página identificada (PAGE-R002.C001 / R002.C006 / etc) — para data-page-id */
  pageId: string;
  /** Frame Figma (R002.C001 / R002.C006 / etc) — para data-figma-frame */
  figmaFrame: string;

  /** TopBar right slot: link contextual ("¿Ya tienes cuenta? Inicia sesión") */
  topBarRight?: ReactNode;

  /** Brand panel — variante login o register (steps 1/2/3) */
  variant: 'login' | 'register';
  /** Solo register: paso actual del wizard */
  step?: RegisterStep;

  /** Override SSO: si presente, el brand panel usa copy SSO ("CASI LISTO" / "Conectado.")
   *  con interpolación del nombre del provider. El step indicator sigue mostrándose normal. */
  ssoProvider?: AuthSsoProvider;

  /** Card content (right column) */
  children: ReactNode;

  /** Optional override del data-component-id para identificación única */
  cardComponentId?: string;
}

const PROVIDER_NAMES: Record<AuthSsoProvider, string> = {
  google: 'Google',
  apple: 'Apple',
  microsoft: 'Microsoft',
  facebook: 'Facebook',
};

const REGISTER_STEPS: ReadonlyArray<RegisterStep> = [1, 2, 3];

export function AuthSplitShell({
  pageId,
  figmaFrame,
  topBarRight,
  variant,
  step,
  ssoProvider,
  children,
  cardComponentId,
}: AuthSplitShellProps) {
  const { locale } = useLocale();
  const authT = AUTH_DICTIONARIES[locale];
  const regT = REGISTER_DICTIONARIES[locale];

  const eyebrowMap = {
    login: undefined,
    register_1: regT.brand_panel.eyebrow_step1,
    register_2: regT.brand_panel.eyebrow_step2,
    register_3: regT.brand_panel.eyebrow_step3,
  } as const;

  const headlineMap = {
    login: [
      authT.brand_panel.headline_a,
      authT.brand_panel.headline_b,
      authT.brand_panel.headline_c,
    ],
    register_1: [
      regT.brand_panel.headline_step1_a,
      regT.brand_panel.headline_step1_b,
      regT.brand_panel.headline_step1_c,
    ],
    register_2: [regT.brand_panel.headline_step2_a, regT.brand_panel.headline_step2_b],
    register_3: [regT.brand_panel.headline_step3_a, regT.brand_panel.headline_step3_b],
  } as const;

  const subheadMap = {
    login: authT.brand_panel.subhead,
    register_1: regT.brand_panel.subhead_step1,
    register_2: regT.brand_panel.subhead_step2,
    register_3: regT.brand_panel.subhead_step3,
  } as const;

  const variantKey: keyof typeof headlineMap =
    variant === 'login'
      ? 'login'
      : (`register_${step ?? 1}` as 'register_1' | 'register_2' | 'register_3');

  const providerName = ssoProvider ? PROVIDER_NAMES[ssoProvider] : null;

  const eyebrow = ssoProvider
    ? regT.sso.brand_eyebrow
    : variant === 'login'
      ? authT.brand_panel.eyebrow
      : eyebrowMap[variantKey];
  const headline = ssoProvider
    ? [regT.sso.brand_headline_a, regT.sso.brand_headline_b]
    : headlineMap[variantKey];
  const subhead = ssoProvider
    ? tInterpolate(regT.sso.brand_subhead, { provider: providerName ?? '' })
    : subheadMap[variantKey];
  const bullets =
    variant === 'login'
      ? [
          authT.brand_panel.bullet_siku,
          authT.brand_panel.bullet_scope,
          authT.brand_panel.bullet_trainlink,
        ]
      : [regT.brand_panel.bullet_1, regT.brand_panel.bullet_2, regT.brand_panel.bullet_3];

  return (
    <div data-page-id={pageId} className="min-h-screen">
      {/* TOPBAR */}
      <header
        className="flex h-[72px] items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6 lg:px-20"
        data-component-id="CMP-AUTH-TopBar"
      >
        <Link
          href="/"
          aria-label="TrainingView"
          className="rounded-[var(--radius-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Logo variant="horizontal" tone="brand" size={28} />
        </Link>

        <div className="flex items-center gap-4">
          <LocaleSwitcher />
          {topBarRight}
        </div>
      </header>

      {/* SPLIT BODY */}
      <div className="grid min-h-[calc(100vh-72px)] grid-cols-1 lg:grid-cols-2">
        {/* LEFT: Brand panel (gradient navy) */}
        <aside
          className="relative hidden overflow-hidden px-[72px] py-[60px] lg:flex lg:flex-col lg:justify-between"
          style={{
            background:
              'linear-gradient(135deg, var(--color-primary-deep) 0%, var(--color-primary) 60%, var(--color-primary-light) 100%)',
          }}
          data-component-id="CMP-AUTH-BrandPanel"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 0%, color-mix(in oklch, var(--color-accent) 24%, transparent), transparent 55%), radial-gradient(circle at 0% 100%, color-mix(in oklch, var(--color-primary-light) 30%, transparent), transparent 50%)',
            }}
          />

          <div className="relative tv-hero-entrance">
            <Logo variant="horizontal" tone="inverse" size={48} className="mb-4" />
            {eyebrow && (
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65">
                {eyebrow}
              </p>
            )}
          </div>

          <div className="relative max-w-[576px] tv-fade-up tv-stagger-2">
            <h2 className="font-[family-name:var(--font-display)] text-[40px] font-bold leading-[1.05] tracking-[-0.02em] text-white">
              {headline.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h2>
            <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-white/85">
              {subhead}
            </p>

            <ul className="mt-8 space-y-3">
              {bullets.map((label, i) => (
                <li
                  key={label}
                  className={cn('flex items-center gap-3 tv-fade-up', `tv-stagger-${i + 3}`)}
                >
                  <span
                    className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full"
                    style={{ background: 'var(--color-accent)' }}
                    aria-hidden="true"
                  >
                    <Check size={12} strokeWidth={3} className="text-white" />
                  </span>
                  <span className="text-[14px] font-medium text-white/90">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* RIGHT: Card column */}
        <section
          className="flex items-center justify-center px-4 py-10 lg:px-20"
          style={{ background: 'var(--color-surface-muted)' }}
        >
          <div
            className="tv-fade-up w-full max-w-[480px] rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-7 shadow-[var(--shadow-lg)] sm:p-8"
            data-component-id={cardComponentId ?? 'CMP-AUTH-Card'}
            data-figma-frame={figmaFrame}
          >
            {/* STEP INDICATOR (only register) — patrón premium minimal:
                3 segmentos progress bar (1px) + 3 labels alineados al centro de cada segmento.
                Skills aplicadas: /impeccable + /ux-design + /ui-ux-pro-max + /ui-ux-designer. */}
            {variant === 'register' && step && (
              <div
                className="mb-3 flex flex-col gap-2"
                data-component-id="CMP-AUTH-StepIndicator"
                role="progressbar"
                aria-valuenow={step}
                aria-valuemin={1}
                aria-valuemax={3}
                aria-label={`Paso ${step} de 3`}
              >
                <div className="flex h-1 items-center gap-1">
                  {REGISTER_STEPS.map((s) => (
                    <span
                      key={s}
                      className={cn(
                        'h-1 flex-1 rounded-full transition',
                        s < step && 'bg-[color:var(--color-accent)]',
                        s === step && 'bg-[color:var(--color-primary)]',
                        s > step && 'bg-[color:var(--color-border)]',
                      )}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <div className="flex">
                  {REGISTER_STEPS.map((s) => {
                    const completed = s < step;
                    const active = s === step;
                    const labelKey = s === 1 ? 'step1' : s === 2 ? 'step2' : 'step3';
                    return (
                      <span
                        key={s}
                        aria-current={active ? 'step' : undefined}
                        className={cn(
                          'flex-1 text-center text-[10px] uppercase tracking-[0.14em] transition',
                          active && 'font-bold text-[color:var(--color-primary)]',
                          completed && 'font-medium text-[color:var(--color-text-muted)]',
                          !completed &&
                            !active &&
                            'font-medium text-[color:var(--color-text-faint)]',
                        )}
                      >
                        {regT.steps[labelKey]}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {children}
          </div>
        </section>
      </div>
    </div>
  );
}

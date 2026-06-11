'use client';
// figma-frame: /onboarding/welcome

// StepBienvenidaView — Intro del onboarding ATLETA (frame R004.C001 / 8529:2).
// Diseado al lenguaje de las ramas R005/R006: split-screen full-bleed.
//   LEFT  = hero performance (mismo patrón que login/register: foto + BrandLockup
//           + Pill PERFORMANCE + "BIENVENIDO {nombre}." + AccentLine + caption).
//   RIGHT = "Vamos a configurar tu perfil" + roadmap de 5 pasos + CTA.
// NO usa WizardShell (el stepper superior es para los pasos 2-6). NO importa api/
// (regla B8). Copy del diccionario i18n (sección bienvenida). Tokens var(--*).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { AccentLine, BrandLockup, Button, Pill, Text } from '@/shared/ui';
import { ArrowRight, Zap } from 'lucide-react';
import Image from 'next/image';

import type { StepBienvenidaViewProps } from './step-bienvenida-view-props';

export type { StepBienvenidaViewProps } from './step-bienvenida-view-props';

export function StepBienvenidaView(props: StepBienvenidaViewProps) {
  const { greeting, submitting, onStart, laterSettingsHref } = props;
  const t = useDict(ONBOARDING_DICTIONARIES).bienvenida;

  return (
    <div
      data-page-id="PAGE-R004.C001-onboarding-bienvenida"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:grid-cols-2 lg:bg-transparent"
    >
      {/* Foto de fondo — solo MÓVIL: backdrop superior. */}
      <Image
        src="/auth-hero-performance.jpg"
        alt=""
        aria-hidden
        width={480}
        height={460}
        priority
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[460px] w-full select-none object-cover object-top opacity-10 grayscale lg:hidden"
      />

      {/* HERO izquierdo — foto + logo + pill + headline + accent + caption. */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-mobile-y)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-R004.C001-OBR-Hero"
      >
        <Image
          src="/auth-hero-performance.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="pointer-events-none hidden select-none object-cover opacity-10 grayscale lg:block"
        />

        <Link
          href="/"
          aria-label={t.brand_aria}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            {t.pill}
          </Pill>
          <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic uppercase leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">{t.greeting_line_a}</span>
            <span className="block">
              {greeting ?? t.greeting_fallback}
              <span className="text-[color:var(--color-primary)]">.</span>
            </span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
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
            {t.hero_caption}
          </Text>
        </div>
      </aside>

      {/* RIGHT — "Vamos a configurar tu perfil" + roadmap + CTA. */}
      <section
        className="relative z-10 flex flex-1 flex-col justify-center gap-[var(--space-hero-stack)] bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-mobile-y)] lg:bg-[var(--color-surface)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-R004.C001-OBR-FormPanel"
      >
        <div className="flex w-full flex-col gap-[var(--space-hero-stack)]">
          <div className="flex flex-col gap-[var(--space-input-stack)]">
            <h2 className="font-[family-name:var(--font-display)] text-[2rem] font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
              {t.panel_title}
            </h2>
            <p className="font-[family-name:var(--font-body)] text-[15.5px] leading-[1.5] text-[var(--color-text-muted)]">
              {t.panel_subtitle}
            </p>
          </div>

          {/* ROADMAP de 5 pasos. */}
          <ol className="flex flex-col" data-component-id="CMP-R004.C001-OBR-Roadmap">
            {t.roadmap.map((step, i) => (
              <li
                key={step.title}
                className={`flex items-center gap-3.5 py-2.5${
                  i > 0 ? ' border-t border-[var(--color-border)]' : ''
                }`}
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  {`0${i + 1}`}
                </span>
                <span className="flex flex-1 flex-col gap-px">
                  <span className="font-[family-name:var(--font-body)] text-[15px] font-semibold text-[var(--color-text-strong)]">
                    {step.title}
                  </span>
                  <span className="font-[family-name:var(--font-body)] text-[12.5px] text-[var(--color-text-muted)]">
                    {step.hint}
                  </span>
                </span>
              </li>
            ))}
          </ol>

          {/* CTA. */}
          <div className="flex flex-col items-start gap-[var(--space-title-gap)]">
            <Button
              type="button"
              variant="primary"
              fullWidth
              loading={submitting}
              onClick={onStart}
              eventId="onboarding.step.next"
              eventProps={{ step: 'bienvenida' }}
              iconLeft={
                <ArrowRight
                  className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
                  aria-hidden="true"
                />
              }
              className="h-auto rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-[var(--space-button-px)] py-[var(--space-input-py)] font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] uppercase tracking-wide text-[var(--color-text-strong)] shadow-none hover:bg-[var(--color-primary)] hover:opacity-95"
              data-component-id="CMP-R004.C001-OBR-StartCTA"
            >
              {t.cta_start}
            </Button>
            <Link
              href={laterSettingsHref}
              className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[var(--color-text-muted)] underline-offset-4 transition hover:text-[var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              data-component-id="CMP-R004.C001-OBR-LaterLink"
            >
              {t.later_settings}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

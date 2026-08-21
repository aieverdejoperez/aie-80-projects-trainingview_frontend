'use client';
// figma-frame: /onboarding/welcome

// StepBienvenidaView — Intro del onboarding ATLETA (Figma 16973-12419).
// Rediseñado para COINCIDIR con los demás pasos del wizard: mismo chrome vía
// WizardShell (header logo+saltar / contenido centrado / footer Atrás·microcopy·
// Comenzar). En modo `intro` el shell oculta el stepper (la bienvenida no cuenta
// como paso de datos) y el botón Atrás queda deshabilitado (no hay paso previo).
// El CTA "Comenzar" es el botón Continuar del footer (nextLabel); el microcopy
// central es el enlace "Configurar más tarde desde Ajustes" (footerNote).
// NO importa api/ (regla B8). Copy del diccionario i18n. Tokens var(--*).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { AccentLine } from '@/shared/ui';
import confetti from 'canvas-confetti';
import { useEffect } from 'react';

import type { StepBienvenidaViewProps } from './step-bienvenida-view-props';
import { WizardShell } from './wizard-shell';

export type { StepBienvenidaViewProps } from './step-bienvenida-view-props';

export function StepBienvenidaView(props: StepBienvenidaViewProps) {
  const { greeting, submitting, onStart, laterSettingsHref } = props;
  const t = useDict(ONBOARDING_DICTIONARIES).bienvenida;

  useEffect(() => {
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
      colors: [`#${'0496FF'}`, `#${'11C07C'}`, `#${'FF9A35'}`],
    });
  }, []);

  return (
    <WizardShell
      pageId="PAGE-R004.C001-onboarding-bienvenida"
      figmaFrame="16973-12419"
      step="bienvenida"
      intro
      canProceed={!submitting}
      saving={submitting}
      nextLabel={t.cta_start}
      // onStart ya navega al primer paso (perfil); devolvemos false para que el
      // shell no intente navegar de nuevo.
      onNext={() => {
        onStart();
        return false;
      }}
      footerNote={
        <Link
          href={laterSettingsHref}
          className="hidden text-2xs font-medium text-[color:var(--color-text-faint)] underline-offset-4 transition hover:text-[color:var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] sm:block"
          data-component-id="CMP-R004.C001-OBR-LaterLink"
        >
          {t.later_settings}
        </Link>
      }
    >
      <div
        className="mx-auto flex w-full max-w-[640px] flex-col items-center gap-7 text-center"
        data-component-id="CMP-R004.C001-OBR-Intro"
      >
        {/* Título + acento + subtítulo (centrados, como las cabeceras del wizard). */}
        <div className="flex flex-col items-center gap-4">
          <h1 className="font-[family-name:var(--font-display)] text-[2rem] font-[number:var(--text-display-hero-weight)] leading-tight text-[color:var(--color-text-strong)] lg:text-[2.5rem]">
            {t.greeting_line_a} {greeting ?? t.greeting_fallback}
            <span className="text-[color:var(--color-primary)]">.</span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[480px] font-[family-name:var(--font-body)] text-md leading-normal text-[color:var(--color-text-muted)]">
            {t.panel_subtitle}
          </p>
        </div>

        {/* Card con los 5 pasos del onboarding. */}
        <ol
          className="flex w-full flex-col rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5 text-left shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R004.C001-OBR-Roadmap"
        >
          {t.roadmap.map((step, i) => (
            <li
              key={step.title}
              className={`flex items-center gap-3.5 py-3.5${
                i > 0 ? ' border-t border-[color:var(--color-border-soft)]' : ''
              }`}
            >
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[color:var(--color-text-strong)]"
                aria-hidden="true"
              >
                {`0${i + 1}`}
              </span>
              <span className="flex flex-1 flex-col gap-px">
                <span className="font-[family-name:var(--font-body)] text-md font-semibold text-[color:var(--color-text-strong)]">
                  {step.title}
                </span>
                <span className="font-[family-name:var(--font-body)] text-xs text-[color:var(--color-text-muted)]">
                  {step.hint}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </WizardShell>
  );
}

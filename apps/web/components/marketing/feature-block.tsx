// CMP-R001.C003-LND-FeatureBlock — bloques alternados de /features.
//
// Dos cosas cambiaron aquí respecto a la versión anterior:
//
// 1. La ilustración era una caja gris de 680×284 con el texto "Captura representativa
//    de la funcionalidad", repetida seis veces. Ahora el bloque recibe un `mockup`:
//    una composición tokenizada del producto real (ver `mockups/feature-mockups.tsx`).
//    El `aria-hidden` se conserva porque sigue siendo decoración —la información va en
//    el texto de al lado— pero ya no es un rectángulo vacío.
//
// 2. El layout era 1440 px clavados del Figma: `w-[520px]` + `w-[680px]` + `gap-20` +
//    `px-20` suman 1.440, así que en un móvil de 360 px se recortaban ~540 px por lado.
//    Y como el tema aplica `overflow-x: clip`, no aparecía barra de scroll: el contenido
//    simplemente desaparecía. Ahora es mobile-first y apila en columna hasta `lg`.

import type React from 'react';

import { MockupStage } from './mockups/primitives';

interface FeatureBlockProps {
  id: string;
  direction: 'text-left' | 'visual-left';
  eyebrow: string;
  title: string;
  body: string;
  bullets: string[];
  /** Composición tokenizada del producto. Decorativa: el contenido va en el texto. */
  mockup: React.ReactNode;
  bgWarm?: boolean;
}

export function FeatureBlock({
  id,
  direction,
  eyebrow,
  title,
  body,
  bullets,
  mockup,
  bgWarm = false,
}: FeatureBlockProps) {
  const isVisualLeft = direction === 'visual-left';
  return (
    <section
      className={`flex h-auto w-full scroll-mt-[88px] items-center px-5 py-14 sm:px-8 md:px-12 lg:h-[560px] lg:px-20 lg:py-[100px] ${
        bgWarm ? 'bg-[var(--color-bg)]' : 'bg-[var(--color-surface)]'
      }`}
      id={id}
      data-component-id="CMP-R001.C003-LND-FeatureBlock"
      data-feature-id={id}
    >
      <div
        className={`mx-auto flex w-full max-w-[1280px] flex-col items-center gap-10 lg:flex-row lg:gap-20 ${
          isVisualLeft ? 'lg:flex-row-reverse' : ''
        }`}
      >
        <div className="flex h-auto w-full flex-col gap-5 sm:gap-7 lg:h-[360px] lg:w-[520px]">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
            {eyebrow}
          </span>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl lg:text-4xl">
            {title}
          </h2>
          <p className="text-[15px] leading-normal text-[var(--color-text)] sm:text-md">{body}</p>
          <ul className="flex flex-col gap-2.5">
            {bullets.map((b) => (
              <li
                key={b}
                className="flex items-start gap-2 text-[13px] leading-normal text-[var(--color-text)] sm:text-sm"
              >
                <span
                  className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-text-strong)]"
                  aria-hidden="true"
                />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex w-full min-w-0 justify-center lg:w-[680px]" aria-hidden="true">
          <MockupStage ellipsePos={isVisualLeft ? 'left' : 'right'}>{mockup}</MockupStage>
        </div>
      </div>
    </section>
  );
}

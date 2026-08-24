'use client';

import { PricingAddons } from '@/components/pricing/pricing-addons';
import { PricingCard } from '@/components/pricing/pricing-card';
import { PricingComparator } from '@/components/pricing/pricing-comparator';
import { PricingFAQ } from '@/components/pricing/pricing-faq';
import { PricingStats } from '@/components/pricing/pricing-stats';
import { PricingTabsBar } from '@/components/pricing/pricing-tabs';
import { PricingMonthlyAnnualToggle } from '@/components/pricing/pricing-toggle';
import {
  type BillingInterval,
  type PricingSegment,
  SEGMENT_FOOTNOTE,
  SEGMENT_HERO,
  getPlansForSegment,
} from '@/lib/data/pricing';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

// PAGE-R001.C002-pricing-default
//
// LO QUE ESTABA ROTO, MEDIDO
//
// Las secciones ricas —add-ons, comparador, cifras y FAQ— estaban dentro de un
// `if (segment === 'athlete')`. Consecuencia medida en producción a 1440x900, altura de
// `document.body.scrollHeight` al pulsar cada pestaña:
//
//   Deportistas   3577 px
//   Entrenadores  1886 px   (-47%)
//   Clubes        1889 px   (-47%)
//
// Es decir: al cambiar de pestaña DESAPARECÍA media página y quedaba un CTA suelto
// flotando en un hueco enorme. Y los dos segmentos amputados son justo los de mayor
// ticket, que son los que más necesitan validar límites, permisos y exportación antes
// de contratar.
//
// AHORA: los tres segmentos tienen página completa. Lo que de verdad es específico de
// deportistas (los add-ons de consumo individual y el comparador, cuyas columnas son
// Free/Pro/Elite) sigue siendo suyo; lo que es transversal —cifras de plataforma y
// FAQ— se muestra siempre, y el CTA de demo también.
//
// DENSIDAD: antes TODAS las secciones llevaban `py-16 md:py-20`, el mismo aire entre
// todas, que es lo que producía la sensación de página vacía y estirada. Ahora el ritmo
// es jerárquico: el hero y las tarjetas van pegados (la decisión ocurre ahí) y las
// secciones de apoyo respiran menos. Aproximadamente la mitad de espacio vertical.
//
// FACTURACIÓN ANUAL: el toggle existía en `components/pricing/pricing-toggle.tsx` y no
// lo usaba nadie; `interval` estaba clavado en 'monthly'. Los precios anuales SÍ están
// en el dato (`priceAnnual`), así que se conecta: Pro pasa de 9 €/mes a 7,50 €/mes y la
// tarjeta dice el ahorro exacto en euros, calculado de la resta.

const VALID_SEGMENTS: PricingSegment[] = ['athlete', 'coach', 'org', 'health'];

/** Ritmo vertical único, para no volver a tener ocho secciones con el mismo aire. */
const SECCION = 'px-5 py-10 sm:px-8 md:px-12 lg:px-20 lg:py-14';
const SECCION_APRETADA = 'px-5 py-8 sm:px-8 md:px-12 lg:px-20 lg:py-10';

export default function PricingPage() {
  const searchParams = useSearchParams();
  const initialSegment = (() => {
    const s = searchParams?.get('segment') ?? '';
    return (VALID_SEGMENTS as string[]).includes(s) ? (s as PricingSegment) : 'athlete';
  })();

  const [segment, setSegment] = useState<PricingSegment>(initialSegment);
  const [interval, setInterval] = useState<BillingInterval>('monthly');

  useEffect(() => {
    const s = searchParams?.get('segment') ?? '';
    if ((VALID_SEGMENTS as string[]).includes(s) && s !== segment) {
      setSegment(s as PricingSegment);
    }
  }, [searchParams, segment]);

  const hero = SEGMENT_HERO[segment];
  const plans = getPlansForSegment(segment);
  const footnote = SEGMENT_FOOTNOTE[segment];
  const isHealthSingle = segment === 'health';
  // El comparador y los add-ons hablan de Free/Pro/Elite y de consumo individual: solo
  // tienen sentido en el segmento de deportistas. Lo demás es transversal.
  const muestraDetalleAtleta = segment === 'athlete';

  return (
    <div data-page-id="PAGE-R001.C002-pricing-default" data-figma-frame="R001.C002">
      <section
        className="flex justify-center bg-[var(--color-bg)] px-5 pb-6 pt-12 sm:px-8 md:px-12 lg:px-20 lg:pb-8 lg:pt-16"
        data-component-id="CMP-R001.C002-PHero"
        data-figma-node="13394:7082"
      >
        <div className="flex w-full max-w-[1280px] flex-col items-start gap-4">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-olive)]">
            {hero.kicker}
          </span>
          <h1 className="max-w-[18ch] font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.1] tracking-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
            {hero.h1}
          </h1>
          <p className="max-w-[62ch] text-[15px] leading-relaxed text-[var(--color-text-muted)] sm:text-base">
            {hero.sub}
          </p>
          {/* Segmento y facturación en la MISMA franja: son dos ejes de la misma
              decisión y separarlos obligaba a bajar para encontrar el segundo. */}
          <div className="flex w-full flex-col flex-wrap items-start gap-3 pt-1 sm:flex-row sm:items-center">
            <PricingTabsBar active={segment} onChange={setSegment} />
            <PricingMonthlyAnnualToggle interval={interval} onChange={setInterval} />
          </div>
          {hero.note && <p className="text-xs text-[var(--color-text-muted)]">{hero.note}</p>}
        </div>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-bg)] px-5 pb-10 sm:px-8 md:px-12 lg:px-20 lg:pb-14"
        data-component-id={
          isHealthSingle ? 'CMP-R001.C013-PCardsSingle' : 'CMP-R001.C002-PricingCardsGrid'
        }
      >
        <div className="flex w-full max-w-[1280px] flex-wrap items-stretch justify-center gap-4 lg:gap-5">
          {plans.map((p) => (
            <PricingCard
              key={p.slug}
              plan={p}
              interval={interval}
              variant={isHealthSingle ? 'wide' : 'standard'}
            />
          ))}
        </div>
        {footnote && (
          <p className="mt-6 max-w-[80ch] text-center text-xs leading-normal text-[var(--color-text-muted)]">
            {footnote}
          </p>
        )}
      </section>

      {/* Transversal: las cifras de plataforma valen igual para los tres públicos. */}
      <section
        className={`flex flex-col items-center bg-[var(--color-surface)] ${SECCION_APRETADA}`}
      >
        <PricingStats />
      </section>

      {muestraDetalleAtleta && (
        <>
          <section className={`flex flex-col items-center bg-[var(--color-bg)] ${SECCION}`}>
            <PricingAddons />
          </section>
          <section className={`flex flex-col items-center bg-[var(--color-surface)] ${SECCION}`}>
            <PricingComparator />
          </section>
        </>
      )}

      {/* Transversal: la FAQ de precios responde a objeciones comunes a los tres. */}
      <section className={`flex flex-col items-center bg-[var(--color-bg)] ${SECCION}`}>
        <PricingFAQ />
      </section>

      <PricingFinalDemoCta hero={hero} segment={segment} />
    </div>
  );
}

function PricingFinalDemoCta({
  hero,
  segment,
}: { hero: (typeof SEGMENT_HERO)['athlete']; segment: PricingSegment }) {
  return (
    <section
      className="flex flex-col items-center gap-4 bg-[var(--color-surface)] px-5 py-12 sm:px-8 md:px-12 lg:px-20 lg:py-16"
      data-component-id="CMP-R001.C012-DemoCTA"
    >
      <h2 className="max-w-[24ch] text-balance text-center font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-3xl">
        {hero.finalCtaH2}
      </h2>
      <p className="max-w-[60ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-base">
        {hero.finalCtaSub}
      </p>
      <Link
        href={`${ROUTES.landing.contact()}?reason=demo&source=${hero.finalCtaSource}`}
        className="mt-1 flex h-[52px] w-full max-w-[240px] items-center justify-center rounded-full bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        data-segment={segment}
      >
        Solicita una demo
      </Link>
    </section>
  );
}

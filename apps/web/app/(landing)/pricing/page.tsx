'use client';

import { PricingAddons } from '@/components/pricing/pricing-addons';
import { PricingCard } from '@/components/pricing/pricing-card';
import { PricingComparator } from '@/components/pricing/pricing-comparator';
import { PricingFAQ } from '@/components/pricing/pricing-faq';
import { PricingStats } from '@/components/pricing/pricing-stats';
import { PricingTabsBar } from '@/components/pricing/pricing-tabs';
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

// PAGE-R001.C002-pricing-default — réplica fiel decisión user 'Figma fiel' 2026-04-25.
// Render por segment:
//   athlete  → C002 (8454:10): hero sin tabs, 3 cards Free/Pro/Elite, addons, FAQ.
//   coach    → C012 (8454:50): hero con tabs activa Coach, 3 cards Coach Free/Pro/Elite, footnote, demo CTA.
//   health   → C013 (8454:54): hero con tabs activa Salud, 1 card Health Pro 600w, footnote, demo CTA.
//   org      → C014 (8454:58): hero con tabs activa Clubs/Centros, 3 cards Starter/Business/Enterprise, footnote, demo CTA.

const VALID_SEGMENTS: PricingSegment[] = ['athlete', 'coach', 'org', 'health'];

export default function PricingPage() {
  const searchParams = useSearchParams();
  const initialSegment = (() => {
    const s = searchParams?.get('segment') ?? '';
    return (VALID_SEGMENTS as string[]).includes(s) ? (s as PricingSegment) : 'athlete';
  })();

  const [segment, setSegment] = useState<PricingSegment>(initialSegment);
  // El rediseño 13394 no lleva toggle mensual/anual en el hero → siempre mensual.
  const [interval] = useState<BillingInterval>('monthly');

  useEffect(() => {
    const s = searchParams?.get('segment') ?? '';
    if ((VALID_SEGMENTS as string[]).includes(s) && s !== segment) {
      setSegment(s as PricingSegment);
    }
  }, [searchParams, segment]);

  const hero = SEGMENT_HERO[segment];
  const plans = getPlansForSegment(segment);
  const footnote = SEGMENT_FOOTNOTE[segment];
  const isAthleteDefault = segment === 'athlete';
  const isHealthSingle = segment === 'health';

  return (
    <div data-page-id="PAGE-R001.C002-pricing-default" data-figma-frame="R001.C002">
      <PricingHero segment={segment} onSegmentChange={setSegment} hero={hero} />

      <section
        className={
          'flex flex-col items-center gap-4 bg-[var(--color-bg)] px-6 py-16 md:px-12 lg:px-20 lg:py-20'
        }
        data-component-id={
          isHealthSingle ? 'CMP-R001.C013-PCardsSingle' : 'CMP-R001.C002-PricingCardsGrid'
        }
      >
        <div className={'flex w-full max-w-[1280px] flex-wrap items-stretch justify-center gap-6'}>
          {plans.map((p) => (
            <PricingCard
              key={p.slug}
              plan={p}
              interval={interval}
              variant={isHealthSingle ? 'wide' : 'standard'}
            />
          ))}
        </div>
      </section>

      {isAthleteDefault && (
        <>
          <section className="flex flex-col items-center bg-[var(--color-bg)] px-6 py-16 md:px-12 lg:px-20 lg:py-20">
            <PricingAddons />
          </section>
          <section className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-16 md:px-12 lg:px-20 lg:py-20">
            <PricingComparator />
          </section>
          <section className="flex flex-col items-center bg-[var(--color-bg)] px-6 py-16 md:px-12 lg:px-20 lg:py-20">
            <PricingStats />
          </section>
          <section className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-16 md:px-12 lg:px-20 lg:py-20">
            <PricingFAQ />
          </section>
        </>
      )}

      {!isAthleteDefault && (
        <>
          {footnote && (
            <section className="flex flex-col items-center bg-[var(--color-surface)] px-6 py-10 md:px-12 lg:px-20">
              <p className="max-w-[80ch] text-center text-xs italic leading-normal text-[var(--color-text-muted)]">
                {footnote}
              </p>
            </section>
          )}
          <PricingFinalDemoCta hero={hero} segment={segment} />
        </>
      )}
    </div>
  );
}

interface PricingHeroProps {
  segment: PricingSegment;
  onSegmentChange: (s: PricingSegment) => void;
  hero: (typeof SEGMENT_HERO)['athlete'];
}

function PricingHero({ segment, onSegmentChange, hero }: PricingHeroProps) {
  return (
    <section
      className="flex justify-center bg-[var(--color-bg)] px-6 py-16 md:px-12 lg:px-20 lg:py-24"
      data-component-id="CMP-R001.C002-PHero"
      data-figma-node="13394:7082"
    >
      <div className="flex w-full max-w-[1280px] flex-col items-start gap-5">
        <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-olive)]">
          {hero.kicker}
        </span>
        <h1 className="max-w-[18ch] font-[family-name:var(--font-display)] text-4xl font-bold leading-tight tracking-tight text-[color:var(--color-text-strong)] sm:text-5xl lg:text-6xl">
          {hero.h1}
        </h1>
        <p className="max-w-[620px] text-lg leading-relaxed text-[var(--color-text-muted)]">
          {hero.sub}
        </p>
        <div className="mt-2">
          <PricingTabsBar active={segment} onChange={onSegmentChange} />
        </div>
        {hero.note && <p className="text-sm text-[var(--color-text-muted)]">{hero.note}</p>}
      </div>
    </section>
  );
}

function PricingFinalDemoCta({
  hero,
  segment,
}: { hero: (typeof SEGMENT_HERO)['athlete']; segment: PricingSegment }) {
  return (
    <section
      className="flex flex-col items-center gap-5 bg-[var(--color-surface)] px-6 py-16 md:px-12 lg:px-20 lg:py-20"
      data-component-id="CMP-R001.C012-DemoCTA"
    >
      <h2 className="text-center font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]">
        {hero.finalCtaH2}
      </h2>
      <p className="max-w-[60ch] text-center text-md leading-normal text-[var(--color-text)]">
        {hero.finalCtaSub}
      </p>
      <Link
        href={`${ROUTES.landing.contact()}?reason=demo&source=${hero.finalCtaSource}`}
        className="flex h-[52px] w-full max-w-[220px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        data-segment={segment}
      >
        Solicita una demo
      </Link>
    </section>
  );
}

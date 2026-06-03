'use client';

import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { PricingAddons } from '@/components/pricing/pricing-addons';
import { PricingCard } from '@/components/pricing/pricing-card';
import { PricingComparatorTease } from '@/components/pricing/pricing-comparator-tease';
import { PricingFAQ } from '@/components/pricing/pricing-faq';
import { PricingTabsBar } from '@/components/pricing/pricing-tabs';
import { PricingMonthlyAnnualToggle } from '@/components/pricing/pricing-toggle';
import {
  type BillingInterval,
  type PricingSegment,
  SEGMENT_FOOTNOTE,
  SEGMENT_HERO,
  getPlansForSegment,
} from '@/lib/data/pricing';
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
  const isAthleteDefault = segment === 'athlete';
  const isHealthSingle = segment === 'health';

  return (
    <div data-page-id="PAGE-R001.C002-pricing-default" data-figma-frame="R001.C002">
      <TopBar />
      <main>
        <PricingHero
          segment={segment}
          interval={interval}
          onSegmentChange={setSegment}
          onIntervalChange={setInterval}
          hero={hero}
          showTabs={!isAthleteDefault}
        />

        <section
          className={
            'flex flex-col items-center gap-[16px] bg-[var(--color-bg)] px-[80px] py-[80px]'
          }
          data-component-id={
            isHealthSingle ? 'CMP-R001.C013-PCardsSingle' : 'CMP-R001.C002-PricingCardsGrid'
          }
        >
          <div
            className={`flex w-[1280px] items-stretch ${isHealthSingle ? 'justify-center' : 'justify-between'} gap-[24px]`}
          >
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
            <section className="flex flex-col items-center bg-[var(--color-bg)] px-[80px] py-[80px]">
              <PricingAddons />
            </section>
            <section className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[80px]">
              <PricingComparatorTease />
            </section>
            <section className="flex flex-col items-center bg-[var(--color-bg)] px-[80px] py-[80px]">
              <PricingFAQ />
            </section>
          </>
        )}

        {!isAthleteDefault && (
          <>
            {footnote && (
              <section className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[40px]">
                <p className="max-w-[80ch] text-center text-[12.5px] italic leading-[1.55] text-[var(--color-text-muted)]">
                  {footnote}
                </p>
              </section>
            )}
            <PricingFinalDemoCta hero={hero} segment={segment} />
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

interface PricingHeroProps {
  segment: PricingSegment;
  interval: BillingInterval;
  onSegmentChange: (s: PricingSegment) => void;
  onIntervalChange: (i: BillingInterval) => void;
  hero: (typeof SEGMENT_HERO)['athlete'];
  showTabs: boolean;
}

function PricingHero({
  segment,
  interval,
  onSegmentChange,
  onIntervalChange,
  hero,
  showTabs,
}: PricingHeroProps) {
  return (
    <section
      className="flex h-[360px] flex-col items-center gap-[20px] bg-[var(--color-bg)] px-[80px] py-[64px]"
      data-component-id="CMP-R001.C002-PHero"
      data-figma-node="8458:288"
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-training)]">
        {hero.kicker}
      </span>
      <h1 className="max-w-[20ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.1] tracking-[-0.02em] text-[var(--color-primary)]">
        {hero.h1}
      </h1>
      <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
        {hero.sub}
      </p>
      <div className="mt-[8px] flex items-center gap-[24px]">
        {showTabs && <PricingTabsBar active={segment} onChange={onSegmentChange} />}
        <PricingMonthlyAnnualToggle interval={interval} onChange={onIntervalChange} />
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
      className="flex flex-col items-center gap-[20px] bg-[var(--color-surface)] px-[80px] py-[80px]"
      data-component-id="CMP-R001.C012-DemoCTA"
    >
      <h2 className="text-center font-[family-name:var(--font-display)] text-[28px] font-bold text-[var(--color-primary)]">
        {hero.finalCtaH2}
      </h2>
      <p className="max-w-[60ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
        {hero.finalCtaSub}
      </p>
      <a
        href={`${ROUTES.landing.contact()}?reason=demo&source=${hero.finalCtaSource}`}
        className="flex h-[52px] w-[220px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-[24px] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        data-segment={segment}
      >
        Solicita una demo
      </a>
    </section>
  );
}

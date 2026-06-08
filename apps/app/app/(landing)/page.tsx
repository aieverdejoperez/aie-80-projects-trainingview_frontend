import { Suspense } from 'react';

import { Audiences } from '@/components/landing/audiences';
import { Challenges } from '@/components/landing/challenges';
import { Features } from '@/components/landing/features';
import { FinalCta } from '@/components/landing/final-cta';
import { Hero } from '@/components/landing/hero';
import { HowItWorks } from '@/components/landing/how-it-works';
import { LogoutToast } from '@/components/landing/logout-toast';
import { PricingSection } from '@/components/landing/pricing-section';
import { SportsStrip } from '@/components/landing/sports-strip';
import { Stats } from '@/components/landing/stats';
import { Testimonials } from '@/components/landing/testimonials';

export const metadata = {
  title: 'TrainingView — Tu entrenamiento deportivo, inteligente y conectado',
  description:
    'Plataforma deportiva integral: SIKU AI, planificación, registro, análisis, marketplace profesional y comunidad. Beta abierta en España.',
};

// PAGE-R001.C001-home-default — public landing.
// Implementa fielmente el diseño Figma "Landing (Moderna)" (node 11117:311). Orden:
// TopBar · Hero · Stats · Deportes · Cómo funciona · Features · Retos · Pricing ·
// Roles · Testimonios · CTA · Footer. (Integraciones viven en el Hero, no como tira.)
export default function LandingPage() {
  return (
    <div data-page-id="PAGE-R001.C001-home-default" data-figma-frame="R001.C001">
      <Suspense fallback={null}>
        <LogoutToast />
      </Suspense>
      <Hero />
      <Stats />
      <SportsStrip />
      <HowItWorks />
      <Features />
      <Challenges />
      <PricingSection />
      <Audiences />
      <Testimonials />
      <FinalCta />
    </div>
  );
}

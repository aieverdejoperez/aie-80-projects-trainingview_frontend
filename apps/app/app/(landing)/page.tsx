import { Suspense } from 'react';

import { Audiences } from '@/components/landing/audiences';
import { Challenges } from '@/components/landing/challenges';
import { Features } from '@/components/landing/features';
import { FinalCta } from '@/components/landing/final-cta';
import { Footer } from '@/components/landing/footer';
import { Hero } from '@/components/landing/hero';
import { HowItWorks } from '@/components/landing/how-it-works';
import { LogoutToast } from '@/components/landing/logout-toast';
import { PricingSection } from '@/components/landing/pricing-section';
import { SocialProof } from '@/components/landing/social-proof';
import { SportsStrip } from '@/components/landing/sports-strip';
import { Stats } from '@/components/landing/stats';
import { Testimonials } from '@/components/landing/testimonials';
import { TopBar } from '@/components/landing/top-bar';

export const metadata = {
  title: 'TrainingView — Tu entrenamiento deportivo, inteligente y conectado',
  description:
    'Plataforma deportiva integral: SIKU AI, planificación, registro, análisis, marketplace profesional y comunidad. Beta abierta en España.',
};

// PAGE-R001.C001-home-default — public landing.
// Alineada al diseño Figma "Landing (Moderna)" (node 11117:311). Orden de secciones:
// TopBar · Hero · Stats · Deportes · Cómo funciona · Integraciones · Features · Retos ·
// Pricing · Roles · Testimonios · CTA · Footer.
export default function LandingPage() {
  return (
    <div data-page-id="PAGE-R001.C001-home-default" data-figma-frame="R001.C001">
      <Suspense fallback={null}>
        <LogoutToast />
      </Suspense>
      <TopBar />
      <main>
        <Hero />
        <Stats />
        <SportsStrip />
        <HowItWorks />
        <SocialProof />
        <Features />
        <Challenges />
        <PricingSection />
        <Audiences />
        <Testimonials />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

import { Suspense } from 'react';

import { Audiences } from '@/components/landing/audiences';
import { Features } from '@/components/landing/features';
import { FinalCta } from '@/components/landing/final-cta';
import { Footer } from '@/components/landing/footer';
import { Hero } from '@/components/landing/hero';
import { LogoutToast } from '@/components/landing/logout-toast';
import { SocialProof } from '@/components/landing/social-proof';
import { SportsStrip } from '@/components/landing/sports-strip';
import { Testimonials } from '@/components/landing/testimonials';
import { TopBar } from '@/components/landing/top-bar';

export const metadata = {
  title: 'TrainingView — Tu entrenamiento deportivo, inteligente y conectado',
  description:
    'Plataforma deportiva integral: SIKU AI, planificación, registro, análisis, marketplace profesional y comunidad. Beta abierta en España.',
};

// PAGE-R001.C001-home-default — public landing (Figma frame 8454:6).
// Sections: TopBar · Hero · SocialProof · Features · SportsStrip · Audiences · Testimonials · FinalCTA · Footer.
export default function LandingPage() {
  return (
    <div data-page-id="PAGE-R001.C001-home-default" data-figma-frame="R001.C001">
      <Suspense fallback={null}>
        <LogoutToast />
      </Suspense>
      <TopBar />
      <main>
        <Hero />
        <SocialProof />
        <Features />
        <SportsStrip />
        <Audiences />
        <Testimonials />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}

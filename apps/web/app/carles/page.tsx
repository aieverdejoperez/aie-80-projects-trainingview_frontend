import { Suspense } from 'react';

import { Audiences } from '@/components/landing/audiences';
import { Challenges } from '@/components/landing/challenges';
import { FaqSection } from '@/components/landing/faq-section';
import { Features } from '@/components/landing/features';
import { FinalCta } from '@/components/landing/final-cta';
import { HowItWorks } from '@/components/landing/how-it-works';
import { LogoWall } from '@/components/landing/logo-wall';
import { LogoutToast } from '@/components/landing/logout-toast';
import { PricingSection } from '@/components/landing/pricing-section';
import { ProblemSection } from '@/components/landing/problem-section';
import { SportsStrip } from '@/components/landing/sports-strip';
import { Stats } from '@/components/landing/stats';
import { Testimonials } from '@/components/landing/testimonials';
import { CarlesHero } from './carles-hero';

export const metadata = {
  title: 'TrainingView — IA para tu entrenamiento deportivo',
  description:
    'SIKU AI analiza tu sueño, fatiga y carga para ajustar tu plan cada día. Planificación, análisis y comunidad para 8 deportes. 14 días gratis, sin tarjeta.',
};

// PAGE-R001.C001-home-default — public landing (Carles variant).
// Orden narrativo: credibilidad → problema → solución → prueba social → cierre.
export default function CarlesLandingPage() {
  return (
    <div data-page-id="PAGE-R001.C001-home-carles" data-figma-frame="R001.C001">
      <Suspense fallback={null}>
        <LogoutToast />
      </Suspense>
      {/* 1. Hook + propuesta de valor */}
      <CarlesHero />
      {/* 2. Señales de credibilidad */}
      <Stats />
      <SportsStrip />
      {/* 3. Nombrar el dolor */}
      <ProblemSection />
      {/* 4. Presentar la solución */}
      <HowItWorks />
      <Features />
      {/* 5. Trust técnico */}
      <LogoWall />
      {/* 6. Prueba social + gamificación */}
      <Challenges />
      <Testimonials />
      {/* 7. Decisión de compra */}
      <PricingSection />
      <Audiences />
      {/* 8. Manejar objeciones */}
      <FaqSection />
      {/* 9. Cierre */}
      <FinalCta />
    </div>
  );
}

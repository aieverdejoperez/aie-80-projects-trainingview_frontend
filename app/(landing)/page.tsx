import { Audiences } from '@/components/landing/audiences';
import { Features } from '@/components/landing/features';
import { FinalCta } from '@/components/landing/final-cta';
import { Footer } from '@/components/landing/footer';
import { Hero } from '@/components/landing/hero';
import { SportsStrip } from '@/components/landing/sports-strip';
import { Testimonials } from '@/components/landing/testimonials';
import { TopBar } from '@/components/landing/top-bar';

export const metadata = {
  title: 'TrainingView — Tu entrenamiento deportivo, inteligente y conectado',
  description:
    'Plataforma deportiva integral: planificación, registro, análisis, marketplace profesional y comunidad. Beta abierta en España.',
};

// PAGE-R001.C001-home-default — public landing (Figma frame 8454:6).
// When unauthenticated, this is the entry point at `/`.
// When authenticated, middleware redirects to /inicio (Dashboard).
export default function LandingPage() {
  return (
    <div data-page-id="PAGE-R001.C001-home-default" data-figma-frame="R001.C001">
      <TopBar />
      <Hero />
      <Features />
      <SportsStrip />
      <Audiences />
      <Testimonials />
      <FinalCta />
      <Footer />
    </div>
  );
}

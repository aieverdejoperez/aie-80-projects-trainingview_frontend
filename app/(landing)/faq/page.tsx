import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { FaqAccordion, FaqContactCta, FaqHero } from '@/components/marketing/faq-accordion';

// PAGE-R001.C004-faq-default — réplica fiel del Figma 8454:18.

export const metadata = {
  title: 'TrainingView — Preguntas frecuentes',
  description:
    'Las dudas más comunes sobre TrainingView, SIKU AI, planes, Train-Link e integraciones.',
};

export default function FaqPage() {
  return (
    <div data-page-id="PAGE-R001.C004-faq-default" data-figma-frame="R001.C004">
      <TopBar />
      <main>
        <FaqHero />
        <FaqAccordion />
        <FaqContactCta />
      </main>
      <Footer />
    </div>
  );
}

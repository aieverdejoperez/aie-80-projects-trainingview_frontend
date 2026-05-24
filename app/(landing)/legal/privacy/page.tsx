import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { LegalLayout } from '@/components/marketing/legal-layout';
import { LEGAL_DOCS } from '@/lib/data/legal';

// PAGE-R001.C024-legal-privacy — réplica fiel del Figma 8455:26.

export const metadata = {
  title: 'TrainingView — Política de privacidad',
  description: 'Política de privacidad RGPD/LOPDGDD de TrainingView (VERDEJO PEREZ AIE).',
};

export default function PrivacyPage() {
  return (
    <div data-page-id="PAGE-R001.C024-legal-privacy" data-figma-frame="R001.C024">
      <TopBar />
      <LegalLayout doc={LEGAL_DOCS.privacy} />
      <Footer />
    </div>
  );
}

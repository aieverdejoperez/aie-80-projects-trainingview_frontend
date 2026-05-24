import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { LegalLayout } from '@/components/marketing/legal-layout';
import { LEGAL_DOCS } from '@/lib/data/legal';

// PAGE-R001.C025-legal-terms — réplica fiel del Figma 8455:30.

export const metadata = {
  title: 'TrainingView — Términos y condiciones',
  description: 'Términos y condiciones de uso de TrainingView (VERDEJO PEREZ AIE).',
};

export default function TermsPage() {
  return (
    <div data-page-id="PAGE-R001.C025-legal-terms" data-figma-frame="R001.C025">
      <TopBar />
      <LegalLayout doc={LEGAL_DOCS.terms} />
      <Footer />
    </div>
  );
}

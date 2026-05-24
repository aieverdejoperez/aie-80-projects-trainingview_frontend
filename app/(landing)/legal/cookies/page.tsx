import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { LegalLayout } from '@/components/marketing/legal-layout';
import { LEGAL_DOCS } from '@/lib/data/legal';

// PAGE-R001.C026-legal-cookies — réplica fiel del Figma 8455:34.

export const metadata = {
  title: 'TrainingView — Política de cookies',
  description:
    'Política de cookies de TrainingView. Sólo cookies técnicas + Plausible Analytics sin cookies.',
};

export default function CookiesLegalPage() {
  return (
    <div data-page-id="PAGE-R001.C026-legal-cookies" data-figma-frame="R001.C026">
      <TopBar />
      <LegalLayout doc={LEGAL_DOCS.cookies} />
      <Footer />
    </div>
  );
}

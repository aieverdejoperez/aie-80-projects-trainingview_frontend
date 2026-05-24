import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { LegalLayout } from '@/components/marketing/legal-layout';
import { LEGAL_DOCS } from '@/lib/data/legal';

// PAGE-R001.C027-legal-notice — réplica fiel del Figma 8455:38.

export const metadata = {
  title: 'TrainingView — Aviso legal',
  description: 'Aviso legal LSSI-CE de TrainingView (VERDEJO PEREZ AIE).',
};

export default function NoticePage() {
  return (
    <div data-page-id="PAGE-R001.C027-legal-notice" data-figma-frame="R001.C027">
      <TopBar />
      <LegalLayout doc={LEGAL_DOCS.notice} />
      <Footer />
    </div>
  );
}

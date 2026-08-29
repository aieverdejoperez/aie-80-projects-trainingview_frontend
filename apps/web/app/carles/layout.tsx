import { Footer } from '@/components/landing/footer';
import { CookieBanner } from '@/components/marketing/cookie-banner';
import type { ReactNode } from 'react';

export default function CarlesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <main>{children}</main>
      <Footer />
      <CookieBanner />
    </div>
  );
}

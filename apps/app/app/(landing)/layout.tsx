import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { CookieBanner } from '@/components/marketing/cookie-banner';
import type { ReactNode } from 'react';

export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[color:var(--color-surface)]">
      <TopBar />
      <main>{children}</main>
      <Footer />
      <CookieBanner />
    </div>
  );
}

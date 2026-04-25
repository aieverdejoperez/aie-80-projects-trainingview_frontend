import type { ReactNode } from 'react';
import { CookieBanner } from '@/components/marketing/cookie-banner';

export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[color:var(--color-surface)]">
      {children}
      <CookieBanner />
    </main>
  );
}

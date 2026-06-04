import { Providers } from '@/components/providers';
import type { Metadata } from 'next';
import { Hanken_Grotesk, Montserrat } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// Branding v2 (2026-06-02) — mismas familias que el producto principal para
// coherencia visual. TODO post-MVP: evaluar alternativas más ligeras o
// consolidar a una sola familia. Ver frontend/docs/BRANDING_V2_GUIDE.md.
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--brand-v2-font-montserrat',
  display: 'swap',
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--brand-v2-font-hanken',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TrainingView Backoffice',
  description: 'Backoffice de plataforma para administración y operación',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`${montserrat.variable} ${hankenGrotesk.variable}`}
      lang="es"
      suppressHydrationWarning
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

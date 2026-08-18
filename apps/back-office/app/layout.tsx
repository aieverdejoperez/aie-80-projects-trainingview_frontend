import { Providers } from '@/components/providers';
import type { Metadata } from 'next';
import { Hanken_Grotesk, Montserrat } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// Mismas familias + MISMAS variables CSS que la app principal (--font-display-src /
// --font-body-src), que es lo que consume el theme.css canónico. Así la fuente del
// back-office es idéntica a la de la web.
const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-display-src',
  display: 'swap',
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body-src',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TrainingView Backoffice',
  description: 'Backoffice de plataforma para administración y operación',
  icons: {
    icon: [{ url: '/trainingview-logo.svg', type: 'image/svg+xml' }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      className={`${montserrat.variable} ${hankenGrotesk.variable} font-sans`}
      lang="es"
      data-theme-dark="false"
      suppressHydrationWarning
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

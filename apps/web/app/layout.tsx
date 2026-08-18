import { Providers } from '@/components/providers';
import { PwaSetup } from '@/features/notifications/PwaSetup';
import { PushPromptBanner } from '@/features/notifications/components/PushPromptBanner';
import { DEFAULT_LOCALE, isLocale } from '@/lib/i18n/locales';
import type { Metadata, Viewport } from 'next';
import { Hanken_Grotesk, Montserrat } from 'next/font/google';
import { headers } from 'next/headers';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';
import './globals.css';

// Branding v2 (2026-05-31) — dos familias coexistiendo con Inter (legacy).
// Pesos limitados al uso real del branding: Montserrat 400/700/800 (display +
// caption + wordmark) y Hanken Grotesk 400/500/600/700 (body + inputs + buttons).
// TODO futuro (post-MVP): si Laurent encuentra alternativas similares mas ligeras
// o el equipo decide consolidar a una sola familia, revisar este bloque +
// branding-v2-tokens.css y deprecar Inter completamente.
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

export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: 'TrainingView',
  description: 'Plataforma SaaS global de entrenamiento deportivo',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TrainingView',
  },
  icons: {
    icon: [
      { url: '/trainingview-logo.svg', type: 'image/svg+xml' },
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Locale resuelto por el middleware (header x-tv-locale del rewrite). Fija el
  // idioma del documento en SSR y siembra el provider, de modo que servidor y
  // cliente coinciden (sin hydration mismatch) y <html lang> es correcto.
  const headerLocale = (await headers()).get('x-tv-locale');
  const locale = isLocale(headerLocale) ? headerLocale : DEFAULT_LOCALE;

  return (
    <html className={`${montserrat.variable} ${hankenGrotesk.variable}`} lang={locale}>
      <body>
        <NuqsAdapter>
          <Providers initialLocale={locale}>
            {children}
            <PwaSetup />
            <PushPromptBanner />
          </Providers>
        </NuqsAdapter>
      </body>
    </html>
  );
}

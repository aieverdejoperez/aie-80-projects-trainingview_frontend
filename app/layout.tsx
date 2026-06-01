import { Providers } from '@/components/providers';
import type { Metadata } from 'next';
import { Hanken_Grotesk, Montserrat } from 'next/font/google';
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
  title: 'TrainingView',
  description: 'Plataforma SaaS global de entrenamiento deportivo',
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

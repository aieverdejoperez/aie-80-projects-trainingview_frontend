import { Providers } from '@/components/providers';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

// Mismas familias + MISMAS variables CSS que la app principal (--font-display-src /
// --font-body-src), que es lo que consume el theme.css canónico. Así la fuente del
// back-office es idéntica a la de la web.
export const metadata: Metadata = {
  title: 'TrainingView Backoffice',
  description: 'Backoffice de plataforma para administración y operación',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html className="font-sans" lang="es" data-theme-dark="false" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

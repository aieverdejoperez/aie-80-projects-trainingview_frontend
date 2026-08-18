'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { type ReactNode, useEffect, useState } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  const [mswReady, setMswReady] = useState(process.env.NEXT_PUBLIC_MOCK_API !== 'true');

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_MOCK_API !== 'true') return;
    import('@/lib/api/mocks/browser').then(async ({ worker }) => {
      await worker.start({ onUnhandledRequest: 'bypass' });
      setMswReady(true);
    });
  }, []);

  if (!mswReady) return null;

  // El LocaleProvider vive en `app/[locale]/layout.tsx` (el locale es el primer
  // segmento de la URL, no una cookie). Aquí solo van los providers globales.
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

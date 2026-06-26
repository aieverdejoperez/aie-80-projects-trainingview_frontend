import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { desktopRepositories } from '@tv/adapters/desktop';
import { RepoProvider } from '@tv/data';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createHashRouter } from 'react-router-dom';
import { LicenseGate } from './license/LicenseGate';
import { routes } from './routes';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

const router = createHashRouter(routes);

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <LicenseGate>
      <QueryClientProvider client={queryClient}>
        <RepoProvider repositories={desktopRepositories}>
          <RouterProvider router={router} />
        </RepoProvider>
      </QueryClientProvider>
    </LicenseGate>
  </StrictMode>,
);

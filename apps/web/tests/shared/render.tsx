// Test render helper — wraps the component under test with every provider
// our app expects at runtime. Add providers here, never inside test files.

import { LocaleProvider } from '@/lib/i18n/provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type RenderOptions, render as rtlRender } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

interface ProvidersProps {
  children: ReactNode;
}

// Envuelve con TODOS los providers que la app espera en runtime. LocaleProvider
// (initial="es", el locale por defecto) es necesario para vistas que usan useDict;
// los tests asertan textos en español = locale por defecto.
export function AllProviders({ children }: ProvidersProps) {
  const queryClient = makeQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider initial="es">{children}</LocaleProvider>
    </QueryClientProvider>
  );
}

export function renderWithProviders(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return rtlRender(ui, { wrapper: AllProviders, ...options });
}

export * from '@testing-library/react';

import { Suspense } from 'react';

import { SsoCallbackPage } from '@/features/auth';

export const metadata = {
  title: 'Iniciando sesión · TrainingView',
  description: 'Verificando tu cuenta con Google, Apple o Microsoft.',
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SsoCallbackPage />
    </Suspense>
  );
}

import { Suspense } from 'react';

import { RegisterPage } from '@/features/auth';

export const metadata = {
  title: 'Crear cuenta · TrainingView',
  description: 'Únete a TrainingView en menos de 1 minuto. Sin tarjeta.',
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <RegisterPage />
    </Suspense>
  );
}

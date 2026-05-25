import { Suspense } from 'react';

import { TwoFaPage } from '@/features/auth';

export const metadata = {
  title: 'Verificación en dos pasos · TrainingView',
};

export default function Page() {
  return (
    <Suspense>
      <TwoFaPage />
    </Suspense>
  );
}

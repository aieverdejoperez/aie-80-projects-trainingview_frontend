import { Suspense } from 'react';

import { TwoFaRecoveryPage } from '@/features/auth';

export const metadata = {
  title: 'Código de recuperación · TrainingView',
};

export default function Page() {
  return (
    <Suspense>
      <TwoFaRecoveryPage />
    </Suspense>
  );
}

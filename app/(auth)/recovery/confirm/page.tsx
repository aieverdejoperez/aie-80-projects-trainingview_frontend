import { Suspense } from 'react';

import { RecoveryConfirmPage } from '@/features/auth';

export const metadata = {
  title: 'Nueva contraseña · TrainingView',
};

export default function Page() {
  return (
    <Suspense>
      <RecoveryConfirmPage />
    </Suspense>
  );
}

import { Suspense } from 'react';

import { MagicLinkVerifyPage } from '@/features/auth';

export const metadata = {
  title: 'Acceso · TrainingView',
};

// Next 15: params es una Promise → await antes de leer el segmento dinámico.
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  return (
    <Suspense>
      <MagicLinkVerifyPage token={token} />
    </Suspense>
  );
}

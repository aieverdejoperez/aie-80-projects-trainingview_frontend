// RecoveryVerifyPage — composición route-level para /auth/recovery/verify/[token].
// View v2 incluye su propio shell (split-hero responsive) — sin wrapper.

import { RecoveryVerifyContainer } from '../components/recovery-verify-container';

export const metadata = {
  title: 'Nueva contraseña · TrainingView',
};

export interface RecoveryVerifyPageProps {
  token: string;
}

export function RecoveryVerifyPage({ token }: RecoveryVerifyPageProps) {
  return <RecoveryVerifyContainer token={token} />;
}

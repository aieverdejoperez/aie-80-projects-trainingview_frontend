// RecoveryRequestPage — composición route-level para /recovery.
// View v2 incluye su propio shell (split-hero responsive) — sin wrapper.

import { RecoveryRequestContainer } from '../components/recovery-request-container';

export const metadata = {
  title: 'Recuperar contraseña · TrainingView',
};

export function RecoveryRequestPage() {
  return <RecoveryRequestContainer />;
}

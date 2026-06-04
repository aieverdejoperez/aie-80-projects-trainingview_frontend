// RecoveryConfirmPage — composición route-level para /recovery/confirm.
// View v2 incluye su propio shell (split-hero responsive) — sin wrapper.

import { RecoveryConfirmContainer } from '../components/recovery-confirm-container';

export const metadata = {
  title: 'Establecer nueva contraseña · TrainingView',
};

export function RecoveryConfirmPage() {
  return <RecoveryConfirmContainer />;
}

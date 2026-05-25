// RecoveryRequestPage — composición route-level para /recovery.

import { RecoveryRequestContainer } from '../components/recovery-request-container';

export const metadata = {
  title: 'Recuperar contraseña · TrainingView',
};

export function RecoveryRequestPage() {
  return (
    <div
      data-page-id="PAGE-R01.C16-recovery-request"
      data-figma-frame="R01.C16"
      className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-12"
    >
      <RecoveryRequestContainer />
    </div>
  );
}
